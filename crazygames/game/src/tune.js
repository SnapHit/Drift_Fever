/* THE TUNE BLOCK. Every feel constant in the game lives here and nowhere
   else: the vehicle, the assists, the camera, the scoring and the
   controls. Nothing tunable sits inline in a loop. The ?tune=1 panel
   edits these live and remembers them on the device; PANEL at the bottom
   says which ones it shows and over what range.

   Units are metres, seconds, kilograms, radians inside the physics; the
   angles here are written in degrees for the author and converted where
   they are read. Y is up. The car faces -Z at yaw zero, and +yaw is a
   left turn, as three.js rotates about Y. */
import { LOOK_ON } from './fx.js';
import { t } from './i18n/index.js';

export const TUNE = {
  VEHICLE: {
    MASS:               1250,    // kg
    WHEELBASE:          2.55,    // m, front axle to rear axle
    CG_TO_FRONT:        1.25,    // m, centre of mass to the front axle (rear heavy helps rotation)
    CG_HEIGHT:          0.52,    // m, for weight transfer
    TRACK:              1.60,    // m, left wheel to right wheel, for the wheels and the corners
    HALF_LENGTH:        2.20,    // m, body half length, for collisions
    HALF_WIDTH:         0.92,    // m, body half width
    WHEEL_RADIUS:       0.33,    // m
    INERTIA_FACTOR:     1.15,    // yaw inertia as a share of m * (a*b): below 1 turns in quicker
    ACCEL:              14,      // m/s^2, drive at a standstill (was 8.5: 0 to 100 km/h took 7.2 s)
    TOP_SPEED:          68,      // m/s, where the drive force reaches zero (223 km/h; was 48)
    TRACTION:           1.6,     // drive grip as a multiple of the rear's lateral grip, so a launch hooks up instead of spinning
    TURN_LIFT:          0.85,    // share of the drive eased off at full steer on grip, so a held turn holds its speed
    TURN_LIFT_FROM:     10,      // m/s, above this
    REVERSE_SPEED:      12,      // m/s
    REVERSE_ACCEL:      7,       // m/s^2
    DRAG:               0.0012,  // per metre: drag deceleration is DRAG * v^2
    ROLL:               0.35,    // m/s^2, rolling resistance
    BRAKE:              16,      // m/s^2, full brake
    BRAKE_FRONT_SHARE:  0.65,    // share of the brake on the front axle
    MU_FRONT:           1.80,    // arcade grip: about 1.5 g in a turn (was 1.2, about 1 g)    // peak tyre grip, front axle (as a multiple of the axle load)
    MU_REAR:            2.10,    // more than the front, so a hard grip turn grips instead of stepping out    // and rear
    PEAK_ANGLE_FRONT:   9,       // degrees of slip where the front tyre peaks
    PEAK_ANGLE_REAR:    8,       // and the rear
    TAIL_FRONT:         0.85,    // grip left at a full slide, as a share of the peak
    TAIL_REAR:          0.85,
    TAIL_FALL:          0.9,     // how quickly grip falls past the peak (per unit of excess slip)
    SPIN_GRIP:          0.85,    // lateral grip left when the rear is spinning under power
    SPIN_DRIVE:         0.85,    // drive force delivered when the rear is spinning
    HANDBRAKE_GRIP:     0.25,    // rear grip while the handbrake is on, as a share
    HANDBRAKE_DECEL:    9.0,     // m/s^2 of braking from the locked rear
    HANDBRAKE_ENGAGE:   0.25,    // s for the handbrake to take the rear's grip, so the tail steps out gradually
    HANDBRAKE_RELEASE:  0.25,    // s for the rear to find grip again after release
    LOCK:               32,      // degrees of steering lock at a standstill
    LOCK_AT_SPEED:      12,      // degrees at LOCK_SPEED and above, for the driver's input
    LOCK_SPEED:         30,      // m/s
    STEER_RATE:         3.2,     // full lock per second, turning in
    STEER_RETURN:       5.0,     // and returning to centre
    WEIGHT_TRANSFER_TAU: 0.12,   // s, how quickly load moves under acceleration
    MIN_AXLE_LOAD:      0.18,    // never less than this share of the weight on an axle
    LOW_SPEED:          3.0,     // m/s, below this the kinematic model takes over
    GRAVITY:            9.81,
    /* THE SLINGSHOT (5 November 2026, for speed and fury): a drift held
       for at least BOOST_MIN_DRIFT seconds gives a burst of speed as it
       ends, BOOST_PER_S seconds of boost per second of drift up to
       BOOST_MAX. A hard hit or a respawn cancels the drift's credit. Kept
       in the physics, not the scoring, so a ghost boosts exactly as its
       run did. */
    BOOST_MIN_DRIFT:    0.6,     // s of drift before the exit pays a boost
    BOOST_PER_S:        0.7,     // s of boost per s of drift
    BOOST_MAX:          0,       // s; 0 is off. Off by default: on generated tracks the scripted drifter hit walls
                                 // 1.5 to 2.4 times as often with it on (it ends drifts mid corner). Try 1 to 2 at ?tune=1.
    BOOST_ACCEL:        9,       // m/s^2 of extra drive while boosting
    BOOST_TOP:          14,      // m/s added to the top speed while boosting
    WALL_SPIN:          0.35,    // share of a wall hit's turning that reaches the car: walls slide you along instead of spinning you round
    /* THE FIRST MINUTE (briefs/FIRST-MINUTE.md): the held button, its
       scrub and the kind wall (physics/vehicle.js, physics/world.js).
       Every one is 0 here, so no car's handling changes: only the
       starter's FIRST handling below sets them, behind ?first=2. */
    HOLD_GRIP:          0,       // share of the front axle's grip a full steer asks for at speed, as a lateral acceleration (0: full lock, as always)
    HOLD_SLIP:          0,       // degrees added to that angle for the tyres' own slip
    HOLD_RATE:          0,       // shares of that angle a second the steering turns in at, while it holds
    HOLD_RETURN:        0,       // and returns at
    HOLD_CRUISE:        0,       // m/s a held steer on grip bleeds the car down towards
    HOLD_SCRUB:         0,       // m/s^2 it bleeds at, at full steer (0: none)
    HOLD_AFTER:         0,       // s a full steer must be held before it bleeds
    /* THE HELD TURN'S CLOCK (briefs/HELD-TURN.md, physics/vehicle.js): 0
       here and in FIRST, so no car changes; only CARS2.CAR sets them, for
       the paid cars on ?cars=2. With HELD_FULL set, HOLD_GRIP's cap is
       not there at once but closes in on a driver who keeps asking for
       more than it, as a clamp (more steer never asks for less angle) */
    HELD_FROM:          0,       // s of asking for more than the held angle before the cap starts to close in
    BRAKE_DRIVES:       0,       // the throttle BRAKE held with steering gives in a drift, on the pedals' profile (5 December 2026: see NEWPLAY.PADS); 0: BRAKE never drives
    HELD_FULL:          0,       // s by which it is fully in (0: the cap at once, as round 2 has it)
    HELD_EASE:          0,       // the clock runs back at this many times the time when the driver asks for less, or slides
    WALL_KIND:          0,       // share of the speed it met a wall with that the car keeps along the wall (0: the wall as always)
    WALL_NOSE:          0,       // degrees the nose must point into a wall before it is turned along it
    WALL_TURN:          0,       // rad/s of yaw per radian the nose is off the wall's line, while it touches
    WALL_NO_DRIFT:      0,       // s after a kind wall's touch in which a slip starts no drift (5 December 2026; 0: as always)
    /* THE SLIDER (briefs/NEW-PLAYER.md, ?pads=2): 0 here, so no car and
       no other controls change; only the pedals' profile (NEWPLAY.PADS)
       sets them, and only with the held turn's scrub (HOLD_SCRUB) on */
    PART_FROM:          0,       // share of full steer from which a held part steer bleeds speed too (0: only a full steer, as always)
    PART_CRUISE:        0,       // m/s it bleeds towards at PART_FROM, falling to HOLD_CRUISE at full steer
    BRAKE_REVERSE:      0,       // s of the handbrake held with no throttle and the car not rolling forward before it reverses the car (0: never; the pedals' BRAKE sets it, physics/world.js)
  },
  ASSIST: {
    LEVEL:              1.0,     // the hidden level: 0 is raw, 1 is the phone setting
    COUNTERSTEER:       0.60,    // steer added per radian of body slip, scaled by LEVEL
    COUNTERSTEER_LOCK:  40,      // degrees the assist may steer to, beyond the driver's lock
    SPIN_ANGLE:         40,      // degrees of slip where the spin guard starts
    SPIN_GAIN:          5.0,     // extra countersteer per radian past that
    SLIDE_FROM:         10,      // degrees of slide where the spin control and yaw damping start
    SLIDE_FULL:         25,      // and where they are fully on
    YAW_SOFT:           0.8,     // rad/s of yaw where the spin control starts
    YAW_MAX:            1.6,     // and where steering in is gone and the throttle fully eased
    THROTTLE_EASE:      0.9,     // share of the throttle the spin control lifts by YAW_MAX
    YAW_DAMP:           0.15,    // steer against yaw rate, per rad/s, scaled by LEVEL
    GRIP_EASE:          0.0,     // extra rear tail grip at full LEVEL (0 keeps the tuned tyre)
    ANGLE_LIMIT:        58,      // degrees of slide past which the car is turned back towards its travel
    ANGLE_PULL:         60,      // rad/s of yaw rate added per radian past the limit, per second, scaled by LEVEL
    /* The drift controller. Once the car is sliding (past DRIFT_ENTER) it
       is in a drift until the slide closes below DRIFT_EXIT. In a drift,
       steering sets the angle: full steer into the slide holds
       DRIFT_ANGLE + DRIFT_RANGE, less steer holds less, and letting go of
       the steering asks for none, so the car straightens itself (the
       natural thing to do on a phone). The handbrake holds at least
       DRIFT_ANGLE. Lifting off the throttle closes it a little. The car is
       turned towards that angle at DRIFT_HOLD, and DRIFT_DAMP resists the
       slide angle changing quickly, which stops a flick overshooting. */
    DRIFT_ENTER:        14,      // degrees
    DRIFT_MIN_SPEED:    8,       // m/s, the handbrake starts a drift above this
    DRIFT_EXIT:         6,       // degrees
    DRIFT_ANGLE:        30,      // degrees held by the handbrake, and the base of the steered angle
    DRIFT_RANGE:        16,      // more degrees with full steer into the slide
    DRIFT_LIFT:         0.5,     // share of the angle kept with the throttle off
    DRIFT_EASE_IN:      50,      // degrees a second the held drift angle may grow, so a drift builds instead of snapping in
    DRIFT_EASE_OUT:     120,     // and shrink
    DRIFT_HOLD:         40,      // rad/s of yaw rate per radian of angle error, per second
    DRIFT_DAMP:         8,       // yaw rate per unit of slide angle rate, against quick changes
    /* A drift turns and slows the car, so DRIFT through a corner carves
       an arc instead of sliding straight on into the wall. The path bends
       towards where the car points at DRIFT_CARVE rad/s per radian of
       slide, and the slide scrubs speed at DRIFT_SCRUB m/s^2 (at 45
       degrees) down to DRIFT_CRUISE, where it holds. */
    DRIFT_GRIP:         0.35,    // share of the rear's grip it keeps for as long as a drift lasts
    DRIFT_CARVE:        0.9,     // rad/s of path turn per radian of slide angle
    DRIFT_SCRUB:        9,       // m/s^2 of slowing at a 45 degree slide
    DRIFT_CRUISE:       24,      // m/s, the speed a drift settles to (54 km/h)
    DRIFT_KEEP:         0.0,     // share of the speed scrubbed by the slide that the drift gives back
    RECOVER_AFTER:      1.2,     // s stuck (slow, against a wall or facing backwards, trying to drive) before the car is put back on the track
    RECOVER_SPEED:      2.0,     // m/s, below this counts as stuck
    RECOVER_LAUNCH:     8,       // m/s, the speed the car is given back on the track
    /* PRO ONLY (briefs/PRO-CONTROLS.md, 22 November 2026). Every one is 0
       here, which leaves the drift controller and the rear's grip exactly
       as above: only a Pro profile (PROFILES below) sets them. On Pro the
       drift controller holds the angle the throttle asks for, less what
       countersteer takes off, instead of the angle the steering asks for:
       POWER_BASE + throttle * (POWER_ANGLE + POWER_STEER * steering into
       the slide) - POWER_STEER * countersteer, in degrees, never below 0.
       So the throttle widens a slide, lifting closes it, countersteer
       catches it, and full throttle with no countersteer asks for more
       than 90 degrees, a spin. POWER_SLIDE is power oversteer: in a drift
       the throttle takes this share of the rear's grip away, so lifting
       gives it back. */
    POWER_ANGLE:        0,       // degrees of drift angle full throttle asks for (0: the Easy controller)
    POWER_BASE:         0,       // degrees asked with the throttle off (at or below 0, so lifting closes the slide)
    POWER_STEER:        0,       // degrees full countersteer takes off, and full steering into the slide adds at full throttle
    POWER_CURVE:        1,       // countersteer takes POWER_STEER times its share to this power off: under 1, the first of it does the most, so any countersteer catches a slide that none would spin
    POWER_SLIDE:        0,       // share of the rear's grip in a drift that full throttle takes away (0: none)
    KICK_PRESSED:       0,       // 1: the kick only while DRIFT is held, not as it lets go (briefs/HELD-TURN.md; 0: as KICK_STEER always was)
    KICK_STEER:         0,       // the first minute's starter (briefs/FIRST-MINUTE.md): degrees of slide under which DRIFT with steering kicks the slide the way of the steering (0: the way the car is already slipping, as always)
  },
  /* THE ROAD'S SHAPE UNDER THE CAR (briefs/TRACKS-2.md): banked corners
     and the climbs to a bridge. New physics beside the handling, not a
     retune of it: on a flat road every term here is exactly zero and the
     car behaves as before. The world hands the vehicle the road's slope
     under it each step; the vehicle feels gravity's share along and
     across the road, the load the bank presses it into the road with,
     and a crest's unloading. */
  BANK: {
    GRIP:               1.0,     // share of a banked road's help the tyres get: gravity's sideways pull and the extra load into the bank (0 is flat physics)
    SLOPE:              1.0,     // share of gravity's pull along a slope: climbing slows the car, descending speeds it
    LIFT:               1.0,     // share of a crest's unloading, and a dip's extra load
    CRUISE_PER_DEG:     0.5,     // m/s added to the speed a drift settles to, per degree the road banks towards the inside of the slide
    LAYER_HEIGHT:       2.5,     // m: a wall more than this above or below the car's road is on another layer and is never touched
  },
  CAMERA: {
    DISTANCE:           8.5,     // m behind the car
    DISTANCE_SPEED:     0.045,   // extra metres per m/s
    HEIGHT:             3.8,     // m above the ground
    LOOK_AHEAD:         6.0,     // m ahead of the car the camera looks at
    LOOK_UP:            0.7,     // m above the ground
    LAG:                0.22,    // s, time constant of the heading follow
    SWING:              0.65,    // share of the drift angle the camera swings out by
    SWING_MAX:          50,      // degrees, the most it swings
    FOV:                62,      // degrees, vertical, in landscape
    FOV_PORTRAIT:       78,      // and in portrait
    FOV_SPEED:          0.5,     // degrees per m/s (was 0.35; more sense of speed)
    BOOST_FOV:          10,      // degrees more while boosting, eased in and out
    BOOST_FOV_TIME:     0.25,    // s for the boost field of view to ease
    SPEED_RUMBLE:       0,       // m of look target rumble per m/s above RUMBLE_FROM; 0 since 30 November 2026, by the author's word ("get rid of the shaking when the car gets fast"): at 0.012 the faster loan's 78 m/s swung the aim 3 to 4.5 degrees, up to 2.7 in one frame (game/test/camera/speed-shake.js). The field of view and the streaks still carry the speed; a hit still shakes (SHAKE)
    RUMBLE_FROM:        30,      // m/s
    PORTRAIT_DISTANCE:  1.05,    // multiplier on the distance in portrait
    PORTRAIT_HEIGHT:    1.25,    // and on the height
    PORTRAIT_LOOK:      1.30,    // and on the look ahead
    BRIDGE_CLEAR:       0.6,     // m the camera keeps under a bridge deck's underside while the car is on the road beneath
    BRIDGE_EDGE:        1.0,     // m past the deck's half width its parapets reach
    BRIDGE_EASE:        0.3,     // m the camera may rise per m it is outside the deck's edge, so it eases down to pass under
    SHAKE:              0.06,    // m of look target shake per m/s of impact
    SHAKE_MAX:          0.9,     // m
    SHAKE_DECAY:        6.0,     // per second
    SHAKE_HZ:           23,      // cycles per second
    NEAR:               0.5,
    FAR:                900,
    /* THE COVER LOOK'S CAMERA (briefs/COVER-LOOK.md 7): with ?look=2
       these take the place of the numbers above of the same name, before
       anything reads them (the ?tune=1 panel then edits these), so the
       car is the subject: closer and lower, a narrower view that widens
       less with speed. Without the switch they are never read. */
    LOOK: {
      DISTANCE:         6.6,     // m behind the car (8.5 without the look)
      DISTANCE_SPEED:   0.04,    // extra metres per m/s, so it still pulls back at speed (0.045)
      HEIGHT:           2.35,    // m above the ground: low, the road ahead still over the roof (3.8)
      LOOK_AHEAD:       5.0,     // m ahead of the car the camera looks at (6.0)
      LOOK_UP:          0.95,    // m above the ground it looks at: the car sits lower in the picture, more road above it (0.7)
      FOV:              56,      // degrees, vertical, in landscape (62)
      FOV_SPEED:        0.32,    // degrees per m/s: the sense of speed, with less of the car lost to it (0.5)
      FOV_PORTRAIT:     78,      // and in portrait: 74 until 23 December 2026, a little wider for the corners
      PORTRAIT_DISTANCE: 1.6,    // in portrait the view is narrow, so the camera stands further back: the car keeps about the share of the width it had (a quarter; 1.05)
      ASPECT_MAX:       1.7778,  // a screen wider than 16:9 (a phone on its side) narrows the vertical view so it sees no more across than 16:9 would: the car keeps its share
      PORTRAIT_HEIGHT:  1.45,    // and higher, for the road ahead (1.25)
      PORTRAIT_LOOK:    1.4,     // and looks further ahead (1.30)
      LEAD_T:           1.2,     // s ahead on the road the upright camera leans towards (camera/chase.js); 0 and it never leans
      LEAD_MIN:         14,      // m, the least that is
      LEAD_TURN:        0.12,    // share of the angle to it the camera goes round the car by (0.35, and as much again looking past the car, from 23 to 31 December 2026: "very jerky and unnatural")
      LEAD_MAX:         6,       // degrees, the most it goes round, eased up to and never reached (14, and up to 8 past the car, with a hard stop)
      LEAD_LAG:         0.25,    // s, each of the two stages it eases in and out through (one, of 0.35, which starts with a jolt)
      LEAD_LOST:        110,     // degrees off the road ahead at which it stops leaning (from 30 less)
    },
  },
  SCORING: {
    MIN_ANGLE:          12,      // degrees of drift before points start
    MIN_SPEED:          6,       // m/s, below this nothing scores
    RATE:               0.011,   // points per second per degree per km/h
    CHAIN_STEP:         1.2,     // seconds of drift per multiplier step (was 2.0: after play on 8 November, big chains were out of reach)
    CHAIN_MAX:          8,       // the multiplier's ceiling
    BANK_GAP:           1.5,     // seconds straight before the chain banks (was 0.7: a chain now links across a short straight into the next corner)
    HARD_HIT:           6.0,     // m/s into a wall loses the chain
    HIT_SPEED_KEEP:     0.75,    // share of speed kept through a hard hit
    PROX_DIST:          1.6,     // m from a clip wall or a cone for the proximity bonus
    PROX_BONUS:         2.0,     // multiplier on points while close
    CLEAN_SHARE:        0.65,    // a run with no wall contact earns this share of the first star, sector by sector
    PACE_SHARE:         0.4,     // and finishing at par pace this share, more the faster (so a clean run at par is one star)
    PAR_SPEED:          18,      // m/s (65 km/h), the average speed that is par for a run: a careful clean driver's pace
    PACE_CAP:           1.6,     // the pace bonus is at most this many times its value at par
    BIG_ANGLE:          45,      // degrees, the callout
    LONG_CHAIN:         8,       // seconds, the callout
  },
  CONTROLS: {
    GAMEPAD_DEADZONE:   0.12,
    PAD_EASY_FULL:      0.5,     // on Easy the stick is full lock once pushed this far past the deadzone, nothing before (since 23 November 2026, when pads moved to Easy)
    AUTO_THROTTLE:      1,       // 1: the car always drives once the player has pressed anything; no brake, DRIFT slows it (Easy, and every touch run)
    /* PRO's keys (briefs/PRO-CONTROLS.md): a key is on or off, so on Pro
       the throttle and the brake it holds ramp in and out over these times,
       counted in physics steps (input/input.js), never in frames. A
       gamepad's triggers are analogue and are not ramped. */
    THROTTLE_RAMP:      0.25,    // s for W or Up to take the throttle from nothing to full
    THROTTLE_RELEASE:   0.12,    // s for the throttle to fall back to nothing when the key is let go
    BRAKE_RAMP:         0.15,    // s for S or Down to take the brake to full
    BRAKE_RELEASE:      0.08,    // s back to nothing
    TRIGGER_DEADZONE:   0.05,    // a trigger reading this little is at rest
  },
};

