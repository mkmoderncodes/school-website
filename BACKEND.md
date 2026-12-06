# Awutuman Preparatory School – own backend (no Supabase)

One Node process (no npm packages needed for the server) provides: login, the database (SQLite file),
file uploads, live updates, and — after `npm run build` — it also serves the website.

Requires **Node 22.13+** (uses the built-in `node:sqlite`).

## Run it locally
```bash
npm install                       # frontend packages only
cp server/.env.example server/.env   # optional; set ADMIN_EMAIL / ADMIN_PASSWORD here
npm run api                       # terminal 1 → http://localhost:4000
npm start                         # terminal 2 → http://localhost:3000  (proxies /api to :4000)
npm run admin -- create --email head@school.com --password 'a-strong-password'
```
(If `ADMIN_EMAIL`/`ADMIN_PASSWORD` are in `server/.env`, the first admin is created automatically.)

## Put it online (one server)
```bash
npm run build && NODE_ENV=production node server/index.js     # or: npm run serve
```
Use a host that gives you a **persistent disk** (a VPS, Render/Railway with a disk, etc.). Put Caddy or nginx in
front for HTTPS and set `SITE_URL=https://yourdomain`, `TRUST_PROXY=true`. Vercel alone cannot host this backend
(its disk is wiped); if the website stays on Vercel, host `server/` elsewhere and set `REACT_APP_API_URL` at build
time and `ALLOWED_ORIGINS` on the server.

**Back up:** `npm run admin -- backup` (copies the database) and copy `server/data/uploads/`.
Everything lives in `server/data/` — never commit it.

## Email (password reset, teacher invitations)
Set `SMTP_*` in `server/.env`. Without it nothing breaks: links are printed in the server console, and when an
admin creates a teacher the page shows the setup link to send by WhatsApp.

## What replaced what
| Before (Supabase) | Now |
|---|---|
| Postgres + RLS policies | SQLite (`server/schema.js`) + rules in `server/policies.js` |
| Supabase Auth | `server/auth.js` (scrypt passwords, JWT + rotating refresh tokens) |
| `create-teacher` edge function | `POST /api/admin/teachers` |
| Storage buckets | `server/storage.js` → `server/data/uploads/` |
| Realtime | Server-Sent Events (`server/realtime.js`) |
| `@supabase/supabase-js` | `src/lib/api.js` (same call style, so pages are unchanged) |

`src/lib/supabase.js` is only a legacy alias of `src/lib/api.js`.

## Tests
`npm run test:api` – 16 end-to-end tests (logins, permissions, uploads, live updates, SQL-injection attempts).

## Who can do what
Visitors: read public content, submit admissions / contact / newsletter. Parents & students: only their own
children's attendance, results, fees, homework. Teachers: students, attendance, results, assignments.
Admins: everything. Staff roles can only come from an admin invitation or the admin dashboard.
