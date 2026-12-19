/* THE RESULTS ON A PHONE, EVERY LINE (briefs/PHONE-FIT.md 2). At every
   size iphone/fit.js uses (sizes.js), with the safe-area insets really
   set as there, a race against Kestrow and a career run of track 1 are
   finished at once and their results measured:
     1. every button inside the screen and its safe area;
     2. every line of text inside the screen and its safe area, and not
        cut by a box that hides what runs past it (overflow hidden), so a
        word cut at a panel's edge is caught as well as one off screen;
        a line that ends in an ellipsis by design is reported as cut
        short and not judged;
     3. no scrolling;
     4. no text under 12 px.
   iphone/fit.js checks only the career results' buttons and small text,
   so it passed the race results at 568x270 with BEST MARGIN cut at the
   right edge (seen by eye on 06e02c7).
   Known answer: --ref 06e02c7 fails 2 at 568x270s in English.

   node game/test/phonefit/results.js [--only 568x270s,...] [--shots] [--ref <commit>] [--label after]
   LANG_QUERY=lang=zh or lang=es for the other languages.
   writes review/phonefit/results-<lang>[-<label>].json, pictures to review/phonefit/<label>/ */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SIZES, tagOf } from '../iphone/sizes.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', null), SHOTS = args.includes('--shots'), REF = arg('--ref', null), LABEL = arg('--label', REF ? 'before' : 'after');
const LANG = ((process.env.LANG_QUERY || '').match(/lang=(\w+)/) || [, 'en'])[1];
const OUT = path.join(root, 'review', 'phonefit');
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2';
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;

/* in the page: the results on screen, measured */
const MEASURE = sa => {
  const s = document.querySelector('#screens.on'), W = innerWidth, H = innerHeight, [st, sr, sb, sl] = sa, T = 0.5, TY = 3;   // a glyph box stands a px or two proud of the ink above and below (the phone's CJK face most), so a cut top to bottom is judged past 3 px
  if (!s) return { on: false };
  const shown = e => !!e && e.checkVisibility({ visibilityProperty: true, opacityProperty: false });
  const inSafe = r => r.left >= sl - T && r.top >= st - T && r.right <= W - sr + T && r.bottom <= H - sb + T;
  const box = r => [r.left, r.top, r.right, r.bottom].map(Math.round);
  const btn = [], lines = [], cut = [], short = [], small = [];
  for (const b of s.querySelectorAll('button')) { if (!shown(b)) continue; const r = b.getBoundingClientRect(); if (!r.width) continue; btn.push({ text: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), box: box(r), in: inSafe(r) }); }
  const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const text = n.textContent.replace(/\s+/g, ' ').trim(), el = n.parentElement; if (!text || !shown(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rects = [...rg.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5); if (!rects.length) continue;
    const f = parseFloat(getComputedStyle(el).fontSize); if (f < 12) small.push(text.slice(0, 30) + ' ' + f + ' px');
    for (const r of rects) {
      if (!inSafe(r)) lines.push(text.slice(0, 30) + ' ' + JSON.stringify(box(r)));
      /* cut by a box that hides its overflow: the nearest such ancestor's padding box */
      for (let a = el; a && a !== s.parentElement; a = a.parentElement) {
        const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const ar = a.getBoundingClientRect(), bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth);
        const cx0 = ar.left + bl, cx1 = ar.right - br, cy0 = ar.top + bt, cy1 = ar.bottom - bb;
        const xCut = cs.overflowX !== 'visible' && (r.left < cx0 - T || r.right > cx1 + T), yCut = cs.overflowY !== 'visible' && (r.top < cy0 - TY || r.bottom > cy1 + TY);
        if (xCut || yCut) { (getComputedStyle(el).textOverflow === 'ellipsis' || cs.textOverflow === 'ellipsis' ? short : cut).push(text.slice(0, 30) + ' in ' + (a.className || a.tagName).toString().slice(0, 24) + ' ' + JSON.stringify(box(r)) + ' > ' + JSON.stringify([cx0, cy0, cx1, cy1].map(Math.round))); break; }
      }
    }
  }
  return { on: true, kind: s.querySelector('.card.battle') ? 'race' : 'run', scrolls: s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1, btn, off: btn.filter(b => !b.in), lines: [...new Set(lines)], cut: [...new Set(cut)], short: [...new Set(short)], small: [...new Set(small)] };
};

