/* PARK 2 MEASURE 1, THREE THINGS TO TRY WITHIN FIVE SECONDS
   (briefs/PARK-2.md): from the start, at 390x844, by day and at night,
   at least three of the park's places must be readable within the first
   five seconds. A first visit lands in the loan and ten scripted
   strangers (parkslider.js, on the slider and pedals) drive its first
   five seconds; every frame each place's name (the band of letters on
   its pillar or pole, the beam over a gate or the trap) is projected by
   the game's own camera, and it counts as readable on that frame when
   its middle is on the screen clear of the HUD's top and the pedals
   (between 12 and 80 per cent of the height, 4 and 96 of the width),
   its letters stand at least LETTERS px tall, and it is nearer than
   READ_FOG of the fog's far distance. A place is read once its name has
   been readable for READ_S seconds in a row. Places, not names: both
   gates are the gate challenge, both eight pillars the eight.
   Reported for main's park (no switch) beside it.

   Known answer: the same strangers with the start turned round to face
   the south wall read fewer than three.

   node game/test/park2/sight5.js [--runs 10]   writes review/park2/sight5.json */
import * as R from '../feel/lib.js';
import * as P from './lib.js';
import { makeParkSlider } from './parkslider.js';
import { PARK_LOOK } from '../../src/env/park.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RUNS = +arg('--runs', 10), SEEDS = Array.from({ length: RUNS }, (_, i) => 101 + i);
const K = { LETTERS: 7, READ_FOG: 0.8, READ_S: 0.3, TOP: 0.12, BOTTOM: 0.8, SIDE: 0.04 };
const RUNNER = `(function () {
  const makeParkSlider = (${makeParkSlider.toString()});
  window.__sight = (seed, K, LOOK, turn) => {
    const L = window.__loop, F = window.__feel, A = L.app, world = F.world, park = A.ground.park, cam = F.scene.camera, T = F.scene.THREE;
    F.draw = false;
    if (turn) { world.car.yaw = Math.PI; F.restart && 0; }
    const fog = F.scene.scene.fog, far = fog ? fog.far : 1e9;
    /* every place's name: where its band or beam is, and how tall its letters stand */
    const names = [], band = LOOK.BAND_H * 0.55, beam = LOOK.BEAM[0] * 0.55;
    const of = { donut: 'donut', eight: 'eight', 'gate-a': 'gate', 'gate-b': 'gate', ring: 'ring', trap: 'trap', wall: 'wall', slalom: 'slalom' };
    for (const s of park.solids) if (!s.place.startsWith('gate') && s.place !== 'trap') names.push({ place: of[s.place], x: s.x, y: s.h - LOOK.BAND_H / 2 - 0.25, z: s.z, h: band });
    for (const g of park.gates) names.push({ place: 'gate', x: g.x, y: g.h - LOOK.BEAM[0] / 2, z: g.z, h: beam });
    if (park.trap) names.push({ place: 'trap', x: park.trap.x, y: park.trap.h - LOOK.BEAM[0] / 2, z: park.trap.z, h: beam });
    for (const t of park.wall.tips) names.push({ place: 'wall', x: t.x, y: LOOK.POLE.h - LOOK.BAND_H / 2, z: t.z, h: band });
    { const S = park.slalom; names.push({ place: 'slalom', x: (S.x[0] + S.x[S.n - 1]) / 2, y: LOOK.POLE.h - LOOK.BAND_H / 2, z: S.z - 16, h: band }); }
    const th = makeParkSlider(Object.assign({ bounds: A.ground.bounds }, park), seed, {}), I = F.input.touch, held = { go: 0, hb: 0 };
    const W = window.innerWidth, H = window.innerHeight, v = new T.Vector3(), u = new T.Vector3();
    const run = {}, read = {}, firstAt = {};
    if (window.__clock === undefined) window.__clock = 1000;
    for (let f = 0; f < 300; f++) {
      if (!turn) {
        const ob = L.onboard, step = ob.active && ob.visible() ? ob.state.step : null, b = th.frame(world, { prompt: step });
        if (b.touch) I.slide(b.steer); else I.slide(null);
        for (const k of ['go', 'hb']) { const want = b[k] ? 1 : 0; if (want !== held[k]) { held[k] = want; I.press(k, !!want); } }
      }
      window.__clock += 1000 / 60; F.frame(window.__clock);
      if (turn) { world.car.yaw = Math.PI; }
      cam.updateMatrixWorld();
      const now = {};
      for (const n of names) {
        const d = Math.hypot(n.x - cam.position.x, n.z - cam.position.z);
        if (d > far * K.READ_FOG) continue;
        v.set(n.x, n.y, n.z).project(cam); if (v.z > 1 || v.z < -1) continue;
        const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
        if (sx < W * K.SIDE || sx > W * (1 - K.SIDE) || sy < H * K.TOP || sy > H * K.BOTTOM) continue;
        u.set(n.x, n.y + n.h, n.z).project(cam);
        const tall = Math.abs((-u.y * 0.5 + 0.5) * H - sy) * 2;
        if (tall >= K.LETTERS) now[n.place] = Math.max(now[n.place] || 0, tall);
      }
      for (const p of Object.keys(of).map(k => of[k])) { if (now[p]) { run[p] = (run[p] || 0) + 1 / 60; if (run[p] >= K.READ_S && !read[p]) { read[p] = true; firstAt[p] = +(f / 60).toFixed(2); } } else run[p] = 0; }
    }
    I.slide(null); for (const k of Object.keys(held)) if (held[k]) I.press(k, false);
    return { read: Object.keys(read), firstAt, speed: +(world.car.speed * 3.6).toFixed(0), at: [Math.round(world.car.x), Math.round(world.car.z)] };
  };
})();`;
const env = await R.start(), out = { K, runs: RUNS, res: {} };
for (const [name, q, turn] of [['two', 'park=2', false], ['main', '', false], ['known', 'park=2', true]]) for (const preset of ['dusk', 'night', 'dawn']) {
  const rows = [];
  for (const seed of (turn ? SEEDS.slice(0, 3) : SEEDS)) {
    const pg = await R.openPage(env, R.PORTRAIT, 'first=2&pads=2&map=1&start=park&preset=' + preset + (q ? '&' + q : ''), { touch: true });
    await pg.page.evaluate(RUNNER);
    const r = await pg.page.evaluate(([seed, K, LOOK, turn]) => window.__sight(seed, K, LOOK, turn), [seed, K, PARK_LOOK, turn]);
    r.errors = pg.errors.slice(0, 2); rows.push(r); await pg.close(); process.stdout.write('.');
  }
  const counts = rows.map(r => r.read.length), least = Math.min(...counts);
  out.res[name + '-' + preset] = { least, counts, rows };
  console.log('\n' + name + ' ' + preset + ': places read in the first 5 s, least ' + least + ', each ' + JSON.stringify(counts) + '; e.g. ' + JSON.stringify(rows[0].read) + ' first at ' + JSON.stringify(rows[0].firstAt));
  if (name === 'two') P.say(least >= 3, 'the park twice the size at ' + preset + ': every stranger reads at least three places in the first five seconds (least ' + least + ')');
  if (name === 'known') P.say(least < 3, 'known answer, ' + preset + ': the start turned round to face the south wall reads fewer than three (' + least + '): ' + (least < 3 ? 'CAUGHT' : 'MISSED'));
  P.say(rows.every(r => !r.errors.length), name + ' ' + preset + ': no page errors');
}
await env.close();
P.writeJson('sight5.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
