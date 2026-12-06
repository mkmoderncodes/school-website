// Browser client for the school's own backend (server/).
//
// It deliberately mirrors the small part of the Supabase client API that this
// app already uses  –  from(table).select().eq()…, auth.*, channel().on().subscribe(),
// storage.from().upload()  –  so every page and service keeps working unchanged,
// but every call now goes to YOUR server (server/index.js), not to a third party.
//
// Set REACT_APP_API_URL only if the API lives on a different address than the
// website (e.g. website on Vercel, API on a VPS). Leave it empty when one Node
// process serves both, or when using `npm start` (the "proxy" in package.json
// forwards /api to localhost:4000).

const API_URL = (process.env.REACT_APP_API_URL || "").replace(/\/$/, "");
const SESSION_KEY = "aps_session";

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message || "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// ── tiny HTTP helper ────────────────────────────────────────────────────────
async function http(method, path, { body, token, raw, headers } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(raw ? {} : body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: raw ? raw : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your internet connection and try again.", { status: 0, code: "network_error" });
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* not JSON */
  }
  return { status: res.status, ok: res.ok, json };
}

// ── session state (kept in localStorage, shared across tabs) ────────────────
const listeners = new Set();
let session = null;
try {
  session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
} catch {
  session = null;
}

function emit(event, s) {
  for (const cb of [...listeners]) {
    try {
      cb(event, s);
    } catch (e) {
      console.error("auth listener error", e);
    }
  }
}
function setSession(s, event) {
  session = s;
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* private mode etc. – session just lives in memory */
  }
  if (event) emit(event, s);
  hub.reconnect();
}

// Another tab signed in/out or refreshed the token → follow it.
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", (e) => {
    if (e.key !== SESSION_KEY) return;
    let next = null;
    try {
      next = JSON.parse(e.newValue || "null");
    } catch {
      next = null;
    }
    const was = !!session;
    session = next;
    if (next && !was) emit("SIGNED_IN", next);
    else if (!next && was) emit("SIGNED_OUT", null);
    hub.reconnect();
  });
}

