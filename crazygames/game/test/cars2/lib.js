/* SHARED BY THE ALL CARS PROBES (briefs/ALL-CARS.md). In Node every
   switch is off, so the handlings are reached directly:

   CARS, FULL, CONFIGS   the four paid cars, fully upgraded, and every car
                         and upgrade the measures run (the starter, plain,
                         as the reference)
   tuneOf(car, up, h)    the pair the physics reads for the player's car:
                         h 'old' (main's, carTune: Easy as it ships for a
                         paid car, and the slider's too, whose part steer
                         bleeds nothing without the held turn), 'new'
                         (round 2's handling on Easy: physics/profile.js
                         roundTwoTune, as handlingFor builds it with
                         ?cars=2) or 'pads' (that with the slider and the
                         pedals' profile over it, NEWPLAY.PADS, as a phone
                         drives it). The starter is on FIRST in all three,
                         as it ships ('old' is then main's starter too)
   recordRival(def)      a rival's race driven once and kept, step by step,
                         to be raced again without driving him (he reads
                         only his own world, so his run is the same
                         whatever the player does)
   race(def, tune, drive, rec)   the strong driver (the look-ahead driver
                         with a player's hands, seeing him and keeping
                         clear, ladder3/ruler.js strongRace) racing him:
                         driftrace/race.js's per step code with the
                         player's tune handed in
   solo(index, tune, drive)      the same driver alone on a career track
                         over the career's laps, its solo score
   candidates(index, fitted)  the drivings the strong driver tries on a
                         track: the driver's own and the three scripted
                         players' own; with fitted, also those searched for
                         this track (PLAYERS.AT) and every rival's
   writeJson, say, failed, dir (review/cars2/) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createScoring } from '../../src/scoring/drift.js';
import { createProgress } from '../../src/loop/progress.js';
import { createRace } from '../../src/scoring/race.js';
import { createTandem } from '../../src/scoring/tandem.js';
import { createLead } from '../../src/scoring/lead.js';
import { createRival, gridStart } from '../../src/rivals/rival.js';
import { createRivalDriver, RIVAL_DRIVE } from '../../src/rivals/driver.js';
import { PLAYERS } from '../../src/rivals/players.js';
import { RIVALS } from '../../src/rivals/roster.js';
import { carTune, carBox } from '../../src/garage/roster.js';
import { roundTwoTune, layer } from '../../src/physics/profile.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec, battleLaps, lapsFor } from '../../src/loop/modes.js';
import { TUNE, NEWPLAY } from '../../src/tune.js';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..', '..', '..');   // crazygames/
export const dir = path.join(root, 'review', 'cars2');
fs.mkdirSync(dir, { recursive: true });
let fails = 0;
export const say = (pass, text) => { if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + text); return pass; };
export const failed = () => fails;
export function writeJson(name, data) { const f = path.isAbsolute(name) ? name : path.join(dir, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(data, null, 1)); }

export const CARS = ['hatch', 'tourer', 'fastback', 'driftbuild'];
export const FULL = { power: 3, grip: 3, steer: 3 };
export const CONFIGS = [{ car: 'starter', up: null, label: 'starter' }].concat(...CARS.map(car => [{ car, up: null, label: car }, { car, up: FULL, label: car + ' full' }]));
export const configByLabel = l => CONFIGS.find(c => c.label === l);

/* extra: numbers layered over the new handling, { VEHICLE, ASSIST, SCALE } (the measures' trials and known answers) */
export function tuneOf(car, up, h, extra) {
  if (car === 'starter' || h !== 'old') {
    let t = roundTwoTune(car, up);
    if (extra) t = layer(t, extra);
    return h === 'pads' ? layer(t, NEWPLAY.PADS) : t;
  }
  return carTune(car, up);
}

const q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: Math.round(r.brake * 100) / 100, handbrake: r.handbrake ? 1 : 0 });
const handsOk = inp => inp.throttle === 1 && inp.brake === 0;

