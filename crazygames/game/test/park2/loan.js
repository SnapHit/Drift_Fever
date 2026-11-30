/* PARK 2 MEASURE 3, THE LOAN FOR A NEWCOMER (briefs/PARK-2.md). Ten
   scripted strangers (parkslider.js: a thumb on the slider, GO and
   BRAKE, as a phone now ships) land in the stunt park from an empty
   save, as a first visit does, and play its first three minutes. Per
   run: wall contacts, hard hits, spins (a slide past 80 degrees), put
   backs, seconds on a wall, levels won and coins at 1, 2 and 3 minutes.
   The same strangers in each of:
     main       main's park and main's loan (no switch)
     two        the park twice the size and the faster loan (?park=2)
     twoslow    the park twice the size, the loan at main's speed (FAST
                taken out in the page): the bigger park's part alone
     starter2   the park twice the size in the starter coupe
     starter    main's park in the starter coupe
   It says whether the faster loan is worse than main's loan on put
   backs or levels.

   node game/test/park2/loan.js [--runs 10] [--seconds 180] [--cars main,two,twoslow,starter2,starter] [--query extra]
   writes review/park2/loan[-<cars>].json */
import * as R from '../feel/lib.js';
import * as P from './lib.js';
import { makeParkSlider } from './parkslider.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 10), SECONDS = +arg('--seconds', 180), CARS = arg('--cars', 'main,two,twoslow,starter2,starter').split(','), EXTRA = arg('--query', '');
const SEEDS = Array.from({ length: RUNS }, (_, i) => 101 + i);
const RUNNER = `(function () {
  const makeParkSlider = (${makeParkSlider.toString()});
  window.__park2 = {
    run(seed, o) {
      const L = window.__loop, F = window.__feel, A = L.app, S = L.save;
      F.draw = false;
      if (A.state !== 'free') return { error: 'not in the park: ' + A.state };
      const world = F.world, park = A.ground.park;
      const th = makeParkSlider(Object.assign({ bounds: A.ground.bounds }, park), seed, {});
      let hard = 0, put = 0;
      const orig = world.stepWorld;
      world.stepWorld = function (inp) { orig(inp); if (world.hit && world.hit.hard) hard++; if (world.respawned && world.recovered) put++; };
      const held = { go: 0, hb: 0 }, I = F.input.touch;
      if (!I.pads) return { error: 'not on the slider and pedals' };
      const m = { contacts: 0, hard: 0, spins: 0, putBack: 0, slides: 0, slideS: 0, speedSum: 0, frames: 0, coins: [], levels: [], maxSpeed: 0, total: 0, touchS: 0 };
      const c0 = S.state.coins, won0 = JSON.stringify(S.state.park.won);
      let lastTouch = false, lastSpin = false, lastDrift = false, wonWas = won0, onSlider = null;
      const N = Math.round(o.seconds * 60);
      if (window.__clock === undefined) window.__clock = 1000;
      for (let f = 0; f < N; f++) {
        const ob = L.onboard, step = ob.active && ob.visible() ? ob.state.step : null;
        const b = th.frame(world, { prompt: step });
        if (b.touch) { I.slide(b.steer); onSlider = true; } else if (onSlider !== false) { I.slide(null); onSlider = false; }
        for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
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
      I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
      world.stepWorld = orig;
      m.hard = hard; m.putBack = put; m.total = F.scoring.state.total; m.meanSpeed = +(m.speedSum / m.frames).toFixed(2); delete m.speedSum;
      m.slideS = +m.slideS.toFixed(1); m.touchS = +m.touchS.toFixed(1); m.maxSpeed = +(m.maxSpeed * 3.6).toFixed(0);
      return { seed, car: L.carShown(), loan: !!L.loan(), P: th.P, log: th.log, m, won: S.state.park.won };
    },
  };
})();`;

