/* THE MENUS (briefs/MENUS.md, 8 December 2026). Every menu opened at
   1280x720, 800x450, 844x390, 390x844 and every iPhone size in
   iphone/sizes.js (with its safe-area insets really set, and Safari's
   missing full screen where it is Safari), from a save with a little in
   it (coins, two career tracks with stars, the first rival earned, a park
   level won). On each of the title, the career, the rivals, the garage
   (cars and wheels), the stunt park's list, the Track Lab and the results
   of a career run and of a race:
     1. nothing scrolls to reach a needed control: the page and the screen
        never scroll; a control outside a list is whole on screen; a list's
        rows scroll in the list's own box, which is itself whole on screen;
     2. nothing overlaps: no two controls, and none of the panel, the
        detail, the key legend and the coins over another;
     3. no text under 12 px;
     4. every control reachable from the first by the arrows (keys) and by
        the d-pad (a pad), each searched over the four directions;
     5. rows at least 48 px high on a phone held upright, controls at
        least 44 px on any touch screen and 36 px with a mouse;
     6. the key legend: on a keyboard it shows, names ENTER, ESC where the
        screen has a way back, Q and E where it has tabs, and each of
        those keys does what it says (ESC goes back, Q and E change the
        tab); after a pad is touched it shows the pad's A and B (and LB
        and RB with tabs) and RB changes the tab; on touch it is not shown.
   Known answer: the commit before the round (f4721cc) fails it: it has no
   legend and its career scrolls the page's lists to reach controls.

   BOARD_FAKE=1 adds the leaderboard's screens (23 December 2026).
   node game/test/menus/check.js [--only 1280x720d,844x390t] [--shots <dir>] [--shot-sizes 1280x720d,844x390t] [--root <checkout>]
     --shots writes a picture of every menu at 1280x720 and 844x390 into
     review/menus/<dir>/ (the 3D backdrop drawn); --root measures another
     checkout of the repository (the known answer).
   writes review/menus/check.json (or check-<root's commit>.json) */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SIZES, tagOf } from '../iphone/sizes.js';

const here = path.dirname(fileURLToPath(import.meta.url)), mine = path.resolve(here, '..', '..', '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const repo = path.resolve(mine, '..'), ONLY = arg('--only', null), SHOTS = arg('--shots', null), ROOT = path.resolve(arg('--root', repo));
const OUT = path.join(mine, 'review', 'menus');
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;
const MIN = { text: 12, upright: 48, touch: 44, mouse: 36 };
const SHOT_SIZES = new Set(arg('--shot-sizes', '1280x720d,844x390t').split(','));

/* in the page: the save set up, and the helpers */
const SETUP = () => {
  const L = window.__loop, S = L.save, F = window.__feel;
  try { localStorage.clear(); } catch (e) {}
  S.reset(); S.setOnboarded();
  S.state.coins = 4321;
  S.state.career['0'] = { best: 1620, stars: 3 }; S.state.career['1'] = { best: 640, stars: 1 };
  if (!S.state.park) S.state.park = {};
  S.state.park.won = Object.assign({}, S.state.park.won, { donut: 1 });
  window.__clock = window.__clock || 1000;
  const pad = o => [{ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!(o && o.b === i), value: o && o.b === i ? 1 : 0 })), axes: [0, 0, 0, 0] }];
  let T = 1e6;
  const N = F.padnav;
  const tap = b => { T += 20; N.update(T, pad({ b })); T += 20; N.update(T, pad(null)); };
  const key = code => { const e = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); };
  const frames = (n, draw) => { F.draw = !!draw; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const DIR = { up: [12, 'ArrowUp'], down: [13, 'ArrowDown'], left: [14, 'ArrowLeft'], right: [15, 'ArrowRight'] };
  const buttons = () => [...document.querySelectorAll('#screens button[data-action]')].filter(b => !b.disabled && b.offsetParent !== null);
  const keyOf = b => b.dataset.action + '|' + (b.dataset.arg || '');
  /* every control reached from the first, by the pad's d-pad or the keyboard's arrows */
  const reach = how => {
    N.focus(null); const start = N.key, seen = new Set([start]), q = [start];
    while (q.length) { const k = q.shift(); for (const d of Object.keys(DIR)) { N.focus(k); if (how === 'pad') tap(DIR[d][0]); else key(DIR[d][1]); if (N.key && !seen.has(N.key)) { seen.add(N.key); q.push(N.key); } } }
    N.focus(start); const all = [...new Set(buttons().map(keyOf))];
    return { start, all: all.length, missed: all.filter(k => !seen.has(k)) };
  };
  window.__m = { tap, key, frames, reach, buttons, keyOf, N };
  return true;
};

