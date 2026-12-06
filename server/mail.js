// Outgoing email. With SMTP_* configured it sends through your SMTP server
// (Gmail app password, Zoho, Brevo, cPanel mail ... anything SMTP).
// Without SMTP the message is printed to the server console so you can still
// copy password-reset / invitation links while developing.
const net = require("net");
const tls = require("tls");
const config = require("./config");

function smtpSend({ to, subject, text }) {
  const { host, port, secure, user, pass, from } = config.SMTP;
  return new Promise((resolve, reject) => {
    let socket;
    let buf = "";
    let waiting = null;
    const timer = setTimeout(() => fail(new Error("SMTP timeout")), 20000);
    const fail = (e) => { clearTimeout(timer); try { socket.destroy(); } catch {} reject(e); };

    const onData = (d) => {
      buf += d.toString();
      const lines = buf.split("\r\n");
      if (lines.length < 2) return;
      const last = lines[lines.length - 2];
      if (/^\d{3} /.test(last) && waiting) {
        const w = waiting; waiting = null;
        const reply = buf; buf = "";
        w(reply);
      }
    };
    const expect = (code) => new Promise((res, rej) => {
      waiting = (r) => (r.startsWith(String(code)) || (Array.isArray(code) && code.some((c) => r.startsWith(String(c)))) ? res(r) : rej(new Error(`SMTP: ${r.trim()}`)));
    });
    const send = async (line, code) => { const p = expect(code); socket.write(line + "\r\n"); return p; };
    const attach = (s) => { socket = s; s.on("data", onData); s.on("error", fail); };

    (async () => {
      const first = secure
        ? new Promise((r) => attach(tls.connect({ host, port, servername: host }, r)))
        : new Promise((r) => attach(net.connect({ host, port }, r)));
      const greeting = (() => { const p = expect(220); return p; })();
      await first;
      await greeting;
      await send("EHLO localhost", 250);
      if (!secure && !/^(localhost|127\.)/.test(host)) {
        await send("STARTTLS", 220);
        socket.removeAllListeners("data");
        const upgraded = await new Promise((r, j) => { const t = tls.connect({ socket, servername: host }, () => r(t)); t.on("error", j); });
        attach(upgraded);
        await send("EHLO localhost", 250);
      }
      if (user) {
        await send("AUTH LOGIN", 334);
        await send(Buffer.from(user).toString("base64"), 334);
        await send(Buffer.from(pass).toString("base64"), 235);
      }
      const addr = (s) => (s.match(/<([^>]+)>/) || [null, s])[1];
      await send(`MAIL FROM:<${addr(from)}>`, 250);
      await send(`RCPT TO:<${to}>`, [250, 251]);
      await send("DATA", 354);
      const safe = (s) => String(s).replace(/[\r\n]+/g, " ");
      const body = [
        `From: ${safe(from)}`, `To: ${safe(to)}`, `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
        "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "",
        Buffer.from(text).toString("base64").replace(/(.{76})/g, "$1\r\n"),
      ].join("\r\n");
      await send(`${body}\r\n.`, 250);
      try { socket.write("QUIT\r\n"); socket.end(); } catch {}
      clearTimeout(timer);
      resolve();
    })().catch(fail);
  });
}

const outbox = []; // filled only when MAIL_CAPTURE=1 (used by the automated tests)

async function sendMail({ to, subject, text }) {
  if (process.env.MAIL_CAPTURE) {
    outbox.push({ to, subject, text });
    return { sent: false };
  }
  if (config.SMTP.host) {
    try {
      await smtpSend({ to, subject, text });
      return { sent: true };
    } catch (e) {
      console.error(`[mail] SMTP send to ${to} failed: ${e.message}`);
    }
  }
  if (!config.QUIET) {
    console.log(`\n┌─ EMAIL (not sent – SMTP not configured or failed) ─────────────\n│ To:      ${to}\n│ Subject: ${subject}\n│\n${text.split("\n").map((l) => "│ " + l).join("\n")}\n└────────────────────────────────────────────────────────────────\n`);
  }
  return { sent: false };
}

module.exports = { sendMail, outbox };
