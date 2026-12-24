/* EVERY NEW SCREEN AND THE RACE'S HUD FIT (briefs/VERSUS.md): at the 28
   sizes of iphone/sizes.js, with the safe areas really set, in the three
   languages, with the longest names the game can make.

   THE SCREENS (the title with its row, the menu, the host's wait, the
   friend's card, a link that is gone for every reason, every ending of the
   results) and a call over each kind of place:
     1. every button and line inside the screen and its safe area, none cut,
        none over another, nothing under 12 px, no word broken in two;
     2. every button at least 44 px on touch;
     3. one solid next step, or none where there is nothing to do but wait.
   THE RACE'S HUD at its fullest (place, gap, boost, a line of news, the
   lap, the map, the reactions, and an offer):
     4. nothing over the car or the road ahead of it (iphone/fit.js's own
        rule and region, over a scripted drive), nothing over BRAKE, GO or
        the slider, no two pieces over each other;
     5. the count never under the card.
   Known answers: a name of forty letters breaks out of the call; a piece
   put on the road is caught.

   node game/test/versus/fit.js [--only 375x547s,...] [--langs en,es,zh] [--shots <dir>]   (from crazygames/) */
import fs from 'node:fs';
import { SIZES, tagOf } from '../iphone/sizes.js';
import * as R from '../feel/lib.js';
import { NAMES } from '../../src/live/names.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', null), LANGS = arg('--langs', 'en,es,zh').split(','), SHOTS = arg('--shots', null);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const long = a => a.slice().sort((x, y) => y.length - x.length)[0], NAME = long(NAMES.ADJ) + ' ' + long(NAMES.ANIMAL) + ' 88';
const Q = 'start=title&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&turn=2&live=on';
let bad = 0, seen = 0; const say = (ok, s) => { seen++; if (!ok) bad++; if (!ok || !/ clean$/.test(s)) console.log((ok ? 'ok   ' : 'FAIL ') + s); };

