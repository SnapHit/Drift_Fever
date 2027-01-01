/* PICTURES OF THE ONE QUESTION on the results, for looking at (src/feedback/).
   node game/test/results/askshots.js --out dir [--only 412x785,...] [--cases first,won] [--states ask,open,why,words,words:steering.slow,done]   LANG_QUERY as elsewhere. */
import fs from 'node:fs'; import path from 'node:path'; import * as R from '../feel/lib.js'; import { CASES, RACES, ASKED, put } from './cases.js';
const a = process.argv, get = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, OUT = get('--out', '/tmp/ask');
const SIZES = get('--only', '412x785,375x547,844x390,568x270,1280x720').split(',').map(s => s.split('x').map(Number)), NAMES = get('--cases', 'first,full,again,lab,won,lost').split(','), STATES = get('--states', 'ask').split(',');
fs.mkdirSync(OUT, { recursive: true });
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', env = await R.start();
try { for (const [w, h] of SIZES) {
  const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: w < 1000 }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  for (const n of NAMES) for (const st of STATES) {
    const [state, more] = st.split(':'), A = ASKED(['words', 'done', 'why'].includes(state) ? state : 'ask', state === 'words' ? more || 'broke' : state === 'why' ? 'steering' : null); A.open = state === 'open';   // words:steering.slow, the box after a reason
    await put(p, n, A); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(OUT, w + 'x' + h + '-' + n + '-' + st.replace(/\W/g, '-') + '.png'), timeout: 120000 });
    const m = await p.evaluate(() => { const c = document.querySelector('.results .card'), q = c.querySelector('.ask'), b = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); }; return [c.className, q && q.className, q && b(q), 'next ' + b(c.querySelector('.nxt')), 'hero ' + b(c.querySelector('.hero')), 'gone ' + [...c.querySelectorAll('[style*="none"]')].map(e => e.className || e.tagName).join(' ')].join(' | '); });
    console.log(w + 'x' + h, n, st, m); }
  if (pg.errors.length) console.log(pg.errors.slice(0, 3)); await pg.close();
} } finally { await env.close(); }
process.exit(0);
