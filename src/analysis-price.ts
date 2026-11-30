import type { AnalysisPrice } from "./services/settings/defaults.ts";
import type { MediaKind } from "./types/mediaItem.ts";
import type { AnalysisLevel } from "./types/project.ts";

export type AnalysisPriced = {
  kind: MediaKind;
  level: AnalysisLevel;
  duration: number | null;
};

export function analysisCost(price: AnalysisPrice, item: AnalysisPriced): number {
  const rate = price[item.kind]?.[item.level];
  if (!rate) throw new Error(`analysis.price has no rate for ${item.kind} ${item.level}`);
  if (rate.unit === "file") return rate.tokens;
  return rate.tokens * (item.duration ?? 0);
}

// Balances are whole tokens, so the total of fractional rates is rounded up once.
export function quoteTokens(price: AnalysisPrice, items: AnalysisPriced[]): number {
  return Math.ceil(items.reduce((sum, item) => sum + analysisCost(price, item), 0));
}
