/* WHY A NEWCOMER MEETS THE WALLS, AND WHAT ?turn=2 DOES ABOUT IT (6
   December 2026, a new play tester: "Turning is pretty bad, I seem to
   always be crashing into walls"). In Node (sim.js): career track 1,
   the scripted strangers on the slider (newplay/slider.js), three laps
   each, the car as a touch player drives it.

   1. Why. For each corner: the speed the tyres turn it at on a held
      steer (the held turn asks for HOLD_GRIP of the front's grip), the
      speed the strangers reach it at, and whether the straight before it
      is long enough to shed the difference on BRAKE. Asserted: without
      the switch they arrive faster than the tyres turn at every corner,
      and a stranger who presses BRAKE before every corner is no better
      off. Known answer: with the held turn's scrub as it was before 6
      December (HOLD_SCRUB 32, PART_FROM 0.3) the walls are a third or
      less.
   2. The switch. The same strangers on the slider alone (steering
      drives), and holding GO as well, without TURN and with it, on
      every career car. Bars: on the slider alone, in the starter, walls
      a lap at most half of the game without it and no worse in any car;
      holding GO, no worse; nobody put back. Known answer: TURN with its
      grip at 1, no cruise and no held slide let go (HOLD_LET) is the game
      without it, number for number.
   3. A slide is the baseline's. slide/hold.js's thumbs and bars on every
      shipped car with TURN over it: a slide kicked on BRAKE lasts as
      long, within 0.05 s (the kick starts on grip, where the tyres
      differ), and nothing spins.
   4. The strong drivers. The ladder's scripted players (rivals/players.js,
      who work the throttle themselves, so the cruise never reaches
      them; their numbers were searched before the career's pace, so
      they meet walls of their own) on track 1 with TURN's grip: none
      slower, none put back, no more walls between them; each one's own
      count is printed.

   node game/test/turn2/walls.js [--n 20] [--json review/turn2/walls.json] */
import fs from 'node:fs';
import path from 'node:path';
import * as S from './sim.js';
import { TUNE, TURN } from '../../src/tune.js';
import { layer, turnLayer } from '../../src/physics/profile.js';
import { createWorld } from '../../src/physics/world.js';
import { createPlayer } from '../../src/rivals/players.js';
import { tunes, THUMBS, hold } from '../slide/hold.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +arg('--n', 20), seeds = Array.from({ length: N }, (_, i) => i + 1);
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const g = S.track(0), out = { n: N, why: {}, walls: {}, slides: {}, strong: {} };
const line = c => c.median + ' (worst ' + c.worst + ', mean ' + c.mean + ')';
const slim = c => ({ median: c.median, worst: c.worst, mean: c.mean, putBack: c.putBack, hard: c.hard, speed: c.speed, lapS: +(c.seconds / 3).toFixed(1) });

