import { randomUUID } from "node:crypto";
import { config } from "../../config.ts";
import { sql } from "../../integrations/db/index.ts";
import {
  abortUploads,
  completeUpload,
  createUpload,
  deleteObjects,
  headSize,
  partUrls,
  storageConfigured,
} from "../../integrations/storage/s3.ts";
import type { MediaId, ProjectId, ProjectItemId, UploadId, UserId } from "../../types/id.ts";
import type { MediaFormat, MediaItem, MediaKind } from "../../types/mediaItem.ts";
import type { Upload } from "../../types/upload.ts";
import { StorageFullError, spendProjectStorage, spendUserStorage } from "../consumable/commands.ts";
import { createMedia } from "../media/commands.ts";
import { accessOf, canContribute } from "../project/access.ts";
import { createItem } from "../project/item/commands.ts";
import { countItems } from "../project/item/queries.ts";
import { enqueue } from "../queue/commands.ts";

const columns = sql`
  id,
  project_id as "projectId",
  uploaded_by as "uploadedBy",
  kind,
  storage_key as "storageKey",
  status,
  file,
  failure,
  multipart_id as "multipartId"
`;

type UploadRow = Omit<Upload, "createdAt"> & { multipartId: string | null };

const photoFormats: Record<string, MediaFormat> = {
  jpg: "jpeg",
  jpeg: "jpeg",
  png: "png",
  heic: "heic",
  webp: "webp",
};

const videoFormats: Record<string, MediaFormat> = {
  mp4: "mp4",
  mov: "mov",
};

const audioFormats: Record<string, MediaFormat> = {
  mp3: "mp3",
  m4a: "m4a",
  wav: "wav",
};

const formatOf = (kind: MediaKind, fileName: string): MediaFormat | undefined => {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (kind === "photo") return photoFormats[extension];
  if (kind === "video") return videoFormats[extension];
  return audioFormats[extension];
};

const mimeOf = (format: string): string => {
  const types: Record<string, string> = {
    jpeg: "image/jpeg",
    png: "image/png",
    heic: "image/heic",
    webp: "image/webp",
    mp4: "video/mp4",
    mov: "video/quicktime",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    wav: "audio/wav",
  };
  return types[format] ?? "application/octet-stream";
};

const storageKeyOf = (format: string, id: UploadId): string => `remember/${format}/${id}`;

async function ownedUpload(
  id: UploadId,
  projectId: ProjectId | null,
  userId: UserId,
): Promise<UploadRow | undefined> {
  const [row] = await sql<UploadRow[]>`
    select ${columns}
    from uploads
    where id = ${id} and project_id is not distinct from ${projectId} and uploaded_by = ${userId}
  `;
  return row;
}

async function mayUpload(
  projectId: ProjectId | null,
  userId: UserId,
): Promise<"ok" | "not_found" | "forbidden"> {
  if (projectId === null) return "ok";
  const access = await accessOf(projectId, userId);
  if (!access) return "not_found";
  if (!canContribute(access)) return "forbidden";
  return "ok";
}

export type UploadPlan = {
  id: UploadId;
  path: string;
  partBytes: number;
  parts: string[];
};

export type StartUpload = {
  projectId: ProjectId | null;
  userId: UserId;
  kind: MediaKind;
  /** Размер известен, если файл уже лежит на устройстве; при потоковой загрузке узнаём его в конце. */
  sizeBytes?: number;
  fileName: string;
  /** Дата съёмки, как её знает устройство: ею кадр живёт, пока файл не расскажет свою. */
  capturedAt?: string | null;
  /** Длительность, известная телефону на момент выбора файла. */
  durationSeconds?: number | null;
};

export type StartResult =
  | { plan: UploadPlan }
  | {
      denial:
        | "not_found"
        | "forbidden"
        | "storage_unavailable"
        | "too_large"
        | "too_many_files"
        | "unsupported_format";
    };

async function plan(row: UploadRow, multipartId: string): Promise<UploadPlan> {
  const partBytes = config.media.partBytes();
  const count = row.file.bytes > 0 ? Math.ceil(row.file.bytes / partBytes) : 0;
  const parts = await partUrls(row.storageKey, multipartId, count, config.media.uploadTtlSeconds());
  return { id: row.id, path: row.storageKey, partBytes, parts };
}

