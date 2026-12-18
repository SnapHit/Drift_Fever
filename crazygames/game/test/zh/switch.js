/* THE LANGUAGE, CHOSEN AND KEPT (briefs/CHINESE.md, measure 4). The
   shipped game in the sandbox's Chromium, each case from an empty
   device:
     1. a first visit with navigator.languages ['zh-CN', 'zh'] lands in
        Chinese (<html lang="zh-Hans">, the title's career row 生涯),
        and with ['en-AU'] in English, as the game always was;
     2. the title's tile, pressed by a real click, opens the choice of
        three (since briefs/SPANISH.md) and 中文 there switches to Chinese
        at once, without a reload (a mark set on the page survives); the
        tile says EN before and 中文 after (the language in use), and it is
        remembered: a reload with
        an English browser is still Chinese; pressed again it switches
        back to English and that is remembered over a Chinese browser;
     3. ?lang=zh wins over a device that chose English, and is
        remembered (the next load without it is Chinese); ?lang=en wins
        over a Chinese browser, and is remembered;
     4. the global reset (src/reset.js), run as a new RESET.GEN does,
        wipes the game's keys and keeps the language: the next load is
        Chinese. Known answer: the reset as it was before this round
        (the branch's base, from git, run in Node against the same
        storage) wipes the choice.
   node game/test/zh/switch.js   writes review/zh/switch.json */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { start, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';
import { RESET } from '../../src/reset.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const BASE = process.env.BASE_REF || 'e1fa3b7';   // the branch's base: the brief's commit on main
const OUT = path.join(root, 'review', 'zh');
const langs = list => `Object.defineProperty(Navigator.prototype, 'languages', { get: () => ${JSON.stringify(list)} }); Object.defineProperty(Navigator.prototype, 'language', { get: () => ${JSON.stringify(list[0])} });`;
let fails = 0;
const out = {};
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok; };
const ready = page => page.waitForFunction(() => window.__ready === true && window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000, polling: 200 });
const READ = () => { const L = window.__loop; L.action('title'); const F = window.__feel; for (let i = 0; i < 3; i++) { window.__clock = (window.__clock || 1000) + 16.7; F.draw = false; F.frame(window.__clock); } const tile = document.querySelector('#screens [data-action="langs"]'); const first = document.querySelector('#screens .title .list .mi b'); let stored = null; try { stored = localStorage.getItem('driftfever.cg.lang'); } catch (e) {} return { html: document.documentElement.lang, tile: tile ? tile.querySelector('.lgw').textContent : null, row: first ? first.textContent : null, stored, mark: window.__mark || null, search: location.search.includes('lang=') }; };
const zhView = r => r.html === 'zh-Hans' && r.row === '生涯' && r.tile === '中文';
const enView = r => r.html === 'en-au' && r.row === 'Career' && r.tile === 'EN';
/* the tile opens the choice; the choice switches (briefs/SPANISH.md) */
const choose = async (page, l) => { await page.click('#screens [data-action="langs"]'); await page.click('#screens [data-action="lang"][data-arg="' + l + '"]'); };

