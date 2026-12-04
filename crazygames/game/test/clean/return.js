/* COMING BACK, AND THE PARK FROM THE MENU (4 December 2026), after the
   author loaded the game a second time in a private tab and landed on the
   title, and asked for the starter gone from the stunt park. From a
   stranger's address (nothing on it but the renderer the sandbox needs),
   in one browser profile, as a private tab keeps its storage until the
   last private tab is closed:
   1. the first visit lands driving in the park, in the loaned drift build;
   2. after a level won there (coins and the park seen in the save) and a
      reload, it lands driving in the park again;
   3. from the title, STUNT PARK drives the loaned drift build, not the
      starter;
   4. once a career run is finished, a visit opens on the title.
   Known answer: ?clean=1 (the game before) lands on the title at 2 and
   drives the starter at 3, caught.

   node game/test/clean/return.js */
import { serveGame } from '../feel/serve.js';
import { chromium } from 'playwright';
import fs from 'node:fs';

const exe = (() => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH; if (b) for (const d of fs.readdirSync(b)) { const p = b + '/' + d + '/chrome-linux/chrome'; if (d.startsWith('chromium-') && fs.existsSync(p)) return p; } })();
const { server, url } = await serveGame();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const settle = page => page.waitForFunction(() => window.__loop && window.__feel && window.__loop.app && (window.__loop.app.state === 'free' || window.__loop.app.state === 'title'), null, { timeout: 180000 });
const where = page => page.evaluate(() => ({ state: window.__loop.app.state, car: window.__loop.app.state === 'free' ? window.__loop.carShown().id : null, loan: !!window.__loop.loan() }));
async function journey(q) {
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true }), page = await ctx.newPage(), out = {};
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?renderer=webgl2' + q, { waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.first = await where(page);
  await page.evaluate(() => { const S = window.__loop.save; S.setParkSeen(); S.parkWin('donut', 1); S.addCoins(150); });
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.second = await where(page);
  await page.evaluate(() => { window.__loop.action('title'); }); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__loop.action('free'); }); await page.waitForFunction(() => window.__loop.app.state === 'free', null, { timeout: 120000 });
  out.menu = await where(page);
  await page.evaluate(() => { window.__loop.save.careerResult(0, 1, 500); });
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.career = await where(page);
  out.errors = errors.slice(0, 3);
  await ctx.close(); return out;
}
const now = await journey(''), old = await journey('&clean=1');
await browser.close(); server.close();
console.log(JSON.stringify({ now, old }));
say(now.first.state === 'free' && now.first.car === 'driftbuild', '1. a first visit lands driving in the park in the ' + now.first.car + (now.first.loan ? ', on loan' : ''));
say(now.second.state === 'free' && now.second.car === 'driftbuild', '2. after a level won there and a reload, it lands in the ' + (now.second.state === 'free' ? 'park again, in the ' + now.second.car : now.second.state));
say(now.menu.state === 'free' && now.menu.car === 'driftbuild' && now.menu.loan, '3. STUNT PARK from the title drives the ' + now.menu.car + (now.menu.loan ? ', on loan' : ''));
say(now.career.state === 'title', '4. once a career run is finished, a visit opens on the ' + now.career.state);
say(now.errors.length === 0, 'no page errors (' + now.errors.join(' | ') + ')');
say(old.second.state === 'title' && old.menu.car === 'starter', 'known answer: ?clean=1 lands on the ' + old.second.state + ' at 2 and drives the ' + old.menu.car + ' at 3: ' + (old.second.state === 'title' && old.menu.car === 'starter' ? 'CAUGHT' : 'MISSED'));
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
