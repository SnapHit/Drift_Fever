/* NOBODY'S PROGRESS IS RESET BY AN UPDATE. The author's word, 1 January
   2027: "don't reset any player's progress from now on."

   Each thing held below, when it changes, takes away or sets aside
   something a player has earned: his coins, cars and stars, a best, the
   ghost of his best run, his place on a leaderboard, a recorded race. So
   the build of driftfever.com runs this first (build-site.js at the root)
   and deploys nothing when one of them has changed: it cannot happen by
   accident. More tracks, cars, paints or rivals after the ones held are
   no loss to anybody and pass. A change that is meant, with his word at
   the time, changes HELD in the same commit, with a Status entry.

   It also loads every save in game/test/start/saves.json, each left by a
   build that was live, and asks that all of it is still there.
   game/test/start/keep.js goes further: it opens them in the game and
   races every ghost in them to where it ended.

   node tools/keep.js */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.location = globalThis.location || { search: '?', href: 'http://x/?' };   // the switches read the address; with none of them on it the game is the one that ships
const src = '../game/src/', here = path.dirname(fileURLToPath(import.meta.url)), at = p => path.join(here, ...p.split('/'));
const { RESET } = await import(src + 'reset.js'), { KEY, createSave } = await import(src + 'loop/save.js'), { BOARD } = await import(src + 'board/rules.js'), { VS } = await import(src + 'versus/rules.js');
const { ROSTER, PAINTS, carRev } = await import(src + 'garage/roster.js'), { KINDS, ITEMS } = await import(src + 'garage/cosmetics.js'), { RIVALS } = await import(src + 'rivals/roster.js'), { CAREER } = await import(src + 'loop/modes.js');
const { LOOP, NEWPLAY, PROFILES } = await import(src + 'tune.js'), { EASY, proVariant } = await import(src + 'physics/profile.js');

/* as players hold them, 1 January 2027 */
export const HELD = {
  wipe: '2026-12-19b driftfever.cg.reset driftfever.cg.',
  save: 'driftfever.cg.save.v1',
  boards: 1,
  races: 1,
  handling: 'starter 1005, hatch 1105, tourer 1105, fastback 1105, driftbuild 1105, pads 6, a 1, b 1, c 1',
  tracks: [   // kind, seed, length, difficulty, laps, style
    'circuit 1101 560 0.1 2 -', 'sprint 1248 800 0.2 1 -', 'circuit 1422 820 0.3 2 -', 'sprint 1404 900 0.4 1 -',
    'circuit 1505 620 0.55 2 -', 'sprint 1606 1000 0.65 1 -', 'circuit 1707 660 0.8 2 -', 'sprint 1808 1100 0.95 1 -',
    'circuit 2105 770,840 0.5 1 flowing', 'sprint 2213 1100 0.55 1 technical', 'circuit 2314 720 0.6 1 hairpins', 'sprint 2406 1150 0.65 1 -',
    'circuit 2510 770,860 0.7 1 technical', 'sprint 2606 1200 0.75 1 hairpins', 'circuit 2708 760 0.8 1 -', 'sprint 2809 1250 0.9 1 technical',
    'circuit 3102 780,880 0.7 1 technical', 'sprint 3202 1250 0.75 1 hairpins', 'circuit 3303 780,880 0.8 1 hairpins', 'sprint 3404 1300 0.85 1 technical',
    'circuit 3505 780,880 0.85 1 -', 'sprint 3611 1350 0.9 1 hairpins', 'circuit 3707 780,880 0.95 1 technical', 'sprint 3808 1400 1 1 technical',
  ],
  has: {
    car: ['starter', 'hatch', 'tourer', 'fastback', 'driftbuild'], paint: ['cyan', 'amber', 'wine', 'flame', 'magenta', 'lime', 'white', 'night'],
    rival: ['r1 on 0', 'r2 on 4', 'r3 on 8', 'r4 on 12', 'r5 on 18', 'r6 on 20'], park: ['donut', 'eight', 'slalom', 'wall', 'gate', 'slide', 'chain', 'tour', 'ring', 'trap'],
    wheels: ['standard', 'daggers', 'turbines', 'discs', 'fours', 'blades'], glow: ['off', 'aqua', 'lime', 'amber', 'magenta', 'violet'], smoke: ['standard', 'aqua', 'lime', 'tangerine', 'rose', 'violet'],
  },
  stores: 'v1 LiveRoom, v2 Counts, v3 Boards, v4 Races',
};
const WHY = {
  wipe: 'every device is wiped on its next visit (RESET in game/src/reset.js)',
  save: 'nobody\'s save is read again (LOOP.SAVE_VERSION)',
  boards: 'the leaderboards start again (BOARD.REV)',
  races: 'the recorded races are put aside (VS.REV)',
  handling: 'the ghosts of players\' best runs are put aside (a car\'s revision, garage/roster.js carRev, or NEWPLAY.PADS.rev). Keep them instead: an old ghost replays on the handling it was driven with, as letgo does in loop/ghost.js',
  tracks: 'the bests and ghosts on a career track belong to another track (CAREER in game/src/loop/modes.js)',
  has: 'whoever owns or has won it loses it',
  stores: 'the leaderboards, the races or the counts are deleted (wrangler.jsonc)',
};

