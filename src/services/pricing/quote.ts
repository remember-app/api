import type { MediaKind } from "../../types/mediaItem.ts";
import type { MontageLevel } from "../../types/montage.ts";
import { MONTAGE_BASE_TURNS, montageTurns } from "../montage/limits.ts";
import type { Price } from "./catalog.ts";

export type QuoteItem = {
  kind: MediaKind;
  duration: number | null;
};

/** Ориентир и жёсткий максимум списания; оба уже с наценкой сервиса. */
export type ChargeAmounts = {
  estimate: number;
  maximum: number;
};

const DEFAULT_SECONDS = 10;

const VIDEO_FPS = 5;
const VIDEO_FRAME_TOKENS = { input: 90, output: 40 };
// Насколько максимальный расход анализа может превысить расчётный: модель иногда
// пишет длинный разбор, а длительность ответа заранее не ограничена.
const ANALYSIS_MAX_FACTOR = 4;

const MONTAGE_SCALE: Record<MontageLevel, number> = { low: 1, medium: 1.5, high: 3 };
// Запас поверх ориентира монтажа: разброс длительности ответов и повторы внутри хода.
const MONTAGE_MAX_FACTOR = 2;

const tokens = (item: QuoteItem): { input: number; output: number } => {
  const duration = item.duration && item.duration > 0 ? item.duration : DEFAULT_SECONDS;
  if (item.kind === "photo") return { input: 1300, output: 1300 };
  if (item.kind === "audio") {
    return { input: 500 + Math.ceil(duration * 6), output: Math.ceil(400 + duration * 20) };
  }
  // The worker sends the whole video at five frames per second.
  const frames = Math.max(1, Math.ceil(duration * VIDEO_FPS));
  return {
    input: 500 + Math.ceil(duration * 6) + frames * VIDEO_FRAME_TOKENS.input,
    output: 300 + frames * VIDEO_FRAME_TOKENS.output,
  };
};

export function withMarkup(cost: number, markup: number): number {
  return Math.ceil(cost * (1 + markup / 100));
}

function amounts(rawEstimate: number, multiplier: number, markup: number): ChargeAmounts {
  const estimate = withMarkup(Math.ceil(rawEstimate), markup);
  const maximum = withMarkup(Math.ceil(rawEstimate * multiplier), markup);
  return { estimate, maximum: Math.max(estimate, maximum) };
}

export function addAmounts(...parts: ChargeAmounts[]): ChargeAmounts {
  return parts.reduce(
    (sum, part) => ({
      estimate: sum.estimate + part.estimate,
      maximum: sum.maximum + part.maximum,
    }),
    { estimate: 0, maximum: 0 },
  );
}

export function generationQuote(price: Price, markup: number): ChargeAmounts {
  const amount = withMarkup(price.request, markup);
  return { estimate: amount, maximum: amount };
}

export function analysisQuote(items: QuoteItem[], price: Price, markup: number): ChargeAmounts {
  let raw = 0;
  for (const item of items) {
    const one = tokens(item);
    raw += one.input * price.prompt + one.output * price.completion;
  }
  return amounts(raw, ANALYSIS_MAX_FACTOR, markup);
}

export function montageQuote(
  shots: number,
  price: Price,
  markup: number,
  level: MontageLevel,
): ChargeAmounts {
  const scale = MONTAGE_SCALE[level];
  // Ходов стало больше с ростом заказа; оценка растёт вместе с бюджетом ходов.
  const growth = montageTurns(level, shots) / MONTAGE_BASE_TURNS[level];
  const input = Math.ceil((20_000 + 2_000 * Math.max(1, shots)) * scale * growth);
  const output = Math.ceil(20_000 * scale * growth);
  const raw = input * price.prompt + output * price.completion;
  return amounts(raw, MONTAGE_MAX_FACTOR, markup);
}
