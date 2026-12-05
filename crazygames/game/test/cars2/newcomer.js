/* MEASURE 1, NEWCOMERS (briefs/ALL-CARS.md). Ten scripted strangers on
   a phone (390x844, touch, the slider and the pedals, as the game ships:
   newplay/slider.js's thumb on a career track, park2/parkslider.js's in
   the stunt park twice the size), in each paid car plain and fully
   upgraded, without the switch ('off') and with it ('on', ?cars=2), and
   the starter (as it ships, the reference): three laps of career track
   1, of a Pro track and of a Legend track (the circuits TRACKS names),
   and three minutes in the park. The save holds the car (and its
   upgrades), and has been onboarded, so no prompts: the same for every
   car, the starter included.
   Per run, from first/measure.js's numbers on a track: wall contacts a
   lap, hard hits a lap, put backs, camera cuts, spins, stars, and the
   time and score; in the park: contacts, hard hits, spins, put backs,
   levels and coins (park2/loan.js's numbers). Median and worst of ten.
   The bar: in every car, with the switch, put backs and camera cuts no
   more than the starter's (median), and every number no worse than the
   same car without it (median).
   Known answer: with the switch, the switch's layer taken out in the
   page (the run's world rebuilt on carTune, main's handling) reads
   main's numbers: every run the same as without the switch.

   node game/test/cars2/newcomer.js [--runs 10] [--configs "fastback,fastback full"] [--contexts t0,t8,t20,park] [--sides off,on] [--extra '{"fastback":{...}}'] [--known] [--out name]
   writes review/cars2/newcomer[-<out>].json; --extra puts numbers into CARS2.CAR in the page (trials) */
