/* ONE NEXT STEP ON EVERY MENU, on a touch screen (23 December 2026): with
   no ring up, exactly one solid amber button, inside the screen, the
   right one; on the rivals none while nobody is earned; and the title's
   tags in sight and no choice's word cut. node game/test/menus/next.js (LANG_QUERY too) */
import * as R from '../feel/lib.js';
process.env.BOARD_FAKE = '1';
const NEW = `S.career = {}; S.rivals = {}; S.coins = 0;`, MID = `S.career = Object.fromEntries([3,3,2,1,2].map((n, i) => [i, { stars: n, best: 900 * n }])); S.rivals = { r1: { won: true, best: 300 } }; S.coins = 2900;`;
const WANT = [['title', NEW, `L.action('title')`, 'first'], ['career', NEW, `L.action('career')`, 'play-career|0'], ['rivals', NEW, `L.action('rivals')`, null], ['garage', NEW, `L.action('garage')`, 'play-career|0'],
  ['title', MID, `L.action('title')`, 'career'], ['career', MID, `L.action('career')`, 'play-career|5'], ['rivals', MID, `L.action('rivals')`, 'battle|r2'], ['garage', MID, `L.action('garage')`, 'play-career|5'], ['garage, a car it can buy', MID, `L.action('garage'); L.action('pick-car', 'hatch')`, 'buy-car|hatch'],
  ['park', MID, `L.action('park')`, 'free'], ['lab', MID, `L.action('lab')`, 'lab-drive'], ['board', MID, `L.action('board', 'c:1')`, 'board-drive'], ['challenge', MID, `L.action('title'); L.app.board = { run: { ...window.__boardFake, board: 'c:1', car: 'starter' } }; L.showMenu('challenge')`, 'challenge']];
let bad = 0; const env = await R.start();
try { for (const [w, h] of [[412, 785], [375, 547], [844, 390], [568, 270]]) {
  const pg = await R.openPage(env, { width: w, height: h }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', { touch: true }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  for (const [name, s, v, want] of WANT) {
    const r = await p.evaluate(async ([s, v]) => { const L = window.__loop, S = L.save.state; new Function('S', s)(S); L.action('title'); new Function('L', v)(L); await new Promise(q => setTimeout(q, 250));
      const on = [...document.querySelectorAll('#screens button')].filter(b => b.checkVisibility() && getComputedStyle(b).backgroundColor === 'rgb(251, 191, 69)');
      const inside = on.every(b => { const q = b.getBoundingClientRect(), m = b.closest('.list'), k = m ? m.getBoundingClientRect() : { top: 0, bottom: innerHeight }; return q.top >= Math.max(0, k.top) - 1 && q.bottom <= Math.min(innerHeight, k.bottom) + 1; });
      const marks = [...document.querySelectorAll('.title .list .mark')].map(m => [m, m.closest('.mi').getBoundingClientRect(), m.getBoundingClientRect(), m.parentElement.getBoundingClientRect()]);
      return { on: on.map(b => b.dataset.action + (b.dataset.arg !== undefined ? '|' + b.dataset.arg : '')), inside, mark: !marks.length ? null : marks.every(([m, b, r, w]) => r.width > 0 && r.right <= b.right && r.bottom <= b.bottom && (getComputedStyle(m).position === 'absolute' || r.right <= w.right + 1)), lost: [...document.querySelectorAll('#screens .list .mi b, #screens .nxt b')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && !e.closest('.board, .career')).map(e => e.innerText).join('|') }; }, [s, v]);
    const ok = (want === null ? r.on.length === 0 : r.on.length === 1 && r.on[0] === want) && r.inside && r.mark !== false && !r.lost; if (!ok) bad++;
    console.log((ok ? 'PASS ' : 'FAIL ') + w + 'x' + h + ' ' + name + (s === NEW ? ', new' : ', part way') + ': ' + (r.on.join(' ') || 'none') + (ok ? '' : ' wanted ' + want + ' inside ' + r.inside + ' tag ' + r.mark + ' cut ' + r.lost));
  }
  if (pg.errors.length) { bad++; console.log('FAIL ' + pg.errors[0]); } await pg.close();
} } finally { await env.close(); }
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
