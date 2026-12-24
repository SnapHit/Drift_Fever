/* THE SCRIPTED PLAYERS' NUMBERS IN THE MODE'S CAR (players.json), searched:
   what test/versus/boost.js measures the bar with, and the rivals of a
   quick race drive by (rivals.js). Run it after any change to the car, the
   boost or a track of the set, then boost.js, then rivals.js --write and
   --join.

   From the numbers there are, one after another changed a little at
   random and kept when better, over four disturbed starts. grip: on time,
   walls and all, never sliding, and with two and a half times the others'
   tries, so the bar is not made easy by a poor one. slide and
   mixed: time, and a third of a second for every wall.

   node game/test/versus/search.js --track 0 --kind slide [--tries 120]   writes /tmp/vs-search/<track>-<kind>.json
   node game/test/versus/search.js --join                                  puts every one of those into players.json  (from crazygames/) */
import fs from 'node:fs';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createProgress } from '../../src/loop/progress.js';
import { createPlayer } from '../../src/rivals/players.js';
import { gridStart } from '../../src/rivals/rival.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec } from '../../src/loop/modes.js';
import { createBoost } from '../../src/versus/boost.js';
import { versusTune } from '../../src/versus/car.js';
import { SET } from '../../src/versus/set.js';

const args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), FILE = new URL('players.json', import.meta.url), DIR = '/tmp/vs-search', P = JSON.parse(fs.readFileSync(FILE));
if (args.includes('--join')) {
  for (const f of fs.readdirSync(DIR)) { const m = /^(\d+)-(grip|slide|mixed)\.json$/.exec(f); if (!m) continue; const r = JSON.parse(fs.readFileSync(DIR + '/' + f)); (P[m[1]] || (P[m[1]] = { laps: SET.find(T => T.index === +m[1]).laps }))[m[2]] = r.numbers; }
  for (const k of Object.keys(P)) if (!SET.some(T => T.index === +k)) delete P[k];
  fs.writeFileSync(FILE, JSON.stringify(P, null, 1) + '\n'); console.log('players.json: tracks ' + Object.keys(P).map(k => +k + 1).join(', ')); process.exit(0);
}
fs.mkdirSync(DIR, { recursive: true });
const rng = s => { s = (s >>> 0) || 1; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: Math.round(r.brake * 100) / 100, handbrake: r.handbrake ? 1 : 0 });
const index = +arg('--track', 0), kind = arg('--kind', 'slide'), tries = +arg('--tries', 120) * (kind === 'grip' ? 2.5 : 1), T = SET.find(x => x.index === index), t = trackFor(careerSpec(index)), tune = versusTune(), seeds = [1, 2, 3, 4];
const startOf = seed => { const s = gridStart(t, 1), r = rng(seed * 7919), h = s.heading, across = (r() - 0.5) * 1.2, back = -r() * 1.5; s.x += -Math.cos(h) * across - Math.sin(h) * back; s.z += Math.sin(h) * across - Math.cos(h) * back; s.yaw += (r() - 0.5) * 0.06; return s; };
function one(numbers, seed, most) {
  const w = createWorld(Object.assign({}, t, { start: startOf(seed) }), { tune }), p = createProgress(t, T.laps), b = createBoost(t), drv = createPlayer(t, kind, numbers, null);
  let k = 0, sl = 0; while (k * STEP < most && !p.state.finished) { w.stepWorld(q(drv.input(w))); b.step(w); p.step(w); if (w.car.drifting) sl++; k++; }
  return { s: p.state.finished ? k * STEP : most + 40, walls: w.hits, slides: sl / k };
}
const cost = r => r.s + (kind === 'grip' ? Math.max(0, r.slides - 0.02) * 200 : r.walls / 3);   // the one who never slides must not: left to time alone he learns to (BRAKE with a little wheel), as it is the quickest way round
/* the mean of the four; given up on as soon as it cannot be better than best */
function mark(numbers, best) { let sum = 0; const all = []; for (const s of seeds) { const r = one(numbers, s, 110); all.push(r); sum += cost(r); if (sum / seeds.length > best) return null; } return { c: sum / seeds.length, s: all.reduce((a, r) => a + r.s, 0) / 4, walls: all.reduce((a, r) => a + r.walls, 0) / 4, slides: all.reduce((a, r) => a + r.slides, 0) / 4 }; }
const r = rng(index * 97 + kind.length * 13 + 5), t0 = Date.now(), near = Object.keys(P).sort((a, b) => Math.abs(a - index) - Math.abs(b - index)), from = [String(index), ...near].filter((k, i, l) => P[k] && P[k][kind] && l.indexOf(k) === i).slice(0, 4).map(k => P[k][kind]);
if (kind === 'grip') for (const n of from.slice()) from.unshift({ ...n, HB_STEER: 0 }, { ...n, HB_STEER: 0, HB_OVER: 500 });   // BRAKE with the wheel straight, or never: with any wheel at all it starts a slide, which then holds itself
let best = null, m = { c: Infinity }; for (const n of from) { const x = mark(n, m.c); if (x) { m = x; best = n; } }   // its own numbers, or a neighbour's where those do better
const was = m; for (let i = 0; i < tries; i++) { const n = { ...best }, far = i % 5 === 4 ? 0.6 : 0.25; for (const k of Object.keys(n)) if (r() < 0.3) n[k] = +(n[k] * (1 + (r() + r() - 1) * far) + (Math.abs(n[k]) < 1e-6 ? r() * 0.2 : 0)).toFixed(3); const x = mark(n, m.c); if (x) { m = x; best = n; } }
fs.writeFileSync(DIR + '/' + index + '-' + kind + '.json', JSON.stringify({ numbers: best, ...m }));
console.log('track ' + (index + 1) + ' ' + kind + ': ' + was.s.toFixed(1) + ' s, ' + was.walls.toFixed(1) + ' walls -> ' + m.s.toFixed(1) + ' s, ' + m.walls.toFixed(1) + ' walls, sliding ' + (100 * m.slides).toFixed(0) + '% of it; ' + tries + ' tries in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
