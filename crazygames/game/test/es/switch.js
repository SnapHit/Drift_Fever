/* THREE LANGUAGES, ONE CHOICE (briefs/SPANISH.md, measure 3). The
   shipped game in the sandbox's Chromium, each case from an empty device:
     1. a first visit picks by the browser's FIRST language:
        ['es-MX', 'es'] and ['es-ES'] land in Spanish (<html lang="es">,
        the title's career row Carrera, the tile ES), ['en-AU', 'es'] in
        English, ['zh-CN'] in Chinese, and nothing is stored;
     2. the tile, by a real click, opens the choice in the bottom row's
        own space (English, Español, 中文, each in its own language, the
        row no taller or wider than before) and each choice switches at
        once without a reload (a mark on the page survives; the HUD's
        and the pedals' words too) and is remembered over the browser;
        choosing the language in use closes the choice;
     3. by the keys (the menus' ring, ui/padnav.js KEYNAV) and by a pad
        (padnav.update with a made up pad): ENTER or A on the tile opens
        the choice with the ring on the language in use, right and
        ENTER or A choose Español;
     4. ?lang=es wins over a device that chose English and is remembered;
     5. the global reset (src/reset.js), run as a new RESET.GEN does,
        keeps Spanish.
   Known answer: the language module before this round (BASE_REF, from
   git, in Node) sends ['es-MX', 'es'] to English and has no Spanish.
   node game/test/es/switch.js   writes review/es/switch.json */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { start, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';
import { RESET } from '../../src/reset.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const BASE = process.env.BASE_REF || '18e7810';   // the branch's base: the brief's commit on main
const OUT = path.join(root, 'review', 'es');
const langs = list => `Object.defineProperty(Navigator.prototype, 'languages', { get: () => ${JSON.stringify(list)} }); Object.defineProperty(Navigator.prototype, 'language', { get: () => ${JSON.stringify(list[0])} });`;
let fails = 0;
const out = {};
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok; };
const ready = page => page.waitForFunction(() => window.__ready === true && window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000, polling: 200 });
const FRAMES = () => { const F = window.__feel; for (let i = 0; i < 3; i++) { window.__clock = (window.__clock || 1000) + 16.7; F.draw = false; F.frame(window.__clock); } };
const READ = () => {
  const tile = document.querySelector('#screens [data-action="langs"]'), first = document.querySelector('#screens .title .list .mi b'), opts = document.querySelector('#screens .title .opts');
  let stored = null; try { stored = localStorage.getItem('driftfever.cg.lang'); } catch (e) {}
  const r = opts ? opts.getBoundingClientRect() : null;
  return { html: document.documentElement.lang, tile: tile ? tile.querySelector('.lgw').textContent : null, row: first ? first.textContent : null, stored, mark: window.__mark || null, state: window.__loop.app.state,
    choice: [...document.querySelectorAll('#screens .opts.picking [data-action="lang"]')].map(b => ({ arg: b.dataset.arg, text: b.textContent, lang: b.getAttribute('lang'), on: b.classList.contains('on'), ring: b.classList.contains('padfocus') })),
    row2: r ? { w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) } : null,
    hud: (document.querySelector('#totalL') || {}).textContent || null, pedal: (document.querySelector('#pads .go span') || {}).textContent || null, brake: (document.querySelector('#pads .brake span') || {}).textContent || null };
};
const TITLE = () => { window.__loop.action('title'); };
const view = { es: r => r.html === 'es' && r.row === 'Carrera' && r.tile === 'ES', en: r => r.html === 'en-au' && r.row === 'Career' && r.tile === 'EN', zh: r => r.html === 'zh-Hans' && r.row === '生涯' && r.tile === '中文' };
const CHOICE = [['en', 'English', 'en-au'], ['es', 'Español', 'es'], ['zh', '中文', 'zh-Hans']];
const choiceOk = r => r.choice.length === 3 && CHOICE.every(([a, w, l], i) => r.choice[i].arg === a && r.choice[i].text === w && r.choice[i].lang === l);

