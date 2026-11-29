/* PARK 2, WHAT THE PARK'S FIRST FRAME COMPILES ON WEBGPU (briefs/PARK-2.md
   rule 3). The first frame's time on WebGPU in the sandbox spreads by
   half either way from load to load (newplay/instant.js), so this
   counts what a first frame of the park asks of the GPU, which does not
   spread: the render pipelines the device is asked to create (and the
   time those calls take) from the title to the park's first frames,
   main's park against the park twice the size, at dusk and at night, on
   the low and the high tier. A pipeline is a shader built and linked
   for the first time: on a phone the slowest part of a first frame.
   Reported, not a bar: the park twice the size asks for one more than
   main's in each case, and the shaders that differ are the vertex
   coloured, shadowed scenery round the ground (env/'s props, which a
   bigger ground lays out differently), not the park's own pieces, which
   use main's pillar, band and paint materials.
   Known answer: a material of a kind the park does not use (a wireframe
   one) added to its scene is counted.

   node game/test/park2/pipelines.js   writes review/park2/pipelines.json */
import * as W from '../webgpu/lib.js';
import * as P from './lib.js';

const out = {};
async function count(q, extra) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const env = await W.start();
    try {
      const pg = await W.open(env, { width: 390, height: 844 }, 'first=2&pads=2&map=1&start=title&adapt=0&' + q, { timeout: 60000 });
      const r = await pg.page.evaluate(async extra => {
        const L = window.__loop, F = window.__feel, D = GPUDevice.prototype, n = { sync: 0, async: 0, ms: 0, labels: [] };
        for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const o = D[k]; D[k] = function (desc) { const t = performance.now(), v = o.call(this, desc); n.ms += performance.now() - t; n[k.endsWith('Async') ? 'async' : 'sync']++; return v; }; }
        L.action('park'); L.action('free');
        if (extra) { const T = F.scene.THREE, m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xff00ff, wireframe: true })); m.position.set(0, 1, 70); F.scene.scene.add(m); }
        for (let i = 0; i < 20; i++) { window.__clock = (window.__clock || 1000) + 1000 / 60; F.frame(window.__clock); await new Promise(r => setTimeout(r, 30)); }
        return { pipelines: n.sync + n.async, sync: n.sync, async: n.async, ms: +n.ms.toFixed(1), backend: F.scene.info().backend, state: L.app.state };
      }, extra || false);
      await pg.close(); await env.close();
      return r;
    } catch (e) { await env.close().catch(() => {}); console.log('(again: ' + String(e.message || e).split('\n')[0] + ')'); }
  }
  throw new Error('no WebGPU device');
}
for (const tier of ['low', 'high']) for (const preset of ['dusk', 'night']) {
  const q = 'tier=' + tier + '&preset=' + preset, m = await count(q), t = await count(q + '&park=2');
  out[tier + ' ' + preset] = { main: m, two: t };
  P.say(m.backend === 'webgpu' && t.backend === 'webgpu', 'drew on webgpu'); console.log('INFO ' + tier + ' ' + preset + ': the park\'s first frames ask for ' + t.pipelines + ' new pipelines with the switch against main\'s ' + m.pipelines + ' (' + t.ms + ' and ' + m.ms + ' ms in the calls)');
}
const k = await count('tier=low&preset=dusk&park=2', true), base = out['low dusk'].two;
out.known = k;
P.say(k.pipelines > base.pipelines, 'known answer: a wireframe material added to the park is counted: ' + k.pipelines + ' against ' + base.pipelines + ': ' + (k.pipelines > base.pipelines ? 'CAUGHT' : 'MISSED'));
P.writeJson('pipelines.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
