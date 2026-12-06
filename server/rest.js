// Generic table API used by the React app:  POST /api/rest/:table
//
// Request body (built by src/lib/api.js):
//   { op: 'select'|'insert'|'upsert'|'update'|'delete',
//     select: "id, name, classes ( name )",   // columns + embedded relations
//     filters: [{ col, op, val }],            // eq neq gt gte lt lte in is like ilike contains
//     order: [{ col, asc }], limit, single: 'single'|'maybe', count: 'exact', head: true,
//     values: {...} | [...], onConflict: "a,b", returning: true }
//
// Column and table names are checked against the schema before they ever reach
// SQL and every value is a bound parameter, so the client cannot inject SQL.

const crypto = require("crypto");
const { TABLES, RELATIONS, PUBLIC_TABLES } = require("./schema");
const { getDb, tx } = require("./db");
const { policies, redact, isStaff, ALL, NONE } = require("./policies");
const realtime = require("./realtime");

class ApiError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// ── value conversion ──────────────────────────────────────────────────────
function toDb(col, v) {
  if (v === undefined || v === null) return null;
  switch (col.type) {
    case "bool":
      if (v === "true" || v === 1) return 1;
      if (v === "false" || v === 0) return 0;
      return v ? 1 : 0;
    case "json":
    case "arr":
      return typeof v === "string" ? v : JSON.stringify(v);
    case "int":
    case "real":
      if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
      return typeof v === "boolean" ? (v ? 1 : 0) : v;
    default:
      if (col.lc && typeof v === "string") return v.trim().toLowerCase(); // emails are stored lower-case
      return typeof v === "object" ? JSON.stringify(v) : typeof v === "boolean" ? (v ? "true" : "false") : v;
  }
}
function fromDbRow(table, row) {
  const cols = TABLES[table].cols;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    const col = cols[k];
    if (v === null || !col) out[k] = v;
    else if (col.type === "bool") out[k] = !!v;
    else if (col.type === "json" || col.type === "arr") {
      try { out[k] = JSON.parse(v); } catch { out[k] = v; }
    } else out[k] = v;
  }
  return out;
}

// ── select-string parser:  "id, name, classes ( id, profiles!fk ( full_name ) )" ──
function parseSelect(str) {
  const s = String(str || "*");
  let i = 0;
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  function list(depth) {
    const items = [];
    for (;;) {
      ws();
      if (i >= s.length) break;
      if (s[i] === ")") {
        if (depth === 0) throw new ApiError(400, "Unbalanced ) in select", "PGRST100");
        break;
      }
      const start = i;
      while (i < s.length && !",()".includes(s[i])) i++;
      const tok = s.slice(start, i).trim();
      ws();
      if (s[i] === "(") {
        i++;
        const children = list(depth + 1);
        if (s[i] !== ")") throw new ApiError(400, "Unbalanced ( in select", "PGRST100");
        i++;
        const m = tok.match(/^(\w+)(?:!(\w+))?$/);
        if (!m) throw new ApiError(400, `Bad relation "${tok}" in select`, "PGRST100");
        items.push({ kind: "embed", name: m[1], children });
      } else if (tok) {
        if (tok !== "*" && !/^\w+$/.test(tok)) throw new ApiError(400, `Bad column "${tok}" in select`, "PGRST100");
        items.push({ kind: "col", name: tok });
      }
      ws();
      if (s[i] === ",") i++;
    }
    return items;
  }
  const items = list(0);
  if (i < s.length) throw new ApiError(400, "Unbalanced ) in select", "PGRST100");
  return items.length ? items : [{ kind: "col", name: "*" }];
}

// ── WHERE / ORDER builders ────────────────────────────────────────────────
const need = (table, name) => {
  const col = TABLES[table].cols[name];
  if (!col) throw new ApiError(400, `column ${table}.${name} does not exist`, "42703");
  return col;
};