async function measure(dir, sizes, label) {
  const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href + '?' + label);
  const env = await R.start(), out = {};
  try {
    for (const size of sizes) {
      const tag = tagOf(size), touch = size.touch !== undefined ? size.touch : true;
      const pg = await R.openPage(env, { width: size.w, height: size.h }, Q, { touch, init: size.safari ? SAFARI(size.safari === 'home') : null });
      const page = pg.page, cdp = await pg.context.newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
      await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
      const frames = n => page.evaluate(n => { const F = window.__feel; window.__clock = window.__clock || 1000; F.draw = false; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } }, n);
      const r = {};
      for (const kind of ['race', 'run']) {
        await page.evaluate(k => { const L = window.__loop; L.startRun(k === 'race' ? L.battleSpec(L.RIVALS[0].id) : L.careerSpec(0)); }, kind);
        await frames(30);
        await page.evaluate(() => window.__loop.finishNow());
        await frames(30); await new Promise(res => setTimeout(res, 1500));   // past the stars' and coins' way in
        r[kind] = await page.evaluate(MEASURE, size.sa);
        if (SHOTS) { const d = path.join(OUT, label === 'ref' ? 'before' : LABEL); fs.mkdirSync(d, { recursive: true }); await page.evaluate(() => { const F = window.__feel; F.draw = true; window.__clock += 1000 / 60; F.frame(window.__clock); }); await page.screenshot({ path: path.join(d, `${tag}-${LANG}-results-${kind}.png`), timeout: 240000 }); }
      }
      out[tag] = { size, results: r, errors: pg.errors.filter(e => !/music|media|audio|aac|m4a|decode/i.test(e)).slice(0, 4) };
      await pg.close();
      process.stdout.write('.');
    }
  } finally { await env.close(); }
  process.stdout.write('\n');
  return out;
}

const sizes = SIZES.filter(s => !ONLY || ONLY.split(',').includes(tagOf(s)));
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const judge = (out, quiet) => { let bad = 0;
  for (const [tag, o] of Object.entries(out)) for (const [kind, m] of Object.entries(o.results)) {
    const fl = !m.on ? ['no results screen'] : [...m.off.map(b => 'button off: ' + b.text + ' ' + JSON.stringify(b.box)), ...m.lines.map(x => 'line outside: ' + x), ...m.cut.map(x => 'line cut: ' + x), ...(m.scrolls ? ['scrolls'] : []), ...m.small.map(x => 'small: ' + x)];
    if (fl.length) bad++;
    if (!quiet) { say(fl.length === 0, `${tag} ${LANG} ${kind} results: ${fl.length ? fl.length + ': ' + fl.slice(0, 6).join(' | ') : 'every button and line inside, nothing cut, no scrolling, no small text'}`); if (m.short && m.short.length) console.log('     reported, not judged: cut short with an ellipsis: ' + m.short.join(' | ')); }
    else console.log(`  ${tag} ${LANG} ${kind}: ${fl.length ? fl.slice(0, 4).join(' | ') : 'clean'}`);
  }
  return bad; };
let now = null;
if (!REF || args.includes('--both')) { now = await measure(root, sizes, 'now'); judge(now, false); }
let refOut = null;
if (REF) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'phonefit-'));
  execFileSync('sh', ['-c', `git -C "${repo}" archive ${REF} crazygames | tar -x -C "${tmp}"`]);
  fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules'));
  const old = await measure(path.join(tmp, 'crazygames'), sizes, 'ref');
  console.log('the build at ' + REF + ':');
  const bad = judge(old, true);
  say(bad > 0, `known answer: ${REF} has ${bad} results screens with a fault at ${sizes.map(tagOf).join(', ')}: ${bad ? 'CAUGHT' : 'MISSED'}`);
  refOut = old;
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `results-${LANG}${REF ? '-ref' : ''}${ONLY ? '-part' : ''}.json`), JSON.stringify({ lang: LANG, ref: REF, now, refOut }, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
