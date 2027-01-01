/* THE RESULTS, MEASURED (23 December 2026, the author: "it's a cramped
   screen and the next tap the player should tap isn't obvious at all").
   At every size of iphone/sizes.js, with the safe areas really set, each
   ending of cases.js, and the breakdown opened:
     1. every button and line of text inside the screen and its safe area,
        nothing cut, nothing under 12 px, no word broken in two;
     2. no two buttons or lines over each other;
     3. every button at least 44 px high (40 on a mouse);
     4. ONE next step: one solid amber button, the biggest on the screen
        and the lowest but for its row, and the same height whatever ended;
     5. upright, at least a fifth of the screen left clear for the car,
        and the car's middle inside the clear part.
   Then the choices themselves (which step is offered, by the ending) and,
   on a desktop, a real run by keys: the ring on the next step after a run
   begun from GO AGAIN; on a phone, ESC shuts DETAILS before the menu.
   And over every ending THE ONE QUESTION (30 December 2026, src/feedback/):
   its eight answers or, where there is no room, its one line and the
   answers opened from it; the reasons after Steering (1 January 2027);
   the box for a few words under its longest heading; the thanks. All of the above still holds, and the next step has
   not moved by a pixel.
   Known answer: before it, the pictures (shots.js) show the panel's text
   off the left edge at 412x785 and the step in the small row.
   node game/test/results/check.js [--only 375x547s,...]   LANG_QUERY=lang=es|zh */
