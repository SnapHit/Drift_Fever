/* THE LEADERBOARDS' STORE (round 3, 23 December 2026;
   crazygames/game/src/board/rules.js says what a board is and what is
   checked). One Durable Object, SQLite: a row for each player's best run
   on a board, and that run's path.

   What is kept about a player: the hash of 24 random letters their
   browser made up, and a name made here from that hash (live/names.js), so
   there is nothing to moderate. No address, header, country or anything
   typed is read into it, stored or logged.

   What bounds the cost: at most BOARD.KEEP runs a board, a day's board
   gone after BOARD.DAYS days, and at most POSTS_MAX kept runs a day (four
   rows each), under the account's free daily allowance. A run no better
   than the player's last writes nothing.

   Since 24 December 2026 it also keeps recorded runs of the races between
   people (/live/run; crazygames/game/src/versus/runs.js says what one is
   and checks it): for each track of that mode at most RUNS.KEEP, chosen so
   that quick and slow ones both stay, and at most RUNS.EACH of one
   player's. They come under the same daily ceiling, the same removal by
   the author, and the same hash and made up name.

   BOARD_KEY, a dashboard variable, opens /live/boards?key=..., where the
   author can take a player off every board. Unset, that page is a 404. */
import { DurableObject } from 'cloudflare:workers';
import { BOARD, PLAYER, checkRun, parseBoard, toBase64 } from '../crazygames/game/src/board/rules.js';
import { generatedName } from '../crazygames/game/src/live/names.js';
import { VS } from '../crazygames/game/src/versus/rules.js';
import { SET } from '../crazygames/game/src/versus/set.js';
import { RUNS, checkRaced, surplus } from '../crazygames/game/src/versus/runs.js';

export const BOARDS_ON = true;   // the one line: false shuts the leaderboards, and the game carries on without them
const POSTS_MAX = 12000;

const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
const store = env => env.BOARDS.get(env.BOARDS.idFromName('boards'));
export async function hash(s) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join(''); }
/* the same hash is always the same name */
export function nameOf(pid) { let k = 0; return generatedName(() => { const v = parseInt(pid.slice(k, k + 4), 16) / 65536; k = (k + 4) % 60; return v; }); }

export async function board(request, env, url) {
  if (!BOARDS_ON) return json({ ok: false, error: 'off' }, 503);
  try {
    if (request.method === 'GET') {
      const b = parseBoard(url.searchParams.get('b')), p = request.headers.get('x-player') || '';
      if (!b) return json({ ok: false, error: 'board' }, 400);
      return json(await store(env).standing(b.id, PLAYER.test(p) ? await hash('player ' + p) : ''));
    }
    if (request.method !== 'POST') return notFound();
    let from = '';
    try { from = new URL(request.headers.get('Origin') || '').host; } catch (e) { from = ''; }
    if (from !== url.host || +(request.headers.get('Content-Length') || 0) > BOARD.BODY_MAX) return json({ ok: false, error: 'refused' }, 403);
    const text = await request.text();
    if (text.length > BOARD.BODY_MAX) return json({ ok: false, error: 'refused' }, 403);
    let body = null;
    try { body = JSON.parse(text); } catch (e) { body = null; }
    const now = Date.now(), c = checkRun(body, now);
    if (!c.ok) return json({ ok: false, error: c.error }, 400);
    const R = c.run, pid = await hash('player ' + R.player), id = (await hash(pid + ' ' + R.board.id)).slice(0, 14);
    return json(await store(env).post(now, R.board.id, pid, { id, name: nameOf(pid), score: R.score, seconds: R.seconds, stars: R.stars, car: R.car, paint: R.paint, look: JSON.stringify(R.look) }, R.path));
  } catch (e) { return json({ ok: false, error: 'busy' }, 503); }
}