import * as F from '../first/lib.js';
import { clunk, summarise } from '../first/measure.js';
import { makeSliderThumbs } from '../newplay/slider.js';
import { makeParkSlider } from '../park2/parkslider.js';
import * as C from './lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
export const NEWCOMER = { TRACKS: { t0: 0, t8: 8, t20: 20 }, PARK_S: 180 };   // career track 1, Pro track 1 (Varsk's), Legend track 5 (Sarrow's): all circuits of three laps
const RUNS = +arg('--runs', 10), KNOWN = args.includes('--known');
const CONFIGS = arg('--configs', KNOWN ? 'fastback full' : C.CONFIGS.map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const CONTEXTS = arg('--contexts', KNOWN ? 't0' : 't0,t8,t20,park').split(',');
const SIDES = arg('--sides', KNOWN ? 'off,on,known' : 'off,on').split(',');
const EXTRA = arg('--extra', null), OUT = arg('--out', KNOWN ? 'known' : null);
const SEEDS = Array.from({ length: RUNS }, (_, i) => 1 + i);

/* the first minute's runner, taught the slider (as newplay/pads.js does it) */
function patch(src, a, b) { if (src.split(a).length !== 2) throw new Error('the runner moved: ' + a.slice(0, 60)); return src.replace(a, b); }
let RUNNER = F.RUNNER;
RUNNER = patch(RUNNER, '(function () {\n', '(function () {\n  const makeSlider = (' + makeSliderThumbs.toString() + ');\n');
RUNNER = patch(RUNNER, 'const th = makeThumbs(track, seed, { pro: !!o.pro, scale: o.scale });', 'const th = o.slider ? makeSlider(track, seed, { scale: o.scale }) : makeThumbs(track, seed, { pro: !!o.pro, scale: o.scale });');
RUNNER = patch(RUNNER, 'const held = { left: 0, right: 0, hb: 0, w: 0, s: 0 };', 'const held = { left: 0, right: 0, hb: 0, w: 0, s: 0, go: 0 };');
RUNNER = patch(RUNNER, "        for (const k of ['left', 'right', 'hb', 'w', 's']) {", "        if (o.slider) { F.input.touch.slide(b.touch ? b.steer : null); for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; F.input.touch.press(k, !!want); } } } else\n        for (const k of ['left', 'right', 'hb', 'w', 's']) {");
RUNNER = patch(RUNNER, '      for (const k of Object.keys(held)) if (held[k]) {', '      if (o.slider) { F.input.touch.slide(null); for (const k of [\'go\', \'hb\']) if (held[k]) F.input.touch.press(k, false); } else\n      for (const k of Object.keys(held)) if (held[k]) {');

/* the park's runner (park2/loan.js's), for a car of the save */
const PARK = `(function () {
  const makeParkSlider = (${makeParkSlider.toString()});
  window.__cars2park = {
    run(seed, o) {
      const L = window.__loop, F = window.__feel, A = L.app, S = L.save;
      F.draw = false;
      if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
      if (A.ground.park && A.ground.park.exit) A.ground.park.exit = null;   // the arch to the career (main.js parkFrame) is shut for these runs: they measure the handling, and a wandering stranger can drive through it
      const world = F.world, park = A.ground.park;
      const th = makeParkSlider(Object.assign({ bounds: A.ground.bounds }, park), seed, {});
      let hard = 0, put = 0;
      const orig = world.stepWorld;
      world.stepWorld = function (inp) { orig(inp); if (world.hit && world.hit.hard) hard++; if (world.respawned && world.recovered) put++; };
      const held = { go: 0, hb: 0 }, I = F.input.touch;
      if (!I.pads) return { error: 'not on the slider and pedals' };
      const m = { contacts: 0, spins: 0, spinsWall: 0, spinsSlide: 0, levels: 0, speedSum: 0, frames: 0 };
      let sinceTouch = 1e9, sinceHb = 1e9;
      const c0 = S.state.coins, won0 = JSON.stringify(S.state.park.won);
      let lastTouch = false, lastSpin = false, onSlider = null;
      const N = Math.round(o.seconds * 60);
      if (window.__clock === undefined) window.__clock = 1000;
      for (let f = 0; f < N; f++) {
        const b = th.frame(world, { prompt: null });
        if (b.touch) { I.slide(b.steer); onSlider = true; } else if (onSlider !== false) { I.slide(null); onSlider = false; }
        for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
        window.__clock += 1000 / 60;
        F.frame(window.__clock);
        const c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
        if (world.touching && !lastTouch) m.contacts++; lastTouch = !!world.touching;
        sinceTouch = world.touching ? 0 : sinceTouch + 1; sinceHb = b.hb ? 0 : sinceHb + 1;
        if (ang > 80 && !lastSpin && c.speed > 2) { m.spins++; if (sinceTouch <= 30) m.spinsWall++; else if (sinceHb <= 60) m.spinsSlide++; } lastSpin = ang > 80;
        m.speedSum += c.speed; m.frames++;
        if (A.state !== 'free') return { error: 'left the park: ' + A.state };
      }
      I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
      world.stepWorld = orig;
      const won = S.state.park.won, was = JSON.parse(won0);
      for (const id of Object.keys(won)) m.levels += won[id] - (was[id] || 0);
      return { seed, car: L.carShown(), hard, putBack: put, contacts: m.contacts, spins: m.spins, spinsWall: m.spinsWall, spinsSlide: m.spinsSlide, levels: m.levels, coins: S.state.coins - c0, meanV: +(m.speedSum / m.frames).toFixed(2), tune: { hold: world.tune ? world.tune.VEHICLE.HOLD_CRUISE : 0 } };
    },
  };
})();`;

/* the save: the car bought (and upgraded), chosen, onboarded; nothing else */
const SETUP = ({ car, up }) => {
  const L = window.__loop, S = L.save;
  try { localStorage.clear(); } catch (e) { /* none */ }
  S.reset(); L.action('title');
  const st = S.state;
  if (car !== 'starter') st.cars[car] = Object.assign({}, st.cars.starter, { paint: 'amber', up: up || { power: 0, grip: 0, steer: 0 } });
  st.car = car; st.onboarded = true;
  window.__feel.input.touch.show();
};
/* the known answer: the run's world rebuilt on main's handling for the car (the switch's layer taken out) */
const KNOWN_SRC = async ({ car, up }) => {
  const W = await import('/src/physics/world.js'), R = await import('/src/garage/roster.js'), L = window.__loop;
  L.app.world = W.createWorld(L.app.track, { tune: R.carTune(car, up) });
};

const parkSummary = runs => {
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
  const o = { runs: runs.length };
  for (const k of ['contacts', 'hard', 'spins', 'spinsWall', 'spinsSlide', 'putBack', 'levels', 'coins', 'meanV']) { const v = runs.map(r => r[k]); o[k] = { median: med(v), worst: ['levels', 'coins', 'meanV'].includes(k) ? Math.min(...v) : Math.max(...v) }; }
  return o;
};

async function sideRuns(cfg, side) {
  const S = await F.side('branch');
  const env = await S.R.start();
  const query = 'first=2&pads=2&park=2' + (side === 'off' ? '' : '&cars=2');
  const res = {};
  try {
    const pg = await S.R.openPage(env, F.PHONE, query, { touch: true });
    await pg.page.evaluate(RUNNER); await pg.page.evaluate(PARK);
    if (side !== 'off') await pg.page.evaluate(async () => { await import('/src/tune.js').then(T => { for (const c of ['hatch', 'tourer', 'fastback', 'driftbuild']) if (!T.CARS2.SHIP.includes(c)) T.CARS2.SHIP.push(c); }); });   // the cars on the switch (CARS2.SHIP is empty as shipped)
    if (EXTRA) await pg.page.evaluate(async j => { const T = await import('/src/tune.js'); Object.assign(T.CARS2.CAR, j); }, JSON.parse(EXTRA));
    for (const ctx of CONTEXTS) {
      const runs = [];
      for (const seed of SEEDS) {
        await pg.page.evaluate(SETUP, cfg);
        if (ctx === 'park') {
          await pg.page.evaluate(() => { window.__loop.startFree(); });
          const r = await pg.page.evaluate(({ seed, s }) => window.__cars2park.run(seed, { seconds: s }), { seed, s: NEWCOMER.PARK_S });
          if (r.error) throw new Error(cfg.label + ' ' + side + ' park ' + seed + ': ' + r.error);
          runs.push(r);
        } else {
          await pg.page.evaluate(i => { const L = window.__loop; L.startRun(L.careerSpec(i)); }, NEWCOMER.TRACKS[ctx]);
          if (side === 'known') await pg.page.evaluate(KNOWN_SRC, cfg);
          const r = await pg.page.evaluate(({ seed }) => window.__first.run(seed, { slider: true, started: true }), { seed });
          if (r.error) throw new Error(cfg.label + ' ' + side + ' ' + ctx + ' ' + seed + ': ' + r.error);
          const m = clunk(r, F.COLS);
          runs.push({ seed, profile: r.profile.controls, car: cfg.label, seconds: m.seconds, score: m.score, stars: m.stars, contactsPerLap: m.contactsPerLap, hardPerLap: m.hardPerLap, putBack: m.putBack, cameraCuts: m.cameraCuts, spins: m.spins, meanV: m.meanV, finished: m.finished });
        }
        process.stdout.write('.');
      }
      res[ctx] = { runs, summary: ctx === 'park' ? parkSummary(runs) : summarise(runs) };
    }
    res.errors = pg.errors.slice(0, 5);
    await pg.close();
  } finally { await env.close(); }
  return res;
}

const out = { runs: RUNS, seeds: SEEDS, contexts: CONTEXTS, tracks: NEWCOMER.TRACKS, extra: EXTRA ? JSON.parse(EXTRA) : null, results: {} };
const file = 'newcomer' + (OUT ? '-' + OUT : '') + '.json';
const t0 = Date.now();
for (const cfg of CONFIGS) {
  out.results[cfg.label] = {};
  for (const side of (cfg.car === 'starter' ? ['on'] : SIDES)) {
    process.stdout.write(cfg.label + ' ' + side + ' ');
    out.results[cfg.label][side] = await sideRuns(cfg, side);
    console.log(' ' + Math.round((Date.now() - t0) / 1000) + ' s');
    C.writeJson(file, out);
  }
}

/* the table and the bars */
const TRACK_KEYS = [['contactsPerLap', 1], ['hardPerLap', 1], ['putBack', 1], ['cameraCuts', 1], ['spins', 1], ['stars', -1], ['seconds', 1]];
const PARK_KEYS = [['contacts', 1], ['hard', 1], ['spins', 1], ['putBack', 1], ['levels', -1], ['coins', -1]];
const v = (s, k) => s[k] && typeof s[k] === 'object' ? s[k].median : s[k];
const w = (s, k) => s[k] && typeof s[k] === 'object' ? s[k].worst : s[k];
const ref = out.results.starter && out.results.starter.on;
out.verdicts = [];
for (const ctx of CONTEXTS) {
  const keys = ctx === 'park' ? PARK_KEYS : TRACK_KEYS;
  console.log('\n== ' + ctx + ': median (worst); ' + (ctx === 'park' ? '' : 'stars: runs with a star; ') + 'off | on' + (SIDES.includes('known') ? ' | known' : ''));
  for (const cfg of CONFIGS) {
    const R = out.results[cfg.label];
    const cell = (side, k) => { const s = R[side] && R[side][ctx] && R[side][ctx].summary; if (!s) return '-'; if (k === 'stars' && ctx !== 'park') return String(s.withStar); return v(s, k) + ' (' + w(s, k) + ')'; };
    console.log('  ' + cfg.label.padEnd(16) + keys.map(([k]) => k + ' ' + (cfg.car === 'starter' ? cell('on', k) : SIDES.map(sd => cell(sd, k)).join(' | '))).join('  '));
    if (cfg.car === 'starter' || !R.on || !R.off) continue;
    const on = R.on[ctx].summary, off = R.off[ctx].summary, rs = ref && ref[ctx] && ref[ctx].summary;
    const worse = keys.filter(([k, dir]) => { const a = k === 'stars' && ctx !== 'park' ? on.withStar : v(on, k), b = k === 'stars' && ctx !== 'park' ? off.withStar : v(off, k); return dir > 0 ? a > b : a < b; }).map(([k]) => k);
    const overStarter = rs ? ['putBack', 'cameraCuts'].filter(k => k in on && v(on, k) > v(rs, k)) : [];
    const verdict = { car: cfg.label, ctx, worseThanOff: worse, overStarter, pass: !worse.filter(k => k !== 'seconds').length && !overStarter.length };
    out.verdicts.push(verdict);
  }
}
if (!KNOWN) for (const x of out.verdicts) C.say(x.pass, 'newcomers ' + x.car + ' ' + x.ctx + ': ' + (x.worseThanOff.length ? 'worse than without the switch on ' + x.worseThanOff.join(', ') : 'no number worse than without the switch') + (x.overStarter.length ? '; over the starter on ' + x.overStarter.join(', ') : '') + (x.worseThanOff.includes('seconds') && x.worseThanOff.length === 1 ? ' (time only, reported)' : ''));
if (SIDES.includes('known')) for (const cfg of CONFIGS) for (const ctx of CONTEXTS.filter(c => c !== 'park')) {
  const R = out.results[cfg.label], a = R.off[ctx].runs, b = R.known[ctx].runs, n = R.on[ctx].runs;
  const same = a.every((r, i) => r.seconds === b[i].seconds && r.score === b[i].score && r.contactsPerLap === b[i].contactsPerLap);
  const differs = a.some((r, i) => r.seconds !== n[i].seconds || r.score !== n[i].score);
  C.say(same && differs, 'known answer ' + cfg.label + ' ' + ctx + ': the layer taken out reads main\'s numbers run for run (' + (same ? 'all ' + a.length + ' the same' : 'NOT the same') + '), and the switch\'s own differ (' + differs + ')');
}
C.writeJson(file, out);
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
