/* THE VEHICLE. An arcade rear wheel drive model of our own: two axles,
   each with a tyre grip curve that peaks and then falls to a tail, a
   friction circle on each so throttle and brake eat into cornering grip,
   weight transfer between the axles, a handbrake that takes the rear's
   grip away, and a countersteer assist that scales with a hidden level.

   Units metres, seconds, kilograms, radians. Inside the step the car's
   own frame is x forward and y left, with yaw positive to the left, which
   is three.js's rotation about Y for a car that faces -Z. The world
   velocity is kept in world axes (wvx, wvz) so collisions can act on it
   directly; the step converts to the body frame and back.

   Deterministic: no Math.random, no clock, no allocation that depends on
   timing. The same input stream from the same start gives the same run.
   Every constant comes from TUNE.VEHICLE and TUNE.ASSIST, read on every
   step so the tuning panel applies live.

   The road under the car (briefs/TRACKS-2.md): the world writes the
   road's slope at the car into s.surf each step, { gx, gz } the rise
   per metre in world x and z, kv the vertical curvature along the car's
   travel, bank the road's roll. From those: gravity's pull along and
   across the road, the load the car is pressed into a banked corner
   with (and a crest's unloading), and a faster drift on a bank towards
   its inside. Every constant is in TUNE.BANK, and with s.surf null or a
   flat road every term is exactly zero, so the model is unchanged there.

   A car may carry its own handling: createVehicle takes a tune, a pair
   { VEHICLE, ASSIST } whose prototypes are TUNE.VEHICLE and TUNE.ASSIST
   with a car's few overrides as own properties (see garage/roster.js),
   so everything not overridden still reads the live tune. With no tune
   the car is the starter, which is the tune itself. On Pro a profile is
   layered over that pair the same way (physics/profile.js); its two
   terms of its own, the throttle's angle and its power oversteer, read
   numbers that are 0 in TUNE, and neither runs unless one is set. */
import { TUNE } from '../tune.js';

export const STEP = 1 / 120;
const DEG = Math.PI / 180;

export function createVehicle(x, z, yaw, tune) {
  return {
    x: x || 0, z: z || 0, yaw: yaw || 0,
    tune: tune || null,   // this car's handling, or null for the starter (TUNE itself)
    wvx: 0, wvz: 0,       // world velocity
    r: 0,                 // yaw rate, rad/s, positive left
    steerDriver: 0,       // the driver's steering angle after the slew, rad
    steer: 0,             // the angle the front wheels are at, with the assist, rad
    axF: 0,               // filtered longitudinal acceleration, for weight transfer
    awx: 0, awz: 0,       // filtered world acceleration, for the load a bank presses the car into the road with
    y: 0, roll: 0, pitch: 0, layer: 0,   // where the road is under the car, written by the world: height, and the body's tilt on it
    surf: null,           // the road's slope under the car, written by the world (see above)
    hb: 0,                // handbrake state, 1 locked, easing back to 0
    hbT: 0,               // s BRAKE has held the slide it is in, for letting it go (HOLD_LET; never read without it)
    drifting: 0,          // 1 while the drift controller holds the slide
    wallHold: 0,          // s left in which a slip starts no drift, after the kind wall (WALL_NO_DRIFT)
    boost: 0,             // s of slingshot boost left
    driftT: 0,            // s the current drift has lasted, its credit towards a boost
    prevBeta: 0,          // last step's slide angle, for the damping
    driftTarget: 0,       // the angle the drift controller is holding, easing towards the asked one, degrees
    hbGrip: 0,            // how far the handbrake has taken the rear's grip, 0 to 1, easing in
    holdT: 0,             // s a full steer has been held on grip, for the held turn's scrub (HOLD_SCRUB; 0 and never read without it)
    heldT: 0,             // s the driver has asked for more than the held turn's angle, for its clock (HELD_FULL; 0 and never read without it)
    asked: 0,             // the front angle the driver's steering asks for this step, before the slew and the assist, rad (read by game/test/held/monotonic.js, never by the physics)
    speed: 0, vx: 0, vy: 0,
    slip: 0,              // body slip angle, rad, positive when the car points right of its travel
    alphaF: 0, alphaR: 0, // axle slip angles
    rearSlide: 0, frontSlide: 0, spinning: 0,
    wheelF: 0, wheelR: 0, // wheel rotation angles for drawing
    loadF: 0, loadR: 0,
    throttle: 0, brake: 0,
    hit: null,            // the biggest hit this step: { speed, hard, nx, nz }
  };
}

/* The tyre: a rise to the peak at s = 1 with zero slope there, then a
   fall to the tail. Returns the grip as a share of mu * load, signed to
   oppose the slip. */
function tyre(alpha, peakRad, tail, fall) {
  const s = Math.abs(alpha) / peakRad;
  const f = s <= 1 ? s * (2 - s) : tail + (1 - tail) * Math.exp(-fall * (s - 1));
  return alpha < 0 ? f : -f;
}