/* in the page: the mode shown without a server, by states of its own put in place */
const SETUP = async NAME => {
  const L = window.__loop, M = L.versus, V = M.V, F = window.__feel, I = await import('/src/i18n/index.js');
  F.draw = false; V.asked = true; V.open = true; L.save.reset(); L.save.setOnboarded(); L.save.state.career['0'] = { best: 1620, stars: 2 }; L.save.state.coins = 24321; L.save.state.versus = { races: 128, wins: 117, best: {}, last: {} };
  localStorage.setItem('driftfever.cg.calls', '1');
  const seat = o => ({ name: NAME, look: [0, 0, 0, 0, 0], here: true, ready: false, again: false, ms: null, out: null, ...o });
  const race = o => ({ S: { state: 'in', seat: 0, token: null, code: 'WWWWWWWWWW', kind: 'friend', n: 0, track: 0, seats: [seat(), null], start: 0, startAt: null, verdict: null, over: false, ready: 0, them: null, clock: { off: 0, rtt: 1 }, ...o }, clock: () => null, ready() {}, leave() {}, drop() {}, nudge() {}, hide() {}, show() {}, again() {}, react: () => true, pose() {}, finish() {} });
  const card = (name, S, o) => { M.V.race = S ? race(S) : null; Object.assign(V, { screen: name, as: 'host', shared: false, msg: '', joining: false, met: NAME, why: null, kept: { code: 'WWWWWWWWWW' }, open: true }, o || {}); L.app.state = 'versus'; L.screens.versus(M.card()); };
  const soon = () => performance.now() + 7300, two = [seat(), seat()];
  const r = o => ({ versus: true, finished: true, kind: 'live', name: NAME, recorded: false, rival: false, track: L.CAREER ? '' : 'Over and under', laps: 3, wait: false, won: true, tie: false, off: false, why: 'line', photo: false, mine: 65432, theirs: 66789, driving: false, gone: false, late: false, meLate: false, meLeft: false, margin: 1357, coins: 2468, bonus: 60, best: 0, improved: true, can: true, away: false, asked: false, theyAsk: false, stars: 5, next: I.t('tr.0.name'), ...o });   // the longest name in the set, in every language
  const res = o => { V.race = null; L.app.state = 'results'; const x = r(o); L.app.results = x; L.screens.versusResults(x); };
  const T = L.versus.V;
  window.__cases = {
    title: () => { V.race = null; L.showMenu('title'); },
    menu: () => card('menu', null), 'menu, calls off': () => { localStorage.setItem('driftfever.cg.calls', '0'); card('menu', null); localStorage.setItem('driftfever.cg.calls', '1'); },
    'wait, not sent': () => card('wait', {}), 'wait, sent': () => card('wait', {}, { shared: true, msg: I.t('copy.done', { what: I.t('copy.Link') }) }), 'wait, link shown': () => card('wait', {}, { shared: true, msg: I.t('copy.show', { what: I.t('copy.Link'), text: 'driftfever.com/?vs=WWWWWWWWWW' }) }),
    'wait, the friend here': () => card('wait', { seats: two }, { shared: true }), 'wait, starting': () => card('wait', { seats: two, start: 1, startAt: soon() }, { shared: true }),
    'join, opening': () => card('join', { state: 'open', seat: -1 }, { as: 'guest', joining: true }), 'join, the card': () => card('join', { seat: 1, seats: two }, { as: 'guest', joining: true }), 'join, host away': () => card('join', { seat: 1, seats: [seat({ here: false }), seat()] }, { as: 'guest' }), 'join, host ready': () => card('join', { seat: 1, seats: two }, { as: 'guest' }), 'join, left before': () => card('join', { seat: 1, seats: two }, { as: 'guest', msg: I.t('vs.awayBefore', { name: NAME }) }), 'join, starting': () => card('join', { seat: 1, seats: two, start: 1, startAt: soon() }, { as: 'guest' }),
    'wait, opening': () => card('wait', { state: 'open', seat: -1 }), 'wait, going back': () => card('wait', {}, { shared: true, sure: true }), 'wait, called off': () => card('wait', { seats: two }, { shared: true, msg: I.t('vs.youAway') }), 'join, another track': () => card('join', { seat: 1, seats: two }, { as: 'guest', joining: true, msg: I.t('vs.changed', { name: NAME }) }), 'join, reaching': () => card('join', { state: 'retry', seat: 1, seats: two }, { as: 'guest', joining: true }), 'join, called off': () => card('join', { seat: 1, seats: two }, { as: 'guest', msg: I.t('vs.awayBefore', { name: NAME }) }),
    ...Object.fromEntries([['', {}], [', asked', { wants: 0 }], [', wanted', { seats: [seat(), seat({ again: true })] }], [', the other gone', { seats: [seat(), null] }]].map(([w, S]) => ['over' + w, () => card('done', { seats: two, over: true, verdict: { win: 1, won: false, tie: false }, ...S }, { as: 'guest' })])), 'over, a new player, the other gone': () => { const c = L.save.state.career; L.save.state.career = {}; card('done', { seats: [seat(), null], over: true, verdict: { win: 0, won: true, tie: false } }, { as: 'guest' }); L.save.state.career = c; },
    meet: () => card('meet', { seats: two }, { as: 'match' }), 'meet, called off': () => card('meet', { seats: two }, { as: 'match', msg: I.t('vs.youAway') }), 'meet, starting': () => card('meet', { seats: two, start: 1, startAt: soon() }, { as: 'match' }),
    ...Object.fromEntries(['gone', 'full', 'over', 'old', 'busy', 'day', 'shut', 'net', 'left', 'theyLeft', 'moved', 'playing', 'noShow'].flatMap(w => [['link ' + w, () => card('dead', null, { why: w })], ['link ' + w + ', a new player', () => { const c = L.save.state.career; L.save.state.career = {}; card('dead', null, { why: w }); L.save.state.career = c; }]])),
    'won': () => res(), 'lost': () => res({ won: false, mine: 66789, theirs: 65432, bonus: 0, improved: false }), 'won, photo': () => res({ photo: true, margin: 7, theirs: 65439 }), 'lost, photo': () => res({ won: false, photo: true, margin: 142, bonus: 0 }), 'dead heat': () => res({ won: null, tie: true, photo: true, margin: 0, theirs: 65432 }),
    'wait for the word': () => res({ won: null, wait: true, theirs: null, margin: null, bonus: 0 }), 'wait for the line': () => res({ won: null, wait: true, reaching: true, theirs: null, margin: null, bonus: 0 }), 'moved to another window': () => res({ moved: true, can: false }), 'gone too long': () => res({ won: false, meLeft: true, mine: null, theirs: 65432, margin: null, bonus: 0, can: false }), 'no result': () => res({ won: null, off: true, theirs: null, margin: null, bonus: 0, can: false }), 'other still driving': () => res({ theirs: null, margin: null, driving: true }), 'other gone': () => res({ theirs: null, margin: null, gone: true, why: 'left', bonus: 0, can: false }), 'never home': () => res({ theirs: null, margin: null, late: true }), 'you left': () => res({ won: false, mine: null, margin: null, meLeft: true, bonus: 0 }), 'too late': () => res({ won: false, mine: null, margin: null, meLate: true, bonus: 0 }),
    'rematch asked': () => res({ asked: true }), 'rematch wanted': () => res({ theyAsk: true, won: false }), 'other away': () => res({ away: true }), 'a new player': () => res({ stars: 0, won: false }), 'a new player, other gone': () => res({ stars: 0, can: false }),
    'recorded, won': () => res({ kind: 'quick', recorded: true, bonus: 30, can: false }), 'recorded, lost': () => res({ kind: 'quick', recorded: true, won: false, bonus: 0, can: false }), 'rival': () => res({ kind: 'quick', rival: true, name: 'Kestrow', can: false }),
  };
  window.__lang = l => { const was = L.app.state; L.app.state = 'versus'; I.setLang(l); L.app.state = was; };
  window.__call = (what, o) => { V.offer = null; V.call = null; V.line = null; V.race = null; if (what === 'call') V.call = { id: 1, name: NAME, until: 1e12, asked: false }; else if (what === 'asked') V.call = { id: 1, name: NAME, until: 1e12, asked: true }; else if (what === 'offer') V.offer = { id: 1, name: NAME, me: false, them: true, until: 1e12 }; else if (what === 'line') V.line = { text: I.t('vs.noAnswer', { name: NAME }), until: 1e12 }; if (o && o.name) (V.offer || V.call).name = o.name; V.find = V.find || { S: {}, no() {}, yes() {}, seek() {}, stop() {}, nudge() {}, start() {} }; M.tick(performance.now(), 0); };
  return Object.keys(window.__cases);
};
/* what is wrong with the screen that is up */
const MEASURE = ([sa, touch, call]) => {
  const W = innerWidth, H = innerHeight, [st, sr, sb, sl] = sa, out = [], root = call ? document.querySelector('#vscall') : document.querySelector('#screens.on .screen'); if (!root || !root.getClientRects().length) return ['nothing shown'];
  const vis = e => e.checkVisibility({ visibilityProperty: true }), inS = r => r.left >= sl - 0.6 && r.top >= st - 0.6 && r.right <= W - sr + 0.6 && r.bottom <= H - sb + 0.6, bx = r => [r.left, r.top, r.right, r.bottom].map(Math.round).join(',');
  const btn = [...root.querySelectorAll('button')].filter(vis).map(e => ({ e, r: e.getBoundingClientRect(), t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 24) })), need = touch ? 43.5 : 35.5;
  for (const b of btn) { if (!inS(b.r)) out.push('button outside: ' + b.t + ' ' + bx(b.r)); if (b.r.height < need || (b.r.width < need && !b.e.classList.contains('opt'))) out.push('small button: ' + b.t + ' ' + Math.round(b.r.width) + 'x' + Math.round(b.r.height)); }
  const text = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.textContent.replace(/\s+/g, ' ').trim(), e = n.parentElement; if (!s || !vis(e) || e.closest('.legend')) continue; const g = document.createRange(); g.selectNodeContents(n); const f = parseFloat(getComputedStyle(e).fontSize), rects = [...g.getClientRects()].filter(r => r.width > 0.5); if (!rects.length) continue; if (f < 12) out.push('small text ' + s.slice(0, 20) + ' ' + f);
    for (const r of rects) { if (!inS({ left: r.left, right: r.right, top: r.top + 3, bottom: r.bottom - 3 })) out.push('text outside: ' + s.slice(0, 24) + ' ' + bx(r)); const host = root.classList.contains('title') && !e.closest('.vsbtn') ? null : e.closest('button, .side, #vscall'), q = host ? host.getBoundingClientRect() : null; if (q && (r.left < q.left - 0.6 || r.right > q.right + 0.6 || r.bottom > q.bottom + 3 || r.top < q.top - 3)) out.push('text out of its box: ' + s.slice(0, 24)); text.push({ s, r, e }); }
    for (let c = e; c && c !== root; c = c.parentElement) { const cs = getComputedStyle(c); if (root.classList.contains('title') && !e.closest('.vsbtn')) break;   // the other rows are menus/check.js's
      if (cs.overflow !== 'visible' && c.scrollWidth > c.clientWidth + 1 && cs.textOverflow === 'ellipsis') { out.push('cut short: ' + s.slice(0, 30)); break; } }
    if (/^[\x20-\u024f]+$/.test(s) && !e.closest('.vslink')) { const words = s.split(/[\s\-·]+/).length; if (new Set(rects.map(r => Math.round(r.top))).size > words) out.push('word broken: ' + s.slice(0, 30)); } }
  for (let i = 0; i < text.length; i++) for (let j = i + 1; j < text.length; j++) { const p = text[i], q = text[j]; if (p.e === q.e) continue; if (Math.min(p.r.right, q.r.right) - Math.max(p.r.left, q.r.left) > 2 && Math.min(p.r.bottom, q.r.bottom) - Math.max(p.r.top, q.r.top) > Math.min(p.r.height, q.r.height) * 0.4) out.push('over each other: ' + p.s.slice(0, 18) + ' / ' + q.s.slice(0, 18)); }
  for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const p = btn[i].r, q = btn[j].r; if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.6 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.6) out.push('buttons over each other: ' + btn[i].t + ' / ' + btn[j].t); }
  if (!call) { const solid = btn.filter(b => getComputedStyle(b.e).backgroundColor === 'rgb(251, 191, 69)'), rows = btn.filter(b => !b.e.classList.contains('back') && !b.e.classList.contains('chip')); if (solid.length > 1 || (rows.length && !solid.length && !root.querySelector('.asked'))) out.push('not one solid next step: ' + solid.map(b => b.t).join(' | ')); const side = root.querySelector('.side, .card'); const menu = root.querySelector('.list.menu'), mark = root.querySelector('.wordmark'); if (menu && menu.scrollHeight > menu.clientHeight + 1) out.push('the ways in do not fit: ' + menu.scrollHeight + ' in ' + menu.clientHeight); if (menu && mark && H > W && mark.getBoundingClientRect().bottom > side.getBoundingClientRect().top + 1) out.push('the panel over the wordmark by ' + Math.round(mark.getBoundingClientRect().bottom - side.getBoundingClientRect().top)); if (side && side.scrollHeight > side.clientHeight + 1 && getComputedStyle(side).overflowY !== 'visible') out.push('the panel scrolls'); if (root.classList.contains('results') && H > W && root.querySelector('.hero').getBoundingClientRect().top < H * 0.2) out.push('no room for the car'); }
  if (call) { const q = root.getBoundingClientRect(); for (const b of document.querySelectorAll('#screens .back, #screens .nxt, #screens .side .mi')) { const r = b.getBoundingClientRect(); if (vis(b) && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push('the call over ' + (b.innerText || 'the way back').trim().slice(0, 16)); } }
  return [...new Set(out)];
};
/* the HUD's pieces, and the road's region by iphone/fit.js's own geometry (its fan and spans) */
const HUD = () => {
  const vis = e => e && e.checkVisibility({ visibilityProperty: true }), glyphs = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const P = { place: ['#vrPlace'], gap: ['#vrGap'], boost: ['#vrBoost'], news: ['#vrSay'], lap: ['#lap', 'g'], clock: ['#clock', 'g'], speed: ['#readout'], exit: ['#exit'], fs: ['#fs'], snd: ['#snd'], restart: ['#restart'], map: ['#map'], card: ['#missions'], count: ['#count.on', 'l'], call: ['#vscall'], total: ['#totalN', 'g'], callout: ['#callouts > *', 'g'], park: ['#park'], list: ['#plist'], slider: ['#pads .slider', 'c'], brake: ['#pads .brake', 'c'], go: ['#pads .go', 'c'], react: ['#lreact', 'c'], picker: ['#lpick', 'c'] }, out = {};
  for (const [n, [q, how]] of Object.entries(P)) { const e = document.querySelector(q); if (!vis(e)) continue; let r = how === 'g' ? glyphs(e) : e.getBoundingClientRect(); if (how === 'l') { const g = glyphs(e); r = { left: g.left, width: g.width, top: r.top, height: r.height }; } if (r.width < 1) continue; let f = Infinity; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) if (t.textContent.trim() && vis(t.parentElement)) f = Math.min(f, parseFloat(getComputedStyle(t.parentElement).fontSize)); out[n] = { x: r.left, y: r.top, w: r.width, h: r.height, c: how === 'c', g: how === 'g', f }; }
  return out;
};
const fanSource = (() => { const src = fs.readFileSync(new URL('../iphone/fit.js', import.meta.url), 'utf8'), a = src.indexOf('  const hull = pts =>'), b = src.indexOf('  window.__fit = '); return src.slice(a, b); })();
const FAN = `(() => { const F = window.__feel, rule = { SPEED: 30, LOOK: 1.5, RADIUS: 34, HALF: 2 }; ${fanSource}; window.__fan = fan; })()`;
function spans(hulls, H) { const rows = new Array(H + 1).fill(null); for (const h of hulls) { if (h.length < 3) continue; for (let y = 0; y <= H; y++) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; if ((a[1] <= y && b[1] >= y) || (b[1] <= y && a[1] >= y)) { const t = a[1] === b[1] ? 0 : (y - a[1]) / (b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t; lo = Math.min(lo, x, a[1] === b[1] ? b[0] : x); hi = Math.max(hi, x, a[1] === b[1] ? b[0] : x); } } if (lo <= hi) rows[y] = rows[y] ? [Math.min(rows[y][0], lo), Math.max(rows[y][1], hi)] : [lo, hi]; } } return rows; }
const area = (r, rows) => { let a = 0; for (let y = Math.max(0, Math.ceil(r.y)); y <= Math.min(rows.length - 1, Math.floor(r.y + r.h)); y++) { const s = rows[y]; if (s) a += Math.max(0, Math.min(r.x + r.w, s[1]) - Math.max(r.x, s[0])); } return Math.round(a); };
const over = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
function judge(size, p, rows, car, counting) {
  const out = [], [st, sr, sb, sl] = size.sa, touch = size.touch !== false, names = Object.keys(p);
  for (const n of names) { const r = p[n], tol = r.g ? 5 : 0.6;
    if (r.x < sl - tol || r.y < st - tol || r.x + r.w > size.w - sr + tol || r.y + r.h > size.h - sb + tol) out.push(n + ' outside ' + [r.x, r.y, r.x + r.w, r.y + r.h].map(Math.round));
    if (r.f < 12) out.push(n + ' ' + r.f + ' px');
    if (r.c) { const at = n === 'picker' ? car && car.straight : car; if (at && over(r, at)) out.push(n + ' over the car by ' + Math.round(at.x + at.w - r.x) + ' px');   /* the reactions stand clear of a car going straight, and are open only while one is picked; a car sliding wide passes under their edge (up to 34 px of it at 390x844, 25 December 2026), which is what near the button costs, as he asked for them (12 December) */
      if (r.x < 19.5 || r.x + r.w > size.w - 19.5) out.push(n + ' in the edge'); }
    else if (touch && rows && !counting && n !== 'count' && n !== 'card') { const a = area(r, rows); if (a > 4) out.push(n + ' on the road ' + a + ' px2'); } }
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = names[i], b = names[j]; if ((a === 'picker' || b === 'picker') && (a === 'react' || b === 'react')) continue; if ((a === 'count' || b === 'count') && !(a === 'card' || b === 'card')) continue; if (over(p[a], p[b])) out.push(a + ' over ' + b); }
  return out;
}
/* over a run the bar is narrow: do its words run in under its button? (25 December 2026: a name whose spaces could not break did) */
const CUT = () => { const e = document.querySelector('#vscall'); if (!e || e.hidden) return false; const y = e.querySelector('.yes').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e.querySelector('span')); return [...r.getClientRects()].some(q => q.width > 0 && q.right > y.left + 0.5); };
const env = await R.start();
try {
  for (const size of SIZES) {
    const tag = tagOf(size); if (ONLY && !ONLY.split(',').includes(tag)) continue;
    const touch = size.touch !== false, safari = size.safari ? `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${size.safari === 'home'} });` : '';
    const pg = await R.openPage(env, { width: size.w, height: size.h }, Q, { touch, init: 'window.__vsTest = true; window.__boardTest = true;' + safari }), p = pg.page, cdp = await pg.context.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
    await p.addStyleTag({ content: '#screens *, #screens *::after, #vscall, #vrPlace, #count, #fs, #fs::after { animation: none !important; }' });
    const names = await p.evaluate(SETUP, NAME), shot = async n => { if (!SHOTS) return; await p.evaluate(() => { const F = window.__feel; F.draw = true; window.__clock = (window.__clock || 1000) + 17; if (window.__loop.app.state !== 'versus') F.frame(window.__clock); F.draw = false; }); await p.screenshot({ path: SHOTS + '/' + tag + '-' + n.replace(/[^a-z0-9]+/gi, '-') + '.png', timeout: 240000 }); };
    let count = 0;
    for (const l of LANGS) {
      await p.evaluate(l => window.__lang(l), l);
      for (const n of names) { await p.evaluate(n => window.__cases[n](), n); const m = await p.evaluate(MEASURE, [size.sa, touch, false]); count++; say(!m.length, tag + ' ' + l + ' ' + n + (m.length ? ': ' + m.slice(0, 4).join('; ') : ' clean')); if (SHOTS && (l === 'en' || LANGS.length === 1 || m.length) && (m.length || /^(title|menu|wait, sent|wait, the friend here|join, the card|link gone, a|won|lost, photo|recorded, lost|dead heat|rematch asked)$/.test(n))) await shot(l + '-' + n); }
      /* a call over the title, the career and the results */
      for (const where of ['title', 'career', 'won']) for (const what of ['call', 'line']) { await p.evaluate(([w, k]) => { const L = window.__loop; if (w === 'won') window.__cases.won(); else L.showMenu(w); window.__call(k); }, [where, what]); const m = await p.evaluate(MEASURE, [size.sa, touch, true]); count++; say(!m.length, tag + ' ' + l + ' a ' + what + ' over ' + where + (m.length ? ': ' + m.slice(0, 4).join('; ') : ' clean')); if (SHOTS && what === 'call' && l === 'en' && where !== 'career') await shot(l + '-call-' + where); }
      await p.evaluate(() => window.__call(null));
    }
    if (tag === '375x547s' || (ONLY && ONLY.split(',')[0] === tag)) { await p.evaluate(() => { window.__loop.showMenu('title'); window.__call('call', { name: 'A name of far too many letters for any screen' }); const e = document.querySelector('#vscall span b'); e.style.whiteSpace = 'nowrap'; }); const m = await p.evaluate(MEASURE, [size.sa, touch, true]); say(m.length > 0, tag + ' known answer: a name of forty letters that may not wrap breaks out: ' + (m[0] || 'MISSED')); await p.evaluate(() => { document.querySelector('#vscall span b').style.whiteSpace = ''; window.__call(null); }); }

    /* the race: a quick race with no server is against a rival, on the first track */
    await p.evaluate(FAN);
    for (const l of LANGS) {
      await p.evaluate(l => { window.__loop.showMenu('title'); window.__lang(l); const V = window.__loop.versus.V; V.find = null; V.pick = 1; window.__loop.action('vs-quick'); window.__clock = performance.now(); }, l);
      const frames = n => p.evaluate(n => { const F = window.__feel; F.draw = false; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } }, n);
      const full = o => p.evaluate(async ([NAME, o]) => { const L = window.__loop, M = L.versus, I = await import('/src/i18n/index.js'), q = s => document.querySelector(s); if (o.card) { L.app.missionsShown = 9; window.__feel.hud.setMissions(null, { label: L.app.spec.name + ' \u00b7 ' + I.t('kind.laps', { n: 3 }), name: I.t('vs.headRec', { name: NAME }), battle: true }); return; }
        if (L.live.lend) L.live.lend(() => true); q('#vrPlace').textContent = I.t('race.second'); q('#vrGap').textContent = I.t('vs.behind', { s: '23.4' }); M.hud.say(I.t(o.news || 'vs.leaveSure', { name: NAME, s: 4 }), true); if (o.pick) q('#lpick').hidden = false; q('#lap').textContent = I.t('run.lap', { n: 2, of: 3 }); q('#clock').textContent = '123.4'; if (o.call) window.__call(o.call); }, [NAME, o]);
      await frames(40); await full({ card: true }); await frames(1); let h = await p.evaluate(HUD), m = judge(size, h, null, null, true); count++; say(!m.length && h.count && h.card, tag + ' ' + l + ' the count and the card' + (m.length ? ': ' + m.slice(0, 5).join('; ') : h.count && h.card ? ' clean' : ': not both up')); if (SHOTS && l === 'en') await shot('race-count');
      const drive = await p.evaluate(() => { const F = window.__feel, L = window.__loop, hulls = [], cars = [], straight = []; F.draw = false; for (let i = 0; i < 400 && L.app.state !== 'drive'; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } F.setDriver({ player: 'slide', drive: L.versus.V.run.foe && undefined }); for (let i = 0; i < 600; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); if (i > 30 && i <= 90 && i % 6 === 0) straight.push(window.__fan().car); if (i > 150 && i % 6 === 0) { const f = window.__fan(); hulls.push(f.hull); cars.push(f.car); } } return { hulls, cars, straight, state: L.app.state }; });
      const rows = spans(drive.hulls, size.h), box = of => { const mid = f => { const a = of.map(f).sort((x, y) => x - y); return a[a.length >> 1]; }, x = mid(c => Math.min(...c.map(q => q[0]))), y = mid(c => Math.min(...c.map(q => q[1]))); return { x, y, w: mid(c => Math.max(...c.map(q => q[0]))) - x, h: mid(c => Math.max(...c.map(q => q[1]))) - y }; };
      const car = box(drive.cars); car.straight = box(drive.straight);   // where the car's box is in the ordinary way of things, sliding about as it does, and on the straight from the grid (iphone/fit.js takes it standing)
      for (const [n, o] of [['at its fullest', {}], ['somebody gone', { news: 'vs.goneDrive' }], ['with the reactions open', { pick: true, news: 'vs.back2' }], ['with an offer', { call: 'offer' }]]) {
        await full(o); h = await p.evaluate(HUD); if (n.includes('reactions')) delete h.map; m = judge(size, h, rows, car, false); count++; if (o.call && await p.evaluate(CUT)) m.push('the name under the button');
        const all = (h.place && h.boost || o.pick) && (!o.call || h.call);   // on its side the picker has the place's room while it is open
        say(!m.length && all, tag + ' ' + l + ' the race ' + n + (m.length ? ': ' + m.slice(0, 5).join('; ') : all ? ' clean' : ': a piece is missing ' + Object.keys(h))); if (SHOTS && (l === 'en' || LANGS.length === 1 || m.length) && o.news !== 'vs.goneDrive') { await p.evaluate(() => { const F = window.__feel; F.draw = true; window.__clock += 17; F.frame(window.__clock); F.draw = false; }); await full(o); await p.screenshot({ path: SHOTS + '/' + tag + '-' + l + '-race-' + (o.call ? 'offer' : o.pick ? 'reactions' : 'full') + '.png', timeout: 240000 }); }
        await p.evaluate(() => { document.querySelector('#lpick') && (document.querySelector('#lpick').hidden = true); window.__call(null); });
      }
      if (l === LANGS[0] && tag === '375x547s') { const q = { x: size.w / 2 - 20, y: car.y - 20, w: 40, h: 20, f: 14 }; say(judge(size, { news: q }, rows, car, false).length > 0, tag + ' known answer: a line put on the road in front of the car is caught'); }
      /* a call in the park */
      await p.evaluate(() => { window.__loop.versus.V.quick = null; window.__loop.startFree(); window.__clock = performance.now(); }); await frames(20); await p.evaluate(() => { window.__loop.hudT = 0; window.__call('call'); }); h = await p.evaluate(HUD); delete h.total; m = judge(size, h, rows, car, false); count++; if (await p.evaluate(CUT)) m.push('the name under the button'); say(!m.length && h.call, tag + ' ' + l + ' a call in the park' + (m.length ? ': ' + m.slice(0, 5).join('; ') : h.call ? ' clean' : ': not shown')); if (SHOTS && l === 'en') await shot('call-park'); await p.evaluate(() => window.__call(null));
    }
    const real = pg.errors.filter(e => !/music|media|audio|aac|m4a|decode|Failed to load|live\/find/i.test(e)); say(!real.length, tag + ' ' + count + ' looked at' + (real.length ? ' errors ' + real.slice(0, 2).join(' ') : '')); await pg.close();
  }
} finally { await env.close(); }
console.log(bad ? '\nFAIL versus/fit: ' + bad + ' of ' + seen : '\nPASS versus/fit: ' + seen + ' checks'); process.exit(bad ? 1 : 0);
