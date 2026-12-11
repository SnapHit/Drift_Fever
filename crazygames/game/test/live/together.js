/* THE PARK, LIVE, IN THE PAGE (briefs/PARK-LIVE.md "New probes"): the
   shipped game in the sandbox's Chromium, from wrangler dev's origin with
   ?live=on, meeting Node players (bots.js) in the real room. Each part
   has a known answer that can fail:

   A  joining and leaving: "<name> joined" and "<name> left" come through
      the HUD's one place for what comes and goes, and the count by the
      list button follows (known answer: a player who joins another room,
      by its code, is never announced)
   B  names: a generated default on an empty device, kept on the device;
      one typed in the park's list reaches the others; a blocked one
      becomes a generated one before it leaves the phone; a bad one is
      refused with a reason (known answer: the typed good name arrives)
   C  mute: pressing a name tag hides that player's reactions and horn
      and dims the tag; the list's row brings them back (known answer:
      before the mute both reach the page)
   D  horn and reactions reach the others and are spaced on the phone:
      three HORN presses in 0.3 s send one; H after a second sends
      another; keys 3 then 4 at once send one reaction; the picker sends
      one; the page's own bubble shows over its car; a bot's horn throws a
      ring (none since 12 December 2026) and its reaction shows on its tag; key 0 sends the tenth, a taunt
   E  tandem and pass through: sliding beside a sliding car counts the
      drift for more and says TANDEM!; driving through a car puffs and
      whooshes (known answers: beside a car that is not sliding the
      bonus stays at one; ten metres off there is no pass)
   F  the room restarts: the page is live again by itself, saying nothing

   node game/test/live/together.js   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { startDev, sleep, until, checker } from './lib.js';
import { browser, livePage, runFor } from './page.js';
import { bot } from './bots.js';
import { roomCode } from '../../src/live/protocol.js';
import { NAMES } from '../../src/live/names.js';

const C = checker('together');
const PORT = 8831;
let dev = await startDev(PORT, { ROOMS_OPEN: 'true' });
const env = await browser();
const bots = [];
const add = b => { bots.push(b); return b.start(); };
const callWatch = `(() => { if (window.__calls) return; window.__calls = []; const box = document.querySelector('#callouts'); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) window.__calls.push({ t: performance.now(), text: n.textContent, cls: n.className }); }).observe(box, { childList: true }); })()`;
const frames = (p, ms, fn, draw) => runFor(p.page, ms, fn, draw);
const isGenerated = n => { const m = /^([A-Z][a-z]+) ([A-Z][a-z]+) (\d\d)$/.exec(n || ''); return !!m && NAMES.ADJ.includes(m[1]) && NAMES.ANIMAL.includes(m[2]); };

try {
  const p = await livePage(env, dev.origin, { width: 1280, height: 720 }, 'live=on');
  const page = p.page;
  await page.evaluate(callWatch);
  await frames(p, 2500);
  const st0 = await page.evaluate(() => ({ state: window.__loop.live.state, count: window.__loop.live.count, name: window.__loop.live.name, stored: localStorage.getItem('driftfever.cg.live.name'), label: document.querySelector('#plistL').textContent, aria: document.querySelector('#plist').getAttribute('aria-label'), app: window.__loop.app.state }));
  C.check('setup: the shipped game lands in the park, live, alone: "1 here" in the list button, which says "1 in the park"', st0.app === 'free' && st0.state === 'live' && st0.count === 1 && st0.label === '1 here' && /1 in the park/.test(st0.aria), st0);

  console.log('\nA  joining and leaving');
  const kira = add(bot(dev.origin, { name: 'Kira 1', page, offset: { fwd: 14, side: 0 } }));
  await frames(p, 2500);
  const hiNames = kira.live.roster().map(r => r.name);   // who the room told her was here when she joined
  const elsewhere = add(bot(dev.origin, { name: 'Elsewhere', code: roomCode(1), at: { x: 0, z: 0 } }));
  await frames(p, 2500);
  let calls = await page.evaluate(() => window.__calls.map(c => c.text));
  C.check('A "Kira 1 joined" said through the callouts', calls.includes('Kira 1 joined'), calls);
  C.check('A the count follows: 2 here', await page.evaluate(() => document.querySelector('#plistL').textContent) === '2 here');
  C.check('A known answer: a player in another room is never announced', !calls.some(c => /Elsewhere/.test(c)) && elsewhere.live.code === roomCode(1), calls);
  const tag = await page.evaluate(() => { const t = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith('Kira 1')); return t ? { hidden: t.hidden, op: +t.style.opacity } : null; });
  C.check('A her car carries her name tag', tag && !tag.hidden && tag.op > 0.9, tag);
  C.check('A her car is on the map, in her paint', await page.evaluate(() => window.__loop.live.U.list.some(o => o.name === 'Kira 1' && /^#[0-9a-f]{6}$/.test(o.colour))));
  const late = add(bot(dev.origin, { name: 'Juss 2', at: { x: 30, z: 30 } }));
  await frames(p, 2000);
  late.stop(); await frames(p, 2500);
  calls = await page.evaluate(() => window.__calls.map(c => c.text));
  C.check('A "Juss 2 left" said when he leaves', calls.includes('Juss 2 joined') && calls.includes('Juss 2 left'), calls);

  console.log('\nB  names');
  C.check('B a generated default on an empty device, kept on the device, as the room has it', isGenerated(st0.name) && st0.stored === st0.name && hiNames.includes(st0.name), { st0, hiNames });
  await page.evaluate(() => window.__loop.parkList.open());
  await frames(p, 200);
  await page.fill('#liveNameIn', 'Road Runner');
  await page.click('.lname button');
  await frames(p, 1800);
  let seenNames = kira.live.roster().map(r => r.name);
  C.check('B a typed name reaches the others (known answer for the blocked one)', seenNames.includes('Road Runner'), seenNames);
  C.check('B and is kept on the device', await page.evaluate(() => localStorage.getItem('driftfever.cg.live.name')) === 'Road Runner');
  await page.fill('#liveNameIn', 'Sh1tlord');
  await page.click('.lname button');
  await frames(p, 1800);
  const after = await page.evaluate(() => ({ name: window.__loop.live.name, msg: (document.querySelector('.screen .lmsg') || {}).textContent }));
  seenNames = kira.live.roster().map(r => r.name);
  const everSaid = kira.events.some(e => /Sh1t/i.test(e.name || '')) || seenNames.some(n => /Sh1t/i.test(n));
  C.check('B a blocked name becomes a generated one on the phone, and says so', isGenerated(after.name) && /not allowed/.test(after.msg || ''), after);
  C.check('B the others never see the blocked name', !everSaid && seenNames.includes(after.name), seenNames);
  await page.fill('#liveNameIn', 'x');
  await page.click('.lname button');
  await frames(p, 300);
  const bad = await page.evaluate(() => ({ name: window.__loop.live.name, msg: (document.querySelector('.screen .lmsg') || {}).textContent }));
  C.check('B a one letter name is refused with a reason, the name kept', bad.name === after.name && /2 to 16/.test(bad.msg || ''), bad);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.screen .live .lperson b')].map(b => b.textContent));
  C.check('B the list shows who is in the park', rows.includes('Kira 1'), rows);
  await page.evaluate(() => window.__loop.parkList.close());

  console.log('\nC  mute');
  await frames(p, 2200);
  kira.live.react(1);
  const shown = await frames(p, 900, "const t = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith('Kira 1')); const b = t && t.querySelector('.lbubble'); return b && !b.hidden ? b.textContent : null;");
  C.check('C known answer: before the mute her reaction shows on her tag', shown.includes('Follow me!'), [...new Set(shown)]);
  const h0 = await page.evaluate(() => window.__loop.live.U.events.filter(e => e.type === 'horn').length);
  kira.live.horn(); await frames(p, 600);
  const h1 = await page.evaluate(() => window.__loop.live.U.events.filter(e => e.type === 'horn').length);
  const ringOn = await page.evaluate(() => window.__feel.scene.others ? true : false);
  C.check('C known answer: before the mute her horn reaches the page', h1 === h0 + 1 && ringOn, { h0, h1 });
  await page.evaluate(() => { const t = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith('Kira 1')); t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await frames(p, 2200);
  kira.live.react(2); kira.live.horn();
  const shownMuted = await frames(p, 900, "const t = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith('Kira 1')); const b = t && t.querySelector('.lbubble'); return { b: b && !b.hidden ? b.textContent : null, muted: t && t.classList.contains('muted'), op: t ? +t.style.opacity : 1 };");
  const h2 = await page.evaluate(() => window.__loop.live.U.events.filter(e => e.type === 'horn').length);
  C.check('C muted: her reaction hidden', shownMuted.every(s => s.b === null), [...new Set(shownMuted.map(s => s.b))]);
  C.check('C muted: her horn hidden', h2 === h1, { h1, h2 });
  C.check('C muted: her tag dimmed', shownMuted.every(s => s.muted && s.op <= 0.5), shownMuted[shownMuted.length - 1]);
  await page.evaluate(() => window.__loop.parkList.open());
  await frames(p, 200);
  const rowMuted = await page.evaluate(() => { const r = [...document.querySelectorAll('.screen .lperson')].find(e => e.textContent.includes('Kira 1')); return r ? r.className : null; });
  await page.evaluate(() => { const r = [...document.querySelectorAll('.screen .lperson')].find(e => e.textContent.includes('Kira 1')); r.click(); });
  await frames(p, 200);
  await page.evaluate(() => window.__loop.parkList.close());
  await frames(p, 2200);
  kira.live.react(4);
  const back = await frames(p, 900, "const t = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith('Kira 1')); const b = t && t.querySelector('.lbubble'); return b && !b.hidden ? b.textContent : null;");
  C.check('C the list row shows her muted, and a press there brings her back', /muted/.test(rowMuted || '') && back.includes('GG'), { rowMuted, back: [...new Set(back)] });

  console.log('\nD  horn and reactions from the page');
  const kh0 = kira.got('horn').length;
  await page.evaluate(async () => { const b = document.querySelector('#lhorn'); for (let i = 0; i < 3; i++) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise(r => setTimeout(r, 100)); } });
  await frames(p, 700);
  C.check('D three HORN presses in 0.3 s: one horn reaches her', kira.got('horn').length === kh0 + 1, kira.got('horn').length - kh0);
  await frames(p, 600);
  await page.keyboard.press('KeyH');
  await frames(p, 700);
  C.check('D H a second later: another', kira.got('horn').length === kh0 + 2, kira.got('horn').length - kh0);
  const kr0 = kira.got('react').length;
  await page.keyboard.press('Digit3'); await page.keyboard.press('Digit4');
  await frames(p, 500);
  const own = await page.evaluate(() => { const b = document.querySelector('.lbubble.own'); return b && !b.hidden ? b.textContent : null; });
  C.check('D keys 3 then 4 at once: one reaction, the third ("Race you!")', kira.got('react').length === kr0 + 1 && kira.got('react').slice(-1)[0].n === 2, kira.got('react').slice(kr0).map(e => e.n));
  C.check('D the page shows its own bubble over its car', own === 'Race you!', own);
  await frames(p, 2100);
  await page.evaluate(() => { document.querySelector('#lreact').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  const pickOpen = await page.evaluate(() => !document.querySelector('#lpick').hidden);
  await page.evaluate(() => { document.querySelector('#lpick [data-r="5"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await frames(p, 600);
  C.check('D the picker opens and sends the sixth (fire)', pickOpen && kira.got('react').slice(-1)[0].n === 5 && kira.got('react').length === kr0 + 2, kira.got('react').slice(kr0).map(e => e.n));
  const rings0 = await page.evaluate(() => window.__ringsSeen || 0);
  kira.live.horn();
  const ringSeen = await frames(p, 700, "const sc = F.scene.others(); let n = 0; F.scene.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'RingGeometry' && o.visible) n++; }); return n;");
  C.check('D a horn from her throws no ring in the page (none since 12 December 2026, by the author\'s word)', Math.max(...ringSeen) === 0 && rings0 === 0, Math.max(...ringSeen));
  const kr1 = kira.got('react').length;
  await frames(p, 2300); await page.keyboard.press('Digit0'); await frames(p, 1500);
  C.check('D key 0 sends the tenth, a taunt (yawn)', kira.got('react').length === kr1 + 1 && kira.got('react').slice(-1)[0].n === 9, kira.got('react').slice(kr1).map(e => e.n));

  console.log('\nE  tandem and pass through');
  kira.offset = { fwd: 0, side: 3.2 }; kira.sliding = false;
  await page.evaluate(() => { window.__feel.inject = { steer: 1, throttle: 1, brake: 0, handbrake: 1 }; });
  const still = await frames(p, 3500, 'return L.app.state === "free" ? L.tandem().mult : null;');
  C.check('E known answer: beside a car that is not sliding, the bonus stays at one', still.filter(x => x !== null).every(m => m === 1), Math.max(...still));
  kira.sliding = true;
  await page.evaluate(() => { window.__calls.length = 0; });
  const tand = await frames(p, 5000, 'return L.tandem().mult;');
  calls = await page.evaluate(() => window.__calls.map(c => c.text));
  C.check('E sliding beside her sliding: the drift counts more', Math.max(...tand) > 1.2, { max: +Math.max(...tand).toFixed(2), share: +(tand.filter(m => m > 1).length / tand.length).toFixed(2) });
  C.check('E and TANDEM! is said', calls.includes('TANDEM!'), calls);
  await page.evaluate(() => { window.__feel.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; });
  kira.sliding = false; kira.offset = { fwd: 10, side: 10 };
  await frames(p, 1500);
  const p0 = await page.evaluate(() => window.__loop.live.U.passes || 0);
  await frames(p, 1500);
  const p1 = await page.evaluate(() => window.__loop.live.U.passes || 0);
  kira.offset = { fwd: 0.5, side: 0 };
  const puffs = await frames(p, 2500, "let n = 0; F.scene.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'IcosahedronGeometry' && o.visible && o.material.transparent) n++; }); return n;");
  const p2 = await page.evaluate(() => window.__loop.live.U.passes || 0);
  C.check('E known answer: ten metres off, no pass', p1 === p0, { p0, p1 });
  C.check('E through her: a pass, with a puff', p2 > p1 && Math.max(...puffs) >= 1, { passes: p2 - p1, puffs: Math.max(...puffs) });
  await page.evaluate(() => { window.__feel.inject = null; });

  console.log('\nF  the room restarts');
  await page.evaluate(() => { window.__calls.length = 0; });
  for (const b of bots) b.kill();
  await dev.stop();
  await frames(p, 1500);
  const down = await page.evaluate(() => window.__loop.live.state);
  dev = await startDev(PORT, { ROOMS_OPEN: 'true' });
  const again = await frames(p, 15000, 'return L.live.state;');
  calls = await page.evaluate(() => window.__calls.map(c => c.text));
  C.check('F the page is live again by itself', down !== 'live' && again.includes('live') && again[again.length - 1] === 'live', { down, end: again[again.length - 1] });
  C.check('F nothing said about it (the bots that went with the room are said to have left only after the quiet time)', calls.filter(c => / joined$/.test(c)).length === 0, calls);
  const errs = p.errors.filter(e => !/Failed to load resource|WebSocket connection/.test(e));   // the room's own outage, which the console reports and the player never sees
  C.check('F no page errors (the outage\'s own refused requests aside: ' + (p.errors.length - errs.length) + ')', errs.length === 0, errs.slice(0, 3));
} finally {
  for (const b of bots) b.kill();
  await env.browser.close();
  await dev.stop();
}
process.exit(C.done() ? 0 : 1);
