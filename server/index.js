#!/usr/bin/env node
// The school backend: one Node process (no npm dependencies) that serves
//   /api/*      – JSON API (auth, tables, uploads, live updates)
//   /uploads/*  – uploaded files
//   everything else – the built React app from ../build (so one process runs the whole site)
//
// Needs Node 22.5+ (uses the built-in node:sqlite).

const http = require("http");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const { getDb } = require("./db");
const { seed } = require("./seed");
const auth = require("./auth");
const rest = require("./rest");
const realtime = require("./realtime");
const storage = require("./storage");
const { PUBLIC_TABLES } = require("./schema");

const { ApiError } = rest;

function clientIp(req) {
  if (config.TRUST_PROXY && req.headers["x-forwarded-for"]) return String(req.headers["x-forwarded-for"]).split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  const h = { Vary: "Origin" };
  if (origin && config.ALLOWED_ORIGINS.includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Headers"] = "Authorization, Content-Type, X-Upsert";
    h["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function send(res, status, body, extra = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(data), "Cache-Control": "no-store", ...extra });
  res.end(data);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new ApiError(413, "Request body too large", "payload_too_large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
async function readJson(req, limit = 1024 * 1024) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString("utf8"));
  } catch {
    throw new ApiError(400, "Request body is not valid JSON", "bad_json");
  }
}

// ── static files for the React build ──────────────────────────────────────
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".map": "application/json", ".woff2": "font/woff2", ".webp": "image/webp",
};
function serveStatic(req, res, pathname, headers) {
  if (!fs.existsSync(config.BUILD_DIR)) return false;
  let file = path.join(config.BUILD_DIR, decodeURIComponent(pathname));
  if (!file.startsWith(config.BUILD_DIR)) return false;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(config.BUILD_DIR, "index.html"); // SPA fallback
  if (!fs.existsSync(file)) return false;
  const ext = path.extname(file);
  const immutable = file.includes(`${path.sep}static${path.sep}`);
  res.writeHead(200, {
    ...headers, ...SECURITY,
    "Content-Type": TYPES[ext] || "application/octet-stream",
    "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (req.method === "HEAD") return res.end(), true;
  fs.createReadStream(file).pipe(res);
  return true;
}

// ── router ────────────────────────────────────────────────────────────────
async function handle(req, res) {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  const cors = corsHeaders(req);
  const headers = { ...cors, ...SECURITY };
  const ip = clientIp(req);

  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    return res.end();
  }

  try {
    if (p === "/api/health") return send(res, 200, { ok: true, time: new Date().toISOString() }, headers);

    // live updates (Server-Sent Events)
    if (p === "/api/realtime" && req.method === "GET") {
      authFromReq(req); // validates the token if one was sent
      res.writeHead(200, { ...headers, "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
      res.write(": connected\n\n");
      realtime.addClient(res);
      return;
    }

    // generic table API
    let m = p.match(/^\/api\/rest\/([a-z_]+)$/);
    if (m && req.method === "POST") {
      const user = auth.authenticate(req);
      const body = await readJson(req);
      const out = rest.execute(m[1], body, user);
      return send(res, 200, { data: out.data, count: out.count, error: null }, headers);
    }

    // auth
    if (p.startsWith("/api/auth/")) {
      const route = p.slice("/api/auth/".length);
      if (route === "confirm" && req.method === "GET") {
        const ok = auth.confirmEmail(url.searchParams.get("token"));
        res.writeHead(302, { Location: `${config.SITE_URL}/login?${ok ? "confirmed=1" : "confirm_failed=1"}`, ...headers });
        return res.end();
      }
      if (route === "user" && req.method === "GET") return send(res, 200, auth.getUser(req), headers);
      if (req.method === "POST" || req.method === "PUT") {
        const body = await readJson(req);
        const table = {
          signup: () => auth.signup(body, ip),
          login: () => auth.login(body, ip),
          refresh: () => auth.refresh(body),
          logout: () => auth.logout(body),
          recover: () => auth.recover(body, ip),
          "recover/exchange": () => auth.exchangeRecovery(body, ip),
          resend: () => auth.resend(body, ip),
          user: () => (req.method === "PUT" ? auth.updateUser(req, body) : null),
        };
        if (table[route]) {
          const out = await table[route]();
          if (out) return send(res, 200, out, headers);
        }
      }
      throw new ApiError(404, "Not found", "not_found");
    }

    // admin helpers
    if (p === "/api/admin/teachers" && req.method === "POST") {
      const body = await readJson(req);
      return send(res, 200, await auth.adminCreateTeacher(req, body), headers);
    }

    // file uploads
    m = p.match(/^\/api\/storage\/([a-z]+)\/([^/]+)$/);
    if (m && (req.method === "PUT" || req.method === "POST")) {
      const body = await readBody(req, config.MAX_UPLOAD_BYTES);
      return send(res, 200, storage.upload(req, m[1], decodeURIComponent(m[2]), body), headers);
    }
    m = p.match(/^\/uploads\/([a-z]+)\/([^/]+)$/);
    if (m && (req.method === "GET" || req.method === "HEAD")) {
      if (storage.serve(res, m[1], decodeURIComponent(m[2]), { ...cors, "Cross-Origin-Resource-Policy": "cross-origin" })) return;
      throw new ApiError(404, "File not found", "not_found");
    }

    if (p.startsWith("/api/")) throw new ApiError(404, "Not found", "not_found");

    // React app
    if ((req.method === "GET" || req.method === "HEAD") && serveStatic(req, res, p, cors)) return;
    if (req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", ...headers });
      return res.end("School API is running. Build the React app with `npm run build` to serve the website from here too.\n");
    }
    throw new ApiError(404, "Not found", "not_found");
  } catch (e) {
    if (!(e instanceof ApiError)) {
      console.error("[error]", req.method, req.url, e);
      e = new ApiError(500, "Something went wrong on the server.", "internal_error");
    }
    if (res.headersSent) return res.end();
    // table API reports errors in the body (like the client library expects)
    const isRest = p.startsWith("/api/rest/");
    return send(res, e.status, isRest ? { data: null, count: null, error: { message: e.message, code: e.code, details: e.details || null } } : { error: e.message, code: e.code, message: e.message }, headers);
  }
}
function authFromReq(req) {
  try { return auth.authenticate(req); } catch { return null; }
}

function createServer() {
  getDb();
  seed();
  return http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error("[fatal]", e);
      try { res.destroy(); } catch {}
    });
  });
}

