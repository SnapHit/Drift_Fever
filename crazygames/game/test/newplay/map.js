/* MEASURE 3, THE CORNER MAP (briefs/NEW-PLAYER.md priority 2, ?map=1).
   At 390x844, 844x390, 800x450 and 1280x720, each with touch (the
   strictest: the touch controls are on screen), in every kind of run
   (career track 1 with its ghost, the daily, a Track Lab track, a drift
   race against Kestrow) and in the stunt park:
   - the map is there;
   - it covers no part of the score (its text at its widest, 88,888),
     no HUD button (exit, full screen, sound, restart, the park's list,
     SKIP) and no touch control, by their boxes on the page; other HUD
     text it meets is reported, not failed;
   - the road ahead (the track's centre 4 to 60 m ahead of the car,
     projected) and the player's car are never under it;
   - its marks are where the cars are, read back from the picture: the
     white arrow, the rival's orange dot and the ghost's blue dot found
     by colour in a screenshot of the map, each within 12 px of where the
     map says that car is, their centre within MARK_TOL pixels of it.
   Known answer: the map moved over the score is caught.

   node game/test/newplay/map.js [--no-known]   writes review/newplay/map.json and map-<size>-<career|park>.png */
import path from 'node:path';
import * as R from '../feel/lib.js';
import * as N from './lib.js';

const args = process.argv.slice(2);
const SIZES = { phone: N.PHONE, side: N.PHONE_SIDE, cg: N.CG, desktop: N.DESKTOP };
const MODES = ['career', 'daily', 'lab', 'battle', 'park'];
const MARK_TOL = 5;   // px
const QUERY = 'first=2&map=1' + (args.includes('--query') ? '&' + args[args.indexOf('--query') + 1] : '');

