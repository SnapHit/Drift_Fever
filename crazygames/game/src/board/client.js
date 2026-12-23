/* THE LEADERBOARDS, THE GAME'S SIDE (round 3, 23 December 2026). It posts
   a finished run and asks the site's own Worker for a board or a run to
   race. Only on driftfever.com: never on the preview, a localhost, in the
   package made for CrazyGames, or under automation; the probes set
   window.__boardTest. Everything is wrapped and times out: with no answer
   the game is the game without leaderboards, saying so in one line.

   WHO A PLAYER IS: 24 random letters made on this device the first time a
   run is posted, kept in driftfever.cg.board and tied to nothing else.
   They are the player's to forget: clearing the browser's storage or
   ?fresh=1 makes a new one. The Worker keeps only their hash and makes
   the player's name from it, so no name is ever typed or sent. POST MY
   SCORES off keeps every run on the device. */
import { HOST } from '../sdk/host.js';
import { BOARD, PLAYER, fromBase64, toBase64 } from './rules.js';

const KEY = 'driftfever.cg.board', SITES = ['driftfever.com', 'www.driftfever.com'], WAIT = 7000;
export const BOARD_ON = (() => {
  try {
    if (typeof window === 'undefined') return false;
    if (window.__boardTest) return true;
    return HOST === 'web' && SITES.includes(location.hostname) && !navigator.webdriver;
  } catch (e) { return false; }
})();

const mem = (() => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && PLAYER.test(o.id)) return { id: o.id, name: typeof o.name === 'string' ? o.name : '', post: o.post !== false }; if (o && o.post === false) return { id: '', name: '', post: false }; } catch (e) { /* no storage: a player for this visit */ } return { id: '', name: '', post: true }; })();
function keep() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* for this visit */ } }
function me() {
  if (!mem.id) { const a = new Uint8Array(24); crypto.getRandomValues(a); mem.id = Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v & 31]).join(''); keep(); }
  return mem.id;
}
export const posting = () => mem.post;
export function setPosting(on) { mem.post = !!on; keep(); }
export const myName = () => mem.name;

/* the same player in the races between people (src/versus/), whose name the Worker makes from the same letters */
export const playerKey = () => me();
export async function ask(path, opts) {
  const c = new AbortController(), timer = setTimeout(() => c.abort(), WAIT);
  try {
    const r = await fetch(path, { ...opts, signal: c.signal, cache: 'no-store', credentials: 'omit' });
    const o = await r.json();
    if (o && o.me && o.me.name && o.me.name !== mem.name) { mem.name = o.me.name; keep(); }
    return o || { ok: false };
  } catch (e) { return { ok: false, error: 'net' }; } finally { clearTimeout(timer); }
}
/* a board: { ok, total, top: [{ id, name, score, car, me }], me: { rank, score, name, id }, above: { id, name, score } } */
export function getBoard(b) { return BOARD_ON ? ask(BOARD.PATH + '?b=' + encodeURIComponent(b), mem.id ? { headers: { 'x-player': mem.id } } : {}) : Promise.resolve({ ok: false, error: 'off' }); }
/* a run finished: the board as it now stands, or null when nothing is posted */
export function postRun(run, bytes) {
  if (!BOARD_ON || !mem.post) return Promise.resolve(null);
  if (!bytes) return getBoard(run.b);
  return ask(BOARD.PATH, { method: 'POST', body: JSON.stringify({ r: BOARD.REV, player: me(), ...run, path: toBase64(bytes) }) });
}
/* a run to race: { id, board, name, score, seconds, car, paint, look, path (bytes) } or null */
export async function getRun(id) {
  if (!BOARD_ON || !/^[a-f0-9]{14}$/.test(String(id || ''))) return null;
  const o = await ask(BOARD.GHOST + '?id=' + id, {});
  const path = o && o.ok ? fromBase64(o.run.path) : null;
  return path && path.length >= BOARD.BYTES * 2 && path.length % BOARD.BYTES === 0 ? { ...o.run, path } : null;
}
export const raceLink = id => { try { return location.origin + '/?race=' + id; } catch (e) { return '/?race=' + id; } };
