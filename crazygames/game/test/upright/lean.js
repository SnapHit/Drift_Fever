/* THE UPRIGHT LEAN IS GENTLE (31 December 2026, the author after playing
   it: "I find the corner camera movement really off-putting - it makes the
   gameplay very jerky and unnatural. I think we can keep the corner camera
   movement but need to greatly lessen it"). In Node, over the same laps of
   all 24 career tracks as sight.js, the game's own chase camera with its
   lean and without it, frame by frame at 412x785:
     1. the lean turns the view 6 degrees at most, 3.5 or less in half of
        all frames;
     2. it moves at 10 degrees a second at most (99 frames in 100);
     3. the whole view turns no more SUDDENLY than with no lean at all: the
        change in its speed from one frame to the next, the 99th again.
        sight.js asked only how fast it turned, and passed the camera he
        could not play;
     4. the car is not pushed sideways across the screen;
     5. it still does some good: less often under a second of road in sight
        by a corner than with none, at every upright size;
     6. on its side nothing leans, to the number.
   Known answer: the camera he played (fb5b270, from the history) fails 1,
   2, 3 and 4.
   node game/test/upright/lean.js */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { TUNE } from '../../src/tune.js';
import { createChaseCamera } from '../../src/camera/chase.js';
import { track } from '../turn2/sim.js';
import { SCREENS, lens, measure, traces } from './sight.js';
const DEG = Math.PI / 180, here = path.dirname(fileURLToPath(import.meta.url)), wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const pct = (a, p) => { const s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
let fails = 0; const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
const runs = traces([3, 11]);

/* every frame's view (its heading, and where the car stands across the screen) */
function views(make, over, W, H) {
  const keep = {}; for (const k in over) { keep[k] = TUNE.CAMERA[k]; TUNE.CAMERA[k] = over[k]; }
  const all = runs.map(({ i, f }) => { const g = track(i), n = g.centre.length, L = g.length, chase = make(), m = lens(W, H), pose = {};
    chase.setRoad((p, d) => { const q = (((p.along + d) % L) + L) % L / L * n, k = Math.floor(q), a = g.centre[k % n], b = g.centre[(k + 1) % n]; return { x: a.x + (b.x - a.x) * (q - k), z: a.z + (b.z - a.z) * (q - k) }; });   // as main.js roadAhead
    return f.map(([x, y, z, yaw, slip, speed, along]) => { Object.assign(pose, { x, y, z, yaw, slip, speed, boost: 0, along }); chase.update(pose, 1 / 60, m.cam, W / H); const c = m.at(x, y + 0.6, z); return [Math.atan2(-m.f[0], -m.f[2]), c ? c[0] / W : 0.5]; }); });
  for (const k in keep) if (keep[k] === undefined) delete TUNE.CAMERA[k]; else TUNE.CAMERA[k] = keep[k];
  return all;
}
function motion(withLean, without) {
  const lean = [], rate = [], push = [], sudden = [], plain = [];
  withLean.forEach((A, r) => { const B = without[r]; let d1 = null, va = null, vb = null;
    for (let i = 0; i < A.length; i++) {
      const d = wrap(A[i][0] - B[i][0]) / DEG; lean.push(Math.abs(d)); push.push(Math.abs(A[i][1] - B[i][1])); if (d1 !== null) rate.push(Math.abs(d - d1) * 60); d1 = d;
      if (i) { const a = wrap(A[i][0] - A[i - 1][0]) * 60 / DEG, b = wrap(B[i][0] - B[i - 1][0]) * 60 / DEG; if (va !== null) { sudden.push(Math.abs(a - va) * 60); plain.push(Math.abs(b - vb) * 60); } va = a; vb = b; }
    } });
  return { half: pct(lean, 0.5), most: Math.max(...[...Array(Math.ceil(lean.length / 5e4)).keys()].map(k => Math.max(...lean.slice(k * 5e4, (k + 1) * 5e4)))), rate: pct(rate, 0.99), sudden: pct(sudden, 0.99), plain: pct(plain, 0.99), push: pct(push, 0.999), atEnd: push.filter(p => p > 0.13).length / push.length };
}
const bars = m => [m.most <= 6 && m.half <= 3.5, m.rate <= 10, m.sudden <= m.plain * 1.05, m.push <= 0.005];
const words = m => 'the view turned ' + m.half.toFixed(1) + ' degrees in half of all frames, ' + m.most.toFixed(1) + ' at most; ' + m.rate.toFixed(1) + ' deg/s; as sudden as ' + m.sudden.toFixed(0) + ' deg/s2 (' + m.plain.toFixed(0) + ' with no lean); the car pushed ' + (m.push * 100).toFixed(1) + '% of the width';

const none = views(createChaseCamera, { LEAD_T: 0 }, 412, 785), now = motion(views(createChaseCamera, {}, 412, 785), none), b = bars(now);
console.log('now: ' + words(now));
say(b[0], '1. never more than 6 degrees, 3.5 in half of all frames'); say(b[1], '2. never faster than 10 degrees a second'); say(b[2], '3. no more sudden than with no lean'); say(b[3], '4. the car keeps its place on the screen');
for (const [name, W, H] of SCREENS) if (W < H) { const w = measure(runs, W, H, null), o = measure(runs, W, H, { LEAD_T: 0 }); say(w.under1 <= o.under1 - 0.02, '5. ' + name + ': under a second of road in sight in ' + (w.under1 * 100).toFixed(0) + '% of frames by a corner, ' + (o.under1 * 100).toFixed(0) + '% with no lean'); }
say(JSON.stringify(views(createChaseCamera, {}, 844, 390)) === JSON.stringify(views(createChaseCamera, { LEAD_T: 0 }, 844, 390)), '6. on its side nothing leans, to the number');
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lean-')), file = path.join(dir, 'chase.mjs'), old = execFileSync('git', ['show', 'fb5b270:crazygames/game/src/camera/chase.js'], { cwd: here, encoding: 'utf8' });
  fs.writeFileSync(file, old.replace("'../tune.js'", "'" + pathToFileURL(path.join(here, '../../src/tune.js')).href + "'"));
  const then = (await import(pathToFileURL(file).href)).createChaseCamera, m = motion(views(then, { LEAD_TURN: 0.35, LEAD_PAN: 0.35, LEAD_MAX: 14, LEAD_EDGE: 0.3, LEAD_LAG: 0.35 }, 412, 785), none);
  say(bars(m).every(x => !x), 'known answer: the camera he played: ' + words(m) + ' (and stood there, at one side or the other, in ' + (m.atEnd * 100).toFixed(0) + '% of all frames): ' + (bars(m).every(x => !x) ? 'CAUGHT, all four' : 'MISSED ' + bars(m).map((x, i) => x ? i + 1 : '').filter(Boolean)));
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