/* in the page: one menu measured as it stands */
const MEASURE = ({ min, touch, upright }) => {
  const s = document.querySelector('#screens'), scr = s && s.querySelector('.screen'), W = innerWidth, H = innerHeight, bad = { scroll: [], overlap: [], text: [], size: [] };
  if (!scr) return { none: true, bad };
  const shown = e => !!e && e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const scrolls = e => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1; };
  if (s.scrollHeight > s.clientHeight + 1) bad.scroll.push('the screens box scrolls (' + s.scrollHeight + ' in ' + s.clientHeight + ')');
  if (scrolls(scr)) bad.scroll.push('the screen scrolls (' + scr.scrollHeight + ' in ' + scr.clientHeight + ')');
  if (document.documentElement.scrollWidth > W + 1) bad.scroll.push('the page is ' + document.documentElement.scrollWidth + ' wide');
  /* the box a control is seen through: its scrolling ancestors' boxes, and the screen */
  const clipOf = b => { let r = { left: 0, top: 0, right: W, bottom: H }, list = null; for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = p.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), top: Math.max(r.top, q.top), right: Math.min(r.right, q.right), bottom: Math.min(r.bottom, q.bottom) }; if (!list && scrolls(p) && p !== scr && p !== s) list = p; } } return { r, list }; };
  const name = b => (b.dataset.action || '') + (b.dataset.arg ? ':' + b.dataset.arg : '') + ' "' + (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 24) + '"';
  /* the title's ways in, the six rivals and the results are not lists to scroll: every one on screen at once */
  for (const q of ['.title .list', '.rivals .list', '.results .list']) { const e = scr.parentElement.querySelector(q); if (e && shown(e) && e.scrollHeight > e.clientHeight + 1) bad.scroll.push(q + ' scrolls (' + e.scrollHeight + ' in ' + e.clientHeight + ')'); }
  const ctl = [...scr.querySelectorAll('button, input')].filter(b => !b.disabled && shown(b));
  const seen = [];
  for (const b of ctl) {
    const r = b.getBoundingClientRect(), { r: c, list } = clipOf(b);
    if (r.left < -1 || r.right > W + 1) bad.scroll.push('off the side: ' + name(b));
    if (list) { const q = list.getBoundingClientRect(); if (q.top < -1 || q.bottom > H + 1) bad.scroll.push('its list is off the screen: ' + name(b)); }
    else if (r.top < -1 || r.bottom > H + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1) bad.scroll.push('needs scrolling: ' + name(b));
    const m = Math.min(r.width, r.height), row = b.closest('.list') && b.tagName === 'BUTTON';
    if (m < min - 0.5) bad.size.push(Math.round(m) + ' px: ' + name(b));
    if (upright && row && r.height < 48 - 0.5) bad.size.push('row ' + Math.round(r.height) + ' px high: ' + name(b));
    const v = { left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom) };
    if (v.right - v.left > 1 && v.bottom - v.top > 1) seen.push({ b, v });
  }
  const over = (a, c) => Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) { if (seen[i].b.contains(seen[j].b) || seen[j].b.contains(seen[i].b)) continue; const a = over(seen[i].v, seen[j].v); if (a > 4) bad.overlap.push(name(seen[i].b) + ' over ' + name(seen[j].b) + ' ' + Math.round(a) + ' px2'); }
  const blocks = ['.side', '.detail', '.legend', '.coins', '.title .brand'].map(q => [q, scr.querySelector(q)]).filter(([, e]) => shown(e));
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) { const [qa, ea] = blocks[i], [qb, eb] = blocks[j]; if (ea.contains(eb) || eb.contains(ea)) continue; const a = over(ea.getBoundingClientRect(), eb.getBoundingClientRect()); if (a > 4) bad.overlap.push(qa + ' over ' + qb + ' ' + Math.round(a) + ' px2'); }
  /* text: every shown letter or figure that is on screen through its clip */
  let minText = 99;
  const walk = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!/[A-Za-z0-9\u3400-\u9fff]/.test(n.nodeValue) || !shown(n.parentElement)) continue;   // Chinese characters are letters too (briefs/CHINESE.md)
    const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width < 1) continue;
    const { r: c } = clipOf(n.parentElement); if (over(r, c) < 1) continue;
    const f = parseFloat(getComputedStyle(n.parentElement).fontSize); minText = Math.min(minText, f);
    if (f < 12 - 0.05) bad.text.push(f.toFixed(1) + ' px: ' + n.nodeValue.trim().slice(0, 24));
  }
  /* a line cut short with an ellipsis (briefs/SPANISH.md: never ellipsize a line a player needs to read): reported beside the verdict, not judged, as some English lines are cut by design */
  const cut = [];
  for (const e of scr.querySelectorAll('*')) { if (!shown(e)) continue; const cs = getComputedStyle(e); if (cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1 && e.innerText.trim()) cut.push(e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)); }
  const lg = scr.querySelector('.legend');
  return { bad, cut, minText, controls: ctl.length, legend: shown(lg) ? lg.innerText.replace(/\s+/g, ' ').trim() : null, tabs: [...scr.querySelectorAll('.tabs .tab')].filter(shown).length, back: !!scr.querySelector('button.back') || !!scr.querySelector('.results [data-action="title"]'), screen: scr.className, focus: (document.querySelector('#screens .padfocus') || {}).dataset ? (document.querySelector('#screens .padfocus') || { dataset: {} }).dataset.action || null : null };
};

