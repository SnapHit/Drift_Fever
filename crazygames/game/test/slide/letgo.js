/* A HELD SLIDE LETS GO WHEN IT IS STEERED THE OTHER WAY (1 January 2027,
   by the author's word; TURN's HOLD_LET in tune.js, physics/vehicle.js).
   Two of the first three answers to "What would you change?" were
   "Steering", and the one place where the car did not do what the hand
   said was this: BRAKE held, a slide to the right, steering left, and the
   car went on round to the right for as long as both were held. In Node,
   every car as a player drives it in the career, the park's loan and the
   race mode's car:

   1. Steered the other way with BRAKE still down, from 90, 117 and 140
      km/h, 0.6, 1 and 2 s into the slide, either way round, by a key and
      by a thumb at four fifths: the car turns that way inside 0.35 s.
      Known answer: with HOLD_LET 0 it never does in nine of ten.
   2. What a hand does without meaning it holds the slide to the last
      digit as it always did: a light catch (half the steering or less),
      a tap of BRAKE (0.4 s or less) and the catch after it, and steering
      into the slide.
   3. BRAKE held for 15 s and the steering thrown from side to side:
      nothing spins.
   4. Nobody else's car has it: TUNE, every rival's car, Pro.
   5. A GHOST FROM BEFORE IT REPLAYS AS IT WAS DRIVEN, so no player lost
      one: a run recorded with the slide held ends where it ended, to the
      last digit, though the car now lets go; a run recorded since says so
      (letgo), keeps the word through the save, and ends where it ended.
      Known answer: an old run replayed with the word ends somewhere else.

   node game/test/slide/letgo.js */
globalThis.location = { search: '?', href: 'http://x/?' };   // the switches read the address; with none of them on it the game is the one that ships
const { createVehicle, stepVehicle, STEP } = await import('../../src/physics/vehicle.js');
const { createWorld } = await import('../../src/physics/world.js');
const { TUNE, NEWPLAY, PROFILES } = await import('../../src/tune.js');
const { handlingFor, heldOn, letsGo, PADS, EASY, layer } = await import('../../src/physics/profile.js');
const { loanTune } = await import('../../src/park/loan.js');
const { versusTune } = await import('../../src/versus/car.js');
const { carTune } = await import('../../src/garage/roster.js');
const { RIVALS } = await import('../../src/rivals/roster.js');
const { createGhost, compactTape } = await import('../../src/loop/ghost.js');
const { validGhost } = await import('../../src/loop/save.js');
const { trackFor } = await import('../../src/ground/source.js');
const { careerSpec } = await import('../../src/loop/modes.js');
const DEG = Math.PI / 180; let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + s); };

const FULL = { power: 3, grip: 3, steer: 3 }, L = NEWPLAY.LOAN, cars = {};
for (const [id, up] of [['starter'], ['hatch'], ['tourer'], ['fastback'], ['driftbuild'], ['driftbuild', FULL], ['tourer', FULL]]) { cars[id + (up ? ' full' : '')] = handlingFor(id, up, PADS); cars[id + (up ? ' full' : '') + ' on a gamepad'] = handlingFor(id, up, EASY); }
cars['the park\'s loan'] = loanTune(handlingFor(L.car, L.up, PADS, true), L, true); cars['the race mode\'s car'] = versusTune();
const names = Object.keys(cars);

/* a drive by a script of [until s, steer, brake] on a flat plane; the state, and the yaw rate to the right, every step */
function drive(tune, kmh, script, each) {
  const s = createVehicle(0, 0, 0, tune), v = kmh / 3.6; s.wvz = -v; s.speed = v; let t = 0;
  for (const [until, steer, hb] of script) for (; t < until - 1e-9; t += STEP) { stepVehicle(s, { steer, throttle: 1, brake: 0, handbrake: hb }, STEP); if (each) each(t, -s.r / DEG, s); }
  return [s.x, s.z, s.yaw, s.wvx, s.wvz, s.r].join();
}
/* s from the steering changing sides to the car turning that way, or Infinity */
function answers(tune, kmh, held, side, by) { let t0 = Infinity; drive(tune, kmh, [[held, side, 1], [held + 2, -side * by, 1]], (t, r) => { if (t >= held && t0 === Infinity && -r * side > 5) t0 = t - held; }); return t0; }

{ let worst = 0, where = '', never = 0, n = 0; for (const c of names) for (const kmh of [90, 117, 140]) for (const held of [0.6, 1, 2]) for (const side of [1, -1]) for (const by of [1, 0.8]) { const a = answers(cars[c], kmh, held, side, by); n++; if (a > worst) { worst = a; where = c + ' at ' + kmh + ' after ' + held + ' s'; } if (answers(heldOn(cars[c]), kmh, held, side, by) === Infinity) never++; }
  say(worst < 0.35, 'steered the other way with BRAKE down, ' + n + ' slides on ' + names.length + ' cars: the slowest answer ' + worst.toFixed(2) + ' s (' + where + '), bar 0.35');
  say(never >= n * 0.9, 'known answer: with HOLD_LET 0 the car never turns that way in ' + never + ' of ' + n + ' (the rest were still under the kick\'s angle): ' + (never >= n * 0.9 ? 'CAUGHT' : 'MISSED')); }