/* THE PROFILES BLOCK (briefs/PRO-CONTROLS.md, 22 November 2026): how the
   player's car handles on Pro, a keyboard or a gamepad driving it with
   throttle, brake, handbrake and steering. Each variant is a named set
   of numbers layered on the player's car as the garage tunes it (its
   own overrides and its upgrades), never on TUNE itself, so a rival, a
   ghost recorded on Easy and every touch run are untouched
   (physics/profile.js). Only the keys named here change: VEHICLE and
   ASSIST set a number, SCALE multiplies the car's own (so a grip upgrade
   still counts). Three variants, from most helped to least, for the
   author to choose between by play: ?controls=pro&pro=a, b or c. rev is
   kept with a ghost: change a variant's numbers and bump its rev, and
   its old ghosts are left unplayed, as a car's rev does in the roster.
   First guesses, measured in review/controls/REPORT.md. */
export const PROFILES = {
  PRO_VARIANTS: ['a', 'b', 'c'],
  PRO_DEFAULT: 'a',            // the variant ?controls=pro drives with no ?pro=; Pro is hidden since 23 November 2026, every run is Easy without the address
  PRO_PROMPTS: {               // the first run's prompts on Pro (ui/onboard.js); the rest of their timings are LOOP.ONBOARD's
    HOLD_SLIDE:       0.6,     // s of a slide held with the throttle on before "hold the slide" counts as done
  },
  PRO: {
    /* the most helped: a firm hold, the spin control and the angle limiter
       still there but lighter than Easy's, the target growing slower, the
       car's grip on the road as on Easy, a little power oversteer */
    a: {
      name: 'Helped', rev: 1,
      VEHICLE: { TURN_LIFT: 0 },
      ASSIST: { DRIFT_HOLD: 30, POWER_ANGLE: 100, POWER_BASE: -5, POWER_STEER: 70, POWER_CURVE: 0.5, POWER_SLIDE: 0.3, DRIFT_GRIP: 0.6,
        ANGLE_LIMIT: 70, ANGLE_PULL: 8, SPIN_GAIN: 0, THROTTLE_EASE: 0.3, YAW_SOFT: 1.2, YAW_MAX: 2.4 },
      SCALE: { DRIFT_EASE_IN: 0.8 },
    },
    /* in between: a lighter hold, no spin control and no limiter, more
       power oversteer, less countersteer help on grip so a flick at speed
       starts a slide */
    b: {
      name: 'Balanced', rev: 1,
      VEHICLE: { TURN_LIFT: 0, TRACTION: 1.2 },
      ASSIST: { DRIFT_HOLD: 18, POWER_ANGLE: 100, POWER_BASE: -10, POWER_STEER: 65, POWER_CURVE: 0.5, POWER_SLIDE: 0.55, DRIFT_GRIP: 0.9,
        ANGLE_LIMIT: 95, ANGLE_PULL: 0, SPIN_GAIN: 0, THROTTLE_EASE: 0, YAW_SOFT: 9, COUNTERSTEER: 0.3, YAW_DAMP: 0.08, DRIFT_ENTER: 11 },
      SCALE: {},
    },
    /* the least helped: the hold weakest, the target growing fastest (the
       quickest spin), too much countersteer flips the car into the other
       slide, and a rear a tenth less grippy so flicks and power slides
       come easily */
    c: {
      name: 'Raw', rev: 1,
      VEHICLE: { TURN_LIFT: 0, TRACTION: 1.2 },
      ASSIST: { DRIFT_HOLD: 10, DRIFT_DAMP: 5, POWER_ANGLE: 100, POWER_BASE: -10, POWER_STEER: 65, POWER_CURVE: 0.5, POWER_SLIDE: 0.5, DRIFT_GRIP: 0.9,
        ANGLE_LIMIT: 95, ANGLE_PULL: 0, SPIN_GAIN: 0, THROTTLE_EASE: 0, YAW_SOFT: 9, COUNTERSTEER: 0.15, YAW_DAMP: 0.05, DRIFT_ENTER: 10 },
      SCALE: { MU_REAR: 0.9, DRIFT_EASE_IN: 1.5 },
    },
  },
};