function filterSql(table, f) {
  const col = need(table, f.col);
  const c = f.col;
  const v = f.val;
  const P = (x) => toDb(col, x);
  switch (f.op) {
    case "eq": return v === null ? { sql: `${c} IS NULL`, params: [] } : { sql: `${c} = ?`, params: [P(v)] };
    case "neq": return v === null ? { sql: `${c} IS NOT NULL`, params: [] } : { sql: `${c} != ?`, params: [P(v)] };
    case "gt": return { sql: `${c} > ?`, params: [P(v)] };
    case "gte": return { sql: `${c} >= ?`, params: [P(v)] };
    case "lt": return { sql: `${c} < ?`, params: [P(v)] };
    case "lte": return { sql: `${c} <= ?`, params: [P(v)] };
    case "like":
    case "ilike": return { sql: `${c} LIKE ?`, params: [String(v).replace(/\*/g, "%")] };
    case "is":
      if (v === null) return { sql: `${c} IS NULL`, params: [] };
      return { sql: `${c} = ?`, params: [P(v)] };
    case "in": {
      if (!Array.isArray(v)) throw new ApiError(400, "in() needs an array", "PGRST100");
      if (!v.length) return { sql: "0", params: [] };
      return { sql: `${c} IN (${v.map(() => "?").join(",")})`, params: v.map(P) };
    }
    case "contains": {
      if (col.type !== "arr") throw new ApiError(400, `contains() works on array columns only (${c})`, "42883");
      const vals = Array.isArray(v) ? v : [v];
      if (!vals.length) return { sql: "1=1", params: [] };
      return {
        sql: vals.map(() => `EXISTS (SELECT 1 FROM json_each(${c}) WHERE value = ?)`).join(" AND "),
        params: vals,
      };
    }
    default:
      throw new ApiError(400, `Unknown filter operator "${f.op}"`, "PGRST100");
  }
}

function buildWhere(table, filters, extra) {
  const parts = [];
  const params = [];
  for (const f of filters || []) {
    const r = filterSql(table, f);
    parts.push(r.sql);
    params.push(...r.params);
  }
  if (extra) {
    parts.push(`(${extra.sql})`);
    params.push(...extra.params);
  }
  return { sql: parts.length ? parts.join(" AND ") : "1=1", params };
}

function orderSql(table, order) {
  if (!order || !order.length) return "";
  return (
    " ORDER BY " +
    order
      .map((o) => {
        need(table, o.col);
        const asc = o.asc !== false;
        return `${o.col} ${asc ? "ASC NULLS LAST" : "DESC NULLS FIRST"}`; // same NULL ordering as Postgres
      })
      .join(", ")
  );
}

// ── embedding + projection ────────────────────────────────────────────────
function shape(table, rows, items, user, db) {
  // 1) resolve embedded relations
  const embeds = items.filter((i) => i.kind === "embed");
  const embedded = {};
  for (const e of embeds) {
    const rel = (RELATIONS[table] || {})[e.name];
    if (!rel)
      throw new ApiError(400, `Could not find a relationship between '${table}' and '${e.name}'`, "PGRST200");
    const keys = [...new Set(rows.map((r) => r[rel.local]).filter((v) => v !== null && v !== undefined))];
    let related = [];
    if (keys.length) {
      related = db
        .prepare(`SELECT * FROM ${rel.table} WHERE ${rel.foreign} IN (${keys.map(() => "?").join(",")})`)
        .all(...keys)
        .map((r) => redact(rel.table, fromDbRow(rel.table, { ...r }), user));
    }
    const shaped = shape(rel.table, related, e.children, user, db);
    const idx = new Map();
    related.forEach((r, n) => {
      const k = r[rel.foreign];
      if (rel.many) (idx.get(k) || idx.set(k, []).get(k)).push(shaped[n]);
      else idx.set(k, shaped[n]);
    });
    embedded[e.name] = { rel, idx };
  }
  // 2) project columns
  const wantAll = items.some((i) => i.kind === "col" && i.name === "*");
  const cols = items.filter((i) => i.kind === "col" && i.name !== "*").map((i) => i.name);
  cols.forEach((c) => need(table, c));
  return rows.map((row) => {
    const out = {};
    if (wantAll) Object.assign(out, row);
    else for (const c of cols) out[c] = row[c] === undefined ? null : row[c];
    for (const [name, { rel, idx }] of Object.entries(embedded)) {
      const hit = idx.get(row[rel.local]);
      out[name] = rel.many ? hit || [] : hit === undefined ? null : hit;
    }
    return out;
  });
}

