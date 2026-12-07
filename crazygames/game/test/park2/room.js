/* ROOM AT THE EDGES (6 December 2026, by the author's word: "add another
   30% of empty space around the edges ... I want to make sure they're
   not hitting the wall too often while they're playing and learning").
   Scripted strangers on the slider and pedals (park2/parkslider.js, as
   first15/reward.js drives them; the arch to the career shut) land in
   the park as it ships, from an empty save, on a phone on its side, and
   drive two minutes. Counted per stranger: every wall contact, and those
   on the park's outer wall (the car within 5 m of the edge as it
   touches). The same strangers then drive the park with its edges where
   they were before (PARK2.BOUNDS put back in the page, the park started
   again), the known answer: since 7 December 2026 the park of 6 December,
   553 by 378 m (it was 425 by 290 m when this probe was written, for
   the park that made it 553).

   The bar: the outer wall is met no more often than before by any
   measure (the total and the worst stranger), the park reaches at least
   as far as before on every side, with every place where it stood
   (park2/runout.js judges how much room each side has).

   node game/test/park2/room.js [--runs 6] [--seconds 120] [--query extra] [--nogo] [--out file.json]   writes review/park2/room.json */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';
import { makeParkSlider } from './parkslider.js';
import { PARK2, stuntPark } from '../../src/park/layout.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 6), SECONDS = +arg('--seconds', 120);
const EXTRA = arg('--query', ''), NOGO = args.includes('--nogo');   // --query turn=2: the park with a switch; --nogo: the strangers never touch GO, the slider alone drives (game/test/turn2/)
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy' + (EXTRA ? '&' + EXTRA : '');
const OLD = { minX: -214, maxX: 339, minZ: -234, maxZ: 144 };   // the park of 6 December 2026
const OUT = path.join(R.root, 'review', 'park2');
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

/* the shape, in Node */
const B = PARK2.BOUNDS, w = B.maxX - B.minX, d = B.maxZ - B.minZ, ow = OLD.maxX - OLD.minX, od = OLD.maxZ - OLD.minZ;
say(B.minX <= OLD.minX && B.maxX >= OLD.maxX && B.minZ <= OLD.minZ && B.maxZ >= OLD.maxZ, 'the park is ' + w + ' by ' + d + ' m, ' + (w / ow).toFixed(3) + ' and ' + (d / od).toFixed(3) + ' times ' + ow + ' by ' + od);
const grow = { west: OLD.minX - B.minX, east: B.maxX - OLD.maxX, north: OLD.minZ - B.minZ, south: B.maxZ - OLD.maxZ };
say(Object.values(grow).every(v => v >= 0), 'it reaches further on every side: ' + JSON.stringify(grow) + ' m');
const now = stuntPark(true), was = (() => { const keep = PARK2.BOUNDS; PARK2.BOUNDS = OLD; const g = stuntPark(true); PARK2.BOUNDS = keep; return g; })();
const places = g => JSON.stringify(g.park.solids.map(s => [s.id, s.x, s.z])) + JSON.stringify(g.start) + JSON.stringify(g.cones);
say(places(now) === places(was), 'every place, cone and the start where they stood (' + now.park.solids.length + ' solids, ' + now.cones.length + ' cones)');

const RUN = `(async function (seed, seconds, old) {
  const makeParkSlider = (${makeParkSlider.toString()});
  const L = window.__loop, F = window.__feel, A = L.app;
  if (old) { const lay = await import('/src/park/layout.js'); lay.PARK2.BOUNDS = old; L.startFree(); }
  if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
  F.draw = false;
  if (A.ground.park && A.ground.park.exit) A.ground.park.exit = null;
  const world = F.world, park = A.ground.park, I = F.input.touch, b = A.ground.bounds;
  if (!I.pads) return { error: 'not on the slider and pedals' };
  const th = makeParkSlider(Object.assign({ bounds: b }, park), seed, {});
  const held = { go: 0, hb: 0 };
  let onSlider = null, was = false, contacts = 0, edge = 0, near = 0, frames = 0;
  if (window.__clock === undefined) window.__clock = 1000;
  for (let f = 0; f < Math.round(seconds * 60); f++) {
    const c = th.frame(world, { prompt: null });
    if (${NOGO}) c.go = 0;
    if (c.touch) { I.slide(c.steer); onSlider = true; } else if (onSlider !== false) { I.slide(null); onSlider = false; }
    for (const k of ['go', 'hb']) { const want = c[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
    window.__clock += 1000 / 60; F.frame(window.__clock);
    const x = world.car.x, z = world.car.z, gap = Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z);
    if (world.touching && !was) { contacts++; if (gap < 5) edge++; }
    was = !!world.touching; frames++; if (gap < 25) near++;
    if (A.state !== 'free') return { error: 'left the park: ' + A.state };
  }
  I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
  return { seed, contacts, edge, nearShare: +(near / frames).toFixed(3), width: b.maxX - b.minX };
})`;

const env = await R.start(), report = { seconds: SECONDS, sides: {} };
try {
  for (const side of [{ name: 'shipped', old: null }, { name: 'known (the edges where they were)', old: OLD }]) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const pg = await R.openPage(env, { width: 844, height: 390 }, Q, { touch: true });
      const r = await pg.page.evaluate(`${RUN}(${101 + i}, ${SECONDS}, ${JSON.stringify(side.old)})`);
      if (r.error) throw new Error(side.name + ' ' + (101 + i) + ': ' + r.error);
      r.errors = pg.errors.slice(0, 3); runs.push(r); await pg.close(); process.stdout.write('.');
    }
    const sum = k => runs.reduce((a, r) => a + r[k], 0), worst = k => Math.max(...runs.map(r => r[k]));
    report.sides[side.name] = { width: runs[0].width, contacts: sum('contacts'), edge: sum('edge'), worstEdge: worst('edge'), nearShare: +(runs.reduce((a, r) => a + r.nearShare, 0) / RUNS).toFixed(3), runs };
    const s = report.sides[side.name];
    console.log('\n' + side.name + ' (' + s.width + ' m across): ' + RUNS + ' strangers x ' + SECONDS + ' s, wall contacts ' + s.contacts + ', on the outer wall ' + s.edge + ' (per stranger ' + runs.map(r => r.edge).join(' ') + '), time within 25 m of the edge ' + Math.round(s.nearShare * 100) + '%');
    say(runs.every(r => !r.errors.length), side.name + ': no page errors');
  }
  const a = report.sides.shipped, k = report.sides['known (the edges where they were)'];
  say(k.width === ow && a.width === w, 'the known answer drives the old park (' + k.width + ' m) and the shipped the new (' + a.width + ' m)');
  say(a.edge <= k.edge && a.worstEdge <= k.worstEdge, 'the outer wall is met no more often: ' + a.edge + ' against ' + k.edge + ' in all, worst stranger ' + a.worstEdge + ' against ' + k.worstEdge);
} finally { await env.close(); }
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(arg('--out', path.join(OUT, 'room.json')), JSON.stringify(report, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