let refreshing = null;
async function refreshSession() {
  if (!session || !session.refresh_token) return null;
  if (refreshing) return refreshing;
  const used = session.refresh_token;
  refreshing = (async () => {
    try {
      const r = await http("POST", "/api/auth/refresh", { body: { refresh_token: used } });
      if (r.ok && r.json && r.json.access_token) {
        setSession(r.json, "TOKEN_REFRESHED");
        return r.json;
      }
      // Rotation race with another tab: it may already have stored a newer session.
      try {
        const stored = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
        if (stored && stored.refresh_token && stored.refresh_token !== used) {
          session = stored;
          return stored;
        }
      } catch {
        /* ignore */
      }
      if (r.status === 401 || r.status === 400) setSession(null, "SIGNED_OUT");
      return null;
    } catch {
      return null; // offline: keep the session, try again later
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

async function getValidToken() {
  if (!session) return null;
  if (session.expires_at && session.expires_at - 30 < Date.now() / 1000) await refreshSession();
  return session ? session.access_token : null;
}

// Authenticated request with one automatic refresh-and-retry.
async function authed(method, path, opts = {}) {
  let r = await http(method, path, { ...opts, token: await getValidToken() });
  if (r.status === 401 && session) {
    const s = await refreshSession();
    if (s) r = await http(method, path, { ...opts, token: s.access_token });
  }
  return r;
}

// For one-off calls from services (e.g. creating a teacher account).
export async function callApi(method, path, body) {
  const r = await authed(method, path, { body });
  if (!r.ok) {
    const j = r.json || {};
    throw new ApiError(j.message || j.error || "Request failed", { status: r.status, code: j.code });
  }
  return r.json;
}

// ── query builder: from("table").select(...).eq(...)... ─────────────────────
class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.req = { op: "select", select: "*", filters: [], order: [] };
  }
  select(columns = "*", opts = {}) {
    this.req.select = columns;
    if (this.req.op !== "select") this.req.returning = true;
    if (opts.count) this.req.count = opts.count;
    if (opts.head) this.req.head = true;
    return this;
  }
  insert(values) {
    this.req.op = "insert";
    this.req.values = values;
    return this;
  }
  upsert(values, opts = {}) {
    this.req.op = "upsert";
    this.req.values = values;
    if (opts.onConflict) this.req.onConflict = opts.onConflict;
    return this;
  }
  update(values) {
    this.req.op = "update";
    this.req.values = values;
    return this;
  }
  delete() {
    this.req.op = "delete";
    return this;
  }
  _f(op, col, val) {
    this.req.filters.push({ col, op, val: val === undefined ? null : val });
    return this;
  }
  eq(c, v) { return this._f("eq", c, v); }
  neq(c, v) { return this._f("neq", c, v); }
  gt(c, v) { return this._f("gt", c, v); }
  gte(c, v) { return this._f("gte", c, v); }
  lt(c, v) { return this._f("lt", c, v); }
  lte(c, v) { return this._f("lte", c, v); }
  in(c, v) { return this._f("in", c, v); }
  is(c, v) { return this._f("is", c, v); }
  like(c, v) { return this._f("like", c, v); }
  ilike(c, v) { return this._f("ilike", c, v); }
  contains(c, v) { return this._f("contains", c, v); }
  match(obj) {
    Object.entries(obj).forEach(([k, v]) => this._f("eq", k, v));
    return this;
  }
  order(col, { ascending = true } = {}) {
    this.req.order.push({ col, asc: ascending });
    return this;
  }
  limit(n) {
    this.req.limit = n;
    return this;
  }
  single() {
    this.req.single = "single";
    return this;
  }
  maybeSingle() {
    this.req.single = "maybe";
    return this;
  }

  async exec() {
    try {
      const r = await authed("POST", `/api/rest/${this.table}`, { body: this.req });
      const j = r.json || {};
      if (j.error)
        return { data: null, count: null, status: r.status, error: new ApiError(j.error.message, { status: r.status, code: j.error.code, details: j.error.details }) };
      if (!r.ok)
        return { data: null, count: null, status: r.status, error: new ApiError(j.message || "Request failed", { status: r.status, code: j.code }) };
      return { data: j.data === undefined ? null : j.data, count: j.count === undefined ? null : j.count, error: null, status: r.status };
    } catch (e) {
      return { data: null, count: null, status: 0, error: e instanceof ApiError ? e : new ApiError(e.message) };
    }
  }
  then(onFulfilled, onRejected) { return this.exec().then(onFulfilled, onRejected); }
  catch(onRejected) { return this.exec().catch(onRejected); }
  finally(fn) { return this.exec().finally(fn); }
}

// ── auth ────────────────────────────────────────────────────────────────────
const authFail = (r) => new ApiError((r.json && (r.json.message || r.json.error)) || "Authentication failed", { status: r.status, code: r.json && r.json.code });

let urlExchange = null; // password-reset link being exchanged for a session
function detectRecoveryLink() {
  if (typeof window === "undefined" || !window.location) return;
  const params = new URLSearchParams(window.location.search);
  const token = params.get("recovery_token");
  if (!token) return;
  urlExchange = http("POST", "/api/auth/recover/exchange", { body: { token } })
    .then((r) => {
      if (r.ok && r.json && r.json.access_token) {
        setSession(r.json, "SIGNED_IN");
        emit("PASSWORD_RECOVERY", r.json);
      }
    })
    .catch(() => {})
    .finally(() => {
      urlExchange = null;
      try {
        params.delete("recovery_token");
        const qs = params.toString();
        window.history.replaceState({}, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
      } catch {
        /* ignore */
      }
    });
}

const auth = {
  async signInWithPassword({ email, password }) {
    try {
      const r = await http("POST", "/api/auth/login", { body: { email, password } });
      if (!r.ok) return { data: { user: null, session: null }, error: authFail(r) };
      setSession(r.json, "SIGNED_IN");
      return { data: { user: r.json.user, session: r.json }, error: null };
    } catch (e) {
      return { data: { user: null, session: null }, error: e };
    }
  },
  async signUp({ email, password, options = {} }) {
    try {
      const r = await http("POST", "/api/auth/signup", { body: { email, password, data: options.data } });
      if (!r.ok) return { data: { user: null, session: null }, error: authFail(r) };
      if (r.json.session) setSession(r.json.session, "SIGNED_IN");
      return { data: { user: r.json.user, session: r.json.session }, error: null };
    } catch (e) {
      return { data: { user: null, session: null }, error: e };
    }
  },
  async signOut() {
    const rt = session && session.refresh_token;
    setSession(null, "SIGNED_OUT");
    if (rt) http("POST", "/api/auth/logout", { body: { refresh_token: rt } }).catch(() => {});
    return { error: null };
  },
  async getSession() {
    if (urlExchange) await urlExchange;
    if (session) await getValidToken();
    return { data: { session }, error: null };
  },
  async getUser() {
    const { data } = await auth.getSession();
    return { data: { user: data.session ? data.session.user : null }, error: null };
  },
  async updateUser({ password, email } = {}) {
    try {
      if (!session) return { data: { user: null }, error: new ApiError("Auth session missing!", { status: 401 }) };
      const r = await authed("PUT", "/api/auth/user", { body: { password, email, refresh_token: session && session.refresh_token } });
      if (!r.ok) return { data: { user: null }, error: authFail(r) };
      if (session) setSession({ ...session, user: r.json.user }, "USER_UPDATED");
      return { data: { user: r.json.user }, error: null };
    } catch (e) {
      return { data: { user: null }, error: e };
    }
  },
  async resetPasswordForEmail(email, { redirectTo } = {}) {
    try {
      const r = await http("POST", "/api/auth/recover", { body: { email, redirectTo } });
      return { data: {}, error: r.ok ? null : authFail(r) };
    } catch (e) {
      return { data: null, error: e };
    }
  },
  async resend({ email }) {
    try {
      const r = await http("POST", "/api/auth/resend", { body: { email } });
      return { data: {}, error: r.ok ? null : authFail(r) };
    } catch (e) {
      return { data: null, error: e };
    }
  },
  onAuthStateChange(cb) {
    listeners.add(cb);
    return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
  },
};

// ── live updates (Server-Sent Events) ───────────────────────────────────────
const hub = {
  channels: new Set(),
  ctl: null,
  failures: 0,
  timer: null,
  update() {
    if (this.channels.size && !this.ctl) this.connect();
    else if (!this.channels.size && this.ctl) this.close();
  },
  close() {
    if (this.ctl) this.ctl.abort();
    this.ctl = null;
    clearTimeout(this.timer);
  },
  reconnect() {
    if (!this.channels.size) return;
    this.close();
    this.connect();
  },
  dispatch(evt) {
    for (const ch of this.channels) ch._deliver(evt);
  },
  async connect() {
    const ctl = new AbortController();
    this.ctl = ctl;
    const reconnecting = this.failures > 0;
    try {
      const token = await getValidToken();
      const res = await fetch(`${API_URL}/api/realtime`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: ctl.signal });
      if (!res.ok || !res.body) throw new Error("stream refused");
      this.failures = 0;
      if (reconnecting) for (const ch of this.channels) ch._deliver({ table: "*", eventType: "REFRESH", new: {}, old: {} });
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          const block = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const line = block.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          try {
            this.dispatch(JSON.parse(line.slice(6)));
          } catch {
            /* ignore malformed */
          }
        }
      }
    } catch {
      /* fall through to retry */
    }
    if (ctl.signal.aborted) return; // closed on purpose
    if (this.ctl === ctl) this.ctl = null;
    this.failures += 1;
    if (this.channels.size) this.timer = setTimeout(() => this.update(), Math.min(30000, 1000 * 2 ** Math.min(this.failures, 5)));
  },
};
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && hub.channels.size) {
      hub.failures = Math.max(hub.failures, 1); // makes the reconnect trigger a refresh
      hub.reconnect();
    }
  });
}

