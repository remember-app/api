import { sql } from "../../integrations/db/index.ts";
import type { MontageLevel } from "../../types/montage.ts";
import type { AnalysisLevel } from "../../types/project.ts";
import {
  AI_MODEL_KEY,
  ANALYSIS_LEVEL_KEY,
  BILLING_KEY,
  type Billing,
  DEFAULT_AI_MODEL,
  DEFAULT_ANALYSIS_LEVEL,
  DEFAULT_BILLING,
  DEFAULT_INVITE_REWARDS,
  DEFAULT_MONTAGE_LEVEL,
  DEFAULT_STORAGE_PRICE,
  INVITE_REWARDS_KEY,
  type InviteRewards,
  MONTAGE_LEVEL_KEY,
  type Reward,
  STORAGE_PRICE_KEY,
  type StoragePrice,
} from "./defaults.ts";

const LEVELS = ["low", "medium", "high"] as const;

const setting = async (key: string): Promise<unknown> => {
  const [row] = await sql<{ value: unknown }[]>`
    select value from settings where key = ${key}
  `;
  if (!row) throw new Error(`setting "${key}" is missing`);
  return row.value;
};

const optionalSetting = async (key: string): Promise<unknown> => {
  const [row] = await sql<{ value: unknown }[]>`
    select value from settings where key = ${key}
  `;
  return row?.value;
};

const level = <T extends string>(value: unknown, key: string, fallback: T): T => {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string" || !(LEVELS as readonly string[]).includes(value)) {
    throw new Error(`setting "${key}" is not a level`);
  }
  return value as T;
};

const amount = (value: unknown, key: string, what: string): number => {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error(`setting "${key}" has an invalid ${what}`);
  }
  return number;
};

export async function analysisLevel(): Promise<AnalysisLevel> {
  return level(
    await optionalSetting(ANALYSIS_LEVEL_KEY),
    ANALYSIS_LEVEL_KEY,
    DEFAULT_ANALYSIS_LEVEL,
  );
}

export async function montageLevel(): Promise<MontageLevel> {
  return level(await optionalSetting(MONTAGE_LEVEL_KEY), MONTAGE_LEVEL_KEY, DEFAULT_MONTAGE_LEVEL);
}

const reward = (value: unknown, key: string, side: string): Reward => {
  if (typeof value !== "object" || value === null) {
    throw new Error(`setting "${key}" has no ${side} reward`);
  }
  const row = value as Record<string, unknown>;
  return {
    money: amount(row.money, key, `${side} money`),
    storage: amount(row.storage, key, `${side} storage`),
  };
};

export async function inviteRewards(): Promise<InviteRewards> {
  const value = await optionalSetting(INVITE_REWARDS_KEY);
  if (value === undefined || value === null) return DEFAULT_INVITE_REWARDS;
  if (typeof value !== "object" || value === null) {
    throw new Error(`setting "${INVITE_REWARDS_KEY}" is not an object`);
  }
  const row = value as Record<string, unknown>;
  return {
    sender: reward(row.sender, INVITE_REWARDS_KEY, "sender"),
    invitee: reward(row.invitee, INVITE_REWARDS_KEY, "invitee"),
  };
}

export async function billing(): Promise<Billing> {
  const value = await optionalSetting(BILLING_KEY);
  if (value === undefined || value === null) return DEFAULT_BILLING;
  if (typeof value !== "object" || value === null) {
    throw new Error(`setting "${BILLING_KEY}" is not an object`);
  }
  const row = value as Record<string, unknown>;
  return { markup: amount(row.markup, BILLING_KEY, "markup") };
}

export async function storagePrice(): Promise<StoragePrice> {
  const value = await optionalSetting(STORAGE_PRICE_KEY);
  if (value === undefined || value === null) return DEFAULT_STORAGE_PRICE;
  if (typeof value !== "object" || value === null) {
    throw new Error(`setting "${STORAGE_PRICE_KEY}" is not an object`);
  }
  const row = value as Record<string, unknown>;
  return { perMb: amount(row.perMb, STORAGE_PRICE_KEY, "price") };
}

export async function aiModel(): Promise<string> {
  const value = await optionalSetting(AI_MODEL_KEY);
  if (value === undefined || value === null) return DEFAULT_AI_MODEL;
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`setting "${AI_MODEL_KEY}" is not a model name`);
  }
  return value.trim();
}

export { setting };
