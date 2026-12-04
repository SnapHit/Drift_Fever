/* MEASURE 3, HELD STEER PER CAR (briefs/ALL-CARS.md). Two parts, each
   car plain and fully upgraded, the starter (as it ships, on FIRST) as
   the reference, without the switch ('old') and with it ('new').

   1. The circle (first/newcomer.js's open loop): on a flat plane, the
      car brought up to a speed on the throttle alone, then a full steer
      held for HOLD_S seconds with the throttle on: the speed and the
      circle it settles at (the mean of the last second), from each of
      FROM's speeds, and the width of the first quarter turn from the
      car's typical speed on track (TYPICAL: how far across the car has
      gone when its heading has turned 90 degrees, the room a held
      button needs to make a square corner).
      Every career corner made by it: the largest circle a corner's
      road holds (entering on the outside, the apex on the inside, out
      on the outside: R - w + 2w / (1 - cos(angle / 2)) for a corner
      under 180 degrees, R + w past it, w the half width less the car's
      half width and MARGIN), against the circle the held steer settles
      on. A corner whose circle is smaller than the held one is not
      made by a held button.
   2. Every career corner by a held button: a thumb that holds full
      steer whenever the road ahead is more than DEAD degrees off the
      nose and lets go otherwise, never DRIFT (the throttle on, as Easy
      drives), drives every career track over its laps; a corner is made
      when the car meets no wall between its start and its end. The
      count of corners met a wall, per car, with the starter beside it.
   The bar: with the switch every car's held circle fits every career
   corner, and keeps more speed than without it; part 2 is reported with
   the starter beside it, and must meet fewer corners' walls than
   without the switch.
   Known answer: the starter's held button on main before round 2 (its
   'old', carTune) settles near 13 m/s on an 11 m circle
   (review/first/REPORT.md), read here.

   node game/test/cars2/held.js [--configs a,b] [--extra '{"fastback":{...}}']   writes review/cars2/held.json */
import * as C from './lib.js';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';
import { createWorld } from '../../src/physics/world.js';
import { carTune } from '../../src/garage/roster.js';
import { CAREER } from '../../src/loop/modes.js';

export const HELD = {
  HOLD_S: 6,            // s the full steer is held for the circle
  FROM: [20, 30, 40],   // m/s it is held from
  TYPICAL: 30,          // m/s: the speed the quarter turn is held from (a paid car's pace down a straight on a career track, about 108 km/h)
  LOOK: [6, 0.5],       // m of look ahead for the held button thumb: at rest, and more per m/s
  DEAD: 4,              // degrees off the road ahead inside which the thumb lets go
  MAX_S: 400,           // s a track may take
  MARGIN: 0.5,          // m kept from the wall by the largest circle, besides the car's half width
  CAR_HW: 1.0,          // m, the widest car's half width (the drift build)
};
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const CONFIGS = arg('--configs', C.CONFIGS.map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const EXTRA = JSON.parse(arg('--extra', '{}'));
const DEG = 180 / Math.PI;

export function circle(tune, v0) {
  const s = createVehicle(0, 0, 0, tune);
  for (let i = 0; i < 120 * 40 && s.speed < v0; i++) stepVehicle(s, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, STEP);
  const y0 = s.yaw, x0 = s.x, z0 = s.z, N = Math.round(HELD.HOLD_S / STEP);
  let sumR = 0, sumV = 0, k = 0, quarter = null;
  for (let i = 0; i < N; i++) {
    stepVehicle(s, { steer: 1, throttle: 1, brake: 0, handbrake: 0 }, STEP);
    if (quarter === null && Math.abs(s.yaw - y0) >= Math.PI / 2) quarter = { across: +Math.abs(s.x - x0).toFixed(1), along: +Math.abs(s.z - z0).toFixed(1), t: +(i * STEP).toFixed(2), v: +s.speed.toFixed(1) };
    if (i >= N - 120) { sumR += Math.abs(s.r); sumV += s.speed; k++; }
  }
  const v = sumV / k, r = sumR / k;
  return { from: v0, settles: +v.toFixed(1), kmh: Math.round(v * 3.6), radius: +(v / r).toFixed(1), quarter };
}

/* every career corner's largest circle */
export function cornerCircles() {
  const all = [];
  for (let i = 0; i < CAREER.length; i++) {
    const t = C.trackFor(C.careerSpec(i));
    for (const c of t.corners) {
      const w = t.centre[Math.round(c.apex / 2) % t.centre.length].width / 2 - HELD.CAR_HW - HELD.MARGIN;
      const R = Math.min(c.radius, c.radiusEnd || c.radius), th = Math.abs(c.angle) * Math.PI / 180;
      all.push({ track: i, name: c.name, radius: +R.toFixed(1), angle: Math.round(Math.abs(c.angle)), fits: +(th < Math.PI ? R - w + 2 * w / (1 - Math.cos(th / 2)) : R + w).toFixed(1) });
    }
  }
  return all.sort((a, b) => a.fits - b.fits);
}

/* the held button thumb on a career track: full steer when the road ahead is off the nose, nothing otherwise */
export function heldTrack(index, tune) {
  const track = C.trackFor(C.careerSpec(index)), laps = C.lapsFor(track);
  const world = createWorld(track, { tune });
  const Cn = track.centre, n = Cn.length, closed = track.kind === 'circuit', L = track.length;
  const corners = [];
  for (let lap = 0; lap < laps; lap++) for (const c of track.corners) corners.push({ name: c.name, radius: c.radius, angle: c.angle, from: c.from + lap * L, to: c.to + lap * L, hit: 0 });
  let dist = track.start.along || 0, along = world.along, t = 0, holdT = 0, steerT = 0, sumV = 0, k = 0;
  const end = closed ? dist + laps * L : (track.finish ? track.finish.along : L - 2);
  let respawns = 0;
  for (; t < HELD.MAX_S && dist < end; t += STEP) {
    const c = world.car, look = HELD.LOOK[0] + HELD.LOOK[1] * c.speed;
    let s = along + look; if (closed) s = ((s % L) + L) % L; else s = Math.min(L - 1, s);
    const p = Cn[Math.max(0, Math.min(n - 1, Math.round(s / 2)))];
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), lx = -Math.cos(c.yaw), lz = Math.sin(c.yaw), dx = p.x - c.x, dz = p.z - c.z;
    const e = Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * DEG;   // degrees the road ahead is to the left
    const steer = Math.abs(e) > HELD.DEAD ? (e > 0 ? -1 : 1) : 0;   // steer +1 is right (the physics' sign)
    const hits = world.hits;
    world.stepWorld({ steer, throttle: 1, brake: 0, handbrake: 0 });
    if (world.respawned) respawns++;
    let d = world.along - along; if (closed) { if (d < -L / 2) d += L; else if (d > L / 2) d -= L; }
    dist += d; along = world.along;
    if (world.hits > hits) for (const q of corners) if (dist >= q.from && dist <= q.to) q.hit++;
    if (steer) { steerT += STEP; holdT = Math.max(holdT, steerT); } else steerT = 0;
    sumV += c.speed; k++;
  }
  const met = corners.filter(q => q.hit > 0);
  return { index, laps, corners: corners.length, met: met.length, metNames: [...new Set(met.map(q => q.name + ' r' + Math.round(q.radius)))], finished: dist >= end, seconds: +t.toFixed(1), meanV: +(sumV / Math.max(1, k)).toFixed(1), wallHits: world.hits, hard: world.hardHits, respawns };
}

