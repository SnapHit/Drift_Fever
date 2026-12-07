/* A NEW PLAYER'S FIRST MINUTE, ON A PHONE ON ITS SIDE (4 December 2026),
   after the author played it so and found messages over most of the
   middle of the screen inside 30 seconds. From an empty save at
   driftfever.com as shipped (the park, the loan, the map, the slider and
   pedals), a scripted thumb drives 60 s: GO held, steering swept, BRAKE
   tapped now and then. Every quarter second, every piece of text on
   screen that is not the always-there HUD (score, speed, buttons, map,
   slider and pedals) is recorded with its box, and how much of the
   middle of the screen (the middle three fifths across, the middle
   seven tenths down) it covers. Screenshots every 3 s go to KEEP if set.
   Pass: no message ever covers the middle; only the score's own pops
   (the live number over the car, a banked chain flying to the total) and
   the park's readout may, and are reported. The score's callouts are
   judged on their own: one at a time, none over a piece of the HUD, and
   none in the band where the car and the road ahead are (from 0.38 of
   the height down to 0.8; game/test/iphone/fit.js measures the road
   itself).
   Known answer: the game before the clean pass (?clean=1), caught.

   node game/test/clean/firstminute.js   writes review/clean/firstminute.json
   SIZES=844x390,915x412  KEEP=/some/folder (screenshots, drawn: slow)  */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';

const SIZES = (process.env.SIZES || '844x390,915x412,390x844,1280x720').split(',').map(s => { const [width, height] = s.split('x').map(Number); return { width, height }; });
const Q = 'start=park&map=1&pads=2&park=2&first=2';
const KEEP = process.env.KEEP || null;
const SECONDS = +(process.env.SECONDS || 60);

