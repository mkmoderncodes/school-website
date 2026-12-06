// Accounts, login sessions, password reset, staff-invitation handling.
// Replaces Supabase Auth. Passwords are scrypt-hashed; sessions are a short-lived
// signed access token (JWT) plus a rotating refresh token stored hashed in SQLite.

const crypto = require("crypto");
const config = require("./config");
const { getDb, tx } = require("./db");
const { hashPassword, verifyPassword, signJwt, verifyJwt, randomToken, sha256, rateLimit } = require("./security");
const { sendMail } = require("./mail");
const { ApiError } = require("./rest");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nowIso = () => new Date().toISOString();
const inFuture = (sec) => new Date(Date.now() + sec * 1000).toISOString();
const MIN_PASSWORD = 8;

const normEmail = (e) => String(e || "").trim().toLowerCase();
function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < MIN_PASSWORD)
    throw new ApiError(422, `Password should be at least ${MIN_PASSWORD} characters.`, "weak_password");
  if (pw.length > 200) throw new ApiError(422, "Password is too long.", "weak_password");
}
function checkLimit(key, max, windowMs, msg = "Too many attempts. Please wait a few minutes and try again.") {
  if (!rateLimit(key, max, windowMs)) throw new ApiError(429, msg, "over_request_rate_limit");
}

function publicUser(a, profile) {
  return {
    id: a.id,
    aud: "authenticated",
    role: "authenticated",
    email: a.email,
    email_confirmed_at: a.email_confirmed ? a.created_at : null,
    created_at: a.created_at,
    last_sign_in_at: a.last_sign_in_at,
    app_metadata: { role: profile ? profile.role : null },
    user_metadata: JSON.parse(a.meta || "{}"),
  };
}

function createSession(authRow) {
  const db = getDb();
  const profile = db.prepare("SELECT role FROM profiles WHERE id = ?").get(authRow.id);
  const { token, expires_at } = signJwt({ sub: authRow.id, email: authRow.email });
  const refresh = randomToken();
  db.prepare("INSERT INTO auth_sessions (id, user_id, token_hash, expires_at) VALUES (?,?,?,?)").run(
    crypto.randomUUID(), authRow.id, sha256(refresh), inFuture(config.REFRESH_TOKEN_TTL),
  );
  // drop expired sessions now and then
  db.prepare("DELETE FROM auth_sessions WHERE expires_at < ?").run(nowIso());
  return {
    access_token: token,
    token_type: "bearer",
    expires_in: config.ACCESS_TOKEN_TTL,
    expires_at,
    refresh_token: refresh,
    user: publicUser(authRow, profile),
  };
}

// Who is calling? Returns { id, email, role } | null. Throws 401 for a bad/expired token
// so the browser knows to refresh it.
function authenticate(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  const payload = verifyJwt(h.slice(7));
  if (!payload) throw new ApiError(401, "JWT expired or invalid", "PGRST301");
  const row = getDb()
    .prepare("SELECT p.id, p.email, p.role FROM profiles p JOIN auth_users a ON a.id = p.id WHERE p.id = ?")
    .get(payload.sub);
  if (!row) throw new ApiError(401, "Account no longer exists", "PGRST301");
  return { id: row.id, email: row.email, role: row.role };
}

function requireUser(req) {
  const u = authenticate(req);
  if (!u) throw new ApiError(401, "You must be signed in.", "PGRST301");
  return u;
}
function requireAdmin(req) {
  const u = requireUser(req);
  if (u.role !== "admin") throw new ApiError(403, "Only admins can do that.", "42501");
  return u;
}

function siteOrigin(redirectTo) {
  try {
    const o = new URL(redirectTo).origin;
    if (config.ALLOWED_ORIGINS.includes(o)) return o;
  } catch { /* fall through */ }
  return config.SITE_URL;
}

function issueToken(userId, kind, ttlSec) {
  const db = getDb();
  const token = randomToken();
  db.prepare("DELETE FROM auth_tokens WHERE user_id = ? AND kind = ?").run(userId, kind);
  db.prepare("INSERT INTO auth_tokens (id, user_id, kind, token_hash, expires_at) VALUES (?,?,?,?,?)").run(
    crypto.randomUUID(), userId, kind, sha256(token), inFuture(ttlSec),
  );
  return token;
}