function moveToward(v, target, max) {
  if (v < target) return Math.min(target, v + max);
  return Math.max(target, v - max);
}

function smooth01(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }

/* One fixed step. input: { steer -1..1 (+ is right), throttle 0..1,
   brake 0..1, handbrake 0 or 1 }. */
export function stepVehicle(s, input, dt) {
  const V = s.tune ? s.tune.VEHICLE : TUNE.VEHICLE, A = s.tune ? s.tune.ASSIST : TUNE.ASSIST;
  const m = V.MASS, g = V.GRAVITY, L = V.WHEELBASE, a = V.CG_TO_FRONT, b = L - a;
  const Iz = V.INERTIA_FACTOR * m * a * b;
  const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);     // forward in world
  const lx = -Math.cos(s.yaw), lz = Math.sin(s.yaw);      // left in world
  let vx = s.wvx * fx + s.wvz * fz;
  let vy = s.wvx * lx + s.wvz * lz;
  const speed = Math.sqrt(vx * vx + vy * vy);
  const absVx = Math.abs(vx);
  const fwdSign = vx < 0 ? -1 : 1;

  /* ---- the handbrake state ---- */
  if (input.handbrake > 0) s.hb = 1;
  else if (s.hb > 0) s.hb = V.HANDBRAKE_RELEASE > 0 ? Math.max(0, s.hb - dt / V.HANDBRAKE_RELEASE) : 0;
  s.hbT = s.hb > 0 && s.drifting ? (input.handbrake > 0 ? s.hbT + dt : s.hbT) : 0;

  /* ---- steering: the driver's slewed angle, then the assist ---- */
  const lockFull = V.LOCK * DEG;
  let lockDrive = (V.LOCK + (V.LOCK_AT_SPEED - V.LOCK) * Math.min(1, speed / V.LOCK_SPEED)) * DEG;
  /* THE HELD BUTTON (briefs/FIRST-MINUTE.md, the starter on ?first=2): a
     thumb's steering is all or nothing, and at speed full lock asked for
     an 11 m circle at the front tyres' limit whatever the speed. With
     HOLD_GRIP set, a full steer at speed on grip asks for no more than
     the turn that takes HOLD_GRIP of the front's grip (as a lateral
     acceleration, more with a steering upgrade), plus HOLD_SLIP for the
     tyres' own slip, and slews at HOLD_RATE (HOLD_RETURN back) shares of
     that angle a second, so a tap is a small correction and a hold is a
     corner at every speed. In a drift the steering is as it always was.
     0 in TUNE: this never runs for a car without it. */
  const holding = V.HOLD_GRIP > 0 && speed > 1 && !s.drifting;
  /* THE HELD TURN'S CLOCK (briefs/HELD-TURN.md, the paid cars on
     ?cars=2): a newcomer holds a full steer through a whole corner, a
     good driver asks for more than the held turn's angle only for a
     moment (a turn in, a catch). With HELD_FULL set, the cap is not
     there at once: s.heldT counts the time the driver asks for more than
     the held angle on grip (back down at HELD_EASE times the time when
     he does not, or slides), and the cap closes in from HELD_FROM to
     HELD_FULL seconds of it. Until then the steering is the car's own.
     The cap is a clamp, never a scale: the angle asked is the car's own
     share of its lock, no more than the cap where it is, so more steer
     never asks for less angle, at any moment and over any hold (a steer
     under the held angle never runs the clock and asks for no more than
     it; one over it asks for at least it). heldShare is how far in the
     cap is, 0 to 1; 1 is round 2's held turn exactly. 0 in TUNE and in
     FIRST: this never runs for a car without it. */
  let heldShare = 1, heldLock = 0, gripK = 1;
  if (holding) {
    /* THE HELD TURN'S GRIP (?turn=2, TURN in tune.js, src/turn.js): the
       cap above is a share of the tyres' grip, so the faster the car the
       wider the circle a held steer asks for, 100 m at 40 m/s, and since
       a turn bleeds no speed (6 December 2026) a held steer into a 34 m
       corner at a straight's speed met the outside wall. With
       TURN_RADIUS set, at any speed where the held turn's circle would
       be wider than TURN_RADIUS it asks for TURN_RADIUS, and both axles
       are given the grip for it (gripK, no more than TURN_GRIP_MAX);
       under that speed, and in a slide, nothing changes. Not in TUNE:
       undefined for every car without it, and gripK is then exactly 1. */
    if (V.TURN_RADIUS > 0) {
      const need = speed * speed / V.TURN_RADIUS, has = V.HOLD_GRIP * V.MU_FRONT * g * (V.LOCK / TUNE.VEHICLE.LOCK);
      if (need > has) gripK = Math.min(V.TURN_GRIP_MAX, need / has);
    }
    const cap = Math.atan(L * V.HOLD_GRIP * V.MU_FRONT * g * (V.LOCK / TUNE.VEHICLE.LOCK) * gripK / (speed * speed)) + V.HOLD_SLIP * DEG;
    if (V.HELD_FULL > 0) {
      if (Math.abs(input.steer) * lockDrive > cap) s.heldT = Math.min(V.HELD_FULL, s.heldT + dt);
      else s.heldT = Math.max(0, s.heldT - V.HELD_EASE * dt);
      heldShare = V.HELD_FULL > V.HELD_FROM ? smooth01((s.heldT - V.HELD_FROM) / (V.HELD_FULL - V.HELD_FROM)) : (s.heldT >= V.HELD_FULL ? 1 : 0);
      heldLock = lockDrive + (Math.min(lockDrive, cap) - lockDrive) * heldShare;
    } else lockDrive = Math.min(lockDrive, cap);
  } else if (V.HELD_FULL > 0) s.heldT = Math.max(0, s.heldT - V.HELD_EASE * dt);
  const clocked = holding && V.HELD_FULL > 0;
  const beta = speed > 0.01 ? Math.atan2(vy, absVx) : 0;
  s.slip = beta;
  let steerIn = input.steer;
  let throttleIn = input.throttle;
  if (s.wallHold > 0) s.wallHold = Math.max(0, s.wallHold - dt);
  /* BRAKE_DRIVES (the pedals' profile, 5 December 2026): on the slider
     and pedals one thumb works GO and BRAKE, so a slide held on BRAKE had
     no throttle and died with the speed in 1.2 to 1.7 s, where the
     buttons' DRIFT, the car driving itself, held it
     (game/test/slide/hold.js). In a drift, BRAKE held with steering
     drives as GO does; BRAKE alone still brakes, and at a standstill
     still reverses (physics/world.js reads the input before this). 0 in
     TUNE: this never runs for a car without it. Only while the car is
     moving forward faster than DRIFT_MIN_SPEED (5 December 2026, after a
     review): the drift flag is only judged above LOW_SPEED, so a slide
     that ended at a standstill left it set, and BRAKE with the slider
     over then drove the car forward in circles instead of reversing it;
     and a slide held on BRAKE settled into a 4.4 m/s circle for ever. */
  if (V.BRAKE_DRIVES > 0 && s.drifting && input.handbrake > 0 && input.steer !== 0 && vx > A.DRIFT_MIN_SPEED) throttleIn = Math.max(throttleIn, V.BRAKE_DRIVES);
  let assist = 0;
  if (vx > V.LOW_SPEED && A.LEVEL > 0) {
    /* The spin control. A spin is a yaw rate running away, not an angle:
       a held drift through a sweeper turns at well under one radian a
       second, a power on spin at over two. Between YAW_SOFT and YAW_MAX,
       steering further into the slide fades out and the throttle eases,
       so a held button cannot spin the car; steering against the slide is
       never touched. beta > 0 means the car points right of its travel, a
       right hand slide, and steering right (input > 0) deepens it. */
    const absR = Math.abs(s.r);
    /* Only a sliding car can spin: in a grip turn the yaw rate is high
       because the car is turning, and cutting the steering there (as this
       did until 29 October 2026) left full lock at 43 km/h circling on a
       50 m radius. The spin control now fades in between SLIDE_FROM and
       SLIDE_FULL degrees of slide. */
    const sliding = smooth01((Math.abs(beta) / DEG - A.SLIDE_FROM) / (A.SLIDE_FULL - A.SLIDE_FROM));
    if (absR > A.YAW_SOFT && sliding > 0) {
      const over = Math.min(1, (absR - A.YAW_SOFT) / (A.YAW_MAX - A.YAW_SOFT)) * A.LEVEL * sliding;
      if (steerIn * beta > 0) steerIn *= 1 - over;
      throttleIn *= 1 - over * A.THROTTLE_EASE;
    }
    /* In a drift the drift controller owns the angle, so the countersteer
       assist steps back and only the yaw damping stays. */
    assist = ((s.drifting ? 0 : A.COUNTERSTEER * beta) - A.YAW_DAMP * s.r * sliding) * A.LEVEL;
    const guard = A.SPIN_ANGLE * DEG;
    if (beta > guard) assist += A.SPIN_GAIN * (beta - guard) * A.LEVEL;
    else if (beta < -guard) assist += A.SPIN_GAIN * (beta + guard) * A.LEVEL;
  }
  const target = clocked ? (steerIn < 0 ? 1 : -1) * Math.min(Math.abs(steerIn) * lockDrive, heldLock) : -steerIn * lockDrive;
  s.asked = target;
  const turningIn = Math.abs(target) > Math.abs(s.steerDriver) && target * s.steerDriver >= 0;
  /* with the clock, the steering turns in and lets go at the car's own
     rate until the cap closes in, then at the held turn's (heldShare) */
  const rateOwn = (turningIn ? V.STEER_RATE : V.STEER_RETURN) * lockFull;
  s.steerDriver = moveToward(s.steerDriver, target, clocked ? (rateOwn + ((turningIn ? V.HOLD_RATE : V.HOLD_RETURN) * Math.min(lockDrive, heldLock) - rateOwn) * heldShare) * dt : holding ? (turningIn ? V.HOLD_RATE : V.HOLD_RETURN) * lockDrive * dt : rateOwn * dt);
  const lockAssist = A.COUNTERSTEER_LOCK * DEG;
  let delta = s.steerDriver + assist;
  if (delta > lockAssist) delta = lockAssist; else if (delta < -lockAssist) delta = -lockAssist;
  s.steer = delta;
  const cosD = Math.cos(delta), sinD = Math.sin(delta);

  /* ---- the road's slope: gravity along and across it, the load into it ---- */
  const B = TUNE.BANK;
  let gBx = 0, gBy = 0, nScale = 1, cruiseMore = 0;
  if (s.surf) {
    const gx = s.surf.gx, gz = s.surf.gz;
    const inv = 1 / Math.sqrt(1 + gx * gx + gz * gz);     // cosine of the slope
    /* gravity's share in the road's plane, down the slope, in world then body axes */
    const gfx = -g * gx * inv, gfz = -g * gz * inv;
    gBx = (gfx * fx + gfz * fz) * B.SLOPE;
    gBy = (gfx * lx + gfz * lz) * B.GRIP;
    /* the normal load: gravity's share into the road, less the car's own
       acceleration up the slope (a turn into a bank presses it in), and a
       crest's unloading; 1 on the flat */
    nScale = 1 + B.GRIP * (inv * (1 - (s.awx * gx + s.awz * gz) / g) - 1) + B.LIFT * speed * speed * s.surf.kv / g;
    if (nScale < 0.05) nScale = 0.05;
    /* a drift on a bank towards its inside settles faster: beta > 0 is a
       right hand slide, and a positive bank lowers the left edge */
    cruiseMore = B.CRUISE_PER_DEG * (beta > 0 ? -1 : beta < 0 ? 1 : 0) * s.surf.bank / DEG;
  }

  /* ---- axle loads with weight transfer ---- */
  const minLoad = V.MIN_AXLE_LOAD * m * g;
  let loadF = m * g * b / L - m * s.axF * V.CG_HEIGHT / L;
  let loadR = m * g * a / L + m * s.axF * V.CG_HEIGHT / L;
  if (loadF < minLoad) loadF = minLoad;
  if (loadR < minLoad) loadR = minLoad;
  /* in a drift the controller owns the speed, and the extra load a bank
     presses the car into the road with would only scrub it off (measured:
     a held drift on a 12 degree bank settled at 50 km/h against 86 flat),
     so the load only changes on grip; the pull across the road stays */
  if (!s.drifting) { loadF *= nScale; loadR *= nScale; }
  s.loadF = loadF; s.loadR = loadR;

  /* ---- longitudinal demands ---- */
  const throttle = throttleIn, brake = input.brake;
  let driveR = 0;
  /* Steering on grip eases the drive: the car drives itself, and a held
     turn should hold its speed, not gather it and run wide. TURN_LIFT of
     the drive goes at full steer, above TURN_LIFT_FROM; a drift keeps it. */
  const turnLift = s.drifting ? 0 : V.TURN_LIFT * Math.abs(input.steer) * smooth01((vx - V.TURN_LIFT_FROM) / 4);
  const boosting = s.boost > 0 ? 1 : 0;
  if (throttle > 0) driveR = throttle * m * (V.ACCEL + boosting * V.BOOST_ACCEL) * Math.max(0, 1 - Math.max(0, vx) / (V.TOP_SPEED + boosting * V.BOOST_TOP)) * (1 - s.hb * (input.steer === 0 ? 1 : 0.5)) * (1 - turnLift);
  else if (vx <= 0.3 && brake > 0 && throttle === 0) driveR = -brake * m * V.REVERSE_ACCEL * Math.max(0, 1 - Math.max(0, -vx) / V.REVERSE_SPEED);
  /* The brake acts against forward travel only. Rolling backwards, the
     brake input is the reverse gear and the throttle is the brake. This
     used to brake any motion past 0.3 m/s either way, which stopped
     reverse at walking pace and left the car stuck nose to a wall. */
  const brakeTotal = vx > 0.05 ? brake * m * V.BRAKE : (vx < -0.3 && throttle > 0 ? throttle * m * V.BRAKE : 0);
  const brakeF = -fwdSign * brakeTotal * V.BRAKE_FRONT_SHARE;
  const brakeR = -fwdSign * brakeTotal * (1 - V.BRAKE_FRONT_SHARE);
  /* DRIFT pressed with no steering is the brake: there is no other. With
     steering it only breaks the rear loose, and the drift's own scrub
     slows the car. */
  const hbBraking = input.steer === 0 ? 1 : 0;
  const hbForce = -fwdSign * m * V.HANDBRAKE_DECEL * s.hb * hbBraking * (absVx > 0.2 ? 1 : absVx / 0.2);
  s.throttle = throttle; s.brake = brake;

  /* ---- the front axle ---- */
  const muF = V.MU_FRONT * gripK, capF = muF * loadF;
  let FxF = brakeF;
  if (FxF < -capF) FxF = -capF; else if (FxF > capF) FxF = capF;
  const latCapF = capF * Math.sqrt(Math.max(0, 1 - (FxF / capF) * (FxF / capF)));
  const vlatF = vy + a * s.r;
  const alphaF = speed > 0.01 ? Math.atan2(vlatF, absVx) - delta * fwdSign : 0;
  let FyF = tyre(alphaF, V.PEAK_ANGLE_FRONT * DEG, V.TAIL_FRONT, V.TAIL_FALL) * latCapF;
  s.alphaF = alphaF;

  /* ---- the rear axle: drive, brake, handbrake, wheelspin ---- */
  /* the handbrake takes the rear's grip over HANDBRAKE_ENGAGE seconds,
     not at once, so the tail steps out instead of snapping out */
  s.hbGrip = input.handbrake > 0 ? (V.HANDBRAKE_ENGAGE > 0 ? Math.min(1, s.hbGrip + dt / V.HANDBRAKE_ENGAGE) : 1) : s.hb;
  /* In a drift the rear keeps DRIFT_GRIP of its grip after DRIFT is
     released: with full grip back while sliding at 40 degrees it scrubbed
     the car down to walking pace in a couple of seconds. */
  const hbShare = Math.min(s.hb, s.hbGrip);
  let driftShare = s.drifting && A.LEVEL > 0 ? 1 - (1 - A.DRIFT_GRIP) * A.LEVEL : 1;
  /* Pro's power oversteer (briefs/PRO-CONTROLS.md): in a drift the
     throttle takes POWER_SLIDE of the rear's grip, so lifting gives it
     back. POWER_SLIDE is 0 on Easy and this line never runs there. */
  if (A.POWER_SLIDE && s.drifting && A.LEVEL > 0) driftShare = Math.max(0, driftShare - A.POWER_SLIDE * throttle);
  const muR = V.MU_REAR * Math.min(1 + (V.HANDBRAKE_GRIP - 1) * hbShare, driftShare) * gripK;
  const capR = muR * loadR;
  let FxR = driveR + brakeR;
  let spinning = 0;
  let latScaleR = 1;
  const capDrive = FxR > 0 ? capR * V.TRACTION : capR;
  if (Math.abs(FxR) >= capDrive) {
    spinning = FxR > 0 ? 1 : 0;
    FxR = (FxR > 0 ? 1 : -1) * capDrive * (spinning ? V.SPIN_DRIVE : 1);
    latScaleR = spinning ? V.SPIN_GRIP : 0.4;
  } else {
    latScaleR = Math.sqrt(Math.max(0, 1 - (FxR / capDrive) * (FxR / capDrive)));
  }
  const vlatR = vy - b * s.r;
  const alphaR = speed > 0.01 ? Math.atan2(vlatR, absVx) : 0;
  const tailR = V.TAIL_REAR + A.GRIP_EASE * A.LEVEL;
  let FyR = tyre(alphaR, V.PEAK_ANGLE_REAR * DEG, tailR > 1 ? 1 : tailR, V.TAIL_FALL) * capR * latScaleR;
  s.alphaR = alphaR;
  s.spinning = spinning;
  s.rearSlide = Math.min(2, Math.abs(alphaR) / (V.PEAK_ANGLE_REAR * DEG));
  s.frontSlide = Math.min(2, Math.abs(alphaF) / (V.PEAK_ANGLE_FRONT * DEG));

  /* Neither axle may reverse its own lateral slip within one step; that
     is what makes the model still at rest instead of twitching. The
     front's slip is measured across the steered wheel, not the body. */
  const halfM = 0.5 * m / dt;
  const vlatWheelF = vlatF * cosD - vx * sinD;
  const limF = Math.abs(vlatWheelF) * halfM; if (FyF > limF) FyF = limF; else if (FyF < -limF) FyF = -limF;
  const limR = Math.abs(vlatR) * halfM; if (FyR > limR) FyR = limR; else if (FyR < -limR) FyR = -limR;

  /* ---- resistance ---- */
  let resist = -V.DRAG * m * vx * absVx;
  const rollF = m * V.ROLL;
  if (absVx > 0.01) resist -= fwdSign * Math.min(rollF, absVx * m / dt);

  /* ---- sum, integrate ---- */
  const Fx = FxR + FxF * cosD + hbForce - FyF * sinD + resist;
  const Fy = FyF * cosD + FyR + FxF * sinD;
  const yawMoment = a * (FyF * cosD + FxF * sinD) - b * FyR;
  const ax = Fx / m + gBx, ay = Fy / m + gBy;
  s.axF += (ax - s.axF) * Math.min(1, dt / V.WEIGHT_TRANSFER_TAU);
  s.awx += ((ax * fx + ay * lx) - s.awx) * Math.min(1, dt / V.WEIGHT_TRANSFER_TAU);
  s.awz += ((ax * fz + ay * lz) - s.awz) * Math.min(1, dt / V.WEIGHT_TRANSFER_TAU);
  s.r += yawMoment / Iz * dt;
  /* The angle limiter: past ANGLE_LIMIT the car is turned back towards
     its travel, so a slide stays a drift and does not tip into a spin.
     beta > 0 is a right hand slide, which a left turn (+r) closes. */
  if (vx > V.LOW_SPEED && A.LEVEL > 0) {
    const absB = Math.abs(beta), dir = beta > 0 ? 1 : -1;
    /* a slide past DRIFT_ENTER starts a drift, and so does the handbrake
       at speed: tap DRIFT and the tail kicks out to the drift angle */
    if (!s.drifting && ((absB > A.DRIFT_ENTER * DEG && !(s.wallHold > 0)) || (s.hb > 0.5 && vx > A.DRIFT_MIN_SPEED && input.steer !== 0))) s.drifting = 1;   // a slip just after the kind wall (wallHold, world.js WALL_NO_DRIFT) starts none
    else if (s.drifting && absB < A.DRIFT_EXIT * DEG && s.hb === 0) s.drifting = 0;
    if (!s.drifting) s.driftTarget = 0;
    if (s.drifting) {
      /* the angle the driver is asking for: steering into the slide
         (the same sign as beta, see the spin control) opens it, out of
         it closes it, and lifting off closes it a little */
      /* at the very start of a handbrake drift the slide has no direction
         yet: take it from the steering, defaulting to the way the car is
         turning */
      /* the first minute's starter (briefs/FIRST-MINUTE.md, KICK_STEER):
         DRIFT pressed with steering kicks the slide the way the thumb
         steers unless a slide past KICK_STEER degrees is already going.
         A thumb's weave leaves a few degrees of slip the other way, and
         the slide went that way, held by DRIFT, into the outside wall.
         0 in TUNE: as it always was. */
      /* KICK_PRESSED (briefs/HELD-TURN.md, the paid cars on ?cars=2):
         the kick only while DRIFT is held, not as it lets go (s.hb
         easing back over HANDBRAKE_RELEASE). A newcomer's slide begins
         with DRIFT held; a good driver taps it, and in the quarter
         second after, his steering (a catch, the line) kicked his slide
         round the other way. 0 in TUNE and in FIRST: as it always was. */
      const kick = A.KICK_STEER > 0 && s.hb > 0 && input.steer !== 0 && absB < A.KICK_STEER * DEG && (!A.KICK_PRESSED || input.handbrake > 0);
      const dirUse = kick ? (input.steer > 0 ? 1 : -1) : absB < 2 * DEG ? (input.steer !== 0 ? (input.steer > 0 ? 1 : -1) : (s.r < 0 ? 1 : -1)) : dir;
      const into = input.steer * dirUse;
      let target = into > 0 ? (A.DRIFT_ANGLE + A.DRIFT_RANGE * into) * Math.min(1, into * 2) : 0;
      target *= A.DRIFT_LIFT + (1 - A.DRIFT_LIFT) * input.throttle;
      /* Pro (briefs/PRO-CONTROLS.md): the throttle asks for the angle and
         countersteer takes it off, so the player holds a slide with the
         throttle and countersteer. It reads the slewed steering, so a key
         tapped is a part countersteer. Steering into the slide adds angle
         only with the throttle on, so lifting always closes it.
         POWER_ANGLE is 0 on Easy and this never runs there. */
      if (A.POWER_ANGLE) {
        const held = Math.max(-1, Math.min(1, -s.steerDriver / lockDrive)) * dirUse, counter = Math.max(0, -held);
        target = Math.max(0, A.POWER_BASE + throttle * (A.POWER_ANGLE + A.POWER_STEER * Math.max(0, held)) - A.POWER_STEER * Math.pow(counter, A.POWER_CURVE || 1));
      }
      /* BRAKE with any steering holds the slide at DRIFT_ANGLE or more the
         way it is going, unless it has held it for HOLD_LET seconds and
         the steering is firmly the other way: then it lets go, and under
         KICK_STEER degrees the kick above takes it across (TURN in
         tune.js; a car without HOLD_LET holds it always, as ever) */
      const letGo = A.HOLD_LET > 0 && s.hbT > A.HOLD_LET && into < -A.HOLD_LET_STEER;
      if (s.hb > 0 && input.steer !== 0 && !letGo) target = Math.max(target, A.DRIFT_ANGLE);
      /* Ease in: the angle the controller holds rises towards the one
         asked for at DRIFT_EASE_IN degrees a second, so a drift builds
         instead of snapping in; it falls at DRIFT_EASE_OUT. */
      const want = target;
      if (want > s.driftTarget) s.driftTarget = Math.min(want, Math.max(s.driftTarget, absB / DEG) + A.DRIFT_EASE_IN * dt);
      else s.driftTarget = Math.max(want, s.driftTarget - A.DRIFT_EASE_OUT * dt);
      target = s.driftTarget;
      // beta > 0 opens with a right turn (-r)
      s.r -= dirUse * A.DRIFT_HOLD * (target * DEG - absB * (dirUse === dir ? 1 : -1)) * dt * A.LEVEL;
      /* +r always closes the slide angle, whichever way it points, so the
         damping is the same expression for both directions */
      s.r += A.DRIFT_DAMP * (beta - s.prevBeta) * A.LEVEL;
    }
    const lim = A.ANGLE_LIMIT * DEG;
    if (beta > lim) s.r += A.ANGLE_PULL * (beta - lim) * dt * A.LEVEL;
    else if (beta < -lim) s.r += A.ANGLE_PULL * (beta + lim) * dt * A.LEVEL;
  }
  // world velocity from the body accelerations
  s.wvx += (ax * fx + ay * lx) * dt;
  s.wvz += (ax * fz + ay * lz) * dt;
  /* A drift keeps its speed: the tyres' sideways scrub would bleed it
     away in a second or two, which reads as the car bogging down. Give
     back DRIFT_KEEP of the speed lost this step while drifting under
     throttle. */
  if (s.drifting && throttle > 0 && A.LEVEL > 0 && A.DRIFT_KEEP > 0) {
    const sp1 = Math.hypot(s.wvx, s.wvz);
    if (sp1 > 0.1 && sp1 < speed) { const k = (sp1 + (speed - sp1) * A.DRIFT_KEEP * throttle * A.LEVEL) / sp1; s.wvx *= k; s.wvz *= k; }
  }
  /* The carve and the scrub: in a drift the path bends towards where the
     car points, and the slide slows the car to DRIFT_CRUISE. The path's
     direction psi is measured like yaw, so v = (-sin psi, -cos psi), and
     a slide of beta has psi = yaw + beta; carving moves psi towards yaw. */
  if (s.drifting && A.LEVEL > 0) {
    const sp = Math.hypot(s.wvx, s.wvz);
    if (sp > 1) {
      const absB = Math.abs(beta);
      const c = Math.min(A.DRIFT_CARVE * absB * dt, absB) * (beta > 0 ? 1 : -1) * A.LEVEL;
      const psi = Math.atan2(-s.wvx, -s.wvz) - c;
      let sp2 = sp;
      const cruise = A.DRIFT_CRUISE + cruiseMore;
      if (sp > cruise) sp2 = Math.max(cruise, sp - A.DRIFT_SCRUB * Math.min(1.5, absB / (45 * DEG)) * dt * A.LEVEL);
      s.wvx = -Math.sin(psi) * sp2; s.wvz = -Math.cos(psi) * sp2;
    }
  }

  /* THE HELD TURN'S SCRUB (briefs/FIRST-MINUTE.md, with HOLD_GRIP): on
     grip, a full steer held at speed bleeds the car down towards
     HOLD_CRUISE at HOLD_SCRUB m/s^2, so a held button into a corner slows
     to the speed its circle holds instead of running wide, as a drift's
     scrub slows a slide to DRIFT_CRUISE. Only a steer held full for
     HOLD_AFTER seconds: a skilled thumb's quick pulses (a stick's depth,
     given as presses) and a stick under full never bleed anything, which
     halved what the scripted players earned with a thumb. 0 in TUNE:
     this never runs for a car without it. */
  /* THE SLIDER'S PART STEER (briefs/NEW-PLAYER.md, the pedals' profile,
     NEWPLAY.PADS): a thumb on the slider is never quite at full lock, so
     the held turn's scrub never came and the car ran wide into the
     corner at speed. With PART_FROM set, a steer held past PART_FROM
     bleeds too, towards a cruise from PART_CRUISE (at PART_FROM) down to
     HOLD_CRUISE (at full). PART_FROM is 0 in TUNE and in every other
     profile, and then this is the held turn's scrub exactly as it was. */
  if (V.HOLD_SCRUB > 0) {
    const sa = Math.abs(input.steer), part = V.PART_FROM > 0 && sa >= V.PART_FROM && sa < 1;
    s.holdT = !s.drifting && (sa >= 1 || part) ? s.holdT + dt : 0;
    const cruise = part ? V.HOLD_CRUISE + (V.PART_CRUISE - V.HOLD_CRUISE) * (1 - sa) / (1 - V.PART_FROM) : V.HOLD_CRUISE;
    const sp = Math.hypot(s.wvx, s.wvz);
    if (s.holdT > V.HOLD_AFTER && sp > cruise) { const k = Math.max(cruise, sp - V.HOLD_SCRUB * dt) / sp; s.wvx *= k; s.wvz *= k; }
  }

  /* ---- the low speed blend: below LOW_SPEED the car turns as a
     kinematic bicycle and stops sliding, so it can be parked ---- */
  vx = s.wvx * fx + s.wvz * fz;
  vy = s.wvx * lx + s.wvz * lz;
  const w = 1 - smooth01((Math.sqrt(vx * vx + vy * vy) - V.LOW_SPEED * 0.5) / V.LOW_SPEED);
  if (w > 0) {
    const rK = vx * Math.tan(delta) / L;
    const vyK = b * rK;
    s.r += (rK - s.r) * w;
    vy += (vyK - vy) * w;
    s.wvx = vx * fx + vy * lx;
    s.wvz = vx * fz + vy * lz;
  }
  s.prevBeta = beta;
  s.yaw += s.r * dt;
  if (s.yaw > Math.PI) s.yaw -= 2 * Math.PI; else if (s.yaw < -Math.PI) s.yaw += 2 * Math.PI;
  s.x += s.wvx * dt;
  s.z += s.wvz * dt;
  s.vx = vx; s.vy = vy;
  s.speed = Math.sqrt(vx * vx + vy * vy);

  /* ---- the wheels, for drawing ---- */
  const wr = V.WHEEL_RADIUS;
  s.wheelF += vx / wr * dt;
  s.wheelR += (spinning ? Math.max(vx, 8) * 2.2 : s.hb > 0.5 ? vx * (1 - s.hb) : vx) / wr * dt;
}

