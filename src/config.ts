import { readFileSync } from "node:fs";

const packageVersion = (() => {
  try {
    const parsed = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version?: string };
    return parsed.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
})();

export const env = (name: string) => process.env[name]?.trim() || undefined;

export const flag = (name: string) => ["1", "true"].includes(env(name)?.toLowerCase() ?? "");

export const positive = (name: string, fallback: number) => {
  const n = Math.floor(Number(process.env[name]));
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  server: {
    port: () => Number(env("PORT")) || 3000,
    isTest: () => env("NODE_ENV") === "test",
    isProduction: () => (env("NODE_ENV") ?? "").toLowerCase().startsWith("prod"),
    trustProxy: () => flag("TRUST_PROXY"),
    version: () => packageVersion,
  },

  rate: {
    windowMs: () => positive("RATE_LIMIT_WINDOW_MINUTES", 15) * 60000,
    // Один участник скидывает всю галерею мероприятия: на каждый файл приходится start и complete.
    write: () => positive("RATE_LIMIT_WRITE", 5000),
    uploads: () => positive("RATE_LIMIT_UPLOADS", 2000),
    montages: () => positive("RATE_LIMIT_MONTAGES", 5),
    invites: () => positive("RATE_LIMIT_INVITES", 30),
  },

  postgres: {
    url: () => {
      const url = env("POSTGRES_URL") ?? env("DATABASE_URL");
      if (!url) throw new Error("POSTGRES_URL is not set");
      return url;
    },
  },

  auth: {
    sessionTtlDays: () => positive("SESSION_TTL_DAYS", 365),
    emailLoginTtlMinutes: () => positive("EMAIL_LOGIN_TTL_MINUTES", 15),
    rateWindowMs: () => positive("EMAIL_LOGIN_RATE_WINDOW_MINUTES", 15) * 60000,
    emailLoginMaxAttempts: () => positive("EMAIL_LOGIN_MAX_ATTEMPTS", 5),
    rateMaxPerEmail: () => positive("EMAIL_LOGIN_RATE_MAX", 5),
    rateMaxPerIp: () => positive("EMAIL_LOGIN_RATE_MAX_PER_IP", 50),
  },

  review: {
    email: () => env("REVIEW_EMAIL"),
    code: () => env("REVIEW_CODE"),
    enabled: () => Boolean(env("REVIEW_EMAIL") && env("REVIEW_CODE")),
  },

  media: {
    maxFileBytes: () => positive("MEDIA_MAX_FILE_BYTES", 1024 ** 3),
    maxVideoSeconds: () => positive("MEDIA_MAX_VIDEO_SECONDS", 300),
    maxAudioSeconds: () => positive("MEDIA_MAX_AUDIO_SECONDS", 600),
    projectMaxBytes: () => positive("PROJECT_MAX_STORAGE_BYTES", 10 * 1024 ** 3),
    projectMaxFiles: () => positive("PROJECT_MAX_FILES", 1000),
    partBytes: () => positive("MEDIA_UPLOAD_PART_BYTES", 8 * 1024 ** 2),
    uploadTtlSeconds: () => positive("MEDIA_UPLOAD_TTL_SECONDS", 3600),
    uploadStaleSeconds: () => positive("UPLOAD_STALE_SECONDS", 2 * 3600),
    downloadTtlSeconds: () => positive("MEDIA_DOWNLOAD_TTL_SECONDS", 900),
  },

  smtp: {
    timeoutMs: 5000,
    secure: () => flag("SMTP_SECURE"),
    port: () => positive("SMTP_PORT", flag("SMTP_SECURE") ? 465 : 587),
    host: () => env("SMTP_HOST"),
    user: () => env("SMTP_USER"),
    password: () => env("SMTP_PASSWORD"),
    from: () => env("SMTP_FROM"),
    configured: () =>
      Boolean(env("SMTP_HOST") && env("SMTP_USER") && env("SMTP_PASSWORD") && env("SMTP_FROM")),
  },

  s3: {
    endpoint: () => env("S3_ENDPOINT")?.replace(/\/+$/, ""),
    publicEndpoint: () => (env("S3_PUBLIC_ENDPOINT") ?? env("S3_ENDPOINT"))?.replace(/\/+$/, ""),
    bucket: () => env("S3_BUCKET"),
    accessKeyId: () => env("S3_ACCESS_KEY_ID"),
    secretAccessKey: () => env("S3_SECRET_ACCESS_KEY"),
    region: () => env("S3_REGION") ?? "auto",
  },

  push: {
    batch: 100,
    timeoutMs: 5000,
    url: () => (env("PUSH_URL") ?? "https://exp.host/--/api/v2/push/send").trim(),
  },

  worker: {
    token: () => env("INTERNAL_WORKER_TOKEN"),
  },

  montage: {
    maxFiles: () => positive("MONTAGE_MAX_FILES", 500),
    targetSeconds: () => positive("MONTAGE_TARGET_SECONDS", 60),
    viewerWindowSeconds: () => positive("MONTAGE_VIEWER_WINDOW_SECONDS", 20),
  },
};
