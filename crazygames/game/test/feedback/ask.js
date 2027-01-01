/* THE ONE QUESTION, played: the game itself against the real Worker under
   wrangler dev, by touch, by keys, in three languages.
   A  when: not after the first race or the second, after the third, once
      more if passed by, then not for 30 days; the site is asked nothing
      before the third race begins; the next step stands where it stood
   B  an answer: one tap, sent at once, holding the list's words and
      nothing else; the box; what looks like contact details never leaves
      the phone; the private page has it, the public one only the count
   C  a skip is one tap and sends nothing
   W  Steering is asked why (1 January 2027): a tap more where the answers
      stood, sent at once as its own count, then the box, whose words keep
      the reason; something else goes to the box; the X leaves with the
      answer kept; where no words are taken, the reasons and thanks
   D  never after a race with a person or against a recorded run; a player
      from before is not made to wait; no storage, no question
   E  no key: no box, only thanks. The line down: the player cannot tell.
      No reply from the site: no question, and the next race asks again
   F  a tester's device: asked, and counted nowhere
   G  a desktop by keys: the ring, ENTER, the box takes the typing, letters
      that drive or restart are only letters, a Chinese keyboard's ENTER is
      its own, ESC leaves the box, then the screen
   H  Spanish and Chinese
   I  no key set: answers are taken, words only where TYPING says so, and
      there is no page
   Known answer: on the same page without __askTest nothing is asked.
   node game/test/feedback/ask.js   (from crazygames/) */
import { startDev, checker, sleep } from '../live/lib.js';
import { chromium } from 'playwright';
import fs from 'node:fs';
import { ANSWERS, SAY, parseSay } from '../../src/feedback/rules.js';
import { TYPING } from '../../../../worker/feedback.js';