/* ---- 1. why ---- */
{
  const t = S.touchCar('starter'), V = t.VEHICLE, grip = V.HOLD_GRIP * V.MU_FRONT * V.GRAVITY;
  const off = S.crowd(g, t, seeds, { noGo: true });
  const L = g.length, cs = g.corners.map((c, i) => {
    const prev = g.corners[(i + g.corners.length - 1) % g.corners.length], straight = ((c.from - prev.to) % L + L) % L;
    const vin = off.runs.flatMap(r => r.corner[i].vIn), turns = Math.sqrt(grip * c.radius), arrive = S.median(vin);
    return { radius: +c.radius.toFixed(0), turnsAt: +turns.toFixed(1), arrive: +arrive.toFixed(1), fastest: +Math.max(...vin).toFixed(1), straightBefore: +straight.toFixed(0), brakeNeeds: +((arrive * arrive - turns * turns) / (2 * V.HANDBRAKE_DECEL)).toFixed(0), hits: off.runs.reduce((a, r) => a + r.corner[i].hit, 0), passes: off.runs.reduce((a, r) => a + r.corner[i].passes, 0) };
  });
  for (const c of cs) console.log('  a ' + c.radius + ' m corner: the tyres turn it at ' + c.turnsAt + ' m/s, the strangers reach it at ' + c.arrive + ' (fastest ' + c.fastest + '); the straight before is ' + c.straightBefore + ' m and BRAKE needs ' + c.brakeNeeds + ' m; walls ' + c.hits + ' in ' + c.passes + ' passes');
  const all = off.runs.reduce((a, r) => a + r.contacts, 0), inC = cs.reduce((a, c) => a + c.hits, 0);
  const held = v => { const R = v * v / grip; return +R.toFixed(0); };
  console.log('  a held steer on grip, the baseline: a ' + held(25) + ' m circle at 25 m/s, ' + held(32) + ' at 32, ' + held(40) + ' at 40; with TURN ' + TURN.VEHICLE.TURN_RADIUS + ' m up to ' + Math.sqrt(TURN.VEHICLE.TURN_GRIP_MAX * grip * TURN.VEHICLE.TURN_RADIUS).toFixed(1) + ' m/s');
  say(cs.every(c => c.arrive > c.turnsAt), 'without the switch the strangers reach every corner of track 1 faster than the tyres turn it (' + cs.map(c => c.arrive + ' against ' + c.turnsAt).join(', ') + ' m/s); ' + inC + ' of their ' + all + ' walls are in the corners');
  const brakes = S.crowd(g, t, seeds, { thumb: th => { th.T.DRIFT_BEFORE = 0; th.P.driftAfter = 0; th.P.unsure = 1; th.T.LIFT_SHARE = 0; th.T.UNSURE_HOLD = [0.6, 1.2]; } }), plain = S.crowd(g, t, seeds, {});
  say(brakes.median > plain.median * 0.7, 'pressing BRAKE for 0.6 to 1.2 s before every corner does not save them: walls a lap ' + line(brakes) + ' against ' + line(plain));
  const old = S.crowd(g, S.touchCar('starter', null, false, { VEHICLE: { HOLD_SCRUB: 32, HOLD_AFTER: 0.15, PART_FROM: 0.3, PART_CRUISE: 27, TURN_LIFT: 0.85 } }), seeds, { autoGo: false });
  say(old.median <= plain.median / 3, 'known answer: with the held turn\'s scrub of 5 December the same strangers meet ' + line(old) + ' a lap: ' + (old.median <= plain.median / 3 ? 'CAUGHT' : 'MISSED'));
  out.why = { corners: cs, sliderOnly: slim(off), holdsGo: slim(plain), brakesEveryCorner: slim(brakes), scrubOf5December: slim(old) };
}

/* ---- 2. the switch ---- */
{
  const cars = [['starter', null], ['hatch', null], ['tourer', null], ['fastback', null], ['driftbuild', null], ['driftbuild', S.FULL]];
  let worse = [];
  for (const [id, up] of cars) {
    const name = id + (up ? ' full' : ''), a = S.touchCar(id, up), b = S.touchCar(id, up, true);
    const r = { offSlider: S.crowd(g, a, seeds, { noGo: true }), onSlider: S.crowd(g, b, seeds, { noGo: true, cruise: true }), offGo: S.crowd(g, a, seeds, {}), onGo: S.crowd(g, b, seeds, {}) };
    out.walls[name] = Object.fromEntries(Object.entries(r).map(([k, c]) => [k, slim(c)]));
    console.log('  ' + name.padEnd(16) + 'the slider alone ' + line(r.offSlider) + ' -> ' + line(r.onSlider) + ', a lap ' + out.walls[name].offSlider.lapS + ' -> ' + out.walls[name].onSlider.lapS + ' s | holding GO ' + line(r.offGo) + ' -> ' + line(r.onGo) + ', a lap ' + out.walls[name].offGo.lapS + ' -> ' + out.walls[name].onGo.lapS + ' s');
    if (r.onSlider.median > r.offSlider.median || r.onGo.median > r.offGo.median || r.onSlider.putBack || r.onGo.putBack) worse.push(name);
  }
  const s = out.walls.starter;
  say(s.onSlider.median <= s.offSlider.median / 2, 'the starter on the slider alone: walls a lap ' + s.offSlider.median + ' (worst ' + s.offSlider.worst + ') without, ' + s.onSlider.median + ' (worst ' + s.onSlider.worst + ') with, at most half');
  say(!worse.length, 'no car is worse with it, on the slider alone or holding GO, and nobody is put back (' + (worse.join(', ') || 'none') + ')');
  const nul = S.crowd(g, layer(S.touchCar('starter', null, true), { VEHICLE: { TURN_GRIP_MAX: 1 }, ASSIST: { HOLD_LET: 0 } }), seeds, { noGo: true }), offc = S.crowd(g, S.touchCar('starter'), seeds, { noGo: true });
  const same = JSON.stringify(nul.runs.map(r => [r.contacts, r.seconds, r.mean])) === JSON.stringify(offc.runs.map(r => [r.contacts, r.seconds, r.mean]));
  say(same, 'known answer: TURN with its grip at 1, no cruise and no held slide let go (HOLD_LET, 1 January 2027) drives every stranger exactly as the game without it (' + nul.median + ' and ' + offc.median + ' a lap): ' + (same ? 'CAUGHT' : 'MISSED'));
}

