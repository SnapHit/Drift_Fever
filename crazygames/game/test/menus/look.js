/* PICTURES OF EVERY SCREEN A PLAYER CHOOSES ON (23 December 2026), as a
   newcomer, part of the way in, and with nearly all of it done. For
   looking at. node game/test/menus/look.js --out dir [--only 412x785,...] */
import fs from 'node:fs'; import path from 'node:path'; import * as R from '../feel/lib.js';
process.env.BOARD_FAKE = process.env.BOARD_FAKE || '1';
const a = process.argv, get = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, OUT = get('--out', '/tmp/look');
const SIZES = [[412, 785, 1], [844, 390, 1], [1280, 720, 0]].filter(s => !get('--only') || get('--only').split(',').includes(s[0] + 'x' + s[1]));
const SAVES = { new: `S.career = {}; S.rivals = {}; S.coins = 0;`, mid: `S.career = Object.fromEntries([3,3,2,1,2].map((n, i) => [i, { stars: n, best: 900 * n }])); S.rivals = { r1: { won: true, best: 300 } }; S.coins = 2900;` };
const VIEWS = { title: `L.action('title')`, career: `L.action('career')`, rivals: `L.action('rivals')`, garage: `L.action('garage')`, park: `L.action('park')`, lab: `L.action('lab')`, board: `L.action('board', 'c:1')`, challenge: `L.action('title'); L.app.board = { run: { ...window.__boardFake, board: 'c:1', car: 'starter' } }; L.showMenu('challenge')` };
fs.mkdirSync(OUT, { recursive: true });
const env = await R.start();
try { for (const [w, h, touch] of SIZES) {
  const pg = await R.openPage(env, { width: w, height: h }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', { touch: !!touch }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const draw = () => p.evaluate(() => { const F = window.__feel; window.__clock = window.__clock || 1000; for (let i = 0; i < 40; i++) { F.draw = i > 38; window.__clock += 1000 / 60; F.frame(window.__clock); } F.draw = false; });
  await draw(); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '-parkdrive.png'), timeout: 120000 });
  for (const s of Object.keys(SAVES)) for (const v of Object.keys(VIEWS)) { if (s === 'new' && ['board', 'challenge', 'lab', 'park'].includes(v)) continue;
    await p.evaluate(([s, v]) => { const L = window.__loop, S = L.save.state; new Function('S', s)(S); L.action('title'); new Function('L', v)(L); }, [SAVES[s], VIEWS[v]]); await p.waitForTimeout(300); await draw(); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '-' + s + '-' + v + '.png'), timeout: 120000 }); }
  if (pg.errors.length) console.log(pg.errors.slice(0, 3)); await pg.close();
} } finally { await env.close(); }
process.exit(0);