/** Закрывает брошенные загрузки проекта, чтобы они не занимали лимит файлов вечно. */
async function expireStaleUploads(projectId: ProjectId): Promise<void> {
  const stale = config.media.uploadStaleSeconds();
  const rows = await sql<
    { id: UploadId; storageKey: string; multipartId: string | null; status: string }[]
  >`
    select id, storage_key as "storageKey", multipart_id as "multipartId", status
    from uploads
    where project_id = ${projectId}
      and (
        status in ('pending', 'uploading')
        or (status = 'failed' and failure->>'code' = 'insufficient_storage')
      )
      and updated_at < now() - make_interval(secs => ${stale})
  `;
  for (const row of rows) {
    try {
      if (row.status === "failed") {
        await deleteObjects([row.storageKey]);
      } else if (row.multipartId) {
        await abortUploads([{ key: row.storageKey, uploadId: row.multipartId }]);
      }
    } catch (error) {
      console.warn(`upload ${row.id}: could not release storage:`, error);
    }
    await sql`
      update uploads
      set status = 'failed',
          failure = ${sql.json({ code: "expired", message: "upload expired" })},
          updated_at = now()
      where id = ${row.id}
        and (
          status in ('pending', 'uploading')
          or (status = 'failed' and failure->>'code' = 'insufficient_storage')
        )
    `;
  }
}

export async function startUpload(input: StartUpload): Promise<StartResult> {
  const allowed = await mayUpload(input.projectId, input.userId);
  if (allowed !== "ok") return { denial: allowed };
  if (!storageConfigured()) return { denial: "storage_unavailable" };
  if (input.sizeBytes !== undefined && input.sizeBytes > config.media.maxFileBytes()) {
    return { denial: "too_large" };
  }
  const format = formatOf(input.kind, input.fileName);
  if (!format) return { denial: "unsupported_format" };
  const bytes = input.sizeBytes ?? 0;
  if (input.projectId !== null) {
    await expireStaleUploads(input.projectId);
    const [open] = await sql<{ count: number }[]>`
      select count(*)::int as count from uploads
      where project_id = ${input.projectId}
        and (
          status in ('pending', 'uploading')
          or (status = 'failed' and failure->>'code' = 'insufficient_storage')
        )
    `;
    if (
      (await countItems(input.projectId)) + (open?.count ?? 0) >=
      config.media.projectMaxFiles()
    ) {
      return { denial: "too_many_files" };
    }
  }
  const id = randomUUID() as UploadId;
  const storageKey = storageKeyOf(format, id);
  await sql`
    insert into uploads (id, project_id, uploaded_by, kind, storage_key, status, file)
    values (
      ${id}, ${input.projectId}, ${input.userId}, ${input.kind}, ${storageKey}, 'pending',
      ${sql.json({
        name: input.fileName,
        format,
        bytes,
        capturedAt: input.capturedAt ?? null,
        durationSeconds: input.durationSeconds ?? null,
      })}
    )
  `;
  const multipartId = await createUpload(storageKey, mimeOf(format));
  await sql`
    update uploads set multipart_id = ${multipartId}, status = 'uploading', updated_at = now()
    where id = ${id}
  `;
  const [row] = await sql<UploadRow[]>`select ${columns} from uploads where id = ${id}`;
  if (!row) throw new Error("upload insert returned no row");
  return { plan: await plan(row, multipartId) };
}

export async function resumeUpload(
  id: UploadId,
  projectId: ProjectId | null,
  userId: UserId,
): Promise<UploadPlan | undefined> {
  const allowed = await mayUpload(projectId, userId);
  if (allowed !== "ok") return undefined;
  const row = await ownedUpload(id, projectId, userId);
  if (!row || row.status === "completed" || row.status === "failed") return undefined;
  const multipartId =
    row.multipartId ?? (await createUpload(row.storageKey, mimeOf(row.file.format)));
  if (!row.multipartId) {
    await sql`
      update uploads set multipart_id = ${multipartId}, status = 'uploading', updated_at = now()
      where id = ${id}
    `;
  } else {
    await sql`update uploads set updated_at = now() where id = ${id}`;
  }
  return plan(row, multipartId);
}

export type CompleteUpload = {
  id: UploadId;
  projectId: ProjectId | null;
  userId: UserId;
  parts: { part_number: number; etag: string }[];
};

export type CompleteResult =
  | { media: MediaItem; itemId: ProjectItemId | null }
  | { denial: "not_found" | "forbidden" | "storage_error" | "too_large" }
  | { denial: "insufficient_storage"; needed: number; free: number };

async function availableStorage(row: UploadRow): Promise<number> {
  if (row.projectId === null) {
    const [space] = await sql<{ available: string }[]>`
      select storage_bytes - storage_used as available from users where id = ${row.uploadedBy}
    `;
    return Number(space?.available ?? 0);
  }
  const [space] = await sql<{ available: string }[]>`
    select storage_bytes - storage_used as available from projects where id = ${row.projectId}
  `;
  return Number(space?.available ?? 0);
}

