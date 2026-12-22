/* THE LONGEST OPENING STEP FITS (6 December 2026, evening; the last of three
   since 22 December): NOW RACE: TAP HERE OR TAKE THE ARCH, at four sizes,
   overlaps no button, the map, the turn icon, the score or the pedals
   (on a phone on its side it ran under the map and the list button
   before it wrapped). node game/test/park2/goalfit.js */
import * as R from '../feel/lib.js';
let fails = 0;
const env = await R.start();
try {
  for (const [w, h, touch] of [[390, 844, true], [844, 390, true], [375, 667, true], [1280, 720, false]]) {
    const pg = await R.openPage(env, { width: w, height: h }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2', { touch });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const r = await pg.page.evaluate(() => {
      const F = window.__feel; F.draw = false; window.__clock = window.__clock || 1000;
      window.__loop.save.setCourse(2); for (let i = 0; i < 20; i++) { window.__clock += 16.7; F.frame(window.__clock); }
      const box = document.querySelector('#park').getBoundingClientRect(), T = document.querySelector('#parkT');
      const hits = [];
      for (const el of document.querySelectorAll('button, canvas#map, #map, #rotate, #total, #totalN, #speed, #pads *, .hud *')) {
        if (el.closest('#park') || el.offsetParent === null) continue;
        const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
        if (b.left < box.right && b.right > box.left && b.top < box.bottom && b.bottom > box.top) hits.push((el.id || el.className || el.tagName) + '');
      }
      return { text: T.textContent, box: [box.left, box.top, box.right, box.bottom].map(Math.round), lines: Math.round(T.getBoundingClientRect().height), hits: [...new Set(hits)].slice(0, 6) };
    });
    const ok = !r.hits.length && /STEP 3 OF 3|第 3\/3 步|PASO 3 DE 3/.test(r.text);   // or in Chinese (briefs/CHINESE.md, LANG_QUERY=lang=zh) or Spanish (briefs/SPANISH.md, lang=es)
    if (!ok) fails++;   // was inside the comment above since the Chinese round, so a failure printed FAIL and the probe still passed
    console.log((ok ? 'PASS ' : 'FAIL ') + w + 'x' + h + ': ' + JSON.stringify(r));
    await pg.close();
  }
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