const PAGE = ({ seconds, shoot }) => (async () => {
  const F = window.__feel; F.draw = !!shoot; window.__clock = window.__clock || 1000;
  const frames = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const ALWAYS = ['total', 'readout', 'exit', 'fs', 'snd', 'plist', 'map', 'pads', 'streaks', 'runinfo'];
  const vw = innerWidth, vh = innerHeight, mid = { x: vw * 0.2, y: vh * 0.15, w: vw * 0.6, h: vh * 0.7 };
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const visible = e => { if (e.hidden || e.closest('[hidden]')) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
  const seen = {}, timeline = [];
  const HUDQ = ['#total', '#park', '#map', '#plist', '#exit', '#fs', '#snd', '#restart', '#readout', '#vs', '#runinfo', '#pads .slider', '#pads .brake', '#pads .go'];
  const look = t => {
    const roots = [...document.querySelectorAll('#hud > *, #onboard, #onboard > *, body > .fly, #hud > .fly, #hud > .shard, #splash, #callouts > *')];
    let cover = 0; const now = [];
    for (const e of roots) {
      const id = e.id || e.className || e.tagName;
      if (ALWAYS.includes(e.id) || ALWAYS.some(a => e.closest('#' + a))) continue;
      if (!visible(e)) continue;
      const text = (e.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      let r = e.getBoundingClientRect();
      if (/callout/.test(e.className)) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }   // a callout is a full width block: its words are what covers
      if (r.width < 2 || r.height < 2) continue;
      const box = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
      const c = inter(box, mid) / (mid.w * mid.h);
      const key = id + ': ' + text.slice(0, 90);
      if (!seen[key]) seen[key] = { id, text: text.slice(0, 200), first: t, last: t, box, cover: c };
      seen[key].last = t; if (c > seen[key].cover) { seen[key].cover = c; seen[key].worstBox = box; }
      if (/^callout /.test(id)) { const bs = seen[key].boxes = seen[key].boxes || []; if (!bs.some(q => q.x === box.x && q.y === box.y)) bs.push(box); }
      if (/^callout /.test(id)) for (const q of HUDQ) { const h = document.querySelector(q); if (!h || !visible(h)) continue; let hr = h.getBoundingClientRect(); if (q === '#total') { const rs = ['#totalN', '#totalL'].map(z => { const g = document.createRange(); g.selectNodeContents(document.querySelector(z)); return g.getBoundingClientRect(); }).filter(z => z.width); if (!rs.length) continue; const x0 = Math.min(...rs.map(z => z.left)), y0 = Math.min(...rs.map(z => z.top)); hr = { left: x0, top: y0, width: Math.max(...rs.map(z => z.right)) - x0, height: Math.max(...rs.map(z => z.bottom)) - y0 }; } if (inter(box, { x: hr.left, y: hr.top, w: hr.width, h: hr.height }) > 1) (seen[key].over = seen[key].over || {})[q] = [Math.round(hr.left), Math.round(hr.top), Math.round(hr.width), Math.round(hr.height), 'at', box.x, box.y, box.w, box.h]; }
      cover += c; now.push(id);
    }
    timeline.push({ t, cover: Math.round(cover * 1000) / 1000, pieces: now.join(' ') });
  };
  const shots = [];
  for (let s = 0; s < seconds * 4; s++) {
    const t = s / 4;
    /* a thumb: GO held after the first second, the slider swept left and right in 2.6 s waves, BRAKE held 0.5 s every 4 s while steering */
    const steer = t < 1.5 ? 0 : Math.sin((t - 1.5) * Math.PI * 2 / 2.6) > 0.3 ? 1 : Math.sin((t - 1.5) * Math.PI * 2 / 2.6) < -0.3 ? -1 : 0;
    const hb = t > 3 && (t % 4) < 0.5 && steer !== 0 ? 1 : 0;
    F.inject = { steer, throttle: t < 1 ? 0 : 1, brake: 0, handbrake: hb };
    frames(15);
    await new Promise(r => setTimeout(r, 20));
    look(t + 0.25);
    if (shoot && s % 12 === 11) shots.push(t + 0.25);
    if (shoot && s % 12 === 11) await window.__shoot(t + 0.25);
  }
  F.inject = null;
  return { seen: Object.values(seen), timeline, vw, vh };
})();

const SCORE = /^(live|fly|shard|callout|park$)/;   // the score's own pops, its callouts (judged on their own below) and the park's readout
async function measure(query) {
  const env = await R.start(), out = {};
  try {
    for (const vp of SIZES) {
      const pg = await R.openPage(env, vp, query, { touch: true });
      const name = vp.width + 'x' + vp.height;
      await pg.page.exposeFunction('__shoot', async t => { if (KEEP) { fs.mkdirSync(KEEP, { recursive: true }); await pg.page.screenshot({ path: path.join(KEEP, name + (query.includes('clean=1') ? '-before-' : '-') + String(t.toFixed(2)).padStart(6, '0') + '.png'), timeout: 240000 }); } });
      out[name] = { ...(await pg.page.evaluate(PAGE, { seconds: SECONDS, shoot: !!KEEP })), errors: pg.errors.slice(0, 3) };
      await pg.close();
    }
  } finally { await env.close(); }
  return out;
}
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
function judge(out, label, list) {
  const res = {};
  for (const [k, r] of Object.entries(out)) {
    /* #orient is the one line the author asked for on 6 December 2026 (ui/hud.js NUDGE): judged on its own below, not as clutter */
    const orient = r.seen.filter(m => m.id === 'orient');
    const msgs = r.seen.filter(m => !SCORE.test(m.id) && m.id !== 'orient' && m.cover > 0), pops = r.seen.filter(m => SCORE.test(m.id));
    const band = b => b.y < r.vh * 0.8 && b.y + b.h > r.vh * 0.38;   // from 0.38 of the height down (was 0.2): the road ahead starts no higher than that at any size measured (game/test/iphone/fit.js, 7 December 2026: 0.384 at 874x292, the highest), and since that round a phone's callouts sit above it, under the score, not at the bottom over the car
    const calls = r.seen.filter(m => /^callout /.test(m.id)), callBad = calls.filter(m => (m.boxes || [m.box]).some(band) || m.over);
    const stacked = Math.max(0, ...r.seen.filter(m => m.id === 'callouts').map(m => (m.text.match(/BIG ANGLE|LONG CHAIN|NEAR MISS|ORANGE WALL|CHAIN LOST|MISSION|\+\d+/g) || []).length));
    const worstPop = pops.reduce((a, b) => b.cover > a.cover ? b : a, { cover: 0 });
    res[k] = { msgs, worstPop, calls, callBad, stacked, orient };
    if (list) for (const m of r.seen) console.log('  ' + k + ' ' + m.first.toFixed(2) + '-' + m.last.toFixed(2) + ' s  cover ' + Math.round(m.cover * 100) + '%  [' + m.id + '] ' + m.text.slice(0, 100));
    if (r.errors.length) console.log('  ' + k + ' errors: ' + r.errors.join(' | '));
  }
  return res;
}
const now = await measure(Q + '&clean=2'), before = await measure(Q + '&clean=1');
const a = judge(now, 'shipped', true), b = judge(before, 'before', false);
for (const k of Object.keys(a)) {
  const o = a[k].orient;
  say(o.length <= 1 && o.every(m => m.last - m.first <= 6.6 && m.cover <= 0.12), k + ': the best shape line (ui/hud.js NUDGE) at most once, at most 6.6 s, at most 12% of the middle (' + (o.map(m => m.first.toFixed(1) + ' to ' + m.last.toFixed(1) + ' s, ' + Math.round(m.cover * 100) + '%').join('; ') || 'not shown') + ')');
  say(a[k].msgs.length === 0 && now[k].errors.length === 0, k + ', as shipped: no message over the middle in ' + SECONDS + ' s (' + (a[k].msgs.map(m => m.id + ' ' + Math.round(m.cover * 100) + '% "' + m.text.slice(0, 40) + '"').join('; ') || 'none') + '); the score\'s pops at most ' + Math.round(a[k].worstPop.cover * 100) + '%' + (a[k].worstPop.text ? ' ("' + a[k].worstPop.text.slice(0, 30) + '")' : ''));
  say(a[k].calls.length > 0 && a[k].callBad.length === 0 && a[k].stacked <= 1, k + ', as shipped: ' + a[k].calls.length + ' callouts, one at a time (most at once ' + a[k].stacked + '), none over the HUD or the car and the road ahead (' + (a[k].callBad.map(m => '"' + m.text + '" ' + JSON.stringify((m.boxes || []).slice(0, 4)) + ' ' + JSON.stringify(m.over || {})).join('; ') || 'none') + ')');
  say(b[k].msgs.length > 0, 'known answer: ' + k + ' before the clean pass (?clean=1): ' + b[k].msgs.length + ' messages over the middle, up to ' + Math.round(Math.max(0, ...b[k].msgs.map(m => m.cover)) * 100) + '%: ' + (b[k].msgs.length ? 'CAUGHT' : 'MISSED'));
}
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..', 'review', 'clean');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'firstminute.json'), JSON.stringify({ now, before }, null, 1));
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
