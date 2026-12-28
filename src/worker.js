// 2027 Stranger Pact: Cloudflare Worker (API + share-image meta) with D1 storage.
import { cleanGoal, checkGoal } from './moderation.js';
import { SEEDS } from './seeds.js';

const DAY = 86_400_000;
const MAX_PACTS_PER_DAY = 5; // per visitor
const MAX_REPORTS_PER_DAY = 20; // per visitor
const HIDE_AT_REPORTS = 2; // a goal disappears after 2 reports
const KEEP_DAYS = 30; // goals are deleted after 30 days

// ---------------------------------------------------------------- helpers

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

// Daily-salted hash: lets us rate-limit and avoid showing you your own goal,
// without ever storing an IP address. The hash changes every day.
async function visitorId(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  return sha256(`${ip}|${day}|${env.SALT || 'pact-2027'}`);
}

function countryOf(request) {
  const c = request.cf && request.cf.country;
  return typeof c === 'string' && /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null;
}

function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function readJson(request) {
  try {
    if (!(request.headers.get('content-type') || '').includes('application/json')) return null;
    const text = await request.text();
    if (text.length > 2048) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function totalPacts(env) {
  return (await env.DB.prepare("SELECT value FROM meta WHERE key = 'total'").first('value')) ?? 0;
}

// ---------------------------------------------------------------- API

async function handlePact(request, env) {
  const body = await readJson(request);
  if (!body) return json({ error: 'invalid' }, 400);

  const goal = cleanGoal(body.goal);
  if (!goal) return json({ error: 'invalid' }, 400);
  const lang = body.locale === 'en' ? 'en' : 'ar';

  const verdict = checkGoal(goal);
  if (verdict) return json({ error: verdict }, 422); // nothing is stored

  const visitor = await visitorId(request, env);
  const country = countryOf(request);
  const now = Date.now();

  const used = await env.DB.prepare('SELECT COUNT(*) AS n FROM pacts WHERE visitor = ?').bind(visitor).first('n');
  if (used >= MAX_PACTS_PER_DAY) return json({ error: 'rate' }, 429);

  const ins = await env.DB
    .prepare('INSERT INTO pacts (goal, lang, country, visitor, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(goal, lang, country, visitor, now)
    .run();
  const myId = ins.meta.last_row_id;
  await env.DB.prepare("UPDATE meta SET value = value + 1 WHERE key = 'total'").run();

  // Most recent visible goal from someone else; prefer the visitor's language.
  const { results } = await env.DB
    .prepare(
      `SELECT id, goal, lang, country, created_at FROM pacts
       WHERE hidden = 0 AND visitor != ? AND id != ? AND lower(goal) != lower(?)
       ORDER BY id DESC LIMIT 10`,
    )
    .bind(visitor, myId, goal)
    .all();
  const pick = results.find((r) => r.lang === lang) || results[0];

  let match;
  if (pick) {
    match = { id: pick.id, goal: pick.goal, country: pick.country, createdAt: pick.created_at, seeded: false };
  } else {
    const seed = SEEDS[Math.floor(Math.random() * SEEDS.length)];
    match = { id: null, goal: seed[lang === 'en' ? 0 : 1], country: null, createdAt: null, seeded: true };
  }

  return json({ ok: true, me: { id: myId, country }, match, total: await totalPacts(env) });
}

async function handleReport(request, env) {
  const body = await readJson(request);
  const id = body && Number.isInteger(body.id) ? body.id : 0;
  if (id < 1) return json({ error: 'invalid' }, 400);

  const reporter = await visitorId(request, env);
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE reporter = ?').bind(reporter).first('n');
  if (n >= MAX_REPORTS_PER_DAY) return json({ error: 'rate' }, 429);

  const pact = await env.DB.prepare('SELECT visitor FROM pacts WHERE id = ?').bind(id).first();
  if (!pact || pact.visitor === reporter) return json({ ok: true }); // unknown or your own goal: ignore quietly

  const r = await env.DB
    .prepare('INSERT OR IGNORE INTO reports (pact_id, reporter, created_at) VALUES (?, ?, ?)')
    .bind(id, reporter, Date.now())
    .run();
  if (r.meta.changes === 1) {
    await env.DB
      .prepare('UPDATE pacts SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= ? THEN 1 ELSE hidden END WHERE id = ?')
      .bind(HIDE_AT_REPORTS, id)
      .run();
  }
  return json({ ok: true });
}

async function api(request, env, url) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  try {
    if (url.pathname === '/api/pact' && request.method === 'POST') return await handlePact(request, env);
    if (url.pathname === '/api/report' && request.method === 'POST') return await handleReport(request, env);
    if (url.pathname === '/api/stats' && request.method === 'GET') return json({ total: await totalPacts(env) });
  } catch (err) {
    console.error('api error', err);
    return json({ error: 'server' }, 500);
  }
  return json({ error: 'not_found' }, 404);
}

// ---------------------------------------------------------------- home page

// Serves index.html and fills in absolute URLs for the share preview (og:image etc.).
async function home(request, env, url) {
  const res = await env.ASSETS.fetch(request);
  const type = res.headers.get('content-type') || '';
  if (!type.includes('text/html')) return res;

  const origin = url.origin;
  const setContent = (value) => ({ element: (el) => el.setAttribute('content', value) });
  const out = new HTMLRewriter()
    .on('meta[property="og:image"]', setContent(origin + '/og.png'))
    .on('meta[name="twitter:image"]', setContent(origin + '/og.png'))
    .on('meta[property="og:url"]', setContent(origin + '/'))
    .transform(res);

  const headers = new Headers(out.headers);
  headers.set(
    'content-security-policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://flagcdn.com; connect-src 'self'; " +
      "base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  return new Response(out.body, { status: out.status, headers });
}

// ---------------------------------------------------------------- cleanup (cron)

async function cleanup(env) {
  const cutoff = Date.now() - KEEP_DAYS * DAY;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM reports WHERE pact_id IN (SELECT id FROM pacts WHERE created_at < ?)').bind(cutoff),
    env.DB.prepare('DELETE FROM reports WHERE created_at < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM pacts WHERE created_at < ?').bind(cutoff),
  ]);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(request, env, url);
    if (url.pathname === '/') return home(request, env, url);
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(cleanup(env));
  },
};