/* ---- a rival's race, driven once and kept ---- */
const CAR_KEYS = ['x', 'y', 'z', 'yaw', 'wvx', 'wvz', 'r', 'speed', 'vx', 'vy', 'slip', 'drifting', 'layer'];
export function recordRival(def, opts) {
  const track = trackFor(careerSpec(def.track)), laps = battleLaps(track, def);
  const rival = createRival(track, def, laps, opts);
  const frames = [];
  const snap = () => { const c = rival.world.car, o = {}; for (const k of CAR_KEYS) o[k] = c[k]; return { car: o, solid: rival.solid(), dist: rival.runDistance(), sliding: rival.state.sliding, finished: rival.state.finished, progress: Object.assign({}, rival.progress.state) }; };
  for (let k = 0; k < 120 * 600 && !rival.state.done; k++) { rival.step(); frames.push(snap()); if (rival.state.finished && frames.length > 1 && frames[frames.length - 2].finished && !rival.solid()) break; }
  return { def, track, laps, frames, total: rival.scoring.state.total, points: rival.points(), seconds: rival.state.finishTime, box: rival.box, hash: rival.hash() };
}
/* the kept rival, stepped: what the race, the tandem, the lead and the strong driver's eyes read of him */
function replayRival(rec) {
  let i = -1;
  const last = () => rec.frames[Math.min(i, rec.frames.length - 1)];
  const world = { get car() { return i < 0 ? rec.frames[0].car : last().car; } };
  const R = {
    def: rec.def, box: rec.box, world,
    state: { get sliding() { return i >= 0 && last().sliding; }, get finished() { return i >= 0 && last().finished; }, finishTime: rec.seconds, overruled: 0 },
    get progress() { return { state: i < 0 ? rec.frames[0].progress : last().progress }; },
    step() { i++; },
    solid: () => i < 0 ? true : last().solid,
    runDistance: () => (i < 0 ? rec.frames[0].dist : last().dist),
    body() { if (!R.solid()) return null; const c = world.car; return { x: c.x, z: c.z, yaw: c.yaw, hl: rec.box.halfLength, hw: rec.box.halfWidth, wvx: c.wvx, wvz: c.wvz, r: c.r }; },
  };
  return R;
}

/* ---- the strong driver racing a rival (driftrace/race.js runRace's per step code, the player's tune handed in) ---- */
export function race(def, tune, drive, rec, opts) {
  const o = opts || {};
  rec = rec || recordRival(def);
  const track = rec.track, laps = rec.laps;
  const start = gridStart(track, -(def.side || 1));
  const world = createWorld(Object.assign({}, track, { start }), { tune });
  const scoring = createScoring(), progress = createProgress(track, laps), rc = createRace(track, laps, scoring), tandem = createTandem(), lead = createLead(track, laps);
  const rival = replayRival(rec);
  world.obstacle = () => rival.body();
  const drv = createRivalDriver(track, drive, { HANDS: 1 }, null, null, () => (rival.solid() ? rival.world.car : null));
  let dist = track.start.along || 0, along = world.along, t = 0, handsBroken = 0, respawns = 0;
  const L = track.length, limit = Math.round((o.maxSeconds || 300) / STEP);
  let finished = false;
  for (let i = 0; i < limit; i++) {
    const inp = q(drv.input(world));
    if (!handsOk(inp)) handsBroken++;
    rival.step();
    world.stepWorld(inp);
    if (world.respawned) respawns++;
    let d = world.along - along; if (track.kind === 'circuit') { if (d < -L / 2) d += L; else if (d > L / 2) d -= L; }
    dist += d; along = world.along;
    const S = TUNE.SCORING, c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
    tandem.step(world, rival, dist, ang >= S.MIN_ANGLE && c.speed >= S.MIN_SPEED && c.vx > 0);
    scoring.step(world, STEP, tandem.state);
    progress.step(world);
    rc.step(world, progress.state);
    lead.step(progress.state, rival.progress.state, dist, rival.runDistance());
    t += STEP;
    if (progress.state.finished) { scoring.bank(); rc.finish(t); finished = true; break; }
  }
  /* the rival on to his line, the gates still stepped */
  for (let k = 0; !rival.state.finished && k < 120 * 600; k++) { rival.step(); lead.step(progress.state, rival.progress.state, dist, rival.runDistance()); }
  const s = scoring.state, LS = lead.state;
  const rivalOwn = rec.points;   // his own score with his drift at his share (rivals/rival.js points), as main.js finishBattle counts him
  /* first home, the player is also paid for every second he was clear (main.js finishBattle, TANDEM.MARGIN_SHARE) */
  const clear = finished && LS.owner[LS.gates - 1] === 'player' ? Math.max(0, rec.seconds - t) : 0, clearPts = lead.margin(clear);
  const total = s.total + LS.player.total + clearPts, rtotal = rivalOwn + LS.rival.total;
  return { finished, seconds: +t.toFixed(2), rivalSeconds: +rec.seconds.toFixed(2), total, rival: rtotal, won: finished && total >= rtotal, margin: total - rtotal,
    parts: { drift: s.drift - s.tandem, clean: s.clean, pace: s.pace, leads: LS.player.lead, line: LS.player.line, close: s.tandem, clear: clearPts },
    wallHits: world.hits - world.bodyHits, hard: world.hardHits - world.bodyHardHits, bodyHits: world.bodyHits, respawns, handsBroken };
}

