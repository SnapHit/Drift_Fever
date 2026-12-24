/* QUICK RACE AND THE CALLS (briefs/VERSUS.md, the second and third ways
   in), in real pages against the real Worker:

   A  nobody has raced a track yet: the opponent is one of the game's own
      rivals by his own name, never said to be a person; racing within
      seconds; the run is kept for others
   B  the next player on that track races the recorded run, called
      recorded in the count, over the car and on the results; the car
      drives where it drove; NEXT OPPONENT is on the next track, or the one
      chosen there
   C  POST MY SCORES off: the run stays on the device
   D  two people in quick races at once find each other: both offered,
      neither stopped; both say yes and are on one grid, on the track of the
      one who began to look first
   E  a call: heard on the title, with RACE; taken up, the caller is
      offered the race; yes, and both are on one grid
   F  where a call may be shown and where not: not in a career run, its
      count, or before the first star; in the stunt park as a quiet line;
      once for a caller; never with the calls off. Known answer: the same
      page hears it on the title

   node game/test/versus/quick.js [--shots dir]   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import fs from 'node:fs';
import { startDev, checker, SET, sleep, finder, VS } from './lib.js';
import { openBrowser, openPage } from './pages.js';
import { RIVALS } from '../../src/rivals/roster.js';

const args = process.argv.slice(2), SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const C = checker('quick'), N = JSON.parse(fs.readFileSync(new URL('players.json', import.meta.url)));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await openBrowser(), dev = await startDev(8866, { ROOMS_OPEN: 'true' }, { fresh: true });
const over = () => { const L = window.__loop; return L.app.state === 'results' && !L.results().wait; };
const menu = async P => { await P.until(() => window.__loop.versus.V.open === true, 30000); await P.tap('[data-action="vs"]'); };
/* a quick race from the button, on a given track of the set */
const quick = async (P, track) => { await P.ev(k => { window.__loop.versus.V.pick = k; }, track); const t = Date.now(); await P.tap('[data-action="vs-quick"]'); await P.until(() => window.__loop.app.state === 'drive', 20000); return Date.now() - t; };
const drive = async (P, kind) => { const t = SET[await P.ev(() => window.__loop.versus.V.run.track)].index; await P.drive(kind, N[t][kind]); };
const kept = async t => (await fetch(dev.origin + VS.RUN + '?t=' + t + '&near=50000')).json();
const bar = P => P.ev(() => { const e = document.querySelector('#vscall'); return e.hidden ? null : { text: e.innerText.replace(/\s+/g, ' ').trim(), race: !e.querySelector('.yes').hidden, cls: e.className }; });
const pages = [];
const page = async o => { const P = await openPage(browser, dev.origin, { q: 'live=on', ...(o || {}) }); pages.push(P); return P; };
const callers = []; const caller = () => { const f = finder(dev.origin); callers.push(f); f.f.seek(true); return f; };
try {
  console.log('\nA  nobody has raced it yet');
  const A = await page(); await menu(A);
  const took = await quick(A, 0), head = await A.ev(() => ({ state: window.__loop.app.state, name: window.__loop.versus.V.run.name, rival: window.__loop.versus.V.run.rival, tag: document.querySelector('#tag').textContent, vs: document.querySelector('#hud').classList.contains('versus'), total: getComputedStyle(document.querySelector('#total')).display }));
  C.check('A driving ' + (took / 1000).toFixed(1) + ' s after the tap, against ' + head.name + ', a rival of the game by his own name: "' + head.tag + '"', took < 6000 && RIVALS.some(r => r.name === head.name) && /COMPUTER/.test(head.tag) && head.name.toUpperCase() === head.tag.replace('COMPUTER', ''), head);
  C.check('A no points on the screen', head.vs && head.total === 'none');
  await drive(A, 'slide'); await A.until(over, 120000); await sleep(900);
  const ra = await A.text('.results .hero'), na = await A.text('.nxt'), k0 = await kept(0), res = await A.ev(() => window.__loop.results());
  C.check('A the results: "' + ra + '"; next: "' + na + '"', /rival/.test(ra) && /NEXT OPPONENT/.test(na) && res.coins > 0, { coins: res.coins, bonus: res.bonus });
  C.check('A the run is kept, under a made up name: ' + k0.run.name + ', ' + k0.run.ms + ' ms, the time on the results', k0.ok && Math.abs(k0.run.ms - res.mine) <= 1 && /^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/.test(k0.run.name), { mine: res.mine });
  if (SHOTS) await A.shot(SHOTS + '/results-rival.png');
  await A.tap('[data-action="title"]');

  console.log('\nB  the next player');
  const B = await page(); await menu(B); await quick(B, 0);
  const hb = await B.ev(() => ({ name: window.__loop.versus.V.run.name, rec: window.__loop.versus.V.run.recorded, tag: document.querySelector('#tag').textContent, head: document.querySelector('#missions').innerText.replace(/\s+/g, ' ') }));
  C.check('B races the recorded run, called one: "' + hb.head + '", "' + hb.tag + '"', hb.rec === true && hb.name.replace(/\u00a0/g, ' ') === k0.run.name && /RECORDED/.test(hb.tag) && /recorded/.test(hb.head), hb);
  /* the path the car drives, against the one that was kept */
  const path = Buffer.from(k0.run.path, 'base64'), v = new DataView(path.buffer, path.byteOffset, path.length);
  await drive(B, 'grip'); if (SHOTS) { await sleep(6000); await B.shot(SHOTS + '/race-recorded.png'); }
  const at = await B.ev(() => new Promise(r => { const R = window.__loop.versus.V.run, out = [], id = setInterval(() => { const s = R.foe.ghost.state.steps, o = {}; R.foe.ghost.pose(1, o); out.push([s, o.x, o.z]); if (out.length >= 40) { clearInterval(id); r(out); } }, 100); }));
  const worst = Math.max(...at.map(([s, x, z]) => { const f = s / 12, i = Math.floor(f), t = f - i, X = k => v.getInt16(Math.min(path.length / 10 - 1, k) * 10, true) / 20, Z = k => v.getInt16(Math.min(path.length / 10 - 1, k) * 10 + 2, true) / 20; return Math.hypot(x - (X(i) + (X(i + 1) - X(i)) * t), z - (Z(i) + (Z(i + 1) - Z(i)) * t)); }));
  C.check('B its car is where that car was (' + worst.toFixed(2) + ' m out at the most, between its places)', worst < 0.6);
  await B.until(over, 120000); const rb = await B.text('.results .hero'), rbr = await B.ev(() => window.__loop.results());
  C.check('B the results say it was recorded, with its own time: "' + rb + '"', /recorded run/.test(rb) && rbr.theirs === k0.run.ms && rbr.won === false && rbr.bonus === 0);
  if (SHOTS) await B.shot(SHOTS + '/results-recorded.png');
  const n1 = await B.text('.nxt'); await B.tap('.nxt'); await B.until(() => window.__loop.app.state === 'drive', 20000); C.check('B NEXT OPPONENT is on the next track: "' + n1 + '"', /On Crossover/.test(n1) && (await B.ev(() => window.__loop.versus.V.run.track)) === 1);
  await drive(B, 'slide'); await B.until(over, 120000); await sleep(900); for (let i = 0; i < 3; i++) await B.tap('[data-action="vs-track"]'); const n2 = await B.text('.nxt'); await B.tap('.nxt'); await B.until(() => window.__loop.app.state === 'drive', 20000);
  C.check('B or on the one chosen there: "' + n2 + '"', /On First slide/.test(n2) && (await B.ev(() => window.__loop.versus.V.run.track)) === 0); await B.ev(() => document.querySelector('#exit').click());
  C.check('B and X leaves a quick race at once', (await B.state()).app === 'title');

  console.log('\nC  scores not posted');
  const D = await page();
  const off = await D.ev(async () => { const m = await import('./src/board/client.js'); m.setPosting(false); return m.posting(); }); await menu(D); const n0 = D.calls.length; await quick(D, 2); await drive(D, 'slide'); await D.until(over, 120000); await sleep(1200);
  C.check('C with POST MY SCORES off nothing is posted', off === false && !D.calls.slice(n0).some(c => /^POST \/live\/run/.test(c)), D.calls.slice(n0)); await D.ctx.close();

  console.log('\nD  two people at once');
  await menu(A); await menu(B); await quick(A, 3); await sleep(500); await quick(B, 4);
  const oa = await A.until(() => { const e = document.querySelector('#vscall'); return !e.hidden && e.innerText; }, 8000), ob = await B.until(() => { const e = document.querySelector('#vscall'); return !e.hidden && e.innerText; }, 8000);
  const sa = await A.state(), sb = await B.state(); C.check('D both are offered the race, still driving: "' + oa.replace(/\s+/g, ' ') + '" and "' + ob.replace(/\s+/g, ' ') + '"', sa.app === 'drive' && sb.app === 'drive' && /RACE/.test(oa) && /RACE/.test(ob));
  if (SHOTS) await A.shot(SHOTS + '/offer-in-a-run.png');
  await A.tap('#vscall .yes'); const asking = await bar(A), them = await B.until(() => { const e = document.querySelector('#vscall'); return /ready/.test(e.innerText) && e.innerText; }, 8000);
  C.check('D one yes stops nobody: "' + asking.text + '", and the other reads "' + them.replace(/\s+/g, ' ') + '"', (await A.state()).app !== 'versus' && (await B.state()).app !== 'versus' && /has been asked/.test(asking.text));
  await B.tap('#vscall .yes');
  for (const P of [A, B]) await P.until(() => { const V = window.__loop.versus.V; return V.run && V.run.kind === 'live'; }, 30000);
  const [ga, gb] = [await A.state(), await B.state()]; C.check('D both on one grid, on the track of the one who began to look first', ga.race.code === gb.race.code && ga.race.track === 3 && gb.race.track === 3 && ga.run.name !== gb.run.name, [ga.run, gb.run]);
  await A.until(() => window.__loop.app.state === 'drive', 20000); await A.ev(() => { const x = document.querySelector('#exit'); x.click(); x.click(); }); await sleep(400);
  await B.ev(() => { const x = document.querySelector('#exit'); x.click(); x.click(); }); await sleep(400);

  console.log('\nE  a call');
  C.check('E both back on the title, listening', (await A.state()).app === 'title' && (await B.state()).app === 'title');
  await A.until(() => window.__loop.versus.V.find && window.__loop.versus.V.find.S.state === 'in', 10000); const G = await page(); await menu(G); await quick(G, 1);   // somebody new: a caller already heard once is not said again (F)
  const call = await A.until(() => { const e = document.querySelector('#vscall'); return !e.hidden && e.innerText.replace(/\s+/g, ' ').trim(); }, 8000), bn = await G.ev(() => window.__loop.versus.V.find.S.name);
  C.check('E heard on the title: "' + call + '"', call.startsWith(bn) && /wants a race/.test(call) && /RACE/.test(call)); if (SHOTS) await A.shot(SHOTS + '/call-title.png');
  await A.tap('#vscall .yes'); const off2 = await G.until(() => { const e = document.querySelector('#vscall'); return !e.hidden && e.innerText.replace(/\s+/g, ' ').trim(); }, 8000); await G.tap('#vscall .yes');
  for (const P of [A, G]) await P.until(() => { const V = window.__loop.versus.V; return V.run && V.run.kind === 'live'; }, 30000);
  C.check('E taken up, the caller is asked: "' + off2 + '"; both on one grid', /ready to race/.test(off2) && (await A.state()).race.code === (await G.state()).race.code);
  await A.ctx.close(); await B.ctx.close(); await G.ctx.close();

  console.log('\nF  where a call may be shown');
  const E = await page(); await E.until(() => window.__loop.versus.V.find && window.__loop.versus.V.find.S.state === 'in', 15000);
  /* everybody's calls are at most one every VS.CALLS_GAP_MS, so each waits for the last */
  let last = Date.now(); const gap = () => sleep(Math.max(0, last + VS.CALLS_GAP_MS + 400 - Date.now()));
  const heardBy = async (what, ms) => { last = Date.now(); const f = caller(); await f.wait('state'); await sleep(ms || 1200); const b = await bar(E), got = await E.ev(() => window.__loop.versus.V.find.S.calls.size); return { b, got, name: f.S.name, f }; };
  await gap(); const k = await heardBy('title'); C.check('F known answer: on the title "' + (k.b && k.b.text) + '"', k.b && k.b.text.startsWith(k.name) && k.b.race);
  k.f.stop(); await sleep(400); C.check('F the caller gone, so is the line', (await bar(E)) === null);
  await gap(); last = Date.now(); const again = finder(dev.origin, { key: k.f.key }); callers.push(again); again.f.seek(true); await sleep(1500); C.check('F the same caller again: nothing', (await bar(E)) === null); again.stop(); await sleep(300);
  await gap(); await E.ev(() => window.__loop.startRun(window.__loop.careerSpec(0))); const c1 = await heardBy('the count'); const inCount = (await E.state()).app; C.check('F in a career run\'s count (' + inCount + '), heard and not shown', c1.got > 0 && c1.b === null && inCount === 'countdown'); c1.f.stop();
  await E.until(() => window.__loop.app.state === 'drive', 10000); await gap(); const c2 = await heardBy('a career run'); C.check('F in a career run, heard and not shown', c2.got > 0 && c2.b === null && (await E.state()).app === 'drive'); c2.f.stop(); await sleep(300);
  await E.ev(() => window.__loop.startFree()); await sleep(500); await gap(); const c3 = await heardBy('the park'); C.check('F in the stunt park, a quiet line: "' + (c3.b && c3.b.text) + '"', c3.b && c3.b.race && /drive/.test(c3.b.cls)); if (SHOTS) await E.shot(SHOTS + '/call-park.png');
  await sleep(12500); C.check('F and gone by itself after some seconds', (await bar(E)) === null); c3.f.stop(); await sleep(300);
  await E.ev(() => document.querySelector('#exit').click()); await menu(E); await E.tap('[data-action="vs-calls"]'); await sleep(300); const conn = await E.ev(() => window.__loop.versus.V.find.S.state), c4 = (await gap(), await heardBy('off')); C.check('F the calls switched off: no connection (' + conn + ') and nothing shown', conn === 'off' && c4.b === null); c4.f.stop();
  await E.ev(() => window.__loop.action('title')); await E.goto('live=on'); await sleep(1500); C.check('F and still off on the next visit', !(await E.ev(() => window.__loop.versus.V.find))); await E.ctx.close();
  const F = await page({ save: { ...{ v: 1, coins: 30, career: { 0: { stars: 0, best: 900 } }, onboarded: true, park: { won: {}, seen: true } } } }); await sleep(2500); C.check('F before the first star there is no connection and no way in', !(await F.ev(() => window.__loop.versus.V.find || document.querySelector('[data-action="vs"]')))); await F.ctx.close();
  C.check('no fault in any page', pages.every(P => !P.errors.length), pages.flatMap(P => P.errors).slice(0, 3));
} catch (e) { C.check('the probe ran to its end', false, String(e && e.stack || e)); }
finally { for (const f of callers) f.stop(); await browser.close(); await dev.stop(); }
process.exit(C.done() ? 0 : 1);
