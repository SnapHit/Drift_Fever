/* THE LEADERBOARDS' RULES (round 3, 23 December 2026), shared by the game
   and the site's Worker (worker/boards.js), so both read a run the same
   way. Pure: no page, no storage.

   A board is a day's daily track ('d:2026-12-23', the player's own date)
   or a career track ('c:0' to 'c:23'). It keeps each player's best run
   and the path the car took, so anyone can race it.

   WHY A PATH AND NOT THE BUTTONS PRESSED. The game's own ghosts replay a
   tape of inputs through the physics, which is the same to the bit only
   within one browser: a run from an iPhone would leave the road on a
   Pixel. So a posted run is where the car was, which way it pointed and
   what it had scored, ten times a second, and drives the same anywhere.

   WHAT THIS CHECK IS AND IS NOT. The Worker cannot replay a run, so it
   asks whether the path could have earned the score: a real clock, no
   speeds the cars do not have, a total that only climbs, and enough
   sliding along it. That stops made up numbers, not a determined cheat;
   the author can take a run off the board (worker/boards.js). */
import { isLook } from '../garage/ids.js';

export const BOARD = {
  PATH: '/live/board', GHOST: '/live/ghost',
  REV: 1,             // one more starts the career boards again, which takes players' places away: only with the author's word at the time (1 January 2027; tools/keep.js stops the deploy). For a track, its laps, the scoring or the handling changed so much that old runs are unfair
  EVERY: 12,          // physics steps between samples: 120 a second, so ten samples
  HZ: 10,
  BYTES: 10,          // x, z, y, yaw, total, two bytes each
  XZ: 20, Y: 100, PTS: 4,   // units to a metre (5 cm; the start is the origin and no track reaches 1.6 km), to a metre of height, points to a unit
  SAMPLES_MAX: 3000,  // five minutes; a longer run is not posted
  SECONDS_MIN: 8,
  SCORE_MAX: 200000,
  BODY_MAX: 44000,    // characters: SAMPLES_MAX in base64, and the rest
  TOP: 10,            // rows shown
  KEEP: 300,          // players kept on a board, the best ones
  DAYS: 8,            // a day's board is kept this long
  CAREER: 24,
  SPEED_MAX: 110,     // m/s; the quickest car does 78 and a boost adds a little
  JUMPS_MAX: 12,      // samples quicker than that: being put back on the road
};

/* 'd:YYYY-MM-DD' or 'c:N', else null. now (ms), when given, refuses a day that is not today anywhere on earth */
export function parseBoard(s, now) {
  const m = /^(?:d:(\d{4}-\d\d-\d\d)|c:(\d{1,2}))$/.exec(String(s || ''));
  if (!m) return null;
  if (m[2] !== undefined) return +m[2] < BOARD.CAREER && String(+m[2]) === m[2] ? { kind: 'career', index: +m[2], id: 'c:' + m[2] } : null;
  const t = Date.parse(m[1] + 'T00:00:00Z');
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== m[1]) return null;
  if (now !== undefined && (now < t - 14 * 3600000 || now > t + 36 * 3600000)) return null;
  return { kind: 'daily', date: m[1], id: 'd:' + m[1] };
}
export const boardOf = spec => spec && spec.mode === 'daily' ? 'd:' + spec.date : spec && spec.mode === 'career' ? 'c:' + spec.index : null;

const TAU = Math.PI * 2, clamp16 = v => Math.max(-32768, Math.min(32767, Math.round(v)));
export function packSample(view, i, x, y, z, yaw, total) {
  const o = i * BOARD.BYTES;
  view.setInt16(o, clamp16(x * BOARD.XZ), true); view.setInt16(o + 2, clamp16(z * BOARD.XZ), true); view.setInt16(o + 4, clamp16(y * BOARD.Y), true);
  view.setUint16(o + 6, Math.round((((yaw % TAU) + TAU) % TAU) / TAU * 65536) & 65535, true);
  view.setUint16(o + 8, Math.max(0, Math.min(65535, Math.floor(total / BOARD.PTS))), true);
}
export function readSample(view, i, out) {
  const o = i * BOARD.BYTES;
  out.x = view.getInt16(o, true) / BOARD.XZ; out.z = view.getInt16(o + 2, true) / BOARD.XZ; out.y = view.getInt16(o + 4, true) / BOARD.Y;
  out.yaw = view.getUint16(o + 6, true) / 65536 * TAU; out.total = view.getUint16(o + 8, true) * BOARD.PTS;
  return out;
}
export function toBase64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096)); return btoa(s); }
export function fromBase64(s) { try { const b = atob(s), out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; } catch (e) { return null; } }

