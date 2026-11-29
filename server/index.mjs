// Portfolio backend — zero dependencies (Node >= 22.13: node:http + node:sqlite).
//
//   npm run server    bundles this file (inlining src/data/portfolio.ts) to
//                     server/dist/server.mjs with esbuild, then runs it.
//   API on :8787; also serves the built frontend from ./dist in production.
//
// Env:
//   PORT                 default 8787
//   DB_PATH              default ./server/data/portfolio.db
//   ADMIN_TOKEN          enables GET /api/admin/messages (Bearer token)
//   NOTIFY_WEBHOOK_URL   optional Discord/Slack-style webhook pinged on new messages
//   TRUST_PROXY=1        read client IP from X-Forwarded-For (behind a reverse proxy)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { PROJECTS, LAB_POSTS, TERMINAL_COMMANDS, ENGINEER_PROFILE } from '../src/data/portfolio.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Works both from server/ (source) and server/dist/ (bundle).
const ROOT = path.resolve(HERE, path.basename(HERE) === 'dist' ? '../..' : '..');
const PORT = Number(process.env.PORT || 8787);
const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'server', 'data', 'portfolio.db');
const DIST = path.join(ROOT, 'dist');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const WEBHOOK = process.env.NOTIFY_WEBHOOK_URL || '';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const STARTED_AT = Date.now();

const PROJECT_IDS = new Set(PROJECTS.map((p) => p.id));
const POST_IDS = new Set(LAB_POSTS.map((p) => p.id));

// ---------------------------------------------------------------- database
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    message    TEXT NOT NULL,
    ip_hash    TEXT NOT NULL,
    user_agent TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS counters (
    key   TEXT PRIMARY KEY,
    value INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS kudos (
    project_id TEXT NOT NULL,
    ip_hash    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (project_id, ip_hash)
  );
`);

const q = {
  insertMessage: db.prepare(
    'INSERT INTO messages (name, email, message, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?)'
  ),
  listMessages: db.prepare(
    'SELECT id, name, email, message, created_at FROM messages ORDER BY id DESC LIMIT ? OFFSET ?'
  ),
  countMessages: db.prepare('SELECT COUNT(*) AS n FROM messages'),
  bump: db.prepare(
    'INSERT INTO counters (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1 RETURNING value'
  ),
  getCounter: db.prepare('SELECT value FROM counters WHERE key = ?'),
  countersLike: db.prepare('SELECT key, value FROM counters WHERE key LIKE ?'),
  addKudos: db.prepare('INSERT OR IGNORE INTO kudos (project_id, ip_hash) VALUES (?, ?)'),
  kudosFor: db.prepare('SELECT COUNT(*) AS n FROM kudos WHERE project_id = ?'),
  kudosAll: db.prepare('SELECT project_id, COUNT(*) AS n FROM kudos GROUP BY project_id'),
  kudosMine: db.prepare('SELECT project_id FROM kudos WHERE ip_hash = ?'),
};

const counter = (key) => Number(q.getCounter.get(key)?.value ?? 0);

// ---------------------------------------------------------------- helpers
// IPs are never stored raw: salted hash, salt persisted in the DB so hashes stay stable.
const SALT = (() => {
  const row = db.prepare("SELECT value FROM counters WHERE key = '__salt'").get();
  if (row) return String(row.value);
  const s = crypto.randomInt(1, 2 ** 47);
  db.prepare("INSERT INTO counters (key, value) VALUES ('__salt', ?)").run(s);
  return String(s);
})();

function clientIp(req) {
  if (TRUST_PROXY) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}
const ipHash = (req) =>
  crypto.createHash('sha256').update(SALT + clientIp(req)).digest('hex').slice(0, 32);

// Simple fixed-window rate limiter, in memory.
const buckets = new Map();
function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  b.count += 1;
  return b.count > limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k);
}, 60_000).unref();

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(json),
  });
  res.end(json);
}

function readJson(req, maxBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${d}d ${h}h ${m}m ${s % 60}s`;
}

function stats() {
  const postViews = Object.fromEntries(
    q.countersLike.all('post:%').map((r) => [String(r.key).slice(5), Number(r.value)])
  );
  const kudos = Object.fromEntries(q.kudosAll.all().map((r) => [r.project_id, Number(r.n)]));
  return {
    visits: counter('visits'),
    messages: Number(q.countMessages.get().n),
    totalReads: Object.values(postViews).reduce((a, b) => a + b, 0),
    totalKudos: Object.values(kudos).reduce((a, b) => a + b, 0),
    postViews,
    kudos,
    uptimeSeconds: Math.floor((Date.now() - STARTED_AT) / 1000),
  };
}

async function notify(msg) {
  if (!WEBHOOK) return;
  const text = `📡 New portfolio message from ${msg.name} <${msg.email}>\n\n${msg.message}`;
  try {
    await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text.slice(0, 1900), text }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.warn('[notify] webhook failed:', err.message);
  }
}