/* THE FIRST MINUTE'S STARTER (briefs/FIRST-MINUTE.md, 23 November 2026,
   behind ?first=2): the starter coupe as the player drives it, layered
   on the car as the garage tunes it (its upgrades count) the way a Pro
   variant is (physics/profile.js), never on TUNE, so a rival in the
   starter (Kestrow, Sarrow) drives exactly as he did. Measured with
   scripted strangers on track 1 (game/test/first/newcomer.js,
   review/first/REPORT.md): a thumb's steering is all or nothing, and on
   the old starter a held button settled at 46 km/h on an 11 m circle
   whatever the speed (full lock at the front's limit, with TURN_LIFT
   taking 85 per cent of the drive), so strangers crawled round at 13
   m/s, dived nose first into the inside wall, stopped dead and sat
   there until they were put back. VEHICLE sets a number, SCALE
   multiplies the car's own. rev: the starter's handling revision with
   the switch (garage/roster.js carRev), so neither handling replays
   the other's ghosts; the switch's ghosts are kept under their own key
   as well (first:career:0), so nothing in a save is replaced. */
export const FIRST = {
  rev: 5,      // 5 since 6 December 2026: a turn bleeds no speed (HOLD_SCRUB 0, TURN_LIFT 0.7); 4 since 5 December 2026, evening: the career's pace (PACE); 3 the same morning: the kick only while BRAKE is held (KICK_PRESSED), so a starter ghost of 2 drove another car
  /* THE CAREER'S PACE (5 December 2026, evening, by the author's word: "on
     career we need to get rid of the first starter car(s), they're too
     slow and crap"). Out of the park a player met the career in the
     starter at 0 to 100 km/h in 2.75 s and 184 km/h flat out (the light
     hatch 2.49 s, 184), having just driven the park's loan at 1.50 s and
     282: the career was a step down from the first minute. Now every car
     on this handling, the starter and the paid cars alike, drives at the
     loan's pace, its own numbers scaled as the loan's are
     (NEWPLAY.LOAN.FAST): the starter 0 to 100 in about 2.2 s and some 245
     km/h, and the drift build with every upgrade exactly the loan. The
     ladder keeps its order and its prices; a held steer was then still
     capped at HOLD_CRUISE (no longer since 6 December 2026: a turn bleeds
     no speed, VEHICLE below). physics/profile.js handlingFor applies it; never the
     loan (it has its own), rivals (their own tunes), Pro or ?first=1;
     ?cars=1 keeps the paid cars at the old pace, the starter at this. game/test/pace/career.js measures it. */
  PACE: { SCALE: { ACCEL: 1.22, TOP_SPEED: 1.33, DRAG: 0.77 } },
  VEHICLE: {
    HOLD_GRIP:      0.9,     // a held button at speed asks for nine tenths of the front's grip: held, the car settles at 18.4 m/s on a 22 m circle (main: 12.9 m/s on 11 m), tighter than every corner of track 1 (34 m and up), so holding it always makes the corner and the thumb only has to let go (game/test/first/newcomer.js)
    HOLD_SLIP:      2,       // degrees for the tyres' own slip, so the circle is about the one asked for
    HOLD_RATE:      9,       // shares of the held angle a second (the plain starter turns in at 3.2 locks a second, so full steer took a third of a second to reach a lock five times the held one): a tap of 100 ms turns the car 3.4, 2.8 and 2.2 degrees at 14, 20 and 25 m/s, and 200 ms 6.7, 6.9 and 5.4 (main: 3.3 to 3.4, and 8.6 to 11)
    HOLD_RETURN:    12,      // and lets go as quickly (5)
    HOLD_CRUISE:    19,      // m/s a held turn bleeds down towards (68 km/h; par pace is 18), instead of TURN_LIFT's 13
    /* NO SPEED LOST TO A TURN (6 December 2026, the author, after play in
       the hatch on a phone upright: "the car slows down significantly when
       I turn it. It shouldn't do that - it should only slow when I hit
       brake"). The held turn's scrub had bled a held steer down to
       HOLD_CRUISE (19 m/s, 68 km/h) at 14 m/s^2 after 0.3 s, and on the
       slider (NEWPLAY.PADS) at 32 m/s^2 after 0.15 s from three tenths of
       the way over, down to 27 m/s (96 km/h) at half over: every car,
       from any speed, pinned there in a fraction of a second
       (game/test/turn/speed.js). Now none: HOLD_SCRUB 0, so HOLD_CRUISE
       and HOLD_AFTER are never read, and the drive eases off a little less
       at full steer (TURN_LIFT 0.7, TUNE's 0.85), so a turn held on GO
       keeps its speed (it lost up to 2.8 m/s over 3 s at 0.85) and never
       gathers the straight's. Speed into a corner is now the player's to
       shed with BRAKE. The cost, measured: scripted strangers on the slider
       on track 1, who hold GO and seldom brake, meet a wall 9 times a lap
       (was 2.33) and 6 in 10 earn a star (was 10), with no put backs
       (game/test/newplay/pads.js); on the keys 8.33 a lap and a star in 8
       of 10 (first/newcomer.js --only keys-easy). */
    HOLD_SCRUB:     0,
    HOLD_AFTER:     0.3,     // read only with HOLD_SCRUB above 0
    TURN_LIFT:      0.7,     // share of the drive eased off at full steer on grip (TUNE 0.85): a held turn on GO neither slows nor gathers speed
    TURN_LIFT_FROM: 15,      // m/s the held turn's drive cut starts at (was 10, which held every held turn to 46 km/h)
    WALL_KIND:      0.75,    // a wall met keeps three quarters of the speed, along the wall
    WALL_NOSE:      10,      // degrees into a wall before the nose is turned along it
    WALL_TURN:      3,       // rad/s per radian: the nose comes round in about a third of a second (6 swung it at 200 degrees a second; 2 left more scrapes)
  },
  ASSIST: {
    /* the kick only while BRAKE is held (5 December 2026), as on the paid
       cars since the held turn: with it live while BRAKE eased off, the
       catch every driver makes after a kick, the slider the other way,
       swung the slide round the other way and it ended in 0.25 s (0.6 to
       0.8 s without; game/test/slide/hold.js). Countersteer still closes
       a slide: holding it instead, as a drift game's would, put the
       scripted strangers on the slider into track 1's walls 3.7 to 5
       times a lap against 2, their late thumbs overshooting into a held
       slide (newplay/pads.js); BRAKE held is what holds a slide
       (NEWPLAY.PADS BRAKE_DRIVES). */
    KICK_PRESSED:   1,
    KICK_STEER:     12,      // DRIFT with steering kicks the slide the way the thumb steers, unless a slide of 12 degrees or more is already going (a weave's leftover slip sent half the strangers' slides the wrong way, into the outside wall)
    DRIFT_CARVE:    0.55,    // was 0.9: a full slide at a stranger's 17 to 19 m/s carved a 24 to 26 m circle, inside every corner of track 1 (34 to 75 m), into the inside wall; now about 40 m. With a thumb's hands on track 1 the scripted slide player scores 5,111 (main 3,220), the mixed 1,816 (1,952) and the grip 536 (564); the scripted drifter, whose steering is a stick's, 517 with 1 from slides (895 with 383): open (game/test/first/stars.js)
  },
  /* career track 1's star targets with the switch (main.js firstTargets; everything else's are as they were). Main's are 450, 900 and 1,580: with the starter above, 5 of 10 strangers' first runs reached 450 (main's own strangers 1); at 380, 9 of 10 (game/test/first/stars.js). Two and three stars are unchanged and the careful scripted driver still earns one */
  /* 22 December 2026: track 1 is two laps, not three (CAREER's laps in loop/modes.js), and its stars ask two thirds, the first a little under: ten scripted strangers scored 220 to 485 over two laps, so 200 is a star for all ten in 43 s (250 was 8 of 10; newplay/pads.js) */
  STARS:            [200, 600, 1050],
  SHOP_PAINT:       'amber',   // the paint the results offer when the coins buy nothing dearer: the cover car's colour
  /* the first run's prompts with the switch (ui/onboard.js): measured with strangers' thumbs, the slide prompt 45 m before track 1's first corner (reached at about 28 m/s) and the brake prompt wherever it fell put them in the walls three times a lap, against once in three laps with the prompts skipped */
  ONBOARD: {
    DRIFT_AFTER:    1,       // corners driven before the slide prompt may come (then LOOP.ONBOARD.DRIFT_LEAD before the next, as always)
    DRIFT_WAIT:     34,      // s after steering is done the slide prompt comes anyway, wherever the car is (main's LOOP.ONBOARD.DRIFT_WAIT is 4: it came on the first straight)
    BRAKE_LEAD:     40,      // m before a corner the brake prompt comes, once the slide is done
    BRAKE_SPEED:    21,      // m/s the car must be doing there (76 km/h): the brake is shown where it helps
    BRAKE_WAIT:     12,      // s after the slide it comes anyway
  },
  SCALE: {},
};

