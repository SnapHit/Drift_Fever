/* SHARED BY THE FEEL PROBES. Opens the game in headless Chromium through
   the dev server with the frame loop stubbed, so a probe advances the
   game by calling window.__feel.frame(t) with its own clock: two physics
   steps per 60 Hz frame, every time. The forced WebGL 2 path is the
   default here because the sandbox has no GPU; software rasterisation
   draws the frames, slowly, which is fine for everything but the frame
   time, and the perf probe says so. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveGame } from './serve.js';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..', '..', '..');
export const reviewDir = path.join(root, 'review', 'feel');

function findChromium() {
  if (process.env.FEEL_CHROMIUM) return process.env.FEEL_CHROMIUM;
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (base && fs.existsSync(base)) for (const d of fs.readdirSync(base)) { const p = path.join(base, d, 'chrome-linux', 'chrome'); if (d.startsWith('chromium-') && fs.existsSync(p)) return p; }
  return undefined;
}
const INIT = `(function () {
  window.requestAnimationFrame = function () { return 0; };
  window.cancelAnimationFrame = function () {};
})();`;

export async function start(opts) {
  const { server, url } = await serveGame();
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(opts && opts.args || [])] });
  return { server, url, browser, close: async () => { await browser.close(); server.close(); } };
}

export const PORTRAIT = { width: 390, height: 844 };
export const LANDSCAPE = { width: 1280, height: 720 };

/* One page. query: the query string without the ?, e.g. 'ground=track&renderer=webgl2'. */
export async function openPage(env, viewport, query, opts) {
  const context = await env.browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: !!(opts && opts.touch) });
  const page = await context.newPage();
  /* BOARD_FAKE=1: the leaderboards on, with a full board of the longest names answered here (src/board/client.js), for the probes that measure what fits */
  if (process.env.BOARD_FAKE) await page.addInitScript(() => {
    window.__boardTest = true; window.__boardFake = { name: 'Crimson Quokka 27', score: 61234 };
    const real = window.fetch, id = k => ('0000000000000' + k.toString(16)).slice(-14), top = Array.from({ length: 10 }, (_, k) => ({ id: id(k), name: 'Crimson Quokka ' + (27 + k), score: 91234 - k * 777, car: 'starter', me: false }));
    window.fetch = (u, o) => String(u).startsWith('/live/board') ? Promise.resolve(new Response(JSON.stringify({ ok: true, total: 300, top, me: { rank: 287, id: id(99), name: 'Breezy Wombat 88', score: 24123, car: 'starter' }, above: { id: id(98), name: 'Crimson Quokka 27', score: 24567 } }), { headers: { 'content-type': 'application/json' } })) : real(u, o);
  });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  if (!(opts && opts.liveLoop)) await page.addInitScript(INIT);
  if (opts && opts.init) await page.addInitScript(opts.init);   // a probe's own, before the page runs (game/test/start/iphone.js plays an iPhone's Safari)
  /* the probes measure the shared simulation with Easy hands unless they ask for Pro (Pro has been the
     default on keys since 22 November 2026; game/test/controls/ asks for it by name), and the game
     before round 2 unless they ask for it (its starter and live title have been the default since 23
     November; game/test/first/ asks by name): their tapes, scans and bars were made on the old starter */
  const q = 'renderer=webgl2' + (query ? '&' + query : '') + (/(^|&)(controls|pro)=/.test(query || '') ? '' : '&controls=easy') + (/(^|&)first=/.test(query || '') ? '' : '&first=1')
    /* the new player's three switches, the default since 30 November 2026 (src/newplay.js): asked off unless a probe names them, as the probes' presses, tapes and empty profiles were made before them */
    + (/(^|&)start=/.test(query || '') ? '' : '&start=title') + (/(^|&)map=/.test(query || '') ? '' : '&map=0') + (/(^|&)pads=/.test(query || '') ? '' : '&pads=1')
    /* the park twice the size and the faster loan, the default since 30 November 2026 (park/layout.js): asked off unless a probe names it, as the park's lines, hands and bars were made in main's park */
    + (/(^|&)park=/.test(query || '') ? '' : '&park=1')
    /* every car on round 2's handling (briefs/ALL-CARS.md, src/cars2.js): asked off unless a probe names it, as every earlier switch was */
    + (/(^|&)cars=/.test(query || '') ? '' : '&cars=1')
    /* the clean first minute (src/newplay.js CLEAN, the default since 4 December 2026): asked off unless a probe names it, as the probes' prompts, park tips and the menu's park car predate it */
    + (/(^|&)clean=/.test(query || '') ? '' : '&clean=1')
    /* the keyboard as the pedals (src/newplay.js KEYS_PEDALS, the default since 6 December 2026, evening): asked off unless a probe names it, as the probes' keys were scripted for a car that drives itself */
    + (/(^|&)keys=/.test(query || '') ? '' : '&keys=1')
    /* the turn (src/turn.js, the default since 7 December 2026): asked off unless a probe names it, as the probes' bars and tapes were made on the car's full throttle and the tyres' own grip */
    + (/(^|&)turn=/.test(query || '') ? '' : '&turn=1')
    /* the live park (briefs/PARK-LIVE.md): off here unless a probe names it; LIVE_QUERY=live=on runs any probe with live on, meeting the rooms shut (serve.js answers /live/health as the Worker does then) */
    + (process.env.LIVE_QUERY && !/(^|&)live=/.test(query || '') ? '&' + process.env.LIVE_QUERY : '')
    /* the language (briefs/CHINESE.md): LANG_QUERY=lang=zh runs any probe on the shared harness in Chinese */
    + (process.env.LANG_QUERY && !/(^|&)lang=/.test(query || '') ? '&' + process.env.LANG_QUERY : '');
  await page.goto(env.url + '?' + q, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__ready === true || (document.getElementById('fail') && !document.getElementById('fail').hidden), null, { timeout: 120000 });
  const failed = await page.evaluate(() => { const f = document.getElementById('fail'); return f && !f.hidden ? f.textContent : null; });
  if (failed) throw new Error('page failed: ' + failed);
  return { page, context, errors, close: () => context.close() };
}

/* Advance n frames at 60 Hz from the page's clock, returning what fn
   collected per frame (fn runs in the page). */
export async function runFrames(page, n, fnSource, extra) {
  return page.evaluate(({ n, fnSource, extra }) => {
    const F = window.__feel;
    const fn = fnSource ? new Function('F', 'i', 'extra', fnSource) : null;
    if (window.__clock === undefined) window.__clock = 1000;
    const out = [];
    for (let i = 0; i < n; i++) {
      window.__clock += 1000 / 60;
      F.frame(window.__clock);
      if (fn) { const r = fn(F, i, extra); if (r !== undefined) out.push(r); }
    }
    return out;
  }, { n, fnSource: fnSource || null, extra: extra || null });
}

export function stat(values) {
  const s = values.slice().sort((a, b) => a - b);
  const p = q => s[Math.min(s.length - 1, Math.floor(s.length * q))];
  return { n: s.length, p50: +p(0.5).toFixed(2), p95: +p(0.95).toFixed(2), p99: +p(0.99).toFixed(2), worst: +s[s.length - 1].toFixed(2), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2) };
}
export function writeJson(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 1)); }
