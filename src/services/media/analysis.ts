import { type Db, sql } from "../../integrations/db/index.ts";
import { ANALYSIS_LEVEL, analysisSatisfies } from "../../levels.ts";
import type { MediaId, ProjectId, ProjectItemId, UserId } from "../../types/id.ts";
import type { MediaKind } from "../../types/mediaItem.ts";
import type { AnalysisLevel } from "../../types/project.ts";
import { createCharge, holdFunds } from "../charges/charges.ts";
import { modelPrice } from "../pricing/catalog.ts";
import { analysisQuote } from "../pricing/quote.ts";
import { accessOf, isAdmin } from "../project/access.ts";
import { enqueue, liveJobId } from "../queue/commands.ts";
import { aiModel, billing } from "../settings/settings.ts";

class InsufficientFundsError extends Error {}

export type AnalyzeResult =
  | { queued: number; estimate: number; maximum: number }
  | { denial: "not_found" | "forbidden" | "insufficient" };

export type AnalysisJobStatus = "queued" | "running" | "done" | "failed";

export type AnalysisJob = {
  itemId: ProjectItemId;
  mediaId: MediaId;
  kind: MediaKind;
  status: AnalysisJobStatus;
  error: string | null;
  analysis: unknown;
};

export type AnalysisJobsResult = { items: AnalysisJob[] } | { denial: "not_found" | "forbidden" };

type Candidate = {
  mediaId: MediaId;
  kind: MediaKind;
  level: AnalysisLevel;
  duration: number | null;
};

async function freshMedia(
  projectId: ProjectId,
  itemIds: ProjectItemId[],
  db: Db,
  force: boolean,
): Promise<Candidate[]> {
  const rows = await db<
    { mediaId: MediaId; kind: MediaKind; analysis: unknown; duration: number | null }[]
  >`
    select pi.original_id as "mediaId", pi.kind, pi.analysis,
           nullif(m.meta->>'duration', '')::float8 as "duration"
    from project_items pi
    join media_items m on m.id = pi.original_id
    where pi.project_id = ${projectId}
      and pi.id = any(${itemIds}::uuid[])
  `;
  const candidates = new Map<MediaId, Candidate>();
  for (const row of rows) {
    if (force || !analysisSatisfies(row.analysis, ANALYSIS_LEVEL)) {
      candidates.set(row.mediaId, {
        mediaId: row.mediaId,
        kind: row.kind,
        level: ANALYSIS_LEVEL,
        duration: row.duration,
      });
    }
  }
  const fresh: Candidate[] = [];
  for (const candidate of candidates.values()) {
    if ((await liveJobId("media_analysis", candidate.mediaId, db, candidate.level)) === undefined) {
      fresh.push(candidate);
    }
  }
  return fresh;
}

async function accessTo(
  projectId: ProjectId,
  userId: UserId,
): Promise<"ok" | "not_found" | "forbidden"> {
  const access = await accessOf(projectId, userId);
  if (!access) return "not_found";
  return isAdmin(access) ? "ok" : "forbidden";
}

export async function previewAnalysis(
  projectId: ProjectId,
  userId: UserId,
  itemIds: ProjectItemId[],
  force = false,
): Promise<AnalyzeResult> {
  const allowed = await accessTo(projectId, userId);
  if (allowed !== "ok") return { denial: allowed };
  const pricing = await modelPrice(await aiModel());
  const rates = await billing();
  const fresh = await freshMedia(projectId, itemIds, sql, force);
  const amounts = analysisQuote(fresh, pricing, rates.markup);
  return {
    queued: fresh.length,
    estimate: amounts.estimate,
    maximum: amounts.maximum,
  };
}

export async function analyzeItems(
  projectId: ProjectId,
  userId: UserId,
  itemIds: ProjectItemId[],
  force = false,
): Promise<AnalyzeResult> {
  const allowed = await accessTo(projectId, userId);
  if (allowed !== "ok") return { denial: allowed };

  const pricing = await modelPrice(await aiModel());
  const rates = await billing();
  try {
    return await sql.begin(
      async (tx): Promise<{ queued: number; estimate: number; maximum: number }> => {
        await tx`select pg_advisory_xact_lock(hashtext(${projectId}::text))`;
        const fresh = await freshMedia(projectId, itemIds, tx, force);
        if (force) {
          for (const candidate of fresh) {
            await tx`
            update project_items
            set analysis = null
            where project_id = ${projectId} and original_id = ${candidate.mediaId}
          `;
          }
        }
        let estimate = 0;
        let maximum = 0;
        for (const candidate of fresh) {
          const jobId = await enqueue(
            "media_analysis",
            candidate.mediaId,
            tx,
            null,
            candidate.level,
          );
          const one = analysisQuote([candidate], pricing, rates.markup);
          const held = await holdFunds(tx, { payFrom: "user", projectId, userId }, one.maximum);
          if (!held) throw new InsufficientFundsError();
          await createCharge(tx, {
            jobId,
            jobs: [jobId],
            projectId,
            userId,
            kind: "analysis",
            payFrom: "user",
            estimate: one.estimate,
            maximum: one.maximum,
            markup: rates.markup,
          });
          estimate += one.estimate;
          maximum += one.maximum;
        }
        return { queued: fresh.length, estimate, maximum };
      },
    );
  } catch (error) {
    if (error instanceof InsufficientFundsError) return { denial: "insufficient" };
    throw error;
  }
}

type AnalysisJobRow = {
  itemId: ProjectItemId;
  mediaId: MediaId;
  kind: MediaKind;
  analysis: unknown;
  jobStatus: AnalysisJobStatus | null;
  error: string | null;
};

export async function listAnalysisJobs(
  projectId: ProjectId,
  userId: UserId,
): Promise<AnalysisJobsResult> {
  const allowed = await accessTo(projectId, userId);
  if (allowed !== "ok") return { denial: allowed };
  const rows = await sql<AnalysisJobRow[]>`
    select
      pi.id as "itemId",
      pi.original_id as "mediaId",
      pi.kind,
      pi.analysis,
      j.status as "jobStatus",
      j.error
    from project_items pi
    left join lateral (
      select status, error, updated_at
      from jobs
      where kind = 'media_analysis' and ref = pi.original_id
      order by id desc
      limit 1
    ) j on true
    where pi.project_id = ${projectId}
      and (pi.analysis is not null or j.status is not null)
    order by coalesce(j.updated_at, pi.created_at) desc
  `;
  const items: AnalysisJob[] = rows.map((row) => {
    const done = analysisSatisfies(row.analysis, ANALYSIS_LEVEL);
    const status: AnalysisJobStatus = done
      ? "done"
      : row.jobStatus === "queued" || row.jobStatus === "running" || row.jobStatus === "failed"
        ? row.jobStatus
        : "queued";
    return {
      itemId: row.itemId,
      mediaId: row.mediaId,
      kind: row.kind,
      status,
      error: row.error,
      analysis: row.analysis,
    };
  });
  return { items };
}