async function bootstrapAdmin() {
  const db = getDb();
  const hasAdmin = db.prepare("SELECT 1 FROM profiles WHERE role = 'admin'").get();
  if (hasAdmin) return;
  if (config.ADMIN_EMAIL && config.ADMIN_PASSWORD) {
    await auth.createAdmin({ email: config.ADMIN_EMAIL, password: config.ADMIN_PASSWORD, name: config.ADMIN_NAME });
    console.log(`[setup] Created first admin account: ${config.ADMIN_EMAIL}`);
  } else {
    console.log("[setup] No admin account yet. Create one with:\n          npm run admin -- create --email you@school.com --password 'a-strong-password'");
  }
}

if (require.main === module) {
  const server = createServer();
  bootstrapAdmin()
    .catch((e) => console.error("[setup] could not create admin:", e.message))
    .finally(() => {
      server.listen(config.PORT, () => {
        console.log(`\n${config.SCHOOL_NAME} API listening on http://localhost:${config.PORT}`);
        console.log(`Tables: ${PUBLIC_TABLES.length} · database: ${process.env.DB_FILE || path.join(config.DATA_DIR, "school.db")}`);
        if (!config.SMTP.host) console.log("Email: SMTP not configured – reset/invite links will be printed here.");
      });
    });
  process.on("SIGINT", () => process.exit(0));
  process.on("SIGTERM", () => process.exit(0));
}

module.exports = { createServer, bootstrapAdmin };
