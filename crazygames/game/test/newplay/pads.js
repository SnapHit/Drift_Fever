/* MEASURE 4, THE SLIDER AND THE PEDALS (briefs/NEW-PLAYER.md priority
   3, ?pads=2). A newcomer's first run of career track 1 from an empty
   save, from the title's start here to the results, prompts on, as a
   phone (390x844, touch), played by scripted strangers: on today's
   buttons (first/thumbs.js, the game as it ships) and on the slider and
   the pedals (slider.js: a thumb that is late and overshoots, sometimes
   lets go, GO held most of the time and lifted when unsure), the same
   seeds on both. Every number of the first minute's table
   (first/measure.js), median and worst.
   The bar: on the slider a star in at least 9 of 10 runs, wall contacts
   a lap no worse than 2 and put backs no worse than 0, median.
   Known answer: the slider with its spring back removed (the knob stays
   where the thumb let it go) reads worse on the table's own numbers.

   node game/test/newplay/pads.js [--runs 10] [--sides buttons,slider,known] [--query extra] [--nogo] [--out file.json]   writes review/newplay/pads.json */
import path from 'node:path';
import * as F from '../first/lib.js';
import { clunk, summarise } from '../first/measure.js';
import * as N from './lib.js';
import { makeSliderThumbs } from './slider.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 10), SIDES = arg('--sides', 'buttons,slider,known').split(','), EXTRA = arg('--query', '');
const TRY = arg('--pads', null);   // a trial of the pedals' profile, as JSON over NEWPLAY.PADS ({"VEHICLE": {...}, "ASSIST": {...}}, and PACE for FIRST.PACE's SCALE), for tuning; the report's numbers are without it
const SEEDS = Array.from({ length: RUNS }, (_, i) => 1 + i);
const NOGO = args.includes('--nogo');   // the stranger never touches GO: the slider alone drives (steering drives, AUTO GO), as a newcomer who has found that it does (game/test/turn2/)

/* the first minute's runner, taught the slider: the stranger's thumb goes to the pads' slider and GO and BRAKE / DRIFT to the pedals */
function patch(src, a, b) { if (src.split(a).length !== 2) throw new Error('the runner moved: ' + a.slice(0, 60)); return src.replace(a, b); }
let RUNNER = F.RUNNER;
RUNNER = patch(RUNNER, '(function () {\n', '(function () {\n  const makeSlider = (' + makeSliderThumbs.toString() + ');\n');
RUNNER = patch(RUNNER, 'const th = makeThumbs(track, seed, { pro: !!o.pro, scale: o.scale });', 'const th = o.slider ? makeSlider(track, seed, { scale: o.scale }) : makeThumbs(track, seed, { pro: !!o.pro, scale: o.scale });');
RUNNER = patch(RUNNER, 'const held = { left: 0, right: 0, hb: 0, w: 0, s: 0 };', 'const held = { left: 0, right: 0, hb: 0, w: 0, s: 0, go: 0 };');
RUNNER = patch(RUNNER, "        for (const k of ['left', 'right', 'hb', 'w', 's']) {", "        if (o.slider) { if (o.noGo) b.go = 0; F.input.touch.slide(b.touch ? b.steer : null); for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; F.input.touch.press(k, !!want); } } } else\n        for (const k of ['left', 'right', 'hb', 'w', 's']) {");
RUNNER = patch(RUNNER, '      for (const k of Object.keys(held)) if (held[k]) {', '      if (o.slider) { F.input.touch.slide(null); for (const k of [\'go\', \'hb\']) if (held[k]) F.input.touch.press(k, false); } else\n      for (const k of Object.keys(held)) if (held[k]) {');

const SPRINGLESS = 'window.__feel.input.touch.opts.spring = false;';
async function sideRuns(name) {
  const S = await F.side('branch');
  const env = await S.R.start();
  const query = 'first=2' + (name === 'buttons' ? '' : '&pads=2') + (EXTRA ? '&' + EXTRA : '');
  const runs = [];
  let errors = [], profiles = new Set();
  try {
    const pg = await S.R.openPage(env, F.PHONE, query, { touch: true });
    await pg.page.evaluate(RUNNER);
    if (TRY) await pg.page.evaluate(async j => { const T = await import('/src/tune.js'), P = await import('/src/input/pads.js'); for (const k of ['VEHICLE', 'ASSIST']) Object.assign(T.NEWPLAY.PADS[k], j[k] || {}); Object.assign(P.PADS, j.UI || {}); if (j.PACE) T.FIRST.PACE.SCALE = j.PACE; }, JSON.parse(TRY));   // UI: the slider's own numbers (input/pads.js PADS)
    for (const seed of SEEDS) {
      await pg.page.evaluate(() => { const L = window.__loop; try { localStorage.clear(); } catch (e) { /* none */ } L.save.reset(); L.action('title'); window.__feel.input.touch.show(); });
      const r = await pg.page.evaluate(({ seed, slider, tweak, noGo }) => window.__first.run(seed, { slider, tweak, noGo }), { seed, slider: name !== 'buttons', tweak: name === 'known' ? SPRINGLESS : null, noGo: NOGO });
      if (r.error) throw new Error(name + ' seed ' + seed + ': ' + r.error);
      profiles.add(r.profile.controls);
      runs.push({ seed, profile: r.profile, onboard: r.onboard, log: r.log, ...clunk(r, F.COLS) });
      process.stdout.write('.');
    }
    errors = pg.errors.slice(0, 5);
    await pg.close();
  } finally { await env.close(); }
  return { runs, summary: summarise(runs), errors, profiles: [...profiles] };
}