class Channel {
  constructor(name) {
    this.name = name;
    this.handlers = [];
  }
  on(type, cfg, cb) {
    if (type === "postgres_changes") this.handlers.push({ cfg: cfg || {}, cb });
    return this;
  }
  subscribe(statusCb) {
    hub.channels.add(this);
    hub.update();
    if (statusCb) setTimeout(() => statusCb("SUBSCRIBED"), 0);
    return this;
  }
  unsubscribe() {
    hub.channels.delete(this);
    hub.update();
    return Promise.resolve("ok");
  }
  _deliver(evt) {
    for (const { cfg, cb } of this.handlers) {
      if (evt.eventType !== "REFRESH") {
        if (cfg.table && cfg.table !== evt.table) continue;
        if (cfg.event && cfg.event !== "*" && cfg.event !== evt.eventType) continue;
        const m = cfg.filter && String(cfg.filter).match(/^(\w+)=eq\.(.*)$/);
        if (m) {
          const have = (evt.new && evt.new[m[1]]) ?? (evt.old && evt.old[m[1]]);
          if (have !== undefined && String(have) !== m[2]) continue;
        }
      }
      try {
        cb(evt);
      } catch (e) {
        console.error("realtime callback error", e);
      }
    }
  }
}

// ── file storage ────────────────────────────────────────────────────────────
const storage = {
  from(bucket) {
    return {
      async upload(name, file) {
        try {
          const r = await authed("PUT", `/api/storage/${bucket}/${encodeURIComponent(name)}`, {
            raw: file,
            headers: { "Content-Type": file.type || "application/octet-stream" },
          });
          if (!r.ok) return { data: null, error: authFail(r) };
          return { data: r.json, error: null };
        } catch (e) {
          return { data: null, error: e };
        }
      },
      getPublicUrl(name) {
        return { data: { publicUrl: `${API_URL}/uploads/${bucket}/${name}` } };
      },
    };
  },
};

export const api = {
  from: (table) => new QueryBuilder(table),
  auth,
  storage,
  channel: (name) => new Channel(name),
  removeChannel: (ch) => (ch && ch.unsubscribe ? ch.unsubscribe() : Promise.resolve("ok")),
};

detectRecoveryLink();

export default api;
