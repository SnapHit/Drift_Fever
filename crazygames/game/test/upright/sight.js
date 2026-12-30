/* HOW FAR ROUND THE CORNER A PLAYER SEES, UPRIGHT AND ON ITS SIDE (23
   December 2026; the author plays upright and does not turn his phone).
   In Node: scripted strangers on the slider drive a lap of every career
   track, the game's own chase camera follows, and for every frame in or
   up to 3 s before a corner the road's centre line is followed ahead of
   the car at the car's own speed until it leaves the screen's sides (or
   its top or bottom): the SIGHT, in seconds, 3 at the most.
   Also: the car's share of the width, where the car's box is on the
   screen (it must stay on it, and its lowest point above the pedals),
   and how fast the camera turns.
   Until 31 December 2026 upright had to be within 4% of the screen on its
   side, and the lean that managed it was one the author could not play
   (test/upright/lean.js, which holds how gentle it is). Now it is asked to
   do better than no lean, and the distance to the side screen is reported.
   node game/test/upright/sight.js [--json '{"FOV_PORTRAIT":80}']
     --json lays numbers over TUNE.CAMERA for a trial */
import fs from 'node:fs';
import { createWorld, STEP } from '../../src/physics/world.js';
import { TUNE, TURN } from '../../src/tune.js';
import { createChaseCamera } from '../../src/camera/chase.js';
import { touchCar, track, sliderSteer, cruiseThrottle } from '../turn2/sim.js';
import { makeSliderThumbs } from '../newplay/slider.js';
const DEG = Math.PI / 180, CACHE = process.env.SIGHT_CACHE || '/tmp/upright-sight.json';
export const SCREENS = [['upright 390x844', 390, 844], ['upright Pixel 412x785', 412, 785], ['upright Safari 393x659', 393, 659], ['upright small 320x568', 320, 568], ['side 844x390', 844, 390]];

