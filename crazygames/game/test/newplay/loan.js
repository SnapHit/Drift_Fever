/* MEASURE 2, THE LOAN FOR A NEWCOMER (briefs/NEW-PLAYER.md priority 1).
   Scripted strangers (parkthumbs.js) drop into the stunt park from an
   empty save and play its first three minutes: in the loan (?start=park,
   the drift build fully upgraded, landed in with no click) and in the
   starter (the title's STUNT PARK and DRIVE, the game as it ships), on
   touch at 390x844 (the buttons) and on keys at 1280x720 (the arrows and
   SPACE), the same strangers in each. Per run: wall contacts, hard hits,
   spins (a slide past 80 degrees), put backs, slides, the park's levels
   reached and the coins at 1, 2 and 3 minutes.

   It says whether the loan is worse for a newcomer than the starter, on
   the table's own numbers, and compares the coins with the second car's
   price. Known answer: the loan with its grip upgrade's steps thrown
   away and its rear's grip halved (a car built to spin) reads as worse
   than the loan on spins and contacts.

   node game/test/newplay/loan.js [--runs 10] [--seconds 180] [--only touch|keys] [--cars loan,starter,known,loanfirst,car:<id>:<steps>] [--query extra]
   writes review/newplay/loan[-<only>][-<cars>].json */
import path from 'node:path';
import * as R from '../feel/lib.js';
import * as N from './lib.js';
import { makeParkThumbs } from './parkthumbs.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 10), SECONDS = +arg('--seconds', 180), ONLY = arg('--only', null), CARS = arg('--cars', 'loan,starter,known').split(','), EXTRA = arg('--query', '');
const INPUTS = [{ name: 'touch', vp: N.PHONE, touch: true }, { name: 'keys', vp: N.DESKTOP, touch: false }].filter(i => !ONLY || i.name === ONLY);
const SEEDS = Array.from({ length: RUNS }, (_, i) => 101 + i);
/* the known answer's car: the loan built to spin */
const SPINNY = 'const T = window.__feel.world.tune; if (T) { T.VEHICLE.MU_REAR = T.VEHICLE.MU_REAR * 0.5; T.ASSIST.SPIN_GAIN = 0; T.ASSIST.ANGLE_PULL = 0; T.ASSIST.DRIFT_HOLD = T.ASSIST.DRIFT_HOLD * 0.3; }';

