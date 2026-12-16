import assert from "node:assert/strict";
import { test } from "node:test";
import { generationQuote } from "./quote.ts";

test("a song costs the same whatever its length; markup is the only change", () => {
  const price = { prompt: 0, completion: 0, request: 100_000_000 };
  assert.equal(generationQuote(price, 0), 100_000_000);
  assert.equal(generationQuote(price, 25), 125_000_000);
});
