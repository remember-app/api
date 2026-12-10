import type { MontageAdvanceSetting } from "../../types/montage.ts";

type Check = (value: unknown) => string | null;
type Shape = { [key: string]: Shape | Check };

const oneOf =
  (values: readonly string[]): Check =>
  (value) =>
    typeof value === "string" && values.includes(value)
      ? null
      : `must be one of ${values.join(", ")}`;

const oneOfNumbers =
  (values: readonly number[]): Check =>
  (value) =>
    typeof value === "number" && values.includes(value)
      ? null
      : `must be one of ${values.join(", ")}`;

const range =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
      ? null
      : `must be a number from ${min} to ${max}`;

const boolean: Check = (value) => (typeof value === "boolean" ? null : "must be a boolean");

const color: Check = (value) =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? null : "must be a #rrggbb color";

const transitions: Check = (value) => {
  if (!Array.isArray(value) || value.length === 0) return "must be a non-empty array";
  const allowed = ["cut", "dissolve", "dip_black", "flash"];
  if (value.some((one) => typeof one !== "string" || !allowed.includes(one))) {
    return `must contain only ${allowed.join(", ")}`;
  }
  if (new Set(value).size !== value.length) return "must not repeat a transition";
  return null;
};

const SHAPE: Shape = {
  frame: {
    background: oneOf(["black", "blur", "color"]),
    color,
    blurPx: range(0, 100),
    // "cover" (fill and crop) is disabled for now.
    // fit: oneOf(["contain", "cover"]),
    fit: oneOf(["contain"]),
  },
  photos: {
    motion: oneOf(["none", "zoom_in", "zoom_out", "auto"]),
    zoomPct: range(0, 100),
    panPct: range(0, 100),
  },
  cuts: {
    transitions,
    dissolveMs: range(0, 2_000),
    maxTransitionMs: range(0, 3_000),
    photos: {
      minDurationMs: range(500, 10_000),
      maxDurationMs: range(1_000, 30_000),
    },
    videos: {
      minDurationMs: range(500, 10_000),
      maxDurationMs: range(1_000, 30_000),
    },
    onePerDuplicateGroup: boolean,
  },
  speech: {
    protectPhrases: boolean,
    paddingMs: range(0, 1_000),
    maxStretchMs: range(0, 3_000),
    avoidOverlap: boolean,
    minPhraseMs: range(0, 10_000),
  },
  music: {
    useSections: boolean,
    fadeInMs: range(0, 5_000),
    fadeOutMs: range(0, 5_000),
    tailMs: range(0, 10_000),
    masterGain: range(0, 2),
    crossfadeMs: range(0, 5_000),
    trimSilence: boolean,
  },
  rhythm: {
    beatSync: boolean,
    toleranceMs: range(0, 1_000),
  },
  audio: {
    ducking: {
      threshold: range(0.0009, 1),
      ratio: range(1, 20),
      attackMs: range(1, 2_000),
      releaseMs: range(1, 9_000),
    },
    loudness: {
      targetLufs: range(-30, -5),
      truePeakDb: range(-9, 0),
      rangeLu: range(1, 20),
    },
    liveGain: range(0, 2),
    declickMs: range(0, 1_000),
    normalizeClips: boolean,
    musicToLiveMaxRatio: range(0, 2),
  },
  output: {
    fps: oneOfNumbers([24, 25, 30, 50, 60]),
    crf: range(14, 30),
    preset: oneOf(["veryfast", "fast", "medium", "slow"]),
    audioBitrateKbps: range(64, 320),
  },
};

function walk(value: unknown, shape: Shape, path: string, problems: string[]): void {
  if (value === null || value === undefined) return;
  if (typeof value !== "object" || Array.isArray(value)) {
    problems.push(`${path} must be an object or null`);
    return;
  }
  for (const [key, field] of Object.entries(value as Record<string, unknown>)) {
    const nested = shape[key];
    if (nested === undefined) {
      problems.push(`${path}.${key} is unknown`);
      continue;
    }
    const fieldPath = `${path}.${key}`;
    if (typeof nested === "function") {
      if (field === null || field === undefined) continue;
      const problem = nested(field);
      if (problem !== null) problems.push(`${fieldPath} ${problem}`);
    } else {
      walk(field, nested, fieldPath, problems);
    }
  }
}

function cross(value: unknown, problems: string[]): void {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return;
  const cuts = (value as Record<string, unknown>).cuts;
  if (cuts === null || typeof cuts !== "object" || Array.isArray(cuts)) return;
  const record = cuts as Record<string, unknown>;
  const dissolve = record.dissolveMs;
  const transition = record.maxTransitionMs;
  for (const kind of ["photos", "videos"]) {
    const block = record[kind];
    if (block === null || typeof block !== "object" || Array.isArray(block)) continue;
    const lengths = block as Record<string, unknown>;
    const min = lengths.minDurationMs;
    const max = lengths.maxDurationMs;
    if (typeof min === "number" && typeof max === "number" && min > max) {
      problems.push(`advanceSettings.cuts.${kind}.minDurationMs must not exceed maxDurationMs`);
    }
    if (typeof dissolve === "number" && typeof min === "number" && dissolve >= min) {
      problems.push(
        `advanceSettings.cuts.dissolveMs must be shorter than cuts.${kind}.minDurationMs`,
      );
    }
  }
  if (typeof transition === "number" && typeof dissolve === "number" && transition < dissolve) {
    problems.push("advanceSettings.cuts.maxTransitionMs must not be shorter than dissolveMs");
  }
}

function normalize(value: unknown, shape: Shape): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(shape)) {
    result[key] =
      typeof field === "function" ? (record[key] ?? null) : normalize(record[key], field);
  }
  return result;
}

export function validateAdvanceSettings(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  const problems: string[] = [];
  walk(value, SHAPE, "advanceSettings", problems);
  cross(value, problems);
  return problems;
}

export function normalizeAdvanceSettings(value: unknown): MontageAdvanceSetting | null {
  if (value === null || value === undefined) return null;
  return normalize(value, SHAPE) as MontageAdvanceSetting;
}

export type AdvanceChange = {
  path: string;
  value: unknown;
};

export function advancePathExists(path: string): boolean {
  const keys = path.split(".");
  let shape: Shape = SHAPE;
  for (const [index, key] of keys.entries()) {
    const nested = shape[key];
    if (nested === undefined) return false;
    if (index === keys.length - 1) return typeof nested === "function";
    if (typeof nested === "function") return false;
    shape = nested;
  }
  return false;
}

export function applyAdvanceChanges(
  settings: MontageAdvanceSetting,
  changes: readonly AdvanceChange[],
): MontageAdvanceSetting {
  const next = structuredClone(settings) as unknown as Record<string, unknown>;
  for (const change of changes) {
    const keys = change.path.split(".");
    const leaf = keys.pop();
    if (leaf === undefined || leaf === "") continue;
    let node = next;
    for (const key of keys) {
      const child = node[key];
      if (child === null || typeof child !== "object" || Array.isArray(child)) {
        node[key] = {};
      }
      node = node[key] as Record<string, unknown>;
    }
    node[leaf] = structuredClone(change.value);
  }
  return normalize(next, SHAPE) as MontageAdvanceSetting;
}
