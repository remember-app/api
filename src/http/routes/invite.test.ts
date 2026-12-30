import assert from "node:assert/strict";
import { test } from "node:test";
import { invitePage, normalizeInviteToken } from "./invite.ts";

test("invite page opens the app with the normalized code", () => {
  assert.equal(normalizeInviteToken(" abc123 "), "ABC123");
  assert.equal(normalizeInviteToken("ABC12"), null);
  assert.equal(normalizeInviteToken(undefined), null);

  const page = invitePage("abc123");
  assert.equal(page.token, "ABC123");
  assert.match(page.html, /remember:\/\/invite\?token=ABC123/);
  assert.match(page.html, /location\.replace\("remember:\/\/invite\?token=ABC123"\)/);
});

test("invite page is a plain not-found page for missing or broken codes", () => {
  const page = invitePage("nope!");
  assert.equal(page.token, null);
  assert.doesNotMatch(page.html, /remember:\/\//);
});
