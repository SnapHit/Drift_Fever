/* THE MODES. What a run is made of: the career ladder (fixed seeds, in
   order, each unlocked by a star on the one before), the daily drift (the
   seed for the local date), free drift (the car park), and the sums that
   turn a run into stars and coins. Pure data and arithmetic. */
import { t as tr, worded } from '../i18n/index.js';
import { LOOP, TANDEM } from '../tune.js';
import { FIRST_ON } from '../first.js';
import { dailySeed, localDate } from '../ground/source.js';

/* The career: one flat list of 24 tracks in three chapters of eight
   (CHAPTERS below), circuits and sprints by turns. Indices 0 to 7 are
   the first eight tracks, unchanged, so every save key (career:N, the
   save's career[N], the mission flags) keeps its meaning. Seeds are fixed
   so the ladder is the same for everyone. Lengths are asked of the
   generator; the stand-in test track ignores them.

   From Pro on a track may also name a style, the Track Lab's feature
   weights (LOOP.LAB.STYLES), and crossover: 'always' for a figure eight.
   Both are generator options it already takes; a track without them is
   asked for exactly as before. The Pro and Legend seeds were chosen by
   measurement (game/test/chapters/seeds.js, review/chapters/seeds.json):
   each is the first candidate for its slot that both scripted drivers
   finish with no respawn, that the careful driver drives clean to a star,
   that generates in under 600 ms, that nothing occludes (the readability
   rule, in every theme) and that has its chapter's least banked corners. */
/* was: the seed a slot had before it was replaced after play on 11
   November 2026 ("the corners aren't sharp enough to get a drift
   going"; game/test/stars/slot.js). A saved ghost with no seed of its
   own on such a slot drove the old layout and is ignored (main.js
   ghostFor); stars and bests stay. */
export const CAREER = [
  /* Rookie */
  { kind: 'circuit', seed: 1101, difficulty: 0.10, length: 560, laps: 2 },
  { kind: 'sprint',  seed: 1248, difficulty: 0.20, length: 800, was: 1202 },   // 748 m, four corners of 27 to 39 m radius and about 100 degrees (seed 1202 had none tighter than 47 m worth sliding)
  { kind: 'circuit', seed: 1422, difficulty: 0.30, length: 820, was: 1327, laps: 2 },   // 822 m, a figure eight over a bridge, six corners of 30 m radius (seed 1327's turned 52 to 67 degrees each)
  { kind: 'sprint',  seed: 1404, difficulty: 0.40, length: 900 },
  { kind: 'circuit', seed: 1505, difficulty: 0.55, length: 620, laps: 2 },
  { kind: 'sprint',  seed: 1606, difficulty: 0.65, length: 1000 },
  { kind: 'circuit', seed: 1707, difficulty: 0.80, length: 660, laps: 2 },
  { kind: 'sprint',  seed: 1808, difficulty: 0.95, length: 1100 },
  /* Pro */
  { kind: 'circuit', seed: 2105, difficulty: 0.50, length: [770, 840],  style: 'flowing',   crossover: 'always' },
  { kind: 'sprint',  seed: 2213, difficulty: 0.55, length: 1100, style: 'technical' },
  { kind: 'circuit', seed: 2314, difficulty: 0.60, length: 720,  style: 'hairpins' },
  { kind: 'sprint',  seed: 2406, difficulty: 0.65, length: 1150 },
  { kind: 'circuit', seed: 2510, difficulty: 0.70, length: [770, 860],  style: 'technical', crossover: 'always' },
  { kind: 'sprint',  seed: 2606, difficulty: 0.75, length: 1200, style: 'hairpins' },
  { kind: 'circuit', seed: 2708, difficulty: 0.80, length: 760 },
  { kind: 'sprint',  seed: 2809, difficulty: 0.90, length: 1250, style: 'technical' },
  /* Legend */
  { kind: 'circuit', seed: 3102, difficulty: 0.70, length: [780, 880],  style: 'technical', crossover: 'always' },
  { kind: 'sprint',  seed: 3202, difficulty: 0.75, length: 1250, style: 'hairpins' },
  { kind: 'circuit', seed: 3303, difficulty: 0.80, length: [780, 880],  style: 'hairpins',  crossover: 'always' },
  { kind: 'sprint',  seed: 3404, difficulty: 0.85, length: 1300, style: 'technical' },
  { kind: 'circuit', seed: 3505, difficulty: 0.85, length: [780, 880],  crossover: 'always' },
  { kind: 'sprint', seed: 3611, difficulty: 0.90, length: 1350, style: 'hairpins' },
  { kind: 'circuit', seed: 3707, difficulty: 0.95, length: [780, 880],  style: 'technical', crossover: 'always' },
  { kind: 'sprint',  seed: 3808, difficulty: 1.00, length: 1400, style: 'technical' },
];