export const PLAYER = /^[a-z0-9]{24}$/;

/* a posted run, checked: { ok, run } or { error }. body is the parsed message. The scoring's numbers are TUNE.SCORING's (checked against it by test/board/board.js) */
export const SCORE_RULE = { MIN_ANGLE: 12, RATE: 0.011, CHAIN_STEP: 1.2, CHAIN_MAX: 8, BANK_GAP: 1.5, PROX_BONUS: 2 };
/* measured on scripted runs of all 24 career tracks and eight days' (23 December 2026): the sectors and the pace paid 748 at the most, and the sliding never more than half of what this allows */
const BONUS = 1000, NEAR = 1.4;   // a wall ridden close pays PROX_BONUS (2), never all the way round
const SLACK = 1.35;   // ten samples a second read a slide's angle a little under what 120 steps did
export function checkRun(body, now) {
  const bad = error => ({ error });
  if (!body || typeof body !== 'object') return bad('body');
  if (body.r !== BOARD.REV) return bad('rev');
  const b = parseBoard(body.b, now);
  if (!b) return bad('board');
  if (typeof body.player !== 'string' || !PLAYER.test(body.player)) return bad('player');
  const score = body.score, seconds = body.seconds, stars = body.stars;
  if (!Number.isInteger(score) || score < 1 || score > BOARD.SCORE_MAX) return bad('score');
  if (typeof seconds !== 'number' || !(seconds >= BOARD.SECONDS_MIN) || seconds > BOARD.SAMPLES_MAX / BOARD.HZ) return bad('seconds');
  if (!Number.isInteger(stars) || stars < 0 || stars > 3) return bad('stars');
  const L = body.look && typeof body.look === 'object' ? body.look : {};
  if (!isLook(body.car, body.paint, L)) return bad('look');   // a car, a paint and extras the garage has: a run that named another stopped the game of whoever raced it
  const path = typeof body.path === 'string' && body.path.length < BOARD.BODY_MAX ? fromBase64(body.path) : null;
  if (!path || path.length < BOARD.BYTES * 2 || path.length % BOARD.BYTES) return bad('path');
  const n = path.length / BOARD.BYTES;
  if (n > BOARD.SAMPLES_MAX || Math.abs((n - 1) / BOARD.HZ - seconds) > 0.5) return bad('length');
  const view = new DataView(path.buffer, path.byteOffset, path.byteLength), p = {}, q = {};
  let jumps = 0, metres = 0, chain = 0, most = 0, t = 0, gap = 9, dt = 1 / BOARD.HZ;
  readSample(view, 0, p);
  if (p.total > 8) return bad('start');
  for (let i = 1; i < n; i++) {
    readSample(view, i, q);
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), v = d / dt;
    if (q.total < p.total) return bad('total');
    if (v > BOARD.SPEED_MAX) { if (++jumps > BOARD.JUMPS_MAX) return bad('speed'); }
    else {
      metres += d;
      if (v > 4) {
        /* the slide's angle: which way the car points against which way it went */
        const mid = p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) / 2, go = Math.atan2(-dx, -dz);
        const a = Math.abs(Math.atan2(Math.sin(go - mid), Math.cos(go - mid))) * 180 / Math.PI;
        if (a > SCORE_RULE.MIN_ANGLE - 5 && a < 95) { gap = 0; t += dt; chain += a * v * 3.6 * SCORE_RULE.RATE * dt * NEAR; } else gap += dt;
      } else gap += dt;
      if (gap > SCORE_RULE.BANK_GAP + 0.3 && chain) { most += chain * Math.min(SCORE_RULE.CHAIN_MAX, 2 + Math.floor(t / SCORE_RULE.CHAIN_STEP)); chain = 0; t = 0; }
    }
    p.x = q.x; p.z = q.z; p.yaw = q.yaw; p.total = q.total;
  }
  most = (most + chain * Math.min(SCORE_RULE.CHAIN_MAX, 2 + Math.floor(t / SCORE_RULE.CHAIN_STEP))) * SLACK + BONUS;
  if (Math.abs(p.total - score) > BOARD.PTS * 2) return bad('total');   // the run's own total, at its end, is its score
  if (metres < 300) return bad('distance');
  if (score > most) return bad('points');
  return { ok: true, most, metres, run: { board: b, player: body.player, score, seconds: Math.round(seconds * 10) / 10, stars, car: body.car, paint: body.paint, look: { wheels: L.wheels || '', glow: L.glow || '', smoke: L.smoke || '' }, path } };
}
