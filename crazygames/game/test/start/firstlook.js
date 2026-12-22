/* A NEW PLAYER'S SCREENS (22 December 2026): pictures of the hook, the
   hold with its seconds, the drift's length, the race step, the title of
   a device with no star yet and the title after one, at three sizes in
   the three languages; and that nothing on them is cut off, runs out of
   the window or is under 12 px, and that the early title says only what
   it should. node game/test/start/firstlook.js [--out dir] */
import path from 'node:path';
import fs from 'node:fs';
import * as R from '../feel/lib.js';
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&menus=2&live=off';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const env = await R.start();
try {
  for (const [w, h, touch, name] of [[390, 844, true, 'upright'], [844, 390, true, 'side'], [1280, 720, false, 'desk'], [320, 568, true, 'small']]) for (const lang of ['en', 'es', 'zh']) {
    if (name === 'small' && lang === 'zh') continue;
    const pg = await R.openPage(env, { width: w, height: h }, Q + '&lang=' + lang, { touch }), page = pg.page, bad = [];
    await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const step = (n, draw) => page.evaluate(([n, draw]) => { const F = window.__feel; window.__clock = window.__clock || 1000; F.draw = false; for (let i = 0; i < n; i++) { if (i === n - 1) F.draw = draw; window.__clock += 1000 / 60; F.frame(window.__clock); } F.draw = false; }, [n, draw]);
    const look = async what => {
      const r = await page.evaluate(() => {
        const out = [], vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && b.width > 1 && b.height > 1; };
        const root = [document.querySelector('#park'), ...document.querySelectorAll('.title button, .title .more')].filter(e => e && !e.hidden && vis(e));
        for (const e of root) { const b = e.getBoundingClientRect(), T = e.textContent.trim().slice(0, 30);
          if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) out.push('out of the window: ' + T);
          for (const c of [e, ...e.querySelectorAll('*')]) { if (!vis(c) || ![...c.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; if (parseFloat(getComputedStyle(c).fontSize) < 12) out.push('under 12 px: ' + c.textContent.trim().slice(0, 30)); if (c.scrollWidth > c.clientWidth + 1 && getComputedStyle(c).overflow === 'hidden') out.push('cut off: ' + c.textContent.trim().slice(0, 30)); } }
        return { bad: out, park: (document.querySelector('#park') || {}).innerText || '' };
      });
      bad.push(...r.bad.map(b => what + ': ' + b));
      if (OUT) await page.screenshot({ path: path.join(OUT, name + '-' + lang + '-' + what + '.png'), timeout: 120000 });
      return r;
    };
    await step(30, true); await look('1hook');
    await page.evaluate(() => { const L = window.__loop; L.save.state.park.course = 1; L.startFree(); });
    await step(10); await page.evaluate(() => { const I = window.__feel.input.touch; I.slide(0); }); await step(150);
    await page.evaluate(() => { const I = window.__feel.input.touch; I.slide(-1); I.press('hb', true); }); await step(150, true); await look('2hold');
    await step(90); await page.evaluate(() => { const I = window.__feel.input.touch; I.press('hb', false); I.slide(null); }); await step(40, true); await look('3held');
    await step(170, true); await look('4race');
    await page.evaluate(() => window.__loop.action('title')); await page.waitForTimeout(400);
    const early = await page.evaluate(() => ({ n: [...document.querySelectorAll('.title .list.menu .mi')].filter(e => e.offsetParent).length, more: !!document.querySelector('.title .more') })); await look('5title');
    await page.evaluate(() => { const S = window.__loop.save.state; S.career['0'] = { best: 700, stars: 2 }; window.__loop.action('title'); }); await page.waitForTimeout(300);
    const later = await page.evaluate(() => ({ n: [...document.querySelectorAll('.title .list.menu .mi')].filter(e => e.offsetParent).length, more: !!document.querySelector('.title .more') })); await look('6title-star');
    say(!bad.length && early.n === 2 && early.more && later.n > 2 && !later.more && !pg.errors.length, name + ' ' + lang + ': early ' + early.n + ' choices, after a star ' + later.n + (bad.length ? '; ' + [...new Set(bad)].join(' | ') : '') + pg.errors.slice(0, 2).join(' '));
    await pg.close();
  }
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
