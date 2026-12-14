/* THE GLOBAL RESET (6 December 2026, by the author's word: "It's fine to
   wipe the settings for all players globally, we still have zero outside
   players at this point in time"). Imported first by main.js, so it runs
   before anything reads storage. On every device, the first load that
   finds RESET.GEN not yet recorded removes every key of this game
   (driftfever.cg.*: the save of every version, the sound and music
   switches, the controls preference, the tuner) and records the
   generation, so it happens once a device (generations: '2026-12-06'
   the first wipe; '2026-12-06b' at 12:55 the same day, by his word, a line
   in the sand so every play tester starts from the same build; '2026-12-06c'
   at 17:13, by his word again, so every tester meets the guided goals) and the next load is a true
   first visit. The original game's keys (driftfever.* without .cg) are
   left alone. To wipe everyone again, change GEN.

   KEEP: the device preferences a wipe must not take, since 14 December
   2026 the language (src/i18n/index.js, briefs/CHINESE.md): a Chinese
   player is not sent back to English by the next update.

   Not under automation (navigator.webdriver), where the probes seed old
   saves before the page runs, unless the page sets window.__resetTest
   first (game/test/start/reset.js). Every storage call is in try/catch:
   with no storage the game plays as it always has. */
export const RESET = { GEN: '2026-12-14a', MARK: 'driftfever.cg.reset', PREFIX: 'driftfever.cg.', KEEP: ['driftfever.cg.lang'] };

export const resetDone = (() => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__resetTest) return null;
    const ls = window.localStorage;
    if (ls.getItem(RESET.MARK) === RESET.GEN) return null;
    const gone = [];
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(RESET.PREFIX) && k !== RESET.MARK && !RESET.KEEP.includes(k)) gone.push(k); }
    for (const k of gone) ls.removeItem(k);
    ls.setItem(RESET.MARK, RESET.GEN);
    return gone;
  } catch (e) { return null; }
})();
