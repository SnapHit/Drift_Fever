/* THE WALLS, SEEN (7 December 2026, after Justin on his iPhone: "the
   walls are a bit hard to see ... they blend in pretty easy"). How far
   a barrier stands out from what is behind it, mid slide on career
   tracks as a player sees them, on a phone on its side.

   Each frame is drawn twice without a step between: as it is, and with
   every barrier hidden but a clipping zone's (the track's `wall` mesh;
   the orange `clip` walls are judged apart, as they mean something). The
   pixels that differ are the barriers; for each, the colour difference
   between the barrier and what it hides (CIE76 delta E in Lab: 2 is
   barely seen, 10 plain, 25 and over strong). Reported per frame: the
   barrier pixels, the median and the 25th percentile of delta E, and
   the share under 10 ("blends"); and the pattern: delta E between two
   barrier pixels 6 apart along a row, its 75th percentile (bands show
   here, against any background).

   Known answer: the barriers painted the road's own grey, no texture,
   must read lower.

   node game/test/walls/seen.js [--tiers low,high] [--tracks 0,1,2,3] [--shots]   writes review/walls/seen.json */
import path from 'node:path';
import fs from 'node:fs';
import * as G from '../garage/lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const TIERS = arg('--tiers', 'low,high').split(','), TRACKS = arg('--tracks', '0,1,2,3,4,5').split(',').map(Number), SHOTS = args.includes('--shots') || true;
const VP = { width: 844, height: 390 }, DIR = path.join(G.root, 'review', 'walls');
fs.mkdirSync(path.join(DIR, 'shots'), { recursive: true });

const lab = (r, g, b) => {
  const f = c => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
  const R = f(r), Gg = f(g), B = f(b);
  let x = (R * 0.4124 + Gg * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + Gg * 0.7152 + B * 0.0722, z = (R * 0.0193 + Gg * 0.1192 + B * 0.9505) / 1.08883;
  const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = h(x); y = h(y); z = h(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
function judge(on, off) {
  const m = G.diffMask(on, off, 6), de = [];
  for (let p = 0, i = 0; p < m.m.length; p++, i += 4) {
    if (!m.m[p]) continue;
    const a = lab(on.d[i], on.d[i + 1], on.d[i + 2]), b = lab(off.d[i], off.d[i + 1], off.d[i + 2]);
    de.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  /* the pattern: delta E between two barrier pixels STEP apart along a row, both on the barrier; its 75th percentile */
  const pat = [], STEP = 6;
  for (let y = 0; y < on.h; y++) for (let x = 0; x + STEP < on.w; x += 2) {
    const p = y * on.w + x, q = p + STEP; if (!m.m[p] || !m.m[q]) continue;
    const a = lab(on.d[p * 4], on.d[p * 4 + 1], on.d[p * 4 + 2]), b = lab(on.d[q * 4], on.d[q * 4 + 1], on.d[q * 4 + 2]);
    pat.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  return { pixels: de.length, median: +G.pct(de, 0.5).toFixed(1), p25: +G.pct(de, 0.25).toFixed(1), blends: de.length ? +(de.filter(v => v < 10).length / de.length).toFixed(3) : 0, pattern: +G.pct(pat, 0.75).toFixed(1) };
}
const SHOW = `(on => { const s = window.__feel.scene.scene; s.traverse(o => { if (o.isMesh && o.name === 'wall') o.visible = on; }); })`;
const GREY = `(() => { const s = window.__feel.scene.scene; s.traverse(o => { if (o.isMesh && o.name === 'wall') { const m = o.material.clone(); m.map = null; m.vertexColors = false; m.color && m.color.setHex(0x3a3b44); if (m.emissive) m.emissive.setHex(0); m.needsUpdate = true; o.material = m; } }); })()`;
async function draw(page, file) {
  await page.evaluate(() => { window.__feel.draw = true; window.__feel.scene.render(); return new Promise(r => setTimeout(r, 60)); });
  const png = await page.screenshot({ path: file, timeout: 180000 });
  await page.evaluate(() => { window.__feel.draw = false; });
  return G.decode(png);
}

const env = await G.start(), out = { viewport: VP, rows: [] };
try {
  for (const tier of TIERS) {
    const pg = await G.page(env, VP, 'tier=' + tier + '&adapt=0'), page = pg.page;
    await G.hud(page, false);
    for (const index of TRACKS) {
      const m = await G.midSlide(page, index, 2, 16);
      if (!m) { G.say(false, tier + ' track ' + (index + 1) + ': no slide found'); continue; }
      const tag = tier + '-t' + (index + 1), preset = await page.evaluate(() => window.__feel.scene.info().preset);
      const on = await draw(page, path.join(DIR, 'shots', tag + '.png'));
      await page.evaluate(SHOW + '(false)');
      const off = await draw(page, path.join(DIR, 'shots', 'tmp.png'));
      await page.evaluate(SHOW + '(true)');
      const r = judge(on, off);
      const row = { tier, track: index + 1, preset, ...r };
      if (index === TRACKS[0]) {   /* the known answer, once a tier */
        await page.evaluate(GREY);
        const grey = await draw(page, path.join(DIR, 'shots', 'tmp.png'));
        row.known = judge(grey, off);
        G.say(row.known.median < r.median, tag + ' known answer: barriers in the road\'s grey read lower (median ' + row.known.median + ' against ' + r.median + ')' );
      }
      out.rows.push(row);
      console.log(tag + ' (' + preset + '): ' + r.pixels + ' barrier pixels, delta E median ' + r.median + ', p25 ' + r.p25 + ', under 10: ' + Math.round(r.blends * 100) + '%, pattern ' + r.pattern);
    }
    if (pg.errors.length) G.say(false, 'page errors: ' + pg.errors.slice(0, 2).join(' | '));
    await pg.close();
  }
} finally { await env.close(); }
try { fs.unlinkSync(path.join(DIR, 'shots', 'tmp.png')); } catch (e) { /* none */ }
fs.writeFileSync(path.join(DIR, arg('--out', 'seen.json')), JSON.stringify(out, null, 1));
console.log(G.failed() ? G.failed() + ' failed' : 'done');
