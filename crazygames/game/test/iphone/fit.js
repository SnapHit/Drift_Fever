/* THE IPHONE IN SAFARI: THE RULE AND THE FITS (briefs/IPHONE.md 5).
   At every size in sizes.js (an iPhone's Safari from the SE to the Pro
   Max, upright and on its side, with its bars and from the Home Screen;
   a desktop, CrazyGames' frame and an Android phone both ways), from an
   empty save as it ships, with the safe-area insets really set (Chromium
   cannot make env(safe-area-inset-*) on its own; the DevTools protocol's
   Emulation.setSafeAreaInsetsOverride sets them, so the page's own env()
   lines are what is measured), every piece a new player sees in the
   first five minutes is put on screen at its longest and measured:
     the park: each guided goal and its DONE pop, every challenge's
       readout at its longest with its level won pop, the purpose line,
       the full screen line, the map, the buttons, the
       slider and pedals, a callout, the live number by the car;
     a career run through the arch: the countdown's heading and missions,
       GO, the goal line under a six figure total, a mission's callout;
     a race: its heading, the points pill, its first line, the place
       under the car;
     the results of the run.
   THE RULE. The clear region is the car and the road ahead of it,
   derived from the game's own camera at that size: the car's box, and
   the ground the car can be on in the next LOOK seconds at SPEED, on any
   line from full left to full right at the tightest circle a held steer
   on grip turns (RADIUS), a car's width either side (HALF). It is
   measured over a scripted drive (flat out, then a slide each way), in
   the park and in the run, and is the union of all of it.
   Pass, at every size:
     1. no message and no control in the clear region (the count and GO
        of the start lights are reported, not judged: the car is on the
        grid or just off it);
     2. no two pieces overlap;
     3. every piece inside the screen and inside the safe area;
     4. no text under 12 px;
     5. the slider and pedals at least EDGE px from the left and right
        edges (Safari's own back and forward swipes start there) and
        clear of the home indicator;
     6. the results' buttons on screen without scrolling.
   Known answer: the game before this round (REF, the branch's base)
   fails 1, 2, 3 and 4 on an iPhone on its side.

   node game/test/iphone/fit.js [--only 874x292s,393x659s] [--shots] [--noref] [--ref <commit>]
   writes review/iphone/fit.json (and pictures to review/iphone/shots/) */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SIZES, tagOf } from './sizes.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', null), SHOTS = args.includes('--shots'), REF = arg('--ref', '1caeaf5'), NOREF = args.includes('--noref');
const OUT = path.join(root, 'review', 'iphone');
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2';
export const RULE = { SPEED: 30, LOOK: 1.5, RADIUS: 34, HALF: 2, EDGE: 20, MIN_TEXT: 12 };   // m/s, s, m, m, px, px
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;

