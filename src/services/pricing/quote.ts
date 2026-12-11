import type { MediaKind } from "../../types/mediaItem.ts";
import type { MontageLevel } from "../../types/montage.ts";
import type { AnalysisLevel } from "../../types/project.ts";
import type { Price } from "./catalog.ts";

export type QuoteItem = {
  kind: MediaKind;
  level: AnalysisLevel;
  duration: number | null;
};

const DEFAULT_SECONDS = 10;

const MONTAGE_SCALE: Record<MontageLevel, number> = { low: 1, medium: 1.5, high: 3 };

const tokens = (item: QuoteItem): { input: number; output: number } => {
  const duration = item.duration && item.duration > 0 ? item.duration : DEFAULT_SECONDS;
  if (item.kind === "photo") return { input: 1300, output: 300 };
  if (item.kind === "audio") return { input: 500 + Math.ceil(duration * 6), output: 400 };
  if (item.level === "medium" || item.level === "high") {
    const segmentSeconds = item.level === "high" ? 10 : 20;
    const segments = Math.max(1, Math.ceil(duration / segmentSeconds));
    return {
      input: 500 + Math.ceil(duration * 6) + segments * 900,
      output: 300 + segments * 400,
    };
  }
  return { input: 2000, output: 500 };
};

export function withMarkup(cost: number, markup: number): number {
  return Math.ceil(cost * (1 + markup / 100));
}

export function analysisQuote(items: QuoteItem[], price: Price, markup: number): number {
  let input = 0;
  let output = 0;
  for (const item of items) {
    const one = tokens(item);
    input += one.input;
    output += one.output;
  }
  return withMarkup(input * price.prompt + output * price.completion, markup);
}

export function montageQuote(
  shots: number,
  price: Price,
  markup: number,
  level: MontageLevel,
): number {
  const scale = MONTAGE_SCALE[level];
  const input = Math.ceil((20_000 + 2_000 * Math.max(1, shots)) * scale);
  const output = Math.ceil(20_000 * scale);
  return withMarkup(input * price.prompt + output * price.completion, markup);
}