/* THE NEW PLAYER (briefs/NEW-PLAYER.md, 29 November 2026, behind its
   switches, src/newplay.js). LOAN is the car a brand new player drives
   in the stunt park with ?start=park: the cover car, lent for the park
   and never written to the save (main.js startFree). */
export const NEWPLAY = {
  /* THE NEW PLAYER'S STARTER IN THE LOAN'S COLOUR (6 December 2026, by the
     author's word: "once the new player starts the first mission of the
     career, their car should be coloured yellow to make the transition
     from the stunt park car to the career car less jarring"). A save with
     no career run, the starter alone and in its own cyan, has the starter
     painted this as its first career run starts (main.js startRun, with
     newplay.js CLEAN); kept, as any paint is. */
  STARTER_PAINT: 'amber',
  LOAN: {
    car:   'driftbuild',                                  // the drift build, the dearest car
    paint: 'amber',                                       // as on the cover (brand/covers/hero-*)
    up:    { power: 3, grip: 3, steer: 3 },               // every upgrade step
    look:  { wheels: 'blades', glow: 'violet', smoke: 'standard' },   // tri-blade wheels and the violet underglow, as on the cover
    first: true,                                          // it drives on round 2's handling (FIRST over the car), by the author's word on 29 November 2026: as briefed, without it, ten scripted newcomers won 2 park levels in 3 minutes against the starter's 4, earned 160 coins against 530 and were put back on the road 5 times against 2; with it 4 levels, 530 coins, 1 put back (game/test/newplay/loan.js, review/newplay/loan-with-round2-handling.json)
    /* about 30 per cent faster in a straight line, with the park twice the size (briefs/PARK-2.md, ?park=2; park/loan.js layers it over the loan's handling, never TUNE or the roster). On main's loan 0 to 100 km/h takes 1.96 s and the top speed is 216 km/h, held back by the drag (DRAG times v squared against a drive that falls to nothing at TOP_SPEED). ACCEL alone moves the launch, TOP_SPEED and DRAG together the top: 1.51 s and 281 km/h (game/test/park2/speed.js). A held steer was then capped at FIRST's HOLD_CRUISE (19 m/s); since 6 December 2026 a turn bleeds no speed (FIRST.VEHICLE) */
    FAST: {
      SCALE: { ACCEL: 1.22, TOP_SPEED: 1.33, DRAG: 0.77 },
    },
  },
  /* the touch profile of the slider and the pedals (?pads=2): the
     player's car as a run driven by the slider handles it, layered on
     the car as the garage tunes it and, for the starter, on FIRST's
     handling, as FIRST is (physics/profile.js). rev is kept with its
     ghosts (pads: keys), so a change here leaves the old ones unraced */
  PADS: {
    rev: 6,                // 6 since 6 December 2026: a turn bleeds no speed (FIRST.VEHICLE's note); 5 since 5 December 2026, night: BRAKE drives only above DRIFT_MIN_SPEED (vehicle.js); 4 the same evening: a held turn bleeds sooner and harder (HOLD_SCRUB, HOLD_AFTER), with the career's pace; 3 the same morning: BRAKE drives in a slide (BRAKE_DRIVES); 2 since 30 November 2026: BRAKE reverses a stopped car, so a run of rev 1 that held BRAKE at a standstill would not replay
    VEHICLE: {
      /* PART_FROM and PART_CRUISE (a slider past three tenths bleeding
         speed) and the harder held turn's scrub below are gone since 6
         December 2026: a turn bleeds no speed (FIRST.VEHICLE's note) */
      /* 5 December 2026, after the author: "it's impossible to hold a slide
         for longer than about a second". One thumb works GO and BRAKE, so a
         slide held on BRAKE, as the buttons' DRIFT always held one, had no
         throttle: the slide ended with the speed, 1.2 to 1.9 s after the
         kick in every car (game/test/slide/hold.js). Now BRAKE held with
         the slider over drives as GO does while the car slides, so BRAKE
         holds the slide (2.9 to 5.1 s with the slider all the way over,
         4.1 to 6 half over, slowing as it goes) and the slider aims it;
         BRAKE alone still brakes, and still reverses a stopped car. Tried
         and dropped: BRAKE also giving the full drive and the rear its
         drift grip (a slide held 6 s at 12 to 21 m/s), which put the
         strangers on track 1 into the walls 3.67 times a lap against 2.
         With this, they meet the bars as before (newplay/pads.js: a star
         in 10 of 10, 2 wall contacts a lap, worst 6.67, no put backs). */
      BRAKE_DRIVES: 1,
      BRAKE_REVERSE: 0.25, // s of BRAKE held, GO let go and the car stopped before it reverses (the author, 30 November 2026: a car stuck facing a wall); short enough to feel at once, long enough that a stop does not lurch backwards
    },
    ASSIST: {},
    SCALE: {},
  },
};

/* EVERY CAR ON ROUND 2'S HANDLING (briefs/ALL-CARS.md, 4 December 2026,
   behind ?cars=2, src/cars2.js): the four paid cars, as the player
   drives them on Easy or on the slider and pedals, get FIRST's VEHICLE
   and ASSIST over the car as the garage tunes it (its own numbers and
   its upgrades), as the starter does, then CAR's numbers for that car
   over that, the same way (VEHICLE sets a number, SCALE multiplies the
   handling's own; physics/profile.js). Never TUNE, never the roster's
   own numbers, never a rival (a rival builds his own tune and never
   comes through handlingFor), never the park's loan (NEWPLAY.LOAN keeps
   FIRST alone). Pro keeps every car as it was.
   SHIP: the cars the switch puts on round 2's handling. A car not in it
   is stopped: it keeps main's handling, switch or not (physics/profile.js
   cars2Car, garage/roster.js carRev). ALL FOUR, by the author's word
   (4 December 2026) that every build is merged and reviewed on the live
   site, and the default since 5 December 2026 by his word (src/cars2.js;
   ?cars=1 for every car as before). The
   held turn's session left it empty, as its measures support
   (briefs/HELD-TURN.md, review/held/REPORT.md). The first attempt (crazygames-all-cars) stopped every car: the
   strong look-ahead driver lost Sarrow in the hatch, the full fastback
   and the full drift build to the held turn and the kick. With this
   round's held turn (CAR below) he keeps 313 of main's 314 wins over
   four runs of every rival in every car, on Easy and on the slider
   (game/test/held/bar.js); what still fails: his best time slower than
   main's own band in the plain drift build on Kestrow's track, the full
   hatch on Tolvo's, both tourers on four tracks, and the one lost win
   (the full hatch against Sarrow on Easy, one run of four); and the
   newcomers' bar on Pro track 1, Legend track 5 and in the park, where
   every car (the first attempt's too) shows more spins at a kind wall
   than without the switch or more camera cuts than the starter. The
   probes put the cars in SHIP in the page to measure the switch's
   working.
   REV: each car's handling revision with the switch (garage/roster.js
   carRev): 100 and up, so it never meets a roster revision; bump a
   car's when its numbers here change, so its old ghosts are not raced.
   CAR: a car's own numbers, only where a measure in game/test/cars2/
   failed with FIRST's alone; each says what it does and what measured
   it. */
