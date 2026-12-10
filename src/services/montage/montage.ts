import { sql } from "../../integrations/db/index.ts";
import { effectiveAnalysisLevel } from "../../levels.ts";
import { page } from "../../pagination.ts";
import type { Page } from "../../types/api.ts";
import type { MediaId, MontageId, ProjectId, TemplateId, UserId } from "../../types/id.ts";
import type { MediaKind } from "../../types/mediaItem.ts";
import type {
  Montage,
  MontageAdvanceSetting,
  MontageLevel,
  MontageManifest,
  MontageSetting,
  MontageSource,
  MontageStatus,
  MontageTemplate,
  MontageTemplateSettings,
} from "../../types/montage.ts";
import type { AnalysisLevel } from "../../types/project.ts";
import { type ChargeView, createCharge, holdFunds } from "../charges/charges.ts";
import { modelPrice } from "../pricing/catalog.ts";
import { analysisQuote, montageQuote } from "../pricing/quote.ts";
import { enqueue, liveJobId } from "../queue/commands.ts";
import { aiModel, analysisLevel, billing, montageLevel } from "../settings/settings.ts";
import {
  type AdvanceChange,
  applyAdvanceChanges,
  normalizeAdvanceSettings,
  validateAdvanceSettings,
} from "./advance.ts";
import { type MontageLimitItem, maxMontageSeconds } from "./limits.ts";
import { resolvePreferences } from "./preferences.ts";
import { validateOrder } from "./validate.ts";

const baseColumns = sql`
  id,
  project_id as "projectId",
  created_by as "createdBy",
  status,
  manifest,
  journal,
  created_at as "createdAt",
  error
`;

const columns = sql`
  ${baseColumns},
  (
    select jsonb_build_object('quote', c.quote, 'actual', c.actual, 'status', c.status)
    from charges c
    join jobs j on j.id = c.job_id
    where j.kind = 'montage' and j.ref = montages.id
    order by c.created_at desc
    limit 1
  ) as charge
`;

export async function getMontage(id: MontageId): Promise<Montage | undefined> {
  const [row] = await sql<Montage[]>`select ${columns} from montages where id = ${id}`;
  return row;
}

export async function listMontages(
  projectId: ProjectId,
  limit: number,
  offset: number,
): Promise<Page<Montage>> {
  const rows = await sql<Montage[]>`
    select ${columns}
    from montages
    where project_id = ${projectId}
    order by created_at desc, id
    limit ${limit + 1} offset ${offset}
  `;
  return page(rows, limit, offset);
}

export type MontagePaySource = "project" | "user";

export type NewMontage = {
  projectId: ProjectId;
  createdBy: UserId;
  templateId: TemplateId | null;
  config: MontageSetting & MontageSource & { name?: string | null; level?: MontageLevel | null };
  payFrom: MontagePaySource;
};

export type MontagePreview = {
  problems: string[];
  quote: number;
  maxSeconds: number;
};

type AnalysisTarget = {
  mediaId: MediaId;
  kind: MediaKind;
  level: AnalysisLevel;
  duration: number | null;
};

export type CreateMontageResult =
  | { montage: Montage; charge: ChargeView }
  | { denial: "invalid"; problems: string[] }
  | { denial: "insufficient" };

class InsufficientFundsError extends Error {}

const levelProblem = (level: MontageLevel): string | null =>
  level === "low" ? null : `montage level ${level} is not implemented yet; only low is available`;

function resolveAdvanceSettings(
  base: MontageAdvanceSetting | null,
  changes: readonly AdvanceChange[],
): MontageAdvanceSetting | null {
  if (changes.length === 0) return base;
  const filled = normalizeAdvanceSettings(base) ?? normalizeAdvanceSettings({});
  if (filled === null) throw new Error("advance settings could not be initialized");
  return applyAdvanceChanges(filled, changes);
}

