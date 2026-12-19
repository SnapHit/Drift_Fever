/* THE REACTIONS PICKER OPEN, PICTURED AND ITS WORDS MEASURED
   (briefs/PHONE-FIT.md 1). iphone/fit.js with LIVE_QUERY=live=on judges
   where the open picker stands against everything else; this takes the
   picture of it at the sizes it failed, in a language, and checks what
   fit.js does not: every reaction's words inside its own button (a
   narrower button wraps them to more lines).
   Known answers: --ref 06e02c7 shows the picker over the speed, R and the
   list button (fit.js counts it; here it is the picture); --ref f5f06f0
   (the row in equal tenths) breaks ¡Sígueme! in Spanish, caught.

   node game/test/phonefit/picker.js [--only 852x393h,...] [--ref <commit>] [--label <folder>]
   LANG_QUERY=lang=zh or lang=es; pictures to review/phonefit/<before|after>/<size>-<lang>-picker.png */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SIZES, tagOf } from '../iphone/sizes.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', '852x393h,874x402h,956x440h,844x390t'), REF = arg('--ref', null);
const LANG = ((process.env.LANG_QUERY || '').match(/lang=(\w+)/) || [, 'en'])[1];
const OUT = path.join(root, 'review', 'phonefit', arg('--label', REF ? 'before' : 'after'));
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=on';
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;

let dir = root;
if (REF) { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'phonefit-')); execFileSync('sh', ['-c', `git -C "${repo}" archive ${REF} crazygames | tar -x -C "${tmp}"`]); fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules')); dir = path.join(tmp, 'crazygames'); }
const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href);
const env = await R.start();
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
fs.mkdirSync(OUT, { recursive: true });
try {
  for (const size of SIZES.filter(s => ONLY.split(',').includes(tagOf(s)))) {
    const tag = tagOf(size), touch = size.touch !== undefined ? size.touch : true;
    const pg = await R.openPage(env, { width: size.w, height: size.h }, Q, { touch, init: size.safari ? SAFARI(size.safari === 'home') : null });
    const page = pg.page, cdp = await pg.context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
    await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const m = await page.evaluate(() => {
      const F = window.__feel; window.__clock = 1000; F.draw = true; for (let i = 0; i < 30; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
      const lb = document.querySelector('#livebar'), pk = document.querySelector('#lpick'), lc = document.querySelector('#plistL');
      if (lc) { lc.hidden = false; document.querySelector('#plist').classList.add('live'); }
      lb.hidden = false; pk.hidden = false;   // no frame after: with no room the live bar hides itself on the next one (as fit.js does it)
      const bad = [];
      for (const b of pk.querySelectorAll('button')) { const s = b.querySelector('span') || b; const g = document.createRange(); g.selectNodeContents(s); const r = g.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.left < q.left - 0.5 || r.right > q.right + 0.5 || r.top < q.top - 1 || r.bottom > q.bottom + 1) bad.push(s.textContent + ' ' + JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round)) + ' in ' + JSON.stringify([q.left, q.top, q.right, q.bottom].map(Math.round))); 
        /* a word broken across two lines (a Latin word: Chinese breaks between any two characters by right) */
        const tn = s.firstChild; if (tn && tn.nodeType === 3) { const txt = tn.textContent; for (const mm of txt.matchAll(/[A-Za-z\u00C0-\u024F¡!¿?]+/g)) { const w = document.createRange(); w.setStart(tn, mm.index); w.setEnd(tn, mm.index + mm[0].length); const tops = new Set([...w.getClientRects()].filter(x => x.width > 0.5).map(x => Math.round(x.top))); if (tops.size > 1) bad.push(mm[0] + ' broken across lines'); } } }
      const r = pk.getBoundingClientRect(), react = document.querySelector('#lreact').getBoundingClientRect();
      return { box: [r.left, r.top, r.width, r.height].map(Math.round), gap: Math.round(react.top - r.bottom), words: [...pk.querySelectorAll('button')].map(b => b.textContent.replace(/^\d/, '')).join(' | '), bad };
    });
    await page.screenshot({ path: path.join(OUT, `${tag}-${LANG}-picker.png`), timeout: 240000 });
    say(m.bad.length === 0, `${tag} ${LANG} every reaction's words inside its button, no word broken (picker at ${m.box.join(',')}, ${m.gap} px above the reactions button): ${m.bad.join(' | ') || 'yes'}`);
    await pg.close();
  }
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
