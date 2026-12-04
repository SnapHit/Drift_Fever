/* THE PARK'S HUD FITS (4 December 2026). Two overlaps left open by the
   last two rounds: the level won readout reached under the list button
   at 390 px (review/park2/REPORT.md), and the loan's first tip sat over
   the corner map on a phone (review/newplay/REPORT.md). In the park as
   shipped (the park twice the size, the loan, the map, the slider and
   pedals, the prompts' SKIP), at five sizes:
   1. the first visit's tip, as it lands, against the map, the list
      button, SKIP and the readout;
   2. every challenge's readout at its longest (its gold count or more,
      with GOLD and the gold coins beside it), against the list button,
      the map, SKIP, the tip and the score;
   each against every other piece on screen: the score, the speed, the
   HUD buttons, the prompt and its arrow box, the slider and pedals.
   Pass: no two of them overlap, and nothing leaves the screen.
   Known answer: the readout's width limit taken off and the tip put
   back over the map (main before this change, MAIN_REF=f2124c8) is
   caught at 390x844.

   node game/test/park2/hudfit.js   writes review/park2/hudfit.json */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as P from './lib.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const SIZES = [{ width: 390, height: 844 }, { width: 360, height: 780 }, { width: 412, height: 915 }, { width: 844, height: 390 }, { width: 1280, height: 720 }];
const Q = 'start=park&map=1&pads=2&park=2&first=2';

const PAGE = `return (async () => {
  const F = window.__feel, L = window.__loop, H = F.hud; F.draw = false; window.__clock = window.__clock || 1000;
  const frames = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  frames(4);
  const C = await import('/src/park/challenges.js'), K = L.LOOP.PARK;
  const R = s => { const e = document.querySelector(s); if (!e || e.hidden || e.closest('[hidden]')) return null; const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const T = (...ss) => { const rs = ss.map(q => { const e = document.querySelector(q); if (!e || !e.textContent) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }).filter(Boolean); if (!rs.length) return null; const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y)); return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y }; };   // the score's own glyphs, not its full width boxes
  const U = (...ss) => { const rs = ss.map(R).filter(Boolean); if (!rs.length) return null; const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y)); return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y }; };
  const pieces = () => ({ tip: R('#parktip'), readout: R('#park'), list: R('#plist'), map: R('#map'), skip: R('#skip'), score: T('#totalN', '#totalL'), speed: R('#readout'), exit: R('#exit'), fs: R('#fs'), snd: R('#snd'), restart: R('#restart'),
    prompt: R('#onboard .prompt'), info: R('#onboard .info'), slider: R('#pads .slider'), brake: R('#pads .brake'), go: R('#pads .go') });
  const out = { landing: pieces(), tipText: document.querySelector('#parktip').textContent, readouts: {} };
  for (const c of C.CHALLENGES) {
    const gold = K.TARGETS ? K.TARGETS[c.id][2] : null;
    const v = Math.max(gold || 0, c.id === 'chain' ? 99999 : c.id === 'slide' ? 9999 : c.id === 'wall' ? 999 : c.id === 'trap' || c.id === 'gate' ? 299 : 99);
    { const t = document.querySelector('#totalN'); t.textContent = '124606'; t.dataset.len = '6'; }   // a long session's total, as the HUD writes it
    H.parkWon({ id: c.id, label: c.label, level: 'gold', coins: Math.max(...K.COINS[c.id]), seconds: 3 });
    H.park({ id: c.id, value: v, level: 3 }, c.label, C.sayValue(c.id, v), 3, 1 / 60);
    await new Promise(r => setTimeout(r, 500));   // past the won pop
    out.readouts[c.id] = { text: document.querySelector('#park').textContent, ...pieces() };
  }
  return out;
})();`;

function overlaps(a, b) { return a && b && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5; }
function judge(p, vw, vh) {
  const bad = [], names = Object.keys(p).filter(k => p[k] && typeof p[k] === 'object' && 'w' in p[k]);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (overlaps(p[names[i]], p[names[j]])) bad.push(names[i] + ' over ' + names[j]);
  for (const n of names) { const r = p[n]; if (r.x < -0.5 || r.y < -0.5 || r.x + r.w > vw + 0.5 || r.y + r.h > vh + 0.5) bad.push(n + ' off screen'); }
  return bad;
}

async function measure(dir) {
  const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href + '?' + path.basename(dir));
  const env = await R.start(), out = {};
  try {
    for (const vp of SIZES) {
      const pg = await R.openPage(env, vp, Q, { touch: true });
      const r = await pg.page.evaluate(new Function(PAGE));
      out[vp.width + 'x' + vp.height] = { ...r, errors: pg.errors.slice(0, 3) };
      await pg.close();
    }
  } finally { await env.close(); }
  return out;
}

const now = await measure(root);
const ref = process.env.MAIN_REF || 'f2124c8';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hudfit-'));
execFileSync('sh', ['-c', `git -C "${repo}" archive ${ref} crazygames music 2>/dev/null | tar -x -C "${tmp}" || git -C "${repo}" archive ${ref} crazygames | tar -x -C "${tmp}"`]);
fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules'));
const old = await measure(path.join(tmp, 'crazygames'));

const report = { now: {}, old: {} };
for (const [k, r] of Object.entries(now)) {
  const [vw, vh] = k.split('x').map(Number);
  const landBad = judge(r.landing, vw, vh), readBad = {};
  for (const [id, p] of Object.entries(r.readouts)) { const b = judge(p, vw, vh); if (b.length) readBad[id + ' "' + p.text + '"'] = b; }
  report.now[k] = { landing: landBad, readouts: readBad };
  P.say(r.landing.tip && landBad.length === 0, k + ': the first visit\'s tip shows and overlaps nothing (' + (landBad.join(', ') || 'clear') + ')');
  P.say(Object.keys(readBad).length === 0, k + ': every readout at its longest overlaps nothing (' + (Object.entries(readBad).map(([a, b]) => a + ': ' + b.join(', ')).join('; ') || 'clear') + ')');
  P.say(r.errors.length === 0, k + ': no page errors (' + r.errors.join(' | ') + ')');
}
const o = old['390x844'];
const oldLand = judge(o.landing, 390, 844), oldRead = Object.values(o.readouts).map(p => judge(p, 390, 844)).filter(b => b.length);
report.old = { ref, landing: oldLand, readouts: oldRead.length };
const caught = oldLand.length > 0 && oldRead.length > 0;
P.say(caught, 'known answer: ' + ref + ' at 390x844, the tip ' + (oldLand.join(', ') || 'clear') + ', and ' + oldRead.length + ' readouts overlapping: ' + (caught ? 'CAUGHT' : 'MISSED'));
P.writeJson('hudfit.json', { report, now, old });
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
