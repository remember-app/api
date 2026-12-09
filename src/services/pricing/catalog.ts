export type Price = {
  prompt: number;
  completion: number;
};

const CATALOG_URL = "https://openrouter.ai/api/v1/models";
const CACHE_MS = 60 * 60 * 1000;
const FALLBACK: Price = { prompt: 150, completion: 470 };

let cache: { at: number; models: Map<string, Price> } | null = null;

const nanos = (value: unknown): number | undefined => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 1_000_000_000) : undefined;
};

async function load(): Promise<Map<string, Price>> {
  const response = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`model catalog refused the request: ${response.status}`);
  const payload = (await response.json()) as {
    data?: { id?: string; pricing?: { prompt?: string; completion?: string } }[];
  };
  const models = new Map<string, Price>();
  for (const model of payload.data ?? []) {
    if (!model.id) continue;
    const prompt = nanos(model.pricing?.prompt);
    const completion = nanos(model.pricing?.completion);
    if (prompt !== undefined && completion !== undefined) {
      models.set(model.id, { prompt, completion });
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
