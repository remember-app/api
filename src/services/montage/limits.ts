import type { MediaKind } from "../../types/mediaItem.ts";
import type { MontageAdvanceSetting, MontageLevel } from "../../types/montage.ts";

export type MontageLimitItem = {
  itemId: string;
  kind: MediaKind;
  duration: number | null;
  perceptualHash: string;
  capturedAt: Date | null;
};

// Keep in sync with projects/montage/src/harness/policies.py.
export const MONTAGE_BASE_TURNS: Record<MontageLevel, number> = {
  low: 10,
  medium: 20,
  high: 40,
};

export const MONTAGE_FILES_PER_EXTRA_TURN: Record<MontageLevel, number> = {
  low: 20,
  medium: 15,
  high: 10,
};

export function montageTurns(level: MontageLevel, files: number): number {
  const extra = Math.ceil(Math.max(0, files) / MONTAGE_FILES_PER_EXTRA_TURN[level]);
  return MONTAGE_BASE_TURNS[level] + (files > 0 ? extra : 0);
}

const DEFAULT_PHOTO_MAX_MS = 6000;
const DEFAULT_VIDEO_MAX_MS = 10_000;
const MAX_SECONDS = 600;
const DUPLICATE_BITS = 10;
const DUPLICATE_SECONDS = 30;

function bitsOf(hash: string): bigint | null {
  if (!/^[0-9a-fA-F]{16}$/.test(hash)) return null;
  return BigInt(`0x${hash}`);
}

function similar(first: MontageLimitItem, second: MontageLimitItem): boolean {
  const left = bitsOf(first.perceptualHash);
  const right = bitsOf(second.perceptualHash);
  if (left === null || right === null) return false;
  let diff = left ^ right;
  let distance = 0;
  while (diff > 0n) {
    distance += Number(diff & 1n);
    diff >>= 1n;
  }
  if (distance > DUPLICATE_BITS) return false;
  if (first.capturedAt && second.capturedAt) {
    return (
      Math.abs(first.capturedAt.getTime() - second.capturedAt.getTime()) <= DUPLICATE_SECONDS * 1000
    );
  }
  return true;
}

/** itemId → group label for items that show the same moment. */
export function duplicateGroups(items: readonly MontageLimitItem[]): Map<string, string> {
  const parent = items.map((_, index) => index);
  const find = (index: number): number => {
    const parentOf = parent[index] ?? index;
    if (parentOf === index) return index;
    const root = find(parentOf);
    parent[index] = root;
    return root;
  };
  const union = (first: number, second: number): void => {
    const left = find(first);
    const right = find(second);
    if (left !== right) parent[right] = left;
  };
  for (let first = 0; first < items.length; first += 1) {
    for (let second = first + 1; second < items.length; second += 1) {
      const left = items[first];
      const right = items[second];
      if (left && right && similar(left, right)) union(first, second);
    }
  }
  const grouped = new Map<number, string[]>();
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!item) continue;
    const root = find(index);
    const members = grouped.get(root) ?? [];
    members.push(item.itemId);
    grouped.set(root, members);
  }
  const result = new Map<string, string>();
  let number = 0;
  for (const members of grouped.values()) {
    if (members.length < 2) continue;
    number += 1;
    const label = `g${number}`;
    for (const itemId of members) result.set(itemId, label);
  }
  return result;
}

export function maxMontageSeconds(
  items: readonly MontageLimitItem[],
  advanceSettings: MontageAdvanceSetting | null,
): number {
  if (items.length === 0) return 0;
  const cuts = advanceSettings?.cuts ?? null;
  const photoSeconds = Math.max(0, (cuts?.photos?.maxDurationMs ?? DEFAULT_PHOTO_MAX_MS) / 1000);
  const videoSeconds = Math.max(0, (cuts?.videos?.maxDurationMs ?? DEFAULT_VIDEO_MAX_MS) / 1000);
  const groups = cuts?.onePerDuplicateGroup ? duplicateGroups(items) : new Map<string, string>();
  const best = new Map<string, number>();
  for (const item of items) {
    const choice = groups.get(item.itemId) ?? item.itemId;
    // A photo plays once. A video is cut into any number of non-overlapping pieces,
    // so the whole file is available.
    const contribution =
      item.kind === "photo" ? photoSeconds : Math.max(0, item.duration ?? videoSeconds);
    const current = best.get(choice);
    if (current === undefined || contribution > current) best.set(choice, contribution);
  }
  let total = 0;
  for (const contribution of best.values()) total += contribution;
  return Math.min(MAX_SECONDS, Number.isFinite(total) ? total : MAX_SECONDS);
}
