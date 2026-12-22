/* PICTURES OF THE RESULTS, for looking at. node game/test/results/shots.js
   --out dir [--only 412x785,...] [--cases first,full]. LANG_QUERY as elsewhere. */
import fs from 'node:fs'; import path from 'node:path'; import * as R from '../feel/lib.js'; import { CASES, RACES, put } from './cases.js';
const a = process.argv, get = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, OUT = get('--out', '/tmp/res');
const SIZES = [[412, 785, 1], [375, 547, 1], [844, 390, 1], [568, 270, 1], [1280, 720, 0]].filter(s => !get('--only') || get('--only').split(',').includes(s[0] + 'x' + s[1]));
const NAMES = get('--cases', Object.keys(CASES).concat(Object.keys(RACES)).join(',')).split(',');
fs.mkdirSync(OUT, { recursive: true });
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', env = await R.start();
try { for (const [w, h, touch] of SIZES) {
  const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: !!touch }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  for (const n of NAMES) { await put(p, n); await p.waitForTimeout(1700); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '-' + n + '.png'), timeout: 120000 });
    if (a.includes('--more')) { const st = p.locator('.results .strip'); if (await st.isVisible()) { await st.evaluate(b => b.click()); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '-' + n + '+.png'), timeout: 120000 }); } } }
  if (pg.errors.length) console.log(pg.errors.slice(0, 3)); await pg.close();
} } finally { await env.close(); }
process.exit(0);