/* a proposal measured, not shipped: the loan given round 2's starter handling on top (the held button, the kind wall, the kick), as FIRST in tune.js */
const LOAN_FIRST = 'return import("/src/tune.js").then(T => { const W = window.__feel.world.tune; Object.assign(W.VEHICLE, T.FIRST.VEHICLE); Object.assign(W.ASSIST, T.FIRST.ASSIST); });';
const RUNNER = `(function () {
  const makeParkThumbs = (${makeParkThumbs.toString()});
  const KEYS = { left: ['ArrowLeft', 'ArrowLeft'], right: ['ArrowRight', 'ArrowRight'], hb: [' ', 'Space'] };
  const key = (name, down) => { const k = KEYS[name]; window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k[0], code: k[1], bubbles: true })); };
  window.__park = {
    run(seed, o) {
      const L = window.__loop, F = window.__feel, A = L.app, S = L.save;
      F.draw = false;
      if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
      if (o.tweak) new Function(o.tweak)();
      const world = F.world, park = world.ground && world.ground.park ? world.ground.park : A.ground.park;
      const th = makeParkThumbs(park, seed, {});
      let hard = 0, put = 0;
      const orig = world.stepWorld;
      world.stepWorld = function (inp) { orig(inp); if (world.hit && world.hit.hard) hard++; if (world.respawned && world.recovered) put++; };
      const held = { left: 0, right: 0, hb: 0 };
      const m = { contacts: 0, hard: 0, spins: 0, putBack: 0, slides: 0, slideS: 0, speedSum: 0, frames: 0, coins: [], levels: [], maxSpeed: 0, total: 0, touchS: 0 };
      const c0 = S.state.coins, won0 = JSON.stringify(S.state.park.won);
      let lastTouch = false, lastSpin = false, lastDrift = false, wonWas = won0;
      const N = Math.round(o.seconds * 60);
      if (window.__clock === undefined) window.__clock = 1000;
      for (let f = 0; f < N; f++) {
        const ob = L.onboard, step = ob.active && ob.visible() ? ob.state.step : null;
        const b = th.frame(world, { prompt: step });
        for (const k of ['left', 'right', 'hb']) { const want = b[k] ? 1 : 0; if (want === held[k]) continue; held[k] = want; if (o.keys) key(k, !!want); else F.input.touch.press(k, !!want); }
        window.__clock += 1000 / 60;
        F.frame(window.__clock);
        const c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
        if (world.touching && !lastTouch) m.contacts++; lastTouch = !!world.touching; if (world.touching) m.touchS += 1 / 60;
        if (ang > 80 && !lastSpin && c.speed > 2) m.spins++; lastSpin = ang > 80;
        if (c.drifting && !lastDrift) m.slides++; lastDrift = !!c.drifting; if (c.drifting) m.slideS += 1 / 60;
        m.speedSum += c.speed; m.frames++; m.maxSpeed = Math.max(m.maxSpeed, c.speed);
        const wn = JSON.stringify(S.state.park.won);
        if (wn !== wonWas) { const w = S.state.park.won, was = JSON.parse(wonWas); for (const id of Object.keys(w)) for (let lv = (was[id] || 0) + 1; lv <= w[id]; lv++) m.levels.push({ id, lv, t: Math.round(f / 60) }); wonWas = wn; }
        if ((f + 1) % 3600 === 0) m.coins.push(S.state.coins - c0);
        if (A.state !== 'free') return { error: 'left the park: ' + A.state };
      }
      for (const k of Object.keys(held)) if (held[k]) { if (o.keys) key(k, false); else F.input.touch.press(k, false); }
      world.stepWorld = orig;
      m.hard = hard; m.putBack = put; m.total = F.scoring.state.total; m.meanSpeed = +(m.speedSum / m.frames).toFixed(2); delete m.speedSum;
      m.slideS = +m.slideS.toFixed(1); m.touchS = +m.touchS.toFixed(1); m.maxSpeed = +m.maxSpeed.toFixed(1);
      return { seed, car: L.carShown(), P: th.P, log: th.log, m, coinsNow: S.state.coins, won: S.state.park.won };
    },
  };
})();`;

async function sideRuns(car) {
  const env = await R.start();
  const out = {};
  try {
    for (const inp of INPUTS) {
      const runs = [];
      for (const seed of SEEDS) {
        /* a fresh profile for every stranger: the loan needs an empty save to land in the park */
        const q = (car === 'starter' ? 'first=2' : 'first=2&start=park')   // loanfirst: the loan as it lands, with FIRST over it in the page + (EXTRA ? '&' + EXTRA : '');
        const pg = await R.openPage(env, inp.vp, q, { touch: inp.touch });
        if (car === 'starter') await pg.page.evaluate(() => { const L = window.__loop; L.action('park'); L.action('free'); });
        /* another car lent, as car:<id>:<upgrade steps of each>: the loan's numbers changed for this page, then the park entered on loan again */
        if (/^car:/.test(car)) await pg.page.evaluate(async ([id, lv]) => { const T = await import('/src/tune.js'), L = window.__loop, Lo = T.NEWPLAY.LOAN; Lo.car = id; Lo.paint = (await import('/src/garage/roster.js')).carById(id).paint; Lo.up = { power: +lv, grip: +lv, steer: +lv }; Lo.look = {}; L.action('title'); L.startFree({ loan: true }); }, car.split(':').slice(1));
        await pg.page.evaluate(RUNNER);
        if (car === 'loanfirst') await pg.page.evaluate(new Function(LOAN_FIRST));
        const r = await pg.page.evaluate(({ seed, keys, seconds, tweak }) => window.__park.run(seed, { keys, seconds, tweak }), { seed, keys: !inp.touch, seconds: SECONDS, tweak: car === 'known' ? SPINNY : null });
        if (r.error) throw new Error(car + ' ' + inp.name + ' ' + seed + ': ' + r.error);
        r.errors = pg.errors.slice(0, 3);
        runs.push(r);
        await pg.close();
        process.stdout.write('.');
      }
      out[inp.name] = runs;
    }
  } finally { await env.close(); }
  return out;
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const worst = (a, hi = true) => a.length ? (hi ? Math.max(...a) : Math.min(...a)) : null;
function summary(runs) {
  const g = f => runs.map(f);
  return {
    contacts: { median: med(g(r => r.m.contacts)), worst: worst(g(r => r.m.contacts)) },
    hard: { median: med(g(r => r.m.hard)), worst: worst(g(r => r.m.hard)) },
    spins: { median: med(g(r => r.m.spins)), worst: worst(g(r => r.m.spins)) },
    putBack: { median: med(g(r => r.m.putBack)), worst: worst(g(r => r.m.putBack)) },
    levels: { median: med(g(r => r.m.levels.length)), worst: worst(g(r => r.m.levels.length), false) },
    coins3: { median: med(g(r => r.m.coins[r.m.coins.length - 1] || 0)), worst: worst(g(r => r.m.coins[r.m.coins.length - 1] || 0)), least: worst(g(r => r.m.coins[r.m.coins.length - 1] || 0), false) },
    slideS: { median: med(g(r => r.m.slideS)) }, meanSpeed: { median: med(g(r => r.m.meanSpeed)) }, touchS: { median: med(g(r => r.m.touchS)), worst: worst(g(r => r.m.touchS)) },
    withLevel: runs.filter(r => r.m.levels.length > 0).length,
    byLevel: runs.flatMap(r => r.m.levels.map(l => l.id + ' ' + l.lv)).reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {}),
    errors: runs.flatMap(r => r.errors),
  };
}

