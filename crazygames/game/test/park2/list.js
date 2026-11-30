/* PARK 2: THE LIST AND THE TITLE WITH TEN CHALLENGES (briefs/PARK-2.md,
   the playground's measure 6 with the switch). At 390x844, 844x390,
   800x450 and 1280x720, with ?park=2: the title's STUNT PARK button says
   "0 of 30" and nothing is cut off; the list from the title has all ten
   cards, every button at least 44 px both ways, nothing scrolls
   sideways, every card comes fully into view by scrolling the list, no
   words cut off, DRIVE on the screen (the playground's own check,
   game/test/park/layout.js, read from its source and run here); the
   two new cards say their targets and coins. Known answer: without the
   switch the same check counts eight cards and "of 24", not ten.

   node game/test/park2/list.js   writes review/park2/list.json and shots/<size>-list.png */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as P from './lib.js';

const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'park', 'layout.js'), 'utf8');
const LIST = src.slice(src.indexOf('const LIST = `') + 'const LIST = `'.length, src.indexOf('`;', src.indexOf('const LIST = `')));
const env = await P.start(), out = {};
for (const [name, q] of [['two', 'park=2'], ['main', '']]) for (const vp of P.SIZES) {
  const t = P.tag(vp), pg = await P.parkPage(env, vp, q), page = pg.page;
  const title = await page.evaluate(() => { const b = document.querySelector('.parkbtn'), s = b.querySelector('small'), r = b.getBoundingClientRect(); return { line: s.textContent, h: Math.round(r.height), fits: s.scrollWidth <= s.clientWidth + 1 && r.right <= window.innerWidth }; });
  await page.evaluate(() => { window.__loop.action('park'); });
  const L = await page.evaluate(new Function(LIST));
  const cards = await page.evaluate(() => [...document.querySelectorAll('#screens .screen.park .pcard')].map(c => c.textContent.replace(/\s+/g, ' ').trim()));
  if (name === 'two') await page.screenshot({ path: path.join(P.shots2, t + '-list.png') });
  out[name + ' ' + t] = { title, list: L, cards };
  const ok = L.small.length === 0 && L.off === 0 && L.sideways.doc <= 0 && L.sideways.screens <= 0 && L.sideways.list <= 0 && L.allSeen && L.cut.length === 0 && L.goOn && L.pageScrolls <= 0;
  if (name === 'two') {
    P.say(/0 of 30/.test(title.line) && title.fits && title.h >= 44, t + ' the title\'s button: "' + title.line + '", ' + title.h + ' px, nothing cut off');
    P.say(ok && L.cards === 10, t + ' the list: ' + L.cards + ' cards, ' + L.buttons + ' buttons, none under 44 px' + (L.small.length ? ' (SMALL ' + JSON.stringify(L.small) + ')' : '') + ', nothing sideways, every card into view, no words cut off' + (L.cut.length ? ' (CUT ' + L.cut.join(', ') + ')' : '') + ', DRIVE on the screen');
    P.say(cards.some(c => /BIG LOOP.*4 cones.*16 cones.*40 cones/.test(c)) && cards.some(c => /SPEED TRAP.*150 km\/h.*190 km\/h.*225 km\/h/.test(c)), t + ' the new cards say their targets: ' + cards.filter(c => /BIG LOOP|SPEED TRAP/.test(c)).map(c => c.slice(0, 90)).join(' | '));
  } else P.say(L.cards === 8 && /0 of 24/.test(title.line), 'known answer, ' + t + ': without the switch the list has ' + L.cards + ' cards and the title says "' + title.line + '"');
  P.say(!pg.errors.length, name + ' ' + t + ': no page errors ' + (pg.errors[0] || ''));
  await pg.close();
}
await P.finish(env, 'list.json', out);