export const CARS2 = {
  SHIP: ['hatch', 'tourer', 'fastback', 'driftbuild'],
  /* 102 since 4 December 2026 (briefs/HELD-TURN.md): the held turn's clock and the pressed kick below change the handling, so ghosts recorded on the first attempt's 101 are not raced */
  REV: { hatch: 105, tourer: 105, fastback: 105, driftbuild: 105 },   // 105 since 6 December 2026: a turn bleeds no speed (FIRST.VEHICLE's note); 104 since 5 December 2026, night: a wall starts no drift (WALL_NO_DRIFT, CAR below); 103 the same evening: the career's pace (FIRST.PACE)
  CAR: {
    /* DRIFT_CARVE 0.9 on every paid car (measured, not shipped: SHIP above): the car's own carve (TUNE's), not
       FIRST's 0.55. FIRST widened the starter's slides because a stranger's
       slide at 17 to 19 m/s on track 1 carved inside every corner; a paid
       car slides faster, and with FIRST's carve the strong look-ahead
       driver, fully upgraded, lost 3 to 20 per cent of his time against
       every rival and the full fastback, the full drift build and the full
       tourer lost Dovane, Sarrow and Varsk (game/test/cars2/expert.js,
       review/cars2/expert-bar-first*.json); with it his time is main's or
       better against five of six (expert-bar-carve*.json), and the scripted
       newcomers on the slider still meet fewer walls, are never put back
       and see fewer camera cuts than without the switch on every career
       track measured (newcomer.js, newcomer-carve.json) */
    /* THE HELD TURN (briefs/HELD-TURN.md, 4 December 2026), the same on
       every paid car (game/test/held/, review/held/REPORT.md). On the
       first attempt the strong look-ahead driver lost Sarrow in the
       hatch, the full fastback and the full drift build; neither the cap
       alone nor the kick alone taken out won him back, both did.
       HELD: the held turn's cap closes in over a steer held past its
       angle, from 0.05 s to 0.3 s of it, and lets go again at twice that
       rate: strangers hold one past the held angle for 0.7 s at the
       median, the strong driver for 0.06 to 0.13 s, so he keeps the
       car's own steering and they get round 2's held turn; 200 ms taps at
       20 to 30 m/s turn 5.9 to 8.7 degrees (the first attempt 4.2 to
       8.2, main 6.8 to 11.1; game/test/held/taps.js).
       KICK_PRESSED: the kick only while DRIFT is held. On the first
       attempt's handling the kick turned the strong driver's slide the
       other way on Sarrow's track in 2,486 steps, 91 in 100 of them
       after he had let go of DRIFT; it turned the strangers' in 2,300,
       90 in 100 while they held it.
       WALL_NO_DRIFT (5 December 2026, night): for 0.4 s after the kind
       wall's touch, on a track, a slip starts no drift (world.js,
       vehicle.js). The travel put along the wall while the nose came
       round read as a slide starting, and the drift controller held it:
       the newcomers' spins at the wall on Pro and Legend in the paid cars.
       Strangers on the slider in the hatch and the full tourer on Pro
       track 1 and Legend track 5 (6 runs each, at the career's pace):
       spins 8 to 2 in all, camera cuts 11 to 4, contacts about the same
       (cars2/newcomer.js, review/cars2/newcomer-wallbase.json,
       -wallnodrift.json). Not in the park (world.js), where it cut no
       spins and put cars back more; not on the starter (FIRST), on which
       it raised track 1's contacts on the slider from 2.33 a lap to 3.33
       (newplay/pads.js). */
    hatch:      { VEHICLE: { HELD_FROM: 0.05, HELD_FULL: 0.3, HELD_EASE: 2, WALL_NO_DRIFT: 0.4 }, ASSIST: { DRIFT_CARVE: 0.9, KICK_PRESSED: 1 } },
    tourer:     { VEHICLE: { HELD_FROM: 0.05, HELD_FULL: 0.3, HELD_EASE: 2, WALL_NO_DRIFT: 0.4 }, ASSIST: { DRIFT_CARVE: 0.9, KICK_PRESSED: 1 } },
    fastback:   { VEHICLE: { HELD_FROM: 0.05, HELD_FULL: 0.3, HELD_EASE: 2, WALL_NO_DRIFT: 0.4 }, ASSIST: { DRIFT_CARVE: 0.9, KICK_PRESSED: 1 } },
    driftbuild: { VEHICLE: { HELD_FROM: 0.05, HELD_FULL: 0.3, HELD_EASE: 2, WALL_NO_DRIFT: 0.4 }, ASSIST: { DRIFT_CARVE: 0.9, KICK_PRESSED: 1 } },
  },
};

/* What the ?tune=1 panel shows: path, label, min, max, step. */
export const PANEL = [
  ['VEHICLE.ACCEL',          'accel m/s2',        3,   16,  0.5],
  ['VEHICLE.TOP_SPEED',      'top speed m/s',    25,   70,  1],
  ['VEHICLE.MU_FRONT',       'grip front',      0.6,  2.5,  0.05],
  ['VEHICLE.MU_REAR',        'grip rear',       0.6,  2.5,  0.05],
  ['VEHICLE.TAIL_REAR',      'rear slide grip', 0.4,  1.0,  0.02],
  ['VEHICLE.TAIL_FRONT',     'front slide grip',0.4,  1.0,  0.02],
  ['VEHICLE.PEAK_ANGLE_REAR','rear peak deg',     4,   16,  0.5],
  ['VEHICLE.SPIN_GRIP',      'wheelspin grip',  0.2,  1.0,  0.05],
  ['VEHICLE.HANDBRAKE_GRIP', 'handbrake grip',  0.1,  0.8,  0.05],
  ['VEHICLE.HANDBRAKE_RELEASE','hb release s',  0.0,  0.8,  0.05],
  ['VEHICLE.LOCK',           'lock deg',         15,   45,  1],
  ['VEHICLE.LOCK_AT_SPEED',  'lock at speed',     5,   30,  1],
  ['VEHICLE.STEER_RATE',     'steer rate',        1,    8,  0.2],
  ['VEHICLE.INERTIA_FACTOR', 'yaw inertia',     0.5,  1.6,  0.05],
  ['VEHICLE.CG_TO_FRONT',    'cg to front m',   0.9,  1.6,  0.05],
  ['VEHICLE.BRAKE',          'brake m/s2',        6,   24,  1],
  ['VEHICLE.TRACTION',       'launch traction', 1.0,  2.5,  0.1],
  ['VEHICLE.TURN_LIFT',      'turn eases drive',  0,    1,  0.05],
  ['VEHICLE.BOOST_MAX',      'drift boost s (0 off)', 0, 2.5, 0.1],
  ['VEHICLE.BOOST_ACCEL',    'boost push m/s2',   0,   16,  0.5],
  ['VEHICLE.WALL_SPIN',      'wall spin',         0,    1,  0.05],
  ['ASSIST.LEVEL',           'assist level',      0,    1,  0.05],
  ['ASSIST.COUNTERSTEER',    'countersteer',      0,    2,  0.05],
  ['ASSIST.YAW_DAMP',        'yaw damp',          0,  0.4,  0.01],
  ['ASSIST.SPIN_ANGLE',      'spin guard deg',   30,   90,  1],
  ['ASSIST.YAW_SOFT',        'spin ctrl from',  0.5,    3,  0.1],
  ['ASSIST.YAW_MAX',         'spin ctrl full',    1,    4,  0.1],
  ['ASSIST.THROTTLE_EASE',   'spin ctrl lift',    0,    1,  0.05],
  ['ASSIST.ANGLE_LIMIT',     'max angle deg',    30,   90,  1],
  ['ASSIST.DRIFT_ANGLE',     'drift angle deg',  15,   50,  1],
  ['ASSIST.DRIFT_RANGE',     'drift steer range', 0,   35,  1],
  ['ASSIST.DRIFT_HOLD',      'drift hold',        0,   60,  1],
  ['ASSIST.DRIFT_EASE_IN',   'drift ease in deg/s', 20, 200, 5],
  ['VEHICLE.HANDBRAKE_ENGAGE','drift engage s',   0,  0.6, 0.05],
  ['ASSIST.DRIFT_CARVE',     'drift carve',       0,    3,  0.1],
  ['ASSIST.DRIFT_GRIP',      'drift rear grip',   0.2,  1,  0.05],
  ['ASSIST.DRIFT_SCRUB',     'drift slows m/s2',  0,   20,  0.5],
  ['ASSIST.DRIFT_CRUISE',    'drift speed m/s',   6,   30,  1],
  ['VEHICLE.HANDBRAKE_DECEL','drift brake m/s2',  2,   16,  0.5],
  ['ASSIST.ANGLE_PULL',      'angle pull',        0,   20,  0.5],
  ['CAMERA.DISTANCE',        'cam distance',      4,   16,  0.5],
  ['CAMERA.HEIGHT',          'cam height',        1,    9,  0.1],
  ['CAMERA.LOOK_AHEAD',      'cam look ahead',    0,   16,  0.5],
  ['CAMERA.LAG',             'cam lag s',      0.02,  0.8,  0.02],
  ['CAMERA.SWING',           'cam swing',         0,    1,  0.05],
  ['CAMERA.FOV',             'fov landscape',    40,   95,  1],
  ['CAMERA.FOV_PORTRAIT',    'fov portrait',     50,  110,  1],
  ['CAMERA.FOV_SPEED',       'fov per m/s',       0,    1,  0.05],
  ['SCORING.MIN_ANGLE',      'score min angle',   5,   25,  1],
  ['BANK.GRIP',              'bank grip',         0,    1,  0.05],
  ['BANK.CRUISE_PER_DEG',    'bank drift m/s per deg', 0, 1.5, 0.05],
];