function finishRows(table, dbRows, req, user, db) {
  const rows = dbRows.map((r) => redact(table, fromDbRow(table, { ...r }), user));
  const items = parseSelect(req.select);
  return shape(table, rows, items, user, db);
}

function singleResult(rows, mode) {
  if (!mode) return rows;
  if (rows.length === 1) return rows[0];
  if (rows.length === 0 && mode === "maybe") return null;
  throw new ApiError(406, "JSON object requested, multiple (or no) rows returned", "PGRST116", `The result contains ${rows.length} rows`);
}

// ── errors from SQLite → Postgres-style errors the UI already understands ──
function mapDbError(e) {
  const m = String(e.message || "");
  if (m.includes("UNIQUE constraint failed") || m.includes("PRIMARY KEY")) {
    const what = (m.split(": ")[1] || "").split(",").map((s) => s.trim().split(".").pop()).join(", ");
    return new ApiError(409, `A record with this ${what || "value"} already exists.`, "23505", m);
  }
  if (m.includes("FOREIGN KEY constraint failed"))
    return new ApiError(409, "This record is linked to other records (or points to one that does not exist).", "23503", m);
  if (m.includes("NOT NULL constraint failed")) {
    const col = (m.split(": ")[1] || "").split(".").pop();
    return new ApiError(400, `"${col}" is required.`, "23502", m);
  }
  if (m.includes("CHECK constraint failed")) return new ApiError(400, `A value is out of the allowed range (${m.split(": ")[1] || "check"}).`, "23514", m);
  if (m.includes("ON CONFLICT clause does not match")) return new ApiError(400, "onConflict columns must match a unique constraint.", "42P10", m);
  return e;
}

// ── main entry ────────────────────────────────────────────────────────────
const MUTATING = new Set(["insert", "upsert", "update", "delete"]);

function execute(table, req, user) {
  if (!PUBLIC_TABLES.includes(table)) throw new ApiError(404, `Table '${table}' not found`, "42P01");
  const policy = policies[table];
  const db = getDb();
  const op = req.op || "select";
  try {
    if (op === "select") return doSelect(table, req, user, policy, db);
    if (!MUTATING.has(op)) throw new ApiError(400, `Unknown operation '${op}'`, "PGRST100");
    return doMutate(table, op, req, user, policy, db);
  } catch (e) {
    throw e instanceof ApiError ? e : mapDbError(e);
  }
}

