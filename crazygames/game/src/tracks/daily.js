/* THE DAILY DRIFT'S TRACK (9 December 2026, the author after a test on
   his phone: the daily's "race tracks with long wide corners are
   virtually unplayable with a drifting car ... not appropriate for this
   game and no fun to play. The daily tracks should be tight and varied
   and fun"). The daily had asked the generator for the plain mix, which
   is a racing mix: of forty days from 9 December, the median had two
   drift corners (radius at most 42 m, turning at least 85 degrees, as
   test/stars/slot.js counts them), nine had none, and eighteen had a
   corner wider than 60 m; 9 December itself was a 702 m circuit of
   sweepers with no drift corner at all.

   Now each day draws one of DAILY.MIXES (feature weights with no
   sweepers and no long multi apex corners) and a difficulty from
   DAILY.DIFFICULTY, both from the day's seed, so days differ from one
   another; and the track must pass DAILY.BAR (enough drift corners,
   nothing wide, no long straight). A day whose first track fails tries
   the next candidate seed drawn from it, up to DAILY.TRIES, and keeps
   the best if none passes. Everything follows from the date alone, so
   every player in the world gets the same track on the same day.
   test/daily/tight.js measures it over a year of days. */
import { generateTrack, hashString } from './generate.js';
import { characterOf } from './analyse.js';

export const DAILY = {
  MIXES: [
    /* tight and hairpins */
    { name: 'tight', weights: { hairpin: [3, 3], tight: [4, 4], sweeper: [0, 0], esses: [2, 2], chicane: [1, 1], flow: [1, 1], multi: [0, 0], double: [2, 2], tightening: [2, 2], opening: [2, 2] } },
    /* switchbacks: esses and chicanes between tight corners */
    { name: 'switchback', weights: { hairpin: [1, 1], tight: [4, 4], sweeper: [0, 0], esses: [4, 4], chicane: [3, 3], flow: [2, 2], multi: [0, 0], double: [1, 1], tightening: [2, 2], opening: [1, 1] } },
    /* hairpins: doubles and hairpins, the slow and showy */
    { name: 'hairpins', weights: { hairpin: [4, 4], tight: [3, 3], sweeper: [0, 0], esses: [1, 1], chicane: [0, 0], flow: [0, 0], multi: [0, 0], double: [3, 3], tightening: [2, 2], opening: [2, 2] } },
  ],
  DIFFICULTY: [0.45, 0.75],   // the day's difficulty is drawn between these (tighter radii as it rises)
  BAR: {
    drift: { circuit: 4, sprint: 3 },   // drift corners at least
    RADIUS: 42, ANGLE: 85,              // what a drift corner is (test/stars/slot.js)
    WIDEST: 60,                         // m: no corner wider than this
    STRAIGHT: 120,                      // m: no straight longer than this (a run up to a corner is part of the fun; the career's tracks have up to 160)
  },
  TRIES: 30,                  // candidate seeds a day may try (a track costs tens of milliseconds)
};

/* the measures the bar reads */
export function dailyMeasure(t) {
  const c = characterOf(t), B = DAILY.BAR;
  const drift = c.cornerList.filter(k => k.radius <= B.RADIUS && Math.abs(k.angle) >= B.ANGLE).length;
  return { drift, widest: c.maxCornerRadius, straight: c.longestStraight, corners: c.corners, length: t.length, fallback: !!t.fallback };
}
export function dailyPasses(t, m) {
  const B = DAILY.BAR, x = m || dailyMeasure(t);
  return !x.fallback && x.drift >= B.drift[t.kind] && x.widest <= B.WIDEST && x.straight <= B.STRAIGHT;
}

/* The day's mix and difficulty, from its seed. */
export function dailyChoice(seed) {
  const h = hashString('daily mix ' + (seed >>> 0));
  const mix = DAILY.MIXES[h % DAILY.MIXES.length];
  const f = ((h >>> 8) % 1000) / 999;
  return { mix, difficulty: Math.round((DAILY.DIFFICULTY[0] + (DAILY.DIFFICULTY[1] - DAILY.DIFFICULTY[0]) * f) * 100) / 100 };
}

/* The day's track: the first candidate that passes the bar, else the one
   closest to it. Returns the track with .daily = { mix, difficulty,
   tries, passed, measure, seed } for the probes. */
export function dailyTrack(seed, kind, extra) {
  const { mix, difficulty } = dailyChoice(seed);
  let best = null, bestScore = -Infinity;
  for (let k = 0; k < DAILY.TRIES; k++) {
    const s = k === 0 ? (seed >>> 0) : hashString('daily try ' + (seed >>> 0) + ' ' + k);
    const t = generateTrack(s, { kind, difficulty, weights: mix.weights, ...(extra || {}) });
    const m = dailyMeasure(t);
    if (dailyPasses(t, m)) { t.daily = { mix: mix.name, difficulty, tries: k + 1, passed: true, measure: m, seed: s }; return t; }
    const B = DAILY.BAR, score = (m.fallback ? -100 : 0) + Math.min(m.drift, B.drift[kind]) * 10 - Math.max(0, m.widest - B.WIDEST) - Math.max(0, m.straight - B.STRAIGHT) / 2;
    if (score > bestScore) { bestScore = score; best = { t, m, s, k }; }
  }
  best.t.daily = { mix: mix.name, difficulty, tries: DAILY.TRIES, passed: false, measure: best.m, seed: best.s };
  return best.t;
}