const env = await start();
try {
  /* 1. the first visit */
  for (const [name, list, want] of [['zh', ['zh-CN', 'zh'], 'zh'], ['en', ['en-AU'], 'en'], ['en-zh', ['en-AU', 'zh-CN'], 'en'], ['zh-en', ['zh-TW', 'en'], 'zh']]) {
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init: langs(list) });
    await ready(pg.page); const r = await pg.page.evaluate(READ); out['first-' + name] = r;
    say(want === 'zh' ? zhView(r) && r.stored === null : enView(r) && r.stored === null, '1. a first visit with ' + JSON.stringify(list) + ' lands in ' + (want === 'zh' ? 'Chinese' : 'English') + ' ' + JSON.stringify(r));
    await pg.close();
  }
  /* 2. the tile, both ways, and remembered */
  {
    const pg = await openPage(env, { width: 1280, height: 720 }, SHIPPED, { init: langs(['en-AU']) });
    const page = pg.page; await ready(page);
    const before = await page.evaluate(READ); out.tileBefore = before;
    await page.evaluate(() => { window.__mark = 'kept'; });
    await choose(page, 'zh');
    await page.evaluate(() => { const F = window.__feel; for (let i = 0; i < 3; i++) { window.__clock += 16.7; F.frame(window.__clock); } });
    const after = await page.evaluate(() => { const tile = document.querySelector('#screens [data-action="langs"]'), first = document.querySelector('#screens .title .list .mi b'); let stored = null; try { stored = localStorage.getItem('driftfever.cg.lang'); } catch (e) {} return { html: document.documentElement.lang, tile: tile ? tile.querySelector('.lgw').textContent : null, row: first ? first.textContent : null, stored, mark: window.__mark || null, state: window.__loop.app.state, hud: document.querySelector('#totalL').textContent, pedal: (document.querySelector('#pads .go span') || {}).textContent || null }; });
    out.tileAfter = after;
    say(enView(before) && zhView(after) && after.mark === 'kept' && after.stored === 'zh' && after.state === 'title' && after.hud === '分', '2. the tile\'s choice (中文) switches to Chinese at once, no reload, the HUD\'s built words too, remembered: ' + JSON.stringify(after));
    await page.reload({ waitUntil: 'load' }); await ready(page);
    const re = await page.evaluate(READ); out.tileReload = re;
    say(zhView(re) && re.stored === 'zh', '2. a reload with an English browser is still Chinese ' + JSON.stringify(re));
    await choose(page, 'en');
    await page.evaluate(() => { const F = window.__feel; for (let i = 0; i < 3; i++) { window.__clock += 16.7; F.frame(window.__clock); } });
    const back = await page.evaluate(READ); out.tileBack = back;
    say(enView(back) && back.stored === 'en', '2. chosen again (English) it is English, remembered ' + JSON.stringify(back));
    await pg.close();
    /* remembered over a Chinese browser: the same storage, a browser asking for Chinese */
    const p2 = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init: langs(['zh-CN', 'zh']) + `try { localStorage.setItem('driftfever.cg.lang', 'en'); } catch (e) {}` });
    await ready(p2.page);
    const r2 = await p2.page.evaluate(READ); out.storedOverBrowser = r2;
    say(enView(r2), '2. the device\'s English is kept over a Chinese browser ' + JSON.stringify(r2));
    await p2.close();
  }
  /* 3. the address */
  {
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED + '&lang=zh', { touch: true, init: langs(['en-AU']) + `try { if (!sessionStorage.getItem('x')) { localStorage.setItem('driftfever.cg.lang', 'en'); sessionStorage.setItem('x', '1'); } } catch (e) {}` });
    const page = pg.page; await ready(page);
    const a = await page.evaluate(READ); out.addressZh = a;
    say(zhView(a) && a.stored === 'zh', '3. ?lang=zh wins over a device that chose English, and is remembered ' + JSON.stringify(a));
    const url = page.url().replace(/&lang=zh/, '');
    await page.goto(url, { waitUntil: 'load' }); await ready(page);
    const b = await page.evaluate(READ); out.addressThen = b;
    say(zhView(b) && !b.search, '3. the next load without it is Chinese ' + JSON.stringify(b));
    await pg.close();
    const pe = await openPage(env, { width: 390, height: 844 }, SHIPPED + '&lang=en', { touch: true, init: langs(['zh-CN', 'zh']) });
    await ready(pe.page); const c = await pe.page.evaluate(READ); out.addressEn = c;
    say(enView(c) && c.stored === 'en', '3. ?lang=en wins over a Chinese browser, and is remembered ' + JSON.stringify(c));
    await pe.close();
  }
  /* 4. the global reset keeps the choice (the page runs it as a new generation would: an older mark, the probe's own test switch) */
  {
    const init = langs(['en-AU']) + `window.__resetTest = true; try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('${RESET.MARK}', 'older'); localStorage.setItem('driftfever.cg.lang', 'zh'); localStorage.setItem('driftfever.cg.sound', 'off'); } } catch (e) {}`;
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init });
    await ready(pg.page);
    const r = await pg.page.evaluate(READ), gone = await pg.page.evaluate(() => window.__loop.resetDone);
    out.reset = { r, gone };
    say(Array.isArray(gone) && gone.includes('driftfever.cg.sound') && !gone.includes('driftfever.cg.lang') && zhView(r) && r.stored === 'zh', '4. the reset wiped ' + JSON.stringify(gone) + ' and kept the language: ' + JSON.stringify(r));
    await pg.close();
  }
} finally { await env.close(); }

/* 4, the known answer: the reset as it was, from git, in Node against a storage holding the choice */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zh-reset-'));
  fs.writeFileSync(path.join(tmp, 'reset.mjs'), execFileSync('git', ['-C', repo, 'show', BASE + ':crazygames/game/src/reset.js']));
  const store = new Map([[RESET.MARK, 'older'], ['driftfever.cg.lang', 'zh'], ['driftfever.cg.sound', 'off']]);
  const ls = { get length() { return store.size; }, key: i => [...store.keys()][i], getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  globalThis.window = { localStorage: ls };
  const m = await import(pathToFileURL(path.join(tmp, 'reset.mjs')).href);
  delete globalThis.window;
  out.knownAnswer = { base: BASE, gone: m.resetDone, langAfter: store.has('driftfever.cg.lang') ? store.get('driftfever.cg.lang') : null };
  say(Array.isArray(m.resetDone) && m.resetDone.includes('driftfever.cg.lang') && !store.has('driftfever.cg.lang'), 'known answer: the reset at ' + BASE + ' wipes the choice (' + JSON.stringify(m.resetDone) + '): CAUGHT');
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'switch.json'), JSON.stringify(out, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