/* in the page: the pieces on screen, and the clear region */
const HELPERS = rule => {
  const F = window.__feel, L = window.__loop;
  window.__clock = window.__clock || 1000;
  const frames = (n, draw) => { F.draw = !!draw; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const shown = e => !!e && e.checkVisibility({ visibilityProperty: true });   // what the styles really show: a [hidden] a style overrides is on screen, and is caught
  const glyphs = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const minFont = e => { let m = Infinity; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim() || !shown(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n); if (!r.getBoundingClientRect().width) continue; m = Math.min(m, parseFloat(getComputedStyle(n.parentElement).fontSize)); } return m === Infinity ? null : Math.round(m * 10) / 10; };
  /* name: [selector, kind, how]; kind: message, hud (always there), control (a thumb's), start (the start lights) */
  const PIECES = {
    total: ['#totalN', 'hud', 'glyphs'], points: ['#totalL', 'hud', 'glyphs'], goalline: ['#toBeat', 'message', 'glyphs'], speed: ['#readout', 'hud', 'box'], lap: ['#lap', 'hud', 'glyphs'], clock: ['#clock', 'hud', 'glyphs'],
    exit: ['#exit', 'hud', 'box'], fs: ['#fs', 'hud', 'box'], snd: ['#snd', 'hud', 'box'], restart: ['#restart', 'hud', 'box'], list: ['#plist', 'hud', 'box'], map: ['#map', 'hud', 'box'], skip: ['#skip', 'hud', 'box'],
    readout: ['#park', 'message', 'box'], tip: ['#parktip', 'message', 'box'], orient: ['#orient', 'message', 'box'], missions: ['#missions', 'message', 'box'], prompt1: ['#prompt1', 'message', 'box'],
    vs: ['#vs', 'message', 'box'], meter: ['#meter', 'message', 'box'], callout: ['#callouts > .callout', 'message', 'glyphs'], live: ['#live', 'message', 'kids'], boost: ['#boost.on', 'message', 'glyphs'],
    count: ['#count.on', 'start', 'glyphs'], prompt: ['#onboard .prompt', 'message', 'box'], info: ['#onboard .info', 'message', 'box'],
    slider: ['#pads .slider', 'control', 'box'], brake: ['#pads .brake', 'control', 'box'], go: ['#pads .go', 'control', 'box'],
    /* the park, live (briefs/PARK-LIVE.md): only there with live on (LIVE_QUERY=live=on), else never shown; the count is a line inside the list button, measured as the list */
    horn: ['#lhorn', 'control', 'box'], react: ['#lreact', 'control', 'box'], picker: ['#lpick', 'control', 'box'],
  };
  const pieces = () => {
    /* the total as it settles: its pop (index.html totalPop, 0.38 s from 1.35 times its size about its centre, when a banked chain lands) is a moment, and its glyph box then reached 2 px into a race's points pill; a sample taken in that moment was this probe's "total over vs" (19 December 2026, review/phonefit/REPORT.md) */
    { const tn = document.querySelector('#totalN'); if (tn) for (const a of tn.getAnimations()) a.finish(); }
    const out = {};
    for (const [name, [sel, kind, how]] of Object.entries(PIECES)) {
      const e = document.querySelector(sel); if (!shown(e)) continue;
      let r;
      if (how === 'kids') { const rs = [...e.children].filter(c => c.textContent).map(glyphs).filter(b => b.width); if (!rs.length) continue; const x = Math.min(...rs.map(b => b.left)), y = Math.min(...rs.map(b => b.top)); r = { left: x, top: y, width: Math.max(...rs.map(b => b.right)) - x, height: Math.max(...rs.map(b => b.bottom)) - y }; }
      else r = how === 'glyphs' ? glyphs(e) : e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      out[name] = { kind, x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90), font: minFont(e) };
    }
    return out;
  };
  /* the clear region for this frame: the car's box and the fan of ground ahead of it, projected by the game's camera; a convex hull, as [x, y] */
  const hull = pts => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const fan = () => {
    const cam = F.scene.camera; cam.updateMatrixWorld(); const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements, W = innerWidth, H = innerHeight;
    const proj = (x, y, z) => { const a = V[0] * x + V[4] * y + V[8] * z + V[12], b = V[1] * x + V[5] * y + V[9] * z + V[13], c = V[2] * x + V[6] * y + V[10] * z + V[14], d = V[3] * x + V[7] * y + V[11] * z + V[15];
      const cx = P[0] * a + P[4] * b + P[8] * c + P[12] * d, cy = P[1] * a + P[5] * b + P[9] * c + P[13] * d, cw = P[3] * a + P[7] * b + P[11] * c + P[15] * d; if (cw <= 0.05) return null; return [(cx / cw * 0.5 + 0.5) * W, (-cy / cw * 0.5 + 0.5) * H]; };
    const p = F.pose, c = F.world.car, y0 = p.y || 0, car = [], road = [];
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), lx = -Math.cos(p.yaw), lz = Math.sin(p.yaw);
    for (const f of [-2.3, 2.3]) for (const l of [-0.95, 0.95]) for (const y of [0, 1.35]) { const q = proj(p.x + fx * f + lx * l, y0 + y, p.z + fz * f + lz * l); if (q) car.push(q); }
    /* the road ahead: along the way the car is going (its heading when it is all but still) */
    const sp = Math.hypot(c.wvx || 0, c.wvz || 0), hx = sp > 3 ? c.wvx / sp : fx, hz = sp > 3 ? c.wvz / sp : fz, sx = -hz, sz = hx, len = rule.SPEED * rule.LOOK;
    for (const k of [-1 / rule.RADIUS, 0, 1 / rule.RADIUS]) for (let s = 0; s <= len; s += 1.5) { const f = k ? Math.sin(k * s) / k : s, l = k ? (1 - Math.cos(k * s)) / k : 0;
      for (const o of [-rule.HALF, rule.HALF]) { const q = proj(p.x + hx * f + sx * (l + o), y0, p.z + hz * f + sz * (l + o)); if (q) road.push(q); } }
    const clamp = q => [Math.max(0, Math.min(W, q[0])), Math.max(0, Math.min(H, q[1]))];
    return { hull: hull(car.concat(road).map(clamp)).map(q => [Math.round(q[0]), Math.round(q[1])]), car: hull(car.map(clamp)).map(q => [Math.round(q[0]), Math.round(q[1])]) };
  };
  window.__fit = { frames, pieces, fan, shown };
  return true;
};

