// Site backend — zero runtime dependencies (Node >= 22.13: node:http + node:sqlite).
//
//   npm run server    bundles this file (inlining src/data/portfolio.ts) to
//                     server/dist/server.mjs with esbuild, then runs it.
//
// It serves the API on :8787 and the static Astro site from ./dist. Whenever the
// set of live posts changes (publish, edit, delete, or a scheduled date arriving),
// it exports the posts to JSON and runs `astro build` into a temp folder, then
// swaps it in atomically, so every page is plain pre-rendered HTML.
//
// Env:
//   PORT                 default 8787
//   DB_PATH              default ./server/data/portfolio.db
//   ADMIN_TOKEN          enables the admin API + /admin editor (Bearer token)
//   SITE_URL             public origin baked into canonical/OG/RSS/sitemap URLs at build time
//   AUTO_BUILD=0         don't rebuild the static site automatically (e.g. during `astro dev`)
//   NOTIFY_WEBHOOK_URL   optional Discord/Slack-style webhook pinged on new messages
//   TRUST_PROXY=1        read client IP from X-Forwarded-For (behind a reverse proxy)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { PROJECTS, LAB_POSTS, TERMINAL_COMMANDS, ENGINEER_PROFILE } from '../src/data/portfolio.ts';
import { DOMAINS, labPostToPost, readTimeFor, slugify } from '../src/lib/posts-shared.ts';


const HERE = path.dirname(fileURLToPath(import.meta.url));
// Works both from server/ (source) and server/dist/ (bundle).
const ROOT = path.resolve(HERE, path.basename(HERE) === 'dist' ? '../..' : '..');
const PORT = Number(process.env.PORT || 8787);
const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'server', 'data', 'portfolio.db');
const DIST = path.join(ROOT, 'dist');
const DIST_NEXT = path.join(ROOT, '.dist-next');
const DIST_OLD = path.join(ROOT, '.dist-old');
const POSTS_JSON = path.join(path.dirname(DB_PATH), 'posts.json');
const ASTRO_CLI = path.join(ROOT, 'node_modules', 'astro', 'astro.js');
const AUTO_BUILD = process.env.AUTO_BUILD !== '0';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const WEBHOOK = process.env.NOTIFY_WEBHOOK_URL || '';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const STARTED_AT = Date.now();

const PROJECT_IDS = new Set(PROJECTS.map((p) => p.id));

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
  CREATE TABLE IF NOT EXISTS posts (
    id         TEXT PRIMARY KEY,
    log_code   TEXT NOT NULL,
    title      TEXT NOT NULL,
    excerpt    TEXT NOT NULL DEFAULT '',
    domain     TEXT NOT NULL,
    tags       TEXT NOT NULL DEFAULT '[]',
    body       TEXT NOT NULL DEFAULT '',
    status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    date       TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS posts_public ON posts (status, date);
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

// Seed the blog with the original posts the first time the database is created.
if (Number(db.prepare('SELECT COUNT(*) AS n FROM posts').get().n) === 0) {
  const ins = db.prepare(
    'INSERT INTO posts (id, log_code, title, excerpt, domain, tags, body, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const p of LAB_POSTS.map(labPostToPost)) {
    ins.run(p.id, p.logCode, p.title, p.excerpt, p.domain, JSON.stringify(p.tags), p.body, p.status, p.date);
  }
}

const POST_COLS = 'id, log_code, title, excerpt, domain, tags, body, status, date, updated_at';
const PUBLIC = "status = 'published' AND date <= date('now')";
Object.assign(q, {
  publicPosts: db.prepare(`SELECT ${POST_COLS} FROM posts WHERE ${PUBLIC} ORDER BY date DESC, created_at DESC`),
  publicPost: db.prepare(`SELECT ${POST_COLS} FROM posts WHERE id = ? AND ${PUBLIC}`),
  allPosts: db.prepare(`SELECT ${POST_COLS} FROM posts ORDER BY date DESC, created_at DESC`),
  anyPost: db.prepare(`SELECT ${POST_COLS} FROM posts WHERE id = ?`),
  insertPost: db.prepare(
    'INSERT INTO posts (id, log_code, title, excerpt, domain, tags, body, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ),
  updatePost: db.prepare(
    "UPDATE posts SET id = ?, title = ?, excerpt = ?, domain = ?, tags = ?, body = ?, status = ?, date = ?, updated_at = datetime('now') WHERE id = ?"
  ),
  deletePost: db.prepare('DELETE FROM posts WHERE id = ?'),
  maxLogCode: db.prepare("SELECT MAX(CAST(SUBSTR(log_code, 5) AS INTEGER)) AS n FROM posts WHERE log_code LIKE 'LOG-%'"),
  renameCounter: db.prepare('UPDATE OR REPLACE counters SET key = ? WHERE key = ?'),
  deleteCounter: db.prepare('DELETE FROM counters WHERE key = ?'),
});

function rowToPost(r) {
  return {
    id: r.id,
    logCode: r.log_code,
    title: r.title,
    excerpt: r.excerpt,
    domain: r.domain,
    tags: JSON.parse(r.tags),
    date: r.date,
    readTime: readTimeFor(r.body),
    status: r.status,
    updatedAt: r.updated_at,
    body: r.body,
  };
}
/** Card/list shape: no body, no draft metadata. */
const summary = (r) => {
  const { body, status, updatedAt, ...rest } = rowToPost(r);
  return rest;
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

// ---------------------------------------------------------------- admin
function isAdmin(req, ip) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!ADMIN_TOKEN || !token) return false;
  // Lock out brute force: 10 wrong tokens per 15 minutes per visitor.
  const b = buckets.get(`authfail:${ip}`);
  if (b && b.count >= 10 && Date.now() <= b.reset) return false;
  const ok =
    token.length === ADMIN_TOKEN.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_TOKEN));
  if (!ok) rateLimited(`authfail:${ip}`, 10, 15 * 60_000);
  return ok;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);

