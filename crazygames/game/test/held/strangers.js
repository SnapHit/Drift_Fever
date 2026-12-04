/* NEWCOMERS IN NODE, FOR SCREENING (briefs/HELD-TURN.md). The measure
   of record is cars2/newcomer.js, in the page; this is its quick
   stand-in for choosing between variants, a few seconds a run: the same
   scripted strangers (newplay/slider.js's thumb on the slider and the
   pedals, first/thumbs.js's on Easy's buttons), the same tracks (career
   track 1, Pro track 1 and Legend track 5, three laps), in Node, with no
   page, camera or prompts. The slider is read as input/pads.js reads it
   (its dead middle and curve); GO and the buttons' throttle are always
   on, as Easy and the strangers drive. Counted: wall contacts a lap,
   hard hits a lap, put backs and spins (a slide past 80 degrees), with
   the median and the worst. Node's arithmetic is not Chromium's to the
   last bit, so a run here is not the page's run: the page decides.

   node game/test/held/strangers.js --variant v [--configs a,b] [--tracks 0,8,20] [--runs 10] [--hands slider,buttons] [--old]
   writes review/held/strangers-<variant>.json (strangers-old.json with --old: main's handling) */
import path from 'node:path';
import fs from 'node:fs';
import * as C from '../cars2/lib.js';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createProgress } from '../../src/loop/progress.js';
import { makeSliderThumbs } from '../newplay/slider.js';
import { makeThumbs } from '../first/thumbs.js';
import { PADS } from '../../src/input/pads.js';
import { variantFor } from './variants.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const OLD = args.includes('--old');
const VARIANT = arg('--variant', 'shipped');
const CONFIGS = arg('--configs', C.CONFIGS.map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const TRACKS = arg('--tracks', '0,8,20').split(',').map(Number);
const RUNS = +arg('--runs', 10);
const HANDS = arg('--hands', 'slider,buttons').split(',');
const DIR = path.join(C.root, 'review', 'held');

/* input/pads.js's slider: the thumb's place to the steering */
const sliderSteer = x => { const a = Math.abs(x), v = a <= PADS.DEAD ? 0 : Math.pow((a - PADS.DEAD) / (1 - PADS.DEAD), PADS.CURVE); return Math.round(Math.sign(x) * v * 1000) / 1000; };

export function strangerRun(cfg, tune, index, seed, hands, hook) {
  const track = C.trackFor(C.careerSpec(index)), laps = 3;
  const world = createWorld(track, { tune });
  const progress = createProgress(track, laps);
  const th = hands === 'slider' ? makeSliderThumbs(track, seed, {}) : makeThumbs(track, seed, {});
  const ctx = { state: 'drive', prompt: null };
  const inp = { steer: 0, throttle: 1, brake: 0, handbrake: 0 };
  let contacts = 0, hard = 0, put = 0, spins = 0, lastTouch = false, lastSpin = false, t = 0;
  const limit = Math.round(300 / STEP);
  for (let i = 0; i < limit; i++) {
    if (i % 2 === 0) {
      const b = th.frame(world, ctx);
      if (hands === 'slider') { inp.steer = b.touch ? sliderSteer(b.steer) : 0; inp.handbrake = b.hb ? 1 : 0; inp.throttle = b.go === 0 ? 0 : 1; }
      else { inp.steer = (b.right ? 1 : 0) - (b.left ? 1 : 0); inp.handbrake = b.hb ? 1 : 0; inp.throttle = 1; }
    }
    world.stepWorld(inp);
    if (hook) hook(world, inp, t);
    const c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
    if (world.touching && !lastTouch) contacts++; lastTouch = !!world.touching;
    if (world.hit && world.hit.hard) hard++;
    if (world.respawned && world.recovered) put++;
    if (ang > 80 && !lastSpin && c.speed > 2) spins++; lastSpin = ang > 80;
    progress.step(world);
    t += STEP;
    if (progress.state.finished) break;
  }
  const lapsDone = Math.max(1, progress.state.finished ? laps : (progress.state.lap || 1));
  return { seed, finished: !!progress.state.finished, seconds: +t.toFixed(2), contactsPerLap: +(contacts / lapsDone).toFixed(2), hardPerLap: +(hard / lapsDone).toFixed(2), putBack: put, spins };
}

const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
export function summary(runs) {
  const o = {};
  for (const k of ['contactsPerLap', 'hardPerLap', 'putBack', 'spins', 'seconds']) { const v = runs.map(r => r[k]); o[k] = { median: med(v), worst: Math.max(...v), sum: +v.reduce((a, b) => a + b, 0).toFixed(2) }; }
  o.unfinished = runs.filter(r => !r.finished).length;
  return o;
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  const name = OLD ? 'old' : VARIANT;
  const file = path.join(DIR, 'strangers-' + name + '.json');
  let out; try { out = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { out = { variant: name, results: {} }; }
  for (const cfg of CONFIGS) {
    const tuneFor = hands => OLD ? (cfg.car === 'starter' ? C.tuneOf('starter', null, hands === 'slider' ? 'pads' : 'new') : (hands === 'slider' ? C.tuneOf(cfg.car, cfg.up, 'old') : C.tuneOf(cfg.car, cfg.up, 'old'))) : C.tuneOf(cfg.car, cfg.up, hands === 'slider' ? 'pads' : 'new', cfg.car === 'starter' ? null : variantFor(VARIANT, cfg.car));
    for (const hands of HANDS) for (const index of TRACKS) {
      const runs = [];
      for (let s = 1; s <= RUNS; s++) runs.push(strangerRun(cfg, tuneFor(hands), index, s, hands));
      const S = summary(runs);
      out.results[cfg.label] = out.results[cfg.label] || {};
      out.results[cfg.label][hands + ':' + index] = { summary: S, runs };
      console.log(name.padEnd(10) + cfg.label.padEnd(16) + (hands + ':' + index).padEnd(11) + ['contactsPerLap', 'hardPerLap', 'putBack', 'spins'].map(k => k + ' ' + S[k].median + ' (' + S[k].worst + ', sum ' + S[k].sum + ')').join('  ') + '  unfinished ' + S.unfinished);
    }
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(out, null, 1));
  }
}