/* the views: [name, code run in the page with L the loop, frames after] */
const VIEWS = [
  ['title', `L.action('title')`, 3],
  ['career', `L.action('career')`, 3],
  ['rivals', `L.action('rivals')`, 3],
  ['garage', `L.action('garage')`, 3],
  ['garage-wheels', `L.action('garage'); L.action('garage-tab', 'wheels')`, 3],
  ['park', `L.action('park')`, 3],
  ['lab', `L.action('lab')`, 3],
  ['results', `L.startRun(L.careerSpec(1)); L.skipCountdown(); window.__m.frames(40); L.finishNow()`, 60],
  ['race-results', `L.startRun(L.battleSpec('r1')); L.skipCountdown(); window.__m.frames(40); L.finishNow()`, 60],
  /* the leaderboards (src/board/), with BOARD_FAKE=1 (feel/lib.js): a full board, a link's challenge, and the results with every line a board can add */
  ...(process.env.BOARD_FAKE ? [
    ['board', `L.action('board')`, 3],
    ['board-career', `L.action('board', 'c:1')`, 3],
    ['challenge', `L.action('title'); L.app.board = { run: { ...window.__boardFake, board: 'c:1', car: 'starter' } }; L.showMenu('challenge')`, 3],
    ['results-duel', `L.startRun(L.careerSpec(1)); L.skipCountdown(); window.__m.frames(40); L.app.duel = window.__boardFake; L.finishNow()`, 60],
  ] : []),
];

/* in the page: the legend's keys tried. A screen with tabs: Q, E, LB, RB move the chosen tab; ESC goes back */
const KEYS = ({ view, open }) => {
  const L = window.__loop, M = window.__m, scr = () => document.querySelector('#screens .screen'), on = () => { const t = document.querySelector('#screens .tabs .tab.on'); return t ? t.dataset.arg || t.textContent : null; };
  const reopen = () => new Function('L', open)(L);
  const o = {};
  if (document.querySelector('#screens .tabs .tab')) {
    const t0 = on(); M.key('KeyE'); const t1 = on(); M.key('KeyQ'); const t2 = on();
    o.qe = { t0, t1, t2, ok: t1 !== t0 && t2 === t0 };
  }
  const cls = scr() ? scr().className : '';
  if (document.querySelector('#screens button.back') || document.querySelector('#screens .results [data-action="title"]')) { M.key('Escape'); o.esc = { from: cls, to: scr() ? scr().className : 'closed', ok: !scr() || scr().className !== cls }; reopen(); }
  return o;
};
const PADTRY = ({ open }) => {
  const L = window.__loop, M = window.__m, on = () => { const t = document.querySelector('#screens .tabs .tab.on'); return t ? t.dataset.arg || t.textContent : null; };
  const o = {};
  if (document.querySelector('#screens .tabs .tab')) { const t0 = on(); M.tap(5); const t1 = on(); M.tap(4); o.lbrb = { t0, t1, t2: on(), ok: t1 !== t0 && on() === t0 }; }
  return o;
};

