/* THE DAILY'S TRACKS, DRIVEN (9 December 2026; src/tracks/daily.js). In
   Node, the chapters round's scripted drivers (test/chapters/run.js: the
   careful driver and the drifter, in the starter) drive N days' dailies
   as they were (the plain mix) and as they are, and the readability
   check (test/visuals/occlusion.js) looks at each new one in every
   theme. Passes when every new daily is finished by both drivers, no more of
   them with a respawn than the plain mix's, and nothing occludes the
   road; reports drift points a second
   and wall contacts a kilometre on both sides. Node's Math is not
   Chromium's to the last bit, so this is a measure, not a record.
     node game/test/daily/drive.js [days] */
import { generateTrack, dailySeed } from '../../src/tracks/generate.js';
import { dailyTrack } from '../../src/tracks/daily.js';
import { driveRun } from '../chapters/run.js';
import { checkTrack, BUDGET } from '../visuals/occlusion.js';
import { THEMES, THEME_NAMES } from '../../src/env/themes.js';
import { lapsFor } from '../../src/loop/modes.js';

const DAYS = +process.argv[2] || 30;
let failed = 0;
const say = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };
const side = { before: [], now: [] }, bad = [], occl = [];
for (let i = 0; i < DAYS; i++) {
  const d = new Date(2026, 11, 9 + i), seed = dailySeed(d), kind = seed & 1 ? 'sprint' : 'circuit';
  const tracks = { before: generateTrack(seed, { kind, difficulty: 0.5 }), now: dailyTrack(seed, kind) };
  for (const k of ['before', 'now']) {
    const t = tracks[k], km = t.length * lapsFor(t) / 1000;
    const c = driveRun(t, 'careful'), f = driveRun(t, 'drifter');
    const row = { day: d.toDateString().slice(4, 10), kind, ok: c.finished && f.finished && c.respawns === 0 && f.respawns === 0, careful: { fin: c.finished, resp: c.respawns, contactsKm: +(c.contacts / km).toFixed(2), stars: c.stars }, drifter: { fin: f.finished, resp: f.respawns, contactsKm: +(f.contacts / km).toFixed(2), driftPerS: +(f.drift / Math.max(1, f.seconds)).toFixed(1), stars: f.stars } };
    side[k].push(row);
    if (k === 'now' && !row.ok) bad.push(row);
  }
  for (const name of THEME_NAMES) {   // the chapters round's rule (test/chapters/seeds.js)
    const r = checkTrack(tracks.now, THEMES[name]), f = [];
    if (r.inside > 0) f.push(r.inside + ' props inside the barriers');
    if (r.worstRise > BUDGET.ROAD_FLAT) f.push('terrain ' + r.worstRise.toFixed(3) + ' m above the road');
    if (r.blockedNear > 0 || r.blocked / r.lines > BUDGET.BLOCKED_SHARE) f.push('sight lines blocked (' + r.blockedNear + ' near, ' + (100 * r.blocked / r.lines).toFixed(1) + ' per cent)');
    if (f.length) occl.push(d.toDateString().slice(4, 10) + ' ' + name + ': ' + f.join(', '));
  }
}
const mean = (rows, f) => +(rows.reduce((a, r) => a + f(r), 0) / rows.length).toFixed(2);
for (const k of ['before', 'now']) {
  const r = side[k];
  console.log(k.padEnd(6), `finished clean by both ${r.filter(x => x.ok).length}/${r.length}; drifter: drift points a second ${mean(r, x => x.drifter.driftPerS)}, contacts a km ${mean(r, x => x.drifter.contactsKm)}, stars ${mean(r, x => x.drifter.stars)}; careful: contacts a km ${mean(r, x => x.careful.contactsKm)}, stars ${mean(r, x => x.careful.stars)}`);
}
const badBefore = side.before.filter(x => !x.ok).length;
say(side.now.every(x => x.careful.fin && x.drifter.fin) && bad.length <= badBefore, `every new daily of ${DAYS} is finished by both scripted drivers, and no more of them with a respawn than the plain mix's (${bad.length} against ${badBefore})` + (bad.length ? ': ' + bad.map(b => JSON.stringify(b)).join(' | ') : ''));
say(occl.length === 0, 'nothing occludes the road on any new daily, in every theme' + (occl.length ? ': ' + occl.slice(0, 6).join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