/* the park's stages: each a state of the HUD forced through its own calls, then measured with no frame in between */
const PARK = async () => {
  const F = window.__feel, L = window.__loop, H = F.hud, T = window.__fit, out = [], C = await import('/src/park/challenges.js'), K = L.LOOP.PARK;
  const still = { id: null, value: 0, level: 0 };
  const settle = ms => new Promise(r => setTimeout(r, ms));
  T.frames(30); out.push({ stage: 'park: as it lands', p: T.pieces(), car: T.fan().car });
  const I = await import('/src/i18n/index.js').catch(() => ({ lang: () => 'en', t: (k, v) => ({ 'bw.BRAKE': 'BRAKE', 'race.intro': 'Slide close to him for more points, ahead or behind', 'live.here': v && v.n + ' here', 'live.joined': v && v.name + ' joined', 'mission.done': v && 'MISSION: ' + v.text })[k], sayCallout: x => x }));   // the words in the language on the address (LANG_QUERY=lang=zh), the English as it was; a build before the table (--ref) has the English alone
  const steps = (K.GUIDE && K.GUIDE.STEPS) || [];
  for (let i = 0; i < steps.length; i++) { const hold = steps[i].id === 'hold', arch = steps[i].id === 'arch'; H.parkGoal({ n: i + 1, of: steps.length, text: (arch ? I.t('guide.arch.tap') : steps[i].text).replace('{brake}', I.t('bw.BRAKE')).replace('{s}', String(steps[i].seconds || '')), angle: steps[i].target ? 0.6 : null, dist: steps[i].target ? 888 : null, held: hold ? 9.9 : null, tap: arch, done: false }); H.park(still, '', '', 0, 1 / 60); out.push({ stage: 'park: goal ' + (i + 1), p: T.pieces() }); }
  if (steps.length && K.GUIDE.INTRO) { H.parkGoal({ intro: [K.GUIDE.INTRO.first, K.GUIDE.INTRO.then] }); H.park(still, '', '', 0, 1 / 60); out.push({ stage: 'park: the hook', p: T.pieces() }); H.parkGoal({ done: true, held: 10, coins: K.GUIDE.COINS }); H.park(still, '', '', 0, 1 / 60); out.push({ stage: 'park: how long it was held', p: T.pieces() }); }
  if (steps.length) { H.parkGoal({ done: true, coins: K.GUIDE.COINS }); H.park(still, '', '', 0, 1 / 60); out.push({ stage: 'park: goal DONE pop', p: T.pieces() }); H.parkGoal(null); H.park(still, '', '', 0, 1 / 60); }
  for (const c of C.CHALLENGES) {
    const gold = K.TARGETS ? K.TARGETS[c.id][2] : null, v = Math.max(gold || 0, c.id === 'chain' ? 99999 : c.id === 'slide' ? 9999 : c.id === 'wall' ? 999 : c.id === 'trap' || c.id === 'gate' ? 299 : 99);
    { const t = document.querySelector('#totalN'); t.textContent = '124606'; t.dataset.len = '6'; }
    H.parkWon({ id: c.id, label: c.label, level: 'gold', coins: Math.max(...K.COINS[c.id]), seconds: 3 }); H.park({ id: c.id, value: v, level: 3 }, c.label, C.sayValue(c.id, v), 3, 1 / 60);
    await settle(480);   // past the won pop's 0.45 s
    out.push({ stage: 'park: level won, ' + c.id, p: T.pieces() });
  }
  H.parkWon({ id: 'x', label: '', level: 'gold', coins: 0, seconds: 0.001 }); H.park(still, '', '', 0, 1);
  if (K.PURPOSE) { H.setPark(true, undefined, K.PURPOSE); H.park(still, '', '', 0, 1 / 60); out.push({ stage: 'park: the purpose line', p: T.pieces() }); H.setPark(true, undefined, null); H.park(still, '', '', 0, 1 / 60); }
  /* the park, live, at its fullest (with live on, LIVE_QUERY=live=on): the count under the list button, the horn and the reactions with the picker open, and a joined callout at a name's longest */
  const lb = document.querySelector('#livebar');
  if (lb) {
    const lc = document.querySelector('#plistL'), pk = document.querySelector('#lpick');
    lc.hidden = false; lc.textContent = I.t('live.here', { n: 11 }); document.querySelector('#plist').classList.add('live'); lb.hidden = false; pk.hidden = false;
    H.notice(I.t('live.joined', { name: 'Velvet Wombat 27' }), 'live');
    out.push({ stage: 'park, live: the count, horn, reactions open, a joined callout', p: T.pieces() });
    document.querySelector('#callouts').textContent = ''; lc.hidden = true; document.querySelector('#plist').classList.remove('live'); lb.hidden = true; pk.hidden = true;
  }
  /* the best shape line: 21 s standing still with the HUD up (ui/hud.js NUDGE), then a callout with it and the goal */
  T.frames(60 * 21); const o = document.querySelector('#orient');
  H.notice(I.sayCallout('ORANGE WALL x2'), 'good');
  out.push({ stage: 'park: the best shape line' + (o && !o.hidden ? '' : ' (not shown here)') + ', the goal and a callout', p: T.pieces() });
  document.querySelector('#callouts').textContent = '';
  return out;
};
/* a scripted drive, measuring the clear region each sixth frame and the live number and callouts as they come */
const DRIVE = ({ seconds, script }) => {
  const F = window.__feel, T = window.__fit, fans = [], seen = {};
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60;
    if (script === 'park') F.inject = t < 3.5 ? { steer: 0, throttle: 1, brake: 0, handbrake: 0 } : t < 5.5 ? { steer: -1, throttle: 1, brake: 0, handbrake: 1 } : t < 6 ? { steer: 0, throttle: 1, brake: 0, handbrake: 0 } : { steer: 1, throttle: 1, brake: 0, handbrake: 1 };
    T.frames(1);
    if (i % 6 === 5) { fans.push(T.fan()); const p = T.pieces(); for (const k of ['live', 'callout', 'boost', 'meter']) if (p[k]) { (seen[k] = seen[k] || []).push(p[k]); } }
  }
  if (script === 'park') F.inject = null;
  return { fans, seen, state: window.__loop.app.state, speed: F.pose.speed };
};
const ARCH = () => { const F = window.__feel, L = window.__loop, c = F.world.car, ex = L.app.ground.park.exit; c.x = ex.x + 25; c.z = ex.z; c.yaw = Math.PI / 2; c.wvx = -14; c.wvz = 0; c.r = 0; Object.assign(c, { steerDriver: 0, steer: 0, hb: 0, hbGrip: 0, drifting: 0, driftTarget: 0, prevBeta: 0, holdT: 0, heldT: 0, wallHold: 0, slip: 0 }); L.app.exitSide = 0; F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; let n = 0; while (L.app.state === 'free' && n++ < 240) window.__fit.frames(1); F.inject = null; return L.app.state + ' ' + (L.app.spec && L.app.spec.mode); };
const RUN = async () => {
  const F = window.__feel, L = window.__loop, H = F.hud, T = window.__fit, out = [];
  if (L.app.state !== 'countdown') { L.startRun(L.careerSpec(0)); }
  T.frames(20); await new Promise(r => setTimeout(r, 380));   // past the box's 0.3 s way in
  out.push({ stage: 'run: the countdown, heading and missions', p: T.pieces() });
  let n = 0; while (L.app.state === 'countdown' && n++ < 400) T.frames(1);
  T.frames(6); out.push({ stage: 'run: GO, the missions still up', p: T.pieces() });
  return out;
};
const RUN2 = async () => {
  const F = window.__feel, L = window.__loop, H = F.hud, T = window.__fit, out = [], I = await import('/src/i18n/index.js').catch(() => ({ lang: () => 'en', t: (k, v) => ({ 'bw.BRAKE': 'BRAKE', 'race.intro': 'Slide close to him for more points, ahead or behind', 'live.here': v && v.n + ' here', 'live.joined': v && v.name + ' joined', 'mission.done': v && 'MISSION: ' + v.text })[k], sayCallout: x => x }));
  const longest = (L.app.missions && L.app.missions.missions || []).map(m => m.text).sort((a, b) => b.length - a.length)[0] || 'Hold one slide for 6 seconds';
  { const t = document.querySelector('#totalN'); t.textContent = '124606'; t.dataset.len = '6'; }
  H.notice(I.t('mission.done', { text: longest }), 'mission');
  out.push({ stage: 'run: under way, the goal line, a mission callout', p: T.pieces() });
  if (I.t('bd.behind', { n: 1, name: 'x' }) !== 'bd.behind') { const l = document.querySelector('#toBeat'), was = l.textContent; l.textContent = I.t('bd.behind', { n: '12,345', name: 'Crimson Quokka 27' }); out.push({ stage: 'run: racing another player, the longest line', p: T.pieces() }); l.textContent = was; }
  document.querySelector('#callouts').textContent = '';
  H.notice(I.sayCallout('ORANGE WALL x2'), 'good'); out.push({ stage: 'run: a score callout', p: T.pieces() });
  document.querySelector('#callouts').textContent = '';
  return out;
};
const RESULTS = async () => {
  const L = window.__loop, T = window.__fit; if (window.__boardFake) L.app.duel = window.__boardFake; L.finishNow(); await new Promise(r => setTimeout(r, 60)); T.frames(30);
  const s = document.querySelector('#screens.on'), W = innerWidth, H = innerHeight, btn = [], small = [];
  if (!s) return { on: false };
  for (const b of s.querySelectorAll('button')) { if (!T.shown(b)) continue; const r = b.getBoundingClientRect(); if (!r.width) continue; btn.push({ text: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), in: r.left >= -0.5 && r.top >= -0.5 && r.right <= W + 0.5 && r.bottom <= H + 0.5 }); }
  const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim() || !T.shown(n.parentElement)) continue; const f = parseFloat(getComputedStyle(n.parentElement).fontSize); if (f < 12) small.push(n.textContent.trim().slice(0, 30) + ' ' + f); }
  return { on: true, scrolls: s.scrollHeight > s.clientHeight + 1, scrollH: s.scrollHeight, clientH: s.clientHeight, btn, small };
};
const BATTLE = async () => {
  const F = window.__feel, L = window.__loop, H = F.hud, T = window.__fit, out = [], I = await import('/src/i18n/index.js').catch(() => ({ lang: () => 'en', t: (k, v) => ({ 'bw.BRAKE': 'BRAKE', 'race.intro': 'Slide close to him for more points, ahead or behind', 'live.here': v && v.n + ' here', 'live.joined': v && v.name + ' joined', 'mission.done': v && 'MISSION: ' + v.text })[k], sayCallout: x => x }));
  L.startRun(L.battleSpec(L.RIVALS[0].id)); T.frames(20); await new Promise(r => setTimeout(r, 380));
  out.push({ stage: 'race: the countdown, heading and points pill', p: T.pieces() });
  let n = 0; while (L.app.state === 'countdown' && n++ < 400) T.frames(1);
  T.frames(60);
  H.prompt(I.t('race.intro'), 3.2); T.frames(2); await new Promise(r => setTimeout(r, 380));
  { const t = document.querySelector('#totalN'); t.textContent = '124606'; t.dataset.len = '6'; }
  out.push({ stage: 'race: its first line, the pill, the place under the car', p: T.pieces() });
  H.notice(I.lang() === 'en' ? 'x1.6 CLOSE SLIDE' : 'x1.6 ' + I.sayCallout('CLOSE SLIDE'), 'tandem'); out.push({ stage: 'race: a callout', p: T.pieces() });
  return out;
};

