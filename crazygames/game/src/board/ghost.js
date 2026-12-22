/* ANOTHER PLAYER'S RUN, RACED (round 3, 23 December 2026): the recorder
   that keeps where the player's car went, and a ghost that drives such a
   path (rules.js says why a path and not a tape). The ghost has the shape
   loop/ghost.js's has, so main.js steps, poses and resets either; it has
   no physics world, and total() is what that run had banked by now. */
import { BOARD, packSample, readSample } from './rules.js';

export function createPathRecorder() {
  let buf = new Uint8Array(1024 * BOARD.BYTES), view = new DataView(buf.buffer), n = 0, k = 0, full = false;
  function put(car, total) {
    if (n >= BOARD.SAMPLES_MAX) { full = true; return; }
    if ((n + 1) * BOARD.BYTES > buf.length) { const b = new Uint8Array(buf.length * 2); b.set(buf); buf = b; view = new DataView(buf.buffer); }
    packSample(view, n++, car.x, car.y || 0, car.z, car.yaw, total);
  }
  return {
    reset(car) { n = 0; k = 0; full = false; put(car, 0); },
    step(car, total) { if (++k % BOARD.EVERY === 0) put(car, total); },
    /* the run so far, or null when it was too long to keep */
    bytes: () => full || n < 2 ? null : buf.slice(0, n * BOARD.BYTES),
    seconds: () => (n - 1) / BOARD.HZ,
  };
}

const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));   // b's angle, the short way round from a
const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/* record: { name, score, car, paint, look, path (bytes) } */
export function createPathGhost(record) {
  const path = record.path, view = new DataView(path.buffer, path.byteOffset, path.byteLength), n = path.length / BOARD.BYTES;
  const S = i => readSample(view, Math.max(0, Math.min(n - 1, i)), {});
  const g = { record, steps: 0, done: n < 2 };
  let at = -1, a, b, c, d;
  function load(i) { if (i === at) return; at = i; a = S(i - 1); b = S(i); c = S(i + 1); d = S(i + 2); if (i === 0) { a.x = 2 * b.x - c.x; a.z = 2 * b.z - c.z; a.yaw = b.yaw - Math.atan2(Math.sin(c.yaw - b.yaw), Math.cos(c.yaw - b.yaw)); }   /* before the first sample and after the last it carries on as it was going */ b.yaw = near(a.yaw, b.yaw); c.yaw = near(b.yaw, c.yaw); d.yaw = near(c.yaw, d.yaw); if (i + 2 > n - 1) { d.x = 2 * c.x - b.x; d.z = 2 * c.z - b.z; d.yaw = 2 * c.yaw - b.yaw; } }
  return {
    state: g, world: null,
    reset() { g.steps = 0; g.done = n < 2; },
    step() { if (g.done) return; if (++g.steps >= (n - 1) * BOARD.EVERY) g.done = true; },
    pose(alpha, out) {
      const s = Math.max(0, Math.min((n - 1) * BOARD.EVERY, g.done ? g.steps : g.steps - 1 + alpha)) / BOARD.EVERY, i = Math.min(n - 1, Math.floor(s)), t = s - i;
      load(i);
      const jump = Math.hypot(c.x - b.x, c.z - b.z) > BOARD.SPEED_MAX / BOARD.HZ;   // put back on the road: there, not a slide across the grass
      if (jump) { const q = t < 0.5 ? b : c; out.x = q.x; out.y = q.y; out.z = q.z; out.yaw = q.yaw; }
      else { out.x = curve(a.x, b.x, c.x, d.x, t); out.y = b.y + (c.y - b.y) * t; out.z = curve(a.z, b.z, c.z, d.z, t); out.yaw = curve(a.yaw, b.yaw, c.yaw, d.yaw, t); }
      out.car = null;
      return out;
    },
    total: () => g.done ? record.score : readSample(view, Math.min(n - 1, Math.floor(g.steps / BOARD.EVERY)), {}).total,
    hash: () => null,
  };
}
