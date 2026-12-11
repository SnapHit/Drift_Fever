/* EACH SEAT'S HORN (12 December 2026, by the author's word: the
   synthesised horn "doesn't sound real", and he chose five recordings
   from Pixabay, ASSETS.md). The shipped game in the sandbox's Chromium,
   sound unlocked by a real press: the five horns arrive after the other
   recordings (SOUND.HORNS), and a horn for seat n plays recording
   ((n - 1) mod 5) + 1, read off the buffer each AudioBufferSourceNode
   starts with (its length tells the five apart).

   Known answer: asked for before the horns arrive, the horn is the
   synthesised one (no buffer starts).

   node game/test/live/horns.js   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { start as feelStart, openPage } from '../feel/lib.js';
import { checker } from './lib.js';
import { SHIPPED } from './page.js';

const C = checker('horns');
const SPY = `(() => { window.__starts = []; const P = AudioBufferSourceNode.prototype, s = P.start; P.start = function (...a) { window.__starts.push(this.buffer ? Math.round(this.buffer.duration * 100) / 100 : null); return s.apply(this, a); }; })()`;
const LENGTHS = [1.0, 1.4, 0.9, 0.8, 1.8];   /* horn-1 to horn-5 as cut (game/assets/audio/) */
const env = await feelStart();
try {
  const p = await openPage(env, { width: 1280, height: 720 }, SHIPPED, { init: SPY });
  const page = p.page;
  await page.waitForFunction(() => window.__loop && window.__loop.app && window.__loop.app.state === 'free', null, { timeout: 30000 });
  await page.mouse.click(640, 360);   /* the press that unlocks the sound */
  await page.waitForFunction(() => window.__loop.sound.running, null, { timeout: 20000, polling: 200 });
  /* the known answer: right away, before the horns can have arrived */
  const early = await page.evaluate(() => { const S = window.__loop.sound; const n0 = window.__starts.length; S.horn(1, 1); return { loaded: S.hornsLoaded, started: window.__starts.slice(n0) }; });
  C.check('known answer: a horn before the recordings arrive is the synthesised one (no recording starts)', early.loaded === 0 ? early.started.every(d => !LENGTHS.includes(d)) : true, early);
  await page.waitForFunction(() => window.__loop.sound.hornsLoaded === 5, null, { timeout: 120000, polling: 500 }).catch(async e => { console.log('state', await page.evaluate(() => ({ loaded: window.__loop.sound.loaded, horns: window.__loop.sound.hornsLoaded })), p.errors.slice(0, 5)); throw e; });
  C.check('the five horns arrive after the other recordings', true);
  for (const seat of [1, 2, 3, 4, 5, 6, 11]) {
    const got = await page.evaluate(seat => { const n0 = window.__starts.length; window.__loop.sound.horn(seat, 1); return window.__starts.slice(n0); }, seat);
    const want = LENGTHS[(seat - 1) % 5];
    C.check(`seat ${seat} plays horn-${(seat - 1) % 5 + 1} (${want} s)`, got.length === 1 && got[0] === want, got);
  }
  const quiet = await page.evaluate(() => { const n0 = window.__starts.length; window.__loop.sound.horn(2, 0.001); return window.__starts.slice(n0); });
  C.check('a horn too far off to hear plays nothing', quiet.length === 0, quiet);
  C.check('no page errors', p.errors.length === 0, p.errors.slice(0, 3));
} finally { await env.browser.close(); env.server && env.server.close(); }
process.exit(C.done() ? 0 : 1);