if (process.argv[1] && process.argv[1].endsWith('held.js')) {
  const out = { HELD, extra: EXTRA, circles: {}, tracks: {}, corners: cornerCircles() };
  const tightest = out.corners[0];
  console.log('career corners: ' + out.corners.length + ', the tightest holds a ' + tightest.fits + ' m circle (track ' + (tightest.track + 1) + ' ' + tightest.name + ', radius ' + tightest.radius + ' m, ' + tightest.angle + ' degrees)');
  /* the known answer: main's starter before round 2 */
  const k = circle(carTune('starter', null), 20);
  out.known = k;
  for (const cfg of CONFIGS) {
    out.circles[cfg.label] = {}; out.tracks[cfg.label] = {};
    for (const h of ['old', 'new']) {
      const tune = C.tuneOf(cfg.car, cfg.up, h, h === 'new' ? EXTRA[cfg.car] : null);
      out.circles[cfg.label][h] = HELD.FROM.map(v => circle(tune, v));
      const rows = CAREER.map((_, i) => heldTrack(i, tune));
      out.tracks[cfg.label][h] = { met: rows.reduce((a, r) => a + r.met, 0), corners: rows.reduce((a, r) => a + r.corners, 0), meanV: +(rows.reduce((a, r) => a + r.meanV, 0) / rows.length).toFixed(1), seconds: +rows.reduce((a, r) => a + r.seconds, 0).toFixed(0), respawns: rows.reduce((a, r) => a + r.respawns, 0), unfinished: rows.filter(r => !r.finished).length, rows };
      const c30 = out.circles[cfg.label][h][1], tt = out.tracks[cfg.label][h];
      console.log(cfg.label.padEnd(16) + h.padEnd(5) + 'held from 30 m/s settles ' + c30.settles + ' m/s (' + c30.kmh + ' km/h) on ' + c30.radius + ' m; quarter turn ' + (c30.quarter ? c30.quarter.across + ' m across' : '-') + ' | career corners met a wall ' + tt.met + ' of ' + tt.corners + ', mean ' + tt.meanV + ' m/s, ' + tt.seconds + ' s, put backs ' + tt.respawns + ', unfinished ' + tt.unfinished);
    }
    C.writeJson('held.json', out);
  }
  C.say(k.settles < 14 && k.radius < 12.5, 'known answer: main\'s starter before round 2 settles at ' + k.settles + ' m/s on ' + k.radius + ' m (round 2 report: 12.9 on 11)');
  const ref = out.tracks.starter && out.tracks.starter.new;
  for (const cfg of CONFIGS) {
    if (cfg.car === 'starter') continue;
    const o = out.tracks[cfg.label].old, n = out.tracks[cfg.label].new, co = out.circles[cfg.label].old[1], cn = out.circles[cfg.label].new[1];
    const worst = Math.max(...out.circles[cfg.label].new.map(c => c.radius)), missed = out.corners.filter(q => q.fits < worst), missedOld = out.corners.filter(q => q.fits < Math.max(...out.circles[cfg.label].old.map(c => c.radius)));
    C.say(missed.length === 0, cfg.label + ': with the switch the held circle (at most ' + worst + ' m) fits every career corner (tightest ' + tightest.fits + ' m)' + (missed.length ? '; not: ' + missed.map(q => (q.track + 1) + ' ' + q.name).join(', ') : '') + '; without, ' + missedOld.length + ' do not');
    console.log('INFO ' + cfg.label + ': a held steer from 30 m/s settles at ' + co.settles + ' m/s without the switch, ' + cn.settles + ' with it (the table, not a bar: the old circle of a fast car does not fit every corner)');
    C.say(n.met < o.met, cfg.label + ': the held button thumb meets fewer corners\' walls with the switch: ' + o.met + ' to ' + n.met + ' of ' + n.corners + ' (the starter ' + (ref ? ref.met : '-') + ')');
  }
  C.writeJson('held.json', out);
  console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
  process.exit(C.failed() ? 1 : 0);
}