export async function ghost(request, env, url) {
  const id = url.searchParams.get('id') || '';
  if (!BOARDS_ON || request.method !== 'GET' || !/^[a-f0-9]{14}$/.test(id)) return json({ ok: false }, 404);
  try { const run = await store(env).run(id); return run ? json({ ok: true, run }) : json({ ok: false, error: 'gone' }, 404); } catch (e) { return json({ ok: false, error: 'busy' }, 503); }
}

/* a recorded run of a race between people: GET one to race (?t= its track, near= the time to look near, ms), POST one. on: whether that mode is (worker/index.js, the rooms' own switch) */
export async function run(request, env, url, on) {
  if (!BOARDS_ON || !on) return json({ ok: false, error: 'off' }, 503);
  try {
    if (request.method === 'GET') {
      const t = +url.searchParams.get('t'), near = +url.searchParams.get('near'), p = request.headers.get('x-player') || '';
      if (!SET[t] || !(near >= 0 && near <= VS.RACE_MS)) return json({ ok: false, error: 'track' }, 400);
      const r = await store(env).raced(t, near, PLAYER.test(p) ? await hash('player ' + p) : '');
      return r ? json({ ok: true, run: r }) : json({ ok: false, error: 'none' });
    }
    if (request.method !== 'POST') return notFound();
    let from = '';
    try { from = new URL(request.headers.get('Origin') || '').host; } catch (e) { from = ''; }
    if (from !== url.host || +(request.headers.get('Content-Length') || 0) > RUNS.BODY_MAX) return json({ ok: false, error: 'refused' }, 403);
    const text = await request.text();
    if (text.length > RUNS.BODY_MAX) return json({ ok: false, error: 'refused' }, 403);
    let body = null;
    try { body = JSON.parse(text); } catch (e) { body = null; }
    const c = checkRaced(body);
    if (!c.ok) return json({ ok: false, error: c.error }, 400);
    const R = c.run, now = Date.now(), pid = await hash('player ' + R.player), id = (await hash(pid + ' ' + R.track + ' ' + now)).slice(0, 14);
    return json({ ok: true, kept: await store(env).keep(now, R.track, pid, { id, name: nameOf(pid), ms: R.ms, car: R.car, paint: R.paint, look: JSON.stringify(R.look) }, R.path), name: nameOf(pid) });
  } catch (e) { return json({ ok: false, error: 'busy' }, 503); }
}

/* the author's page: every board's best, each with REMOVE, which takes that player off every board for good */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export async function admin(request, env, url) {
  const key = String((env && env.BOARD_KEY) || '');
  if (key.length < 8) return notFound();
  let given = url.searchParams.get('key'), id = '';
  if (request.method === 'POST') { const f = await request.formData(); given = f.get('key'); id = String(f.get('id') || ''); }
  if (given !== key) return notFound();
  if (id) await store(env).ban(id);
  const list = await store(env).all(20);
  const page = `<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Drift Fever leaderboards</title><style>body{font:16px/1.4 system-ui;margin:16px;max-width:640px;background:#14101f;color:#eee}h2{font-size:18px;margin:20px 0 4px}p{display:flex;gap:10px;align-items:center;margin:4px 0}form{margin-left:auto}button{min-height:36px}</style><h1>Leaderboards</h1>${id ? '<p>Removed.</p>' : ''}${list.map(b => `<h2>${esc(b.board)} (${b.total})</h2>` + b.rows.map((r, i) => `<p>${i + 1}. ${esc(r.name)}: ${r.score === null ? '' : r.score + ' in '}${r.seconds} s, ${esc(r.car)}<form method="post" action="/live/boards"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="id" value="${esc(r.id)}"><button>Remove</button></form></p>`).join('')).join('') || '<p>No runs yet.</p>'}`;
  return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}