/* the page's half: start a mode, drive it a while, then look */
const START = `(m) => {
  const L = window.__loop, F = window.__feel, A = L.app;
  F.inject = null; F.setDriver(null);
  if (m === 'park') { L.action('park'); L.action('free'); }
  else if (m === 'battle') L.startRun(L.battleSpec(L.RIVALS[0].id));
  else if (m === 'daily') L.action('daily');
  else if (m === 'lab') { L.action('lab'); L.action('lab-drive'); }
  else L.action('play-career', '0');
  L.skipCountdown();
  return A.state;
}`;
const LOOK = `() => {
  const L = window.__loop, F = window.__feel, A = L.app, el = document.getElementById('map');
  const box = e => { if (!e || e.hidden || e.classList.contains('hidden')) return null; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const textBox = (e, text) => { if (!e) return null; const was = e.textContent; if (text) e.textContent = text; const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); if (text) e.textContent = was; return r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  let shown = el; while (shown && shown !== document.body) { if (getComputedStyle(shown).display === 'none') break; shown = shown.parentElement; }
  const map = shown === document.body ? box(el) : null;
  const must = { score: textBox(document.getElementById('totalN'), '88,888'), scoreLabel: textBox(document.getElementById('totalL')) };
  for (const id of ['exit', 'fs', 'snd', 'restart', 'plist', 'skip']) must[id] = box(document.getElementById(id));
  document.querySelectorAll('#touch.on button, #pads.on .slider, #pads.on .go, #pads.on .brake').forEach((b, i) => { if (!document.getElementById('hud').classList.contains('hidden')) must['touch' + i + ':' + (b.dataset.b || b.className)] = box(b); });
  const speed = document.getElementById('speed'), angle = document.getElementById('angle'), sw = speed.textContent, aw = angle.textContent; speed.textContent = '223'; angle.textContent = '58';
  const other = { readout: box(document.getElementById('readout')), runinfo: textBox(document.getElementById('lap')), vs: box(document.getElementById('vs')), parkPill: box(document.getElementById('park')), missions: box(document.getElementById('missions')), prompt: box(document.querySelector('#onboard .prompt:not([hidden])')), info: box(document.querySelector('#onboard .info:not([hidden])')), parktip: box(document.getElementById('parktip')) };
  speed.textContent = sw; angle.textContent = aw;
  const hit = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const covers = Object.keys(must).filter(k => hit(map, must[k])), meets = Object.keys(other).filter(k => hit(map, other[k]));
  /* the road ahead and the car, projected */
  const cam = F.scene.camera, T = F.scene.THREE, v = new T.Vector3(), W = F.world, c = W.car, vw = window.innerWidth, vh = window.innerHeight;
  cam.updateMatrixWorld();
  const proj = (x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 && v.z > -1 ? { x: (v.x + 1) / 2 * vw, y: (1 - v.y) / 2 * vh } : null; };
  const inMap = p => !!p && !!map && p.x > map.l && p.x < map.r && p.y > map.t && p.y < map.b;
  let road = 0, roadPts = 0;
  const C = A.ground.centre || [];
  if (C.length) { const n = C.length, i0 = W.centreIndex || 0; for (let k = 2; k <= 30; k++) { const q = C[(i0 + k) % n]; const p = proj(q.x, (q.y || 0) + 0.2, q.z); if (p) { roadPts++; if (inMap(p)) road++; } } }
  const carPts = [[0, 0], [1, 2.2], [-1, 2.2], [1, -2.2], [-1, -2.2]].map(([dx, dz]) => { const s = Math.sin(c.yaw), co = Math.cos(c.yaw); return proj(c.x + dx * co + dz * s, (c.y || 0) + 0.6, c.z - dx * s + dz * co); });
  const carUnder = carPts.filter(inMap).length;
  /* where the map says the cars are */
  const M = L.map, pose = F.pose, g = A.ghost ? A.ghost.world.car : null, rv = A.rival ? A.rival.world.car : null;
  return { state: A.state, map, covers, meets, road, roadPts, carUnder, marks: { player: M.toPage(pose.x, pose.z), ghost: g ? M.toPage(g.x, g.z) : null, rival: rv ? M.toPage(rv.x, rv.z) : null }, ghostOn: !!g, rivalOn: !!rv, ground: A.ground.kind, stats: { ...M.stats } };
}`;
async function sideRun(known) {
  const env = await R.start();
  const out = {};
  try {
    for (const [size, vp] of Object.entries(SIZES)) {
      const pg = await R.openPage(env, vp, QUERY, { touch: true });
      const page = pg.page;
      await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* none */ } const L = window.__loop; L.save.reset(); L.action('title'); });
      /* a ghost for career track 1: a scripted run, ended where it is */
      await page.evaluate(() => { const L = window.__loop, F = window.__feel; F.draw = false; L.action('play-career', '0'); L.skipCountdown(); });
      await R.runFrames(page, 2);
      await page.evaluate(() => { window.__feel.inject = { steer: 0, throttle: 0, brake: 0, handbrake: 1 }; });   // held on the line for 3 s first, so the ghost runs well behind the run that races it and its dot is never under the player's arrow
      await R.runFrames(page, 180);
      await page.evaluate(() => { const F = window.__feel; F.inject = null; F.setDriver({ drift: null }); });
      await R.runFrames(page, 900);
      await page.evaluate(() => { window.__feel.setDriver(null); window.__loop.finishNow(); window.__loop.action('title'); });
      out[size] = {};
      for (const m of MODES) {
        const st = await page.evaluate(`(${START})(${JSON.stringify(m)})`);
        await R.runFrames(page, 2);
        await page.evaluate(() => { const F = window.__feel, A = window.__loop.app; F.draw = false; if (A.state === 'free') F.inject = { steer: 0.35, throttle: 1, brake: 0, handbrake: 0 }; else F.setDriver({ drift: '*' }); });
        await R.runFrames(page, 360);
        if (known) await page.evaluate(() => { const e = document.getElementById('map'); e.style.right = 'calc(50% - 50px)'; e.style.top = '12px'; });
        await page.evaluate(() => { window.__feel.draw = true; });
        await R.runFrames(page, 2);
        const look = await page.evaluate(`(${LOOK})()`);
        /* the picture, with the prompts out of the way of the map for the read back (their boxes were counted above) */
        await page.evaluate(() => { const o = document.getElementById('onboard'); if (o) o.style.visibility = 'hidden'; document.querySelectorAll('#callouts, #parktip, #missions').forEach(e => { e.style.visibility = 'hidden'; }); });
        let found = null;
        if (look.map && !known) {
          const clip = { x: Math.floor(look.map.l), y: Math.floor(look.map.t), width: Math.ceil(look.map.r - look.map.l), height: Math.ceil(look.map.b - look.map.t) };
          if (m === 'career' || m === 'park') await page.screenshot({ path: path.join(N.dir, 'map-' + size + '-' + m + '.png') });
          found = await page.evaluate(async ({ clip, png, want }) => {
            const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
            const c = document.createElement('canvas'); c.width = clip.width; c.height = clip.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);   // the screenshot is of the clip already
            const d = x.getImageData(0, 0, clip.width, clip.height).data, acc = { player: [0, 0, 0], rival: [0, 0, 0], ghost: [0, 0, 0] };
            for (let y = 0; y < clip.height; y++) for (let i = 0; i < clip.width; i++) {
              const o = (y * clip.width + i) * 4, r = d[o], g = d[o + 1], b = d[o + 2];
              const k = r >= 245 && g >= 245 && b >= 245 ? 'player' : r > 200 && g > 70 && g < 150 && b < 110 ? 'rival' : b > 225 && r > 140 && r < 200 && g > 160 && g < 215 ? 'ghost' : null;
              /* each mark's colour looked for within WIN px of where the map says it is (other HUD in that colour can sit under the map, a rival's name tag among it) */
              const w = k && want[k], WIN = 12;
              if (k && w && Math.abs(clip.x + i - w.x) <= WIN && Math.abs(clip.y + y - w.y) <= WIN) { acc[k][0] += i; acc[k][1] += y; acc[k][2]++; }
            }
            const out = {};
            for (const k of Object.keys(acc)) out[k] = acc[k][2] >= 3 ? { x: clip.x + acc[k][0] / acc[k][2], y: clip.y + acc[k][1] / acc[k][2], n: acc[k][2] } : null;
            return out;
          }, { clip, png: (await page.screenshot({ clip })).toString('base64'), want: look.marks });
        }
        await page.evaluate(() => { const o = document.getElementById('onboard'); if (o) o.style.visibility = ''; document.querySelectorAll('#callouts, #parktip, #missions').forEach(e => { e.style.visibility = ''; }); const e = document.getElementById('map'); e.style.right = ''; e.style.top = ''; window.__feel.inject = null; window.__feel.setDriver(null); });
        out[size][m] = { started: st, ...look, found };
        await page.evaluate(() => window.__loop.action('title'));
      }
      out[size].errors = pg.errors.slice(0, 5);
      await pg.close();
    }
  } finally { await env.close(); }
  return out;
}