const C = checker('feedback'), KEY = 'only-for-this-probe', MEM = 'driftfever.cg.ask', DAY = 86400000;
const d = await startDev(8851, { FEEDBACK_KEY: KEY }, { fresh: true });
let browser = null;
const BUILD_ID = (await (await fetch(d.origin + '/src/build.js')).text()).match(/"?id"?: ?['"](\w+)['"]/)[1];   // the Worker serves the built site, which carries its commit
const stats = async () => (await (await fetch(d.origin + '/live/stats?json=1')).json()).answers;
const priv = async () => (await fetch(d.origin + SAY.PAGE + '?key=' + KEY)).text();
try {
  const b = process.env.PLAYWRIGHT_BROWSERS_PATH; const exe = b && fs.readdirSync(b).map(x => b + '/' + x + '/chrome-linux/chrome').find(p => /chromium-/.test(p) && fs.existsSync(p));
  browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  /* o: { desk, lang, test: false for the known answer, init: before the page runs, words: what the site says of typed words, down: no reply */
  const open = async (o = {}) => {
    const ctx = await browser.newContext(o.desk ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
    if (o.test !== false) await ctx.addInitScript(p => { window.__askTest = p; }, SAY.PATH);
    if (o.init) await ctx.addInitScript(o.init);
    const p = await ctx.newPage(), got = [], posts = [], errors = [];
    p.on('request', r => { const u = new URL(r.url()); if (u.pathname === SAY.PATH) (r.method() === 'GET' ? got : posts).push(r.postData()); if (/feedback\/ask\.js/.test(u.pathname)) got.file = true; });
    p.on('pageerror', e => errors.push(String(e)));
    if (o.words !== undefined || o.down) await p.route('**' + SAY.PATH, (r, q) => q.method() !== 'GET' ? r.continue() : o.down ? r.abort() : r.fulfill({ json: { ask: true, words: o.words } }));
    await p.goto(d.origin + '/?renderer=webgl2&lang=' + (o.lang || 'en'), { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => window.__loop && window.__loop.app && ['free', 'title'].includes(window.__loop.app.state) && window.__ready, null, { timeout: 180000, polling: 250 });
    await p.addStyleTag({ content: '.results *, .results *::after { animation: none !important; }' });   // where things stand, not on their way there
    const look = () => p.evaluate(() => { const c = document.querySelector('#screens.on .results .card'), q = c && c.querySelector('.ask'), r = c && c.querySelector('.nxt') && c.querySelector('.nxt').getBoundingClientRect(); return { state: window.__loop.app.state, ask: q ? q.className : '', text: q ? q.innerText.replace(/\s+/g, ' ').trim() : '', next: r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : '', asking: !!c && c.classList.contains('asking'), focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : '' }; });
    /* one race, finished: opts.duel a recorded run. The site's reply is waited for where one was asked */
    const race = async (i, opts) => { const g = got.length;
      await p.evaluate(i => { const L = window.__loop; L.startRun(L.careerSpec(i)); }, i || 0);
      if (o.test !== false) await p.waitForFunction(() => window.__loop.ask(), null, { timeout: 30000 });   // a real race is far longer than the file takes to come
      await sleep(900); if (got.length > g) await sleep(500);
      await p.evaluate(duel => { const L = window.__loop; if (duel) L.app.duel = { id: '0'.repeat(14), name: 'Crimson Quokka 27', score: 500 }; L.finishNow(); L.app.lockout = 0; }, !!(opts && opts.duel)); await sleep(450); return look(); };
    const mem = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), MEM), again = () => p.evaluate(k => { const m = JSON.parse(localStorage.getItem(k)); m.until = 0; localStorage.setItem(k, JSON.stringify(m)); }, MEM);
    return { ctx, p, got, posts, errors, look, race, mem, again, tap: async s => { await p.tap(s); await sleep(250); return look(); } };
  };

  console.log('\nA  when');
  let v = await open(); C.check('A its file is not fetched before a race begins', !v.got.file);
  let one = await v.race(0), two = await v.race(0); C.check('A nothing after the first race, or the second', !one.ask && !two.ask && one.state === 'results', [one, two]);
  C.check('A and until the third begins the site is asked nothing', v.got.file && v.got.length === 0 && v.posts.length === 0, v.got);
  let three = await v.race(0); C.check('A after the third, with its eight answers', three.ask === 'ask' && /^What would you change\? Steering Too hard Too easy It lags More tracks More cars Something broke Nothing, I like it$/.test(three.text) && v.got.length === 1, three);
  C.check('A the next step has not moved', three.next === two.next && !!two.next, [two.next, three.next]);
  let four = await v.race(0), five = await v.race(0); const M = await v.mem(); C.check('A passed by, once more, and then no more for 30 days', four.ask === 'ask' && !five.ask && Math.abs(M.until - Date.now() - SAY.DAYS * DAY) < 60000 && M.n === 5, [four.ask, five.ask, M]);
  C.check('A passing it by sends nothing', v.posts.length === 0, v.posts); await v.ctx.close();

  console.log('\nB  an answer');
  const threeDone = `(() => { try { if (!localStorage.getItem('${MEM}')) localStorage.setItem('${MEM}', JSON.stringify({ n: 2, seen: 0, until: 0 })); } catch (e) {} })()`;
  v = await open({ init: threeDone }); let r = await v.race(4); C.check('B asked', r.ask === 'ask', r); const place = r.next;
  await v.p.evaluate(() => { window.__loop.app.lockout = 60; }); r = await v.tap('.ans[data-arg="hard"]'); C.check('B a thumb still on the glass as the results come up answers nothing', r.ask === 'ask' && v.posts.length === 0, r); await v.p.evaluate(() => { window.__loop.app.lockout = 0; });
  r = await v.tap('.ans[data-arg="broke"]'); C.check('B one tap: thanks, and a box', /^ask words/.test(r.ask) && /^Thanks! What happened\? SEND No names or contact details, please\.$/.test(r.text) && r.next === place && r.focus === 'BODY', r);
  C.check('B sent at once: device, language, track, build, answer', JSON.stringify(v.posts) === JSON.stringify(['phone|en|c:4|' + BUILD_ID + '|broke']), v.posts);
  await v.p.tap('#sayIn'); await v.p.keyboard.type('the car froze, mail me at kid99@gmail.com or 0412 345 678\nok'); await sleep(200); r = await v.look();
  C.check('B by a phone\'s keyboard ENTER sends it; then thanks, and the next step where it was', r.ask.startsWith('ask said') && r.text === 'Thanks for helping!' && r.next === place, r);
  C.check('B what looks like contact details never left the phone', v.posts[1] === 'phone|en|c:4|' + BUILD_ID + '|broke|the car froze, mail me at [removed] or [removed]', v.posts);
  await sleep(500); let S = await stats(), P = await priv(); C.check('B the public page: one count, by day, device and language', S.length === 1 && JSON.stringify(Object.keys(S[0]).sort()) === '["a","day","dev","lang","n"]' && S[0].a === 'broke' && S[0].n === 1, S);
  C.check('B the private page has the words', P.includes('the car froze, mail me at [removed] or [removed]') && P.includes('Something broke, English, phone, Career track 5, build ' + BUILD_ID), P.slice(-900));
  C.check('B the public one has not', !(await (await fetch(d.origin + '/live/stats')).text()).includes('froze'));
  r = await v.race(4); C.check('B not asked again', !r.ask, r); C.check('B no cookies, no errors', (await v.ctx.cookies()).length === 0 && !v.errors.length, v.errors); await v.ctx.close();

  console.log('\nC  a skip');
  v = await open({ init: threeDone }); r = await v.race(0); const at = r.next; r = await v.tap('.askx'); const K = await v.mem(); C.check('C one tap and it is gone, the next step where it was, nothing sent, 30 days', !r.ask && r.next === at && v.posts.length === 0 && K.until > Date.now() + 29 * DAY, [r, K]);
  r = await v.race(0); C.check('C and it stays away', !r.ask, r); await v.again(); await v.p.reload(); await v.p.waitForFunction(() => window.__loop && window.__ready && ['free', 'title'].includes(window.__loop.app.state), null, { timeout: 180000, polling: 250 }); await v.p.addStyleTag({ content: '.results *, .results *::after { animation: none !important; }' });
  r = await v.race(0); C.check('C until its days are over', r.ask === 'ask', r); r = await v.tap('.ans[data-arg="cars"]'); r = await v.tap('.askx'); C.check('C the box is left by one tap too, the answer kept', !r.ask && v.posts.length === 1, [r, v.posts]); await v.ctx.close();

  console.log('\nW  why');
  v = await open({ init: threeDone }); r = await v.race(1); const P0 = r.next; r = await v.tap('.ans[data-arg="steering"]');
  C.check('W Steering is asked what about it, in the answers\' place', r.ask === 'ask why' && r.text === 'Thanks! What feels wrong? Too slow Too twitchy Steers by itself Hard to hold a slide Something else' && r.next === P0 && v.posts.length === 1 && v.posts[0] === 'phone|en|c:1|' + BUILD_ID + '|steering', [r, v.posts]);
  r = await v.tap('.ans[data-arg="self"]'); C.check('W a reason goes at once, and the box comes', /^ask words/.test(r.ask) && /^Thanks! Anything to add\?/.test(r.text) && v.posts[1] === 'phone|en|c:1|' + BUILD_ID + '|steering.self' && r.next === P0, [r, v.posts]);
  await v.p.fill('#sayIn', 'it turns right when I press left'); r = await v.tap('.askform button'); await sleep(500); S = await stats(); P = await priv(); C.check('W the words keep the reason', v.posts[2] === 'phone|en|c:1|' + BUILD_ID + '|steering.self|it turns right when I press left' && P.includes('Steering, steers by itself, English, phone, Career track 2') && r.text === 'Thanks for helping!', [v.posts, r]);
  C.check('W counted once as an answer, once as its reason', S.find(x => x.a === 'steering').n === 1 && S.find(x => x.a === 'steering.self').n === 1 && /<td>All answers<\/td><td>3<\/td>/.test(await (await fetch(d.origin + '/live/stats')).text()), S); C.check('W no errors', !v.errors.length, v.errors); await v.ctx.close();
  v = await open({ init: threeDone }); r = await v.race(0); await v.tap('.ans[data-arg="steering"]'); r = await v.tap('.ans[data-arg="other"]'); C.check('W something else: the box asks what', /^Thanks! What feels wrong\? SEND/.test(r.text) && v.posts[1].endsWith('|steering.other'), [r, v.posts]); await v.ctx.close();
  v = await open({ init: threeDone }); r = await v.race(0); await v.tap('.ans[data-arg="steering"]'); r = await v.tap('.askx'); C.check('W left by one tap, the answer kept', !r.ask && v.posts.length === 1 && (await v.mem()).until > Date.now() + 29 * DAY, [r, v.posts]); await v.ctx.close();
  v = await open({ init: threeDone, words: false }); r = await v.race(0); r = await v.tap('.ans[data-arg="steering"]'); const why1 = r.ask; r = await v.tap('.ans[data-arg="hold"]'); C.check('W where no words are taken: why, and thanks', why1 === 'ask why' && r.text === 'Thanks for your answer!' && v.posts[1].endsWith('|steering.hold'), [why1, r, v.posts]); await v.ctx.close();

  console.log('\nD  who');
  v = await open({ init: threeDone }); r = await v.race(0, { duel: true }); C.check('D not after a recorded run', !r.ask, r);
  await v.p.evaluate(() => { const L = window.__loop; L.screens.versusResults({ track: 'Dawn', laps: 1, won: true, name: 'Kestrow', mine: 41200, theirs: 41900, margin: 700, coins: 120, bonus: 100, kind: 'recorded', recorded: true, next: 'Dawn', stars: 1 }); }); r = await v.look(); C.check('D nor after a race with a person', !r.ask && /YOU WIN/.test(await v.p.evaluate(() => document.querySelector('.results').innerText)), r);
  r = await v.race(0); C.check('D the run after it is asked', r.ask === 'ask', r); await v.ctx.close();
  v = await open({ init: `(() => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); } })()` }); await v.p.evaluate(() => { const s = window.__loop.save; for (let i = 0; i < 5; i++) s.careerResult(i, 1, 300); }); r = await v.race(0); C.check('D whoever played before the question existed is asked after the next race', r.ask === 'ask', r); await v.ctx.close();
  v = await open({ init: `Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } })` }); for (let i = 0; i < 4; i++) r = await v.race(0); C.check('D where nothing can be remembered, never', !r.ask && !v.errors.length && v.got.length === 0, [r, v.errors]); await v.ctx.close();
  v = await open({ test: false, init: threeDone }); r = await v.race(0); C.check('D known answer: not on the site itself, nothing at all', !r.ask && !v.got.file && v.got.length === 0, r); await v.ctx.close();

  console.log('\nE  no key, no line');
  v = await open({ init: threeDone, words: false }); r = await v.race(0); r = await v.tap('.ans[data-arg="easy"]'); C.check('E no key: thanks, and no box', r.ask.startsWith('ask said') && r.text === 'Thanks for your answer!', r); await v.ctx.close();
  v = await open({ init: threeDone }); r = await v.race(0); const N = (await stats()).reduce((s, x) => s + x.n, 0); await v.ctx.setOffline(true); r = await v.tap('.ans[data-arg="lag"]'); const r2 = await (async () => { await v.p.fill('#sayIn', 'slow after a while'); return v.tap('.askform button'); })();
  C.check('E the line down: the same words, the same way on, no error', /^ask words/.test(r.ask) && r2.text === 'Thanks for helping!' && !v.errors.length && (await stats()).reduce((s, x) => s + x.n, 0) === N, [r, r2, v.errors]); await v.ctx.close();
  v = await open({ init: threeDone, down: true }); r = await v.race(0); const M2 = await v.mem(); C.check('E no reply from the site: no question, and it is not a showing', !r.ask && M2.seen === 0 && M2.until === 0 && !v.errors.length, [r, M2]); await v.p.unroute('**' + SAY.PATH); r = await v.race(0); C.check('E the next race asks again', r.ask === 'ask', r); await v.ctx.close();

  console.log('\nF  a tester');
  const n0 = JSON.stringify(await stats()); v = await open({ init: threeDone + `; try { localStorage.setItem('driftfever.cg.tester', '1'); } catch (e) {}` }); r = await v.race(0); r = await v.tap('.ans[data-arg="tracks"]'); await v.p.fill('#sayIn', 'a tester was here'); await v.tap('.askform button'); await sleep(500); P = await priv();
  C.check('F asked, marked, counted nowhere', v.posts[0] === 'phone|en|c:0|test|tracks' && JSON.stringify(await stats()) === n0 && P.includes('a tester was here') && P.includes("from a tester's device, counted nowhere"), v.posts); await v.ctx.close();

  console.log('\nG  a desktop, by keys');
  v = await open({ desk: true, init: threeDone }); r = await v.race(0); const ring = () => v.p.evaluate(() => { const b = document.querySelector('#screens .padfocus'); return b && (b.dataset.action + '|' + (b.dataset.arg || '')); }), key = async k => { await v.p.keyboard.press(k); await sleep(200); };
  const start = await ring(); let seen = new Set(), at2 = start; for (const k of ['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await key(k); at2 = await ring(); seen.add(at2); }
  C.check('G the ring starts on the next step, and reaches the answers and the skip', /^(play-career|again)\|/.test(start) && [...seen].filter(x => x && x.startsWith('say|')).length >= 6, [start, [...seen]]);
  await v.p.evaluate(() => { const b = document.querySelector('.ans[data-arg="steering"]'); b.focus(); }); await v.p.evaluate(() => window.__loop.app.lockout = 0);
  for (let i = 0; i < 24 && await ring() !== 'say|steering'; i++) await key(['ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowLeft'][i % 6]);
  const onIt = await ring(); await key('Enter'); r = await v.look(); C.check('G ENTER answers, and the ring is on the first reason', onIt === 'say|steering' && r.ask === 'ask why' && await ring() === 'say-why|slow' && v.posts[0] === 'desktop|en|c:0|' + BUILD_ID + '|steering', [onIt, r, await ring(), v.posts]);
  const ringed = new Set(); for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await key(k); ringed.add(await ring()); } C.check('G the arrows reach every reason, and come back to the first', ['twitchy', 'self', 'hold', 'other'].every(x => ringed.has('say-why|' + x)) && await ring() === 'say-why|slow', [...ringed]);
  await key('Enter'); r = await v.look(); C.check('G ENTER says why, and the box takes the typing at once', /^ask words/.test(r.ask) && r.focus === 'sayIn' && v.posts[1] === 'desktop|en|c:0|' + BUILD_ID + '|steering.slow', [r, v.posts]);
  await v.p.keyboard.type('raw feel, wasd'); const kept = await v.p.evaluate(() => [document.getElementById('sayIn').value, window.__loop.app.state]); C.check('G letters that drive or restart are letters', kept[0] === 'raw feel, wasd' && kept[1] === 'results', kept);
  await v.p.evaluate(() => { const f = document.getElementById('sayIn'); f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true, bubbles: true, cancelable: true })); }); r = await v.look(); C.check('G ENTER that picks a Chinese word sends nothing', r.focus === 'sayIn' && v.posts.length === 2, v.posts);
  await key('Escape'); r = await v.look(); C.check('G ESC leaves the box, not the screen', r.state === 'results' && r.focus !== 'sayIn' && /^ask words/.test(r.ask), r);
  await v.p.evaluate(() => document.getElementById('sayIn').focus()); await key('Enter'); r = await v.look(); C.check('G ENTER sends', v.posts[2] === 'desktop|en|c:0|' + BUILD_ID + '|steering.slow|raw feel, wasd' && r.text === 'Thanks for helping!', [v.posts, r]);
  C.check('G and the ring is back on the next step', (await ring()) === start, await ring()); await key('Enter'); await sleep(400); r = await v.look(); C.check('G where ENTER goes on', r.state === 'countdown' || r.state === 'drive', r); C.check('G no errors', !v.errors.length, v.errors);
  await v.p.evaluate(() => window.__loop.finishNow()); await v.ctx.close();
  v = await open({ desk: true, init: threeDone }); await v.race(0); await key('Escape'); r = await v.look(); C.check('G ESC with the question standing leaves for the menu, as it always did', r.state !== 'results', r); await v.ctx.close();

  console.log('\nH  Spanish and Chinese');
  for (const [lang, q, m, say2] of [['es', '¿Qué cambiarías?', '¡Gracias! ¿Qué pasó?', 'se traba en la última curva, ñandú'], ['zh', '你最想改哪里？', '谢谢！出了什么问题？', '第3关过弯时画面卡住了，手机是小米']]) {
    v = await open({ lang, init: threeDone }); r = await v.race(0); const t1 = r.text; r = await v.tap('.ans[data-arg="broke"]'); await v.p.fill('#sayIn', say2); const t2 = r.text; r = await v.tap('.askform button'); await sleep(500); P = await priv();
    C.check('H ' + lang + ': asked, answered and kept in its own words', t1.startsWith(q) && t2.startsWith(m) && v.posts[0] === 'phone|' + lang + '|c:0|' + BUILD_ID + '|broke' && P.includes(say2) && P.includes((lang === 'es' ? 'Spanish' : 'Chinese') + ', phone, Career track 1'), [t1, t2, v.posts]); await v.ctx.close(); }
  S = await stats(); C.check('H split by language and device', ['en', 'es', 'zh'].every(l => S.some(x => x.lang === l && x.a === 'broke' && x.dev === 'phone')) && S.some(x => x.dev === 'desktop'), S);
  C.check('every answer sent parses', ANSWERS.length === 8 && !!parseSay('phone|zh|c:0|dev|broke'));
} finally { if (browser) await browser.close(); await d.stop(); }

