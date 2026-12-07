/* THE WAY OUT TO THE CAREER (5 December 2026, by the author's word: "add
   an exit as a physical thing they can drive through to begin their
   career"). A stranger's address as it ships, landed in the park in the
   loan, at 844x390 on touch:
   1. driven west through the arch between its piers, the career's first
      track starts (its countdown, career track 1, the player's own car);
   2. driven the same way 9 m north of the arch, outside its piers, the
      car stays in the park;
   3. through it the other way (east), the car stays in the park; and
      west again, from a save with a star on track 1, the career's next
      track starts (track 2);
   4. its piers are solid: driven at one, the car stops against it;
   and nothing else in the park moves: ?park=1 has no arch, and the line
   through it stays in the park (the known answer).

   node game/test/park2/exit.js   writes review/park2/exit.json */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';
import { PARK2 } from '../../src/park/layout.js';
const AX = PARK2.EXIT.x, AZ = PARK2.EXIT.z;   // the arch; every start below is placed from it

const OUT = path.join(R.root, 'review', 'park2', 'exit.json');
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const DRIVE = ({ x, z, yaw, speed, secs, save }) => {
  const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000;
  if (save) { if (save.star1) L.save.careerResult ? L.save.careerResult(0, 1, 500) : (L.save.state.career['0'] = { stars: 1, best: 500 }); }
  const c = F.world.car; c.x = x; c.z = z; c.yaw = yaw; c.wvx = -Math.sin(yaw) * speed; c.wvz = -Math.cos(yaw) * speed; c.r = 0;
  L.app.exitSide = 0;   // the car was put here, not driven: no side of the arch is known yet
  F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 };
  let t = 0, minGap = Infinity;
  const X = L.app.track.park && L.app.track.park.exit;
  while (t < secs && L.app.state === 'free') { window.__clock += 1000 / 60; F.frame(window.__clock); t += 1 / 60; if (X) for (const p of X.piers) minGap = Math.min(minGap, Math.hypot(F.world.car.x - p.x, F.world.car.z - p.z) - 2); }
  for (let i = 0; i < 3; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
  F.inject = null;
  const spec = L.app.spec || {};
  return { state: L.app.state, mode: spec.mode, index: spec.index, car: L.app.carShown ? L.app.carShown : null, carNow: L.save.state.car, t: +t.toFixed(2), exit: !!X, x: +F.world.car.x.toFixed(1), z: +F.world.car.z.toFixed(1), speed: +F.world.car.speed.toFixed(1), minGap: +minGap.toFixed(2) };
};
const env = await R.start(), out = {};
try {
  const run = async (q, args) => {
    const pg = await R.openPage(env, { width: 844, height: 390 }, q, { touch: true });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const r = await pg.page.evaluate(DRIVE, args);
    r.errors = pg.errors.slice(0, 3);
    await pg.close();
    return r;
  };
  out.through = await run(Q, { x: AX + 25, z: AZ, yaw: Math.PI / 2, speed: 14, secs: 4 });
  out.beside = await run(Q, { x: AX + 25, z: AZ - 16, yaw: Math.PI / 2, speed: 14, secs: 4 });
  out.back = await run(Q, { x: AX - 25, z: AZ, yaw: -Math.PI / 2, speed: 14, secs: 4 });
  out.next = await run(Q, { x: AX + 25, z: AZ, yaw: Math.PI / 2, speed: 14, secs: 4, save: { star1: true } });
  out.pier = await run(Q, { x: AX, z: AZ - 20, yaw: Math.PI, speed: 10, secs: 4 });
  out.known = await run(Q.replace('park=2', 'park=1'), { x: AX + 25, z: AZ, yaw: Math.PI / 2, speed: 14, secs: 4 });
} finally { await env.close(); }
console.log(JSON.stringify(out));
say(out.through.state === 'countdown' && out.through.mode === 'career' && out.through.index === 0, '1. through the arch westward, career track 1 starts (' + out.through.state + ', ' + out.through.mode + ' ' + out.through.index + ', after ' + out.through.t + ' s)');
say(out.beside.state === 'free', '2. 9 m north of it, outside its piers, the car stays in the park (' + out.beside.state + ', at x ' + out.beside.x + ')');
say(out.back.state === 'free', '3. through it eastward, back into the park, the car stays in the park (' + out.back.state + ')');
say(out.next.state === 'countdown' && out.next.mode === 'career' && out.next.index === 1, '3. westward again with a star on track 1, the next career track starts (' + out.next.state + ', ' + out.next.mode + ' ' + out.next.index + ')');
say(out.pier.state === 'free' && out.pier.minGap > -0.6, '4. its north pier is solid: driven south at it, the car meets it and goes round it, its centre never nearer its face than ' + out.pier.minGap + ' m (about the car\'s half length), on at ' + out.pier.speed + ' m/s');
say(!out.known.exit && out.known.state === 'free', 'known answer: ?park=1 has no arch, and the same line stays in the park (' + out.known.state + '): ' + (!out.known.exit && out.known.state === 'free' ? 'CAUGHT' : 'MISSED'));
say(['through', 'beside', 'back', 'next', 'pier', 'known'].every(k => !out[k].errors.length), 'no page errors (' + ['through', 'beside', 'back', 'next', 'pier', 'known'].flatMap(k => out[k].errors).join(' | ') + ')');
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
