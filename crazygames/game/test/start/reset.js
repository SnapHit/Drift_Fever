/* THE GLOBAL RESET (6 December 2026, by the author's word: wipe every
   player's progress once, so he can play a true first visit again).
   A stranger's address as it ships, on a phone on its side, in one
   browser profile across reloads, with the reset allowed under
   automation (window.__resetTest):
   1. the first load records the reset's generation;
   2. progress made after it (coins, a career result, the sound off)
      survives a reload: the reset happens once, not every load;
   3. a device that last ran an older generation (the mark put back)
      loses every key of this game on its next load and lands driving
      in the park as a first visit does, with no coins and no career;
   4. the original game's keys (driftfever.* without .cg) are untouched;
   5. (22 December 2026) ?fresh=1 wipes this device whatever generation
      it holds, keeps the language, marks it a tester's, and takes itself
      off the address, so the reload after it wipes nothing;
   6. GEN is still the last wipe's: updates no longer change it.
   Known answer: without __resetTest (automation, as every other probe)
   nothing is removed.

   node game/test/start/reset.js */
import { serveGame } from '../feel/serve.js';
import { chromium } from 'playwright';
import fs from 'node:fs';
import { RESET } from '../../src/reset.js';

const exe = (() => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH; if (b) for (const d of fs.readdirSync(b)) { const p = b + '/' + d + '/chrome-linux/chrome'; if (d.startsWith('chromium-') && fs.existsSync(p)) return p; } })();
const { server, url } = await serveGame();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const settle = page => page.waitForFunction(() => window.__loop && window.__feel && window.__loop.app && (window.__loop.app.state === 'free' || window.__loop.app.state === 'title'), null, { timeout: 180000 });
const Q = '?renderer=webgl2&start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const read = page => page.evaluate(() => ({ state: window.__loop.app.state, coins: window.__loop.save.state.coins, career: Object.keys(window.__loop.save.state.career).length, done: window.__loop.resetDone, keys: Object.keys(localStorage).sort(), classic: localStorage.getItem('driftfever.best') }));

async function run(allow) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), page = await ctx.newPage(), out = {};
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  if (allow) await ctx.addInitScript(() => { window.__resetTest = true; });
  await page.goto(url + Q, { waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.first = await read(page);
  await page.evaluate(() => { const S = window.__loop.save; S.addCoins(777); S.careerResult(0, 2, 900); localStorage.setItem('driftfever.cg.sound.v1', '0'); localStorage.setItem('driftfever.best', '12345'); });
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.kept = await read(page);
  await page.evaluate(mark => localStorage.setItem(mark, 'older'), RESET.MARK);
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.wiped = await read(page);
  await page.evaluate(() => { const S = window.__loop.save; S.addCoins(555); S.careerResult(0, 1, 400); localStorage.setItem('driftfever.cg.lang', 'es'); });
  await page.goto(url + Q + '&fresh=1', { waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.fresh = await read(page); out.fresh.href = page.url(); out.fresh.lang = await page.evaluate(() => localStorage.getItem('driftfever.cg.lang')); out.fresh.tester = await page.evaluate(k => localStorage.getItem(k), RESET.TESTER);
  await page.evaluate(() => { const S = window.__loop.save; S.addCoins(333); S.careerResult(0, 1, 400); });
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.after = await read(page);
  out.errors = errors.slice(0, 3);
  await ctx.close(); return out;
}

try {
  const r = await run(true), k = await run(false);
  say(r.first.keys.includes(RESET.MARK), '1. the first load records the generation (' + RESET.GEN + ')');
  say(r.kept.state === 'title' && r.kept.coins >= 777 && r.kept.career === 1 && r.kept.done === null, '2. progress after it survives a reload: ' + r.kept.state + ', ' + r.kept.coins + ' coins, ' + r.kept.career + ' career result, nothing removed');
  say(r.wiped.state === 'free' && r.wiped.coins === 0 && r.wiped.career === 0 && Array.isArray(r.wiped.done) && r.wiped.done.some(x => x.startsWith('driftfever.cg.save')) && r.wiped.done.includes('driftfever.cg.sound.v1'), '3. an older generation is wiped on the next load: lands in the ' + (r.wiped.state === 'free' ? 'park' : r.wiped.state) + ', ' + r.wiped.coins + ' coins, ' + r.wiped.career + ' career results; removed ' + JSON.stringify(r.wiped.done));
  say(r.wiped.classic === '12345', '4. the original game\'s key is untouched (' + r.wiped.classic + ')');
  say(k.wiped.state === 'title' && k.wiped.coins >= 777 && k.wiped.done === null, 'known answer: under automation without __resetTest nothing is removed (' + k.wiped.state + ', ' + k.wiped.coins + ' coins): ' + (k.wiped.done === null && k.wiped.coins >= 777 ? 'CAUGHT' : 'MISSED'));
  say(r.fresh.state === 'free' && r.fresh.coins === 0 && r.fresh.career === 0 && r.fresh.lang === 'es' && r.fresh.tester === '1' && !/fresh/.test(r.fresh.href), '5. ?fresh=1 starts a first visit (' + r.fresh.state + ', ' + r.fresh.coins + ' coins), keeps the language (' + r.fresh.lang + '), marks a tester (' + r.fresh.tester + ') and leaves the address');
  say(r.after.state === 'title' && r.after.coins >= 333 && r.after.career === 1 && r.after.done === null, '5. the reload after it wipes nothing (' + r.after.state + ', ' + r.after.coins + ' coins)');
  say(RESET.GEN === '2026-12-19b', '6. the generation is still the last wipe (' + RESET.GEN + ')');
  say(!r.errors.length && !k.errors.length, 'no page errors ' + r.errors.concat(k.errors).join(' | '));
} finally { await browser.close(); server.close(); }
console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
