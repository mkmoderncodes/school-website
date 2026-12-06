// Password hashing (scrypt), JWT (HS256), random tokens, tiny rate limiter.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const config = require("./config");

// ── secret ────────────────────────────────────────────────────────────────
let secret = config.JWT_SECRET;
function getSecret() {
  if (secret) return secret;
  fs.mkdirSync(config.DATA_DIR, { recursive: true });
  const f = path.join(config.DATA_DIR, ".jwt_secret");
  if (fs.existsSync(f)) secret = fs.readFileSync(f, "utf8").trim();
  else {
    secret = crypto.randomBytes(48).toString("base64url");
    fs.writeFileSync(f, secret, { mode: 0o600 });
  }
  return secret;
}

// ── passwords ─────────────────────────────────────────────────────────────
const scrypt = (pw, salt) =>
  new Promise((res, rej) =>
    crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))),
  );

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}
async function verifyPassword(pw, stored) {
  const [alg, s, k] = String(stored || "").split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const expected = Buffer.from(k, "base64");
  const actual = await scrypt(pw, Buffer.from(s, "base64"));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// ── JWT ───────────────────────────────────────────────────────────────────
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function signJwt(payload, ttlSeconds = config.ACCESS_TOKEN_TTL) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ ...payload, iat: now, exp: now + ttlSeconds });
  const sig = crypto.createHmac("sha256", getSecret()).update(`${head}.${body}`).digest("base64url");
  return { token: `${head}.${body}.${sig}`, expires_at: now + ttlSeconds };
}
function verifyJwt(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(`${parts[0]}.${parts[1]}`).digest();
  const given = Buffer.from(parts[2], "base64url");
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (!p.exp || p.exp < Math.floor(Date.now() / 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

// ── opaque tokens (refresh / recovery / confirm) ──────────────────────────
const randomToken = () => crypto.randomBytes(32).toString("base64url");
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

// ── rate limiter (in memory; fine for a single-process school server) ─────
const buckets = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k);
  return true;
}

module.exports = { hashPassword, verifyPassword, signJwt, verifyJwt, randomToken, sha256, rateLimit };
