/* THE SHAKE AT SPEED (the author, 30 November 2026: "I want to get rid
   of the shaking when the car gets fast"). The chase camera added a
   rumble to its look target above RUMBLE_FROM, SPEED_RUMBLE metres per
   m/s at SHAKE_HZ, so the faster the car, the harder the picture
   shook: with the loan at 282 km/h, about 0.58 m at 23 Hz on a look
   target 7 m ahead in portrait. In Node, the camera alone (camera/
   chase.js, pure arithmetic) with the cover look's numbers in place,
   fed a car driving dead straight at a steady speed for 2 s at 60
   frames a second, portrait and landscape: how far its aim swings,
   peak to peak in degrees, and its largest change in one frame.

   Pass: at every speed up to 80 m/s the aim swings under 0.05 degrees
   either way (a straight drive's picture is still). Known answer:
   SPEED_RUMBLE put back to 0.012 swings more than a degree at the
   loan's top speed, caught.

   node game/test/camera/speed-shake.js */
import { TUNE } from '../../src/tune.js';
import { createChaseCamera } from '../../src/camera/chase.js';

Object.assign(TUNE.CAMERA, TUNE.CAMERA.LOOK || {});   // the look is the default on the web; in Node it is off, so put its camera in place
const DEG = 180 / Math.PI;
function measure(speed, aspect) {
  const cam = createChaseCamera(), dt = 1 / 60;
  let x = 0, yaws = [], pitches = [];
  for (let i = 0; i < 180; i++) {
    x += speed * dt;
    const pose = { x: 0, y: 0, z: -x, yaw: 0, slip: 0, speed, boost: 0 };
    cam.update(pose, dt, null, aspect);
    const s = cam.state;
    if (i >= 60) {
      const dx = s.tx - s.px, dy = s.ty - s.py, dz = s.tz - s.pz;
      yaws.push(Math.atan2(dx, -dz) * DEG); pitches.push(Math.atan2(dy, Math.hypot(dx, dz)) * DEG);
    }
  }
  const pp = a => Math.max(...a) - Math.min(...a);
  let step = 0; for (let i = 1; i < yaws.length; i++) step = Math.max(step, Math.abs(yaws[i] - yaws[i - 1]), Math.abs(pitches[i] - pitches[i - 1]));
  return { yaw: +pp(yaws).toFixed(3), pitch: +pp(pitches).toFixed(3), step: +step.toFixed(3) };
}
const run = () => { const o = {}; for (const v of [20, 40, 60, 78]) for (const [n, a] of [['portrait', 390 / 844], ['landscape', 16 / 9]]) o[v + ' m/s ' + n] = measure(v, a); return o; };

let fails = 0;
const say = (ok, msg) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const now = run();
console.table(now);
const worst = Math.max(...Object.values(now).map(r => Math.max(r.yaw, r.pitch)));
say(worst < 0.1, 'a straight drive at up to 78 m/s (281 km/h): the aim swings at most ' + worst + ' degrees peak to peak');
const was = TUNE.CAMERA.SPEED_RUMBLE; TUNE.CAMERA.SPEED_RUMBLE = 0.012;
const old = run(); TUNE.CAMERA.SPEED_RUMBLE = was;
const k = old['78 m/s portrait'];
say(Math.max(k.yaw, k.pitch) > 1, 'known answer: the rumble put back (SPEED_RUMBLE 0.012) swings the aim ' + k.yaw + ' degrees across and ' + k.pitch + ' up and down at 78 m/s in portrait (60 m/s, the loan before today: ' + old['60 m/s portrait'].yaw + '): ' + (Math.max(k.yaw, k.pitch) > 1 ? 'CAUGHT' : 'MISSED'));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