async function run() {
  const R = await import(pathToFileURL(path.join(ROOT, 'crazygames', 'game', 'test', 'feel', 'lib.js')).href);
  const env = await R.start(), out = { root: ROOT, commit: (() => { try { return execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).toString().trim(); } catch (e) { return '?'; } })(), sizes: {} };
  let fails = 0;
  const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
  try {
    for (const size of SIZES) {
      const tag = tagOf(size); if (ONLY && !ONLY.split(',').includes(tag)) continue;
      const touch = size.touch !== undefined ? size.touch : true, upright = size.h > size.w;
      const min = touch ? MIN.touch : MIN.mouse;
      const pg = await R.openPage(env, { width: size.w, height: size.h }, 'start=title', { touch, init: size.safari ? SAFARI(size.safari === 'home') : null });
      const page = pg.page, cdp = await pg.context.newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
      await page.evaluate(SETUP);
      const rows = {};
      for (const [view, open, n] of VIEWS) {
        await page.evaluate(({ code, n }) => { const L = window.__loop; window.__feel.draw = false; new Function('L', code)(L); window.__m.frames(n); }, { code: open, n });
        const m = await page.evaluate(MEASURE, { min, touch, upright });
        const fine = !touch;
        /* reach by pad, then by keys */
        const pad = await page.evaluate(() => window.__m.reach('pad'));
        const legendPad = await page.evaluate(() => { const lg = document.querySelector('#screens .legend'); return lg && lg.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? lg.innerText.replace(/\s+/g, ' ').trim() : null; });
        const padTry = await page.evaluate(PADTRY, { open });
        const keys = await page.evaluate(() => window.__m.reach('keys'));
        const legendKeys = await page.evaluate(() => { const lg = document.querySelector('#screens .legend'); return lg && lg.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? lg.innerText.replace(/\s+/g, ' ').trim() : null; });
        const keyTry = await page.evaluate(KEYS, { view, open });
        /* and as a touch screen sees it: a touch drops the keys and the pad */
        await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' })));
        const legendTouch = await page.evaluate(() => { const lg = document.querySelector('#screens .legend'); return lg && lg.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ? lg.innerText.replace(/\s+/g, ' ').trim() : null; });
        const L = { keys: legendKeys, pad: legendPad, touch: legendTouch };
        const lgBad = [];
        if (!L.keys) lgBad.push('no legend on a keyboard');
        else {
          if (!/ENTER/.test(L.keys)) lgBad.push('keys: no ENTER');
          if (m.back && !/ESC/.test(L.keys)) lgBad.push('keys: no ESC');
          if (m.tabs && !(/\bQ\b/.test(L.keys) && /\bE\b/.test(L.keys))) lgBad.push('keys: no Q E');
          if (keyTry.qe && !keyTry.qe.ok) lgBad.push('Q E did not move the tab ' + JSON.stringify(keyTry.qe));
          if (keyTry.esc && !keyTry.esc.ok) lgBad.push('ESC did not go back');
        }
        if (!L.pad) lgBad.push('no legend on a pad');
        else {
          if (!/\bA\b/.test(L.pad)) lgBad.push('pad: no A');
          if (m.back && !/\bB\b/.test(L.pad)) lgBad.push('pad: no B');
          if (m.tabs && !(/\bLB\b/.test(L.pad) && /\bRB\b/.test(L.pad))) lgBad.push('pad: no LB RB');
          if (/ENTER|ESC/.test(L.pad)) lgBad.push('pad: shows keys');
          if (padTry.lbrb && !padTry.lbrb.ok) lgBad.push('LB RB did not move the tab');
        }
        if (L.touch) lgBad.push('a legend on touch: ' + L.touch);
        const reachBad = [...pad.missed.map(k => 'pad missed ' + k), ...keys.missed.map(k => 'keys missed ' + k)];
        const all = [...m.bad.scroll, ...m.bad.overlap, ...m.bad.text, ...m.bad.size, ...reachBad, ...lgBad];
        rows[view] = { ...m, pad, keys, legend: L, keyTry, padTry, fails: all };
        say(all.length === 0, tag + ' ' + view + ': ' + m.controls + ' controls, smallest text ' + m.minText + ' px, ' + pad.all + ' reached by pad and keys' + (all.length ? '; ' + all.slice(0, 5).join('; ') + (all.length > 5 ? ' (+' + (all.length - 5) + ')' : '') : '') + (L.keys ? ' | keys "' + L.keys + '"' : '') + (m.cut && m.cut.length ? ' | cut short: ' + m.cut.map(x => '"' + x + '"').join(', ') : ''));
        if (SHOTS && SHOT_SIZES.has(tag)) {
          fs.mkdirSync(path.join(OUT, SHOTS), { recursive: true });
          await page.evaluate(({ code }) => { const L = window.__loop; new Function('L', code)(L); window.__m.frames(1); window.__m.frames(2, true); }, { code: view === 'results' || view === 'race-results' ? '' : open });
          if (fine) await page.evaluate(() => { window.__m.key('ArrowDown'); window.__m.key('ArrowUp'); window.__m.frames(1, true); });
          await page.screenshot({ path: path.join(OUT, SHOTS, tag + '-' + view + '.png'), timeout: 240000 });
        }
      }
      out.sizes[tag] = rows;
      await pg.close();
    }
  } finally { await env.close(); }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, ROOT === repo ? 'check.json' : 'check-' + out.commit + '.json'), JSON.stringify(out, null, 1));
  console.log(fails ? fails + ' FAILED' : 'all passed');
  return fails;
}
process.exit(await run() ? 1 : 0);