/* The chapters: ranges over CAREER, [from, to). The first track of a
   chapter after the first opens with LOOP.CHAPTERS.OPEN[c] stars won in
   the chapter before it; inside a chapter a track opens with a star on
   the one before, as the ladder always has. */
export const CHAPTERS = [
  { id: 'rookie', from: 0,  to: 8 },
  { id: 'pro',    from: 8,  to: 16 },
  { id: 'legend', from: 16, to: 24 },
];
/* the words: each track's name and each chapter's in the language's table (src/i18n/en.js 'tr.<index>', 'chap.<id>') */
CAREER.forEach((c, i) => worded(c, 'tr.' + i, ['name']));
for (const c of CHAPTERS) worded(c, 'chap.' + c.id, ['name']);

/* The chapter a career index is in, as an index into CHAPTERS. */
export function chapterOf(index) {
  for (let c = 0; c < CHAPTERS.length; c++) if (index >= CHAPTERS[c].from && index < CHAPTERS[c].to) return c;
  return -1;
}

/* The generator options a career track names, or undefined (the first
   eight name none, so they are asked for exactly as before). */
function careerOptions(c) {
  const o = {};
  if (c.style && c.style !== 'mixed') o.weights = LOOP.LAB.STYLES[c.style];
  if (c.crossover !== undefined) o.crossover = c.crossover;
  return Object.keys(o).length ? o : undefined;
}

export function careerSpec(index) {
  const c = CAREER[index];
  if (!c) return null;
  const ch = chapterOf(index), spec = { mode: 'career', index, key: 'career:' + index, name: c.name, seed: c.seed, kind: c.kind, difficulty: c.difficulty, length: c.length, chapter: ch, inChapter: index - CHAPTERS[ch].from };
  const options = careerOptions(c);
  if (options) spec.options = options;
  return spec;
}

export function dailySpec(date) {
  const d = localDate(date), seed = dailySeed(date);
  /* pick: the day's track is drawn from a drift mix and checked against a bar (tracks/daily.js, 9 December 2026), not the plain racing mix */
  return { mode: 'daily', key: 'daily:' + d, date: d, name: tr('daily.name'), seed, kind: seed & 1 ? 'sprint' : 'circuit', difficulty: 0.5, length: undefined, pick: 'daily' };
}

/* Stars won on a range of career tracks, [from, to). */
function starsOn(save, from, to) {
  let n = 0;
  for (let i = from; i < to; i++) { const e = save.career[String(i)]; if (e) n += e.stars; }
  return n;
}
/* Stars won in a chapter. */
export function chapterStars(save, c) { const ch = CHAPTERS[c]; return ch ? starsOn(save, ch.from, ch.to) : 0; }
/* How many more stars in the chapter before open chapter c: 0 when it is open. */
export function starsToOpen(save, c) {
  if (c <= 0 || c >= CHAPTERS.length) return 0;
  return Math.max(0, LOOP.CHAPTERS.OPEN[c] - chapterStars(save, c - 1));
}
/* How many tracks of the chapter before c have never been finished: 0
   when c is open on that count. Every track must be driven to its line
   before the next chapter opens (the author, 14 November 2026: by track
   5 he had the stars and the rival, so tracks 6 to 8 were skipped). A
   save that already has a run in chapter c keeps it open. */
export function tracksToOpen(save, c) {
  if (c <= 0 || c >= CHAPTERS.length) return 0;
  const ch = CHAPTERS[c], prev = CHAPTERS[c - 1];
  for (let i = ch.from; i < CAREER.length; i++) if (save.career[String(i)]) return 0;
  let n = 0;
  for (let i = prev.from; i < prev.to; i++) if (!save.career[String(i)]) n++;
  return n;
}
/* What still opens chapter c, in the player's words; '' when it is open. */
export function chapterNeeds(save, c) {
  if (c <= 0 || c >= CHAPTERS.length) return '';
  const k = starsToOpen(save, c), t = tracksToOpen(save, c), prev = CHAPTERS[c - 1].name, parts = [];
  if (k) parts.push(tr('need.stars', { n: k, chapter: prev }));
  if (t) parts.push(tr(k ? 'need.finish' : 'need.Finish', { n: t, chapter: prev }));
  return parts.length ? tr('need.open', { what: parts.join(tr('need.and')), chapter: CHAPTERS[c].name }) : '';
}
/* Is a chapter open: the first always, the rest by the stars of the one before and every one of its tracks finished. */
export function chapterOpen(save, c) { return c === 0 || (c > 0 && c < CHAPTERS.length && starsToOpen(save, c) === 0 && tracksToOpen(save, c) === 0); }

/* Is a career track playable: the first of a chapter when the chapter is
   open, the rest after a star on the one before. */
