/* THE WORLD'S WORDS FIT (briefs/CHINESE.md, measure 2). Every line of
   letters the game draws on a canvas for the 3D world (the park's bands
   and beams with their second lines, the practice lines and the arch's
   lines on the ground, the slalom's speed, the sponsors' boards and the
   start banner) is recorded as it is drawn, through the canvas's own
   fillText: its words, its font, the span it was given (fillText's
   maxWidth, the canvas's room for it) and the width those words take in
   that font (measureText). A line wider than its span is squeezed to fit
   by the canvas, so it runs past its span. The shipped game lands in
   the park and then shows the title (whose track carries the boards),
   in Chinese and in English, at 844x390.
   The English is fitted by that squeeze, on purpose: the ground's
   lines are drawn long so they read from a low camera as a road's
   markings do, and 18 of its 36 lines are wider than their span (the
   practice line three times). So the bar, line for line in the order
   the world draws them: no Chinese line runs further past its span
   than the English line it replaces; and every line is Chinese (none
   left in English but the names that stay, DRIFT FEVER, SNAPHIT and
   the slalom's KM/H), and the fonts asked for carry CJK glyphs here
   (document.fonts.check). Reported: how many Chinese lines are wider
   than their span at all.
   Known answer: the widest Chinese line, twice over, drawn into its own
   span, runs further past it than its English and is caught.

   node game/test/zh/world.js   writes review/zh/world.json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { start, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..');
const OUT = path.join(root, 'review', 'zh');
const RECORD = `(() => {
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText;
  window.__lines = [];
  P.fillText = function (text, x, y, maxWidth) {
    try { if (/\\S/.test(String(text)) && this.canvas && this.canvas.width >= 256 && !(this.canvas.closest && this.canvas.closest('#hud, #map, #screens'))) { const w = this.measureText(String(text)).width; window.__lines.push({ text: String(text), font: this.font, span: maxWidth === undefined ? null : Math.round(maxWidth), width: Math.round(w), canvas: this.canvas.width + 'x' + this.canvas.height }); } } catch (e) {}
    return maxWidth === undefined ? fill.call(this, text, x, y) : fill.call(this, text, x, y, maxWidth);
  };
})();`;
const STAY = /^(DRIFT FEVER|SNAPHIT)$/;
let fails = 0;
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok; };
const env = await start(), res = {};
try {
  for (const lang of ['zh', 'en']) {
    const pg = await openPage(env, { width: 844, height: 390 }, SHIPPED + '&lang=' + lang, { touch: true, init: RECORD });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000, polling: 200 });
    const r = await pg.page.evaluate(() => {
      const L = window.__loop, F = window.__feel; L.action('title'); for (let i = 0; i < 3; i++) { window.__clock = (window.__clock || 1000) + 16.7; F.draw = false; F.frame(window.__clock); }
      const seen = new Map(); for (const l of window.__lines) { const k = l.text + '|' + l.font + '|' + l.span; if (!seen.has(k)) seen.set(k, l); }
      const fonts = [...new Set([...seen.values()].map(l => l.font))].map(f => ({ font: f, cjk: document.fonts.check(f, '甜甜圈生涯') }));
      /* the known answer: the widest Chinese line drawn, twice over, into its own span */
      const band = [...seen.values()].filter(l => l.span && /[一-鿿]/.test(l.text)).sort((a, b) => b.width - a.width)[0];
      let known = null;
      if (band) { const c = document.createElement('canvas'); c.width = 1536; c.height = 256; const g = c.getContext('2d'); g.font = band.font; window.__lines = []; g.fillText(band.text + band.text, 0, 0, band.span); known = window.__lines[0]; }
      return { lines: [...seen.values()], fonts, known };
    });
    res[lang] = r;
    await pg.close();
  }
} finally { await env.close(); }

const over = l => l.span !== null && l.width > l.span;
const zh = res.zh.lines, en = res.en.lines;
const english = zh.filter(l => /[A-Za-z]{2,}/.test(l.text.replace(/KM\/H/g, '')) && !STAY.test(l.text));
console.log('Chinese: ' + zh.length + ' lines drawn');
for (const l of zh) console.log('  ' + (over(l) ? 'OVER ' : '     ') + '"' + l.text + '" ' + l.width + ' of ' + (l.span === null ? 'no span' : l.span) + ' px (' + l.font.replace(/,.*$/, '') + ', ' + l.canvas + ')');
const ratio = l => (l.span ? l.width / l.span : 0);
const pairs = zh.map((l, i) => ({ zh: l, en: en[i] })), unmatched = pairs.filter(p => !p.en || p.en.span !== p.zh.span || p.en.font !== p.zh.font);
const worse = pairs.filter(p => p.en && ratio(p.zh) > Math.max(1, ratio(p.en)) + 1e-9);
say(zh.length >= 20 && zh.length === en.length && !unmatched.length && !worse.length, 'in Chinese no world line runs further past its span than the English it replaces (' + pairs.length + ' lines matched' + (unmatched.length ? ', ' + unmatched.length + ' unmatched' : '') + (worse.length ? '; worse: ' + worse.map(p => '"' + p.zh.text + '" ' + ratio(p.zh).toFixed(2) + ' against "' + p.en.text + '" ' + ratio(p.en).toFixed(2)).join(', ') : '') + '); ' + zh.filter(over).length + ' Chinese lines wider than their span at all, the most ' + Math.max(...zh.map(ratio)).toFixed(2) + ' (the English: ' + en.filter(over).length + ', the most ' + Math.max(...en.map(ratio)).toFixed(2) + ')');
say(english.length === 0, 'every world line is Chinese but the names that stay' + (english.length ? ': ' + english.map(l => l.text).join(' | ') : ''));
say(res.zh.fonts.every(f => f.cjk), 'the fonts asked for carry CJK glyphs here: ' + res.zh.fonts.map(f => f.font.replace(/,.*$/, '') + ' ' + f.cjk).join(', '));
console.log('English, reported: ' + en.filter(over).length + ' of ' + en.length + ' lines over their span, squeezed to fit as the English always was: ' + en.filter(over).map(l => '"' + l.text + '" ' + l.width + '/' + l.span).join(', '));
const k = res.zh.known;
const kEn = k ? en.find((l, i) => zh[i] && zh[i].span === k.span && zh[i].font === k.font && zh[i].text + zh[i].text === k.text) : null;
say(!!k && !!kEn && ratio(k) > Math.max(1, ratio(kEn)), 'known answer: "' + (k ? k.text : '') + '" in the same span runs further past it (' + (k ? ratio(k).toFixed(2) : '?') + ') than its English "' + (kEn ? kEn.text : '?') + '" (' + (kEn ? ratio(kEn).toFixed(2) : '?') + '): caught');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'world.json'), JSON.stringify(res, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
