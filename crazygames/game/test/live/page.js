/* SHARED BY THE LIVE BROWSER PROBES: the shipped game (every default as
   driftfever.com serves it) opened from wrangler dev's own origin, so its
   /live/ requests reach the real Worker and room, in the sandbox's
   Chromium; frames advanced by the probe (feel/lib.js), the network on
   the page's own clock. */
import { start as feelStart, openPage } from '../feel/lib.js';
import { sleep } from './lib.js';

export const SHIPPED = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&turn=2';

export async function browser() { const env = await feelStart(); env.server.close(); return env; }

/* a page on origin (wrangler dev or the delay proxy), the shipped game plus extra query */
export async function livePage(env, origin, viewport, extra, opts) {
  const e = { browser: env.browser, url: origin + '/' };
  const p = await openPage(e, viewport || { width: 844, height: 390 }, SHIPPED + (extra ? '&' + extra : ''), opts);
  await p.page.evaluate(() => { window.__clock = performance.now(); });
  return p;
}

/* advance frames for ms of real time, as fast as the page draws them, running fn (in the page) after each; returns what fn returned */
export async function runFor(page, ms, fnSource, draw) {
  return page.evaluate(async ({ ms, fnSource, draw }) => {
    const F = window.__feel, fn = fnSource ? new Function('F', 'L', fnSource) : null, out = [];
    F.draw = !!draw;
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      const now = performance.now();
      window.__clock = Math.max(window.__clock + 1, now);
      F.frame(window.__clock);
      if (fn) { const r = fn(F, window.__loop); if (r !== undefined) out.push(r); }
      await new Promise(r => setTimeout(r, draw ? 0 : 12));
    }
    return out;
  }, { ms, fnSource: fnSource || null, draw: !!draw });
}
export { sleep };