// ---------------------------------------------------------------- terminal
function runTerminal(raw, req) {
  const cmd = raw.trim().toLowerCase().split(/\s+/)[0] || '';
  if (!cmd) return [];
  if (cmd === 'help') {
    return [
      ...TERMINAL_COMMANDS.help.filter((l) => !l.includes('clear')),
      '  telemetry   — live site counters from the backend',
      '  uptime      — how long this server has been running',
      '  ping        — round-trip check to the API',
      '  clear       — flush terminal buffer',
    ];
  }
  if (cmd === 'telemetry') {
    const s = stats();
    return [
      `VISITS        : ${s.visits}`,
      `NOTES READ    : ${s.totalReads}`,
      `KUDOS SENT    : ${s.totalKudos}`,
      `MESSAGES RECV : ${s.messages}`,
      `LINK          : NOMINAL`,
    ];
  }
  if (cmd === 'uptime') return [`UPTIME : ${formatUptime(Date.now() - STARTED_AT)}`];
  if (cmd === 'ping') return [`PONG  : ${new Date().toISOString()}  from ${req.headers.host ?? 'api'}`];
  if (cmd === 'sudo') return ['Permission denied. Nice try though.'];
  if (cmd === 'contact' || cmd === 'email') return [`COMMS_LINK : ${ENGINEER_PROFILE.email}`];
  if (TERMINAL_COMMANDS[cmd]) return TERMINAL_COMMANDS[cmd];
  return [`command not found: ${cmd.slice(0, 40)} — type 'help'`];
}

// ---------------------------------------------------------------- routes
async function handleApi(req, res, url) {
  const { pathname } = url;
  const method = req.method || 'GET';
  const ip = ipHash(req);

  if (rateLimited(`global:${ip}`, 240, 60_000)) return send(res, 429, { error: 'Slow down.' });

  if (pathname === '/api/health' && method === 'GET') {
    return send(res, 200, { ok: true, uptimeSeconds: Math.floor((Date.now() - STARTED_AT) / 1000) });
  }

  if (pathname === '/api/stats' && method === 'GET') {
    return send(res, 200, { ...stats(), myKudos: q.kudosMine.all(ip).map((r) => r.project_id) });
  }

  if (pathname === '/api/visit' && method === 'POST') {
    // Count at most one visit per visitor per 30 minutes.
    const counted = !rateLimited(`visit:${ip}`, 1, 30 * 60_000);
    const visits = counted ? Number(q.bump.get('visits').value) : counter('visits');
    return send(res, 200, { visits, counted });
  }

  let m = pathname.match(/^\/api\/posts\/([a-z0-9-]+)\/view$/);
  if (m && method === 'POST') {
    if (!POST_IDS.has(m[1])) return send(res, 404, { error: 'Unknown post' });
    const counted = !rateLimited(`view:${m[1]}:${ip}`, 1, 10 * 60_000);
    const key = `post:${m[1]}`;
    const views = counted ? Number(q.bump.get(key).value) : counter(key);
    return send(res, 200, { id: m[1], views });
  }

  m = pathname.match(/^\/api\/projects\/([a-z0-9-]+)\/kudos$/);
  if (m && method === 'POST') {
    if (!PROJECT_IDS.has(m[1])) return send(res, 404, { error: 'Unknown project' });
    const r = q.addKudos.run(m[1], ip);
    return send(res, 200, {
      id: m[1],
      kudos: Number(q.kudosFor.get(m[1]).n),
      added: r.changes > 0,
    });
  }

  if (pathname === '/api/terminal' && method === 'POST') {
    if (rateLimited(`term:${ip}`, 60, 60_000)) return send(res, 429, { error: 'Terminal cooling down.' });
    const body = await readJson(req, 2048);
    return send(res, 200, { lines: runTerminal(clean(body.cmd, 80), req) });
  }

  if (pathname === '/api/contact' && method === 'POST') {
    const body = await readJson(req);
    // Honeypot: real users never fill the hidden "company" field. Pretend success.
    if (clean(body.company, 200)) return send(res, 200, { ok: true });

    const name = clean(body.name, 120);
    const email = clean(body.email, 200);
    const message = clean(body.message, 5000);
    const errors = {};
    if (name.length < 2) errors.name = 'Please share your name.';
    if (!EMAIL_RE.test(email)) errors.email = 'That email doesn’t look right.';
    if (message.length < 10) errors.message = 'A little more detail, please (10+ characters).';
    if (Object.keys(errors).length) return send(res, 422, { error: 'Validation failed', fields: errors });

    if (rateLimited(`contact:${ip}`, 5, 60 * 60_000)) {
      return send(res, 429, { error: 'Too many messages this hour — try again later or email directly.' });
    }

    const ua = clean(req.headers['user-agent'], 300);
    const r = q.insertMessage.run(name, email, message, ip, ua);
    notify({ name, email, message });
    console.log(`[contact] #${r.lastInsertRowid} from ${name} <${email}>`);
    return send(res, 201, { ok: true, id: Number(r.lastInsertRowid) });
  }

  if (pathname === '/api/admin/messages' && method === 'GET') {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const ok =
      ADMIN_TOKEN &&
      token.length === ADMIN_TOKEN.length &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_TOKEN));
    if (!ok) return send(res, 401, { error: 'Unauthorized' });
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50));
    const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    return send(res, 200, {
      total: Number(q.countMessages.get().n),
      messages: q.listMessages.all(limit, offset),
    });
  }

  return send(res, 404, { error: 'Not found' });
}

// ---------------------------------------------------------------- static (production)
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function serveStatic(req, res, url) {
  if (!fs.existsSync(DIST)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Frontend not built. Run `npm run build`, or use the Vite dev server.');
  }
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  let file = path.normalize(path.join(DIST, rel));
  if (file !== DIST && !file.startsWith(DIST + path.sep)) {
    res.writeHead(403);
    return res.end();
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  const ext = path.extname(file);
  const immutable = file.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  fs.createReadStream(file).pipe(res);
}

// ---------------------------------------------------------------- server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url);
    send(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Server error' : err.message });
  }
});

server.listen(PORT, () => {
  console.log(`[api] listening on http://localhost:${PORT}  (db: ${path.relative(ROOT, DB_PATH)})`);
  if (!ADMIN_TOKEN) console.log('[api] ADMIN_TOKEN not set — /api/admin/messages disabled');
});

const shutdown = () => server.close(() => (db.close(), process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