/* in Node: the region as row spans, and the judging */
function spans(fans, H) {
  const rows = new Array(H + 1).fill(null);
  for (const f of fans) { const h = f.hull; if (h.length < 3) continue;
    for (let y = 0; y <= H; y++) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; if ((a[1] <= y && b[1] >= y) || (b[1] <= y && a[1] >= y)) { const t = a[1] === b[1] ? 0 : (y - a[1]) / (b[1] - a[1]); const x = a[0] + (b[0] - a[0]) * t; lo = Math.min(lo, x, a[1] === b[1] ? b[0] : x); hi = Math.max(hi, x, a[1] === b[1] ? b[0] : x); } }
      if (lo <= hi) rows[y] = rows[y] ? [Math.min(rows[y][0], lo), Math.max(rows[y][1], hi)] : [lo, hi]; } }
  return rows;
}
const inRegion = (r, rows) => { let a = 0; for (let y = Math.max(0, Math.ceil(r.y)); y <= Math.min(rows.length - 1, Math.floor(r.y + r.h)); y++) { const s = rows[y]; if (s) a += Math.max(0, Math.min(r.x + r.w, s[1]) - Math.max(r.x, s[0])); } return Math.round(a); };
const over = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
/* pairs that are one thing or ride together by design */
const PAIR_OK = new Set(['total|points', 'live|meter']);
const GLYPHS = new Set(['total', 'points', 'goalline', 'lap', 'clock', 'callout', 'live', 'boost', 'count']);   // measured by their glyphs' boxes, which stand a few px proud of the ink
function judge(size, stage, p, rows, carBox) {
  const bad = { region: [], overlap: [], outside: [], small: [], edge: [], desk: [] }, names = Object.keys(p), [st, sr, sb, sl] = size.sa, W = size.w, H = size.h, touch = size.touch !== false;
  const kindOf = n => n === 'missions' && /countdown/.test(stage) ? 'start' : p[n].kind;   // the heading and missions are part of the start lights while the car is on the grid
  for (const n of names) { const r = p[n];
    if (r.kind === 'control') { if (carBox && over(r, { x: carBox[0], y: carBox[1], w: carBox[2] - carBox[0], h: carBox[3] - carBox[1] })) bad.region.push(n + ' over the car'); }   // a thumb's control may stand on the road beside the car, never on the car
    else if (rows && kindOf(n) !== 'start') { const a = inRegion(r, rows); if (a > 4) (!touch ? bad.desk : bad.region).push(n + ' ' + a + ' px2'); }
    const tol = GLYPHS.has(n) ? 5 : 0.5;
    if (r.x < sl - tol || r.y < st - tol || r.x + r.w > W - sr + tol || r.y + r.h > H - sb + tol) bad.outside.push(n + ' [' + [r.x, r.y, r.x + r.w, r.y + r.h].map(Math.round).join(',') + ']');
    if (r.font !== null && r.font < RULE.MIN_TEXT) bad.small.push(n + ' ' + r.font + ' px');
    if (r.kind === 'control' && (r.x < RULE.EDGE - 0.5 || r.x + r.w > W - RULE.EDGE + 0.5)) bad.edge.push(n + ' ' + Math.round(Math.min(r.x, W - r.x - r.w)) + ' px from the edge'); }
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = names[i], b = names[j]; if (((a === 'live' || b === 'live') && !touch) || ((a === 'count' || b === 'count') && !(touch && (a === 'missions' || b === 'missions')))) continue;   /* the count is over the grid by design, but never under or over the card (23 December 2026) */ if (PAIR_OK.has(a + '|' + b) || PAIR_OK.has(b + '|' + a)) continue; if (over(p[a], p[b])) bad.overlap.push(a + ' over ' + b); }
  return bad;
}