/* A collision impulse at a body point: n is the unit normal pointing
   into the car (away from the wall), px, pz the point in world. Returns
   the normal speed that was removed. The car is a 2D rigid body here:
   its yaw rate takes a share of the hit through the point's lever arm. */
export function applyImpact(s, px, pz, nx, nz, restitution, friction) {
  const V = s.tune ? s.tune.VEHICLE : TUNE.VEHICLE;
  const m = V.MASS, a = V.CG_TO_FRONT, b = V.WHEELBASE - a;
  const Iz = V.INERTIA_FACTOR * m * a * b;
  const rx = px - s.x, rz = pz - s.z;            // lever arm
  // point velocity: v + omega x r, omega about +Y: (x, z) -> (omega*z, -omega*x)
  const pvx = s.wvx + s.r * rz, pvz = s.wvz - s.r * rx;
  const vn = pvx * nx + pvz * nz;
  if (vn >= 0) return 0;
  const rn = rz * nx - rx * nz;                  // r x n, scalar about Y
  const kn = 1 / m + rn * rn / Iz;
  const j = -(1 + restitution) * vn / kn;
  s.wvx += j * nx / m; s.wvz += j * nz / m;
  s.r += j * rn / Iz * V.WALL_SPIN;
  // friction along the tangent
  const tx = -nz, tz = nx;
  const pvx2 = s.wvx + s.r * rz, pvz2 = s.wvz - s.r * rx;
  const vt = pvx2 * tx + pvz2 * tz;
  const rt = rz * tx - rx * tz;
  const kt = 1 / m + rt * rt / Iz;
  let jt = -vt / kt;
  const maxJt = friction * j;
  if (jt > maxJt) jt = maxJt; else if (jt < -maxJt) jt = -maxJt;
  s.wvx += jt * tx / m; s.wvz += jt * tz / m;
  s.r += jt * rt / Iz * V.WALL_SPIN;
  return -vn;
}

/* The body's contact points in world: four corners and the two side
   midpoints. Fills out (12 numbers) and returns it. */
export function bodyPoints(s, out) {
  const V = s.tune ? s.tune.VEHICLE : TUNE.VEHICLE;
  const hl = V.HALF_LENGTH, hw = V.HALF_WIDTH;
  const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
  const lx = -Math.cos(s.yaw), lz = Math.sin(s.yaw);
  const pts = out || new Float64Array(12);
  const put = (i, f, l) => { pts[i * 2] = s.x + fx * f + lx * l; pts[i * 2 + 1] = s.z + fz * f + lz * l; };
  put(0, hl, hw); put(1, hl, -hw); put(2, -hl, hw); put(3, -hl, -hw); put(4, 0, hw); put(5, 0, -hw);
  return pts;
}

/* The state that defines a run, as a string, for the determinism test. */
export function vehicleHash(s) {
  return [s.x, s.z, s.yaw, s.wvx, s.wvz, s.r, s.steerDriver, s.axF, s.hb, s.boost, s.driftT, s.awx, s.awz].map(v => v.toString()).join(',');
}
