/* THE HORN AND REACTION BUTTONS UNDER A THUMB (12 December 2026, the
   author on his phone: "the emoji and horn buttons don't work"). The
   shipped game under wrangler dev with ?live=on, on a touch screen at his
   phone's size, with a Node player in the room. Each button is pressed
   by a real touch at its centre (Playwright's touchscreen), and the
   probe reads what lies at that point and what was sent.

   Known answers: 51b2591 fails every button check (the slider and
   pedals' layer lay over both buttons and took the taps); 44ec7bb fails
   the reactions' nearness upright (they sat across the top, far from it).

   node game/test/live/buttons.js   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { startDev, checker } from './lib.js';
import { browser, livePage, runFor } from './page.js';
import { bot } from './bots.js';

const C = checker('buttons');
const dev = await startDev(8835, { ROOMS_OPEN: 'true' });
const env = await browser();
const bots = [], pages = [];
try {
  for (const vp of (process.env.VP === 'land' ? [{ width: 915, height: 412 }] : process.env.VP === 'up' ? [{ width: 412, height: 915 }] : [{ width: 412, height: 915 }, { width: 915, height: 412 }])) {
    let p = null;   /* wrangler dev now and then refuses a load just after another page closes: try again */
    for (let k = 0; k < 3 && !p; k++) { try { p = await livePage(env, dev.origin, vp, 'live=on', { touch: true }); } catch (e) { if (k === 2) throw e; await new Promise(r => setTimeout(r, 2000)); } }
    const page = p.page, tag = vp.width + 'x' + vp.height;
    const b = bot(dev.origin, { name: 'Kira ' + bots.length, page, offset: { fwd: 14, side: 0 } }); bots.push(b); b.start();
    await runFor(page, 3000, null, true);
    const at = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const top = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, shown: !e.closest('[hidden]') && r.width > 0, top: top ? (top.id || top.className || top.tagName) : null, inside: !!(top && (top === e || e.contains(top))) }; }, sel);
    const sent = () => page.evaluate(() => ({ ...window.__loop.live.client.S.sent }));
    const h = await at('#lhorn');
    C.check(`${tag} the horn button shows and is the top thing at its centre`, h && h.shown && h.inside, h);
    const s0 = await sent();
    await page.touchscreen.tap(h.x, h.y);
    await runFor(page, 600, null, true);
    const s1 = await sent();
    C.check(`${tag} a tap on HORN sends a horn`, s1.horns === (s0.horns || 0) + 1, { before: s0.horns, after: s1.horns });
    /* the horns in turn: his own presses, and a player's as they reach him (sound.horn(seat, level) read, not heard) */
    await page.evaluate(() => { window.__hornSeats = []; const S = window.__loop.sound; S.horn = (seat, lv) => window.__hornSeats.push(seat); });
    for (let k = 0; k < 2; k++) { await new Promise(r => setTimeout(r, 1100)); await page.touchscreen.tap(h.x, h.y); await runFor(page, 200, null, true); }
    b.live.horn(); await runFor(page, 900, null, true); await new Promise(r => setTimeout(r, 1000)); b.live.horn(); await runFor(page, 900, null, true);
    const seats = await page.evaluate(() => ({ seats: window.__hornSeats, me: window.__loop.live.client.id }));
    const her = b.live.id;
    C.check(`${tag} the horns go in turn: his next two presses, then two of hers as they reach him, each one on from the last`, seats.seats.length === 4 && seats.seats[1] === seats.seats[0] + 1 && seats.seats[3] === seats.seats[2] + 1 && seats.seats[2] === her, { ...seats, her });
    const ringN = await runFor(page, 300, "let n = 0; F.scene.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'RingGeometry' && o.visible) n++; }); return n;", true);
    C.check(`${tag} no ring round either car after a horn`, Math.max(0, ...ringN) === 0, Math.max(0, ...ringN));
    const r = await at('#lreact');
    C.check(`${tag} the reactions button shows and is the top thing at its centre`, r && r.shown && r.inside, r);
    await page.touchscreen.tap(r.x, r.y);
    await runFor(page, 400, null, true);
    const open = await page.evaluate(() => !document.querySelector('#lpick').hidden);
    C.check(`${tag} a tap on the reactions button opens the picker`, open);
    const near = await page.evaluate(() => {
      const R = e => e && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden' ? e.getBoundingClientRect() : null;
      const btn = R(document.querySelector('#lreact')), six = [...document.querySelectorAll('#lpick button')].map(R).filter(Boolean);
      const meet = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const far = Math.max(...six.map(r => Math.hypot(r.left + r.width / 2 - (btn.left + btn.width / 2), r.top + r.height / 2 - (btn.top + btn.height / 2))));
      const others = ['#park', '#plist', '#map', '#pads .slider', '#pads .brake', '#pads .go', '#lhorn', '#restart', '#exit', '#fs'].map(q => [q, R(document.querySelector(q))]);
      const L = Math.min(...six.map(r => r.left)), Rr = Math.max(...six.map(r => r.right)), T = Math.min(...six.map(r => r.top)), B = Math.max(...six.map(r => r.bottom));
      const gap = Math.round(Math.max(0, btn.top - B, T - btn.bottom, btn.left - Rr, L - btn.right));   /* from the picker's block to the button, 0 if they touch */
      return { count: six.length, far: Math.round(far), gap, inside: six.every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight), over: others.filter(([q, r]) => six.some(x => meet(x, r))).map(([q]) => q) };
    });
    C.check(`${tag} the ten reactions open at the button: all on screen, within 16 px of it, over nothing else`, near.count === 10 && near.inside && near.gap <= 16 && near.over.length === 0, near);
    const q = await at('#lpick button[data-r="0"]');
    C.check(`${tag} the first reaction shows and is the top thing at its centre`, q && q.shown && q.inside, q);
    if (q && q.shown) { await page.touchscreen.tap(q.x, q.y); await runFor(page, 400, null, true); }
    const s2 = await sent();
    const own = await page.evaluate(() => { const e = document.querySelector('.lbubble.own'); return e && !e.hidden ? e.textContent : null; });
    C.check(`${tag} a tap on a reaction sends it and shows it over the car`, s2.reacts === (s1.reacts || 0) + 1 && !!own, { reacts: s2.reacts, own });
    for (const sel of ['#pads .brake', '#pads .go', '#pads .slider']) {
      const t = await at(sel);
      C.check(`${tag} ${sel.slice(6)} is still the top thing at its centre (the bar takes no touch meant for the controls)`, t && t.shown && t.inside, t);
    }
    pages.push(p);   /* kept open to the end: wrangler dev refused the next page's load after one closed */
  }
} finally {
  for (const b of bots) b.kill();
  await env.browser.close();
  await dev.stop();
}
process.exit(C.done() ? 0 : 1);
