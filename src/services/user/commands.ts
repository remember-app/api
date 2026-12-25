import { sql } from "../../integrations/db/index.ts";
import { abortUploads, deleteObjects } from "../../integrations/storage/s3.ts";
import type { MediaId, ProjectId, SongId, UserId } from "../../types/id.ts";
import type { Language, User } from "../../types/user.ts";
import { removeAvatar } from "../avatar/commands.ts";
import { deleteProject } from "../project/commands.ts";
import { removeMember } from "../project/member/commands.ts";
import { deleteOwnSong } from "../song/commands.ts";
import { isValidUsername, userColumns } from "./internal.ts";

export type SetUsernameResult = { user: User } | { denial: "invalid" | "taken" | "not_found" };

export async function setUsername(userId: UserId, username: string): Promise<SetUsernameResult> {
  if (!isValidUsername(username)) return { denial: "invalid" };
  try {
    const [row] = await sql<User[]>`
      update users set username = ${username}, registered = true
      where id = ${userId}
      returning ${userColumns}
    `;
    if (!row) return { denial: "not_found" };
    return { user: row };
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return { denial: "taken" };
    throw error;
  }
}

export async function setName(userId: UserId, name: string | null): Promise<User | undefined> {
  const [row] = await sql<User[]>`
    update users set name = ${name ?? ""} where id = ${userId} returning ${userColumns}
  `;
  return row;
}

export async function setLanguage(userId: UserId, language: Language): Promise<User | undefined> {
  const [row] = await sql<User[]>`
    update users set language = ${language} where id = ${userId} returning ${userColumns}
  `;
  return row;
}

const SYSTEM_USER_ID = "00000000-0000-4000-8000-000000000000";

export type DeleteAccountResult = { ok: true } | { denial: "system" | "not_found" | "conflict" };

/** Delete everything tied to an account: projects, songs, media, uploads and the user row.
 * S3 cleanup happens after the transaction, as in the other delete commands. */
export async function deleteAccount(userId: UserId): Promise<DeleteAccountResult> {
  if (userId === SYSTEM_USER_ID) return { denial: "system" };
  const [exists] = await sql<{ one: number }[]>`
    select 1 as one from users where id = ${userId}
  `;
  if (!exists) return { denial: "not_found" };

  const keys = new Set<string>();
  const multiparts: { key: string; uploadId: string }[] = [];
  const addDeletion = (storageKeys: string[], parts: { key: string; uploadId: string }[]) => {
    for (const key of storageKeys) keys.add(key);
    multiparts.push(...parts);
  };

  await removeAvatar(userId);

  const songs = await sql<{ id: SongId }[]>`
    select id from songs where uploaded_by = ${userId}
  `;
  for (const song of songs) {
    const result = await deleteOwnSong(song.id, userId);
    if ("keys" in result) for (const key of result.keys) keys.add(key);
  }

  const memberships = await sql<{ projectId: ProjectId; role: string }[]>`
    select project_id as "projectId", role from project_members where user_id = ${userId}
  `;
  for (const membership of memberships) {
    if (membership.role === "admin") {
      const [other] = await sql<{ userId: UserId }[]>`
        select user_id as "userId" from project_members
        where project_id = ${membership.projectId} and user_id <> ${userId}
        order by joined_at limit 1
      `;
      if (!other) {
        const result = await deleteProject(membership.projectId, userId);
        if (!("ok" in result)) return { denial: "conflict" };
        addDeletion(result.deletion.storageKeys, result.deletion.multiparts);
        continue;
      }
      const [admin] = await sql<{ one: number }[]>`
        select 1 as one from project_members
        where project_id = ${membership.projectId} and role = 'admin' and user_id <> ${userId}
        limit 1
      `;
      if (!admin) {
        await sql`
          update project_members set role = 'admin'
          where project_id = ${membership.projectId} and user_id = ${other.userId}
        `;
      }
      await sql`
        update project_members set role = 'viewer'
        where project_id = ${membership.projectId} and user_id = ${userId}
      `;
    }
    const result = await removeMember(membership.projectId, userId, userId);
    if (!("ok" in result)) return { denial: "conflict" };
    for (const key of result.storageKeys) keys.add(key);
  }

  const pending = await sql<{ key: string; uploadId: string }[]>`
    select storage_key as "key", multipart_id as "uploadId" from uploads
    where uploaded_by = ${userId} and status in ('pending', 'uploading') and multipart_id is not null
  `;
  multiparts.push(...pending);

  const held = await sql<{ key: string }[]>`
    select storage_key as "key" from uploads
    where uploaded_by = ${userId}
      and status = 'failed'
      and failure->>'code' = 'insufficient_storage'
  `;
  for (const row of held) keys.add(row.key);

  const media = await sql<{ id: MediaId; key: string }[]>`
    select id, storage_key as "key" from media_items
    where id in (select media_id from uploads where uploaded_by = ${userId} and media_id is not null)
  `;
  const mediaIds = media.map((row) => row.id);
  for (const row of media) keys.add(row.key);

  await sql.begin(async (tx) => {
    await tx`
      delete from jobs
      where ref = any(${mediaIds})
         or ref in (select id from uploads where uploaded_by = ${userId})
    `;
    if (mediaIds.length > 0) await tx`delete from media_items where id = any(${mediaIds})`;
    await tx`delete from users where id = ${userId}`;
  });

  if (multiparts.length > 0) await abortUploads(multiparts);
  if (keys.size > 0) await deleteObjects([...keys]);
  return { ok: true };
}
