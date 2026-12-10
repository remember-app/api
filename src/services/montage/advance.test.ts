import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advancePathExists,
  applyAdvanceChanges,
  normalizeAdvanceSettings,
  validateAdvanceSettings,
} from "./advance.ts";

test("null stays null and a partial block fills every leaf", () => {
  assert.equal(normalizeAdvanceSettings(null), null);
  const normalized = normalizeAdvanceSettings({ frame: { background: "blur" } });
  assert.deepEqual(normalized?.frame, {
    background: "blur",
    color: null,
    blurPx: null,
    fit: null,
  });
  assert.equal(normalized?.cuts, null);
});

test("unknown keys and bad values are rejected", () => {
  const problems = validateAdvanceSettings({
    frame: { background: "spin", unknown: 1 },
    cuts: { photos: { minDurationMs: 9000, maxDurationMs: 3000 }, dissolveMs: 100 },
    photos: { motion: "spin" },
    audio: { musicToLiveMaxRatio: 9 },
  });
  assert.ok(problems.some((one) => one.includes("unknown")));
  assert.ok(problems.some((one) => one.includes("minDurationMs")));
  assert.ok(problems.some((one) => one.includes("photos.motion")));
  assert.ok(problems.some((one) => one.includes("musicToLiveMaxRatio")));
});

test("a template block passes", () => {
  const settings = {
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 600,
      maxTransitionMs: 1000,
      photos: { minDurationMs: 3000, maxDurationMs: 5000 },
      videos: { minDurationMs: 1500, maxDurationMs: 10_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 200,
      maxStretchMs: 1200,
      avoidOverlap: true,
      minPhraseMs: 300,
    },
    music: {
      useSections: true,
      fadeInMs: 600,
      fadeOutMs: 800,
      tailMs: 2000,
      masterGain: 0.6,
      crossfadeMs: 800,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: null,
      loudness: null,
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
  };
  assert.deepEqual(validateAdvanceSettings(settings), []);
});

test("preference changes land on the nested key and keep the rest", () => {
  const base = normalizeAdvanceSettings({});
  assert.ok(base);
  const patched = applyAdvanceChanges(base, [
    { path: "cuts.onePerDuplicateGroup", value: true },
    { path: "photos.motion", value: "zoom_in" },
  ]);
  assert.equal(patched.cuts?.onePerDuplicateGroup, true);
  assert.equal(patched.photos?.motion, "zoom_in");
  assert.equal(patched.cuts?.photos, null);
  assert.deepEqual(validateAdvanceSettings(patched), []);
});

test("preference paths must land on a known setting", () => {
  assert.equal(advancePathExists("cuts.onePerDuplicateGroup"), true);
  assert.equal(advancePathExists("cuts.photos.minDurationMs"), true);
  assert.equal(advancePathExists("audio.ducking.threshold"), true);
  assert.equal(advancePathExists("cuts.unknown"), false);
  assert.equal(advancePathExists("cuts"), false);
});
