import { randomUUID } from "node:crypto";
import { sql } from "../../integrations/db/index.ts";
import type { MediaId, ProjectId, SongId, UserId } from "../../types/id.ts";
import type { Song } from "../../types/song.ts";
import { type ChargeView, createCharge, holdFunds } from "../charges/charges.ts";
import { MUSIC_AUTHOR, musicPrice } from "../pricing/catalog.ts";
import { generationQuote } from "../pricing/quote.ts";
import { accessOf, isAdmin } from "../project/access.ts";
import { enqueue } from "../queue/commands.ts";
import { billing } from "../settings/settings.ts";
import { songSelect } from "./internal.ts";

export const MIN_GENERATION_SECONDS = 45;
export const MAX_GENERATION_SECONDS = 180;

// 200 кбит/с — с запасом над 192 кбит/с модели; по нему заранее проверяем место.
const BYTES_PER_SECOND = 25_000;

const PROVISIONAL_NAME = "Новая музыка";

export type GenerateSongInput = {
  seconds: number;
  prompt: string | null;
  payFrom: "project" | "user";
};

export type GenerateSongResult =
  | { song: Song; charge: ChargeView; jobId: number }
  | { denial: "not_found" | "forbidden" | "insufficient" }
  | { denial: "storage"; needed: number; free: number }
  | { denial: "invalid"; problems: string[] };

class InsufficientFundsError extends Error {}

class StorageFullError extends Error {
  readonly needed: number;
  readonly free: number;

  constructor(needed: number, free: number) {
    super("storage is full");
    this.needed = needed;
    this.free = free;
  }
}

export async function generateSong(
  projectId: ProjectId,
  viewerId: UserId,
  input: GenerateSongInput,
): Promise<GenerateSongResult> {
  const access = await accessOf(projectId, viewerId);
  if (!access) return { denial: "not_found" };
  if (!isAdmin(access)) return { denial: "forbidden" };

  const problems: string[] = [];
  if (
    !Number.isInteger(input.seconds) ||
    input.seconds < MIN_GENERATION_SECONDS ||
    input.seconds > MAX_GENERATION_SECONDS
  ) {
    problems.push(
      `seconds must be an integer from ${MIN_GENERATION_SECONDS} to ${MAX_GENERATION_SECONDS}`,
    );
  }
  if (input.prompt !== null && input.prompt.length > 2000) {
    problems.push("prompt is longer than 2000 characters");
  }
  if (problems.length > 0) return { denial: "invalid", problems };

  const price = await musicPrice();
  const rates = await billing();
  const amounts = generationQuote(price, rates.markup);
  const storageEstimate = input.seconds * BYTES_PER_SECOND;

  try {
    return await sql.begin(async (tx) => {
      const [project] = await tx<{ free: string }[]>`
        select (storage_bytes - storage_used)::text as free
        from projects where id = ${projectId}
      `;
      if (!project) return { denial: "not_found" } as const;
      if (Number(project.free) < storageEstimate) {
        throw new StorageFullError(storageEstimate, Number(project.free));
      }

      const mediaId = randomUUID() as MediaId;
      await tx`
        insert into media_items (id, kind, storage_key, format, bytes, meta)
        values (
          ${mediaId},
          'audio',
          ${`remember/mp3/${mediaId}`},
          'mp3',
          0,
          ${sql.json({ duration: input.seconds, generationProjectId: projectId } as never)}
        )
      `;

      const [inserted] = await tx<{ id: SongId }[]>`
        insert into songs (name, author, original_id, uploaded_by, status, prompt, generated)
        values (
          ${PROVISIONAL_NAME},
          ${MUSIC_AUTHOR},
          ${mediaId},
          ${viewerId},
          'generating',
          ${input.prompt},
          true
        )
        returning id
      `;
      if (!inserted) throw new Error("song insert returned no row");

      await tx`
        insert into project_songs (project_id, song_id, added_by)
        values (${projectId}, ${inserted.id}, ${viewerId})
        on conflict do nothing
      `;

      const jobId = await enqueue("song_generation", mediaId, tx);
      const held = await holdFunds(
        tx,
        { payFrom: input.payFrom, projectId, userId: viewerId },
        amounts.maximum,
      );
      if (!held) throw new InsufficientFundsError();
      await createCharge(tx, {
        jobId,
        jobs: [jobId],
        projectId,
        userId: viewerId,
        kind: "generation",
        payFrom: input.payFrom,
        estimate: amounts.estimate,
        maximum: amounts.maximum,
        markup: rates.markup,
      });

      const [song] = await tx<Song[]>`
        select ${songSelect}
        from songs s join media_items m on m.id = s.original_id
        where s.id = ${inserted.id}
      `;
      if (!song) throw new Error("the generated song disappeared");
      return {
        song,
        charge: {
          estimate: amounts.estimate,
          maximum: amounts.maximum,
          actual: null,
          status: "quoted" as const,
        },
        jobId,
      };
    });
  } catch (error) {
    if (error instanceof InsufficientFundsError) return { denial: "insufficient" };
    if (error instanceof StorageFullError) {
      return { denial: "storage", needed: error.needed, free: error.free };
    }
    throw error;
  }
}