// ── sign up ───────────────────────────────────────────────────────────────
async function signup(body, ip) {
  checkLimit(`signup:${ip}`, 10, 60 * 60 * 1000);
  const email = normEmail(body.email);
  if (!EMAIL_RE.test(email)) throw new ApiError(422, "Please enter a valid email address.", "validation_failed");
  checkPassword(body.password);
  const meta = body.data && typeof body.data === "object" ? body.data : {};
  const db = getDb();
  if (db.prepare("SELECT 1 FROM auth_users WHERE email = ?").get(email))
    throw new ApiError(422, "User already registered", "user_already_exists");

  const invitation = db
    .prepare("SELECT * FROM staff_invitations WHERE email = ? AND used = 0 AND expires_at > ?")
    .get(email, nowIso());
  // Staff roles can ONLY come from an invitation; self-signup is parent or student.
  const role = invitation ? invitation.role : ["parent", "student"].includes(meta.role) ? meta.role : "parent";
  const fullName = String((invitation && invitation.full_name) || meta.full_name || "New User").trim().slice(0, 120);
  const phone = meta.phone ? String(meta.phone).slice(0, 40) : null;
  const needsConfirm = config.REQUIRE_EMAIL_VERIFICATION && !invitation;
  const id = crypto.randomUUID();
  const hash = await hashPassword(body.password);

  tx((d) => {
    d.prepare("INSERT INTO auth_users (id, email, password_hash, email_confirmed, meta) VALUES (?,?,?,?,?)").run(
      id, email, hash, needsConfirm ? 0 : 1, JSON.stringify({ full_name: fullName, phone, role }),
    );
    d.prepare("INSERT INTO profiles (id, full_name, email, phone, role) VALUES (?,?,?,?,?)").run(id, fullName, email, phone, role);
    if (invitation) {
      d.prepare("UPDATE staff_invitations SET used = 1 WHERE id = ?").run(invitation.id);
      if (role === "teacher")
        d.prepare(
          "INSERT INTO teachers (id, profile_id, full_name, email, phone, department, role_title, status) VALUES (?,?,?,?,?,?,?,'active')",
        ).run(crypto.randomUUID(), id, fullName, email, phone, invitation.department || null, "Teacher");
    }
  });

  const a = db.prepare("SELECT * FROM auth_users WHERE id = ?").get(id);
  if (needsConfirm) {
    await sendConfirmation(a);
    return { user: publicUser(a, { role }), session: null };
  }
  return { user: publicUser(a, { role }), session: createSession(a) };
}

async function sendConfirmation(a) {
  const token = issueToken(a.id, "confirm", 3 * 24 * 3600);
  const link = `${config.SITE_URL}/api/auth/confirm?token=${token}`;
  await sendMail({
    to: a.email,
    subject: `Confirm your ${config.SCHOOL_NAME} account`,
    text: `Hello,\n\nPlease confirm your email address to activate your ${config.SCHOOL_NAME} account:\n\n${link}\n\nThis link expires in 3 days. If you did not sign up, ignore this email.`,
  });
}

// ── log in / refresh / log out ────────────────────────────────────────────
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64");

async function login(body, ip) {
  const email = normEmail(body.email);
  checkLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000, "Too many failed logins. Try again in 15 minutes.");
  const db = getDb();
  const a = db.prepare("SELECT * FROM auth_users WHERE email = ?").get(email);
  const ok = await verifyPassword(String(body.password || ""), a ? a.password_hash : DUMMY_HASH);
  if (!a || !ok) throw new ApiError(400, "Invalid login credentials", "invalid_credentials");
  if (!a.email_confirmed) throw new ApiError(400, "Email not confirmed. Please check your inbox for the confirmation link.", "email_not_confirmed");
  if (!db.prepare("SELECT 1 FROM profiles WHERE id = ?").get(a.id))
    throw new ApiError(400, "This account has no profile. Contact the school administrator.", "no_profile");
  db.prepare("UPDATE auth_users SET last_sign_in_at = ? WHERE id = ?").run(nowIso(), a.id);
  return createSession(db.prepare("SELECT * FROM auth_users WHERE id = ?").get(a.id));
}

function refresh(body) {
  const db = getDb();
  const row = db.prepare("SELECT * FROM auth_sessions WHERE token_hash = ?").get(sha256(String(body.refresh_token || "")));
  if (!row || row.expires_at < nowIso()) throw new ApiError(401, "Invalid Refresh Token", "refresh_token_not_found");
  db.prepare("DELETE FROM auth_sessions WHERE id = ?").run(row.id); // rotate
  const a = db.prepare("SELECT * FROM auth_users WHERE id = ?").get(row.user_id);
  if (!a) throw new ApiError(401, "Invalid Refresh Token", "refresh_token_not_found");
  return createSession(a);
}