/* Read and write by dotted path, for the panel and the probes. */
export function tuneGet(path) { const [g, k] = path.split('.'); return TUNE[g][k]; }
export function tuneSet(path, v) { const [g, k] = path.split('.'); TUNE[g][k] = v; }
export function tuneDefaults() { return JSON.parse(JSON.stringify(DEFAULTS)); }
/* the cover look's camera (CAMERA.LOOK) in place, before the defaults are taken, so the panel's reset keeps it */
if (LOOK_ON) Object.assign(TUNE.CAMERA, TUNE.CAMERA.LOOK);
const DEFAULTS = JSON.parse(JSON.stringify(TUNE));

/* THE TURN (src/turn.js; the default since 7 December 2026, ?turn=1 the game before it, and
   nothing here is read). VEHICLE is layered over the player's car on
   round 2's handling, the starter, every paid car and the park's loan,
   on Easy and on the slider and pedals (physics/profile.js handlingFor),
   never Pro, rivals or TUNE; its two numbers are not in TUNE.VEHICLE at
   all, so the baseline's cars do not carry them. CRUISE is the throttle
   the car holds by itself (main.js, turn.js cruiseThrottle). rev is
   added to the car's handling revision with the switch (garage/roster.js
   carRev), so neither side replays the other's ghosts.
   Scripted strangers on the slider alone, track 1, 20 of them, 3 laps
   (game/test/turn2/walls.js): walls a lap 9.5 (worst 21.67) without,
   1.33 (worst 5.33) with; a lap takes 18 s against 20, because the car
   goes round the corners instead of along the walls. Tried: the cruise
   alone at 24 to 30 m/s, 5.7 to 12.8 a lap (the tyres' 23 to 25 m/s
   through a 34 m corner is too near it); the grip alone, 5.7 a lap at
   twice the grip and 2 at four times, with corners entered at 55 m/s;
   a cruise of 36 m/s and up needs two and a half times the grip; a
   gentle scrub of 4 to 14 m/s^2 in a held turn, which bends the
   author's word, 7 to 11 a lap. */
export const TURN = {
  rev: 1,
  VEHICLE: {
    TURN_RADIUS:   34,     // m: at speed a held steer on grip asks for a circle no wider than this (track 1's tightest corner; the baseline's held turn is 64 m at 32 m/s and 100 m at 40)
    TURN_GRIP_MAX: 2,      // the most the tyres' grip is multiplied by for it: 34 m up to 33 m/s (119 km/h), wider above, 50 m at 40 m/s
  },
  /* THE HELD SLIDE LET GO (1 January 2027, by the author's word, after two
     of the first three answers to "What would you change?" were
     "Steering"). BRAKE with any steering held a slide of DRIFT_ANGLE or
     more the way it was already going, so steering left in a right hand
     slide did nothing while BRAKE was down: the car went on round to the
     right at 44 degrees a second for as long as both were held, on keys
     and on the slider. Now, once BRAKE has held the slide for HOLD_LET
     seconds, steering the other way by more than HOLD_LET_STEER lets it
     go, and the kick (KICK_STEER) swings it across: the car turns the way
     it is steered 0.2 s later. A tap of BRAKE, a thumb's weave and a light
     catch hold the slide as they always did (the rivals tap it for 0.1 to
     0.34 s). Like the two above these are not in TUNE at all, so nobody
     else's car carries them, and rev is not raised for them: a ghost from
     before says so itself and replays as it was driven (letgo,
     loop/ghost.js), so nobody lost one. game/test/slide/letgo.js */
  ASSIST: {
    HOLD_LET:       0.45,  // s of BRAKE held in a slide before the other way lets it go; 0 or none: never
    HOLD_LET_STEER: 0.5,   // how far the other way: more than this share of the steering (on the slider, the thumb two thirds of the way over)
  },
  SCALE: {},
  CRUISE: {
    SPEED: 30,             // m/s (108 km/h) up to which the throttle the car holds by itself is full
    BAND:  3,              // m/s above it over which it eases to nothing: the car settles near 32.5 m/s (117 km/h), inside what TURN_RADIUS turns
  },
};

/* RACING ANOTHER PERSON (briefs/VERSUS.md, 24 December 2026; src/versus/).
   Nothing outside the mode reads any of this: every other car, rival,
   ghost and leaderboard run is the same to the bit.

   CAR is layered over the one car everyone drives in this mode, the
   starter as a phone drives it in the career (versus/car.js). Why it is
   not the career's car to the number: there, a held turn on GO takes a 34
   m corner flat out (TURN_GRIP_MAX 2), so a driver who never slides loses
   nothing and a slide, settling at 24 m/s, loses half a second a corner
   that no boost gives back on straights of 36 to 90 m (measured: the best
   sliding driver level with the best that never slides at any boost
   tried). So here a slide keeps its speed (DRIFT_CRUISE, DRIFT_SCRUB) and
   bends a little tighter than the paid cars' do (DRIFT_CARVE), and the
   held turn's help is a little less, with the speed the slider holds by
   itself (CRUISE, in place of TURN.CRUISE) lower to match, so a newcomer
   who only steers stays on the road as in the career.
   THE ANGLE IS THE PLAYER'S (DRIFT_ANGLE, DRIFT_RANGE). As first built, a
   slide was 30 degrees at the lightest touch and 46 at the most, too far
   round for the wider bends, and a hard hit emptied the tank: it paid the
   scripted driver well, and cost ordinary hands half a second to six a
   race (the independent test, 24 December 2026: the same person, with the
   same mistakes, once only steering and once sliding too). From 16 to 40,
   with most of the tank kept through a hit, the same people are one to
   five seconds quicker by sliding, on every track of the set.
   BOOST is what a slide earns (versus/boost.js). game/test/versus/boost.js
   and people.js are the measure of all of it. */
export const VERSUS = {
  CAR: {
    VEHICLE: {
      BOOST_MIN_DRIFT: 1e9,  // the physics' own slingshot, which fires mid corner, never: the push is given by versus/boost.js
      BOOST_ACCEL:   16,     // m/s^2 of extra drive while the boost pushes
      BOOST_TOP:     18,     // m/s added to the top speed meanwhile
      TURN_GRIP_MAX: 1.6,    // TURN's 2: a held turn on grip takes a 34 m corner at 29 m/s, not 33
    },
    ASSIST: {
      DRIFT_CRUISE:  33,     // m/s a slide settles to (24)
      DRIFT_SCRUB:   7,      // m/s^2 it slows at above that (9)
      DRIFT_CARVE:   1.1,    // rad/s its path bends per radian of slide (0.55; the paid cars 0.9)
      DRIFT_ANGLE:   16,     // degrees a slide holds at a light touch (30)
      DRIFT_RANGE:   24,     // and how many more at a full push (16)
    },
    SCALE: {},
  },
  CRUISE: { SPEED: 27.5, BAND: 3 },   // the throttle the slider holds by itself, on grip: full to 27.5 m/s, nothing by 30.5 (110 km/h); in a slide and through a boost it is full
  BOOST: {
    MAX:        3,           // s of push the tank holds
    PER_CORNER: 1.6,         // s of push for every 90 degrees of road slid through
    SLIDE_MIN:  20,          // degrees of road a slide has carried round before it counts: a newcomer's odd twitch earns nothing, which kept them off the walls it was pushing them into
    MIN_ANGLE:  12,          // degrees of slide before it fills (as the score's)
    MIN_SPEED:  8,           // m/s
    KEEP:       0.75,        // of the tank, after a hard hit: the wall has cost the time already
    BEND_NEAR:  8,           // m either side of the car the road's bend is read over
    STRAIGHT_R: 150,         // m: a road bending less than this counts as straight
    SEE:        160,         // m ahead the road is read
    SETTLED:    8,           // degrees of slide or less, for SETTLE_T s, before it may push
    SETTLE_T:   0.08,
    NOSE:       14,          // degrees the car may point off the road's own line
    FIRE_MIN:   0.2,         // s in the tank before it pushes
    START_M:    26,          // m of straight ahead it needs to begin, or START_T s at the car's speed if that is more
    START_T:    0.9,
    STOP_M:     10,          // and it stops this short of the bend, or STOP_T s
    STOP_T:     0.5,
  },
  CATCH_UP: 36,              // physics steps (0.3 s) a frame may make up on the race's clock; a phone that stalls longer has lost the rest of the time, and its race goes on from there
  /* what a win adds to the coins of the points (LOOP.COIN_PER_POINT, as in the career), and never for a race the other gave up. A paint is 60, an upgrade's first step 400 */
  COINS: { WIN: 60, QUICK: 30 },   // over a person; over a recorded run or a rival
};

/* THE GAME LOOP BLOCK: everything tunable about a run that is not the
   car's feel. The countdown, the lap count, how a run's score turns into
   stars and coins, what cars and paint cost, and how the ghost looks.
   Nothing here is balanced yet; the numbers are a first guess for the
   author to play against, and the loop probes report what the scripted
   drifter scores against the star targets. */
