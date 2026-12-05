/* THE PHYSICS WORLD: one car, the walls, the cones, where the car is
   along the track. Steps at a fixed rate from a single input record and
   is deterministic for a given input stream. Nothing here draws.

   Walls are flattened into segments with an inward normal. A body point
   (a corner or a side midpoint of the car) that is less than WALL_HALF
   inside a segment's line is pushed back and takes an impulse. A hit
   harder than SCORING.HARD_HIT along the normal is a hard hit: the
   scoring loses the chain and the car keeps only HIT_SPEED_KEEP of its
   speed. Cones are knocked and roll away, for the look of it and the
   near miss bonus; they are part of the run's state so a replay knocks
   the same cones. */
import { TUNE, TANDEM } from '../tune.js';
import { createVehicle, stepVehicle, applyImpact, bodyPoints, vehicleHash, STEP } from './vehicle.js';

const WALL_HALF = 0.25;        // m, half the wall's thickness
const TUNNEL_GUARD = 2.5;      // m, a point this far behind a wall is still pushed back in
const WALL_RESTITUTION = 0.12;
const WALL_FRICTION = 0.5;
const HIT_MIN = 0.8;           // m/s along the normal before a contact counts as a hit
const CONE_RADIUS = 0.3;
const CONE_DRAG = 2.5;         // per second
const OFF_TRACK = 6;           // m past the half width is a respawn

export { STEP };

/* opts.tune: the car's handling (see vehicle.js), or nothing for the
   starter. opts.locate, for the measurements only: 'flat' searches in
   x and z alone when a full search is made (as the world did before
   tracks could cross), 'nearest' takes the nearest sample in x and z
   on every step, which is what the brief calls the old rule. */
