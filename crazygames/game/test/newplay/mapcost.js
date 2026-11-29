/* THE MAP'S COST (briefs/NEW-PLAYER.md priority 2): its own work per
   frame on the low tier, on WebGL 2 and on WebGPU (webgpu/lib.js), in a
   run of career track 1 driven by the scripted drifter, drawn: the time
   the map's update takes each frame (ui/map.js counts it), and beside it
   the game's whole frame work with and without ?map=1, the page and the
   software GPU pinned to their own cores (first/lib.js pin). The sandbox
   draws in software, so the whole frame's time means little; the map's
   own is plain JavaScript and 2D canvas work and means more.
   And the map read back from the picture on each backend: the player's
   arrow where the car is, the road drawn.
   Bar: the map's own work at most BAR ms a frame. Known answer: half a
   millisecond added to the map's update reads over the bar.

   node game/test/newplay/mapcost.js [--frames 300]   writes review/newplay/mapcost.json */
import path from 'node:path';
import * as R from '../feel/lib.js';
import * as W from '../webgpu/lib.js';
import * as F from '../first/lib.js';
import * as N from './lib.js';

const args = process.argv.slice(2), FRAMES = +(args.includes('--frames') ? args[args.indexOf('--frames') + 1] : 300);
const BUSY = "const c = document.querySelector('#map .marks').getContext('2d'), clear = c.clearRect.bind(c); c.clearRect = (...a) => { const t = performance.now(); while (performance.now() - t < 0.5) {} return clear(...a); };";   // the known answer: half a millisecond more work inside the map's update (in its marks canvas' clearRect)
const BAR = 0.25;   // ms of the map's own work a frame at most: one and a half per cent of a 60 fps frame

async function measure(backend, map, tweak) {
  for (let attempt = 0; ; attempt++) {
    const env = backend === 'webgpu' ? await W.start() : await R.start();
    try {
      const q = 'tier=low&first=2' + (map ? '&map=1' : '');
      const pg = backend === 'webgpu' ? await W.open(env, N.PHONE, q, { timeout: 90000 }) : await R.openPage(env, N.PHONE, q);
      const pinned = F.pin();
      const r = await pg.page.evaluate(async ({ n, tweak }) => {
        const L = window.__loop, Fe = window.__feel;
        try { localStorage.clear(); } catch (e) { /* none */ }
        L.save.reset(); L.save.setOnboarded(); L.action('title'); L.action('play-career', '0'); L.skipCountdown();
        if (tweak) new Function(tweak)();
        Fe.draw = true; Fe.setDriver({ drift: '*' });
        window.__clock = window.__clock || 1000;
        const step = async () => { window.__clock += 1000 / 60; Fe.frame(window.__clock); const d = window.__gpuCanvas && window.__gpuCanvas.device(); if (d) await d.queue.onSubmittedWorkDone(); };
        for (let i = 0; i < 120; i++) await step();
        const m0 = L.map ? { ...L.map.stats } : null, work = [];
        for (let i = 0; i < n; i++) { await step(); work.push(Fe.info().frameMs); }
        const m1 = L.map ? { ...L.map.stats } : null;
        work.sort((a, b) => a - b);
        return { backend: Fe.scene.info().backend, tier: Fe.scene.info().tier, state: L.app.state, workMedian: work[Math.floor(n / 2)], workP95: work[Math.floor(n * 0.95)], map: m1 ? { frames: m1.frames - m0.frames, msPerFrame: (m1.ms - m0.ms) / Math.max(1, m1.frames - m0.frames) } : null };
      }, { n: FRAMES, tweak: tweak || null });
      /* the map read back from the picture on this backend: the player's white arrow where the map says the car is */
      let seen = null;
      if (map) {
        const box = await pg.page.evaluate(() => { const r = document.getElementById('map').getBoundingClientRect(), F = window.__feel; return { x: Math.floor(r.left), y: Math.floor(r.top), width: Math.ceil(r.width), height: Math.ceil(r.height), want: window.__loop.map.toPage(F.pose.x, F.pose.z) }; });
        const png = (await pg.page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height } })).toString('base64');
        seen = await pg.page.evaluate(async ({ png, box }) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
          const c = document.createElement('canvas'); c.width = box.width; c.height = box.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, box.width, box.height).data; let sx = 0, sy = 0, n = 0, road = 0;
          for (let y = 0; y < box.height; y++) for (let i = 0; i < box.width; i++) { const o = (y * box.width + i) * 4; if (d[o] >= 245 && d[o + 1] >= 245 && d[o + 2] >= 245) { sx += i; sy += y; n++; } else if (d[o] > 120 && Math.abs(d[o] - d[o + 2]) < 40) road++; }
          return n ? { off: Math.hypot(box.x + sx / n - box.want.x, box.y + sy / n - box.want.y), n, road } : { off: Infinity, n: 0, road };
        }, { png, box });
      }
      await pg.close();
      return { ...r, pinned, seen };
    } catch (e) {
      if (attempt >= 2) throw e;
      console.log('(' + backend + ': again, ' + String(e.message || e).slice(0, 80) + ')');
    } finally { await env.close(); }
  }
}

const out = {};
for (const backend of ['webgl2', 'webgpu']) {
  const off = await measure(backend, false), on = await measure(backend, true), busy = await measure(backend, true, BUSY);
  out[backend] = { off, on, busy };
  N.say(on.backend === backend && on.tier === 'low' && on.state === 'drive' && on.map && on.map.frames === FRAMES, backend + ': the map drawn every frame of a run on the low tier (' + on.backend + ', ' + on.tier + ', ' + (on.map ? on.map.frames : 0) + ' of ' + FRAMES + ' frames)');
  console.log('  ' + backend + ': the map\'s own work ' + on.map.msPerFrame.toFixed(3) + ' ms a frame; the frame\'s work ' + on.workMedian.toFixed(2) + ' ms median (p95 ' + on.workP95.toFixed(2) + ') with it, ' + off.workMedian.toFixed(2) + ' (p95 ' + off.workP95.toFixed(2) + ') without; ' + on.pinned);
  N.say(on.seen && on.seen.off <= 5 && on.seen.road > 50, backend + ': the map read back from the picture: the arrow ' + (on.seen ? on.seen.off.toFixed(1) : '-') + ' px from the car\'s place (' + (on.seen ? on.seen.n : 0) + ' white pixels), the road drawn (' + (on.seen ? on.seen.road : 0) + ' pale pixels)');
  N.say(on.map.msPerFrame <= BAR, backend + ': the map\'s own work ' + on.map.msPerFrame.toFixed(3) + ' ms a frame (bar ' + BAR + ')');
  N.say(busy.map.msPerFrame > BAR, 'known answer, ' + backend + ': half a millisecond more in the map\'s update reads over the bar (' + busy.map.msPerFrame.toFixed(3) + ' ms): ' + (busy.map.msPerFrame > BAR ? 'CAUGHT' : 'MISSED'));
}
N.writeJson(path.join(N.dir, 'mapcost.json'), out);
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
