/* RACE A FRIEND (briefs/VERSUS.md, the first way in), in real pages
   against the real Worker:

   A  one tap makes the race and opens the share sheet with its link; the
      host is away in another app with the socket dead; the friend opens
      the link on a device that has never seen the game and goes straight
      to the race: one card, who and how to drive, one button; is told the
      host is on the way back, and is not dropped; the host comes back to
      the same seat and both are brought to the grid with a word first
   B  the race, the results, the rematch on the next track, and what the
      other is told when one leaves
   C  the friend afterwards: the title of a new player, and on the next
      visit the first minute as any newcomer meets it
   D  links that go nowhere: gone, malformed, full, over, the host's own;
      the host's page thrown away by the browser
   E  the rooms shut: no way in on the title, and a link says so. Known
      answer: a page not told to (any other site) asks for nothing and
      shows nothing

   node game/test/versus/friend.js [--shots dir]   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import fs from 'node:fs';
import { startDev, checker, SET, sleep } from './lib.js';
import { openBrowser, openPage } from './pages.js';

const args = process.argv.slice(2), SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const C = checker('friend'), N = JSON.parse(fs.readFileSync(new URL('players.json', import.meta.url)));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await openBrowser();
let dev = await startDev(8865, { ROOMS_OPEN: 'true' }, { fresh: true });
const inside = () => { const R = window.__loop.versus.V.race; return R && R.S.state === 'in' && R.S.seat >= 0; };
const onRoad = () => { const V = window.__loop.versus.V; return V.run && V.run.kind === 'live' && !V.run.verdict && window.__loop.app.state === 'countdown'; };
const over = () => { const L = window.__loop; return L.app.state === 'results' && !L.results().wait && !L.results().driving; };
const hero = P => P.text('.results .hero'), card = P => P.text('.versus .side');
/* a phone whose browser has been put away: the page hidden, its socket dead, and nothing of it running until it is back */
const away = async (P, on) => {
  const cdp = P.cdp || (P.cdp = await P.ctx.newCDPSession(P.page));
  const face = on => P.ev(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on);
  if (on) { await face(true); await sleep(60); const dead = await P.ev(() => { const ws = window.__loop.versus.V.race.link.ws; ws.close(); return ws.readyState >= 2; }); await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); return dead; }
  await cdp.send('Page.setWebLifecycleState', { state: 'active' }); await face(false); return true;
};
async function host(o) {
  const A = await openPage(browser, dev.origin, { q: 'live=on', share: true, ...(o || {}) });
  await A.until(() => window.__loop.versus.V.open === true, 30000); await A.tap('[data-action="vs"]'); await A.tap('[data-action="vs-friend"]'); await A.until(inside, 20000);
  return A;
}
const code = async P => (await P.state()).race.code;
const race = async (A, B, kinds) => { for (const P of [A, B]) await P.until(onRoad, 40000); const t = SET[(await A.state()).race.track].index; await A.drive(kinds[0], N[t][kinds[0]]); await B.drive(kinds[1], N[t][kinds[1]]); await A.until(over, 120000); await B.until(over, 120000); };
try {
  console.log('\nA  the host sends the link and is away');
  const A = await openPage(browser, dev.origin, { q: 'live=on', share: true });
  await A.until(() => !!document.querySelector('[data-action="vs"]'), 30000);
  await A.tap('[data-action="vs"]'); await A.tap('[data-action="vs-friend"]');
  const shared = await A.ev(() => window.__shared), c0 = await A.until(() => window.__loop.versus.V.race && window.__loop.versus.V.race.S.code);
  C.check('A one tap: the share sheet is up with the link, before anything has come from the network', shared.length === 1 && shared[0].url === dev.origin + '/?vs=' + c0 && c0.length === 10, shared[0]);
  await A.until(inside, 20000); await sleep(300);
  const waitCard = await card(A); C.check('A the host waits: "' + waitCard + '"', /Waiting for your friend/.test(waitCard) && /Practise the track/.test(waitCard));
  if (SHOTS) await A.shot(SHOTS + '/host-waiting.png');
  const dead = await away(A, true); await sleep(1500);

  const B = await openPage(browser, dev.origin, { q: null, save: null }), seen = [];
  await B.ctx.addInitScript(() => { window.__states = []; const id = setInterval(() => { try { const s = window.__loop.app.state; if (window.__states[window.__states.length - 1] !== s) window.__states.push(s); } catch (e) { /* not yet */ } }, 20); void id; });
  await B.goto('live=on&vs=' + c0); await B.until(inside, 20000); await sleep(400);
  const join = await card(B), buttons = await B.ev(() => [...document.querySelectorAll('.versus .side button:not(.back)')].map(b => b.innerText.trim())), states = await B.ev(() => window.__states);
  C.check('A a brand new device goes straight to the race, never the park or the title: ' + states.join(', '), states.every(s => s === 'versus' || s === 'title' && states.indexOf(s) === 0) && states.includes('versus') && !states.includes('free'), states);
  const hostName = await B.ev(() => window.__loop.versus.V.race.S.seats[0].name);
  C.check('A one card: who, what, how to drive, and one button: "' + join + '"', join.includes(hostName + ' wants to race you') && /BRAKE/.test(join) && /First across the line wins/.test(join) && buttons.length === 1 && buttons[0] === 'Race', buttons);
  C.check('A the address is clean again', !(await B.ev(() => location.search)).includes('vs='));
  if (SHOTS) await B.shot(SHOTS + '/friend-card.png');
  await B.tap('[data-action="vs-accept"]'); await sleep(600);
  const wait1 = await card(B); await sleep(6000); const wait2 = await card(B);
  C.check('A the host still away, the friend is told so and is not dropped: "' + wait2 + '"', wait1.includes(hostName + ' is on the way back') && wait2 === wait1);
  if (SHOTS) await B.shot(SHOTS + '/friend-waits.png');
  await B.tap('[data-action="vs-practise"]'); await B.until(() => window.__loop.app.state === 'drive', 15000); const alone = await B.text('#vrSay');
  C.check('A and may drive the track meanwhile, told "' + alone + '"', /on the way back/.test(alone || ''));
  await away(A, false); await A.until(() => window.__loop.versus.V.race && window.__loop.versus.V.race.S.start > 0, 20000);
  const words = await B.until(() => { const e = document.querySelector('#vrSay'); return e && /To the grid in \d/.test(e.textContent) ? e.textContent : null; }, 8000).catch(() => null), hostWords = await card(A), seat = (await A.state()).race.seat;
  C.check('A the host is back in seat ' + seat + ' (its socket had been dead: ' + dead + '); the friend, out on the track, is told "' + words + '" and the host "' + hostWords + '"', seat === 0 && !!words && /Starts in \d/.test(hostWords || ''), { words, hostWords });

  console.log('\nB  the race, the rematch, and leaving');
  await race(A, B, ['slide', 'grip']);
  const ha = await hero(A), hb = await hero(B), t0 = (await A.state()).race.track; C.check('B both told the same: "' + ha + '" and "' + hb + '"', /YOU WIN/.test(ha) && hb.includes(hostName.toUpperCase() + ' WINS'));
  const words0 = await A.ev(() => document.querySelector('.results').innerText); C.check('B nothing on the results of points', !/point/i.test(words0), words0.replace(/\s+/g, ' ').slice(0, 200));
  await B.tap('.nxt'); const asked = await A.until(() => { const e = document.querySelector('.nxt'); return e && /wants one too/.test(e.innerText) ? e.innerText.replace(/\s+/g, ' ') : null; }, 8000), waits = await B.text('.nxt');
  C.check('B one asks for a rematch: the other reads "' + asked + '", and the asker "' + waits + '"', /REMATCH/.test(asked) && /WAITING/.test(waits));
  await A.tap('.chip'); const heard = await B.until(() => { const e = document.querySelector('#vscall'); return e && !e.hidden ? e.innerText.trim() : null; }, 5000).catch(() => null);
  C.check('B a reaction on the results reaches the other: "' + heard + '"', /GG/.test(heard || ''));
  await A.tap('.nxt'); await A.until(onRoad, 40000); const t1 = (await A.state()).race.track;
  C.check('B the rematch is on the next track of the set', t1 === (t0 + 1) % SET.length, [t0, t1]);
  await B.until(onRoad, 20000); await A.until(() => window.__loop.versus.V.run.dist > 60 || window.__loop.app.state === 'drive', 20000);
  await B.ev(() => document.querySelector('#exit').click()); const sure = await B.text('#vrSay'), stillIn = (await B.state()).app;
  C.check('B leaving a race asks once: "' + sure + '"', /loses the race/.test(sure || '') && stillIn === 'drive');
  await A.drive('slide', N[SET[t1].index].slide); await B.ev(() => document.querySelector('#exit').click()); const left = await A.until(() => { const e = document.querySelector('#vrSay'); return e && /has gone/.test(e.textContent) ? e.textContent : null; }, 8000);
  await A.until(over, 120000); const hw = await hero(A), nxt = await A.text('.nxt'), bonus = await A.ev(() => window.__loop.results().bonus);
  C.check('B pressed again it goes; the other is told "' + left + '", drives on and wins: "' + hw + '", no bonus, and the next step is "' + nxt + '"', /YOU WIN/.test(hw) && /left the race/.test(hw) && bonus === 0 && /QUICK RACE/.test(nxt));
  if (SHOTS) await A.shot(SHOTS + '/walkover.png');

  console.log('\nC  the friend afterwards');
  const early = await B.ev(() => ({ state: window.__loop.app.state, tiles: [...document.querySelectorAll('.title .list .mi')].map(b => b.dataset.action), coins: window.__loop.save.state.coins, v: window.__loop.save.state.versus }));
  C.check('C out of the race a new player is on the new player\'s title, its next step the career', early.state === 'title' && early.tiles.join() === 'first,park' && early.coins > 0 && early.v.races === 1, early);
  await B.goto('live=on'); await sleep(800); const again = await B.ev(() => ({ state: window.__loop.app.state, loan: !!window.__loop.app.loan, goal: document.querySelector('#park') && document.querySelector('#park').innerText.replace(/\s+/g, ' ') }));
  C.check('C and the next visit is a newcomer\'s first minute: the park, the lent car, the first goal', again.state === 'free' && again.loan && !!again.goal, again);
  C.check('C no fault in either page', !A.errors.length && !B.errors.length, [...A.errors, ...B.errors].slice(0, 3));
  await B.ctx.close();

  console.log('\nD  links that go nowhere');
  const link = async (q, o) => { const P = await openPage(browser, dev.origin, { q: 'live=on&vs=' + q, save: null, ...(o || {}) }); await P.until(() => window.__loop.versus.V.screen === 'dead', 20000); const r = { text: await card(P), next: await P.ev(() => [...document.querySelectorAll('.versus .list .mi')].map(b => b.innerText.trim().replace(/\s+/g, ' '))) }; return { P, ...r }; };
  const one = r => r.next.length === 1 && /Play Drift Fever/.test(r.next[0]);
  const g = await link('ABCDEFGH23'); C.check('D a code nobody has: "' + g.text + '"', /has gone/.test(g.text) && one(g), g.next); if (SHOTS) await g.P.shot(SHOTS + '/link-gone.png');
  await g.P.tap('[data-action="vs-play"]'); await sleep(300); C.check('D its next step is the game', (await g.P.state()).app === 'title'); await g.P.ctx.close();
  const m = await link('%3Cscript%3E'); C.check('D a malformed one: "' + m.text + '"', /has gone/.test(m.text) && one(m)); await m.P.ctx.close();
  await A.ctx.close();
  const H = await host(), k = await code(H), G = await openPage(browser, dev.origin, { q: 'live=on&vs=' + k, save: null }); await G.until(inside);
  const f = await link(k); C.check('D a third at a race for two: "' + f.text + '"', /is full/.test(f.text) && one(f)); await f.P.ctx.close();
  /* the host's own link on the host's own device, in a second tab */
  const T = await openPage(browser, dev.origin, { q: null, ctx: H.ctx }); await T.goto('live=on&vs=' + k); await T.until(() => window.__loop.versus.V.screen === 'dead', 20000); const own = await card(T);
  C.check('D the host\'s own link in another tab: "' + own + '"', /your own link/.test(own)); await T.page.close();
  /* the host's page thrown away and loaded again by the browser: the same tab, the same seat */
  await H.goto('live=on'); await H.until(inside, 20000); const back = await H.state(); C.check('D the host\'s page thrown away and opened again: the same race, the same seat', back.race.code === k && back.race.seat === 0 && back.screen === 'wait', back.race);
  await G.tap('[data-action="vs-accept"]'); await H.until(onRoad, 30000); await G.until(onRoad, 30000); C.check('D and the race goes on from there', true);
  await H.ev(() => { document.querySelector('#exit').click(); document.querySelector('#exit').click(); }); await sleep(500);
  const o1 = await link(k); C.check('D a link to a race under way: "' + o1.text + '"', /full|over|gone/.test(o1.text) && one(o1)); await o1.P.ctx.close();
  C.check('D no fault in any', !H.errors.length && !G.errors.length, [...H.errors, ...G.errors].slice(0, 3));
  await H.ctx.close(); await G.ctx.close();

  console.log('\nE  shut');
  await dev.stop(); dev = await startDev(8865, {}, { fresh: true });
  const S = await openPage(browser, dev.origin, { q: 'live=on' }); await S.until(() => window.__loop.versus.V.open === false, 20000); await sleep(300);
  C.check('E the rooms shut: no way in on the title, and nothing said', !(await S.ev(() => !!document.querySelector('[data-action="vs"]')))); await S.ctx.close();
  const s = await link('ABCDEFGH23'); C.check('E a link says so: "' + s.text + '"', /closed/.test(s.text) && one(s)); await s.P.ctx.close();
  await dev.stop(); dev = await startDev(8865, { ROOMS_OPEN: 'true' }, { fresh: true });
  const Z = await openPage(browser, dev.origin, { test: false }); await sleep(1500); const zs = await Z.ev(() => ({ on: window.__loop.versus.on, row: !!document.querySelector('[data-action="vs"]') }));
  C.check('E known answer: a page on any other site shows no way in and asks for nothing', !zs.on && !zs.row && !Z.calls.some(c => /health|race|find|run/.test(c)), { ...zs, calls: Z.calls }); await Z.ctx.close();
} catch (e) { C.check('the probe ran to its end', false, String(e && e.stack || e)); }
finally { await browser.close(); await dev.stop(); }
process.exit(C.done() ? 0 : 1);