const res = {};
for (const car of CARS) { process.stdout.write(car + ' '); res[car] = await sideRuns(car); console.log(''); }
const out = { runs: RUNS, seconds: SECONDS, seeds: SEEDS, cars: CARS, summary: {}, res };
const fmtCar = c => c;
const fmt = x => x === null || x === undefined ? '-' : typeof x === 'object' ? (x.median + (x.worst !== undefined ? ' (' + x.worst + ')' : '')) : String(x);
for (const inp of INPUTS) {
  console.log('\n== ' + inp.name + ', ' + RUNS + ' strangers, ' + SECONDS + ' s: median (worst)');
  const S = {};
  for (const car of CARS) S[car] = summary(res[car][inp.name]);
  out.summary[inp.name] = S;
  for (const k of ['contacts', 'hard', 'spins', 'putBack', 'touchS', 'slideS', 'meanSpeed', 'levels', 'coins3', 'withLevel']) console.log('  ' + k.padEnd(12) + CARS.map(c => (c + ' ' + fmt(S[c][k])).padEnd(26)).join(''));
  for (const c of CARS) console.log('  levels ' + c + ': ' + JSON.stringify(S[c].byLevel));
  for (const c of CARS) N.say(S[c].errors.length === 0, inp.name + ' ' + c + ': no page errors (' + (S[c].errors.join(' | ') || 'none') + ')');
  if (S.loan && S.starter) {
    const worse = ['contacts', 'spins', 'hard', 'putBack'].filter(k => S.loan[k].median > S.starter[k].median), fewer = S.loan.levels.median < S.starter.levels.median;
    console.log('  the loan against the starter: ' + (worse.length || fewer ? 'WORSE on ' + [...worse, ...(fewer ? ['levels'] : [])].join(', ') : 'no worse on contacts, spins, hard hits, put backs or levels'));
    out.summary[inp.name].loanWorse = { on: worse, fewerLevels: fewer };
  }
  if (S.loan && S.known) {
    const caught = S.known.spins.median > S.loan.spins.median || S.known.contacts.median > S.loan.contacts.median;
    N.say(caught, inp.name + ' known answer: the loan built to spin reads as worse (spins ' + S.loan.spins.median + ' to ' + S.known.spins.median + ', contacts ' + S.loan.contacts.median + ' to ' + S.known.contacts.median + '): ' + (caught ? 'CAUGHT' : 'MISSED'));
  }
  if (S.loan) console.log('  coins in the first ' + SECONDS + ' s in the loan: median ' + S.loan.coins3.median + ', most ' + S.loan.coins3.worst + ' (the second car, the light hatch, is 2,500)');
}
N.writeJson(path.join(N.dir, 'loan' + (ONLY ? '-' + ONLY : '') + (arg('--cars', null) ? '-' + CARS.join('-') : '') + '.json'), out);
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