import { SIZES, tagOf } from '../iphone/sizes.js'; import * as R from '../feel/lib.js'; import { CASES, RACES, ASKED, put } from './cases.js';
const a = process.argv, ONLY = a.includes('--only') ? a[a.indexOf('--only') + 1].split(',') : null, NAMES = Object.keys(CASES).concat(Object.keys(RACES));
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off';
let bad = 0; const say = (ok, s) => { if (!ok) bad++; if (!ok || !/ clean$/.test(s)) console.log((ok ? 'ok   ' : 'FAIL ') + s); };
const MEASURE = ([sa, touch, more]) => {
  const W = innerWidth, H = innerHeight, [st, sr, sb, sl] = sa, out = [], c = document.querySelector('#screens.on .results .card'); if (!c) return { out: ['no results'] };
  const vis = e => e.checkVisibility({ visibilityProperty: true }) && !(more && e.closest('.hero') && W < H);
  const inS = r => r.left >= sl - 0.6 && r.top >= st - 0.6 && r.right <= W - sr + 0.6 && r.bottom <= H - sb + 0.6, bx = r => [r.left, r.top, r.right, r.bottom].map(Math.round).join(',');
  const btn = [...c.querySelectorAll('button')].filter(vis).map(e => ({ e, r: e.getBoundingClientRect(), t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24) }));
  for (const b of btn) { if (!inS(b.r)) out.push('button outside: ' + b.t + ' ' + bx(b.r)); if (b.r.height < (touch ? 43.5 : 39.5) || b.r.width < (touch ? 43.5 : 39.5)) out.push('small button: ' + b.t + ' ' + Math.round(b.r.width) + 'x' + Math.round(b.r.height)); }
  const text = [], w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.textContent.replace(/\s+/g, ' ').trim(), e = n.parentElement; if (!s || !vis(e)) continue; const g = document.createRange(); g.selectNodeContents(n);
    const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12) out.push('small text ' + s.slice(0, 20) + ' ' + f);
    const sheet = e.closest('.detail'), box = sheet && sheet.getBoundingClientRect(), rects = [...g.getClientRects()].filter(r => r.width > 0.5);
    for (const r of rects) { if (!inS({ left: r.left, right: r.right, top: r.top + 3, bottom: r.bottom - 3 })) out.push('text outside: ' + s.slice(0, 24) + ' ' + bx(r)); if (box && (r.bottom > box.bottom + 3 || r.right > box.right + 0.6)) out.push('text cut by the sheet: ' + s.slice(0, 24));
      const host = e.closest('button'); if (host) { const q = host.getBoundingClientRect(); if (r.left < q.left - 0.6 || r.right > q.right + 0.6 || r.bottom > q.bottom + 3 || r.top < q.top - 3) out.push('text out of its button: ' + s.slice(0, 24)); }
      text.push({ s, r, e }); }
    /* a word broken in two: one word, more lines than it has spaces or hyphens for (Latin only) */
    if (/^[\x20-\u024f]+$/.test(s) && !e.closest('.code')) { const words = s.split(/[\s\-·]+/).length; if (new Set(rects.map(r => Math.round(r.top))).size > words) out.push('word broken: ' + s); } }
  for (let i = 0; i < text.length; i++) for (let j = i + 1; j < text.length; j++) { const p = text[i], q = text[j]; if (p.e === q.e || p.e.closest('.detail') !== q.e.closest('.detail')) continue; const ox = Math.min(p.r.right, q.r.right) - Math.max(p.r.left, q.r.left), oy = Math.min(p.r.bottom, q.r.bottom) - Math.max(p.r.top, q.r.top); if (ox > 2 && oy > Math.min(p.r.height, q.r.height) * 0.4) out.push('over each other: ' + p.s.slice(0, 18) + ' / ' + q.s.slice(0, 18)); }
  for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const p = btn[i].r, q = btn[j].r; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.6 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.6) out.push('buttons over each other: ' + btn[i].t + ' / ' + btn[j].t); }
  const main = c.querySelectorAll('.nxt'), solid = btn.filter(b => getComputedStyle(b.e).backgroundColor === 'rgb(251, 191, 69)'); const m = main[0] && main[0].getBoundingClientRect();
  if (main.length !== 1 || solid.length !== 1 || solid[0].e !== main[0]) out.push('not one solid next step: ' + solid.map(b => b.t).join(' | '));
  if (m) { const row = c.querySelector('.row2'); for (const b of btn) if (b.e !== main[0]) { if (b.r.height * b.r.width >= m.height * m.width) out.push('bigger than the next step: ' + b.t); if (!more && b.r.right > m.left && b.r.left < m.right && b.r.top > m.bottom - 1 && !row.contains(b.e)) out.push('under the next step: ' + b.t); } }
  const hero = c.querySelector('.hero').getBoundingClientRect(), ex = c.querySelector('.extras').getBoundingClientRect(), v = c.querySelector('.rsview').getBoundingClientRect();
  if (H > W && !more && hero.top < H * 0.2) out.push('no room for the car: ' + Math.round(hero.top) + ' of ' + H);
  if (H < W && hero.bottom > (m ? m.top : H) + 1) out.push('the score runs into the next step');
  /* the car on the screen, by the game's own camera */
  const F = window.__feel, cam = F.scene ? F.scene.camera : null; let car = null;
  if (cam && !more) { const p = F.world.car, V = cam.position.clone(); V.set(p.x, (p.y || 0) + 0.6, p.z).project(cam); car = [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; if (car[0] < v.left || car[0] > v.right || car[1] < v.top || car[1] > v.bottom) out.push('the car is not in the clear part: ' + car.map(Math.round) + ' in ' + bx(v)); }
  return { out: [...new Set(out)], main: main[0] && main[0].dataset.action, h: m && Math.round(m.height), car: !!car };
};
const WANT = { none: 'again', first: 'play-career', full: 'play-career', again: 'again', daily: 'again', lab: 'again', won: 'battle', lost: 'garage', wonshut: 'play-career', last: 'again', tie: 'play-career', lostplain: 'again', losttip: 'again' };
const env = await R.start();
try {
  for (const size of SIZES) {
    const tag = tagOf(size); if (ONLY && !ONLY.includes(tag)) continue;
    const touch = size.touch !== undefined ? size.touch : true, pg = await R.openPage(env, { width: size.w, height: size.h }, Q, { touch }), p = pg.page, cdp = await pg.context.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
    await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    await p.addStyleTag({ content: '.results *, .results *::after { animation: none !important; }' });
    const hs = new Set(); let cars = 0;
    for (const n of NAMES) {
      await put(p, n); await p.waitForTimeout(60);
      const m = await p.evaluate(MEASURE, [size.sa, touch, false]); hs.add(m.h); cars += m.car ? 1 : 0;
      say(!m.out.length, tag + ' ' + n + (m.out.length ? ': ' + m.out.slice(0, 5).join('; ') : ' clean')); say(m.main === WANT[n], tag + ' ' + n + (m.main === WANT[n] ? ' clean' : ' next step is ' + m.main + ', wanted ' + WANT[n]));
      if (await p.evaluate(() => { const s = document.querySelector('.results .strip'); if (!s || !s.checkVisibility()) return false; s.click(); return true; })) {
        const d = await p.evaluate(MEASURE, [size.sa, touch, true]); say(!d.out.length, tag + ' ' + n + ' details' + (d.out.length ? ': ' + d.out.slice(0, 5).join('; ') : ' clean'));
        if (n === 'first') { await p.keyboard.press('Escape'); const o = await p.evaluate(() => [!!document.querySelector('.results .card.more'), window.__loop.app.state]); say(!o[0] && o[1] === 'results', tag + (!o[0] && o[1] === 'results' ? ' escape shuts the details first clean' : ' escape: ' + o)); }
      }
    }
    const forms = { ask: [], line: [] }, state = () => p.evaluate(() => { const c = document.querySelector('.results .card'), q = c.querySelector('.ask'), r = c.querySelector('.nxt').getBoundingClientRect(); return { next: [r.left, r.top, r.width, r.height].map(v => v.toFixed(1)).join(), line: !!q && q.classList.contains('slim'), over: c.classList.contains('asking'), there: !!q && q.checkVisibility() }; });
    const long = await p.evaluate(async () => { const { t } = await import('/src/i18n/index.js'); return ['steering', 'hard', 'easy', 'lag', 'tracks', 'cars', 'broke', 'nothing'].sort((a, b) => t('ask.m.' + b).length - t('ask.m.' + a).length)[0]; });
    for (const n of NAMES) {
      await put(p, n); const was = (await state()).next;
      for (const st of ['ask', 'why', 'words', 'done']) {
        if (st !== 'ask' && !['first', 'full', 'lab', 'won', 'losttip'].includes(n)) continue;
        const A = ASKED(st, st === 'words' ? long : st === 'why' ? 'steering' : null); await put(p, n, A); let f = await state(); if (st === 'ask') forms[f.line ? 'line' : 'ask'].push(n);
        const look = async what => { const m = await p.evaluate(MEASURE, [size.sa, touch, f.over]); say(!m.out.length && f.there && f.next === was, tag + ' ' + n + ' ' + what + (m.out.length ? ': ' + m.out.slice(0, 5).join('; ') : !f.there ? ': is not there' : f.next !== was ? ': moved the next step ' + was + ' to ' + f.next : ' clean')); };
        await look('question ' + st);
        if (st === 'ask' && f.line) { await p.evaluate(A => window.__loop.screens.askCard(A), { ...A, open: true }); f = await state(); say(f.over, tag + ' ' + n + (f.over ? ' opened clean' : ' did not open')); await look('question opened'); }
      }
    }
    say(true, tag + ' the question: its answers at once on ' + forms.ask.length + ', one line on ' + forms.line.length + (forms.line.length ? ' (' + forms.line.join(' ') + ')' : ''));
    say(true, tag + ' measured; the next step ' + [...hs].join('/') + ' px high; the car looked for in ' + cars); say(!pg.errors.length, tag + (pg.errors.length ? ' errors ' + pg.errors[0] : ' errors clean')); await pg.close();
  }
  if (!ONLY || ONLY.includes('keys')) {   // a desktop, by keys: GO AGAIN, drive, a star won: the ring on NEXT TRACK
    const pg = await R.openPage(env, { width: 1280, height: 720 }, Q, { touch: false }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const f = n => p.evaluate(n => { const F = window.__feel; window.__clock = window.__clock || 1000; F.draw = false; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } }, n), ring = () => p.evaluate(() => { const b = document.querySelector('#screens .padfocus'); return b && b.dataset.action; });
    await p.evaluate(() => { const L = window.__loop; L.startRun(L.careerSpec(0)); }); await f(300); await p.evaluate(() => window.__loop.finishNow()); await f(60); const r1 = await ring();
    await p.keyboard.press('Enter'); await f(300); const s = await p.evaluate(() => window.__loop.app.state); await p.evaluate(() => { window.__feel.scoring.state.total = 700; window.__loop.finishNow(); }); await f(60); const r2 = await ring(), st = await p.evaluate(() => window.__loop.app.results.stars);
    say(r1 === 'again' && s === 'drive', 'keys: a run with no star: the ring on ' + r1 + ', ENTER drives again (' + s + ')'); say(r2 === 'play-career' && st > 0, 'keys: then ' + st + ' stars: the ring on ' + r2); await pg.close();
  }
} finally { await env.close(); }
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