const QUERY = { main: 'start=park', two: 'start=park&park=2', twoslow: 'start=park&park=2', starter2: 'start=park&park=2', starter: 'start=park' };
async function sideRuns(car) {
  const env = await R.start(), runs = [];
  try {
    for (const seed of SEEDS) {
      const q = 'first=2&pads=2&map=1&' + QUERY[car] + (EXTRA ? '&' + EXTRA : '');
      const pg = await R.openPage(env, R.PORTRAIT, q, { touch: true });
      if (car === 'twoslow') await pg.page.evaluate(async () => { const T = await import('/src/tune.js'), L = window.__loop; delete T.NEWPLAY.LOAN.FAST; L.action('title'); L.startFree({ loan: true }); });
      if (car === 'starter' || car === 'starter2') await pg.page.evaluate(() => { const L = window.__loop; L.action('title'); L.action('park'); L.action('free'); });
      await pg.page.evaluate(RUNNER);
      const r = await pg.page.evaluate(({ seed, seconds }) => window.__park2.run(seed, { seconds }), { seed, seconds: SECONDS });
      if (r.error) throw new Error(car + ' ' + seed + ': ' + r.error);
      r.errors = pg.errors.slice(0, 3);
      runs.push(r);
      await pg.close();
      process.stdout.write('.');
    }
  } finally { await env.close(); }
  return runs;
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const hi = a => a.length ? Math.max(...a) : null, lo = a => a.length ? Math.min(...a) : null;
function summary(runs) {
  const g = f => runs.map(f), coins = r => r.m.coins[r.m.coins.length - 1] || 0;
  return {
    contacts: { median: med(g(r => r.m.contacts)), worst: hi(g(r => r.m.contacts)) },
    hard: { median: med(g(r => r.m.hard)), worst: hi(g(r => r.m.hard)) },
    spins: { median: med(g(r => r.m.spins)), worst: hi(g(r => r.m.spins)) },
    putBack: { median: med(g(r => r.m.putBack)), worst: hi(g(r => r.m.putBack)) },
    touchS: { median: med(g(r => r.m.touchS)), worst: hi(g(r => r.m.touchS)) },
    meanSpeed: { median: med(g(r => r.m.meanSpeed)) }, maxKmh: { median: med(g(r => r.m.maxSpeed)), worst: hi(g(r => r.m.maxSpeed)) },
    levels: { median: med(g(r => r.m.levels.length)), worst: lo(g(r => r.m.levels.length)) },
    coins3: { median: med(g(coins)), worst: hi(g(coins)), least: lo(g(coins)) },
    byLevel: runs.flatMap(r => r.m.levels.map(l => l.id + ' ' + l.lv)).reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {}),
    loan: runs.filter(r => r.loan).length, car: runs[0] && runs[0].car.id,
    errors: runs.flatMap(r => r.errors),
  };
}
const res = {}, S = {};
for (const car of CARS) { process.stdout.write(car + ' '); res[car] = await sideRuns(car); S[car] = summary(res[car]); console.log(''); }
const fmt = x => x === null || x === undefined ? '-' : typeof x === 'object' ? (x.median + (x.worst !== undefined ? ' (' + x.worst + ')' : '')) : String(x);
console.log('\n== ' + RUNS + ' strangers on the slider and pedals, ' + SECONDS + ' s: median (worst)');
for (const k of ['contacts', 'hard', 'spins', 'putBack', 'touchS', 'meanSpeed', 'maxKmh', 'levels', 'coins3']) console.log('  ' + k.padEnd(10) + CARS.map(c => (c + ' ' + fmt(S[c][k])).padEnd(24)).join(''));
for (const c of CARS) console.log('  levels ' + c + ' (' + S[c].car + ', loan in ' + S[c].loan + '): ' + JSON.stringify(S[c].byLevel));
for (const c of CARS) P.say(S[c].errors.length === 0, c + ': no page errors (' + (S[c].errors.join(' | ') || 'none') + ')');
const out = { runs: RUNS, seconds: SECONDS, seeds: SEEDS, cars: CARS, summary: S, res };
const cmp = (a, b) => { const worse = ['putBack'].filter(k => S[a][k].median > S[b][k].median), fewer = S[a].levels.median < S[b].levels.median; return worse.concat(fewer ? ['levels'] : []); };
if (S.two && S.main) { const w = cmp('two', 'main'); out.twoAgainstMain = w; console.log('  the faster loan in the park twice the size against main\'s loan in main\'s park: ' + (w.length ? 'WORSE on ' + w.join(', ') : 'no worse on put backs or levels')); }
if (S.two && S.twoslow) { const w = cmp('two', 'twoslow'); out.twoAgainstSlow = w; console.log('  the faster loan against main\'s loan, both in the park twice the size: ' + (w.length ? 'WORSE on ' + w.join(', ') : 'no worse on put backs or levels')); }
for (const c of CARS) if (S[c].loan) console.log('  coins in the first ' + SECONDS + ' s, ' + c + ': median ' + S[c].coins3.median + ', most ' + S[c].coins3.worst + ' (the light hatch is 2,500)');
P.writeJson('loan' + (arg('--cars', null) ? '-' + CARS.join('-') : '') + '.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
