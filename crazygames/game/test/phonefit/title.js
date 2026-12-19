/* THE TITLE ON AN IPHONE ON ITS SIDE (the reviewer's third fault, 19
   December 2026: "the title at 290 px tall, which still scrolls", the 7
   December Status entries). At every size in iphone/sizes.js, with the
   safe-area insets really set and Safari's missing full screen where it
   is Safari, the title is opened in three states:
     first   a first visit's title (an empty save: CAREER start here),
     some    a save with a little in it (menus/check.js's: coins, two
             career tracks, a park level), the NEW CAR and RACE marks,
     langs   the same with the language tile pressed (the three
             languages across the bottom row);
   and measured:
     1. nothing scrolls: the page, the screens box, the screen, the
        panel and its list of ways in;
     2. every button whole inside the screen AND inside the safe area
        (menus/check.js judges the screen's edges only);
     3. no text under 12 px;
     4. no two buttons overlap, and the wordmark and lockup over none.
   Known answer: none that fails. On 06e02c7 the title fits at every
   size here in all three languages (MISSED, said in the report): the
   7 December Status line "the title at 290 px tall, which still
   scrolls" was overtaken by the menus round of 8 December, which
   menus/check.js measures. The probe's own known answer is --try (a
   wordmark 160 px tall, as the title before 8 December was too tall for
   the screen): caught. This probe adds the safe area, 852x290, a
   first visit's title and the language choice open.

   node game/test/phonefit/title.js [--only 874x292s,...] [--shots] [--ref <commit>] [--label <folder>] [--try]
   LANG_QUERY=lang=zh or lang=es; pictures to review/phonefit/<before|after>/<size>-<lang>-title-<state>.png */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SIZES, tagOf } from '../iphone/sizes.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const TRY = args.includes('--try'), ONLY = arg('--only', null), SHOTS = args.includes('--shots'), REF = arg('--ref', null);
const LANG = ((process.env.LANG_QUERY || '').match(/lang=(\w+)/) || [, 'en'])[1];
const OUT = path.join(root, 'review', 'phonefit', arg('--label', REF ? 'before' : 'after'));
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;

const OPEN = ({ state, tryTall }) => {
  const L = window.__loop, S = L.save, F = window.__feel;
  window.__clock = window.__clock || 1000;
  const frames = n => { F.draw = false; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  S.reset();
  if (state !== 'first') { S.setOnboarded(); S.state.coins = 4321; S.state.career['0'] = { best: 1620, stars: 3 }; S.state.career['1'] = { best: 640, stars: 1 }; if (!S.state.park) S.state.park = {}; S.state.park.won = Object.assign({}, S.state.park.won, { donut: 1 }); }
  if (tryTall && !document.querySelector('#trytall')) { const st = document.createElement('style'); st.id = 'trytall'; st.textContent = '.title .wordmark { height: 160px !important; }'; document.head.appendChild(st); }   // --try: the probe's own known answer, a wordmark too tall for the screen
  L.action('title'); frames(3);
  if (state === 'langs') { const b = document.querySelector('#screens [data-action="langs"]'); if (b) b.click(); frames(3); }
  return !!document.querySelector('#screens .title');
};
const MEASURE = sa => {
  const s = document.querySelector('#screens'), scr = s.querySelector('.screen'), W = innerWidth, H = innerHeight, [st, sr, sb, sl] = sa, T = 0.5, bad = [];
  const shown = e => !!e && e.checkVisibility({ visibilityProperty: true, opacityProperty: false });
  const scrolls = e => e && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) && /(auto|scroll|hidden)/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX);
  if (document.documentElement.scrollHeight > H + 1 || document.documentElement.scrollWidth > W + 1) bad.push('the page scrolls');
  for (const [n, e] of [['the screens box', s], ['the screen', scr], ['the panel', scr && scr.querySelector('.side')], ['the ways in', scr && scr.querySelector('.side > .list')]]) if (e && shown(e) && scrolls(e)) bad.push(n + ' scrolls (' + e.scrollHeight + ' in ' + e.clientHeight + ')');
  const box = r => [r.left, r.top, r.right, r.bottom].map(Math.round);
  const btns = [...scr.querySelectorAll('button')].filter(b => shown(b) && b.getBoundingClientRect().width > 0);
  for (const b of btns) { const r = b.getBoundingClientRect(); if (r.left < sl - T || r.top < st - T || r.right > W - sr + T || r.bottom > H - sb + T) bad.push('outside the safe area: ' + (b.innerText || b.getAttribute('aria-label') || b.dataset.action).replace(/\s+/g, ' ').trim().slice(0, 24) + ' ' + JSON.stringify(box(r))); }
  const ov = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) if (!btns[i].contains(btns[j]) && !btns[j].contains(btns[i]) && ov(btns[i].getBoundingClientRect(), btns[j].getBoundingClientRect())) bad.push('overlap: ' + btns[i].dataset.action + ' and ' + btns[j].dataset.action);
  for (const q of ['.lockup', '.wordmark']) { const e = scr.querySelector(q); if (!shown(e)) continue; const r = e.getBoundingClientRect(); if (r.width < 1) continue; for (const b of btns) if (ov(r, b.getBoundingClientRect())) bad.push(q.slice(1) + ' over ' + b.dataset.action); }
  const small = new Set(); const w = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim() || !shown(n.parentElement)) continue; const g = document.createRange(); g.selectNodeContents(n); if (!g.getBoundingClientRect().width) continue; const f = parseFloat(getComputedStyle(n.parentElement).fontSize); if (f < 12) small.add(n.textContent.trim().slice(0, 20) + ' ' + f + ' px'); }
  for (const x of small) bad.push('small text: ' + x);
  const wm = scr.querySelector('.wordmark');
  return { bad, buttons: btns.length, wordmark: shown(wm) ? Math.round(wm.getBoundingClientRect().height) : 0, scroll: [s.scrollHeight, s.clientHeight] };
};

