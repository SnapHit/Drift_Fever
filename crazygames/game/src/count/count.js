/* THE COUNTING (events.js says what and why). The game's side: it gathers
   counts and posts them to the site's own Worker a few at a time. What
   the device remembers, in driftfever.cg.count, is the day it first came,
   the day it last came and which first.* counts it has given; none of
   that is ever sent, only which count to add one to.

   It counts only on driftfever.com itself: never on the preview, on a
   localhost, in the package made for CrazyGames (an outside request there),
   under automation, or on a tester's device (?fresh=1, src/reset.js). Every
   call is wrapped: a failed count is nothing the player ever learns of.

   The probes set window.__countTest to an address before the page runs. */
import { HOST } from '../sdk/host.js';
import { COUNT } from './events.js';
import { TESTER } from '../reset.js';
import { lang } from '../i18n/index.js';

const KEY = 'driftfever.cg.count', SITES = ['driftfever.com', 'www.driftfever.com'];
/* the page is the site's own, and a person has it open: the one question asks the same (src/feedback/ask.js) */
export const onSite = () => { try { return HOST === 'web' && SITES.includes(location.hostname) && !navigator.webdriver; } catch (e) { return false; } };

const target = (() => {
  try {
    if (typeof window === 'undefined') return null;
    if (window.__countTest) return String(window.__countTest);
    if (!onSite() || TESTER) return null;
    return COUNT.PATH;
  } catch (e) { return null; }
})();

/* a calendar day where the player is, and the days between two of them */
export const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
/* which visit this is, from what the device remembers: mem { first, last } or null; had: a save was here before the counting */
export function visitKind(mem, today, had) {
  if (!mem || !mem.first) return had ? 'visit.later' : 'visit.new';
  if (mem.last === today) return 'visit.same';
  const n = daysBetween(mem.first, today);
  return mem.first === 'before' || !(n > 0) ? 'visit.later' : n === 1 ? 'visit.d1' : n <= 7 ? 'visit.week' : 'visit.later';
}

function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* no storage: every visit is a new one */ } }

let mem = null, queue = [], timer = 0, opened = 0, seen = 0, wasNew = false;
export const device = () => { try { return matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop'; } catch (e) { return 'desktop'; } };

function flush() {
  clearTimeout(timer); timer = 0;
  while (queue.length) {
    const body = device() + '|' + lang() + '|' + queue.splice(0, COUNT.EVENTS_MAX).join(',');
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(target, body)) continue;
      fetch(target, { method: 'POST', body, keepalive: true }).catch(() => {});
    } catch (e) { /* not counted */ }
  }
}
/* add one to a count */
export function count(e) {
  if (!target) return;
  queue.push(e);
  if (queue.length >= COUNT.EVENTS_MAX) flush(); else if (!timer) timer = setTimeout(flush, 4000);
}
/* add one to it the first time this device does it */
export function countOnce(e) {
  if (!target || !mem || mem.done.includes(e)) return;
  mem.done.push(e); write(mem);
  count(e);
  if (e === 'first.star' && wasNew && performance.now() - opened <= 120000) count('first.star2m');
}
/* the page opened: had says whether a save from before was found */
export function countVisit(had) {
  if (!target || mem) return;
  const today = dayOf(new Date()), was = read();
  const kind = visitKind(was, today, had);
  wasNew = kind === 'visit.new';
  mem = { first: was && was.first ? was.first : had ? 'before' : today, last: today, done: was && Array.isArray(was.done) ? was.done.filter(x => typeof x === 'string') : [] };
  /* a save from before the counting has done its firsts already */
  if (!was && had) mem.done = ['first.drift', 'first.hold', 'first.run', 'first.finish', 'first.star'];
  write(mem);
  count(kind);
  /* the minutes, while the page can be seen; performance.now() is 0 as the page opened */
  setInterval(() => { if (document.hidden) return; seen++; for (const m of [1, 3, 10]) if (seen === m * 6) count('stay.' + m); }, 10000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
}
export const counting = () => !!target;
