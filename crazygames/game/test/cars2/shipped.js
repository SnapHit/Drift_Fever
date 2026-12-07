/* EVERY CAR ON ROUND 2'S HANDLING AS SHIPPED (the default since 5
   December 2026, src/cars2.js). A stranger's address, with nothing on it
   but the renderer the sandbox needs: the switch reads on, and each of
   the four paid cars, as the player drives it on the slider, takes round
   2's handling (cars2Car in physics/profile.js) at its own revision
   (carRev, CARS2.REV). Known answer: ?cars=1 is every car as before,
   caught when all four read off at their roster revisions.

   node game/test/cars2/shipped.js */
import { serveGame } from '../feel/serve.js';
import { chromium } from 'playwright';
import fs from 'node:fs';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const exe = (() => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH; if (b) for (const d of fs.readdirSync(b)) { const p = b + '/' + d + '/chrome-linux/chrome'; if (d.startsWith('chromium-') && fs.existsSync(p)) return p; } })();
const { server, url } = await serveGame();
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const read = async q => {
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true }), page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '?renderer=webgl2' + q, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__loop && window.__loop.app && window.__loop.app.profile, null, { timeout: 180000 });
  const r = await page.evaluate(async () => {
    const S = await import('/src/cars2.js'), P = await import('/src/physics/profile.js'), R = await import('/src/garage/roster.js'), T = await import('/src/tune.js'), U = await import('/src/turn.js');
    const profile = window.__loop.app.profile;   // want: the turn (src/turn.js, the default since 7 December 2026) adds a thousand of its revision
    return { on: S.CARS2_ON, controls: profile.controls, cars: ['hatch', 'tourer', 'fastback', 'driftbuild'].map(id => ({ id, two: P.cars2Car(id, profile), rev: R.carRev(id, profile), want: T.CARS2.REV[id] + (U.TURN_ON ? 1000 * T.TURN.rev : 0) })), starterTwo: P.cars2Car('starter', profile) };
  });
  await ctx.close(); return { ...r, errors };
};
const shipped = await read(''), old = await read('&cars=1');
await browser.close(); server.close();
console.log(JSON.stringify({ shipped, old }));
say(shipped.on && shipped.cars.every(c => c.two && c.rev === c.want), 'as shipped, all four paid cars on round 2\'s handling (' + shipped.controls + '): ' + shipped.cars.map(c => c.id + ' ' + (c.two ? 'on' : 'off') + ' rev ' + c.rev).join(', '));
say(!shipped.starterTwo, 'the starter is not taken by it (it has round 2 of its own)');
say(!shipped.errors.length && !old.errors.length, 'no page errors (' + shipped.errors.concat(old.errors).join('; ') + ')');
say(!old.on && old.cars.every(c => !c.two && c.rev !== c.want), 'known answer: ?cars=1 reads every car as before (' + old.cars.map(c => c.id + ' rev ' + c.rev).join(', ') + '): ' + (!old.on && old.cars.every(c => !c.two) ? 'CAUGHT' : 'MISSED'));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
