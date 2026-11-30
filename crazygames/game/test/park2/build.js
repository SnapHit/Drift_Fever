/* PARK 2, WHAT THE PARK COSTS TO BUILD (briefs/PARK-2.md rule 3, beside
   the first frame's time, which the sandbox's software drawing spreads
   by half either way: game/test/newplay/instant.js). In the page on the
   low tier, on WebGL 2 and WebGPU, the park's scene (env/park.js
   buildPark) built from main's ground and from the park twice the size's
   ROUNDS times each in turn, timed, at dusk and at night: the median
   milliseconds, and the meshes, triangles and canvas textures it makes.
   Reported, not a bar: a build happens once, as the park opens, and is
   a few milliseconds of a first frame of two to four seconds here.

   node game/test/park2/build.js   writes review/park2/build.json */
import * as R from '../feel/lib.js';
import * as W from '../webgpu/lib.js';
import * as P from './lib.js';

const ROUNDS = 7, out = {};
for (const backend of ['webgl2', 'webgpu']) for (const preset of ['dusk', 'night']) {
  let r = null;
  for (let attempt = 0; !r && attempt < 4; attempt++) {
    const env = backend === 'webgpu' ? await W.start() : await R.start();
    try {
      const q = 'tier=low&first=2&start=title&preset=' + preset;
      const pg = backend === 'webgpu' ? await W.open(env, { width: 390, height: 844 }, q, { timeout: 60000 }) : await R.openPage(env, { width: 390, height: 844 }, q);
      r = await pg.page.evaluate(async ([ROUNDS, preset]) => {
        const Lay = await import('/src/park/layout.js'), E = await import('/src/env/park.js'), Pr = await import('/src/env/presets.js'), Th = await import('/src/env/themes.js'), T = window.__feel.scene.THREE, theme = Th.themeFor(1);
        const p = Pr.PRESETS[preset];
        const time = two => { const g = Lay.stuntPark(two), t0 = performance.now(), b = E.buildPark(T, g, { preset: p, theme, tierName: 'low', wallNear: 6 }), ms = performance.now() - t0; let meshes = 0, tri = 0; b.group.traverse(o => { if (o.isMesh) { meshes++; const gg = o.geometry; tri += (gg.index ? gg.index.count : gg.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); const bands = b.info.bands; b.dispose(); return { ms, meshes, tri: Math.round(tri), bands, lamps: b.info.lamps, pools: b.info.pools }; };
        const rows = { main: [], two: [] };
        for (let k = 0; k < ROUNDS; k++) { rows.main.push(time(false)); rows.two.push(time(true)); }
        return { backend: window.__feel.scene.info().backend, lamps: !!p.lamps, rows };
      }, [ROUNDS, preset]);
      await pg.close();
    } catch (e) { console.log('(again: ' + String(e.message || e).split('\n')[0] + ')'); }
    await env.close();
  }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const m = r.rows.main.slice(1), t = r.rows.two.slice(1), mm = +med(m.map(x => x.ms)).toFixed(2), tm = +med(t.map(x => x.ms)).toFixed(2);
  out[backend + ' ' + preset] = { drew: r.backend, lamps: r.lamps, main: { ms: mm, ...m[0], ms0: undefined }, two: { ms: tm, ...t[0], ms0: undefined } };
  P.say(r.backend === backend, 'drew on ' + r.backend); console.log('INFO ' + backend + ' ' + preset + (r.lamps ? ' (lamps)' : '') + ': the park built in ' + tm + ' ms against main\'s ' + mm + ' (median of ' + (ROUNDS - 1) + '); meshes ' + m[0].meshes + ' to ' + t[0].meshes + ', triangles ' + m[0].tri + ' to ' + t[0].tri + ', name bands ' + m[0].bands + ' to ' + t[0].bands + ', lamps ' + m[0].lamps + ' to ' + t[0].lamps + ', pools ' + m[0].pools + ' to ' + t[0].pools);
}
P.writeJson('build.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
