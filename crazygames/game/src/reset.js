/* THE RESET. Until 22 December 2026 every update wiped every player's
   progress (RESET.GEN changed with each push, the author's rule of 7
   December for the testing phase). By his word that day that has ended:
   "stop the wipes". **GEN stays as it is and is not changed again without
   his word**, so what a player has won is still there after an update. A
   change that makes something in a save untrue repairs it where the save
   is read (src/loop/save.js), never by wiping.

   What GEN still does: a device that last came before the last wipe, and
   so has not recorded this generation, is wiped once, as it was always
   going to be; a new device records it and loses nothing. Imported first
   by main.js, so it runs before anything reads storage. Only this game's
   keys (driftfever.cg.*) go; the original game's (driftfever.* without
   .cg) are left alone.

   ?fresh=1 IS THE TESTER'S WIPE: driftfever.com/?fresh=1 clears this
   device and starts a true first visit, as often as wanted. The word is
   taken off the address at once, so a reload does not wipe again. It also
   marks the device as a tester's, which is never counted
   (src/count/count.js): the mark outlives every wipe, and ?fresh=0 takes
   it off without wiping.

   KEEP: what a wipe must not take: the language chosen, and that mark.

   Not under automation (navigator.webdriver), where the probes seed old
   saves before the page runs, unless the page sets window.__resetTest
   first (game/test/start/reset.js). Every storage call is in try/catch:
   with no storage the game plays as it always has. */
export const RESET = { GEN: '2026-12-19b', MARK: 'driftfever.cg.reset', PREFIX: 'driftfever.cg.', TESTER: 'driftfever.cg.tester', KEEP: ['driftfever.cg.lang', 'driftfever.cg.tester'] };

const asked = (() => { try { return new URLSearchParams(location.search).get('fresh'); } catch (e) { return null; } })();
if (asked !== null) {
  try { if (asked === '1') localStorage.setItem(RESET.TESTER, '1'); else if (asked === '0') localStorage.removeItem(RESET.TESTER); } catch (e) { /* no storage */ }
  try { const u = new URL(location.href); u.searchParams.delete('fresh'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* the word stays on the address */ }
}
export const TESTER = (() => { try { return localStorage.getItem(RESET.TESTER) === '1'; } catch (e) { return false; } })();

export const resetDone = (() => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__resetTest) return null;
    const ls = window.localStorage;
    if (asked !== '1' && ls.getItem(RESET.MARK) === RESET.GEN) return null;
    const gone = [];
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(RESET.PREFIX) && k !== RESET.MARK && !RESET.KEEP.includes(k)) gone.push(k); }
    for (const k of gone) ls.removeItem(k);
    ls.setItem(RESET.MARK, RESET.GEN);
    return gone;
  } catch (e) { return null; }
})();