export const LOOP = {
  COUNTDOWN:          3.0,     // s, 3 2 1 then GO
  GO_SHOWN:           0.8,     // s the GO stays up after the car is released
  LAPS:               3,       // laps of a circuit (the daily, the Lab, Pro and Legend; Rookie's run 2, CAREER's laps in loop/modes.js)
  CHECKPOINTS:        3,       // per lap when a track names none (the test track)
  RESULTS_LOCKOUT:    0.7,     // s before the results screen takes the go again input
  FINISH_SETTLE:      0.35,    // s after the line before the open chain is banked and the results shown
  STAR_RATE:          0.3,     // points per metre of run (length times laps) for the first star (was 0.55: after play on 7 November, too hard to progress)
  STAR_LEVELS:        [1, 2, 3.5],   // the three targets as multiples of the first (was 1, 2.2, 4)
  STAR_HARD_EASE:     0.3,     // a track of difficulty d asks (1 - d x this) of the rate: tighter tracks score less per metre
  COIN_PER_POINT:     0.1,     // coins from the score (was 0.02: after play on 8 November, a whole career earned too little to buy a car)
  COIN_PER_STAR:      30,      // and for each star earned, every time (was 25)
  NEW_STAR_BONUS:     100,     // and once more for each star newly won on a track or the day's daily
  DAILY_BONUS:        1.5,     // the daily drift pays this much more
  PAINT_PRICE:        60,      // coins for a paint other than the car's own
  /* THE GARAGE'S COSMETICS (briefs/GARAGE.md, 14 November 2026): wheels,
     underglow and tyre smoke colour, bought per car and kept per car;
     none of them is read by the physics or the score. Prices in coins,
     by item id (garage/cosmetics.js has the items): the fifteen together
     come to 7,500, about what one clean pass of a chapter pays, and no
     one item is over 1,500. First guesses for the author's play. */
  COSMETICS: {
    WHEELS: { daggers: 500, turbines: 650, discs: 800, fours: 950, blades: 1200 },
    GLOW:   { aqua: 300, lime: 300, amber: 350, magenta: 350, violet: 400 },
    SMOKE:  { aqua: 300, lime: 300, tangerine: 350, rose: 350, violet: 400 },
  },
  GARAGE_TIP_LOSSES: 2,       // races lost to one rival in a visit before the results put GARAGE first (a rival in a dearer car says so from the first)
  UPGRADE_PRICES:     [400, 900, 1800],  // coins for each step of an upgrade, the same for every car (were 250, 500 and 900, and the cars 900, 1,800, 3,200 and 6,000: after play on 14 November the author had the fastback bought and upgraded by the start of Pro and never had to drive anything twice. One clean pass of a chapter pays about 7,500, so the fastback now comes near the end of Pro)
  UPGRADE: {                   // what each step does, as a share of the car's own value
    POWER_ACCEL:      0.06,    // power: drive, per step
    POWER_TOP:        0.04,    // and top speed
    GRIP:             0.04,    // grip: both axles' peak grip, per step
    STEER_LOCK:       0.07,    // steering: lock at a standstill and at speed, per step
    STEER_RATE:       0.07,    // and how fast it turns in
  },
  GHOST_OPACITY:      0.38,
  GHOST_TINT:         0xdfe6ff,
  GHOST_MIN_STEPS:    120,     // a run shorter than a second is not a ghost
  SAVE_VERSION:       1,
  FREE_TRACK:         'park',
  /* TRACK MISSIONS (briefs/RETENTION.md 2): three per career track and
     per daily, chosen from the track's seed and features, paid in coins
     the first time each is done. First guesses for the author to tune.
     Targets scale with the track: a hold from its longest corner, a
     chain and a time from its first star and par pace, clips from its
     clipping zones. */
  MISSIONS: {
    COINS:            60,      // coins the first time a mission is done
    HOLD_SPEED:       24,      // m/s a drift settles to (ASSIST.DRIFT_CRUISE): a corner of L metres is L / this seconds of slide
    HOLD_SHARE:       0.6,     // share of the longest corner's slide time to hold
    HOLD_RANGE:       [2, 4],  // s, the hold target is kept inside this
    CHAIN_SHARE:      0.25,    // one banked chain worth this share of the first star
    CHAIN_MIN:        100,     // points, at least
    CLIP_SHARE:       0.5,     // share of the track's clipping zones to clip (drift close to), at least 2 where there are 2
    TIME_FACTOR:      0.95,    // finish inside this share of par time (run metres at SCORING.PAR_SPEED)
    MULT:             [2, 3],  // the multiplier to reach, easy and hard tracks (x4 was never reached by a scripted driver)
    SHOWN:            2.5,     // s the mission list stays after GO
  },
  /* THE STUNT PARK (briefs/PLAYGROUND.md, 14 November 2026): free
     drift's ground, with eight challenges that each have three levels
     (bronze, silver, gold), each level paid once and never again. No
     timer and nothing else is paid there. TARGETS are what each level
     asks, in the challenge's own unit; COINS what each pays: all 24
     together come to 7,500, about one clean pass of a chapter. The
     park's shape is PARK in park/layout.js. First guesses for the
     author's play; review/park/REPORT.md says which levels a scripted
     driver with a player's hands reached, and in which car. */
  PARK: {
    TARGETS: {
      donut:  [1, 4, 10],         // full turns round the donut pillar in one slide
      eight:  [2, 4, 8],          // links of the figure eight in one chain (two links are one whole eight)
      slalom: [2, 4, 6],          // cones passed on alternate sides (six cones 50 m apart since 10 December 2026; were 3, 5 and 7 of seven 30 m apart in the park twice the size, as they still are in the park before it, where all seven stand); a cone knocked no longer starts the count again
      wall:   [10, 25, 50],       // m slid close beside the long wall, a scrape allowed (8 December 2026, the author on a desktop: "far too difficult"; were 15, 40 and 90 with no touch allowed and a 6 m lane). Before that: (round the inside of its curve is about 65 m a lap). Were 20, 60 and 140 with a 2.5 m lane: after play on 15 November the author, in the best car fully upgraded, never passed 20 m in many tries
      gate:   [55, 85, 110],      // km/h through a gate, sideways
      slide:  [100, 400, 1200],   // m in one unbroken slide
      chain:  [400, 2500, 10000], // points of one banked chain
      tour:   [2, 4, 6],          // places visited in one chain (of 6, or of 8 in the park twice the size)
      /* the park twice the size (briefs/PARK-2.md, ?park=2): a save keeps these whatever the switch, so a level won stays won */
      ring:   [4, 16, 40],        // cones of the big loop passed outside, one way, in one chain (16 is once round)
      trap:   [150, 190, 225],    // km/h through the speed trap: the faster loan flat out from a standstill does 213 at the runway's 167 m and 224 at 190 (game/test/park2/challenges.js), so gold asks for a long run at it; main's loan 178 and 186, the starter 153 and 159
    },
    COINS: {
      donut:  [100, 250, 500],
      eight:  [120, 300, 600],
      slalom: [120, 300, 600],
      wall:   [100, 280, 570],
      gate:   [80, 220, 500],
      slide:  [80, 200, 450],
      chain:  [80, 220, 450],
      tour:   [150, 380, 850],
      ring:   [120, 320, 650],
      trap:   [80, 220, 500],
    },
    GRACE:          0.35,    // s a slide may drop under the scoring angle and still be the same slide, for the donut and the wall ride (a flicker, not a break)
    DONUT_SHOWN:    0.25,    // turns round the pillar before the readout says DONUTS
    WALL_NEAR:      9,       // m between the car's body and the long wall that counts as beside it (9 since 8 December 2026; was 6, and 2.5 before, a lane too thin for thumbs)
    WALL_GRACE:     0.8,     // s the wall ride's slide may flicker under the scoring angle and still be the same slide (GRACE's 0.35 ended it on every wobble)
    SLALOM_AWAY:    40,      // m from the cone line (either side, or past either end) at which a weave is over and its count starts again
    WALL_SHOWN:     3,       // m of wall ride before the readout says so
    GATE_ANGLE:     25,      // degrees of slide through a gate for it to count as sideways
    GATE_CLEAN:     0.25,    // s since the last wall contact for a gate to count
    GATE_SHOWN:     2.2,     // s a gate's speed stays in the readout
    SLALOM_REACH:   12,      // m to the side of a cone within which it is passed
    SLALOM_BESIDE:  1.5,     // m to the side of a cone the car's middle must be at least, for the cone to be passed beside and not run through (10 December 2026: with a knocked cone forgiven, straight down the line counted 5 by chance)
    SLALOM_CLEAR:   3,       // m past a cone before it is counted, still standing
    SLIDE_SHOWN:    25,      // m of slide before the readout says SLIDE (nothing else being counted)
    TOUR_SHOWN:     2.2,     // s the tour's count stays in the readout when a place is added
    TOUR_SLALOM:    8,       // m from the cone line that visits the slalom
    TOUR_WALL:      6,       // m from the long wall that visits it
    RESTAND:        45,      // m the car must be from a knocked cone, and the cone at rest, before it stands up again
    RING_IN:        1.6,     // m outside the big loop's cones the car's centre must be to be in its lane
    RING_GRACE:     0.5,     // s out of the loop's lane before its count starts again (a wide moment, not a lap abandoned)
    TRAP_SHOWN:     2.2,     // s the trap's speed stays in the readout
    PRESETS:        ['dusk', 'night', 'dawn'],   // the park's time of day, the next one each visit
    WON_SHOWN:      2.6,     // s a level just won stays in the readout
    TIP_SHOWN:      6,       // s the first visit's one line stays
    /* THE PARKED DONUT (6 December 2026, a play tester's son, through the
       author: "you can kind of cheat by just endlessly donuting"). Full
       lock and BRAKE held settles into a tight circle that never ends
       (the loan at 6.4 m/s on a 4.6 m circle; half over, 4.8 m/s on 3.3 m),
       just over TUNE.SCORING.MIN_SPEED (6), so it scored and built the
       chain's x8 for ever: the long slide and the big chain could be won
       sitting still, for coins. In the park twice the size nothing scores
       below this speed, so the parked donut scores nothing and its chain
       banks; a real slide round the donut pillar runs 13 to 20 m/s on
       its 10 to 18 m circle. The driving is untouched (the baseline);
       the career, races and rivals keep TUNE's 6. */
    MIN_SPEED:      9,
    /* WHAT THE PARK IS FOR (6 December 2026, a play tester and his son:
       "didn't quite understand what the purpose was from initial start").
       The readout's own place says it while no challenge is live, until
       the career has a run: what the park pays, and where the career is
       (the lit arrows run to its arch). Not a pop-up; gone whenever a
       challenge is counting. */
    get PURPOSE() { return [t('park.purpose1'), t('park.purpose2')]; },   // the words in the language's table (src/i18n/en.js); was 'FOLLOW THE LIGHTS TO RACE' until a play tester did not know what it meant (6 December 2026)
    /* THE GUIDED GOALS (6 December 2026, after three play testers in a
       day landed in the park and could not say what to do, where to go or
       what a good score was: "I don't know what 'follow the lights' means.
       I can't read what is written on the pillars. Don't know where I'm
       going or what the point is"; the author's pick of three fixes). A
       new player in the park (no career run yet) has one plain goal at a
       time in the readout's own place, in the HUD's own letters, with an
       arrow that turns towards its target and the metres to it, and a beam
       of light standing on the target in the world; each goal done pays
       coins and the next comes. The last is the career arch, and driving
       through it starts the career. Saved as park.course (the steps done),
       so a player who leaves comes back to the next one. {brake} is the
       input's own word (ground.park.brakeWord). */
    GUIDE: {
      /* ONE HOOK, ONE NUMBER (22 December 2026, the market assessment's
         round 2: the games that win on the web are one sentence each, and
         a stranger could not say what this one was). The steps were four
         (through the gate, a slide, past the donut pillar, the arch), the
         first a drive to a gate that had nothing to do with drifting. Now
         they are the game itself: drift, hold one for HOLD seconds with
         the seconds counting in the readout, and race. The question they
         open on is the hook, and the hold answers it: the count runs on
         past HOLD to the drift's end and says how long it was. The race
         is one press away from the readout (a touch, a click or Enter) as
         well as through the arch. Saved as park.course (loop/save.js turns
         the old park.guide into it). */
      STEPS: [
        /* each step's text is in the language's table (src/i18n/en.js 'guide.<id>') */
        { id: 'slide', get text() { return t('guide.slide'); }, target: null, seconds: 1 },
        { id: 'hold',  get text() { return t('guide.hold'); },  target: null, seconds: 3 },
        { id: 'arch',  get text() { return t('guide.arch'); },  target: 'exit' },
      ],
      /* a step counts only a slide with BRAKE held, begun after the step
         showed (6 December 2026: steering alone at speed starts a scoring
         slide, and did the steps for a player who had not found BRAKE;
         game/test/park2/guideintent.js); GRACE is the longest break, in
         seconds, a held drift survives, a thumb's wobble. The readout says
         STEP 1 OF 3, as "1/3" read as one done. */
      GRACE:   0.3,
      HOLD_MAX: 10,         // s the hold's count stops at, drift over or not: a circle at full lock never ends
      COINS:   50,          // each step done, but the last (which starts the career)
      DONE_SHOWN: 1.6,      // s the readout says DONE before the next step
      HELD_SHOWN: 2.4,      // s it says how long the drift was held
      /* each visit opens on the hook, in the readout's place, before the first step shows (and on a return, on the step it reached); never before the last, which says NOW RACE itself. The steps count as before while it shows. */
      INTRO:   { seconds: 3.5, get first() { return t('guide.first'); }, get back() { return t('guide.back'); }, get then() { return t('guide.then'); }, get thenBack() { return t('guide.thenBack'); } },
      get WORD() { return t('guide.word'); },
      BEAM:    { width: 3.2, height: 34, colour: 0xffd34d, gain: 1.6, pulse: 1.4 },   // the beam on the target: m across and tall, its colour, light over 1 (added, so it shows by day), pulses a second
    },
  },
  /* TRACK LAB (briefs/RETENTION.md 3): a player's own tracks by code.
     What the length words mean to the generator, the feature weights of
     each style (TRACKS.WEIGHTS is 'mixed'), how many codes are kept, and
     what a Lab run pays. First guesses. */
  LAB: {
    DIFFICULTY:       0.5,     // the difficulty every Lab track is asked at; the style shapes it
    LENGTH:           { circuit: { short: 560, medium: 760, long: 1000 }, sprint: { short: 700, medium: 1000, long: 1300 } },   // m asked of the generator
    STYLES: {                  // feature weights [easy, hard], as TRACKS.WEIGHTS
      flowing:   { hairpin: [0, 0], tight: [1, 1], sweeper: [4, 3], esses: [2, 2], chicane: [0, 0], flow: [4, 4], multi: [3, 3], double: [0, 0], tightening: [1, 1], opening: [2, 2] },
      technical: { hairpin: [1, 1], tight: [3, 3], sweeper: [0, 0], esses: [3, 3], chicane: [3, 3], flow: [2, 2], multi: [0, 0], double: [1, 1], tightening: [2, 2], opening: [1, 1] },
      hairpins:  { hairpin: [4, 4], tight: [2, 2], sweeper: [1, 1], esses: [0, 0], chicane: [0, 0], flow: [0, 0], multi: [1, 1], double: [3, 3], tightening: [1, 1], opening: [1, 1] },
    },
    KEEP:             6,       // codes whose best and ghost are kept, the most recently driven
    COIN_RATE:        0.5,     // a Lab run's coins as a share of a career run's; no new star bonus
  },
  /* CAREER CHAPTERS (briefs/CHAPTERS.md): Rookie, Pro and Legend, eight
     tracks each (modes.js). OPEN[c] is the stars won in chapter c - 1
     that open chapter c's first track; the first chapter is always open.
     First guesses, out of 24 in each chapter. */
  CHAPTERS: {
    OPEN:             [0, 12, 14],
    STAR_SCALE:       [1, 1.5, 1.5],   // a chapter's star targets as a multiple of the plain ones (modes.js starScale). After play on 15 November 2026: in the fastback the author won three stars on every Pro track, with double the points on some. Only the targets move: what a clean sector, the pace and a lead pay still come from the plain first star, and stars already won are kept
  },
  /* TOO FAST FOR THE CORNER (1 January 2027, by the author's word): on a
     keyboard W is the whole throttle, and held all the way, as the opening
     says, it brings a clean lap to track 1's 34 m corner at 150 km/h, where
     a held key turns a circle of 65 m; nothing said to let it go (on a phone
     the slider holds 117 km/h by itself). Said at the wall it puts the
     player into: the outside of a corner this tight, met this fast, W down
     and no slide. Once a run, this many times on a device, and only while
     the career is this young (main.js liftTip; test/newplay/lifttip.js). */
  LIFT_TIP: { SPEED: 30, RADIUS: 60, AFTER: 25, SECONDS: 4, TIMES: 3, TRACKS: 5, KEY: 'driftfever.cg.lift' },   // m/s, m, m past the corner's end, s on the screen, times, career tracks driven
  /* FIRST-RUN ONBOARDING (briefs/RETENTION.md 1): a new player's first
     run of anything carries short prompts at the moments they apply (the
     game opens on the title since 15 November 2026). The car is never paused to explain. */
  ONBOARD: {
    STEER_HOLD:       0.5,     // s of steering held before the steer prompt counts as done
    DRIFT_LEAD:       45,      // m before the next corner the drift prompt comes up (once steering is done)
    DRIFT_WAIT:       4,       // s after steering is done the drift prompt comes up anyway
    BRAKE_AFTER:      1.0,     // s after a drift is done before the brake prompt
    BRAKE_HOLD:       0.3,     // s of DRIFT / BRAKE with no steering before the brake prompt counts as done
    PROMPT_MIN:       1.2,     // s a prompt stays at least, so it can be read even when the player is already doing it
    PROMPT_MAX:       9,       // s a prompt the player ignores stays before the next one comes
    INFO_SHOWN:       4.5,     // s the chain and clean explanations stay
    INFO_CHAIN_MIN:   15,      // points a banked chain must be worth before it is the one explained (a one point bank teaches nothing)
  },
};