async function measure(dir, sizes, label) {
  const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href + '?' + label);
  const env = await R.start(), out = {};
  try {
    for (const size of sizes) {
      const tag = tagOf(size), touch = size.touch !== undefined ? size.touch : true;
      const pg = await R.openPage(env, { width: size.w, height: size.h }, Q, { touch, init: size.safari ? SAFARI(size.safari === 'home') : null });
      const page = pg.page, cdp = await pg.context.newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: size.sa[0], right: size.sa[1], bottom: size.sa[2], left: size.sa[3] } });
      await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
      await page.evaluate(HELPERS, RULE);
      const env0 = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:env(safe-area-inset-left);right:env(safe-area-inset-right);top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom)'; document.body.appendChild(d); const b = d.getBoundingClientRect(); d.remove(); return [b.top, innerWidth - b.right, innerHeight - b.bottom, b.left].map(Math.round); });
      const shot = async name => { if (!SHOTS || label !== 'now') return; fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true }); await page.evaluate(() => window.__fit.frames(1, true)); await page.screenshot({ path: path.join(OUT, 'shots', tag + '-' + name + '.png'), timeout: 240000 }); };
      const stages = [];
      await shot('1-park');
      stages.push(...await page.evaluate(PARK));
      const d1 = await page.evaluate(DRIVE, { seconds: 8, script: 'park' });
      await shot('2-park-slide');
      const arch = await page.evaluate(ARCH);
      stages.push(...await page.evaluate(RUN));
      await shot('3-run-go');
      await page.evaluate(() => { const L = window.__loop; window.__feel.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive }); });
      const d2 = await page.evaluate(DRIVE, { seconds: 10, script: 'run' });
      stages.push(...await page.evaluate(RUN2));
      await shot('4-run');
      const results = await page.evaluate(RESULTS);
      if (SHOTS && label === 'now') await page.screenshot({ path: path.join(OUT, 'shots', tag + '-5-results.png'), timeout: 240000 });
      stages.push(...await page.evaluate(BATTLE));
      await shot('6-race');
      out[tag] = { size, env: env0, arch, stages, drives: { park: d1, run: d2 }, results, errors: pg.errors.filter(e => !/music|media|audio|aac|m4a|decode/i.test(e)).slice(0, 4) };
      await pg.close();
      process.stdout.write('.');
    }
  } finally { await env.close(); }
  process.stdout.write('\n');
  return out;
}
function assess(out) {
  const res = {};
  for (const [tag, r] of Object.entries(out)) {
    const size = r.size, rows = spans(r.drives.park.fans.concat(r.drives.run.fans), size.h);
    const tally = { region: [], overlap: [], outside: [], small: [], edge: [], desk: [] };
    const c0 = (r.stages[0].car || []), carBox = c0.length ? [Math.min(...c0.map(q => q[0])), Math.min(...c0.map(q => q[1])), Math.max(...c0.map(q => q[0])), Math.max(...c0.map(q => q[1]))] : null;
    for (const s of r.stages) { const b = judge(size, s.stage, s.p, rows, carBox); for (const k in tally) for (const x of b[k]) tally[k].push(s.stage + ': ' + x); }
    /* the live number and the callouts as they came in the drives */
    for (const [dn, d] of Object.entries(r.drives)) for (const [k, list] of Object.entries(d.seen)) { let worst = 0, small = null; for (const p of list) { worst = Math.max(worst, inRegion(p, rows)); if (p.font !== null && p.font < RULE.MIN_TEXT) small = p.font; } if (worst > 4) (size.touch === false ? tally.desk : tally.region).push(dn + ' drive: ' + k + ' ' + worst + ' px2 at worst of ' + list.length + ' sightings'); if (small) tally.small.push(dn + ' drive: ' + k + ' ' + small + ' px'); }
    const startOver = []; for (const s of r.stages) if (s.p.count) { const a = inRegion(s.p.count, rows); if (a > 4) startOver.push(s.stage + ' "' + s.p.count.text + '" ' + a + ' px2'); }
    const resBad = !r.results.on ? ['no results screen'] : r.results.btn.filter(b => !b.in).map(b => b.text + ' off screen').concat(r.results.small.length ? [r.results.small.length + ' texts under 12 px (' + r.results.small.slice(0, 3).join('; ') + ')'] : []);
    const area = rows.reduce((a, s) => a + (s ? s[1] - s[0] : 0), 0), top = rows.findIndex(s => s), bot = rows.length - 1 - rows.slice().reverse().findIndex(s => s);
    res[tag] = { carBox, tally, startOver, resBad, env: r.env, envOk: r.env.join() === size.sa.join(), region: { share: +(area / (size.w * size.h)).toFixed(3), top, bottom: bot, topSpan: rows[top + 2] ? rows[top + 2].map(Math.round) : null, midSpan: rows[Math.round((top + bot) / 2)].map(Math.round) }, errors: r.errors, arch: r.arch };
  }
  return res;
}

