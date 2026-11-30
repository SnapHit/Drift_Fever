/* PARK 2 RULE 3, THE PARK'S COST (briefs/PARK-2.md): the game's own work
   a frame (the frame function: the physics, the scene's update and the
   submission to the GPU; not the GPU's own time), draw calls and
   triangles, in the park as a first visit lands in it (the loan, the
   slider and pedals, the map), with ?park=2 against main's park (the
   same build without the switch, which is main's to the bit:
   layout.js, park/same.js), the car sliding round in a circle from the
   start with the same inputs on both sides, at dusk and at night. As
   game/test/look/cost.js measures: each frame stepped on its own with
   the GPU idle before it, at 320x180, the page and the GPU process
   pinned to their own cores, each side in ROUNDS browsers in turn and
   their frames pooled. The low tier must stay within 10 per cent of
   main's park on WebGL 2 and on WebGPU; the high tier at night is
   reported.
   Known answer: 500 extra meshes added to the park twice the size are
   caught, in draw calls and in work.

   node game/test/park2/cost.js [--backend webgl2|webgpu] [--frames 150] [--rounds 2] [--tiers low,high] [--presets dusk,night]   writes review/park2/cost-<backend>.json */
import * as R from '../feel/lib.js';
import * as W from '../webgpu/lib.js';
import { pin } from '../first/lib.js';
import * as P from './lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const FRAMES = +arg('--frames', 150), ROUNDS = +arg('--rounds', 2), backend = arg('--backend', 'webgl2'), tiers = arg('--tiers', 'low,high').split(','), presets = arg('--presets', 'dusk,night').split(',');
const VP = { width: 320, height: 180 }, LIMIT = 0.10;
const med = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const p90 = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * 0.9))] : 0; };
const STEP = page => page.evaluate(async () => {
  const F = window.__feel, Rn = F.scene.renderer, gpu = window.__gpuCanvas && window.__gpuCanvas.device();
  if (gpu) await gpu.queue.onSubmittedWorkDone(); else if (Rn.backend && Rn.backend.gl) Rn.backend.gl.finish();
  window.__clock = (window.__clock === undefined ? 1000 : window.__clock) + 1000 / 60;
  F.frame(window.__clock);
  const i2 = F.scene.info(); return { dc: i2.drawCalls, tri: i2.triangles, ms: F.info().frameMs, phys: F.info().physMs, submit: i2.submitMs };
});
let pinned = null;
async function once(env, tier, preset, two, extra) {
  const q = 'tier=' + tier + '&adapt=0&first=2&pads=2&map=1&start=park&controls=easy&preset=' + preset + (two ? '&park=2' : '');
  const pg = backend === 'webgpu' ? await W.open(env, VP, q, { timeout: 60000 }) : await R.openPage(env, VP, q, { touch: true });
  const got = await pg.page.evaluate(() => window.__feel.scene.info().backend);
  if (got !== backend) throw new Error('asked for ' + backend + ', the page drew with ' + got);
  const st = await pg.page.evaluate(() => window.__loop.app.state);
  if (st !== 'free') throw new Error('not in the park: ' + st);
  if (extra) await pg.page.evaluate(n => { const S = window.__feel.scene, T = S.THREE, g = new T.BoxGeometry(0.3, 0.3, 0.3); for (let k = 0; k < n; k++) { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xff00ff })); m.frustumCulled = false; m.position.set((k % 25) * 0.5, 50 + Math.floor(k / 25) * 0.5, 0); S.scene.add(m); } }, extra);
  /* the same inputs on both sides: GO, then a slide held round to the right */
  await pg.page.evaluate(() => { const F = window.__feel; F.draw = false; F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; for (let i = 0; i < 70; i++) { window.__clock = (window.__clock === undefined ? 1000 : window.__clock) + 1000 / 60; if (i === 40) F.inject = { steer: 0.7, throttle: 1, brake: 0, handbrake: 1 }; F.frame(window.__clock); } F.draw = true; });
  pinned = pin();
  const f = [];
  for (let i = 0; i < FRAMES; i++) f.push(await STEP(pg.page));
  const slid = await pg.page.evaluate(() => Math.abs(window.__feel.world.car.slip) * 57.3);
  await pg.close();
  return { frames: f.slice(10), slid };
}
async function run(tier, preset, two, extra) {
  for (let attempt = 0; ; attempt++) {
    const env = backend === 'webgpu' ? await W.start() : await R.start();
    try { const r = await once(env, tier, preset, two, extra); await env.close(); return r; }
    catch (e) { await env.close().catch(() => {}); if (attempt >= 3) throw e; console.log('(run again after: ' + String(e.message || e).split('\n')[0] + ')'); }
  }
}
const sum = t => ({ frames: t.length, drawCalls: med(t.map(x => x.dc)), triangles: med(t.map(x => x.tri)), workMs: +med(t.map(x => x.ms)).toFixed(2), workP90: +p90(t.map(x => x.ms)).toFixed(2), physMs: +med(t.map(x => x.phys)).toFixed(2), submitMs: +med(t.map(x => x.submit)).toFixed(2) });
const within = (a, b) => a <= b * (1 + LIMIT);
const out = { backend, frames: FRAMES, rounds: ROUNDS, size: '320x180', res: {} };
for (const tier of tiers) for (const preset of (tier === 'high' ? ['night'] : presets)) {
  const pool = { main: [], two: [] }, each = { main: [], two: [] }, slid = [];
  for (let k = 0; k < ROUNDS; k++) for (const side of ['main', 'two']) { const r = await run(tier, preset, side === 'two'); pool[side].push(...r.frames); each[side].push(sum(r.frames).workMs); slid.push(+r.slid.toFixed(0)); }
  const m = { ...sum(pool.main), byBrowser: each.main }, t = { ...sum(pool.two), byBrowser: each.two }, ratio = { drawCalls: +(t.drawCalls / m.drawCalls).toFixed(3), triangles: +(t.triangles / m.triangles).toFixed(3), work: +(t.workMs / m.workMs).toFixed(3) };
  out.res[tier + ' ' + preset] = { main: m, two: t, ratio, slidDeg: slid };
  const line = tier + ' tier, ' + preset + ', ' + backend + ': draw calls ' + m.drawCalls + ' to ' + t.drawCalls + ' (x' + ratio.drawCalls + '), triangles ' + m.triangles + ' to ' + t.triangles + ' (x' + ratio.triangles + '), work ' + m.workMs + ' to ' + t.workMs + ' ms (x' + ratio.work + '; p90 ' + m.workP90 + ' and ' + t.workP90 + '; physics ' + m.physMs + ' and ' + t.physMs + '; submitted in ' + m.submitMs + ' and ' + t.submitMs + '; by browser ' + m.byBrowser.join(', ') + ' and ' + t.byBrowser.join(', ') + '; slide at the end ' + slid.join(', ') + ' degrees)';
  if (tier === 'low') P.say(within(t.workMs, m.workMs), line + ': work within 10 per cent'); else console.log('INFO ' + line);
}
if (tiers.includes('low')) {
  const pr = presets.includes('night') ? 'night' : presets[0], m = out.res['low ' + pr].main, ka = sum((await run('low', pr, true, 500)).frames);
  out.known = ka;
  const caught = !within(ka.drawCalls, m.drawCalls) && !within(ka.workMs, m.workMs);
  P.say(caught, 'known answer: the park twice the size with 500 extra meshes draws ' + ka.drawCalls + ' calls against ' + m.drawCalls + ' and works ' + ka.workMs + ' ms against ' + m.workMs + ': ' + (caught ? 'CAUGHT' : 'MISSED'));
}
out.cores = pinned;
P.writeJson('cost-' + backend + '.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
