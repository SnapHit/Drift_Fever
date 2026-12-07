/* THE TURN'S SWITCH IN THE PAGE (?turn=2, src/turn.js). The game as it
   ships on a phone, career track 1 in the starter from an empty save,
   without the switch and with it:
   - without, the car's handling carries no TURN_RADIUS, the starter's
     ghost revision is FIRST.rev, and a thumb resting on the slider for
     9 s has the car past 36 m/s;
   - with, the handling carries TURN's numbers, the revision is a
     thousand on, the same thumb settles the car under 33.5 m/s, and GO
     held then takes it past 36 as it always did.
   Each side is the other's known answer: every line is asserted both
   ways, so a switch that did nothing, or one that leaked, fails.
   Then ten scripted strangers on a keyboard on Easy (first/thumbs.js,
   who never hold W), a first run of track 1 each, on both: reported, and
   the bar is that the switch is no worse on walls a lap or stars.

   node game/test/turn2/page.js [--runs 10]   writes review/turn2/page.json */
import path from 'node:path';
import * as F from '../first/lib.js';
import * as R from '../feel/lib.js';
import { clunk, summarise } from '../first/measure.js';
import { FIRST, TURN } from '../../src/tune.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 10);
const SHIPPED = 'start=title&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const FACTS = `(async function () {
  const L = window.__loop, F = window.__feel, A = L.app, I = F.input.touch;
  const roster = await import('/src/garage/roster.js'), turn = await import('/src/turn.js');
  F.draw = false; I.show();
  document.querySelector('#screens.on [data-action="first"]').click();
  if (window.__clock === undefined) window.__clock = 1000;
  const frames = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  for (let i = 0; i < 600 && A.state !== 'drive'; i++) frames(1);
  if (A.state !== 'drive') return { error: 'no run: ' + A.state };
  const V = F.world.tune.VEHICLE, car = F.world.car, rec = F.input.record;
  /* a straight road is not 9 s long: hold the car on a line, the physics' own step still does the driving */
  const hold = n => { let top = 0, tSum = 0; for (let i = 0; i < n; i++) { frames(1); const v = car.speed; car.x = 0; car.z = 0; car.yaw = 0; car.wvx = 0; car.wvz = -v; car.r = 0; F.world.locate(true); top = Math.max(top, v); tSum += rec.throttle; } return { speed: +car.speed.toFixed(2), top: +top.toFixed(2), throttle: +(tSum / n).toFixed(3) }; };
  I.slide(0);
  const resting = hold(540), restingLast = hold(60);
  I.press('go', true);
  const withGo = hold(240);
  I.press('go', false); I.slide(null);
  return { on: turn.TURN_ON, radius: V.TURN_RADIUS === undefined ? null : V.TURN_RADIUS, gripMax: V.TURN_GRIP_MAX === undefined ? null : V.TURN_GRIP_MAX, rev: roster.carRev('starter', L.profile()), profile: L.profile().controls, resting, restingLast, withGo };
})()`;

const out = { runs: RUNS, facts: {}, keys: {} };
const env = await R.start();
try {
  for (const side of ['off', 'on']) {
    const q = SHIPPED + (side === 'on' ? '&turn=2' : '&turn=1');
    const pg = await R.openPage(env, F.PHONE, q, { touch: true });
    const f = await pg.page.evaluate(FACTS);
    if (f.error) throw new Error(side + ': ' + f.error);
    f.errors = pg.errors.slice(0, 3); out.facts[side] = f; await pg.close();
    console.log(side + ': ' + JSON.stringify(f));
    const kp = await R.openPage(env, F.DESKTOP, 'first=2' + (side === 'on' ? '&turn=2' : '&turn=1'), {});
    await kp.page.evaluate(F.RUNNER);
    const runs = [];
    for (let seed = 1; seed <= RUNS; seed++) {
      await kp.page.evaluate(() => { const L = window.__loop; try { localStorage.clear(); } catch (e) { /* none */ } L.save.reset(); L.action('title'); });
      const r = await kp.page.evaluate(seed => window.__first.run(seed, { keys: true }), seed);
      if (r.error) throw new Error(side + ' keys seed ' + seed + ': ' + r.error);
      runs.push({ seed, profile: r.profile, ...clunk(r, F.COLS) }); process.stdout.write('.');
    }
    out.keys[side] = { summary: summarise(runs), errors: kp.errors.slice(0, 3), runs }; await kp.close(); console.log('');
  }
} finally { await env.close(); }
const a = out.facts.off, b = out.facts.on, cruise = TURN.CRUISE.SPEED + TURN.CRUISE.BAND;
F.say(!a.errors.length && !b.errors.length, 'no page errors on either side');
F.say(a.on === false && b.on === true, 'the switch is off with ?turn=1 and on with ?turn=2');
F.say(a.profile === 'pads' && b.profile === 'pads', 'both driven on the slider and pedals');
F.say(a.radius === null && a.gripMax === null, 'without it the car carries no TURN_RADIUS (' + a.radius + ')');
F.say(b.radius === TURN.VEHICLE.TURN_RADIUS && b.gripMax === TURN.VEHICLE.TURN_GRIP_MAX, 'with it the car carries TURN_RADIUS ' + b.radius + ' and TURN_GRIP_MAX ' + b.gripMax);
F.say(a.rev === FIRST.rev && b.rev === FIRST.rev + 1000 * TURN.rev, 'the starter\'s ghost revision: ' + a.rev + ' without, ' + b.rev + ' with');
F.say(a.restingLast.speed > 36, 'without it a thumb resting on the slider for 9 s has the car at ' + a.restingLast.speed + ' m/s');
F.say(b.resting.top < cruise + 0.5 && b.restingLast.top < cruise + 0.5 && b.restingLast.speed > TURN.CRUISE.SPEED, 'with it the same thumb settles the car at ' + b.restingLast.speed + ' m/s, never over ' + b.resting.top + ' (the cruise eases out by ' + cruise + ')');
F.say(a.withGo.speed > 36 && b.withGo.speed > 36 && b.withGo.speed > b.restingLast.speed + 10, 'GO held is the whole throttle on both: ' + a.withGo.speed + ' and ' + b.withGo.speed + ' m/s after 4 s');
const fmt = x => x && typeof x === 'object' ? x.median + ' (' + x.worst + ')' : String(x);
const ka = out.keys.off.summary, kb = out.keys.on.summary;
console.log('keys on Easy, ' + RUNS + ' strangers, median (worst): walls a lap ' + fmt(ka.contactsPerLap) + ' without, ' + fmt(kb.contactsPerLap) + ' with; a star in ' + ka.withStar + ' and ' + kb.withStar + '; score ' + fmt(ka.score) + ' and ' + fmt(kb.score) + '; seconds ' + fmt(ka.seconds) + ' and ' + fmt(kb.seconds) + '; put backs ' + fmt(ka.putBack) + ' and ' + fmt(kb.putBack));
F.say(!out.keys.off.errors.length && !out.keys.on.errors.length && ka.finished === RUNS && kb.finished === RUNS, 'keys: every stranger finished on both, no page errors');
F.say(kb.contactsPerLap.median <= ka.contactsPerLap.median && kb.withStar >= ka.withStar, 'keys: the switch is no worse on walls a lap (' + ka.contactsPerLap.median + ' to ' + kb.contactsPerLap.median + ') or stars (' + ka.withStar + ' to ' + kb.withStar + ')');
F.writeJson(path.join(R.root, 'review', 'turn2', 'page.json'), out);
console.log(F.failed() ? F.failed() + ' failed' : 'all passed');
process.exit(F.failed() ? 1 : 0);