const env = await start();
try {
  /* 1. the first visit */
  for (const [name, list, want] of [['es-MX', ['es-MX', 'es'], 'es'], ['es-ES', ['es-ES'], 'es'], ['en-es', ['en-AU', 'es'], 'en'], ['zh', ['zh-CN'], 'zh']]) {
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init: langs(list) });
    await ready(pg.page); await pg.page.evaluate(TITLE); await pg.page.evaluate(FRAMES);
    const r = await pg.page.evaluate(READ); out['first-' + name] = r;
    say(view[want](r) && r.stored === null, '1. a first visit with ' + JSON.stringify(list) + ' lands in ' + want + ' ' + JSON.stringify({ html: r.html, row: r.row, tile: r.tile, stored: r.stored }));
    await pg.close();
  }
  /* 2. the tile by a real click, at a phone's size (the row's tiles are icons there) and a desktop's */
  for (const vp of [{ width: 390, height: 844, touch: true }, { width: 1280, height: 720, touch: false }]) {
    const tag = vp.width + 'x' + vp.height;
    const pg = await openPage(env, { width: vp.width, height: vp.height }, SHIPPED, { touch: vp.touch, init: langs(['en-AU']) });
    const page = pg.page; await ready(page); await page.evaluate(TITLE); await page.evaluate(FRAMES);
    const before = await page.evaluate(READ);
    await page.evaluate(() => { window.__mark = 'kept'; });
    const tap = sel => vp.touch ? page.tap(sel) : page.click(sel);
    await tap('#screens [data-action="langs"]'); await page.evaluate(FRAMES);
    const open = await page.evaluate(READ); out[tag + ' open'] = open;
    /* every choice inside the screen and inside the row as it was */
    const inRow = await page.evaluate(() => { const o = document.querySelector('#screens .opts').getBoundingClientRect(); return [...document.querySelectorAll('#screens .opts.picking [data-action="lang"]')].every(b => { const r = b.getBoundingClientRect(), t = b.querySelector('b').getBoundingClientRect(); return r.left >= o.left - 0.5 && r.right <= o.right + 0.5 && r.top >= o.top - 0.5 && r.bottom <= o.bottom + 0.5 && t.left >= r.left - 0.5 && t.right <= r.right + 0.5 && r.height >= 40; }); });
    say(view.en(before) && choiceOk(open) && open.choice[0].on && open.row2.h <= before.row2.h + 0.5 && Math.abs(open.row2.w - before.row2.w) <= 0.5 && open.row2.bottom === before.row2.bottom && inRow,
      '2. ' + tag + ': the tile (EN) opens English, Español, 中文 in the row\'s own space (row ' + JSON.stringify(before.row2) + ' then ' + JSON.stringify(open.row2) + ', each word inside its button and the row: ' + inRow + ')');
    await tap('#screens [data-action="lang"][data-arg="es"]'); await page.evaluate(FRAMES);
    const es = await page.evaluate(READ); out[tag + ' es'] = es;
    say(view.es(es) && es.mark === 'kept' && es.stored === 'es' && es.state === 'title' && es.choice.length === 0 && es.hud === 'puntos' && (!vp.touch || es.pedal === 'GAS' && es.brake === 'FRENO'), '2. ' + tag + ': Español switches at once, no reload, the HUD\'s and pedals\' words too, remembered ' + JSON.stringify({ html: es.html, row: es.row, tile: es.tile, stored: es.stored, mark: es.mark, hud: es.hud, pedal: es.pedal, brake: es.brake }));
    await page.reload({ waitUntil: 'load' }); await ready(page); await page.evaluate(TITLE); await page.evaluate(FRAMES);
    const re = await page.evaluate(READ);
    say(view.es(re) && re.stored === 'es', '2. ' + tag + ': a reload with an English browser is still Spanish');
    await tap('#screens [data-action="langs"]'); await page.evaluate(FRAMES);
    const same = await page.evaluate(READ);
    await tap('#screens [data-action="lang"][data-arg="es"]'); await page.evaluate(FRAMES);
    const closed = await page.evaluate(READ);
    say(choiceOk(same) && same.choice[1].on && view.es(closed) && closed.choice.length === 0, '2. ' + tag + ': Español chosen in Spanish closes the choice and stays Spanish');
    await page.evaluate(() => { window.__mark = 'kept2'; });
    await tap('#screens [data-action="langs"]'); await page.evaluate(FRAMES);
    await tap('#screens [data-action="lang"][data-arg="zh"]'); await page.evaluate(FRAMES);
    const zh = await page.evaluate(READ);
    say(view.zh(zh) && zh.mark === 'kept2' && zh.stored === 'zh', '2. ' + tag + ': 中文 switches at once and is remembered');
    await tap('#screens [data-action="langs"]'); await page.evaluate(FRAMES);
    await tap('#screens [data-action="lang"][data-arg="en"]'); await page.evaluate(FRAMES);
    const en = await page.evaluate(READ);
    say(view.en(en) && en.mark === 'kept2' && en.stored === 'en', '2. ' + tag + ': English switches at once and is remembered');
    await pg.close();
  }
  /* remembered over the browser */
  {
    const p2 = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init: langs(['en-AU']) + `try { localStorage.setItem('driftfever.cg.lang', 'es'); } catch (e) {}` });
    await ready(p2.page); await p2.page.evaluate(TITLE); await p2.page.evaluate(FRAMES);
    const r2 = await p2.page.evaluate(READ); out.storedOverBrowser = r2;
    say(view.es(r2), '2. the device\'s Spanish is kept over an English browser');
    await p2.close();
  }
  /* 3. by the keys and by a pad */
  {
    const pg = await openPage(env, { width: 1280, height: 720 }, SHIPPED, { init: langs(['en-AU']) });
    const page = pg.page; await ready(page); await page.evaluate(TITLE); await page.evaluate(FRAMES);
    await page.evaluate(() => window.__feel.padnav.focus('langs|'));
    await page.keyboard.press('Enter'); await page.evaluate(FRAMES);
    const k1 = await page.evaluate(READ);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await page.evaluate(FRAMES);
    const k2 = await page.evaluate(READ);
    out.keys = { k1, k2 };
    say(choiceOk(k1) && k1.choice[0].ring && view.es(k2), '3. keys: ENTER on the tile opens the choice with the ring on English, right and ENTER choose Español ' + JSON.stringify({ ring: k1.choice.map(c => c.ring), after: k2.html }));
    /* a pad: A on the tile, right, A */
    const pad = (b, ax) => { const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: i === b, value: i === b ? 1 : 0 })); return [{ buttons, axes: [ax || 0, 0, 0, 0] }]; };
    const step = (b, ax) => page.evaluate(({ b, ax, P }) => { const pads = new Function('b', 'ax', 'return (' + P + ')(b, ax)')(b, ax); window.__clock += 16.7; window.__feel.padnav.update(window.__clock, pads); }, { b, ax, P: pad.toString() });
    const rest = () => step(-1, 0);
    await page.evaluate(() => window.__feel.padnav.focus('langs|'));
    await rest(); await step(0); await rest(); await page.evaluate(FRAMES);
    const p1 = await page.evaluate(READ);
    await step(-1, 1); await rest(); await step(-1, -1); await rest(); await step(0); await rest(); await page.evaluate(FRAMES);
    const p2 = await page.evaluate(READ);
    out.pad = { p1, p2 };
    say(choiceOk(p1) && p1.choice[1].ring, '3. pad: A on the tile opens the choice with the ring on Español (the language in use) ' + JSON.stringify(p1.choice.map(c => c.ring)));
    say(p2.html === 'es' && p2.choice.length === 0, '3. pad: right then left then A keeps Español chosen and closes the choice');
    await pg.close();
  }
  /* 4. the address */
  {
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED + '&lang=es', { touch: true, init: langs(['en-AU']) + `try { if (!sessionStorage.getItem('x')) { localStorage.setItem('driftfever.cg.lang', 'en'); sessionStorage.setItem('x', '1'); } } catch (e) {}` });
    const page = pg.page; await ready(page); await page.evaluate(TITLE); await page.evaluate(FRAMES);
    const a = await page.evaluate(READ); out.address = a;
    say(view.es(a) && a.stored === 'es', '4. ?lang=es wins over a device that chose English, and is remembered');
    await page.goto(page.url().replace(/&lang=es/, ''), { waitUntil: 'load' }); await ready(page); await page.evaluate(TITLE); await page.evaluate(FRAMES);
    const b = await page.evaluate(READ);
    say(view.es(b), '4. the next load without it is Spanish');
    await pg.close();
  }
  /* 5. the global reset keeps Spanish */
  {
    const init = langs(['en-AU']) + `window.__resetTest = true; try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('${RESET.MARK}', 'older'); localStorage.setItem('driftfever.cg.lang', 'es'); localStorage.setItem('driftfever.cg.sound', 'off'); } } catch (e) {}`;
    const pg = await openPage(env, { width: 390, height: 844 }, SHIPPED, { touch: true, init });
    await ready(pg.page); await pg.page.evaluate(TITLE); await pg.page.evaluate(FRAMES);
    const r = await pg.page.evaluate(READ), gone = await pg.page.evaluate(() => window.__loop.resetDone);
    out.reset = { r, gone };
    say(Array.isArray(gone) && gone.includes('driftfever.cg.sound') && !gone.includes('driftfever.cg.lang') && view.es(r) && r.stored === 'es', '5. the reset wiped ' + JSON.stringify(gone) + ' and kept Spanish');
    await pg.close();
  }
} finally { await env.close(); }

/* the known answer: the language module at BASE, from git, in Node */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'es-lang-'));
  for (const f of ['index.js', 'en.js', 'zh.js']) fs.writeFileSync(path.join(tmp, f), execFileSync('git', ['-C', repo, 'show', BASE + ':crazygames/game/src/i18n/' + f]));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const m = await import(pathToFileURL(path.join(tmp, 'index.js')).href);
  const was = m.browserLang(['es-MX', 'es']), langsWas = m.LANGS;
  const now = (await import('../../src/i18n/index.js')).browserLang(['es-MX', 'es']);
  out.knownAnswer = { base: BASE, was, langsWas, now };
  say(was === 'en' && !langsWas.includes('es') && now === 'es', 'known answer: at ' + BASE + ' ["es-MX","es"] lands in ' + was + ' with languages ' + JSON.stringify(langsWas) + ' (now ' + now + '): CAUGHT');
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'switch.json'), JSON.stringify(out, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
