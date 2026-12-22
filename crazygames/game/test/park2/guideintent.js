/* THE GUIDED GOALS ASK FOR WHAT THEY SAY (6 December 2026, evening, after
   the author's own play: "I had done very little and definitely hadn't
   completed 4 challenges but I got something like a '4/4 go to career
   arch to race' message"). Scripted strangers on the slider and pedals
   (park2/parkslider.js; a run ends if one crosses the arch) land in the park as it ships,
   from an empty save, on a phone on its side, and drive 90 s. Two kinds:
   - as they are, BRAKE when they mean to slide;
   - never touching BRAKE (the kind of player who has not yet found the
     slide: steering only).
   Counted per stranger: the second the save's park.guide reached 1, 2
   and 3, and whether a goal was done with BRAKE never held during it.

   The bar: a stranger who never touches BRAKE never has the slide goal
   or the donut goal done for him (guide stays at 1 at most); strangers
   who slide with BRAKE still get the slide goal done; and the readout
   names a goal as "GOAL n OF 4", never a bare "n/4" that reads as n
   done. Known answer: the commit before (a220c22) fails the first and the last.

   node game/test/park2/guideintent.js [--runs 6] [--seconds 90] [--query extra] */
import * as R from '../feel/lib.js';
import { makeParkSlider } from './parkslider.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 6), SECONDS = +arg('--seconds', 90), EXTRA = arg('--query', '');
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy' + (EXTRA ? '&' + EXTRA : '');
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

const RUN = `(async function (seed, seconds, nobrake) {
  const makeParkSlider = (${makeParkSlider.toString()});
  const L = window.__loop, F = window.__feel, A = L.app;
  if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
  F.draw = false;
  const park = A.ground.park, I = F.input.touch, b = A.ground.bounds, world = F.world;
  const th = makeParkSlider(Object.assign({ bounds: b }, park), seed, {});
  const held = { go: 0, hb: 0 };
  let onSlider = null, f = 0, hbSince = -1e9, last = L.save.state.park.course || 0;
  const at = [], texts = new Set(), free = [];
  if (window.__clock === undefined) window.__clock = 1000;
  for (; f < Math.round(seconds * 60); f++) {
    const c = th.frame(world, { prompt: null });
    if (nobrake) c.hb = 0;
    if (c.touch) { I.slide(c.steer); onSlider = true; } else if (onSlider !== false) { I.slide(null); onSlider = false; }
    for (const k of ['go', 'hb']) { const want = c[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
    if (held.hb) hbSince = f;
    window.__clock += 1000 / 60; F.frame(window.__clock);
    const g = L.save.state.park.course || 0;
    if (g !== last) { at.push([g, +(f / 60).toFixed(1), (f - hbSince) / 60 > 3 ? 'no brake for 3 s' : 'brake']); last = g; }
    const t = (document.querySelector('#parkT') || {}).textContent || ''; if (t && /STEP|GOAL|\\d\\/\\d/.test(t)) texts.add(t.replace(/\\s+/g, ' '));
    if (A.state !== 'free') { at.push(['arch', +(f / 60).toFixed(1)]); break; }   // through the arch by chance: the run ends there
  }
  I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
  return { seed, guide: last, at, texts: [...texts] };
})`;

const env = await R.start(), out = {};
try {
  for (const kind of [{ name: 'as they are', nobrake: false }, { name: 'never touching BRAKE', nobrake: true }]) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const pg = await R.openPage(env, { width: 844, height: 390 }, Q, { touch: true });
      await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
      const r = await pg.page.evaluate(`${RUN}(${201 + i}, ${SECONDS}, ${kind.nobrake})`);
      if (r.error) throw new Error(kind.name + ' ' + (201 + i) + ': ' + r.error);
      r.errors = pg.errors.slice(0, 2); runs.push(r); await pg.close(); process.stdout.write('.');
    }
    out[kind.name] = runs;
    console.log('\n' + kind.name + ': ' + runs.map(r => 'stranger ' + r.seed + ' reached ' + r.guide + ' ' + JSON.stringify(r.at)).join('\n  '));
  }
  const nb = out['never touching BRAKE'], as = out['as they are'], all = nb.concat(as);
  say(nb.every(r => r.guide <= 1), 'a stranger who never touches BRAKE gets no slide goal done for him: reached ' + nb.map(r => r.guide).join(' '));
  say(as.every(r => r.guide >= 1), 'strangers who slide with BRAKE still get the slide goal done, wandering (they do not follow the steps; park2/guide.js drives each on purpose): ' + as.map(r => r.guide).join(' '));
  const bare = all.flatMap(r => r.texts).filter(t => /^\d\/\d/.test(t));
  say(!bare.length && all.some(r => r.texts.some(t => /^STEP \d OF \d/.test(t))), 'the readout says "STEP n OF 3", never a bare n/4: ' + JSON.stringify([...new Set(all.flatMap(r => r.texts))].slice(0, 6)));
  say(all.every(r => !r.errors.length), 'no page errors');
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
