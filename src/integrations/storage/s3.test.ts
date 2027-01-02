import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadUrl } from "./s3.ts";

const keys = [
  "S3_ENDPOINT",
  "S3_PUBLIC_ENDPOINT",
  "S3_BUCKET",
  "S3_REGION",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;
const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

function setEnv(overrides: Partial<Record<(typeof keys)[number], string>>) {
  for (const key of keys) process.env[key] = overrides[key] ?? saved[key];
}

test.after(() => {
  for (const key of keys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

test("link signs for the S3 endpoint and hands out the public host", async () => {
  setEnv({
    S3_ENDPOINT: "https://s3.internal.example",
    S3_PUBLIC_ENDPOINT: "https://storage.example",
    S3_BUCKET: "remember-prod",
    S3_REGION: "hel1",
    S3_ACCESS_KEY_ID: "test-key",
    S3_SECRET_ACCESS_KEY: "test-secret",
  });
  const url = await downloadUrl("remember/photo/1", 900);
  assert.ok(url.startsWith("https://storage.example/remember-prod/remember/photo/1?"));
  assert.match(url, /X-Amz-Signature=/);
  assert.match(url, /X-Amz-Credential=test-key%2F\d{8}%2Fhel1%2Fs3%2Faws4_request/);
});

test("link keeps the endpoint host when there is no public endpoint", async () => {
  setEnv({
    S3_ENDPOINT: "https://s3.internal.example",
    S3_PUBLIC_ENDPOINT: "",
    S3_BUCKET: "remember",
    S3_REGION: "garage",
    S3_ACCESS_KEY_ID: "test-key",
    S3_SECRET_ACCESS_KEY: "test-secret",
  });
  const url = await downloadUrl("remember/photo/1", 900);
  assert.ok(url.startsWith("https://s3.internal.example/remember/remember/photo/1?"));
});