function doSelect(table, req, user, policy, db) {
  const readCond = policy.read(user) || NONE;
  const where = buildWhere(table, req.filters, readCond);
  let count = null;
  if (req.count) count = db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where.sql}`).get(...where.params).n;
  if (req.head) return { data: null, count };
  let sql = `SELECT * FROM ${table} WHERE ${where.sql}${orderSql(table, req.order)}`;
  const params = [...where.params];
  if (Number.isInteger(req.limit) && req.limit >= 0) {
    sql += " LIMIT ?";
    params.push(Math.min(req.limit, 10000));
  } else sql += " LIMIT 10000";
  const rows = finishRows(table, db.prepare(sql).all(...params), req, user, db);
  return { data: singleResult(rows, req.single), count };
}

function denied() {
  return new ApiError(403, "You do not have permission to do that.", "42501");
}

function doMutate(table, op, req, user, policy, db) {
  const t = TABLES[table];
  const cols = t.cols;
  const hasUpdatedAt = !!cols.updated_at;
  const now = () => new Date().toISOString();
  let result;
  let eventType;

  const checkCols = (obj, { allowGenerated = false } = {}) => {
    for (const k of Object.keys(obj)) {
      const col = need(table, k);
      if (col.gen && !allowGenerated) throw new ApiError(400, `cannot write to generated column "${k}"`, "428C9");
    }
  };

  if (op === "insert" || op === "upsert") {
    const input = Array.isArray(req.values) ? req.values : [req.values];
    if (!input.length || input.some((r) => !r || typeof r !== "object")) throw new ApiError(400, "Nothing to insert", "PGRST102");
    const conflict = op === "upsert" ? String(req.onConflict || "id").split(",").map((s) => s.trim()) : null;
    if (conflict) conflict.forEach((c) => need(table, c));
    let updateCond = null;
    if (op === "upsert") {
      updateCond = policy.update(user);
      if (!updateCond) throw denied();
    }
    result = tx((d) => {
      const out = [];
      for (const raw of input) {
        const row = policy.insert(user, { ...raw }, d);
        if (!row) throw denied();
        checkCols(row);
        if (cols.id && cols.id.type === "uuid" && row.id === undefined && !cols.id.ref) row.id = crypto.randomUUID();
        const keys = Object.keys(row);
        const vals = keys.map((k) => toDb(cols[k], row[k]));
        let sql = `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
        const params = [...vals];
        if (conflict) {
          const allowed = policy.updateCols ? policy.updateCols(user) : undefined;
          let setKeys = keys.filter((k) => !conflict.includes(k) && k !== "id" && !(allowed && !allowed.includes(k)));
          if (policy.checkUpdate && !policy.checkUpdate(user, row, d)) throw denied();
          const sets = setKeys.map((k) => `${k} = excluded.${k}`);
          if (hasUpdatedAt && !keys.includes("updated_at") && (!allowed || allowed.includes("updated_at"))) {
            sets.push("updated_at = ?");
            params.push(now());
          }
          if (!sets.length) sets.push(`${conflict[0]} = excluded.${conflict[0]}`);
          const uc = updateCond;
          sql += ` ON CONFLICT (${conflict.join(", ")}) DO UPDATE SET ${sets.join(", ")} WHERE ${uc.sql}`;
          params.push(...uc.params);
        }
        sql += " RETURNING *";
        const got = d.prepare(sql).all(...params);
        if (!got.length) throw denied();
        out.push(...got);
      }
      return out;
    });
    eventType = "INSERT";
  } else {
    // update / delete need a filter: refusing "update everything" protects against client bugs
    if (!req.filters || !req.filters.length) throw new ApiError(400, `${op} requires at least one filter`, "PGRST100");
    const c = op === "update" ? policy.update(user) : policy.delete(user);
    if (!c) throw denied();
    const where = buildWhere(table, req.filters, c);
    if (op === "update") {
      const values = { ...(req.values || {}) };
      if (!Object.keys(values).length) throw new ApiError(400, "Nothing to update", "PGRST102");
      checkCols(values);
      const allowed = policy.updateCols ? policy.updateCols(user) : undefined;
      if (allowed) for (const k of Object.keys(values)) if (!allowed.includes(k)) throw denied();
      if (policy.checkUpdate && !policy.checkUpdate(user, values, db)) throw denied();
      if (cols.id) delete values.id;
      if (hasUpdatedAt && values.updated_at === undefined) values.updated_at = now();
      const keys = Object.keys(values);
      result = tx((d) =>
        d
          .prepare(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE ${where.sql} RETURNING *`)
          .all(...keys.map((k) => toDb(cols[k], values[k])), ...where.params),
      );
      eventType = "UPDATE";
    } else {
      result = tx((d) => d.prepare(`DELETE FROM ${table} WHERE ${where.sql} RETURNING *`).all(...where.params));
      eventType = "DELETE";
    }
  }

  const rawRows = result.map((r) => ({ ...r }));
  realtime.emit(table, eventType, rawRows.map((r) => fromDbRow(table, r)));

  if (!req.returning) {
    if (req.single && rawRows.length !== 1 && op !== "delete") singleResult(rawRows, req.single); // raises 406
    return { data: null, count: null };
  }
  const rows = finishRows(table, rawRows, req, user, db);
  return { data: singleResult(rows, req.single), count: null };
}

module.exports = { execute, ApiError, mapDbError, fromDbRow };
