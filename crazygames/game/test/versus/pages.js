/* THE GAME ITSELF, RACING ANOTHER PERSON (briefs/VERSUS.md): real pages
   in the sandbox's Chromium against the real Worker, shared by race.js,
   friend.js, quick.js and fit.js. The pages run in real time on their own
   frames, as on a phone (nothing here hands them a clock), with the
   drawing left out unless a picture is wanted, since software drawing
   takes most of a second a frame. */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { RESET } from '../../src/reset.js';

export async function openBrowser() {
  const b = process.env.PLAYWRIGHT_BROWSERS_PATH, exe = b && fs.readdirSync(b).map(x => b + '/' + x + '/chrome-linux/chrome').find(p => /chromium-/.test(p) && fs.existsSync(p));
  return chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
}
/* a save with a star, so the way in is there, and coins of its own */
export const STARRED = { v: 1, coins: 500, career: { 0: { stars: 2, best: 9000 } }, onboarded: true, park: { won: {}, seen: true } };

/* o: { q (the address), size, lang, save (merged over the default save), test (false: the mode is not told to run), calls ('0': off), ctx (use this one: a page opened again), share ('sheet', 'none') } */
export async function openPage(browser, origin, o) {
  const x = o || {}, size = x.size || { width: 412, height: 785 };
  const ctx = x.ctx || await browser.newContext({ viewport: size, hasTouch: !x.desk, isMobile: !x.desk, locale: 'en-AU', permissions: ['clipboard-read', 'clipboard-write'] });
  if (!x.ctx) {
    if (x.test !== false) await ctx.addInitScript(() => { window.__vsTest = true; window.__boardTest = true; });
    await ctx.addInitScript(s => { try { if (!localStorage.getItem('probe.seeded')) { localStorage.setItem('probe.seeded', '1'); localStorage.setItem(s.mark, s.gen); if (s.save) localStorage.setItem('driftfever.cg.save.v1', JSON.stringify(s.save)); if (s.lang) localStorage.setItem('driftfever.cg.lang', s.lang); if (s.calls) localStorage.setItem('driftfever.cg.calls', s.calls); if (s.key) localStorage.setItem('driftfever.cg.board', s.key); } } catch (e) { /* no storage */ } }, { save: x.save === undefined ? STARRED : x.save, lang: x.lang, calls: x.calls, key: x.key, mark: RESET.MARK, gen: RESET.GEN });
    if (x.share) await ctx.addInitScript(() => { window.__shared = []; Object.defineProperty(navigator, 'share', { configurable: true, value: d => { window.__shared.push(d); return Promise.resolve(); } }); });
  }
  const page = await ctx.newPage(), errors = [], calls = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/live/')) calls.push(r.method() + ' ' + u.pathname + u.search); });
  const P = { ctx, page, errors, calls, size };
  P.goto = async q => {
    await page.goto(origin + '/?renderer=webgl2' + (q ? '&' + q : ''), { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__loop && window.__ready, null, { timeout: 180000, polling: 200 });
    await page.evaluate(() => { window.__feel.draw = false; });
  };
  P.ev = (f, a) => page.evaluate(f, a);
  P.until = (f, ms, a) => page.waitForFunction(f, a === undefined ? null : a, { timeout: ms || 20000, polling: 50 }).then(h => h.jsonValue());
  P.text = sel => page.evaluate(s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
  /* a real tap on the thing */
  P.tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 20000 }); if (x.desk) await l.click({ timeout: 20000 }); else await l.tap({ timeout: 20000 }); };
  P.shot = async file => { await page.evaluate(() => { window.__feel.draw = true; }); await page.waitForTimeout(1500); await page.screenshot({ path: file, timeout: 120000 }); await page.evaluate(() => { window.__feel.draw = false; }); };
  /* the scripted driver at the wheel, with the numbers a search found for this track (players.json), or none */
  P.drive = (player, drive) => page.evaluate(([k, d]) => { window.__feel.setDriver(k ? { player: k, drive: d || undefined } : null); }, [player || null, drive || null]);
  P.state = () => page.evaluate(() => { const L = window.__loop, V = L.versus.V, R = V.race; return { app: L.app.state, screen: V.screen, why: V.why, open: V.open, race: R && { state: R.S.state, seat: R.S.seat, n: R.S.n, track: R.S.track, code: R.S.code, clock: R.clock(), rtt: R.S.clock.rtt }, run: V.run && { kind: V.run.kind, home: V.run.home, place: V.run.place, gap: V.run.gap, dist: V.run.dist, lost: V.run.lost, name: V.run.name } }; });
  if (x.q !== null) await P.goto(x.q);
  return P;
}
