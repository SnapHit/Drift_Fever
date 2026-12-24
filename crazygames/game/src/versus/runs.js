/* RECORDED RUNS OF THIS KIND OF RACE (briefs/VERSUS.md, quick race): what
   a finished one is, and whether it could have been driven. Shared by the
   game and the Worker (worker/boards.js, which keeps them). A run is a
   PATH, as the leaderboards' are and for their reason (board/rules.js):
   ten times a second where the car was, and, where a leaderboard's path
   carries the points, how far into the run it was.

   It is a TIME that has to be possible here, not a score: the car passes
   the track's own points in order on every lap, on the road and at about
   its height, no faster than a car of this mode goes, and gets to the
   line when it says; and it is a car the garage has. As there, that stops
   made up numbers and not a determined cheat. */
import { BOARD, PLAYER, fromBase64, readSample, packSample } from '../board/rules.js';
import { VS } from './rules.js';
import { SET, LOOKS } from './set.js';

export const RUNS = { KEEP: 60, EACH: 3, BODY_MAX: 44000, JUMPS_MAX: 12, OFF_ROAD: 7, HIGH: 6, FILL: 12, GAP_MS: 60000 };   // kept a track; one player's of them; characters; samples too far apart (put back on the road); m past the road's edge a point may be passed at; m over or under it (5.5 is the most the road itself is within that reach). A track with FILL of them takes one new one every GAP_MS, so no script can put its own in the place of everybody's in a second
/* metres into the run, in the slot a leaderboard's path keeps its points in: to 4 cm, up to 2,600 m */
export const packAt = (view, i, c, dist) => packSample(view, i, c.x, c.y || 0, c.z, c.yaw, Math.max(0, dist) * 100);
export const distAt = s => s.total / 100;

export function checkRaced(body) {
  const bad = error => ({ error });
  if (!body || typeof body !== 'object') return bad('body');
  if (body.r !== VS.REV) return bad('rev');
  const T = Number.isInteger(body.track) ? SET[body.track] : null;
  if (!T) return bad('track');
  if (typeof body.player !== 'string' || !PLAYER.test(body.player)) return bad('player');
  const ms = body.ms;
  if (!Number.isInteger(ms) || ms < T.floor || ms > VS.RACE_MS) return bad('time');
  const L = body.look && typeof body.look === 'object' ? body.look : {}, worn = k => L[k] === undefined || L[k] === '' || LOOKS[k].includes(L[k]);
  if (!LOOKS.car.includes(body.car) || !LOOKS.paint.includes(body.paint) || !['wheels', 'glow', 'smoke'].every(worn)) return bad('look');
  const path = typeof body.path === 'string' && body.path.length < RUNS.BODY_MAX ? fromBase64(body.path) : null;
  if (!path || path.length < BOARD.BYTES * 2 || path.length % BOARD.BYTES) return bad('path');
  const n = path.length / BOARD.BYTES;
  if (n > BOARD.SAMPLES_MAX || Math.abs((n - 1) * 1000 / BOARD.HZ - ms) > 400) return bad('length');
  const view = new DataView(path.buffer, path.byteOffset, path.byteLength), p = {}, q = {}, G = T.gates, need = G.length * T.laps, lap = (T.metres - 6) / T.laps, near = T.wide + RUNS.OFF_ROAD;
  let jumps = 0, g = 0;
  readSample(view, 0, p);
  if (distAt(p) > 6) return bad('start');
  for (let i = 0; i < n; i++) {
    readSample(view, i, q);
    if (i) {
      const v = Math.hypot(q.x - p.x, q.z - p.z) * BOARD.HZ, d = (distAt(q) - distAt(p)) * BOARD.HZ;
      if ((v > VS.SPEED_MAX || d > VS.SPEED_MAX * 1.35) && ++jumps > RUNS.JUMPS_MAX) return bad('speed');   // the inside of a bend covers the centre line faster than the car goes
    }
    if (g < need) { const w = G[g % G.length]; if (Math.hypot(q.x - w[0], q.z - w[1]) < near) { if (Math.abs(distAt(q) - g * lap / G.length) > 45) return bad('place'); if (Math.abs(q.y - w[2]) > RUNS.HIGH) return bad('height'); g++; } }
    p.x = q.x; p.z = q.z; p.total = q.total;
  }
  if (g < need) return bad('road');
  if (Math.abs(distAt(p) - T.metres) > 14) return bad('line');
  return { ok: true, run: { track: body.track, player: body.player, ms, car: body.car, paint: body.paint, look: { wheels: L.wheels || '', glow: L.glow || '', smoke: L.smoke || '' }, path } };
}
/* which run goes when a track has its KEEP: runs is [{ id, ms, at }] with the new one in it. The two nearest in time are the ones that say the least between them, and the older of the two goes, so what is left keeps its spread; the quickest and the slowest stay */
export function surplus(runs) {
  const s = runs.slice().sort((a, b) => a.ms - b.ms);
  let best = null, gap = Infinity;
  for (let i = 1; i < s.length; i++) {
    const d = s[i].ms - s[i - 1].ms;
    if (d >= gap) continue;
    const a = s[i - 1], b = s[i], inner = [i - 1 > 0 ? a : null, i < s.length - 1 ? b : null].filter(Boolean);
    if (!inner.length) continue;
    gap = d; best = inner.sort((x, y) => x.at - y.at)[0];
  }
  return best ? best.id : s[0].id;
}