/* THE DRIFT RACE BLOCK (briefs/DRIFT-RACE.md). It keeps the name
   TANDEM from the rivals round, which nothing stored depends on, and now
   holds the drift race's numbers: a race is one run against a rival,
   started level, side by side, won on points. Every number about the
   race itself lives here; the rivals themselves (names, cars, tracks,
   laps, how each drives) are in rivals/roster.js. First guesses for the
   author to set by play. With no rival, nothing here is read. */
export const TANDEM = {
  LIVE:             6,       // how many of the six rivals are in the game, in ladder order. All six since 13 November 2026, the author's decision after playing them with ?rivals=all; they are tuned by his play from here, not by the machine rulers of the ladder rounds
  LAPS:             2,       // laps of a circuit in a race, for a rival with no laps of his own (rivals/roster.js), so a race stays near 60 to 120 s
  /* the grid: level, side by side, either side of the centre line */
  GRID_SIDE:        2.2,     // m each car starts from the centre line, the rival on his side (roster) and the player on the other
  /* what a rival's drift is worth: his drift points count this share in the race's total, unless his own entry in rivals/roster.js says another (driftShare). His driving and pace are untouched; only what his slides pay moves. After play on 15 November 2026: the author, in the fastback, found Varsk's and Dovane's pace right and their drift points about double anything he could make */
  RIVAL_DRIFT:      1,
  /* being ahead pays: at each checkpoint and each lap's line the first car there banks a lead bonus, and the first across the finish a larger one */
  LEAD_SHARE:       2.2,     // of the track's first star, shared over the race's lead gates (every checkpoint and lap line before the finish). Was 0.45, at which leading all the way was worth a sixth of his score: with this and LINE_SHARE, a player who leads Kestrow all the way and never slides about ties him, so any sliding wins it
  LINE_SHARE:       1.0,     // of the first star, to the first car across the finish (was 0.3)
  /* the winning margin pays the player: when he is first home, every second he is clear of the rival at the line is worth points, so a quicker car and a quicker line count (the author, 13 November 2026: he led Varsk all the way by 12 s in the best car and lost by 1,552). The rival is not paid it, so nobody who trails is worse off than before */
  MARGIN_SHARE:     0.25,    // of the first star, for each second the player is home ahead of the rival
  MARGIN_CAP:       12,      // s: no more is paid past this margin
  /* close pays, in any position: while both cars slide and are close, the player's drift points count more. Distances are between the two cars' centres */
  NEAR:             4.5,     // m: this close or closer is the full bonus
  FAR:              12,      // m: past this there is no bonus
  BONUS:            0.6,     // at full closeness the player's drift points count 1 + this times over (a garnish, not the decider)
  LAYER:            2.5,     // m of height apart (a bridge over the other road) that is never close
  RUN_GAP:          40,      // m apart in run distance that is never close (a car a lap down passing the other)
  /* contact: the rival is solid and never moved by the player */
  HARD_HIT:         5.0,     // m/s into the rival that is a hard contact
  HIT_BANKS:        true,    // a hard contact with him banks the chain as it stands; false loses it, as a wall hit does and as it was until 14 November 2026 (the author: he is never slowed or docked by the same touch, so losing everything to it felt unfair)
  HIT_SPEED_KEEP:   0.85,    // share of the player's speed, relative to the rival, kept through a hard contact
  RESTITUTION:      0.1,
  FRICTION:         0.3,
  COOL:             1.5,     // s the close bonus is off after a hard contact
  PIN_SLACK:        0.25,    // m: if the walls hold the player this deep inside the rival, the rival lets him through until they part (under the contact measure's 0.3 m tolerance; was 0.4)
  FADE:             1.2,     // s the rival takes to fade away after his finish, no longer solid
  /* the HUD and callouts */
  CALL_HOLD:        1.2,     // s close, both sliding, before CLOSE is called
  CALL_CLOSE:       2.6,     // m of gap between the cars' sides for DOOR TO DOOR
  METER_SMOOTH:     0.12,    // s, the close meter's easing
};
