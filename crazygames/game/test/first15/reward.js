/* THE PARK'S FIRST REWARD (the first fifteen minutes, 5 December 2026).
   A new player lands driving in the stunt park with nothing said; the
   first thing the game gives back is a bronze level. Scripted strangers
   (park2/parkslider.js's thumb on the slider and pedals, as
   cars2/newcomer.js drives the park; the arch to the career shut, as
   there) land in the park as it ships, from an empty save, on a phone on
   its side, and drive its first two minutes. Per stranger: the second
   the first level is won, the levels won by 60 s and by 120 s, and the
   best reached in every challenge.

   The bar: every stranger has a level inside 60 s. Also said, not
   judged: how many win nothing more in the second minute.
   Known answer: every target a thousand times what it is, in the page,
   leaves every stranger with nothing at 60 s, caught.

   node game/test/first15/reward.js [--runs 6] [--seconds 120]   writes review/first15/reward.json */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';
import { makeParkSlider } from '../park2/parkslider.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 6), SECONDS = +arg('--seconds', 120);
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy';
const OUT = path.join(R.root, 'review', 'first15');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

const RUN = `(async function (seed, seconds, old) {
  const makeParkSlider = (${makeParkSlider.toString()});
  const L = window.__loop, F = window.__feel, A = L.app, S = L.save;
  if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
  if (old) { const T = (await import('/src/tune.js')).LOOP.PARK.TARGETS; for (const id in T) T[id] = T[id].map(v => v * old); }
  F.draw = false;
  if (A.ground.park && A.ground.park.exit) A.ground.park.exit = null;
  const world = F.world, park = A.ground.park, I = F.input.touch;
  if (!I.pads) return { error: 'not on the slider and pedals' };
  const th = makeParkSlider(Object.assign({ bounds: A.ground.bounds }, park), seed, {});
  const held = { go: 0, hb: 0 }, levels = [];
  let onSlider = null; const best = {};
  let wonWas = JSON.stringify(S.state.park.won);
  if (window.__clock === undefined) window.__clock = 1000;
  for (let f = 0; f < Math.round(seconds * 60); f++) {
    const b = th.frame(world, { prompt: null });
    if (b.touch) { I.slide(b.steer); onSlider = true; } else if (onSlider !== false) { I.slide(null); onSlider = false; }
    for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
    window.__clock += 1000 / 60; F.frame(window.__clock);
    const V = A.park.state.value; for (const id in V) if (V[id] > (best[id] || 0)) best[id] = +V[id].toFixed(1);
    const wn = JSON.stringify(S.state.park.won);
    if (wn !== wonWas) { const w = S.state.park.won, was = JSON.parse(wonWas); for (const id of Object.keys(w)) for (let lv = (was[id] || 0) + 1; lv <= w[id]; lv++) levels.push({ id, lv, t: +(f / 60).toFixed(1) }); wonWas = wn; }
    if (A.state !== 'free') return { error: 'left the park: ' + A.state, levels };
  }
  I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
  return { seed, levels, best, coins: S.state.coins, total: F.scoring.state.total, x: world.car.x, z: world.car.z };
})`;

const env = await R.start(), report = { seconds: SECONDS, sides: {} };
try {
  for (const side of [{ name: 'shipped', old: null }, { name: 'known (every target x1000)', old: 1000 }]) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const pg = await R.openPage(env, { width: 844, height: 390 }, Q, { touch: true });
      const r = await pg.page.evaluate(`${RUN}(${101 + i}, ${SECONDS}, ${JSON.stringify(side.old)})`);
      if (r.error) throw new Error(side.name + ' ' + (101 + i) + ': ' + r.error);
      r.errors = pg.errors.slice(0, 3); runs.push(r); await pg.close(); process.stdout.write('.');
    }
    const first = runs.map(r => r.levels.length ? r.levels[0].t : null), by = s => runs.map(r => r.levels.filter(l => l.t <= s).length);
    const none60 = first.filter(t => t === null || t > 60).length, sorted = first.map(t => t === null ? Infinity : t).sort((a, b) => a - b);
    report.sides[side.name] = { first, median: sorted[Math.floor((sorted.length - 1) / 2)], worst: sorted[sorted.length - 1], none60, by60: by(60), by120: by(SECONDS), runs };
    console.log('\n' + side.name + ': first level at ' + first.join(', ') + ' s; median ' + report.sides[side.name].median + ', worst ' + report.sides[side.name].worst + '; with nothing at 60 s: ' + none60 + ' of ' + RUNS + '; levels by 60 s ' + by(60).join(' ') + ', by ' + SECONDS + ' s ' + by(SECONDS).join(' ') + '; nothing more won after 60 s: ' + runs.filter(r => !r.levels.some(l => l.t > 60)).length + ' of ' + RUNS);
    if (!side.old) { say(none60 === 0, 'as shipped, every stranger has a level inside 60 s (' + (RUNS - none60) + ' of ' + RUNS + ')'); say(runs.every(r => !r.errors.length), 'no page errors'); }
    else say(none60 === RUNS, 'known answer: targets out of reach leave every stranger with nothing at 60 s (' + none60 + ' of ' + RUNS + '), caught');
  }
} finally { await env.close(); }
fs.writeFileSync(path.join(OUT, 'reward.json'), JSON.stringify(report, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
