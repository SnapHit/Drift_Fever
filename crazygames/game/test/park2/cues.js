/* THE PARK'S CUES, SEEN (5 December 2026, by the author's word: "the
   player is missing any visual clues about what they should do ... add
   those cues as in game messages rather than pop-ups ... the same kind
   of cues" as the names on the pillars; and "an exit as a physical thing
   they can drive through to begin their career"). A stranger's address,
   as it ships, landed in the park: the view from the start, from the
   open floor east of the way out looking at it, and coming up to the
   donut pillar. Pictures for an eye, and what the scene says it built:
   a second line on every place's band and beam, the practice lines on
   the ground, the arch's beam and its paint.

   node game/test/park2/cues.js [--sizes 844x390,390x844,1280x720] [--preset dusk]   writes review/park2/cues/ */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const SIZES = arg('--sizes', '844x390,390x844,1280x720').split(',').map(s => { const [width, height] = s.split('x').map(Number); return { width, height }; });
const PRESET = arg('--preset', 'dusk');
const OUT = process.env.CUES_OUT ? path.resolve(process.env.CUES_OUT) : path.join(R.root, 'review', 'park2', 'cues');   // CUES_OUT: another folder (the Chinese pictures, LANG_QUERY=lang=zh, go to review/zh/cues)
fs.mkdirSync(OUT, { recursive: true });
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&preset=' + PRESET;
/* poses: where the car stands for each picture (yaw 0 faces -z, north; pi/2 faces -x, west) */
const POSES = { start: null, exit: { x: -38, z: 86, yaw: Math.PI / 2 }, donut: { x: -32, z: 26, yaw: 0 }, slalom: { x: 30, z: -200, yaw: -Math.PI / 2 }, edge: { x: -350, z: -60, yaw: Math.PI * 0.62 } };   // edge (8 December 2026): the outer wall in red and white, from the open floor near the west side   // slalom (8 December 2026): coming up to the cone line from the west, its arrows weaving ahead

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const env = await R.start();
try {
  for (const vp of SIZES) {
    const pg = await R.openPage(env, vp, Q, { touch: true }), page = pg.page, tag = vp.width + 'x' + vp.height;
    await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    for (const [name, pose] of Object.entries(POSES)) {
      if (name !== 'start' && vp.width < vp.height) continue;   // upright: the start alone
      await page.evaluate(pose => {
        const F = window.__feel; F.draw = true; window.__clock = window.__clock || 1000;
        if (pose) { const c = F.world.car; c.x = pose.x; c.z = pose.z; c.yaw = pose.yaw; c.wvx = 0; c.wvz = 0; c.r = 0; }
        for (let i = 0; i < 90; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
      }, pose);
      await page.screenshot({ path: path.join(OUT, tag + '-' + name + '-' + PRESET + '.png'), timeout: 240000 });
    }
    if (vp === SIZES[0]) {
      const built = await page.evaluate(() => {
        const sc = window.__feel.scene, park = sc.park(), g = park.group, names = {};
        g.traverse(o => { names[o.name] = (names[o.name] || 0) + 1; });
        const G = window.__loop.app.track.park;
        return { names, info: park.info, exit: G.exit, brakeWord: G.brakeWord || null };
      });
      console.log(JSON.stringify(built));
      say(!!built.exit && built.names['park:beam'] >= 4, 'the way out stands: an arch with its beam (' + (built.names['park:beam'] || 0) + ' beams in all: two gates, the trap, the way out)');
      say(built.info.plates >= 3, 'the practice lines and CAREER are on the ground (' + built.info.plates + ' plates)');
      say(built.info.bands >= 10, 'every place carries its name and what to do there (' + built.info.bands + ' bands and beams)');
    }
    say(!pg.errors.length, tag + ': no page errors (' + pg.errors.slice(0, 3).join(' | ') + ')');
    await pg.close();
  }
} finally { await env.close(); }
console.log('pictures in review/park2/cues/');
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
