/* THE LONGEST OPENING STEP FITS (6 December 2026, evening; the last of three
   since 22 December): NOW RACE: TAP HERE OR TAKE THE ARCH, at four sizes,
   overlaps no button, the map, the turn icon, the score or the pedals
   (on a phone on its side it ran under the map and the list button
   before it wrapped). And THE HOLD SAYS HOW IT ENDS (1 January 2027, by
   the author's word; nothing had said how a slide ends): a drift really
   held, and at three seconds the words turn from hold it to let go, the
   seconds running on beside them, fitting the same; let go, it is done.
   Known answer: at two seconds it still says to hold.
   node game/test/park2/goalfit.js   LANG_QUERY=lang=es|zh */
import * as R from '../feel/lib.js';
let fails = 0;
const env = await R.start();
try {
  for (const [w, h, touch] of [[390, 844, true], [844, 390, true], [375, 667, true], [320, 568, true], [1280, 720, false]]) {
    const pg = await R.openPage(env, { width: w, height: h }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&turn=2', { touch });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    /* the second step, done by hand: GO, then BRAKE with the steering right over, held past three seconds, then everything let go */
    const g = await pg.page.evaluate(touch => {
      window.__clock = window.__clock || 1000; window.__feel.draw = false; const F = window.__feel, L = window.__loop, pad = F.input.touch, T = document.querySelector('#parkT'), W = document.querySelector('#parkW'), box = document.querySelector('#park'); const tick = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
      const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: { KeyW: 'w', KeyD: 'd', Space: ' ' }[c], bubbles: true })), go = on => touch ? (pad.press('go', on), pad.slide(on ? 0 : null)) : key('KeyW', on), hold = on => { if (touch) { pad.press('hb', on); pad.slide(on ? 0.9 : null); } else { key('Space', on); key('KeyD', on); } };
      L.save.setCourse(1); L.app.guideIntroT = 0; tick(2); go(true); tick(150); hold(true); const o = { at2: '', after: '', secs: '', hits: [], done: '' };
      for (let i = 0; i < 60 * 8 && !o.after; i++) { tick(1); const s = L.app.guideSlide; if (s > 1.8 && s < 2.2) o.at2 = T.textContent; if (s > 3.3) { o.after = T.textContent; o.secs = W.textContent; const b = box.getBoundingClientRect(); o.box = [b.left, b.top, b.right, b.bottom].map(Math.round); if (b.left < 0 || b.right > innerWidth) o.hits.push('off the screen'); const words = document.createTreeWalker(document.querySelector('#total'), NodeFilter.SHOW_TEXT), boxes = [...document.querySelectorAll('button, canvas#map, #map, #speed, #pads *')].filter(el => !el.closest('#park') && el.offsetParent !== null).map(el => [el.id || el.className || el.tagName, el.getBoundingClientRect()]); for (let n = words.nextNode(); n; n = words.nextNode()) { const g = document.createRange(); g.selectNodeContents(n); boxes.push(['the score ' + n.textContent, g.getBoundingClientRect()]); }   /* the score's own words: its boxes are as wide as the screen */
        for (const [name, q] of boxes) if (q.width && q.height && q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top) o.hits.push(name); } }
      hold(false); go(false); tick(40); o.done = T.textContent; return o; }, touch);
    const LET = /LET GO|SUELTA|松手/, fine = LET.test(g.after) && !LET.test(g.at2) && /STEP 2 OF 3|第 2\/3 步|PASO 2 DE 3/.test(g.at2) && !g.hits.length && /HELD IT|AGUANTASTE|漂了/.test(g.done);
    if (!fine) fails++;
    console.log((fine ? 'PASS ' : 'FAIL ') + w + 'x' + h + ' the hold: ' + JSON.stringify(g));
    /* and the last */
    const r = await pg.page.evaluate(() => {
      const F = window.__feel; F.draw = false; window.__clock = window.__clock || 1000;
      window.__loop.save.setCourse(2); for (let i = 0; i < 260; i++) { window.__clock += 16.7; F.frame(window.__clock); }
      const box = document.querySelector('#park').getBoundingClientRect(), T = document.querySelector('#parkT');
      const hits = [];
      for (const el of document.querySelectorAll('button, canvas#map, #map, #total, #totalN, #speed, #pads *, .hud *')) {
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
