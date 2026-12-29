import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisQuote, generationQuote, montageQuote } from "./quote.ts";

test("a song costs the same whatever its length; markup is the only change", () => {
  const price = { prompt: 0, completion: 0, request: 100_000_000 };
  assert.deepEqual(generationQuote(price, 0), { estimate: 100_000_000, maximum: 100_000_000 });
  assert.deepEqual(generationQuote(price, 25), { estimate: 125_000_000, maximum: 125_000_000 });
});

test("analysis and montage give an estimate and a higher hard maximum with markup", () => {
  const price = { prompt: 150, completion: 470, request: 0 };
  const analysis = analysisQuote([{ kind: "photo", duration: null }], price, 10);
  assert.equal(analysis.estimate, Math.ceil((1300 * 150 + 1300 * 470) * 1.1));
  assert.equal(analysis.maximum, Math.ceil((1300 * 150 + 1300 * 470) * 4 * 1.1));
  assert.ok(analysis.maximum >= analysis.estimate);

  const montage = montageQuote(181, price, 0, "high");
  assert.ok(montage.maximum > montage.estimate);
  assert.equal(montage.maximum, montage.estimate * 2);

  const withMarkup = montageQuote(181, price, 25, "high");
  assert.equal(withMarkup.estimate, Math.ceil(montage.estimate * 1.25));
  assert.equal(withMarkup.maximum, Math.ceil(montage.maximum * 1.25));
});
