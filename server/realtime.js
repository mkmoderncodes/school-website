// Server-Sent Events hub: tells connected browsers "something changed in table X"
// so pages refresh live. Events only carry ids / foreign keys – never full rows –
// so nobody learns data they are not allowed to read (they refetch through /api/rest).
const clients = new Set();
const SLIM = ["id", "class_id", "student_id", "parent_id", "fee_id", "assignment_id", "profile_id", "user_id"];

const slim = (row) => (row ? Object.fromEntries(SLIM.filter((k) => row[k] !== undefined).map((k) => [k, row[k]])) : {});

function addClient(res) {
  clients.add(res);
  res.on("close", () => clients.delete(res));
}
function emit(table, eventType, rows) {
  if (!clients.size) return;
  for (const row of rows) {
    const payload = {
      schema: "public",
      table,
      eventType,
      new: eventType === "DELETE" ? {} : slim(row),
      old: eventType === "INSERT" ? {} : slim(row),
      commit_timestamp: new Date().toISOString(),
    };
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const c of clients) c.write(data);
  }
}
// keep proxies from closing idle streams
setInterval(() => { for (const c of clients) c.write(": ping\n\n"); }, 25000).unref();

module.exports = { addClient, emit };