console.log('\nI  no key set');
const s = await startDev(8852, {}, { fresh: true });
try {
  const o = await (await fetch(s.origin + SAY.PATH)).json(), post = body => fetch(s.origin + SAY.PATH, { method: 'POST', body, headers: { Origin: s.origin } });
  await post('phone|en|c:1|dev|hard|typed with no key set'); await post('phone|en|c:1|dev|hard');
  C.check('I answers are taken, words only where TYPING says so, and there is no private page', o.ask === true && o.words === TYPING && (await (await fetch(s.origin + '/live/stats?json=1')).json()).answers.length === 1 && (await fetch(s.origin + SAY.PAGE)).status === 404 && (await fetch(s.origin + SAY.PAGE + '?key=')).status === 404 && (await fetch(s.origin + SAY.PAGE + '?key=undefined')).status === 404, o);
  C.check('I another site, and nowhere, are not heard', (await fetch(s.origin + SAY.PATH, { method: 'POST', body: 'phone|en|c:1|dev|easy', headers: { Origin: 'https://example.com' } })).status === 204 && (await fetch(s.origin + SAY.PATH, { method: 'POST', body: 'phone|en|c:1|dev|easy' })).status === 204 && (await (await fetch(s.origin + '/live/stats?json=1')).json()).answers.length === 1);
  C.check('I the rest of /live/ as before', (await fetch(s.origin + '/live/other')).status === 404 && (await (await fetch(s.origin + '/live/health')).json()).ok === true && (await fetch(s.origin + SAY.PATH, { method: 'DELETE' })).status === 404);
} finally { await s.stop(); }
process.exit(C.done() ? 0 : 1);
