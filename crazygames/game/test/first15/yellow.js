/* THE NEW PLAYER'S CAREER CAR IN THE LOAN'S COLOUR (6 December 2026, by
   the author's word: "once the new player starts the first mission of
   the career, their car should be coloured yellow to make the transition
   from the stunt park car to the career car less jarring"). A stranger's
   address as it ships, from an empty profile, on a phone on its side:
   1. it lands in the park in the loan, in amber;
   2. through the arch (park-exit), career track 1 starts in the starter
      painted amber, the loan's colour, and the save keeps it;
   3. that run left unfinished and the page reloaded, it still lands in
      the park, as a save that has only driven the park does;
   4. a returning player (a career run finished, the starter in cyan)
      keeps cyan when a career run starts; and one in any other paint
      keeps it;
   Known answer: ?clean=1 (the game before the clean first minute) keeps
   the new player's starter cyan, caught.

   node game/test/first15/yellow.js */
import { serveGame } from '../feel/serve.js';
import { chromium } from 'playwright';
import fs from 'node:fs';
import { NEWPLAY } from '../../src/tune.js';

const exe = (() => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH; if (b) for (const d of fs.readdirSync(b)) { const p = b + '/' + d + '/chrome-linux/chrome'; if (d.startsWith('chromium-') && fs.existsSync(p)) return p; } })();
const { server, url } = await serveGame();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const settle = page => page.waitForFunction(() => window.__loop && window.__feel && window.__loop.app && (window.__loop.app.state === 'free' || window.__loop.app.state === 'title'), null, { timeout: 180000 });
const look = page => page.evaluate(() => ({ state: window.__loop.app.state, shown: window.__loop.carShown(), saved: window.__loop.save.state.cars.starter.paint, car: window.__loop.save.state.car }));
const Q = '?renderer=webgl2&start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';

async function journey(q) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), page = await ctx.newPage(), out = {};
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + (q ? Q.replace('clean=2', q) : Q), { waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.landed = await look(page);
  await page.evaluate(() => window.__loop.action('park-exit'));
  await page.waitForFunction(() => window.__loop.app.state !== 'free', null, { timeout: 120000 });
  out.career = await look(page);
  out.career.spec = await page.evaluate(() => window.__loop.app.spec && window.__loop.app.spec.key);
  await page.evaluate(() => window.__loop.action('title')); await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await settle(page);
  out.reload = await look(page);
  out.errors = errors.slice(0, 3);
  await ctx.close(); return out;
}
async function returning(paint) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), page = await ctx.newPage();
  await page.goto(url + Q.replace('start=park', 'start=title'), { waitUntil: 'load', timeout: 120000 }); await settle(page);
  const r = await page.evaluate(paint => { const L = window.__loop, S = L.save; S.careerResult(0, 1, 500); S.setPaint('starter', paint); L.startRun(L.careerSpec(1)); return { shown: L.carShown(), saved: S.state.cars.starter.paint }; }, paint);
  await ctx.close(); return r;
}

try {
  const now = await journey(''), old = await journey('clean=1');
  const want = NEWPLAY.STARTER_PAINT;
  say(now.landed.state === 'free' && now.landed.shown.id === 'driftbuild' && now.landed.shown.paint === 'amber', '1. a first visit lands in the park in the loan, ' + now.landed.shown.id + ' in ' + now.landed.shown.paint);
  say(now.career.state === 'run' || now.career.state === 'countdown' || /^career|first/.test(now.career.spec || ''), '   through the arch a career run starts (' + now.career.state + ', ' + now.career.spec + ')');
  say(now.career.shown.id === 'starter' && now.career.shown.paint === want && now.career.saved === want, '2. the career run is in the starter in ' + now.career.shown.paint + ', the save keeps ' + now.career.saved + ' (wanted ' + want + ', the loan\'s colour)');
  say(now.reload.state === 'free', '3. left unfinished and reloaded, it lands in the ' + (now.reload.state === 'free' ? 'park again' : now.reload.state));
  const cy = await returning('cyan'), li = await returning('lime');
  say(cy.shown.paint === 'cyan' && cy.saved === 'cyan', '4. a returning player in cyan keeps cyan at a career run (' + cy.shown.paint + ')');
  say(li.shown.paint === 'lime' && li.saved === 'lime', '   and one in lime keeps lime (' + li.shown.paint + ')');
  say(old.career.shown.paint === 'cyan', 'known answer: ?clean=1 keeps the new player\'s starter cyan (' + old.career.shown.paint + '): ' + (old.career.shown.paint === 'cyan' ? 'CAUGHT' : 'MISSED'));
  say(!now.errors.length && !old.errors.length, 'no page errors ' + now.errors.concat(old.errors).join(' | '));
} finally { await browser.close(); server.close(); }
console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