function logout(body) {
  if (body.refresh_token) getDb().prepare("DELETE FROM auth_sessions WHERE token_hash = ?").run(sha256(String(body.refresh_token)));
  return {};
}

function getUser(req) {
  const u = requireUser(req);
  const a = getDb().prepare("SELECT * FROM auth_users WHERE id = ?").get(u.id);
  return { user: publicUser(a, { role: u.role }) };
}

// ── update own account (password / email) ─────────────────────────────────
async function updateUser(req, body) {
  const u = requireUser(req);
  const db = getDb();
  if (body.password !== undefined) {
    checkPassword(body.password);
    const hash = await hashPassword(body.password);
    tx((d) => {
      d.prepare("UPDATE auth_users SET password_hash = ? WHERE id = ?").run(hash, u.id);
      // sign out every other device
      d.prepare("DELETE FROM auth_sessions WHERE user_id = ? AND token_hash != ?").run(u.id, sha256(String(body.refresh_token || "")));
    });
  }
  if (body.email !== undefined) {
    const email = normEmail(body.email);
    if (!EMAIL_RE.test(email)) throw new ApiError(422, "Please enter a valid email address.", "validation_failed");
    const clash = db.prepare("SELECT id FROM auth_users WHERE email = ? AND id != ?").get(email, u.id);
    if (clash) throw new ApiError(422, "That email address is already in use.", "email_exists");
    tx((d) => {
      d.prepare("UPDATE auth_users SET email = ? WHERE id = ?").run(email, u.id);
      d.prepare("UPDATE profiles SET email = ?, updated_at = ? WHERE id = ?").run(email, nowIso(), u.id);
    });
  }
  const a = db.prepare("SELECT * FROM auth_users WHERE id = ?").get(u.id);
  const p = db.prepare("SELECT role FROM profiles WHERE id = ?").get(u.id);
  return { user: publicUser(a, p) };
}

// ── password reset ────────────────────────────────────────────────────────
async function recover(body, ip) {
  const email = normEmail(body.email);
  checkLimit(`recover:${ip}`, 8, 60 * 60 * 1000);
  const a = EMAIL_RE.test(email) ? getDb().prepare("SELECT * FROM auth_users WHERE email = ?").get(email) : null;
  if (a) {
    const token = issueToken(a.id, "recovery", 60 * 60);
    const link = `${siteOrigin(body.redirectTo)}/reset-password?recovery_token=${token}`;
    await sendMail({
      to: a.email,
      subject: `Reset your ${config.SCHOOL_NAME} password`,
      text: `Hello,\n\nWe received a request to reset your password. Open this link to choose a new one:\n\n${link}\n\nThe link works once and expires in 1 hour. If you did not ask for this, you can ignore this email.`,
    });
  }
  return {}; // same answer whether or not the email exists
}

function exchangeRecovery(body, ip) {
  checkLimit(`exchange:${ip}`, 20, 15 * 60 * 1000);
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM auth_tokens WHERE kind = 'recovery' AND token_hash = ?")
    .get(sha256(String(body.token || "")));
  if (!row || row.expires_at < nowIso()) throw new ApiError(400, "This reset link is invalid or has expired. Please request a new one.", "otp_expired");
  db.prepare("DELETE FROM auth_tokens WHERE id = ?").run(row.id);
  db.prepare("UPDATE auth_users SET email_confirmed = 1 WHERE id = ?").run(row.user_id);
  return createSession(db.prepare("SELECT * FROM auth_users WHERE id = ?").get(row.user_id));
}

function confirmEmail(token) {
  const db = getDb();
  const row = db.prepare("SELECT * FROM auth_tokens WHERE kind = 'confirm' AND token_hash = ?").get(sha256(String(token || "")));
  if (!row || row.expires_at < nowIso()) return false;
  db.prepare("UPDATE auth_users SET email_confirmed = 1 WHERE id = ?").run(row.user_id);
  db.prepare("DELETE FROM auth_tokens WHERE id = ?").run(row.id);
  return true;
}

async function resend(body, ip) {
  checkLimit(`resend:${ip}`, 5, 60 * 60 * 1000);
  const a = getDb().prepare("SELECT * FROM auth_users WHERE email = ?").get(normEmail(body.email));
  if (a && !a.email_confirmed) await sendConfirmation(a);
  return {};
}

