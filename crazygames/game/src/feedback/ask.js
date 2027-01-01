/* THE ONE QUESTION, the game's side (rules.js says what is asked, what
   goes with an answer, and why; ui/screens.js draws it).

   WHEN. On the results of a run or a rival's race, from the third race
   this device has finished: never on a first visit's first, never after a
   race with another person or against a recorded run (somebody is
   waiting, or the race itself is the news). Passed by, it stands on the
   next results as well, once. After that, or an answer, or a skip, it
   stays away for 30 days. It never moves the next step (fitResults).

   THE SITE IS ASKED FIRST, while the race it would follow is driven:
   does it take answers, and typed words. With no reply there is no
   question, so nothing is asked that nobody would hear. A failed send is
   nothing the player ever learns of.

   What the device remembers, in driftfever.cg.ask, is how many races it
   has finished, how many results the question has stood on, and when it
   may come again. None of that is sent. Where nothing can be remembered
   it is never asked, or it would come back on every visit.

   main.js fetches this file as a visit's first race begins, so a visit
   pays nothing for it before then. Only on driftfever.com itself, never
   under automation, as with the counts; the probes set window.__askTest
   to an address before the page runs. A tester's device (?fresh=1) is
   asked as a player is, and what it answers is kept apart (rules.js
   TESTS). */
import { BUILD } from '../build.js';
import { TESTER } from '../reset.js';
import { lang } from '../i18n/index.js';
import { onSite, device } from '../count/count.js';
import { ANSWERS, REASONS, SAY, TESTS, placeOf, scrub } from './rules.js';

const KEY = 'driftfever.cg.ask', DAY = 86400000;
const site = (() => { try { return typeof window === 'undefined' ? null : window.__askTest ? String(window.__askTest) : onSite() ? SAY.PATH : null; } catch (e) { return null; } })();
const num = v => (Number.isFinite(v) && v > 0 ? v : 0);
function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? { n: num(o.n), seen: num(o.seen), until: num(o.until) } : null; } catch (e) { return null; } }
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

/* before: how many races a save from before the question shows finished, so whoever has played for weeks is not made to wait for three more */
export function createAsk(before) {
  const mem = read() || { n: Math.min(num(before), SAY.RACES), seen: 0, until: 0 }, on = !!site && write(mem);
  let open = null, asking = false, cur = null;
  const due = n => on && n >= SAY.RACES && Date.now() >= mem.until;
  const rest = () => { mem.seen = 0; mem.until = Date.now() + SAY.DAYS * DAY; write(mem); };

  /* a race begins: if the question would follow it, ask the site whether it is listening */
  function ready() {
    if (open || asking || !due(mem.n + 1)) return;
    asking = true;
    try { fetch(site, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(o => { if (o && o.ask === true) open = { words: o.words === true }; }).catch(() => {}).then(() => { asking = false; }); } catch (e) { asking = false; }
  }
  /* a race finished: what the results are to show, or null. run: its spec (loop/modes.js), or null where it is not asked */
  function finished(run) {
    const at = run ? placeOf(run.mode, run.index, run.rival) : '';
    cur = null;
    if (!on) return null;
    mem.n = Math.min(mem.n + 1, 9999);
    if (!at || !open || !due(mem.n)) { write(mem); return null; }
    if (++mem.seen >= SAY.SHOWS) rest(); else write(mem);
    return (cur = { s: 'ask', answers: ANSWERS, reasons: null, max: SAY.WORDS, a: null, at, open: false, wrote: false });
  }
  function send(words) {
    const body = [device(), lang(), cur.at, TESTER ? TESTS : BUILD.id, cur.a].concat(words === undefined ? [] : [words]).join('|');
    try { if (navigator.sendBeacon && navigator.sendBeacon(site, body)) return; fetch(site, { method: 'POST', body, keepalive: true }).catch(() => {}); } catch (e) { /* not heard, and not said */ }
  }
  /* an answer tapped goes at once; the box for a few words follows it where the site takes them. After one that has reasons (rules.js REASONS) they come first, each a tap that goes at once as well */
  function answer(a) { if (!cur || cur.s !== 'ask' || !ANSWERS.includes(a)) return; rest(); cur.a = a; cur.reasons = REASONS[a] || null; cur.s = cur.reasons ? 'why' : open.words ? 'words' : 'done'; send(); }
  function why(r) { if (!cur || cur.s !== 'why' || !cur.reasons.includes(r)) return; cur.a += '.' + r; cur.s = open.words ? 'words' : 'done'; send(); }
  function words(text) { if (!cur || cur.s !== 'words') return; const w = scrub(text); cur.s = 'done'; if (w) { cur.wrote = true; send(w); } }
  function skip() { if (!cur) return; if (cur.s === 'ask') rest(); cur.s = 'gone'; }

  return { ready, finished, answer, why, words, skip, get on() { return on; }, get open() { return open; }, mem };
}
