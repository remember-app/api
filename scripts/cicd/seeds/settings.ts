import { sql } from "../../../src/integrations/db/index.ts";
import {
  AI_MODEL_KEY,
  ANALYSIS_GRADING_IMPORTANCE_KEY,
  ANALYSIS_GRADING_QUALITY_KEY,
  ANALYSIS_LEVEL_KEY,
  BILLING_KEY,
  DEFAULT_AI_MODEL,
  DEFAULT_ANALYSIS_GRADING_IMPORTANCE,
  DEFAULT_ANALYSIS_GRADING_QUALITY,
  DEFAULT_ANALYSIS_LEVEL,
  DEFAULT_BILLING,
  DEFAULT_INVITE_REWARDS,
  DEFAULT_MONTAGE_LEVEL,
  DEFAULT_MUSIC_GRADING,
  DEFAULT_STORAGE_PRICE,
  INVITE_REWARDS_KEY,
  MONTAGE_LEVEL_KEY,
  MUSIC_GRADING_KEY,
  STORAGE_PRICE_KEY,
} from "../../../src/services/settings/defaults.ts";

type Json = Parameters<typeof sql.json>[0];

const SETTINGS: { key: string; value: Json }[] = [
  {
    key: INVITE_REWARDS_KEY,
    value: DEFAULT_INVITE_REWARDS,
  },
  {
    key: ANALYSIS_GRADING_IMPORTANCE_KEY,
    value: DEFAULT_ANALYSIS_GRADING_IMPORTANCE,
  },
  {
    key: ANALYSIS_GRADING_QUALITY_KEY,
    value: DEFAULT_ANALYSIS_GRADING_QUALITY,
  },
  {
    key: MUSIC_GRADING_KEY,
    value: DEFAULT_MUSIC_GRADING,
  },
  {
    key: ANALYSIS_LEVEL_KEY,
    value: DEFAULT_ANALYSIS_LEVEL,
  },
  {
    key: MONTAGE_LEVEL_KEY,
    value: DEFAULT_MONTAGE_LEVEL,
  },
  {
    key: BILLING_KEY,
    value: DEFAULT_BILLING,
  },
  {
    key: STORAGE_PRICE_KEY,
    value: DEFAULT_STORAGE_PRICE,
  },
  {
    key: AI_MODEL_KEY,
    value: DEFAULT_AI_MODEL,
  },
];

export async function seedSettings(): Promise<void> {
  // The single grading list became three scored blocks; drop the leftover.
  // Token prices were replaced by catalog estimates and the settled cost.
  await sql`
    delete from settings
    where key in ('analysis.grading', 'ai.providerRates', 'analysis.price', 'montage.price')
  `;
  for (const setting of SETTINGS) {
    await sql`
      insert into settings (key, value)
      values (${setting.key}, ${sql.json(setting.value)})
      on conflict (key) do update set value = excluded.value
    `;
    console.log(`essentials: setting ${setting.key}`);
  }
}
