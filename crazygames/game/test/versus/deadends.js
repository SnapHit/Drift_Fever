/* NOBODY IS LEFT STANDING (briefs/VERSUS.md): every dead end the
   independent test of 24 December 2026 found, walked again in real pages
   against the real Worker, with the way out that has to be there.

   1  the grid: 1a the one ahead loses the network as they cross the line,
      for six seconds: never put back on the grid, told they won, and so is
      the other; 1b the other drops out a second before the line and never
      comes back: the one behind crosses it, wins and stays home; 1c a look
      away in the count: both hear it, and both race from one new start
   2  windows: 2a the friend taps the link twice; 2b the host taps the link
      they sent, then takes the race back to the first window; 2c the page
      loaded again on the results, and the link tapped again after the
      race: how it went, and the race again from there, on a track to choose
   3  waiting: 3a a stranger who never comes; 3b the way back from a link
      just sent asks first, with two plain answers; 3c the race gone while
      practising: nothing of the road left on the screen; 3d a rematch
      asked for and the other gone: the next step is alive
   4  finding: 4a an offer run out in the middle of a run is made again on
      the results; 4b a call answered and then a career run begun: the run
      is left alone

   node game/test/versus/deadends.js [--only 1a,2c] [--shots dir]   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import fs from 'node:fs';
import { startDev, checker, SET, sleep, finder, VS } from './lib.js';
import { bendProxy, raw } from './bend.js';
import { openBrowser, openPage, hide, host, guest, friends, tab, wheels, card, buttons, codeOf, inside, counting, over } from './pages.js';

const args = process.argv.slice(2), opt = k => (args.includes(k) ? args[args.indexOf(k) + 1] : null), ONLY = opt('--only') ? opt('--only').split(',') : null, SHOTS = opt('--shots');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const C = checker('deadends'), PORT = 8872, dev = await startDev(PORT, { ROOMS_OPEN: 'true' }, { fresh: true }), browser = await openBrowser(), O = dev.origin, px = []; let np = 9101;
const proxy = async () => { const p = await bendProxy(np++, PORT, { up: 5, down: 5 }); px.push(p); return p; };
const step = async (k, name, f) => { if (ONLY && !ONLY.includes(k)) return; console.log('\n' + k + '  ' + name); try { await f(); } catch (e) { C.check(k + ' ran to its end', false, String(e && e.stack || e).slice(0, 500)); } };
const hero = P => P.text('.results .hero'), shot = async (P, n) => { if (SHOTS) await P.shot(SHOTS + '/' + n + '.png'); };
/* how often a run of a race has begun on this page, and how */
const grids = P => P.ev(() => { window.__grids = 0; const V = window.__loop.versus.V; let was = V.run; setInterval(() => { if (V.run && V.run !== was && V.run.kind === 'live') window.__grids++; was = V.run; }, 5); });
const faults = P => P.errors.filter(e => !/^WebSocket connection to|^Failed to load resource: net::ERR_/.test(e)), clean = P => faults(P).length === 0;   // the browser says for itself that a socket could not be opened: that is the network's doing here
/* every line a player is shown on the mode's screens, from now on */
const lines = P => P.ev(() => { window.__said = []; setInterval(() => { const e = document.querySelector('.versus .side'), s = e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ') : ''; if (s && window.__said[window.__said.length - 1] !== s) window.__said.push(s); }, 20); });
const said = (P, re) => P.ev(r => { const m = window.__said.map(s => new RegExp(r).exec(s)).find(Boolean); return m && m[0]; }, re.source);
try {
  await step('1a', 'the network lost at the line', async () => {
    const p = await proxy(), [A, G] = await friends(browser, O, { originB: p.origin }); for (const P of [A, G]) await P.until(counting, 40000); await grids(G); await grids(A); await wheels(A, 'grip'); await wheels(G, 'slide');
    const M = SET[(await A.state()).race.track].metres; await G.until(m => window.__loop.versus.V.run.dist > m - 12, 120000, M); p.refuse = true; p.cut(); setTimeout(() => { p.refuse = false; }, 6000);
    await G.until(() => window.__loop.app.state === 'results', 12000); const wait = await hero(G); await shot(G, '1a-reaching'); await G.until(over, 60000).catch(() => null); await A.until(over, 90000); await sleep(1500);
    const g = await hero(G), a = await hero(A), n = [await G.ev(() => window.__grids), await A.ev(() => window.__grids)];
    C.check('1a out of touch at the line for six seconds: "' + wait + '", then "' + g + '", never the grid again; the other reads "' + a + '"', /AT THE LINE/.test(wait) && /YOU WIN/.test(g) && /WINS/.test(a) && n[0] === 0 && n[1] === 0 && clean(G) && clean(A), { grids: n, errors: [...faults(G), ...faults(A)].slice(0, 2) });
    await A.ctx.close(); await G.ctx.close();
  });
  await step('1b', 'the one ahead gone for good at the line', async () => {
    const p = await proxy(), [A, G] = await friends(browser, O, { originB: p.origin }); for (const P of [A, G]) await P.until(counting, 40000); await grids(A); await wheels(A, 'slide'); await wheels(G, 'slide');
    const M = SET[(await A.state()).race.track].metres; await G.until(m => window.__loop.versus.V.run.dist > m - 45, 120000, M); p.refuse = true; p.cut();
    await A.until(() => window.__loop.app.state === 'results', 30000); await A.until(over, 20000); await sleep(4000); const a = await hero(A), n = await A.ev(() => window.__grids), st = (await A.state()).app, nxt = await A.text('.nxt');
    C.check('1b the one who crossed it: "' + a + '", still on the results, next "' + nxt + '"', /YOU WIN/.test(a) && n === 0 && st === 'results' && clean(A), { grids: n, state: st }); await shot(A, '1b-won'); await A.ctx.close(); await G.ctx.close();
  });
  for (const [who, back] of [['guest', 1200], ['host', 2200]]) await step('1c', 'the ' + who + ' looks away in the count for ' + back + ' ms', async () => {
    const [A, G] = await friends(browser, O), P = who === 'guest' ? G : A, Q = who === 'guest' ? A : G;
    await lines(P); await lines(Q); await P.until(() => window.__loop.versus.V.race.S.start > 0, 20000); const s0 = await P.ev(() => window.__loop.versus.V.race.S.start); await sleep(1500); await hide(P, true); await sleep(back); await hide(P, false);
    for (const X of [P, Q]) await X.until(s => { const V = window.__loop.versus.V; return V.run && V.run.kind === 'live' && V.race.S.start > s && window.__loop.app.state === 'drive'; }, 40000, s0);
    const words = [await said(P, /You stepped away[a-z, ]*/), await said(Q, /[A-Z][a-z]+ [A-Z][a-z]+ \d\d has stepped away/)], s = [await P.ev(() => window.__loop.versus.V.race.S.start), await Q.ev(() => window.__loop.versus.V.race.S.start)]; await sleep(1500); const gap = Math.abs((await P.ev(() => window.__loop.versus.V.race.clock())) - (await Q.ev(() => window.__loop.versus.V.race.clock())));
    C.check('1c the ' + who + ' reads "' + words[0] + '", the other "' + words[1] + '", and both race from one new start', !!words[0] && !!words[1] && s[0] === s[1] && s[0] > s0 && gap < 400, { starts: s.map(x => x - s0), gap: Math.round(gap) }); await A.ctx.close(); await G.ctx.close();
  });
  await step('2a', 'the friend taps the link twice', async () => {
    const A = await host(browser, O), c = await codeOf(A), G = await guest(browser, O, c); await hide(G, true); await sleep(400); const T = await tab(browser, O, G, 'vs=' + c); await T.until(inside, 20000); await sleep(500);
    const t = await card(T), tb = await buttons(T), g = await card(G), gb = await buttons(G); C.check('2a the second window is the race: "' + t + '"; the first says so: "' + g + '"', /wants to race you/.test(t) && tb.join() === 'vs-accept' && /another window/.test(g) && gb.join() === 'vs-here', { tb, gb }); await hide(G, false); await shot(G, '2a-moved');
    await T.tap('[data-action="vs-accept"]'); await A.until(counting, 30000); C.check('2a and it goes to the grid', !!(await T.until(counting, 20000))); await A.ctx.close(); await G.ctx.close();
  });
  await step('2b', 'the host taps the link they sent', async () => {
    const A = await host(browser, O), c = await codeOf(A); await hide(A, true); await sleep(300); const T = await tab(browser, O, A, 'vs=' + c); await T.until(inside, 20000); await sleep(500);
    const t = await card(T); C.check('2b they are the host still: "' + t + '"', /Waiting for your friend/.test(t) && !/wants to race/.test(t)); await shot(T, '2b-host-again');
    await hide(A, false); await sleep(500); const a = await card(A); C.check('2b the first window: "' + a + '"', /another window/.test(a)); await A.tap('[data-action="vs-here"]'); await A.until(inside, 20000); await sleep(500); const a2 = await card(A), t2 = await card(T);
    C.check('2b and takes it back when asked: "' + a2 + '"; the other: "' + t2 + '"', /Waiting for your friend/.test(a2) && /another window/.test(t2)); await T.page.close();
    const G = await guest(browser, O, c); await G.tap('[data-action="vs-accept"]'); C.check('2b the friend comes and they race', !!(await A.until(counting, 30000)) && !!(await G.until(counting, 20000))); await A.ctx.close(); await G.ctx.close();
  });
  await step('2c', 'after the race: loaded again, and the link again', async () => {
    const [A, G] = await friends(browser, O), c = await codeOf(A); for (const P of [A, G]) await P.until(counting, 40000); await wheels(A, 'slide'); await wheels(G, 'slide'); await A.until(over, 120000); await G.until(over, 60000); const won = await G.ev(() => window.__loop.results().won);
    await G.goto('live=on'); await G.until(inside, 20000); await sleep(500); const g = await card(G), gb = await buttons(G); C.check('2c the page loaded again on the results: "' + g + '"', /That race is over/.test(g) && (won ? /You won/ : /[A-Z][a-z]+ [A-Z][a-z]+ \d\d won/).test(g) && gb.join() === 'vs-again', gb); await shot(G, '2c-over');
    const T = await tab(browser, O, G, 'vs=' + c); await T.until(inside, 20000); await sleep(500); const t = await card(T); C.check('2c the link tapped again: "' + t + '"', /That race is over/.test(t));
    const t0 = await T.text('.versus .vt'); await T.tap('.versus .vstep .nextb'); const t1 = await T.text('.versus .vt');
    await T.tap('[data-action="vs-again"]'); await sleep(400); const w = await card(T), ask = await A.until(() => { const e = document.querySelector('.nxt'); return e && /wants one on/.test(e.innerText) ? e.innerText.replace(/\s+/g, ' ') : null; }, 8000).catch(() => null); await A.tap('.nxt');
    C.check('2c Race again, "' + t1 + '" chosen after "' + t0 + '": "' + w + '"; the other reads "' + ask + '", and both are on the next grid', /Waiting for/.test(w) && !!ask && t0 !== t1 && ask.includes(t1.replace(/ \d.*/, '')) && !!(await A.until(counting, 40000)) && !!(await T.until(counting, 20000))); await A.ctx.close(); await G.ctx.close();
    /* the race gone meanwhile: the title, and nothing said of a race nobody asked about */
    const c2 = await friends(browser, O), [X, Y] = c2; for (const P of c2) await P.until(counting, 40000); await wheels(X, 'slide'); await wheels(Y, 'slide'); await X.until(over, 120000); await Y.until(over, 60000); await X.tap('[data-action="title"]').catch(() => X.ev(() => window.__loop.action('title'))); await sleep(500);
    const code2 = await Y.ev(() => sessionStorage.getItem('driftfever.cg.vs')); await Y.ev(() => window.__loop.action('title')); await sleep(600); await Y.ev(k => sessionStorage.setItem('driftfever.cg.vs', k), code2); await Y.goto('live=on'); await Y.until(() => window.__loop.app.state === 'title', 15000).catch(() => null);
    C.check('2c loaded again when the race has gone too: the title', (await Y.state()).app === 'title' && /"over":true/.test(code2 || ''), { state: (await Y.state()).app, kept: code2 }); await X.ctx.close(); await Y.ctx.close();
  });
  await step('3a', 'a stranger who never comes', async () => {
    const P = await openPage(browser, O, { q: 'live=on' }); await P.until(() => window.__loop.versus.V.open === true, 30000); const f = finder(O); await sleep(500); f.f.seek(true); await P.until(() => !document.querySelector('#vscall').hidden, 8000); await P.tap('#vscall .yes'); await f.wait('offer', 5000); f.f.yes(f.got('offer')[0].id); await f.wait('match', 5000); f.stop();
    await P.until(() => window.__loop.versus.V.screen === 'meet', 8000); const t0 = Date.now(), m = await card(P); await P.until(() => window.__loop.versus.V.screen === 'dead', VS.MEET_MS + 8000); const s = (Date.now() - t0) / 1000, d = await card(P), b = await buttons(P);
    C.check('3a "' + m + '", and after ' + s.toFixed(0) + ' s "' + d + '", with somewhere to go', /getting ready/.test(m) && /did not make it/.test(d) && b[0] === 'vs-quick' && s < VS.MEET_MS / 1000 + 4, b); await shot(P, '3a-no-show'); await P.ctx.close();
  });
  await step('3b', 'back from a link just sent', async () => {
    const A = await host(browser, O), c = await codeOf(A); await A.until(() => window.__loop.versus.V.shared, 5000); await A.tap('.versus .back'); await sleep(300);
    const a = await card(A), b = await buttons(A); C.check('3b it asks, with a button for each answer: "' + a + '"', /Close this race/.test(a) && /link you sent will stop working/.test(a) && b.join() === 'vs-stay,vs-leave' && !!(await A.state()).race, b); await shot(A, '3b-sure');
    await A.tap('[data-action="vs-stay"]'); await sleep(200); C.check('3b Keep waiting is the wait again', /Waiting for your friend/.test(await card(A))); await A.tap('.versus .back'); await sleep(200);
    const G = await guest(browser, O, c); await sleep(600); const here = await card(A); C.check('3b the friend comes while it is asking: that is what is said, "' + here + '"', /is here/.test(here) && /wants to race you/.test(await card(G)), here); await G.ctx.close(); await A.until(() => { const S = window.__loop.versus.V.race.S; return !S.seats[1] || !S.seats[1].here; }, 8000);
    await A.tap('.versus .back'); await sleep(200); await A.tap('[data-action="vs-leave"]'); await sleep(500); C.check('3b Close the race closes it', (await A.ev(() => window.__loop.versus.V.screen)) === 'menu' && !(await A.state()).race); await A.ctx.close();
  });
  await step('3c', 'the race gone while practising', async () => {
    const c = 'PRACTGNE22', h = raw(O, { code: c, as: 'host' }); await h.wait('hi'); const G = await guest(browser, O, c, { save: undefined }); await G.tap('[data-action="vs-accept"]'); h.close(); await sleep(600); await G.tap('[data-action="vs-practise"]'); await G.until(() => window.__loop.app.state === 'drive', 15000);
    const h2 = raw(O, { code: c, token: h.token, key: h.key }); await h2.wait('hi'); h2.send([6]); await G.until(() => window.__loop.versus.V.screen === 'dead', 8000); await sleep(400);
    const g = await card(G), left = await G.ev(() => ({ state: window.__loop.app.state, hud: [...document.querySelectorAll('#hud *')].filter(e => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0).map(e => e.textContent.trim()).slice(0, 5), run: !!window.__loop.versus.V.run }));
    C.check('3c "' + g + '", and nothing of the road on the screen', /has gone/.test(g) && left.state === 'versus' && !left.run && !left.hud.length, left); await shot(G, '3c-gone'); h2.close(); await G.ctx.close();
  });
  await step('3d', 'a rematch asked for, and the other gone', async () => {
    const [A, G] = await friends(browser, O); await A.until(counting, 30000); await G.until(counting, 30000); await wheels(A, 'slide'); await wheels(G, 'grip'); await A.until(over, 120000); await G.until(over, 30000); await sleep(900);
    await G.tap('.nxt'); await G.until(() => /WAITING/.test(document.querySelector('.nxt').innerText), 5000); const calls = await A.until(() => document.querySelector('.nxt').classList.contains('want'), 5000).catch(() => false); C.check('3d one asks for a rematch: the other\'s button calls for the answer', calls === true);
    await A.tap('[data-action="title"]'); const b = await G.until(() => { const e = document.querySelector('.nxt'); return e && /QUICK RACE/.test(e.innerText) ? { text: e.innerText.replace(/\s+/g, ' '), dead: e.disabled || e.classList.contains('asked') } : null; }, 8000);
    await G.tap('[data-action="vs-track"]'); const on = await G.text('.nxt'); await G.tap('.nxt'); const goes = await G.until(() => window.__loop.app.state === 'countdown', 8000).catch(() => false); C.check('3d the other goes instead: "' + b.text + '", the track is there to choose again: "' + on + '", and the button works', !b.dead && !!goes && / On /.test(on), [b, on]); await A.ctx.close(); await G.ctx.close();
  });
  await step('4a', 'an offer nobody had a hand free for', async () => {
    const mk = async () => { const P = await openPage(browser, O, { q: 'live=on' }); await P.until(() => window.__loop.versus.V.open === true, 30000); await P.tap('[data-action="vs"]'); await P.tap('[data-action="vs-quick"]'); await P.ev(() => { window.__off = []; const V = window.__loop.versus.V; let was = null; setInterval(() => { if (V.offer && V.offer !== was) window.__off.push(window.__loop.app.state); was = V.offer; }, 50); }); return P; };
    const A = await mk(), G = await mk(); await A.until(() => window.__off.length, 20000); for (const P of [A, G]) await P.until(() => window.__loop.app.state === 'drive', 20000); await wheels(A, 'slide'); await wheels(G, 'slide'); await A.until(over, 120000); await G.until(over, 120000); await sleep(1500);
    const a = await A.ev(() => window.__off), g = await G.ev(() => window.__off), bar = await A.ev(() => { const e = document.querySelector('#vscall'); return e.hidden ? null : e.innerText.replace(/\s+/g, ' ').trim(); }); C.check('4a offered once in the run (' + a[0] + ', ' + g[0] + ') and again on the results: "' + bar + '"', a.length === 2 && g.length === 2 && a[1] === 'results' && /RACE/.test(bar || ''), { a, g }); await shot(A, '4a-again');
    await A.tap('#vscall .yes'); await G.tap('#vscall .yes'); C.check('4a and from there they race', !!(await A.until(counting, 30000)) && !!(await G.until(counting, 30000))); await A.ctx.close(); await G.ctx.close();
  });
  await step('4b', 'a call answered, then a career run', async () => {
    const P = await openPage(browser, O, { q: 'live=on' }); await P.until(() => window.__loop.versus.V.open === true, 30000); const f = finder(O); await sleep(500); f.f.seek(true); await P.until(() => !document.querySelector('#vscall').hidden, 8000); await P.tap('#vscall .yes'); await f.wait('offer', 5000);
    await P.ev(() => window.__loop.startRun(window.__loop.careerSpec(0))); const told = await f.wait('no', 5000); await P.until(() => window.__loop.app.state === 'drive', 10000); f.f.yes(1); await sleep(1500); const s = await P.state();
    C.check('4b the answer is taken back: the caller hears it (' + (told && told.why) + ') and the run goes on', !!told && s.app === 'drive' && !s.race && !s.run, s); f.stop(); await P.ctx.close();
  });
} catch (e) { C.check('the probe ran to its end', false, String(e && e.stack || e)); }
finally { await browser.close(); for (const p of px) await p.close(); await dev.stop(); }
process.exit(C.done() ? 0 : 1);
