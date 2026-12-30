import type { FastifyInstance } from "fastify";

const TOKEN = /^[0-9A-Z]{6}$/;

const PAGE_HEAD = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Remember</title>
<style>
:root { color-scheme: light dark; --fg: #1c1c1e; --bg: #fff; --muted: #6b6b76; --accent: #4b5bff; }
@media (prefers-color-scheme: dark) {
  :root { --fg: #f4f4fa; --bg: #0b0b12; --muted: #9a9aad; }
}
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 1.0625rem/1.5 -apple-system, system-ui, sans-serif;
  color: var(--fg);
  background: var(--bg);
}
main { max-width: 22rem; padding: 2rem 1.5rem; text-align: center; }
h1 { margin: 0 0 0.75rem; font-size: 1.8rem; }
p { margin: 0 0 1.5rem; color: var(--muted); }
a { display: inline-block; padding: 0.9rem 1.4rem; border-radius: 999px; background: var(--accent); color: #fff; text-decoration: none; font-weight: 600; }
</style>
</head>
<body>
<main>
<h1>Remember</h1>
`;

const PAGE_END = `</main>
</body>
</html>`;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function normalizeInviteToken(raw: string | undefined): string | null {
  const token = raw?.trim().toUpperCase() ?? "";
  return TOKEN.test(token) ? token : null;
}

export function invitePage(raw: string | undefined): { token: string | null; html: string } {
  const token = normalizeInviteToken(raw);
  if (!token) {
    return {
      token: null,
      html: `${PAGE_HEAD}<p>Приглашение не найдено или ссылка неполная.<br>Invitation not found or the link is incomplete.</p>${PAGE_END}`,
    };
  }
  const href = `remember://invite?token=${encodeURIComponent(token)}`;
  return {
    token,
    html: `${PAGE_HEAD}<p>Открываем приглашение в приложении…<br>Opening the invitation in the app…</p><a href="${escapeHtml(href)}">Открыть в приложении / Open app</a><script>location.replace(${JSON.stringify(href)});</script>${PAGE_END}`,
  };
}

export function inviteRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { token?: string } }>("/invite", (request, reply) => {
    const page = invitePage(request.query.token);
    reply
      .code(page.token ? 200 : 404)
      .type("text/html; charset=utf-8")
      .headers({
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      });
    return page.html;
  });
}
