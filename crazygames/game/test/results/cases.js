/* THE RESULTS A PLAYER REALLY MEETS (23 December 2026), for the pictures
   (shots.js) and the measure (check.js): each a function run in the page
   that shows the screen for one ending, over the finished track. A real
   run is finished first, so the world behind it is the game's own. */
export const CASES = {
  /* the first ever run, no star yet */
  none: r => ({ ...r, score: 142, best: 96, stars: 0, newStars: 0, coins: 14, improved: false, unlock: { done: false, text: T('news.win', { n: 2, of: 24 }) }, nextIndex: null, shop: null, note: r.note, offer: null, board: { b: 'c:0', state: 'none' } }),
  /* the first star: a track opens, the coins buy something, the board answers */
  first: r => ({ ...r, score: 684, best: 212, stars: 2, newStars: 2, coins: 668, improved: true, unlock: { done: true, text: T('news.track', { n: 2, of: 24, name: CAREER[1].name }) }, nextIndex: 1, shop: { kind: 'paint', item: 'amber', name: T('shop.paint', { name: 'Signal orange' }), price: 400, hex: 0xff7a1a }, board: { b: 'c:0', state: 'ok', data: BOARD, duel: null } }),
  /* everything at once: a friend's run raced and beaten, a rival earned */
  full: r => ({ ...r, targets: [9000, 15000, 21000], score: 24123, best: 8412, stars: 3, newStars: 1, coins: 2868, improved: true, unlock: { done: true, text: T('news.track', { n: 5, of: 24, name: CAREER[4].name }) }, nextIndex: 4, shop: { kind: 'car', item: 'hatch', name: 'Dovane RS', price: 2400, hex: 0x19d8ff }, offer: { id: LOOP.RIVALS[0].id, name: LOOP.RIVALS[0].name, fresh: true }, board: { b: 'c:3', state: 'ok', data: BOARD, duel: { name: 'Crimson Quokka 27', by: 1240 } } }),
  /* a track driven again, one star, short of the second, the board waiting */
  again: r => ({ ...r, score: 431, best: 180, stars: 1, newStars: 0, coins: 43, improved: false, unlock: null, nextIndex: 1, shop: null, offer: null, board: { b: 'c:0', state: 'wait' } }),
  daily: r => ({ ...r, mode: 'daily', name: 'Tuesday switchback', label: T('ti.DAILY'), targets: [1200, 2400, 3900], score: 3120, best: 940, stars: 2, newStars: 1, coins: 512, improved: true, unlock: null, note: null, nextIndex: null, shop: null, offer: null, board: { b: 'd:2026-12-23', state: 'ok', data: BOARD, duel: { name: 'Crimson Quokka 27', by: -124 } } }),
  lab: r => ({ ...r, mode: 'lab', name: 'Long hairpins', label: T('ti.LAB'), targets: [900, 2100, 3600], score: 1210, best: 440, stars: 1, newStars: 0, coins: 60, improved: true, unlock: null, note: null, missions: null, nextIndex: null, shop: null, offer: null, board: undefined, code: '1A2B3C4D5E6F7G8H' }),
};
export const RACES = {
  won: r => ({ ...r, won: true, score: 1684, margin: 312, first: true, prize: 500, coins: 700, rival: { ...r.rival, total: 1372 }, best2: 312, tip: null, next: { id: LOOP.RIVALS[1].id, name: LOOP.RIVALS[1].name, open: true, beaten: false }, offer: true }),
  lost: r => ({ ...r, won: false, score: 1184, margin: -188, first: false, prize: 0, coins: 60, rival: { ...r.rival, total: 1372 }, best2: -188, tip: { text: T('tip.drives', { name: r.rival.name, car: 'Kestrel' }) + T('tip.upgrade'), push: true } }),
  /* won, the next rival not earned yet, and the coins buy the next car */
  wonshut: r => ({ ...r, won: true, score: 15684, margin: 1312, first: true, prize: 1500, coins: 2700, rival: { ...r.rival, total: 14372 }, best2: 1312, tip: null, next: { id: LOOP.RIVALS[2].id, name: LOOP.RIVALS[2].name, open: false, needs: [{ text: T('news.win', { n: 5, of: 24 }), done: false }, { text: T('bd.RACE', { name: LOOP.RIVALS[1].name }), done: true }] }, offer: null, career: { index: 4, name: CAREER[4].name, where: 'Rookie 5' }, shop: { kind: 'car', item: 'hatch', name: 'Dovane RS', price: 2400, hex: 0x19d8ff } }),
  /* the last rival beaten, nothing of the career left either */
  last: r => ({ ...r, won: true, score: 15684, margin: 1312, first: true, prize: 5000, coins: 6200, rival: { ...r.rival, name: LOOP.RIVALS[5].name, total: 14372 }, best2: 1312, tip: null, next: { last: true }, offer: null, career: null }),
  tie: r => ({ ...r, won: true, score: 1372, margin: 0, first: false, prize: 0, coins: 60, rival: { ...r.rival, total: 1372 }, best2: 0, tip: null, next: { id: LOOP.RIVALS[1].id, name: LOOP.RIVALS[1].name, open: true, beaten: true }, offer: null }),
  /* a first loss to a rival, with nothing to be bought */
  lostplain: r => ({ ...r, won: false, score: 1184, margin: -188, first: false, prize: 0, coins: 60, rival: { ...r.rival, total: 1372 }, best2: -188, tip: null, next: { id: LOOP.RIVALS[1].id, name: LOOP.RIVALS[1].name, open: false, needs: [{ text: T('bd.RACE', { name: LOOP.RIVALS[0].name }), done: false }] } }),
  /* a loss to a dearer car, the coins short: the longest words */
  losttip: r => ({ ...r, won: false, score: 1184, margin: -188, first: false, prize: 0, coins: 60, rival: { ...r.rival, total: 1372 }, best2: -188, tip: { text: T('tip.drives', { name: r.rival.name, car: 'Kestrel' }) + T('tip.earn'), push: false } }),
};
/* THE ONE QUESTION over any of them (src/feedback/): as it comes, and after an answer, the box for a few words. The longest heading of each language is measured by check.js */
export const ASKED = (s, a) => ({ s, answers: ['steering', 'hard', 'easy', 'lag', 'tracks', 'cars', 'broke', 'nothing'], reasons: s === 'why' ? ['slow', 'twitchy', 'self', 'hold', 'other'] : null, max: 140, a: a || null, open: false, wrote: false });
/* put one of them on the screen: evaluated in the page. ask: the question over it, or nothing */
export async function put(page, name, ask) {
  const race = !!RACES[name], src = String((race ? RACES : CASES)[name]);
  return page.evaluate(async ([src, race, ask]) => {
    const { t } = await import('/src/i18n/index.js'), { CAREER } = await import('/src/loop/modes.js');
    const L = window.__loop, F = window.__feel, id = k => ('0000000000000' + k.toString(16)).slice(-14);
    const BOARD = { ok: true, total: 300, top: [], me: { rank: 287, id: id(99), name: 'Breezy Wombat 88', score: 24123, car: 'starter' }, above: { id: id(98), name: 'Crimson Quokka 27', score: 24567 } };
    if (!window.__real || window.__real.race !== race) {
      L.startRun(race ? L.battleSpec(L.RIVALS[0].id) : L.careerSpec(0)); window.__clock = window.__clock || 1000; F.draw = false;
      const f = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
      f(400); L.finishNow(); await new Promise(r => setTimeout(r, 60)); window.__real = { race, r: { ...L.app.results } }; f(60); F.draw = true; f(2); F.draw = false;
    }
    const make = new Function('T', 'CAREER', 'LOOP', 'BOARD', 'return ' + src)(t, CAREER, L, BOARD);
    L.screens.hide(); window.__clock += 1000 / 60; F.draw = false; F.frame(window.__clock);   // the menu shut and opened again, as a run between two results does
    const r = make(window.__real.r); if (ask) r.ask = ask; L.app.results = r; L.screens.results(r); for (let i = 0; i < 60; i++) { F.draw = i > 58; window.__clock += 1000 / 60; F.frame(window.__clock); } F.draw = false; await new Promise(q => setTimeout(q, 30)); return r.score;
  }, [src, race, ask || null]);
}