const sizes = SIZES.filter(s => !ONLY || ONLY.split(',').includes(tagOf(s)));
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const now = await measure(root, sizes, 'now'), A = assess(now);
const KINDS = { region: '1. in the clear region', overlap: '2. overlaps', outside: '3. outside the screen or the safe area', small: '4. text under 12 px', edge: '5. controls in Safari\'s edge swipes' };
for (const [tag, a] of Object.entries(A)) {
  const s = now[tag].size, n = Object.values(a.tally).reduce((x, l) => x + l.length, 0) + a.resBad.length;
  console.log('\n' + tag + '  ' + s.name + '  (insets ' + s.sa.join(' ') + '; clear region ' + Math.round(a.region.share * 100) + '% of the screen, rows ' + a.region.top + ' to ' + a.region.bottom + '; the car at rest ' + JSON.stringify(a.carBox) + ')');
  say(a.envOk, tag + ' the page reads the insets set (' + a.env.join(' ') + ')');
  if (a.tally.desk.length) console.log('     reported, not judged (a desktop is as it was: the live number and a race\'s place by the car, the keys\' prompts, the missions for 2.5 s after GO): in the clear region: ' + [...new Set(a.tally.desk.map(x => x.slice(x.lastIndexOf(': ') + 2).replace(/ \d+ px2.*/, '')))].join(', ') + ' (' + a.tally.desk.length + ')');
  for (const k in KINDS) say(a.tally[k].length === 0, tag + ' ' + KINDS[k] + ': ' + (a.tally[k].length ? a.tally[k].length + ': ' + [...new Set(a.tally[k])].slice(0, 8).join(' | ') : 'none'));
  say(a.resBad.length === 0, tag + ' 6. the results: ' + (a.resBad.join(' | ') || 'every button on screen, no small text') + (now[tag].results.scrolls ? ' (the screen scrolls: ' + now[tag].results.scrollH + ' in ' + now[tag].results.clientH + ')' : ''));
  say(a.errors.length === 0 && /countdown career/.test(a.arch), tag + ' the arch starts the career (' + a.arch + '), no page errors ' + a.errors.join(' | '));
  if (a.startOver.length) console.log('     reported, not judged: the start lights over the region: ' + a.startOver.join(' | '));
}
let refOut = null;
if (!NOREF) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'iphonefit-'));
  execFileSync('sh', ['-c', `git -C "${repo}" archive ${REF} crazygames | tar -x -C "${tmp}"`]);
  fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules'));
  const ka = SIZES.filter(s => ['874x292s', '852x310s'].includes(tagOf(s)));
  const old = await measure(path.join(tmp, 'crazygames'), ONLY && args.includes('--refall') ? sizes : args.includes('--refall') ? SIZES : ka, 'ref'), B = assess(old);
  refOut = { ref: REF, assessed: B };
  for (const [tag, b] of Object.entries(B)) { const c = k => b.tally[k].length; const caught = c('region') > 0 && c('overlap') > 0 && c('outside') > 0 && c('small') > 0;
    if (ka.some(s => tagOf(s) === tag)) say(caught, 'known answer: ' + REF + ' at ' + tag + ': in the region ' + c('region') + ', overlaps ' + c('overlap') + ', outside ' + c('outside') + ', small text ' + c('small') + ', edge ' + c('edge') + ': ' + (caught ? 'CAUGHT' : 'MISSED'));
    else console.log('  ' + REF + ' ' + tag + ': region ' + c('region') + ', overlaps ' + c('overlap') + ', outside ' + c('outside') + ', small ' + c('small') + ', edge ' + c('edge') + ', results ' + b.resBad.length); }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, ONLY ? 'fit-part.json' : 'fit.json'), JSON.stringify({ rule: RULE, assessed: A, ref: refOut, stages: Object.fromEntries(Object.entries(now).map(([k, r]) => [k, { size: r.size, stages: r.stages, results: r.results }])) }));   // one line: every piece's box at every stage and size
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
