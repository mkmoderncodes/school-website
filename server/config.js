// Central configuration. Values come from environment variables, optionally
// loaded from server/.env (a simple KEY=VALUE file; never commit it).
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    let v = m[2];
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}
loadEnvFile(path.join(__dirname, ".env"));

const env = process.env;
const bool = (v, d = false) =>
  v === undefined || v === "" ? d : /^(1|true|yes|on)$/i.test(v);

const SITE_URL = (env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

module.exports = {
  ROOT,
  PORT: Number(env.PORT) || 4000,
  DATA_DIR: env.DATA_DIR ? path.resolve(env.DATA_DIR) : path.join(__dirname, "data"),
  BUILD_DIR: path.join(ROOT, "build"),
  SITE_URL,
  ALLOWED_ORIGINS: [
    SITE_URL,
    "http://localhost:3000",
    "http://localhost:4000",
    ...(env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(",").map((s) => s.trim().replace(/\/$/, "")) : []),
  ],
  JWT_SECRET: env.JWT_SECRET || "",
  ACCESS_TOKEN_TTL: Number(env.ACCESS_TOKEN_TTL) || 60 * 60, // seconds
  REFRESH_TOKEN_TTL: Number(env.REFRESH_TOKEN_TTL) || 30 * 24 * 60 * 60,
  REQUIRE_EMAIL_VERIFICATION: bool(env.REQUIRE_EMAIL_VERIFICATION, false),
  MAX_UPLOAD_BYTES: (Number(env.MAX_UPLOAD_MB) || 8) * 1024 * 1024,
  ADMIN_EMAIL: env.ADMIN_EMAIL || "",
  ADMIN_PASSWORD: env.ADMIN_PASSWORD || "",
  ADMIN_NAME: env.ADMIN_NAME || "School Administrator",
  SCHOOL_NAME: env.SCHOOL_NAME || "Awutuman Preparatory School",
  SMTP: {
    host: env.SMTP_HOST || "",
    port: Number(env.SMTP_PORT) || 587,
    secure: bool(env.SMTP_SECURE, false), // true = implicit TLS (port 465)
    user: env.SMTP_USER || "",
    pass: env.SMTP_PASS || "",
    from: env.SMTP_FROM || env.SMTP_USER || "no-reply@localhost",
  },
  TRUST_PROXY: bool(env.TRUST_PROXY, false),
  QUIET: bool(env.QUIET, false),
};