const dist = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity);
const res = await sideRun(false);
for (const [size, R1] of Object.entries(res)) {
  for (const m of MODES) {
    const r = R1[m], tag = size + ' (' + SIZES[size].width + 'x' + SIZES[size].height + ') ' + m;
    N.say(!!r.map, tag + ': the map is there (' + (r.map ? Math.round(r.map.l) + ',' + Math.round(r.map.t) + ' ' + Math.round(r.map.r - r.map.l) + ' px' : 'not shown, state ' + r.state) + ')');
    N.say(r.covers.length === 0, tag + ': covers no score, HUD button or touch control (' + (r.covers.join(', ') || 'none') + (r.meets.length ? '; meets ' + r.meets.join(', ') : '') + ')');
    N.say(r.road === 0 && r.carUnder === 0, tag + ': the road ahead and the car are never under it (' + r.road + ' of ' + r.roadPts + ' road points, ' + r.carUnder + ' of 5 car points)');
    const dp = dist(r.found && r.found.player, r.marks.player);
    let ok = dp <= MARK_TOL, txt = 'player ' + dp.toFixed(1) + ' px';
    if (r.rivalOn) { const d = dist(r.found && r.found.rival, r.marks.rival); ok = ok && d <= MARK_TOL; txt += ', rival ' + d.toFixed(1) + ' px'; }
    if (r.ghostOn) { const d = dist(r.found && r.found.ghost, r.marks.ghost); ok = ok && d <= MARK_TOL; txt += ', ghost ' + d.toFixed(1) + ' px'; }
    N.say(ok, tag + ': the marks are where the cars are, read back from the picture (' + txt + ')');
  }
  N.say(R1.errors.length === 0, size + ': no page errors (' + (R1.errors.join(' | ') || 'none') + ')');
}
let known = null;
if (!args.includes('--no-known')) {
  known = await sideRun(true);
  const caught = Object.values(known).every(K => MODES.every(m => K[m].covers.includes('score')));
  N.say(caught, 'known answer: the map moved over the score is caught at every size and in every mode: ' + (caught ? 'CAUGHT' : 'MISSED') + ' (' + Object.entries(known).map(([s, K]) => s + ' ' + MODES.filter(m => K[m].covers.includes('score')).length + '/' + MODES.length).join(', ') + ')');
}
N.writeJson(path.join(N.dir, 'map.json'), { query: QUERY, res, known });
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
