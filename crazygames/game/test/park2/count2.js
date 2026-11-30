/* THE NEW PLACES' COUNTS MADE AGAIN (briefs/PARK-2.md measure 1), from
   the recorded positions of a drive, by means that are not the judge's,
   in the form of game/test/park/count.js. Geometry from the ground the
   page sent. ids: the judge's challenge ids in the recording's order. */
import { X, Z, V, CONES, chains, wallOutline, bodyGap } from '../park/count.js';
export { chains };
const STEP = 1 / 120;

/* the big loop: the angle round its pillar unwrapped over each stretch in the lane and in one chain (gaps out of the lane up to grace), and the cones' angles counted between where the stretch's run one way began and where it got to. A knock of any cone ends the stretch */
export function ring(rec, g, C, K) {
  const R = g.park.ring, seg = 2 * Math.PI / R.n, inner = R.r + K.RING_IN;
  const lane = i => { const d = Math.hypot(rec[i][X] - R.x, rec[i][Z] - R.z); return d >= inner && d <= R.out; };
  let best = 0, on = false, out = 0, prev = null, total = 0, from = 0, dir = 0, start = 0;
  const crossed = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); return Math.floor(hi / seg) - Math.floor(lo / seg); };
  for (let i = 0; i < rec.length; i++) {
    const a = Math.atan2(rec[i][Z] - R.z, rec[i][X] - R.x), knock = i > 0 && rec[i][CONES] > rec[i - 1][CONES];
    if (!C.chain[i] || knock) { on = false; prev = null; continue; }
    if (lane(i)) {
      out = 0;
      if (!on) { on = true; total = 0; start = 0; dir = 0; prev = a; from = a < 0 ? a + 2 * Math.PI : a; continue; }
      let d = a - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const was = total; total += d; prev = a;
      if (d !== 0 && dir !== 0 && Math.sign(d) !== dir && crossed(from + was, from + total) > 0) { start = was; dir = Math.sign(d); }   // turned back round past a cone: the run starts again where it turned
      if (dir === 0 && d !== 0) dir = Math.sign(d);
      best = Math.max(best, crossed(from + start, from + total));
    } else if (on) { out += STEP; prev = a; if (out > K.RING_GRACE) on = false; }
  }
  return best;
}
/* the speed trap: each crossing of its line between the piers, the speed from the distance between the positions either side */
export function trapPasses(rec, g) {
  const T = g.park.trap, out = [];
  for (let i = 1; i < rec.length; i++) {
    const u0 = rec[i - 1][Z] - T.z, u1 = rec[i][Z] - T.z;   // the runway runs north and south, the trap's line across it
    if ((u0 > 0) === (u1 > 0)) continue;
    const t = u0 / (u0 - u1), x = rec[i - 1][X] + (rec[i][X] - rec[i - 1][X]) * t;
    if (Math.abs(x - T.x) > T.gap / 2) continue;
    out.push({ i, kmh: Math.hypot(rec[i][X] - rec[i - 1][X], rec[i][Z] - rec[i - 1][Z]) / STEP * 3.6 });
  }
  return out;
}

/* the grand tour in the park twice the size: the playground's count of the six old places (park/count.js tour) with the big loop (sliding in its lane) and the speed trap (its line crossed between the piers) as two more, per chain */
export function tour2(rec, g, C, K, box) {
  const P = wallOutline(g), G = g.park; let best = 0, id = 0, seen = new Set();
  for (let i = 1; i < rec.length; i++) {
    if (C.chain[i] !== id) { id = C.chain[i]; seen = new Set(); }
    if (!id) continue;
    const r = rec[i];
    if (C.sliding[i]) {
      if (Math.hypot(r[X] - G.donut.x, r[Z] - G.donut.z) <= G.donut.tour) seen.add('donut');
      if (Math.hypot(r[X] - G.eight.a.x, r[Z] - G.eight.a.z) <= G.eight.tour || Math.hypot(r[X] - G.eight.b.x, r[Z] - G.eight.b.z) <= G.eight.tour) seen.add('eight');
      if (Math.abs(r[Z] - G.slalom.z) <= K.TOUR_SLALOM && r[X] >= G.slalom.x[0] - 5 && r[X] <= G.slalom.x[G.slalom.n - 1] + 5) seen.add('slalom');
      if (Math.hypot(r[X] - G.wall.x, r[Z] - G.wall.z) < G.wall.r + 14 && bodyGap(P, r, box.hl, box.hw) <= K.TOUR_WALL) seen.add('wall');
      if (G.ring) { const d = Math.hypot(r[X] - G.ring.x, r[Z] - G.ring.z); if (d >= G.ring.r + K.RING_IN && d <= G.ring.out) seen.add('ring'); }
    }
    if (C.chain[i - 1] === id) {
      for (const gt of G.gates) { const u0 = gt.along === 'z' ? rec[i - 1][Z] - gt.z : rec[i - 1][X] - gt.x, u1 = gt.along === 'z' ? r[Z] - gt.z : r[X] - gt.x, v = gt.along === 'z' ? r[X] - gt.x : r[Z] - gt.z; if ((u0 > 0) !== (u1 > 0) && Math.abs(v) <= gt.gap / 2) seen.add('gate-' + gt.id); }
      if (G.trap) { const u0 = rec[i - 1][Z] - G.trap.z, u1 = r[Z] - G.trap.z; if ((u0 > 0) !== (u1 > 0) && Math.abs(r[X] - G.trap.x) <= G.trap.gap / 2) seen.add('trap'); }
    }
    best = Math.max(best, seen.size);
  }
  return best;
}