const res = {};
for (const s of SIDES) { process.stdout.write(s + ' '); res[s] = await sideRuns(s); console.log(''); }
const fmt = x => x === null || x === undefined ? '-' : typeof x === 'object' ? x.median + ' (' + x.worst + ')' : String(x);
console.log('\n== the first run of track 1 on a phone, ' + RUNS + ' strangers: median (worst)');
console.log('  ' + 'runs with a star'.padEnd(22) + SIDES.map(s => (s + ' ' + res[s].summary.withStar).padEnd(26)).join(''));
for (const k of Object.keys(res[SIDES[0]].summary)) { if (['runs', 'withStar', 'finished'].includes(k)) continue; console.log('  ' + k.padEnd(22) + SIDES.map(s => (s + ' ' + fmt(res[s].summary[k])).padEnd(26)).join('')); }
for (const s of SIDES) {
  N.say(res[s].errors.length === 0, s + ': no page errors (' + (res[s].errors.join(' | ') || 'none') + ')');
  N.say(res[s].summary.finished === RUNS, s + ': every stranger finished (' + res[s].summary.finished + ')');
  N.say(s === 'buttons' ? res[s].profiles.join() === 'easy' : res[s].profiles.join() === 'pads', s + ': driven on the ' + (s === 'buttons' ? 'Easy' : 'pedals\'') + ' profile (' + res[s].profiles.join() + ')');
}
if (res.slider) {
  const m = res.slider.summary;
  N.say(m.withStar >= Math.ceil(RUNS * 0.9), 'the slider: a star in ' + m.withStar + ' of ' + RUNS + ' (bar ' + Math.ceil(RUNS * 0.9) + ')' + (res.buttons ? '; buttons ' + res.buttons.summary.withStar : ''));
  N.say(m.contactsPerLap.median <= 2, 'the slider: wall contacts a lap ' + fmt(m.contactsPerLap) + ' (bar 2)' + (res.buttons ? '; buttons ' + fmt(res.buttons.summary.contactsPerLap) : ''));
  N.say(m.putBack.median <= 0, 'the slider: put backs ' + fmt(m.putBack) + ' (bar 0)' + (res.buttons ? '; buttons ' + fmt(res.buttons.summary.putBack) : ''));
}
if (res.slider && res.known) {
  const m = res.slider.summary, k = res.known.summary;
  const worse = [['stars', k.withStar < m.withStar], ['score', k.score.median < m.score.median], ['contactsPerLap', k.contactsPerLap.median > m.contactsPerLap.median], ['seconds', k.seconds.median > m.seconds.median], ['putBack', k.putBack.median > m.putBack.median]];
  N.say(worse.filter(w => w[1]).length >= 2, 'known answer: the slider without its spring back reads worse on ' + (worse.filter(w => w[1]).map(w => w[0]).join(', ') || 'nothing') + ' (stars ' + m.withStar + ' to ' + k.withStar + ', score ' + m.score.median + ' to ' + k.score.median + ', contacts a lap ' + m.contactsPerLap.median + ' to ' + k.contactsPerLap.median + ', ' + m.seconds.median + ' to ' + k.seconds.median + ' s, put backs ' + m.putBack.median + ' to ' + k.putBack.median + '): ' + (worse.filter(w => w[1]).length >= 2 ? 'CAUGHT' : 'MISSED'));
}
N.writeJson(path.join(arg('--out', null) ? path.dirname(arg('--out')) : N.dir, arg('--out', null) ? path.basename(arg('--out')) : 'pads' + (arg('--sides', null) ? '-' + SIDES.join('-') : '') + (TRY ? '-try' : '') + '.json'), { runs: RUNS, seeds: SEEDS, query: EXTRA, tried: TRY, res });
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