export function traces(seeds) {
  try { const c = JSON.parse(fs.readFileSync(CACHE, 'utf8')); if (c.seeds === seeds.join()) return c.runs; } catch (e) {}
  const runs = [], q = v => Math.round(v * 100) / 100;
  for (let i = 0; i < 24; i++) for (const seed of seeds) {
    const ground = track(i), world = createWorld(ground, { tune: touchCar('starter', null, true) }); world.reset();
    const th = makeSliderThumbs(ground, seed, {}), car = world.car, f = []; let t = 0, far = 0, was = world.along;
    while (t < 60 && far < ground.length * 0.97) {
      const b = th.frame(world, { state: 'drive', prompt: null }), steer = b.touch ? sliderSteer(b.steer) : 0;
      const thr = b.touch ? cruiseThrottle(car, TURN.CRUISE) : 0;
      for (let k = 0; k < 2; k++) { world.stepWorld({ steer: q(steer), throttle: q(thr), brake: 0, handbrake: b.hb ? 1 : 0 }); t += STEP; }
      let d = world.along - was; if (d < -ground.length / 2) d += ground.length; if (d > ground.length / 2) d -= ground.length; far += d; was = world.along;
      f.push([car.x, car.y || 0, car.z, car.yaw, car.slip, car.speed, world.along].map(v => +v.toFixed(3)));
    }
    runs.push({ i, seed, f });
  }
  try { fs.writeFileSync(CACHE, JSON.stringify({ seeds: seeds.join(), runs })); } catch (e) {}
  return runs;
}
/* a stand-in for three.js's camera: position, lookAt, fov, and a projection to the screen in px */
export function lens(W, H) {
  const m = { p: [0, 0, 0], r: null, u: null, f: null, fov: 60, W, H };
  m.cam = { get fov() { return m.fov; }, set fov(v) { m.fov = v; }, updateProjectionMatrix() {}, position: { set(x, y, z) { m.p = [x, y, z]; } }, lookAt(x, y, z) { const f = [x - m.p[0], y - m.p[1], z - m.p[2]], n = Math.hypot(...f); m.f = f.map(v => v / n); const h = Math.hypot(m.f[0], m.f[2]); m.r = [-m.f[2] / h, 0, m.f[0] / h]; m.u = [m.r[1] * m.f[2] - m.r[2] * m.f[1], m.r[2] * m.f[0] - m.r[0] * m.f[2], m.r[0] * m.f[1] - m.r[1] * m.f[0]]; } };
  m.at = (x, y, z) => { const d = [x - m.p[0], y - m.p[1], z - m.p[2]], dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], w = dot(m.f); if (w < 0.1) return null; const k = 1 / Math.tan(m.fov * DEG / 2) / w; return [(dot(m.r) * k * m.H / m.W * 0.5 + 0.5) * m.W, (-dot(m.u) * k * 0.5 + 0.5) * m.H]; };
  return m;
}
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
export function measure(runs, W, H, over) {
  const keep = {}; for (const k in over || {}) { keep[k] = TUNE.CAMERA[k]; TUNE.CAMERA[k] = over[k]; }
  const sight = [], share = [], low = [], side = [], turn = [], perTrack = {};
  for (const { i, f } of runs) {
    const g = track(i), n = g.centre.length, L = g.length, chase = createChaseCamera(), m = lens(W, H), pose = {}; let yaw = null; const mine = [];
    const at = s => g.centre[Math.floor(((s % L) + L) % L / L * n) % n];
    if (chase.setRoad) chase.setRoad((p, d) => at(p.along + d));
    for (const [x, y, z, ya, slip, speed, along] of f) {
      Object.assign(pose, { x, y, z, yaw: ya, slip, speed, boost: 0, along, ground: g });
      chase.update(pose, 1 / 60, m.cam, W / H);
      const view = Math.atan2(-m.f[0], -m.f[2]); if (yaw !== null) { let d = view - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn.push(Math.abs(d) * 60 / DEG); } yaw = view;
      const box = []; const fx = -Math.sin(ya), fz = -Math.cos(ya), lx = -Math.cos(ya), lz = Math.sin(ya);
      for (const a of [-2.3, 2.3]) for (const l of [-0.95, 0.95]) for (const h of [0, 1.35]) { const p = m.at(x + fx * a + lx * l, y + h, z + fz * a + lz * l); if (p) box.push(p); }
      const xs = box.map(p => p[0]), ys = box.map(p => p[1]); share.push((Math.max(...xs) - Math.min(...xs)) / W); low.push(Math.max(...ys) / H); side.push(Math.max(-Math.min(...xs), Math.max(...xs) - W) / W);
      if (speed < 8 || !g.corners.some(c => { let d = c.from - along; if (d < 0) d += L; return d < speed * 3 || (along >= c.from && along <= c.to); })) continue;
      let t = 0.3; for (; t < 3; t += 0.1) { const c = at(along + speed * t), p = m.at(c.x, c.y || 0, c.z); if (!p || p[0] < 0.02 * W || p[0] > 0.98 * W || p[1] < 0 || p[1] > H) break; }
      sight.push(t); mine.push(t);
    }
    (perTrack[i] = perTrack[i] || []).push(...mine);
  }
  for (const k in keep) TUNE.CAMERA[k] = keep[k];
  const worst = Object.entries(perTrack).map(([k, a]) => [+k + 1, a.filter(t => t < 1).length / a.length]).sort((a, b) => b[1] - a[1])[0];
  return { mean: sight.reduce((a, b) => a + b, 0) / sight.length, p10: pct(sight, 0.1), under1: sight.filter(t => t < 1).length / sight.length, under15: sight.filter(t => t < 1.5).length / sight.length, worst, share: pct(share, 0.1), shareMin: Math.min(...share), low: pct(low, 0.999), side: Math.max(...side), turn: pct(turn, 0.99) };
}
export const line = r => 'sight ' + r.mean.toFixed(2) + ' s (worst tenth ' + r.p10.toFixed(1) + '), under 1 s ' + (r.under1 * 100).toFixed(0) + '%, under 1.5 s ' + (r.under15 * 100).toFixed(0) + '%, worst track ' + r.worst[0] + ' ' + (r.worst[1] * 100).toFixed(0) + '%; car ' + (r.share * 100).toFixed(0) + '% of the width, lowest ' + r.low.toFixed(2) + ', off the side ' + (r.side * 100).toFixed(0) + '%, turns ' + r.turn.toFixed(0) + ' deg/s';
if (process.argv[1] && process.argv[1].endsWith('sight.js')) {
  const a = process.argv, over = a.includes('--json') ? JSON.parse(a[a.indexOf('--json') + 1]) : null, runs = traces([3, 11]); let fails = 0;
  const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
  const side = measure(runs, 844, 390, over); console.log('on its side 844x390:', line(side));
  for (const [name, W, H] of SCREENS) if (W < H) {
    const r = measure(runs, W, H, over), n = measure(runs, W, H, { LEAD_T: 0 }); console.log(name + ':', line(r));
    say(r.under1 <= n.under1 - 0.02, name + ': under a second of road in ' + (r.under1 * 100).toFixed(0) + '% of frames by a corner, ' + (n.under1 * 100).toFixed(0) + '% without the lean (on its side ' + (side.under1 * 100).toFixed(0) + '%)');
    say(r.side < 0, name + ': the whole car always on the screen (nearest an edge ' + (-r.side * 100).toFixed(0) + '% of the width)');
    say(r.turn <= n.turn * 1.05, name + ': the view turns no faster (' + r.turn.toFixed(0) + ' deg/s at the 99th, ' + n.turn.toFixed(0) + ' without)');
    const w = measure(runs, W, H, { LEAD_TURN: -0.12 }); say(w.under1 > n.under1, 'known answer: leaning the wrong way is worse than none (' + (w.under1 * 100).toFixed(0) + '%): ' + (w.under1 > n.under1 ? 'CAUGHT' : 'MISSED'));
  }
  const s0 = measure(runs, 844, 390, { LEAD_T: 0 }); say(JSON.stringify(s0) === JSON.stringify(side), 'on its side nothing leans, to the number');
  process.exit(fails ? 1 : 0);
}