export class Boards extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS entries (board TEXT, pid TEXT, id TEXT, name TEXT, score INTEGER, seconds REAL, stars INTEGER, car TEXT, at INTEGER, PRIMARY KEY (board, pid)) WITHOUT ROWID');
    this.sql.exec('CREATE INDEX IF NOT EXISTS best ON entries (board, score DESC, at)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, board TEXT, pid TEXT, name TEXT, score INTEGER, seconds REAL, car TEXT, paint TEXT, look TEXT, path BLOB) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS banned (pid TEXT PRIMARY KEY) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS raced (id TEXT PRIMARY KEY, track TEXT, pid TEXT, name TEXT, ms INTEGER, car TEXT, paint TEXT, look TEXT, path BLOB, at INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE INDEX IF NOT EXISTS racedms ON raced (track, ms)');
    this.day = ''; this.posts = 0;
  }
  /* career boards start again when BOARD.REV is raised; the old rows stay where they are */
  row(b) { return b.startsWith('c:') ? b + ':' + BOARD.REV : b; }
  /* a race between people starts its recorded runs again when VS.REV is raised, and the first run kept on a track clears the old ones away */
  track(t) { return VS.REV + ':' + t; }
  raced(t, near, pid) {
    const rows = this.sql.exec('SELECT id, ms FROM raced WHERE track = ? AND pid <> ? ORDER BY ABS(ms - ?) LIMIT 4', this.track(t), pid, near).toArray();
    if (!rows.length) return null;
    const r = this.sql.exec('SELECT id, name, ms, car, paint, look, path FROM raced WHERE id = ?', rows[Math.floor(Math.random() * rows.length)].id).one();
    let look = {}; try { look = JSON.parse(r.look); } catch (e) { look = {}; }
    return { ...r, track: t, look, path: toBase64(new Uint8Array(r.path)) };
  }
  keep(now, t, pid, e, path) {
    if (this.sql.exec('SELECT pid FROM banned WHERE pid = ?', pid).toArray().length) return false;
    this.today(now);
    if (this.posts >= POSTS_MAX) return false;
    const track = this.track(t), had = this.sql.exec('SELECT id, pid, ms, at FROM raced WHERE track = ?', track).toArray();
    if (had.length >= RUNS.FILL && now - had.reduce((m, r) => Math.max(m, r.at), 0) < RUNS.GAP_MS) return false;   // a flood of made up players puts in one a minute, not sixty a second
    if (!had.length) this.sql.exec("DELETE FROM raced WHERE track NOT LIKE ? || ':%'", String(VS.REV));
    const mine = had.filter(r => r.pid === pid).sort((a, b) => a.at - b.at);
    let out = mine.length >= RUNS.EACH ? mine[0].id : had.length >= RUNS.KEEP ? surplus([...had, { id: e.id, ms: e.ms, at: now }]) : null;
    if (out === e.id) return false;
    this.posts++;
    if (out) this.sql.exec('DELETE FROM raced WHERE id = ?', out);
    this.sql.exec('INSERT INTO raced (id, track, pid, name, ms, car, paint, look, path, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', e.id, track, pid, e.name, e.ms, e.car, e.paint, e.look, path, now);
    return true;
  }
  standing(b, pid) {
    const rows = this.sql.exec('SELECT pid, id, name, score, car FROM entries WHERE board = ? ORDER BY score DESC, at LIMIT ?', this.row(b), BOARD.KEEP).toArray();
    const k = pid ? rows.findIndex(r => r.pid === pid) : -1, pub = r => ({ id: r.id, name: r.name, score: r.score, car: r.car });
    /* the run to chase: the one just above you, or for someone not on the board its lowest */
    const up = k > 0 ? rows[k - 1] : k < 0 && rows.length ? rows[rows.length - 1] : null;
    return { ok: true, b, total: rows.length, top: rows.slice(0, BOARD.TOP).map((r, i) => ({ ...pub(r), me: i === k })), me: k >= 0 ? { rank: k + 1, ...pub(rows[k]) } : null, above: up ? pub(up) : null };
  }
  /* a new day: the count of what was kept starts again, and the old days' boards go */
  today(now) {
    const day = new Date(now).toISOString().slice(0, 10);
    if (day === this.day) return;
    this.day = day; this.posts = 0;
    const old = 'd:' + new Date(now - BOARD.DAYS * 86400000).toISOString().slice(0, 10);
    this.sql.exec("DELETE FROM runs WHERE id IN (SELECT id FROM entries WHERE board >= 'd:' AND board < ?)", old);
    this.sql.exec("DELETE FROM entries WHERE board >= 'd:' AND board < ?", old);
  }
  post(now, b, pid, e, path) {
    if (this.sql.exec('SELECT pid FROM banned WHERE pid = ?', pid).toArray().length) return this.standing(b, '');
    const row = this.row(b);
    this.today(now);
    const had = this.sql.exec('SELECT score FROM entries WHERE board = ? AND pid = ?', row, pid).toArray()[0];
    const rows = had ? null : this.sql.exec('SELECT pid, id, score FROM entries WHERE board = ? ORDER BY score DESC, at LIMIT ?', row, BOARD.KEEP + 1).toArray();
    const last = rows && rows.length >= BOARD.KEEP ? rows[BOARD.KEEP - 1] : null;
    if ((had && had.score >= e.score) || (last && last.score >= e.score) || this.posts >= POSTS_MAX) return { ...this.standing(b, pid), full: !!last && last.score >= e.score, name: e.name };
    this.posts++;
    this.sql.exec('INSERT OR REPLACE INTO entries (board, pid, id, name, score, seconds, stars, car, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', row, pid, e.id, e.name, e.score, e.seconds, e.stars, e.car, now);
    this.sql.exec('INSERT OR REPLACE INTO runs (id, board, pid, name, score, seconds, car, paint, look, path) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', e.id, b, pid, e.name, e.score, e.seconds, e.car, e.paint, e.look, path);
    if (last) { this.sql.exec('DELETE FROM entries WHERE board = ? AND pid = ?', row, last.pid); this.sql.exec('DELETE FROM runs WHERE id = ?', last.id); }
    return { ...this.standing(b, pid), posted: true, name: e.name };
  }
  run(id) {
    const r = this.sql.exec('SELECT id, board, name, score, seconds, car, paint, look, path FROM runs WHERE id = ?', id).toArray()[0];
    if (!r) return null;
    let look = {}; try { look = JSON.parse(r.look); } catch (e) { look = {}; }
    return { ...r, look, path: toBase64(new Uint8Array(r.path)) };
  }
  all(n) {
    const boards = this.sql.exec('SELECT board, COUNT(*) AS total FROM entries GROUP BY board ORDER BY board DESC').toArray();
    const raced = this.sql.exec('SELECT track, COUNT(*) AS total FROM raced GROUP BY track ORDER BY track').toArray();
    return boards.map(b => ({ ...b, rows: this.sql.exec('SELECT id, name, score, seconds, car FROM entries WHERE board = ? ORDER BY score DESC, at LIMIT ?', b.board, n).toArray() }))
      .concat(raced.map(b => ({ board: 'races, track ' + b.track, total: b.total, rows: this.sql.exec('SELECT id, name, NULL AS score, ms / 1000.0 AS seconds, car FROM raced WHERE track = ? ORDER BY ms LIMIT ?', b.track, RUNS.KEEP).toArray() })));
  }
  ban(id) {
    const r = this.sql.exec('SELECT pid FROM runs WHERE id = ? UNION SELECT pid FROM raced WHERE id = ?', id, id).toArray()[0];
    if (!r) return false;
    this.sql.exec('INSERT OR IGNORE INTO banned (pid) VALUES (?)', r.pid);
    this.sql.exec('DELETE FROM runs WHERE pid = ?', r.pid); this.sql.exec('DELETE FROM entries WHERE pid = ?', r.pid); this.sql.exec('DELETE FROM raced WHERE pid = ?', r.pid);
    return true;
  }
}