/* and 852x290, the height start/iphone.js plays Safari at (the play tester's iPhone on its side, about 290 px left to the page) */
const ALL = [...SIZES.slice(0, 1), { name: '15 and 16, side, Safari (start/iphone.js)', w: 852, h: 290, sa: [0, 59, 21, 59], safari: 'tab', src: 'start/iphone.js' }, ...SIZES.slice(1)];
let dir = root;
if (REF) { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'phonefit-')); execFileSync('sh', ['-c', `git -C "${repo}" archive ${REF} crazygames | tar -x -C "${tmp}"`]); fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules')); dir = path.join(tmp, 'crazygames'); }
const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href);
const env = await R.start();
let fails = 0, faults = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const out = {};
if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
try {
  for (const size of ALL.filter(s => !ONLY || ONLY.split(',').includes(tagOf(s)))) {
    const tag = tagOf(size), touch = size.touch !== undefined ? size.touch : true;
    const pg = await R.openPage(env, { width: size.w, height: size.h }, 'start=title', { touch, init: size.safari ? SAFARI(size.safari === 'home') : null });
    const page = pg.page, cdp = await pg.context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
    await page.waitForFunction(() => window.__loop && window.__loop.save, null, { timeout: 180000 });
    if (touch) await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' })));
    for (const state of ['first', 'some', 'langs']) {
      const ok = await page.evaluate(OPEN, { state, tryTall: TRY });
      const m = ok ? await page.evaluate(MEASURE, size.sa) : { bad: ['no title'] };
      out[tag + ' ' + state] = m;
      if (m.bad.length) faults++;
      if (REF) console.log(`  ${tag} ${LANG} ${state}: ${m.bad.length ? m.bad.slice(0, 5).join(' | ') : 'clean'}`);
      else say(m.bad.length === 0, `${tag} ${LANG} title, ${state}: ${m.bad.length ? m.bad.length + ': ' + m.bad.slice(0, 6).join(' | ') : m.buttons + ' buttons inside the safe area, nothing scrolls, no small text' + (m.wordmark ? '' : ', no wordmark')}`);
      if (SHOTS) { await page.evaluate(() => { const F = window.__feel; F.draw = true; window.__clock += 1000 / 60; F.frame(window.__clock); }); await page.screenshot({ path: path.join(OUT, `${tag}-${LANG}-title-${state}.png`), timeout: 240000 }); }
    }
    await pg.close();
    process.stdout.write('');
  }
} finally { await env.close(); }
if (REF) say(faults > 0, `known answer: ${REF} has ${faults} title states with a fault: ${faults ? 'CAUGHT' : 'MISSED'}`);
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