/* ---- the strong driver alone on a career track, the career's laps, from the track's own start ---- */
export function solo(index, tune, drive, opts) {
  const o = opts || {};
  const track = trackFor(careerSpec(index)), laps = o.laps || lapsFor(track);
  const world = createWorld(track, { tune });
  const scoring = createScoring(), progress = createProgress(track, laps), rc = createRace(track, laps, scoring);
  const drv = createRivalDriver(track, drive, { HANDS: 1 });
  let t = 0, respawns = 0, handsBroken = 0, finished = false;
  const limit = Math.round((o.maxSeconds || 300) / STEP);
  for (let i = 0; i < limit; i++) {
    const inp = q(drv.input(world));
    if (!handsOk(inp)) handsBroken++;
    world.stepWorld(inp);
    if (world.respawned) respawns++;
    scoring.step(world, STEP);
    progress.step(world);
    rc.step(world, progress.state);
    t += STEP;
    if (progress.state.finished) { scoring.bank(); rc.finish(t); finished = true; break; }
  }
  const s = scoring.state;
  return { finished, seconds: +t.toFixed(2), total: s.total, drift: s.drift, clean: s.clean, pace: s.pace, wallHits: world.hits, hard: world.hardHits, respawns, handsBroken };
}

/* ---- the drivings the strong driver tries on a track: the driver's own, the three scripted players' own and those searched for this track (PLAYERS.AT), and every rival's (the strongest drivings the game has, each searched on its own track) ---- */
export function candidates(index, fitted) {
  const out = [{ name: 'default', drive: {} }];
  for (const kind of ['slide', 'mixed', 'grip']) out.push({ name: kind, drive: PLAYERS[kind].drive });
  if (!fitted) return out;   // the generic four: the fitted ones below were each searched for one track on main's handling, so they favour it (expert.js)
  for (const key of Object.keys(PLAYERS.AT)) if (key.split(':')[0] === String(index)) for (const kind of ['slide', 'mixed', 'grip']) if (PLAYERS.AT[key][kind]) out.push({ name: kind + '@' + key, drive: Object.assign({}, PLAYERS[kind].drive, PLAYERS.AT[key][kind]) });
  for (const r of RIVALS) out.push({ name: 'rival ' + r.name, drive: r.drive || {} });
  return out;
}
/* a run's mark for "his best": a finished run with no respawn and a player's hands, else nothing */
export const clean = r => r.finished && !r.respawns && !r.handsBroken;
export { RIVALS, RIVAL_DRIVE, trackFor, careerSpec, lapsFor, STEP, TUNE, carBox };
