/* THE FRAME COST OF TEN OTHER CARS (briefs/PARK-LIVE.md: "the frame cost of
   ten other cars on the low tier against none", and "Distant cars draw
   with lighter effects so a phone keeps its frame rate. Measure it.").
   The shipped game in the park on the low tier (?tier=low, WebGL 2, the
   tier a phone without WebGPU or with four cores or fewer gets), the
   quality held still (?adapt=0), the player's car standing on the start.
   Three settings, each measured over FRAMES frames:
     none   live on, alone
     near   ten Node players sliding round circles 15 to 40 m ahead of the
            camera, in view
     far    the same ten 150 m to 200 m away
   For each: the game's own work per frame (JavaScript, no drawing: what
   ten cars add to every frame on any device), and with drawing on, the
   draw calls, the triangles and the whole frame here (the sandbox draws
   in software, so that time says little about a phone's GPU; the draw
   calls do). And the effect kits and marks in use: a far car gets none.
   Known answer: the near setting draws more than none (the probe sees the cars).

   node game/test/live/frame.js */
import { startDev, sleep, until, checker } from './lib.js';
import { browser, livePage, runFor } from './page.js';
import { bot } from './bots.js';

const C = checker('frame');
const FRAMES = +(process.env.FRAMES || 300);
const out = {};
const pct = (v, q) => { const s = v.slice().sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(3); };
async function measure(p, label) {
  await runFor(p.page, 1500);
  const js = await p.page.evaluate(n => { const F = window.__feel, out = []; F.draw = false; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); out.push(F.info().frameMs); } return out; }, FRAMES);
  const drawn = await p.page.evaluate(n => { const F = window.__feel, out = []; F.draw = true; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); const I = F.info(); out.push({ ms: I.frameMs, calls: I.drawCalls, tris: I.triangles, st: F.scene.others().stats }); } F.draw = false; return out; }, Math.round(FRAMES / 3));
  const r = {
    jsMs: { p50: pct(js, 0.5), p95: pct(js, 0.95), mean: +(js.reduce((a, b) => a + b, 0) / js.length).toFixed(3) },
    drawCalls: pct(drawn.map(d => d.calls), 0.5), triangles: pct(drawn.map(d => d.tris), 0.5),
    frameMsSoftware: pct(drawn.map(d => d.ms), 0.5),
    others: drawn[drawn.length - 1].st,
  };
  out[label] = r;
  console.log(label, JSON.stringify(r));
  return r;
}

const dev = await startDev(8871, { ROOMS_OPEN: 'true' });
const env = await browser();
const bots = [];
try {
  const p = await livePage(env, dev.origin, { width: 844, height: 390 }, 'live=on&tier=low&adapt=0', { touch: true });
  const tier = await p.page.evaluate(() => window.__feel.scene.info().tier);
  C.check('the low tier', tier === 'low', tier);
  const none = await measure(p, 'none');
  const c0 = await p.page.evaluate(() => { const c = window.__feel.world.car, cam = window.__feel.scene.camera.position; return { x: c.x, z: c.z, yaw: c.yaw, cx: cam.x, cz: cam.z }; });
  const fx = -Math.sin(c0.yaw), fz = -Math.cos(c0.yaw), rx = Math.cos(c0.yaw), rz = -Math.sin(c0.yaw);
  const spot = (fwd, side) => ({ x: c0.x + fx * fwd + rx * side, z: c0.z + fz * fwd + rz * side });
  for (let i = 0; i < 10; i++) { const s = spot(18 + (i % 5) * 6, (i < 5 ? -1 : 1) * (6 + (i % 3) * 3)); bots.push(bot(dev.origin, { name: 'Near ' + (i + 10), circle: { x: s.x, z: s.z, r: 4 + (i % 4), v: 13, phase: i } }).start()); }
  await until(() => bots.every(b => b.live.count === 11), 20000);
  const near = await measure(p, 'near');
  for (const b of bots) b.stop(); bots.length = 0;
  await runFor(p.page, 1500);
  for (let i = 0; i < 10; i++) { const s = spot(160 + (i % 5) * 10, (i < 5 ? -1 : 1) * 60); bots.push(bot(dev.origin, { name: 'Far ' + (i + 10), circle: { x: s.x, z: s.z, r: 6, v: 13, phase: i } }).start()); }
  await until(() => bots.every(b => b.live.count === 11), 20000);
  const far = await measure(p, 'far');
  C.check('known answer: ten near cars are drawn (more draw calls than none)', near.others.drawn === 10 && near.drawCalls > none.drawCalls, { none: none.drawCalls, near: near.drawCalls, drawn: near.others.drawn });
  C.check('near: effect kits lent to no more than the low tier\'s one', near.others.kitted <= 1 && near.others.kits === 1, near.others);
  C.check('far: drawn plain, no kit and no marks', far.others.kitted === 0 && far.others.marking === 0 && far.others.plain === far.others.drawn, far.others);
  C.check('far: fewer draw calls than near', far.drawCalls < near.drawCalls, { near: near.drawCalls, far: far.drawCalls });
  out.added = { jsMsP50: +(near.jsMs.p50 - none.jsMs.p50).toFixed(3), jsMsP95: +(near.jsMs.p95 - none.jsMs.p95).toFixed(3), drawCalls: near.drawCalls - none.drawCalls, triangles: near.triangles - none.triangles, farDrawCalls: far.drawCalls - none.drawCalls };
  console.log('added by ten near cars', JSON.stringify(out.added));
  C.check('ten near cars add under 2 ms of the game\'s own work a frame (median)', out.added.jsMsP50 < 2, out.added);
  C.check('no page errors', p.errors.length === 0, p.errors.slice(0, 3));
} finally { for (const b of bots) b.stop(); await env.browser.close(); await dev.stop(); }
process.exit(C.done(out) ? 0 : 1);