/* ---- 3. a slide ---- */
{
  const T = tunes(), shipped = Object.keys(T).filter(n => /as shipped/.test(n)), rows = [];
  for (const n of shipped) for (const sp of [20, 30]) for (const tn of ['slider held over, BRAKE held', 'slider half over, BRAKE held']) {
    const a = hold(T[n], THUMBS[tn], { speed: sp }), b = hold(turnLayer(T[n]), THUMBS[tn], { speed: sp });
    rows.push({ car: n, speed: sp, thumb: tn, off: a.live, on: b.live, offHeld: a.held, onHeld: b.held, spun: !!b.spun });
  }
  out.slides = rows;
  const gap = Math.max(...rows.map(r => Math.max(Math.abs(r.off - r.on), Math.abs(r.offHeld - r.onHeld)))), diff = rows.filter(r => Math.abs(r.off - r.on) > 0.05 || Math.abs(r.offHeld - r.onHeld) > 0.05);
  say(!diff.length && !rows.some(r => r.spun), 'a slide held on BRAKE lasts as long with TURN over the car, to ' + gap.toFixed(2) + ' s (bar 0.05), in ' + rows.length + ' cases (' + shipped.length + ' cars, 20 and 30 m/s, the slider over and half over; shortest ' + Math.min(...rows.map(r => r.on)) + ' s)' + (diff.length ? ': differs in ' + JSON.stringify(diff.slice(0, 3)) : ''));
  const ka = hold(turnLayer(layer(T['loan, as shipped'], { VEHICLE: { BRAKE_DRIVES: 0 } })), THUMBS['slider held over, BRAKE held'], { speed: 30 }).live;
  say(ka < 2.5, 'known answer: with BRAKE_DRIVES 0 the loan\'s slide lasts ' + ka + ' s: ' + (ka < 2.5 ? 'CAUGHT' : 'MISSED'));
}

/* ---- 4. the strong drivers ---- */
{
  const lap = (tune, kind) => {
    const world = createWorld(g, { tune }); world.reset();
    const p = createPlayer(g, kind, null, null, { index: 0, car: 'starter' });
    let laps = 0, prev = world.along, t = 0, hits = 0, was = false, put = 0;
    while (laps < 3 && t < 240) { const i = p.input(world); world.stepWorld({ steer: Math.round(i.steer * 1000) / 1000, throttle: Math.round(i.throttle * 100) / 100, brake: Math.round((i.brake || 0) * 100) / 100, handbrake: i.handbrake ? 1 : 0 }); if (world.touching && !was) hits++; was = world.touching; if (world.respawned) put++; t += S.STEP; if (prev - world.along > g.length / 2) laps++; prev = world.along; }
    return { seconds: +t.toFixed(2), walls: hits, putBack: put, laps };
  };
  let bad = [];
  for (const kind of ['grip', 'slide', 'mixed']) {
    const a = lap(S.keysCar('starter'), kind), b = lap(S.keysCar('starter', null, true), kind);
    out.strong[kind] = { off: a, on: b };
    console.log('  the ' + kind + ' player, 3 laps: ' + a.seconds + ' s and ' + a.walls + ' walls without, ' + b.seconds + ' s and ' + b.walls + ' with');
    if (b.laps < 3 || b.putBack > a.putBack || b.seconds > a.seconds * 1.03) bad.push(kind);
  }
  const tot = k => Object.values(out.strong).reduce((x, r) => x + r[k].walls, 0);
  say(!bad.length && tot('on') <= tot('off'), 'the strong scripted players with TURN\'s grip: none slower by 3 per cent, none put back, ' + tot('off') + ' walls between them without and ' + tot('on') + ' with (' + Object.entries(out.strong).map(([k, r]) => k + ' ' + r.off.walls + ' to ' + r.on.walls).join(', ') + ')');
}
if (args.includes('--json')) { const f = arg('--json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(out, null, 1)); }
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
