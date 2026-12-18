/* PICTURES OF THE HUD AND THE LANGUAGE CHOICE IN SPANISH (briefs/SPANISH.md
   "Done"), for the eye, not a measure: at 390x844 (touch, an iPhone's
   Safari) and 1280x720 (a desktop), the shipped game with ?lang=es:
   the park as it lands, sliding in it, a career run at GO, a run under
   way, its results, a race; and the title with the language choice open,
   in Spanish and in English.
   node game/test/es/shots.js [--only 390x844,1280x720]   writes review/es/shots/hud-*.png and title-langs-*.png */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { start, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..');
const OUT = path.join(root, 'review', 'es', 'shots');
const args = process.argv.slice(2), ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const SAFARI = `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false });`;
const SIZES = [{ tag: '390x844t', w: 390, h: 844, touch: true, init: SAFARI }, { tag: '1280x720d', w: 1280, h: 720, touch: false, init: null }].filter(s => !ONLY || ONLY.split(',').some(o => s.tag.startsWith(o)));
fs.mkdirSync(OUT, { recursive: true });
const FR = (n, draw) => { const F = window.__feel; F.draw = !!draw; for (let i = 0; i < n; i++) { window.__clock = (window.__clock || 1000) + 1000 / 60; F.frame(window.__clock); } };
const env = await start();
try {
  for (const s of SIZES) {
    for (const lang of ['es', 'en']) {
      const pg = await openPage(env, { width: s.w, height: s.h }, SHIPPED + '&lang=' + lang, { touch: s.touch, init: s.init });
      const page = pg.page;
      await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000, polling: 200 });
      const shot = async name => { await page.evaluate(`(${FR})(2, true)`); await page.screenshot({ path: path.join(OUT, name), timeout: 240000 }); console.log(name); };
      if (lang === 'es') {
        await page.evaluate(`(${FR})(60 * 4, false)`); await shot('hud-' + s.tag + '-1-park.png');
        await page.evaluate(`const F = window.__feel; F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; (${FR})(60 * 2, false); F.inject = { steer: 1, throttle: 1, brake: 0, handbrake: 1 }; (${FR})(50, false)`); await shot('hud-' + s.tag + '-2-park-slide.png');
        await page.evaluate(`window.__feel.inject = null; const L = window.__loop; L.startRun(L.careerSpec(0)); let n = 0; (${FR})(20, false); while (L.app.state === 'countdown' && n++ < 600) (${FR})(1, false); (${FR})(3, false)`); await shot('hud-' + s.tag + '-3-run-go.png');
        await page.evaluate(`window.__feel.setDriver({ drift: '*' }); (${FR})(60 * 12, false)`); await shot('hud-' + s.tag + '-4-run.png');
        await page.evaluate(`window.__feel.setDriver(null); window.__loop.finishNow(); (${FR})(30, false)`); await shot('hud-' + s.tag + '-5-results.png');
        await page.evaluate(`const L = window.__loop; L.startRun(L.battleSpec(L.RIVALS[0].id)); let n = 0; (${FR})(20, false); while (L.app.state === 'countdown' && n++ < 600) (${FR})(1, false); window.__feel.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive }); (${FR})(60 * 8, false); window.__feel.setDriver(null)`); await shot('hud-' + s.tag + '-6-race.png');
      }
      await page.evaluate(`window.__loop.action('title'); (${FR})(3, false); window.__loop.action('langs'); (${FR})(3, false)`); await shot('title-langs-' + lang + '-' + s.tag + '.png');
      await pg.close();
    }
  }
} finally { await env.close(); }
