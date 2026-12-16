export type Price = {
  prompt: number;
  completion: number;
  /** Стоимость одного запроса в нанодолларах; у музыки длина в неё не входит. */
  request: number;
};

const CATALOG_URL = "https://openrouter.ai/api/v1/models";
const CACHE_MS = 60 * 60 * 1000;
const FALLBACK: Price = { prompt: 150, completion: 470, request: 0 };
const MUSIC_REQUEST_FALLBACK = 100_000_000; // $0.10 — цена песни, если каталог недоступен

export const MUSIC_MODEL = "google/lyria-4";

/** Как модель подписывается автором песни: «google/lyria-4» → «Lyria 4». */
export const MUSIC_AUTHOR = (MUSIC_MODEL.split("/").pop() ?? MUSIC_MODEL)
  .split("-")
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(" ");

let cache: { at: number; models: Map<string, Price> } | null = null;

const nanos = (value: unknown): number | undefined => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 1_000_000_000) : undefined;
};

async function load(): Promise<Map<string, Price>> {
  const response = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`model catalog refused the request: ${response.status}`);
  const payload = (await response.json()) as {
    data?: {
      id?: string;
      pricing?: { prompt?: string; completion?: string; request?: string };
    }[];
  };
  const models = new Map<string, Price>();
  for (const model of payload.data ?? []) {
    if (!model.id) continue;
    const prompt = nanos(model.pricing?.prompt);
    const completion = nanos(model.pricing?.completion);
    if (prompt !== undefined && completion !== undefined) {
      models.set(model.id, { prompt, completion, request: nanos(model.pricing?.request) ?? 0 });
    }
  }
  return models;
}

export async function modelPrice(model: string): Promise<Price> {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_MS) {
    try {
      cache = { at: now, models: await load() };
    } catch {
      cache = cache ?? { at: now, models: new Map() };
    }
  }
  return cache.models.get(model) ?? FALLBACK;
}

/** Цена одной песни: у музыки плата за запрос, а не за минуту. */
export async function musicPrice(): Promise<Price> {
  const price = await modelPrice(MUSIC_MODEL);
  return { ...price, request: price.request || MUSIC_REQUEST_FALLBACK };
}