{ const same = { 'a light catch': [], 'a tap of BRAKE and the catch after it': [], 'steering into it': [] }; for (const c of names) for (const kmh of [90, 117, 140]) { const two = s => drive(cars[c], kmh, s) === drive(heldOn(cars[c]), kmh, s);
    for (const x of [-0.1, -0.3, -0.5]) same['a light catch'].push(two([[1, 1, 1], [3, x, 1], [4, 0, 0]])); for (const tap of [0.1, 0.25, 0.4]) same['a tap of BRAKE and the catch after it'].push(two([[tap, 1, 1], [tap + 0.5, -1, 0], [tap + 1, 0, 0], [tap + 1.3, -1, 1], [tap + 3, 1, 0]])); same['steering into it'].push(two([[2, 0.4, 1], [4, 1, 1], [6, 0.1, 1], [7, 0, 0]])); }
  for (const [k, v] of Object.entries(same)) say(v.every(Boolean), k + ' is as it always was, to the last digit: ' + v.filter(Boolean).length + ' of ' + v.length); }

{ let most = 0, where = ''; for (const c of names) for (const kmh of [90, 140, 200]) for (const every of [0.5, 0.8, 1.3]) { const script = []; for (let k = 0; k * every < 15; k++) script.push([(k + 1) * every, k % 2 ? -1 : 1, 1]); drive(cars[c], kmh, script, (t, r, s) => { const a = Math.abs(s.slip) / DEG; if (s.speed > 6 && a > most) { most = a; where = c + ' at ' + kmh + ', every ' + every + ' s'; } }); }
  say(most < 90, 'BRAKE held for 15 s and the steering thrown from side to side: nothing spins (the most ' + most.toFixed(0) + ' degrees, ' + where + ')'); }

{ const pro = PROFILES.PRO_VARIANTS.map(v => handlingFor('starter', null, { controls: 'pro', variant: v })), others = [TUNE, ...RIVALS.map(r => carTune(r.car, r.up || null)), ...pro].filter(t => t && t.ASSIST && t.ASSIST.HOLD_LET); say(!others.length && letsGo('starter', PADS) && letsGo('hatch', EASY) && !letsGo('starter', { controls: 'pro', variant: PROFILES.PRO_VARIANTS[0] }), 'TUNE, the ' + RIVALS.length + ' rivals\' cars and Pro hold their slides as they always did'); }

{ /* a run on career track 1 by a player who keeps BRAKE down and steers out of his slides: recorded, kept in the save, replayed */
  const track = trackFor(careerSpec(0)), run = tune => { const w = createWorld(track, { tune }), tape = []; w.reset(); const at = (i, s, h) => { const e = tape[tape.length - 1]; if (e && e.s === s && e.h === h) e.n++; else tape.push({ n: 1, s, t: 1, b: 0, h }); w.stepWorld({ steer: s, throttle: 1, brake: 0, handbrake: h }); }; const C = track.centre, L = track.length, dir = m => { const k = i => C[((Math.floor(m / L * C.length) + i) % C.length + C.length) % C.length], a = k(0), b = k(3); return Math.atan2(-(b.x - a.x), -(b.z - a.z)); }; let out = 0;
    for (let i = 0; i < 120 * 45; i++) { const c = w.car, e = Math.atan2(Math.sin(dir(w.along + 14) - c.yaw), Math.cos(dir(w.along + 14) - c.yaw)) / DEG, bend = Math.atan2(Math.sin(dir(w.along + 20) - dir(w.along)), Math.cos(dir(w.along + 20) - dir(w.along))) / DEG; if (Math.abs(bend) > 12 && !out) out = 1; if (out) out++; const held = out > 0 && out < 190, s = held ? (out < 110 ? (bend < 0 ? 1 : -1) : (bend < 0 ? -1 : 1)) : e > 4 ? -1 : e < -4 ? 1 : 0; if (out > 260) out = 0; at(i, s, held ? 1 : 0); } return { tape, hash: w.hash() }; };
  const now = handlingFor('starter', null, PADS), rec = (r, extra) => validGhost(JSON.parse(JSON.stringify({ score: 500, best: 200, car: 'starter', paint: 'cyan', steps: r.tape.reduce((a, e) => a + e.n, 0), hash: r.hash, tape: compactTape(r.tape), when: 1, seconds: 45, gen: 1, controls: 'pads', padsrev: NEWPLAY.PADS.rev, ...extra }))), replay = g => { const h = createGhost(track, g); while (!h.state.done) h.step(); return h.hash(); };
  const before = run(heldOn(now)), since = run(now), old = rec(before), fresh = rec(since, { letgo: 1 });
  say(old && !('letgo' in old) && replay(old) === before.hash, 'a ghost from before replays to the same place, to the last digit, on the car that now lets go');
  say(fresh && fresh.letgo === 1 && replay(fresh) === since.hash, 'a ghost recorded since keeps its word through the save and replays to the same place');
  const wrong = replay({ ...old, letgo: 1 }) !== before.hash; say(wrong, 'known answer: the old ghost driven by the new rule ends somewhere else: ' + (wrong ? 'CAUGHT' : 'MISSED')); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
