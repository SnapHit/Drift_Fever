/* THE PARK TWICE THE SIZE AS SHIPPED (the default since 30 November
   2026). A stranger's address, with nothing on it but the renderer the
   sandbox needs: a first visit lands in the park twice the size (ten
   challenges, the big loop and the trap in the ground) in the faster
   loan. Known answer: ?park=1 gives main's park (eight) and main's loan.

   node game/test/park2/shipped.js */
import { serveGame } from '../feel/serve.js';
import { chromium } from 'playwright';
import fs from 'node:fs';
import * as P from './lib.js';

const exe = (() => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH; if (b) for (const d of fs.readdirSync(b)) { const p = b + '/' + d + '/chrome-linux/chrome'; if (d.startsWith('chromium-') && fs.existsSync(p)) return p; } })();
const { server, url } = await serveGame();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const read = async q => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), page = await ctx.newPage();
  await page.goto(url + '?renderer=webgl2' + q, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__loop && window.__feel && window.__feel.world && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const r = await page.evaluate(async () => {
    const C = await import('/src/park/challenges.js'), w = window.__feel.world, t = w.tune, g = window.__loop.app.ground;
    return { challenges: C.CHALLENGES.length, two: !!(g && g.park && g.park.two), width: g.bounds.maxX - g.bounds.minX, top: t ? +(t.VEHICLE.TOP_SPEED).toFixed(2) : null, car: window.__loop.carShown().id };
  });
  await ctx.close(); return r;
};
const shipped = await read(''), old = await read('&park=1');
await browser.close(); server.close();
console.log(JSON.stringify({ shipped, old }));
P.say(shipped.two && shipped.challenges === 10 && shipped.width === 681, 'as shipped, a first visit lands in the park twice the size: ' + shipped.challenges + ' challenges, ' + shipped.width + ' m across');
P.say(shipped.top > old.top * 1.25, 'in the faster loan: TOP_SPEED ' + shipped.top + ' against ' + old.top + ' with ?park=1 (' + shipped.car + ')');
P.say(!old.two && old.challenges === 8 && old.width === 300, 'known answer: ?park=1 is main\'s park, ' + old.challenges + ' challenges, ' + old.width + ' m: ' + (!old.two && old.challenges === 8 ? 'CAUGHT' : 'MISSED'));
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