export function careerUnlocked(save, index) {
  if (index <= 0) return index === 0;
  const c = chapterOf(index);
  if (c < 0) return false;
  if (index === CHAPTERS[c].from) return chapterOpen(save, c);
  const prev = save.career[String(index - 1)];
  return !!(prev && prev.stars >= 1);
}

/* Stars won on the whole career (the tracks that exist). */
export function careerStars(save) { return starsOn(save, 0, CAREER.length); }

/* The three targets for a track: the first is STAR_RATE points per
   metre of the run, eased on harder tracks, the others multiples of it. */
export function runMetres(track, laps) { return track.kind === 'circuit' ? track.length * laps : (track.finish ? track.finish.along : track.length); }
/* the first star's points per metre of run on this track */
export function starRate(track) {
  const d = track.requested && track.requested.difficulty !== undefined ? track.requested.difficulty : 0.5;
  return LOOP.STAR_RATE * (1 - d * LOOP.STAR_HARD_EASE);
}
export function starTargets(track, laps, scale) {
  const base = runMetres(track, laps) * starRate(track) * (scale || 1);
  return LOOP.STAR_LEVELS.map(k => Math.round(base * k / 10) * 10);
}

/* how much more a run's star targets ask than the plain ones: a career run's chapter (LOOP.CHAPTERS.STAR_SCALE), 1 for anything else */
export function starScale(spec) {
  const k = spec && spec.mode === 'career' ? LOOP.CHAPTERS.STAR_SCALE[chapterOf(spec.index)] : 1;
  return k > 0 ? k : 1;
}

export function starsFor(score, targets) { let n = 0; for (const t of targets) if (score >= t) n++; return n; }
/* The line under a run's total, live: the points the next star asks
   ("380 for 1 star", then "900 for 2 stars"), so the goal is on the
   screen while it can still be driven for; the stars were first seen on
   the results. On a track whose three stars are already won, or once
   this run has all three, the best to beat, as it always read
   (game/test/first15/goal.js). best: this track's best score, or none */
export function goalLine(score, targets, best) {
  const bestText = best ? tr('goal.best', { n: best }) : '';
  if (!targets || !targets.length) return bestText;
  if (best >= targets[targets.length - 1]) return bestText;
  const n = starsFor(score, targets);
  if (n >= targets.length) return bestText || tr('goal.stars', { n: targets.length });
  return tr('goal.for', { pts: Math.round(targets[n]).toLocaleString('en-AU'), n: n + 1 });
}
/* The line under the results' GO AGAIN: how many points short of the next
   star the run was, the reason to go again ("42 more points for 3
   stars"); with all three won, the keys that start it. It read "DRIFT /
   BRAKE, Enter or R" on every run, a button a phone has not had since the
   pedals, while a run 42 short of its third star said nothing of it
   (game/test/first15/again.js) */
export function againLine(score, targets) {
  const n = starsFor(score, targets || []);
  if (!targets || n >= targets.length) return tr('again.keys');
  const short = Math.max(1, Math.ceil(targets[n] - score));
  return tr('again.short', { pts: short.toLocaleString('en-AU'), one: short === 1, n: n + 1 });
}

export function coinsFor(score, stars, mode) {
  const c = score * LOOP.COIN_PER_POINT + stars * LOOP.COIN_PER_STAR;
  return Math.floor(c * (mode === 'daily' ? LOOP.DAILY_BONUS : 1));
}

/* Laps of a circuit. A Rookie circuit runs 2 (22 December 2026, the
   market assessment's round 2: a first run of a minute and a half was
   long for a stranger's first try, and the next one starts sooner); the
   rest LOOP.LAPS. A race's are its own (battleLaps). ?first=1, the game
   before the first minute, keeps LOOP.LAPS everywhere, for the probes. */
export function careerLaps(index) { const c = CAREER[index]; return (FIRST_ON && c && c.laps) || LOOP.LAPS; }
export function lapsFor(track, spec) { return track.kind !== 'circuit' ? 1 : spec && spec.mode === 'career' ? careerLaps(spec.index) : LOOP.LAPS; }
/* the career tracks whose laps are not LOOP.LAPS, for the save's one repair (loop/save.js laps2) */
export const SHORTENED = CAREER.map((c, i) => (c.laps && c.laps !== LOOP.LAPS ? i : -1)).filter(i => i >= 0);

/* A drift race (briefs/DRIFT-RACE.md; the code still says battle): the
   career track of a rival, run over his laps (his `laps` in
   rivals/roster.js, else TANDEM.LAPS) against him. The track is the
   career's, generated from the same spec. */
export function battleSpec(def) {
  const c = careerSpec(def.track);
  if (!c) return null;
  return Object.assign({}, c, { mode: 'battle', key: 'battle:' + def.id, rival: def.id });
}
export function battleLaps(track, def) { return track.kind === 'circuit' ? (def && def.laps) || TANDEM.LAPS : 1; }