/* the same, as this tree has them */
export function now() {
  const conf = fs.readFileSync(at('../../wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  return {
    wipe: [RESET.GEN, RESET.MARK, RESET.PREFIX].join(' '), save: KEY, boards: BOARD.REV, races: VS.REV,
    handling: [...ROSTER.map(c => c.id + ' ' + carRev(c.id, EASY)), 'pads ' + NEWPLAY.PADS.rev, ...PROFILES.PRO_VARIANTS.map(v => v + ' ' + proVariant(v).rev)].join(', '),
    tracks: CAREER.map(c => [c.kind, c.seed, c.length, c.difficulty, c.laps || 1, c.style || '-'].join(' ')),
    has: { car: ROSTER.map(c => c.id), paint: PAINTS.map(p => p.id), rival: RIVALS.map(r => r.id + ' on ' + r.track), park: Object.keys(LOOP.PARK.COINS), ...Object.fromEntries(KINDS.map(k => [k, ITEMS[k].map(i => i.id)])) },
    stores: (conf.match(/\{\s*"tag"[^}]*\}/g) || []).map(t => (/"tag":\s*"(\w+)"/.exec(t) || [])[1] + ' ' + (/_classes":\s*\[\s*"(\w+)"/.exec(t) || [])[1]).join(', ') + (/deleted_classes|renamed_classes|transferred_classes/.test(conf) ? ', and a class taken away' : ''),
  };
}

/* is all of a in b, as it was? b may hold more */
function within(a, b, where, out) {
  if (a && typeof a === 'object' && !Array.isArray(a)) { for (const k of Object.keys(a)) within(a[k], b && typeof b === 'object' ? b[k] : undefined, where + '.' + k, out); return out; }
  if (JSON.stringify(a) !== JSON.stringify(b)) out.push(where.slice(1) + ' was ' + String(JSON.stringify(a)).slice(0, 60) + ', now ' + String(JSON.stringify(b)).slice(0, 60));
  return out;
}

/* every save kept from a live build: what of it does not load as it was */
export const saves = () => JSON.parse(fs.readFileSync(at('../game/test/start/saves.json'), 'utf8'));
export function loses(keys) {
  const store = new Map(Object.entries(keys)), s = createSave({ storage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, v); } } });
  const out = within(JSON.parse(keys[KEY] || '{"no save under this key":1}'), s.state, '', []);
  if (s.status.repaired) out.push(s.status.repaired + ' things in it were put right as it was read'); return out;
}

/* what an update to this tree would take from somebody: a list of words, empty when nothing */
export function problems(n = now(), held = HELD, kept = saves()) {
  const out = [], add = (k, text) => out.push(text + '\n    ' + WHY[k]);
  for (const k of ['wipe', 'save', 'boards', 'races', 'handling']) if (n[k] !== held[k]) add(k, k + ': players hold "' + held[k] + '", this tree has "' + n[k] + '"');
  held.tracks.forEach((t, i) => { if (n.tracks[i] !== t) add('tracks', 'career track ' + (i + 1) + ': players hold "' + t + '", this tree has "' + n.tracks[i] + '"'); });
  for (const [kind, ids] of Object.entries(held.has)) for (const id of ids) if (!(n.has[kind] || []).includes(id)) add('has', kind + ' "' + id + '" is gone');
  if (!n.stores.startsWith(held.stores) || /taken away/.test(n.stores)) add('stores', 'the stores: players\' things are in "' + held.stores + '", this tree has "' + n.stores + '"');
  for (const s of kept) for (const l of loses(s.keys)) out.push('a save left by ' + s.build + ' (' + s.made + '): ' + l + '\n    a player who last came then loses it');
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const bad = problems();
  if (bad.length) { console.error('AN UPDATE FROM THIS TREE TAKES SOMETHING FROM PLAYERS (tools/keep.js):\n  ' + bad.join('\n  ') + '\n"don\'t reset any player\'s progress from now on": only with the author\'s word at the time.'); process.exit(1); }
  console.log('keep: nobody loses anything to this update (' + HELD.tracks.length + ' tracks, ' + HELD.has.car.length + ' cars; ' + saves().map(x => x.build).join(', ') + ': what a player held then loads whole)');
}