export async function createMontage(input: NewMontage): Promise<CreateMontageResult> {
  const analysisDefault = await analysisLevel();
  const order = await validateOrder(input.projectId, input.config, analysisDefault);
  const preferences = await resolvePreferences(input.config.preferences);
  const problems = [...order.problems, ...preferences.problems];
  const template = input.templateId === null ? undefined : await getTemplate(input.templateId);
  if (input.templateId !== null && template === undefined) {
    problems.push(`template ${input.templateId} does not exist`);
  }
  const advanceSettings = resolveAdvanceSettings(
    template?.settings.advanceSettings ?? null,
    preferences.changes,
  );
  const maxSeconds = maxMontageSeconds(order.items, advanceSettings);
  if (maxSeconds > 0 && input.config.targetSeconds > maxSeconds) {
    problems.push(
      `targetSeconds ${input.config.targetSeconds} exceeds the maximum ${Math.floor(maxSeconds)} seconds for these items and this template`,
    );
  }
  if (advanceSettings !== null) problems.push(...validateAdvanceSettings(advanceSettings));
  if (problems.length > 0) return { denial: "invalid", problems };

  const level = input.config.level ?? (await montageLevel());
  const levelIssue = levelProblem(level);
  if (levelIssue !== null) return { denial: "invalid", problems: [levelIssue] };
  const pricing = await modelPrice(await aiModel());
  const rates = await billing();
  try {
    return await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext(${input.projectId}::text))`;
      const manifest: MontageManifest = {
        preparationConfig: {
          ...input.config,
          preferences: preferences.selections,
          name: input.config.name ?? null,
          templateId: input.templateId,
          level,
          advanceSettings,
        },
        directingInput: null,
        editingParams: null,
      };
      const [row] = await tx<Omit<Montage, "charge">[]>`
      insert into montages (project_id, created_by, status, manifest)
      values (${input.projectId}, ${input.createdBy}, 'queued', ${sql.json(manifest as never)})
      returning ${baseColumns}
    `;
      if (!row) throw new Error("montage insert returned no row");

      const targets = new Map<MediaId, AnalysisTarget>();
      for (const item of order.items) {
        if (!item.analyzed) {
          targets.set(item.mediaId, {
            mediaId: item.mediaId,
            kind: item.kind,
            level: effectiveAnalysisLevel(item.kind, analysisDefault),
            duration: item.duration,
          });
        }
      }
      for (const song of order.songs) {
        if (!song.analyzed) {
          targets.set(song.mediaId, {
            mediaId: song.mediaId,
            kind: "audio",
            level: effectiveAnalysisLevel("audio", analysisDefault),
            duration: song.duration,
          });
        }
      }
      const dependencies: number[] = [];
      const fresh: (AnalysisTarget & { jobId: number })[] = [];
      for (const target of targets.values()) {
        const live = await liveJobId("media_analysis", target.mediaId, tx, target.level);
        if (live !== undefined) {
          dependencies.push(live);
          continue;
        }
        const jobId = await enqueue("media_analysis", target.mediaId, tx, null, target.level);
        dependencies.push(jobId);
        fresh.push({ ...target, jobId });
      }
      const quote =
        analysisQuote(fresh, pricing, rates.markup) +
        montageQuote(order.items.length, pricing, rates.markup);
      const held = await holdFunds(
        tx,
        {
          payFrom: input.payFrom,
          projectId: input.projectId,
          userId: input.createdBy,
        },
        quote,
      );
      if (!held) throw new InsufficientFundsError();
      const montageJob = await enqueue(
        "montage",
        row.id,
        tx,
        dependencies.length > 0 ? dependencies : null,
      );
      await createCharge(tx, {
        jobId: montageJob,
        jobs: [montageJob, ...fresh.map((target) => target.jobId)],
        projectId: input.projectId,
        userId: input.createdBy,
        kind: "montage",
        payFrom: input.payFrom,
        quote,
        markup: rates.markup,
      });
      const charge: ChargeView = { quote, actual: null, status: "quoted" };
      return { montage: { ...row, charge }, charge };
    });
  } catch (error) {
    if (error instanceof InsufficientFundsError) return { denial: "insufficient" };
    throw error;
  }
}

export async function previewMontage(input: {
  projectId: ProjectId;
  templateId: TemplateId | null;
  config: MontageSetting & MontageSource & { level?: MontageLevel | null };
}): Promise<MontagePreview> {
  const level = input.config.level ?? (await montageLevel());
  const levelIssue = levelProblem(level);
  if (levelIssue !== null) return { problems: [levelIssue], quote: 0, maxSeconds: 0 };
  const analysisDefault = await analysisLevel();
  const order = await validateOrder(input.projectId, input.config, analysisDefault);
  const preferences = await resolvePreferences(input.config.preferences);
  const problems = [...order.problems, ...preferences.problems];
  const template = input.templateId === null ? undefined : await getTemplate(input.templateId);
  if (input.templateId !== null && template === undefined) {
    problems.push(`template ${input.templateId} does not exist`);
  }
  const advanceSettings = resolveAdvanceSettings(
    template?.settings.advanceSettings ?? null,
    preferences.changes,
  );
  const maxSeconds = maxMontageSeconds(order.items, advanceSettings);
  if (maxSeconds > 0 && input.config.targetSeconds > maxSeconds) {
    problems.push(
      `targetSeconds ${input.config.targetSeconds} exceeds the maximum ${Math.floor(maxSeconds)} seconds for these items and this template`,
    );
  }
  if (advanceSettings !== null) problems.push(...validateAdvanceSettings(advanceSettings));
  if (problems.length > 0) return { problems, quote: 0, maxSeconds };
  const targets = new Map<MediaId, AnalysisTarget>();
  for (const item of order.items) {
    if (!item.analyzed) {
      targets.set(item.mediaId, {
        mediaId: item.mediaId,
        kind: item.kind,
        level: effectiveAnalysisLevel(item.kind, analysisDefault),
        duration: item.duration,
      });
    }
  }
  for (const song of order.songs) {
    if (!song.analyzed) {
      targets.set(song.mediaId, {
        mediaId: song.mediaId,
        kind: "audio",
        level: effectiveAnalysisLevel("audio", analysisDefault),
        duration: song.duration,
      });
    }
  }
  const fresh: AnalysisTarget[] = [];
  for (const target of targets.values()) {
    if ((await liveJobId("media_analysis", target.mediaId, sql, target.level)) === undefined) {
      fresh.push(target);
    }
  }
  const pricing = await modelPrice(await aiModel());
  const rates = await billing();
  return {
    problems: [],
    quote:
      analysisQuote(fresh, pricing, rates.markup) +
      montageQuote(order.items.length, pricing, rates.markup),
    maxSeconds,
  };
}

export async function retryMontage(id: MontageId): Promise<Montage | undefined> {
  const pricing = await modelPrice(await aiModel());
  const rates = await billing();
  try {
    return await sql.begin(async (tx) => {
      const [row] = await tx<Omit<Montage, "charge">[]>`
        update montages set status = 'queued', error = null
        where id = ${id} and status = 'failed'
        returning ${baseColumns}
      `;
      if (!row) return undefined;
      const shots = row.manifest.preparationConfig?.includeItemIds.length ?? 0;
      const [previous] = await tx<{ payFrom: "project" | "user"; userId: UserId }[]>`
        select c.pay_from as "payFrom", c.user_id as "userId"
        from charges c
        join jobs j on j.id = c.job_id
        where j.kind = 'montage' and j.ref = ${id}
        order by c.created_at desc
        limit 1
      `;
      const payFrom = previous?.payFrom ?? "user";
      const userId = previous?.userId ?? row.createdBy;
      const quote = montageQuote(shots, pricing, rates.markup);
      const held = await holdFunds(tx, { payFrom, projectId: row.projectId, userId }, quote);
      if (!held) throw new InsufficientFundsError();
      const jobId = await enqueue("montage", id, tx, null);
      await createCharge(tx, {
        jobId,
        jobs: [jobId],
        projectId: row.projectId,
        userId,
        kind: "montage",
        payFrom,
        quote,
        markup: rates.markup,
      });
      const charge: ChargeView = { quote, actual: null, status: "quoted" };
      return { ...row, charge };
    });
  } catch (error) {
    if (error instanceof InsufficientFundsError) return undefined;
    throw error;
  }
}

export async function setMontageStatus(
  id: MontageId,
  status: MontageStatus,
  error: string | null = null,
): Promise<boolean> {
  const rows = await sql`
    update montages set status = ${status}, error = ${error} where id = ${id} returning id
  `;
  return rows.length > 0;
}

type TemplateRow = Omit<MontageTemplate, "settings" | "maxSeconds"> & {
  settings: Omit<MontageTemplateSettings, "advanceSettings"> & { advanceSettings?: unknown };
};

type TemplateBase = Omit<MontageTemplate, "maxSeconds">;

const templateFrom = (row: TemplateRow): TemplateBase => ({
  ...row,
  settings: {
    ...row.settings,
    advanceSettings: normalizeAdvanceSettings(row.settings.advanceSettings),
  },
});

async function projectLimitItems(projectId: ProjectId): Promise<MontageLimitItem[]> {
  const rows = await sql<
    {
      itemId: string;
      kind: MediaKind;
      duration: number | null;
      perceptualHash: string | null;
      capturedAt: string | null;
    }[]
  >`
    select
      pi.id as "itemId",
      pi.kind,
      nullif(m.meta->>'duration', '')::float8 as "duration",
      m.perceptual_hash as "perceptualHash",
      nullif(m.meta->>'at', '') as "capturedAt"
    from project_items pi
    join media_items m on m.id = pi.original_id
    where pi.project_id = ${projectId}
  `;
  return rows.map((row) => ({
    itemId: row.itemId,
    kind: row.kind,
    duration: row.duration,
    perceptualHash: row.perceptualHash ?? "",
    capturedAt: row.capturedAt ? new Date(row.capturedAt) : null,
  }));
}

export async function listTemplates(projectId: ProjectId): Promise<MontageTemplate[]> {
  const rows = await sql<TemplateRow[]>`
    select
      id,
      settings,
      cover_id as "coverId",
      about,
      reference_media_id as "referenceMediaId"
    from montage_templates
    order by about -> 'en' ->> 'name'
  `;
  const items = await projectLimitItems(projectId);
  return rows.map((row) => {
    const template = templateFrom(row);
    return {
      ...template,
      maxSeconds: maxMontageSeconds(items, template.settings.advanceSettings),
    };
  });
}

export async function getTemplate(id: TemplateId): Promise<TemplateBase | undefined> {
  const [row] = await sql<TemplateRow[]>`
    select
      id,
      settings,
      cover_id as "coverId",
      about,
      reference_media_id as "referenceMediaId"
    from montage_templates
    where id = ${id}
  `;
  return row === undefined ? undefined : templateFrom(row);
}