/** Validates an admin post payload. Returns { post } or { errors }. */
function validatePost(body, existing) {
  const title = clean(body.title, 200);
  const id = clean(body.id, 80) ? slugify(clean(body.id, 80)) : existing?.id ?? slugify(title);
  const content = typeof body.body === 'string' ? body.body.replace(/\r\n/g, '\n').slice(0, 200_000) : '';
  const firstPara = content.split(/\n{2,}/).find((b) => b.trim() && !/^(#|```|>|!\[)/.test(b.trim())) ?? '';
  const excerpt = clean(body.excerpt, 400) || firstPara.replace(/[*_`#>\[\]]/g, '').trim().slice(0, 220);
  const domain = String(body.domain || '').toUpperCase();
  const rawTags = Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(',');
  const tags = [...new Set(rawTags.map((t) => clean(String(t), 30)).filter(Boolean))].slice(0, 10);
  const date = clean(body.date, 10) || existing?.date || today();
  const status = body.status === 'published' ? 'published' : 'draft';

  const errors = {};
  if (title.length < 3) errors.title = 'Give the post a title (3+ characters).';
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(id)) errors.id = 'Use 2–80 lowercase letters, numbers and dashes.';
  if (!DOMAINS.includes(domain)) errors.domain = `Pick one of ${DOMAINS.join(', ')}.`;
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) errors.date = 'Use the format YYYY-MM-DD.';
  if (status === 'published' && content.trim().length < 20) errors.body = 'Write at least a few lines before publishing.';
  if (Object.keys(errors).length) return { errors };
  return { post: { id, title, excerpt, domain, tags, body: content, date, status } };
}

// ---------------------------------------------------------------- static site builds
// Live posts, exactly as the static pages will show them.
function exportPosts() {
  const posts = q.publicPosts.all().map((r) => rowToPost(r));
  const json = JSON.stringify({ posts });
  return { json, hash: crypto.createHash('sha256').update(json).digest('hex').slice(0, 16) };
}

const build = { state: 'idle', lastBuiltAt: null, durationMs: null, error: null, hash: null, again: false, timer: null };
try {
  build.hash = fs.readFileSync(path.join(DIST, '.build-hash'), 'utf8').trim();
  build.lastBuiltAt = fs.statSync(path.join(DIST, '.build-hash')).mtime.toISOString();
} catch {
  /* never built by this server */
}

/** Rebuild if live content differs from what's deployed (or always, with force). */
function requestBuild(reason, force = false) {
  if (!AUTO_BUILD && !force) return;
  if (build.state === 'building') {
    build.again = true;
    return;
  }
  if (!force && exportPosts().hash === build.hash && fs.existsSync(path.join(DIST, 'index.html'))) return;
  build.state = 'queued';
  clearTimeout(build.timer);
  // Debounce: a burst of saves produces one build.
  build.timer = setTimeout(() => runBuild(reason), 600);
}

function runBuild(reason) {
  const { json, hash } = exportPosts();
  fs.writeFileSync(POSTS_JSON, json);
  build.state = 'building';
  build.again = false;
  const started = Date.now();
  console.log(`[build] starting (${reason})`);
  fs.rmSync(DIST_NEXT, { recursive: true, force: true });

  const child = spawn(process.execPath, [ASTRO_CLI, 'build', '--silent'], {
    cwd: ROOT,
    env: { ...process.env, POSTS_JSON, ASTRO_OUT_DIR: DIST_NEXT, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  const keep = (d) => (log = (log + d).slice(-4000));
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  child.on('error', (err) => keep(String(err)));
  child.on('close', (code) => {
    build.durationMs = Date.now() - started;
    if (code === 0) {
      try {
        fs.writeFileSync(path.join(DIST_NEXT, '.build-hash'), hash);
        // Swap in the new site: two renames, so requests never see a half-written folder.
        fs.rmSync(DIST_OLD, { recursive: true, force: true });
        if (fs.existsSync(DIST)) fs.renameSync(DIST, DIST_OLD);
        fs.renameSync(DIST_NEXT, DIST);
        fs.rmSync(DIST_OLD, { recursive: true, force: true });
        Object.assign(build, { state: 'idle', error: null, hash, lastBuiltAt: new Date().toISOString() });
        console.log(`[build] done in ${(build.durationMs / 1000).toFixed(1)}s`);
      } catch (err) {
        Object.assign(build, { state: 'failed', error: String(err) });
        console.error('[build] swap failed:', err);
      }
    } else {
      Object.assign(build, { state: 'failed', error: log.trim().slice(-1500) || `astro exited with ${code}` });
      console.error(`[build] failed (exit ${code}); keeping the previous site.\n${build.error}`);
    }
    if (build.again) requestBuild('changes during build');
  });
}

const buildStatus = () => ({
  state: build.state,
  lastBuiltAt: build.lastBuiltAt,
  durationMs: build.durationMs,
  error: build.error,
});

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

  if (pathname === '/api/posts' && method === 'GET') {
    return send(res, 200, { posts: q.publicPosts.all().map(summary) });
  }

  let m = pathname.match(/^\/api\/posts\/([a-z0-9-]+)$/);
  if (m && method === 'GET') {
    const row = q.publicPost.get(m[1]);
    if (!row) return send(res, 404, { error: 'Post not found' });
    const { status, ...post } = rowToPost(row);
    return send(res, 200, { post });
  }

  m = pathname.match(/^\/api\/posts\/([a-z0-9-]+)\/view$/);
  if (m && method === 'POST') {
    if (!q.publicPost.get(m[1])) return send(res, 404, { error: 'Unknown post' });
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

  if (pathname.startsWith('/api/admin/')) {
    if (!isAdmin(req, ip)) return send(res, 401, { error: 'Unauthorized' });

    if (pathname === '/api/admin/session' && method === 'GET') return send(res, 200, { ok: true });

    if (pathname === '/api/admin/build' && method === 'GET') return send(res, 200, buildStatus());
    if (pathname === '/api/admin/build' && method === 'POST') {
      requestBuild('manual', true);
      return send(res, 202, buildStatus());
    }

    if (pathname === '/api/admin/messages' && method === 'GET') {
      const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50));
      const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
      return send(res, 200, {
        total: Number(q.countMessages.get().n),
        messages: q.listMessages.all(limit, offset),
      });
    }

    if (pathname === '/api/admin/posts' && method === 'GET') {
      return send(res, 200, { posts: q.allPosts.all().map((r) => {
        const { body, ...p } = rowToPost(r);
        return p;
      }) });
    }

    if (pathname === '/api/admin/posts' && method === 'POST') {
      const { post, errors } = validatePost(await readJson(req, 512 * 1024));
      if (errors) return send(res, 422, { error: 'Validation failed', fields: errors });
      if (q.anyPost.get(post.id)) return send(res, 409, { error: 'A post with that URL already exists.', fields: { id: 'Already taken.' } });
      const logCode = `LOG-${String(Number(q.maxLogCode.get().n ?? 0) + 1).padStart(3, '0')}`;
      q.insertPost.run(post.id, logCode, post.title, post.excerpt, post.domain, JSON.stringify(post.tags), post.body, post.status, post.date);
      console.log(`[blog] created ${post.id} (${post.status})`);
      requestBuild(`created ${post.id}`);
      return send(res, 201, { post: rowToPost(q.anyPost.get(post.id)) });
    }

    m = pathname.match(/^\/api\/admin\/posts\/([a-z0-9-]+)$/);
    if (m) {
      const existing = q.anyPost.get(m[1]);
      if (!existing) return send(res, 404, { error: 'Post not found' });
      if (method === 'GET') return send(res, 200, { post: rowToPost(existing) });

      if (method === 'PUT') {
        const { post, errors } = validatePost(await readJson(req, 512 * 1024), existing);
        if (errors) return send(res, 422, { error: 'Validation failed', fields: errors });
        if (post.id !== m[1] && q.anyPost.get(post.id)) {
          return send(res, 409, { error: 'A post with that URL already exists.', fields: { id: 'Already taken.' } });
        }
        q.updatePost.run(post.id, post.title, post.excerpt, post.domain, JSON.stringify(post.tags), post.body, post.status, post.date, m[1]);
        if (post.id !== m[1]) q.renameCounter.run(`post:${post.id}`, `post:${m[1]}`);
        console.log(`[blog] updated ${post.id} (${post.status})`);
        requestBuild(`updated ${post.id}`);
        return send(res, 200, { post: rowToPost(q.anyPost.get(post.id)) });
      }

      if (method === 'DELETE') {
        q.deletePost.run(m[1]);
        q.deleteCounter.run(`post:${m[1]}`);
        console.log(`[blog] deleted ${m[1]}`);
        requestBuild(`deleted ${m[1]}`);
        return send(res, 200, { ok: true });
      }
    }
    return send(res, 404, { error: 'Not found' });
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
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.avif': 'image/avif',
};

/** Maps a URL path to a built file: exact file, folder/index.html, or name.html. */
function resolveFile(pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return { status: 400 };
  }
  const base = path.normalize(path.join(DIST, rel));
  if (base !== DIST && !base.startsWith(DIST + path.sep)) return { status: 403 };
  for (const f of [base, path.join(base, 'index.html'), base.replace(/\/+$/, '') + '.html']) {
    try {
      if (fs.statSync(f).isFile()) return { status: 200, file: f };
    } catch {
      /* try next */
    }
  }
  return { status: 404, file: path.join(DIST, '404.html') };
}

function serveStatic(req, res, url) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '10' });
    return res.end(build.state === 'failed' ? 'The site failed to build. Check the server log.' : 'The site is being built. Refresh in a few seconds.');
  }
  // /blog/ -> /blog (one canonical URL per page)
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    res.writeHead(301, { Location: url.pathname.replace(/\/+$/, '') + url.search });
    return res.end();
  }
  const { status, file } = resolveFile(url.pathname);
  if (!file || !fs.existsSync(file)) {
    res.writeHead(status === 200 ? 404 : status);
    return res.end();
  }
  const ext = path.extname(file);
  const hashed = url.pathname.startsWith('/_astro/');
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    ...(url.pathname.startsWith('/admin') ? { 'X-Robots-Tag': 'noindex' } : {}),
  });
  if (req.method === 'HEAD') return res.end();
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
  if (!ADMIN_TOKEN) console.log('[api] ADMIN_TOKEN not set — admin API and /admin editor disabled');
  // Build on start if the deployed site is missing or out of date.
  requestBuild('startup');
  // Scheduled posts go live when their date arrives: check every 10 minutes.
  setInterval(() => requestBuild('schedule check'), 10 * 60_000).unref();
});

const shutdown = () => server.close(() => (db.close(), process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