// ── admin: create a teacher login (replaces the create-teacher edge function) ──
async function adminCreateTeacher(req, body) {
  requireAdmin(req);
  const fullName = String(body.full_name || "").trim();
  const email = normEmail(body.email);
  if (!fullName || !email) throw new ApiError(400, "full_name and email are required", "validation_failed");
  if (!EMAIL_RE.test(email)) throw new ApiError(422, "Please enter a valid email address.", "validation_failed");
  const db = getDb();
  if (db.prepare("SELECT 1 FROM auth_users WHERE email = ?").get(email))
    throw new ApiError(409, `A user with email ${email} already exists.`, "user_already_exists");
  const id = crypto.randomUUID();
  const teacherId = crypto.randomUUID();
  const hash = await hashPassword(randomToken()); // random until the teacher sets their own
  tx((d) => {
    d.prepare("INSERT INTO auth_users (id, email, password_hash, email_confirmed, meta) VALUES (?,?,?,1,?)").run(
      id, email, hash, JSON.stringify({ full_name: fullName, role: "teacher" }),
    );
    d.prepare("INSERT INTO profiles (id, full_name, email, phone, role) VALUES (?,?,?,?,'teacher')").run(id, fullName, email, body.phone || null);
    d.prepare(
      "INSERT INTO teachers (id, profile_id, full_name, email, phone, role_title, department, qualification, status) VALUES (?,?,?,?,?,?,?,?,'active')",
    ).run(teacherId, id, fullName, email, body.phone || null, body.role_title || "Teacher", body.department || null, body.qualification || null);
  });
  const token = issueToken(id, "recovery", 7 * 24 * 3600);
  const setupLink = `${config.SITE_URL}/reset-password?recovery_token=${token}`;
  const mail = await sendMail({
    to: email,
    subject: `Your ${config.SCHOOL_NAME} staff account`,
    text: `Hello ${fullName},\n\nAn account has been created for you on the ${config.SCHOOL_NAME} staff portal.\nChoose your password here (link valid for 7 days):\n\n${setupLink}\n`,
  });
  const teacher = db.prepare("SELECT * FROM teachers WHERE id = ?").get(teacherId);
  return {
    success: true,
    teacher: { ...teacher, is_leadership: !!teacher.is_leadership, name: fullName, role: teacher.role_title },
    email_sent: mail.sent,
    setup_link: setupLink, // share manually if email is not configured
    message: mail.sent
      ? `Account created. A password-setup email has been sent to ${email}.`
      : `Account created. Email is not configured on the server, so share the setup link with ${fullName} yourself.`,
  };
}

// ── first admin ───────────────────────────────────────────────────────────
async function createAdmin({ email, password, name }) {
  email = normEmail(email);
  if (!EMAIL_RE.test(email)) throw new Error("Invalid admin email");
  checkPassword(password);
  const db = getDb();
  const hash = await hashPassword(password);
  const existing = db.prepare("SELECT id FROM auth_users WHERE email = ?").get(email);
  tx((d) => {
    if (existing) {
      d.prepare("UPDATE auth_users SET password_hash = ?, email_confirmed = 1 WHERE id = ?").run(hash, existing.id);
      d.prepare("UPDATE profiles SET role = 'admin' WHERE id = ?").run(existing.id);
    } else {
      const id = crypto.randomUUID();
      d.prepare("INSERT INTO auth_users (id, email, password_hash, email_confirmed, meta) VALUES (?,?,?,1,?)").run(
        id, email, hash, JSON.stringify({ full_name: name, role: "admin" }),
      );
      d.prepare("INSERT INTO profiles (id, full_name, email, role) VALUES (?,?,?,'admin')").run(id, name || "School Administrator", email);
    }
  });
  return !existing;
}

async function setPassword(email, password) {
  checkPassword(password);
  const a = getDb().prepare("SELECT id FROM auth_users WHERE email = ?").get(normEmail(email));
  if (!a) throw new Error(`No account with email ${email}`);
  getDb().prepare("UPDATE auth_users SET password_hash = ?, email_confirmed = 1 WHERE id = ?").run(await hashPassword(password), a.id);
  getDb().prepare("DELETE FROM auth_sessions WHERE user_id = ?").run(a.id);
}

module.exports = {
  authenticate, requireUser, requireAdmin, signup, login, refresh, logout, getUser, updateUser,
  recover, exchangeRecovery, confirmEmail, resend, adminCreateTeacher, createAdmin, setPassword,
};
