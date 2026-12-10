import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeAdvanceSettings } from "./advance.ts";
import { type MontageLimitItem, maxMontageSeconds } from "./limits.ts";

const cuts = {
  transitions: ["cut" as const],
  dissolveMs: 0,
  maxTransitionMs: 0,
  photos: { minDurationMs: 1000, maxDurationMs: 5000 },
  videos: { minDurationMs: 1000, maxDurationMs: 12_000 },
  onePerDuplicateGroup: false,
};

const item = (overrides: Partial<MontageLimitItem> & { itemId: string }): MontageLimitItem => ({
  kind: "photo",
  duration: null,
  perceptualHash: "",
  capturedAt: null,
  ...overrides,
});

test("a video offers its whole file, a photo offers one still", () => {
  const settings = normalizeAdvanceSettings({ cuts });
  assert.ok(settings);

  assert.equal(
    maxMontageSeconds([item({ itemId: "v", kind: "video", duration: 60 })], settings),
    60,
  );

  const photos = Array.from({ length: 10 }, (_, index) => item({ itemId: `p${index}` }));
  assert.equal(maxMontageSeconds(photos, settings), 50);
});
