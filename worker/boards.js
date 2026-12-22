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

   BOARD_KEY, a dashboard variable, opens /live/boards?key=..., where the
   author can take a player off every board. Unset, that page is a 404. */
import { DurableObject } from 'cloudflare:workers';
import { BOARD, PLAYER, checkRun, parseBoard, toBase64 } from '../crazygames/game/src/board/rules.js';
import { generatedName } from '../crazygames/game/src/live/names.js';

export const BOARDS_ON = true;   // the one line: false shuts the leaderboards, and the game carries on without them
const POSTS_MAX = 12000;

const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
const store = env => env.BOARDS.get(env.BOARDS.idFromName('boards'));
async function hash(s) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join(''); }
/* the same hash is always the same name */
function nameOf(pid) { let k = 0; return generatedName(() => { const v = parseInt(pid.slice(k, k + 4), 16) / 65536; k = (k + 4) % 60; return v; }); }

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
  const page = `<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Drift Fever leaderboards</title><style>body{font:16px/1.4 system-ui;margin:16px;max-width:640px;background:#14101f;color:#eee}h2{font-size:18px;margin:20px 0 4px}p{display:flex;gap:10px;align-items:center;margin:4px 0}form{margin-left:auto}button{min-height:36px}</style><h1>Leaderboards</h1>${id ? '<p>Removed.</p>' : ''}${list.map(b => `<h2>${esc(b.board)} (${b.total})</h2>` + b.rows.map((r, i) => `<p>${i + 1}. ${esc(r.name)}: ${r.score} in ${r.seconds} s, ${esc(r.car)}<form method="post" action="/live/boards"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="id" value="${esc(r.id)}"><button>Remove</button></form></p>`).join('')).join('') || '<p>No runs yet.</p>'}`;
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
    this.day = ''; this.posts = 0;
  }
  /* career boards start again when BOARD.REV is raised; the old rows stay where they are */
  row(b) { return b.startsWith('c:') ? b + ':' + BOARD.REV : b; }
  standing(b, pid) {
    const rows = this.sql.exec('SELECT pid, id, name, score, car FROM entries WHERE board = ? ORDER BY score DESC, at LIMIT ?', this.row(b), BOARD.KEEP).toArray();
    const k = pid ? rows.findIndex(r => r.pid === pid) : -1, pub = r => ({ id: r.id, name: r.name, score: r.score, car: r.car });
    /* the run to chase: the one just above you, or for someone not on the board its lowest */
    const up = k > 0 ? rows[k - 1] : k < 0 && rows.length ? rows[rows.length - 1] : null;
    return { ok: true, b, total: rows.length, top: rows.slice(0, BOARD.TOP).map((r, i) => ({ ...pub(r), me: i === k })), me: k >= 0 ? { rank: k + 1, ...pub(rows[k]) } : null, above: up ? pub(up) : null };
  }
  post(now, b, pid, e, path) {
    if (this.sql.exec('SELECT pid FROM banned WHERE pid = ?', pid).toArray().length) return this.standing(b, '');
    const day = new Date(now).toISOString().slice(0, 10), row = this.row(b);
    if (day !== this.day) {
      this.day = day; this.posts = 0;
      const old = 'd:' + new Date(now - BOARD.DAYS * 86400000).toISOString().slice(0, 10);
      this.sql.exec("DELETE FROM runs WHERE id IN (SELECT id FROM entries WHERE board >= 'd:' AND board < ?)", old);
      this.sql.exec("DELETE FROM entries WHERE board >= 'd:' AND board < ?", old);
    }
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
    return boards.map(b => ({ ...b, rows: this.sql.exec('SELECT id, name, score, seconds, car FROM entries WHERE board = ? ORDER BY score DESC, at LIMIT ?', b.board, n).toArray() }));
  }
  ban(id) {
    const r = this.sql.exec('SELECT pid FROM runs WHERE id = ?', id).toArray()[0];
    if (!r) return false;
    this.sql.exec('INSERT OR IGNORE INTO banned (pid) VALUES (?)', r.pid);
    this.sql.exec('DELETE FROM runs WHERE pid = ?', r.pid); this.sql.exec('DELETE FROM entries WHERE pid = ?', r.pid);
    return true;
  }
}