export async function completeMediaUpload(input: CompleteUpload): Promise<CompleteResult> {
  const allowed = await mayUpload(input.projectId, input.userId);
  if (allowed !== "ok") return { denial: allowed };
  const row = await ownedUpload(input.id, input.projectId, input.userId);
  if (!row) return { denial: "not_found" };
  const retryStorage = row.status === "failed" && row.failure?.code === "insufficient_storage";
  if (!(row.status === "uploading" && row.multipartId) && !retryStorage) {
    return { denial: "not_found" };
  }
  let bytes = await headSize(row.storageKey);
  if (bytes === null) {
    if (!row.multipartId || retryStorage) return { denial: "storage_error" };
    await completeUpload(row.storageKey, row.multipartId, input.parts);
    bytes = await headSize(row.storageKey);
  }
  if (bytes === null) return { denial: "storage_error" };
  if (bytes > config.media.maxFileBytes()) {
    await deleteObjects([row.storageKey]);
    await markFailed(row.id, "capacity_exceeded", "file exceeds the maximum size");
    return { denial: "too_large" };
  }
  try {
    return await sql.begin(async (tx) => {
      const captured = row.file.capturedAt ? Date.parse(row.file.capturedAt) : Number.NaN;
      const media = await createMedia(
        {
          kind: row.kind,
          storageKey: row.storageKey,
          fingerprint: "",
          format: row.file.format as MediaFormat,
          bytes,
          meta: {
            dimensions: null,
            duration: row.file.durationSeconds ?? null,
            at: Number.isNaN(captured) ? null : new Date(captured),
            place: null,
            camera: null,
          },
        },
        tx,
      );
      await tx`
        update uploads
        set status = 'completed',
            failure = null,
            media_id = ${media.id},
            file = jsonb_set(file, '{bytes}', to_jsonb(${bytes}::bigint)),
            updated_at = now()
        where id = ${row.id}
      `;
      let itemId: ProjectItemId | null = null;
      if (row.projectId === null) {
        const spent = await spendUserStorage(tx, input.userId, bytes);
        if (!spent) throw new StorageFullError();
      } else {
        itemId = await createItem(row.projectId, media.id, row.kind, row.uploadedBy, tx);
        const spent = await spendProjectStorage(tx, row.projectId, bytes);
        if (!spent) throw new StorageFullError();
      }
      await enqueue("media_derive", row.id, tx);
      return { media, itemId };
    });
  } catch (error) {
    if (error instanceof StorageFullError) {
      const free = await availableStorage(row);
      await markFailed(row.id, "insufficient_storage", "storage is exhausted");
      return { denial: "insufficient_storage", needed: bytes, free };
    }
    throw error;
  }
}

export type AcceptDuplicate = {
  id: UploadId;
  projectId: ProjectId;
  userId: UserId;
};

export type AcceptDuplicateResult =
  | { itemId: ProjectItemId }
  | { denial: "not_found" | "forbidden" };

/** Дубликат уже лежит в хранилище: возвращаем кадр в воспоминание без повторной отправки. */
export async function acceptDuplicateUpload(
  input: AcceptDuplicate,
): Promise<AcceptDuplicateResult> {
  const allowed = await mayUpload(input.projectId, input.userId);
  if (allowed !== "ok") return { denial: allowed };
  return sql.begin(async (tx) => {
    const [row] = await tx<{ mediaId: MediaId | null; kind: MediaKind; uploadedBy: UserId }[]>`
      select media_id as "mediaId", kind, uploaded_by as "uploadedBy"
      from uploads
      where id = ${input.id}
        and project_id = ${input.projectId}
        and uploaded_by = ${input.userId}
        and status = 'duplicate'
    `;
    if (!row?.mediaId) return { denial: "not_found" };
    const [existing] = await tx<{ id: ProjectItemId }[]>`
      select id from project_items
      where project_id = ${input.projectId} and original_id = ${row.mediaId}
    `;
    const itemId =
      existing?.id ??
      (await createItem(input.projectId, row.mediaId, row.kind, row.uploadedBy, tx));
    await tx`
      update uploads
      set status = 'completed', failure = null, allow_duplicate = true, updated_at = now()
      where id = ${input.id}
    `;
    await enqueue("media_derive", input.id, tx);
    return { itemId };
  });
}

async function markFailed(id: UploadId, code: string, message: string | null): Promise<void> {
  await sql`
    update uploads
    set status = 'failed', failure = ${sql.json({ code, message })}, updated_at = now()
    where id = ${id}
  `;
}

export async function cancelUpload(
  id: UploadId,
  projectId: ProjectId | null,
  userId: UserId,
  purge = false,
): Promise<"ok" | "not_found" | "forbidden"> {
  const allowed = await mayUpload(projectId, userId);
  if (allowed !== "ok") return allowed;
  const row = await ownedUpload(id, projectId, userId);
  if (!row) return "not_found";
  if (row.status === "failed" && row.failure?.code === "insufficient_storage") {
    await deleteObjects([row.storageKey]);
  } else if (row.multipartId) {
    await abortUploads([{ key: row.storageKey, uploadId: row.multipartId }]);
  }
  if (purge) {
    await sql`delete from uploads where id = ${id}`;
  } else {
    await markFailed(id, "cancelled", "upload was cancelled");
  }
  return "ok";
}