export function createWorld(ground, opts) {
  const tune = (opts && opts.tune) || null;
  const locateMode = (opts && opts.locate) || '3d';
  const segs = [];
  for (const wall of ground.walls) {
    const p = wall.points;
    for (let i = 0; i + 1 < p.length; i++) {
      const dx = p[i + 1].x - p[i].x, dz = p[i + 1].z - p[i].z;
      const len = Math.hypot(dx, dz);
      if (len < 1e-6) continue;
      const ux = dx / len, uz = dz / len;
      // inward: right of the direction for a left wall, left for a right wall
      const nx = wall.side === 'left' ? -uz : uz;
      const nz = wall.side === 'left' ? ux : -ux;
      segs.push({ ax: p[i].x, az: p[i].z, ay: p[i].y || 0, by: p[i + 1].y || 0, ux, uz, len, nx, nz, kind: wall.kind, side: wall.side, index: i, wall });
    }
  }
  // a coarse grid over the segments so a step tests a handful, not all
  const CELL = 16;
  const b = ground.bounds;
  const cols = Math.max(1, Math.ceil((b.maxX - b.minX) / CELL) + 2), rows = Math.max(1, Math.ceil((b.maxZ - b.minZ) / CELL) + 2);
  const grid = new Array(cols * rows);
  for (let i = 0; i < grid.length; i++) grid[i] = [];
  const cellX = x => Math.min(cols - 1, Math.max(0, Math.floor((x - b.minX) / CELL) + 1));
  const cellZ = z => Math.min(rows - 1, Math.max(0, Math.floor((z - b.minZ) / CELL) + 1));
  const cellOf = (x, z) => cellZ(z) * cols + cellX(x);
  for (const s of segs) {
    const x0 = Math.min(s.ax, s.ax + s.ux * s.len) - 1, x1 = Math.max(s.ax, s.ax + s.ux * s.len) + 1;
    const z0 = Math.min(s.az, s.az + s.uz * s.len) - 1, z1 = Math.max(s.az, s.az + s.uz * s.len) + 1;
    for (let cx = cellX(x0); cx <= cellX(x1); cx++) for (let cz = cellZ(z0); cz <= cellZ(z1); cz++) grid[cz * cols + cx].push(s);
  }

  const car = createVehicle(ground.start.x, ground.start.z, ground.start.yaw, tune);
  car.y = ground.start.y || 0;
  const cones = ground.cones.map(c => ({ x0: c.x, z0: c.z, x: c.x, z: c.z, vx: 0, vz: 0, knocked: 0, tilt: 0, tiltX: 0, tiltZ: 0 }));
  const pts = new Float64Array(12);
  const surf = { gx: 0, gz: 0, kv: 0, bank: 0 };     // the road's slope under the car, handed to the vehicle
  const world = {
    ground, car, cones, segs, tune, step: 0, time: 0,
    along: 0, lateral: 0, centreIndex: 0,   // where the car is along the track, and how far left of the centre
    layer: 0,                               // the layer of the car's sample: 1 on a bridge and its ramps
    surface: { y: 0, bank: 0, grade: 0, roll: 0, pitch: 0 },   // the road under the car: height, roll, slope along, and the body's tilt
    hit: null,                              // this step's hit, if any: { speed, hard, kind, x, z, wy (the wall's height there) }
    respawned: false, recovered: false, stuckT: 0, revT: 0, lastTouch: -1, wallNx: 0, wallNz: 0, touching: false, hits: 0, hardHits: 0, conesKnocked: 0, nearest: Infinity, nearestClip: null,
    stepWorld, reset, hash, locate, clipDistance,
    /* another car the player's cannot drive through (briefs/RIVALS.md):
       null, or a function returning that car's body this step ({ x, z,
       yaw, hl, hw, wvx, wvz, r }) or null when it is not solid. It is
       never moved: the contact acts on this world's car alone. With no
       obstacle nothing here runs, so a run with no rival is exactly as
       before. */
    obstacle: null, bodyTouching: false, bodyHits: 0, bodyHardHits: 0, bodyDepth: 0, passThrough: false,
  };

  function reset() {
    const c = createVehicle(ground.start.x, ground.start.z, ground.start.yaw, tune);
    Object.assign(car, c);
    car.y = ground.start.y || 0;
    for (const k of cones) { k.x = k.x0; k.z = k.z0; k.vx = 0; k.vz = 0; k.knocked = 0; k.tilt = 0; k.tiltX = 0; k.tiltZ = 0; }
    world.step = 0; world.time = 0; world.hit = null; world.touching = false; world.stuckT = 0; world.revT = 0; world.lastTouch = -1; world.recovered = false; world.hits = 0; world.hardHits = 0; world.conesKnocked = 0; world.respawned = false;
    world.centreIndex = 0; world.along = 0; world.lateral = 0; world.nearest = Infinity;
    world.bodyTouching = false; world.bodyHits = 0; world.bodyHardHits = 0; world.bodyDepth = 0; world.passThrough = false;
    locate(true);
  }

  /* Nearest centre sample, incrementally along the track; a full search
     when asked or lost, in three dimensions so a crossover's other pass
     is far away. Then the road under the car. */
  function locate(full) {
    const C = ground.centre, n = C.length;
    if (!n) return;
    let best = world.centreIndex, bd = Infinity;
    const flat = locateMode !== '3d';
    const d2 = i => { const c = C[((i % n) + n) % n]; const dy = flat ? 0 : (c.y || 0) - car.y; return (c.x - car.x) ** 2 + (c.z - car.z) ** 2 + dy * dy; };
    if (full || locateMode === 'nearest') { for (let i = 0; i < n; i++) { const d = d2(i); if (d < bd) { bd = d; best = i; } } }
    else {
      bd = d2(best);
      for (let k = 1; k <= 6; k++) { const d = d2(best + k); if (d < bd) { bd = d; best = ((best + k) % n + n) % n; } }
      for (let k = 1; k <= 6; k++) { const d = d2(best - k); if (d < bd) { bd = d; best = ((best - k) % n + n) % n; } }
      if (bd > 400) { for (let i = 0; i < n; i++) { const d = d2(i); if (d < bd) { bd = d; best = i; } } }
    }
    world.centreIndex = best;
    const c = C[best];
    const lx = -Math.cos(c.heading), lz = Math.sin(c.heading);
    const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading);
    world.lateral = (car.x - c.x) * lx + (car.z - c.z) * lz;
    const off = (car.x - c.x) * fx + (car.z - c.z) * fz;
    world.along = best * 2 + off;
    world.halfWidth = c.width / 2;
    world.layer = c.layer || 0;
    /* the road under the car: height and bank between this sample and
       the next one the car is towards, the slope along from the same
       pair, and the vertical curvature from the three around */
    const closed = ground.kind === 'circuit';
    const wrap = i => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    const dir = off >= 0 ? 1 : -1;
    const j = wrap(best + dir);
    const t = j === best ? 0 : Math.min(1, Math.abs(off) / 2);
    const cy = c.y || 0, jy = C[j].y || 0;
    const bank = c.bank + ((C[j].bank || 0) - c.bank) * t;
    const grade = j === best ? 0 : (jy - cy) / 2 * dir;
    const tb = Math.tan(bank);
    const ya = wrap(best + 1), yb = wrap(best - 1);
    const kv = ya === best || yb === best ? 0 : ((C[ya].y || 0) - 2 * cy + (C[yb].y || 0)) / 4;
    car.y = cy + (jy - cy) * t - world.lateral * tb;
    /* the road's gradient in world: grade along, falling to the left by the bank */
    surf.gx = grade * fx - tb * lx; surf.gz = grade * fz - tb * lz; surf.bank = bank;
    /* the vertical curvature the car meets: along the road's own line (the
       car travels near enough along it) */
    surf.kv = kv;
    car.surf = surf;
    /* the body's tilt on the road, about its own axes, for drawing: pitch
       nose up when climbing, roll the left side down when the road falls
       to its left */
    const cfx = -Math.sin(car.yaw), cfz = -Math.cos(car.yaw), clx = -Math.cos(car.yaw), clz = Math.sin(car.yaw);
    car.pitch = Math.atan(surf.gx * cfx + surf.gz * cfz);
    car.roll = Math.atan(-(surf.gx * clx + surf.gz * clz));
    car.layer = world.layer;
    world.surface.y = car.y; world.surface.bank = bank; world.surface.grade = grade; world.surface.roll = car.roll; world.surface.pitch = car.pitch;
  }

  /* Distance from the car's nearest body point to the nearest wall that
     is inside a clipping zone at the car's position; Infinity if none. */
  function clipDistance() {
    if (!ground.clips.length) return Infinity;
    const s = world.along;
    let best = Infinity, which = null;
    for (const clip of ground.clips) {
      if (s < clip.from || s > clip.to) continue;
      const wall = ground.walls.find(w => w.side === clip.side);
      if (!wall) continue;
      const i0 = Math.max(0, Math.floor(clip.from / 2) - 1), i1 = Math.min(wall.points.length - 2, Math.ceil(clip.to / 2) + 1);
      for (let i = i0; i <= i1; i++) {
        const p = wall.points[i], q = wall.points[i + 1];
        for (let k = 0; k < 6; k++) { const d = pointSegment(pts[k * 2], pts[k * 2 + 1], p.x, p.z, q.x, q.z); if (d < best) { best = d; which = clip; } }
      }
    }
    world.nearestClip = which;
    return best;
  }

  function pointSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }

  function collideWalls() {
    const S = TUNE.SCORING;
    const layerH = TUNE.BANK.LAYER_HEIGHT;
    let worst = null, contact = false;
    const sp0 = Math.hypot(car.wvx, car.wvz);   // the speed the car met the wall with, for the kind wall below
    for (let pass = 0; pass < 2; pass++) {
      bodyPoints(car, pts);
      let any = false;
      for (let k = 0; k < 6; k++) {
        const px = pts[k * 2], pz = pts[k * 2 + 1];
        const cell = grid[cellOf(px, pz)];
        for (let j = 0; j < cell.length; j++) {
          const s = cell[j];
          const rx = px - s.ax, rz = pz - s.az;
          const t = rx * s.ux + rz * s.uz;
          if (t < -0.3 || t > s.len + 0.3) continue;
          const d = rx * s.nx + rz * s.nz;          // signed distance inward of the wall line
          if (d >= WALL_HALF || d < -TUNNEL_GUARD) continue;
          /* a wall on another layer: the bridge's barriers over a car beneath, the road's under a car on the bridge */
          const wy = s.ay + (s.by - s.ay) * (t < 0 ? 0 : t > s.len ? 1 : t / s.len);
          if (wy - car.y > layerH || car.y - wy > layerH) continue;
          const depth = WALL_HALF - d;
          car.x += s.nx * depth; car.z += s.nz * depth;
          const removed = applyImpact(car, px, pz, s.nx, s.nz, WALL_RESTITUTION, WALL_FRICTION);
          any = true; contact = true; world.wallNx = s.nx; world.wallNz = s.nz;
          if (removed > 0 && (!worst || removed > worst.speed)) worst = { speed: removed, kind: s.kind, nx: s.nx, nz: s.nz, x: px, z: pz, wy, hard: removed >= S.HARD_HIT };
          bodyPoints(car, pts);
        }
      }
      if (!any) break;
    }
    if (contact) kindWall(sp0);
    /* A hit is a new contact, or a hard one at any time; a scrape along
       a wall is one contact however many steps it lasts. */
    if (worst && worst.speed >= HIT_MIN && (!world.touching || worst.hard)) {
      world.hits++;
      if (worst.hard) {
        world.hardHits++;
        car.wvx *= S.HIT_SPEED_KEEP; car.wvz *= S.HIT_SPEED_KEEP; car.r *= S.HIT_SPEED_KEEP;
      }
      world.hit = worst;
    }
    world.touching = contact;
  }

  /* THE KIND WALL (briefs/FIRST-MINUTE.md, the starter on ?first=2). A
     wall met nose first stopped the car dead (restitution 0.12), and with
     no reverse on Easy and no steering at a standstill it sat there until
     it was put back on the track 1.2 s later, the camera swinging after
     it. With WALL_KIND set, while the car touches a wall and its nose
     points into it by more than WALL_NOSE degrees, the nose is turned
     along the wall, the way down the road, at WALL_TURN (rad/s of yaw per
     radian off), and the car keeps at least WALL_KIND of the speed it met
     the wall with, along the wall. A hard hit is still a hard hit (the
     score reads the impulse, which comes before this) and still costs
     HIT_SPEED_KEEP after it. 0 in TUNE: this never runs for a car
     without it. */
  function kindWall(sp0) {
    const V = tune ? tune.VEHICLE : TUNE.VEHICLE;
    if (!(V.WALL_KIND > 0)) return;
    /* WALL_NO_DRIFT (5 December 2026): the travel is put along the wall at
       once and the nose follows over a third of a second, and in that time
       the slip read as a slide starting, which the drift controller then
       held: newcomers' spins at the kind wall. For this long after a touch
       a slip starts no drift (vehicle.js); BRAKE still does. On a track
       only: in the park it cut no spins and put a car back more often
       (game/test/cars2/newcomer.js, review/cars2/newcomer-wall*.json).
       0 in TUNE */
    if (V.WALL_NO_DRIFT > 0 && ground.centre.length) car.wallHold = V.WALL_NO_DRIFT;
    const nx = world.wallNx, nz = world.wallNz;
    let tx = -nz, tz = nx, dx, dz;
    /* the way down the road: the centre's heading there, or the car's travel in the car park */
    if (ground.centre.length) { const c = ground.centre[world.centreIndex]; dx = -Math.sin(c.heading); dz = -Math.cos(c.heading); }
    else { dx = car.wvx; dz = car.wvz; if (Math.hypot(dx, dz) < 0.1) { dx = -Math.sin(car.yaw); dz = -Math.cos(car.yaw); } }
    if (tx * dx + tz * dz < 0) { tx = -tx; tz = -tz; }
    /* the nose: how far it points into the wall, and the yaw that lies along it */
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    const into = -(fx * nx + fz * nz);
    if (into > Math.sin(V.WALL_NOSE * Math.PI / 180)) {
      let e = Math.atan2(-tx, -tz) - car.yaw;
      while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      car.r = e * V.WALL_TURN;
    }
    /* the speed: at least WALL_KIND of what it came in with, along the wall */
    const vt = car.wvx * tx + car.wvz * tz, want = V.WALL_KIND * sp0;
    if (vt < want) { car.wvx += tx * (want - vt); car.wvz += tz * (want - vt); }
  }

  /* THE OTHER CAR. Two boxes on the road's plane, separated along the
     axis of least overlap (the four edge normals of the two boxes): the
     player's car is moved out by that overlap and takes an impulse at
     the deepest corner, worked in the other car's frame (its velocity
     at that point taken away and given back), so a car standing still
     on his line is pushed on by him, not driven through. A contact
     harder than TANDEM.HARD_HIT along the normal is a hard one: the
     chain is banked (TANDEM.HIT_BANKS; the scoring reads world.hit) and the
     player keeps only HIT_SPEED_KEEP of his speed relative to the other
     car. Returns the hit, or null. */
  const bodyPts = new Float64Array(8), axes = new Float64Array(8);
  function corners(x, z, yaw, hl, hw, out) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), lx = -Math.cos(yaw), lz = Math.sin(yaw);
    out[0] = x + fx * hl + lx * hw; out[1] = z + fz * hl + lz * hw; out[2] = x + fx * hl - lx * hw; out[3] = z + fz * hl - lz * hw;
    out[4] = x - fx * hl - lx * hw; out[5] = z - fz * hl - lz * hw; out[6] = x - fx * hl + lx * hw; out[7] = z - fz * hl + lz * hw;
  }
  const mine = new Float64Array(8);
  function collideBody() {
    const o = world.obstacle();
    world.bodyDepth = 0;
    if (!o) { world.bodyTouching = false; world.passThrough = false; return null; }
    const T = TANDEM;
    const V = tune ? tune.VEHICLE : TUNE.VEHICLE;
    corners(car.x, car.z, car.yaw, V.HALF_LENGTH, V.HALF_WIDTH, mine);
    corners(o.x, o.z, o.yaw, o.hl, o.hw, bodyPts);
    axes[0] = -Math.sin(car.yaw); axes[1] = -Math.cos(car.yaw); axes[2] = -Math.cos(car.yaw); axes[3] = Math.sin(car.yaw);
    axes[4] = -Math.sin(o.yaw); axes[5] = -Math.cos(o.yaw); axes[6] = -Math.cos(o.yaw); axes[7] = Math.sin(o.yaw);
    let depth = Infinity, nx = 0, nz = 0;
    for (let a = 0; a < 4; a++) {
      const ax = axes[a * 2], az = axes[a * 2 + 1];
      let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
      for (let k = 0; k < 4; k++) { const p = mine[k * 2] * ax + mine[k * 2 + 1] * az; if (p < p0) p0 = p; if (p > p1) p1 = p; const q = bodyPts[k * 2] * ax + bodyPts[k * 2 + 1] * az; if (q < q0) q0 = q; if (q > q1) q1 = q; }
      const d = Math.min(p1 - q0, q1 - p0);
      if (d <= 0) { world.bodyTouching = false; world.passThrough = false; return null; }
      if (d < depth) { depth = d; const sgn = (p1 - q0) < (q1 - p0) ? -1 : 1; nx = ax * sgn; nz = az * sgn; }
    }
    world.bodyDepth = depth;
    if (world.passThrough) return null;   // held inside him by a wall: let through until apart
    /* out of him along n (n points from him to the player) */
    car.x += nx * depth; car.z += nz * depth;
    /* the contact point: the player's corner deepest towards him, or his deepest towards the player */
    let px = car.x, pz = car.z, best = Infinity;
    corners(car.x, car.z, car.yaw, V.HALF_LENGTH, V.HALF_WIDTH, mine);
    for (let k = 0; k < 4; k++) { const p = mine[k * 2] * nx + mine[k * 2 + 1] * nz; if (p < best) { best = p; px = mine[k * 2]; pz = mine[k * 2 + 1]; } }
    /* his velocity at that point, taken away and given back */
    const vrx = o.wvx + o.r * (pz - o.z), vrz = o.wvz - o.r * (px - o.x);
    car.wvx -= vrx; car.wvz -= vrz;
    const removed = applyImpact(car, px, pz, nx, nz, T.RESTITUTION, T.FRICTION);
    const hard = removed >= T.HARD_HIT;
    if (hard) { car.wvx *= T.HIT_SPEED_KEEP; car.wvz *= T.HIT_SPEED_KEEP; car.r *= T.HIT_SPEED_KEEP; }
    car.wvx += vrx; car.wvz += vrz;
    let hit = null;
    if (removed >= HIT_MIN && (!world.bodyTouching || hard)) {
      world.bodyHits++; world.hits++;
      if (hard) { world.bodyHardHits++; world.hardHits++; }
      hit = { speed: removed, kind: 'rival', nx, nz, x: px, z: pz, wy: car.y, hard };
    }
    world.bodyTouching = true;
    return hit;
  }
  /* after the walls: still this deep inside him means a wall holds the player there */
  function pinned() {
    const o = world.obstacle();
    if (!o) return;
    const V = tune ? tune.VEHICLE : TUNE.VEHICLE;
    corners(car.x, car.z, car.yaw, V.HALF_LENGTH, V.HALF_WIDTH, mine);
    corners(o.x, o.z, o.yaw, o.hl, o.hw, bodyPts);
    let depth = Infinity;
    for (let a = 0; a < 4; a++) {
      const ax = a < 2 ? (a === 0 ? -Math.sin(car.yaw) : -Math.cos(car.yaw)) : (a === 2 ? -Math.sin(o.yaw) : -Math.cos(o.yaw));
      const az = a < 2 ? (a === 0 ? -Math.cos(car.yaw) : Math.sin(car.yaw)) : (a === 2 ? -Math.cos(o.yaw) : Math.sin(o.yaw));
      let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
      for (let k = 0; k < 4; k++) { const p = mine[k * 2] * ax + mine[k * 2 + 1] * az; if (p < p0) p0 = p; if (p > p1) p1 = p; const q = bodyPts[k * 2] * ax + bodyPts[k * 2 + 1] * az; if (q < q0) q0 = q; if (q > q1) q1 = q; }
      depth = Math.min(depth, Math.min(p1 - q0, q1 - p0));
    }
    world.bodyDepth = Math.max(0, depth);
    if (depth > TANDEM.PIN_SLACK) world.passThrough = true;
  }

  function collideCones(dt) {
    const V = tune ? tune.VEHICLE : TUNE.VEHICLE;
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    const lx = -Math.cos(car.yaw), lz = Math.sin(car.yaw);
    let nearest = Infinity;
    for (const k of cones) {
      if (k.knocked) {
        if (k.vx !== 0 || k.vz !== 0) {
          k.x += k.vx * dt; k.z += k.vz * dt;
          const f = Math.max(0, 1 - CONE_DRAG * dt);
          k.vx *= f; k.vz *= f;
          if (Math.abs(k.vx) + Math.abs(k.vz) < 0.05) { k.vx = 0; k.vz = 0; }
          if (k.tilt < 1) k.tilt = Math.min(1, k.tilt + dt * 4);
        }
        continue;
      }
      const dx = k.x - car.x, dz = k.z - car.z;
      const f = dx * fx + dz * fz, l = dx * lx + dz * lz;
      const cx = Math.max(-V.HALF_LENGTH, Math.min(V.HALF_LENGTH, f)), cl = Math.max(-V.HALF_WIDTH, Math.min(V.HALF_WIDTH, l));
      const gap = Math.hypot(f - cx, l - cl) - CONE_RADIUS;
      if (gap < nearest) nearest = gap;
      if (gap <= 0) {
        k.knocked = 1; world.conesKnocked++;
        const px = car.x + fx * f + lx * l;      // the car's velocity at the cone, roughly
        const pvx = car.wvx + car.r * (k.z - car.z), pvz = car.wvz - car.r * (k.x - car.x);
        let ox = f - cx, oz = l - cl;             // push outward from the body
        const ol = Math.hypot(ox, oz) || 1;
        ox /= ol; oz /= ol;
        const wx = fx * ox + lx * oz, wz = fz * ox + lz * oz;
        k.vx = pvx * 0.9 + wx * 3; k.vz = pvz * 0.9 + wz * 3;
        k.tiltX = -wz; k.tiltZ = wx;
        void px;
      }
    }
    world.nearestCone = nearest;
  }

  /* GETTING UNSTUCK. A car that is barely moving while the player tries
     to drive (throttle or brake held), with its nose against a wall or
     facing back down the track, for RECOVER_AFTER seconds, is put back on
     the track pointing the right way and rolling. Reverse still works and
     usually gets there first; this is for the player who does not know
     it is there. In the car park, with no track, it is turned to face
     away from the wall instead. Deterministic: it reads only the state. */
  function unstick(input) {
    const A = tune ? tune.ASSIST : TUNE.ASSIST;
    if (car.speed > A.RECOVER_SPEED || !(input.throttle > 0 || input.brake > 0)) { world.stuckT = 0; return; }
    const nearWall = world.touching || (world.lastTouch >= 0 && world.time - world.lastTouch < 0.4);
    let facingBack = false;
    if (ground.centre.length) {
      const c = ground.centre[world.centreIndex];
      const dot = Math.cos(car.yaw - c.heading);
      facingBack = dot < -0.35;
    }
    if (!nearWall && !facingBack) { world.stuckT = 0; return; }
    world.stuckT += STEP;
    if (world.stuckT < A.RECOVER_AFTER) return;
    world.stuckT = 0;
    if (ground.centre.length) {
      const c = ground.centre[world.centreIndex];
      Object.assign(car, createVehicle(c.x, c.z, c.heading, tune));
      car.y = c.y || 0;
      car.wvx = -Math.sin(c.heading) * A.RECOVER_LAUNCH; car.wvz = -Math.cos(c.heading) * A.RECOVER_LAUNCH;
      locate(true);
    } else {
      const yaw = Math.atan2(-world.wallNx, -world.wallNz);
      Object.assign(car, createVehicle(car.x + world.wallNx * 1.0, car.z + world.wallNz * 1.0, yaw, tune));
    }
    world.respawned = true; world.recovered = true;
  }

  /* THE BRAKE THAT REVERSES (the slider and the pedals' BRAKE, by the
     author's word on 30 November 2026: a car stuck facing a wall). On
     touch there was no reverse at all: DRIFT / BRAKE is the handbrake,
     and only the stuck recovery got a car off a wall, 1.2 s later with
     a camera cut. With BRAKE_REVERSE set, the handbrake held with no
     throttle while the car is not rolling forward (under 0.3 m/s along
     its nose, as the physics' own reverse asks) for BRAKE_REVERSE
     seconds becomes the brake input instead, which at a standstill is
     the reverse gear (vehicle.js, REVERSE_ACCEL to REVERSE_SPEED); it
     stays so while held, and steering steers the car backwards. The
     short wait keeps a stop from lurching straight into reverse. 0 in
     TUNE: this never runs for a car without it. It reads only the
     state and the input, so a run replays the same. */
  const revIn = { steer: 0, throttle: 0, brake: 0, handbrake: 0 };
  function brakeReverse(input) {
    const V = car.tune ? car.tune.VEHICLE : TUNE.VEHICLE;
    if (!(V.BRAKE_REVERSE > 0)) return input;
    const forward = car.wvx * -Math.sin(car.yaw) + car.wvz * -Math.cos(car.yaw);
    if (!(input.handbrake > 0) || input.throttle > 0 || forward > 0.3) { world.revT = 0; return input; }
    world.revT += STEP;
    if (world.revT < V.BRAKE_REVERSE) return input;
    Object.assign(revIn, input); revIn.handbrake = 0; revIn.brake = 1;
    return revIn;
  }

  function stepWorld(input) {
    world.hit = null; world.respawned = false; world.recovered = false; world.boosted = 0;
    const wasDrifting = car.drifting;
    input = brakeReverse(input);
    stepVehicle(car, input, STEP);
    const bodyHit = world.obstacle ? collideBody() : null;
    collideWalls();
    if (bodyHit && (!world.hit || bodyHit.speed > world.hit.speed)) world.hit = bodyHit;
    if (world.obstacle) pinned();
    /* the slingshot: a drift's time is its credit; the exit pays it out */
    {
      const V = car.tune ? car.tune.VEHICLE : TUNE.VEHICLE;
      if (car.boost > 0) car.boost = Math.max(0, car.boost - STEP);
      if (car.drifting) car.driftT += STEP;
      if (world.hit && world.hit.hard) car.driftT = 0;
      if (wasDrifting && !car.drifting) {
        if (car.driftT >= V.BOOST_MIN_DRIFT) { car.boost = Math.min(V.BOOST_MAX, Math.max(car.boost, car.driftT * V.BOOST_PER_S)); world.boosted = car.boost; }
        car.driftT = 0;
      }
    }
    if (world.touching) world.lastTouch = world.time;
    collideCones(STEP);
    if (ground.centre.length) {
      locate(false);
      if (Math.abs(world.lateral) > world.halfWidth + OFF_TRACK) {
        // off the track: back on the line, pointing down it, stopped
        const c = ground.centre[world.centreIndex];
        Object.assign(car, createVehicle(c.x, c.z, c.heading, tune));
        car.y = c.y || 0;
        world.respawned = true;
        locate(true);
      }
      bodyPoints(car, pts);
      world.nearest = clipDistance();
    } else {
      bodyPoints(car, pts);
      world.nearest = world.nearestCone;
      world.nearestClip = null;
    }
    unstick(input);
    world.step++;
    world.time = world.step * STEP;
  }

  function hash() {
    let h = vehicleHash(car);
    for (const k of cones) if (k.knocked) h += '|' + k.x + ',' + k.z + ',' + k.vx + ',' + k.vz;
    return h + '|' + world.step + ',' + world.hits + ',' + world.hardHits;
  }

  locate(true);
  return world;
}
