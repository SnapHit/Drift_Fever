/* THE HOST. Makes the scene, the camera, the input, the scoring, the HUD
   and the screens, and runs the game loop: a title, then a run (a
   countdown, the drive, a finish or a lap count, the results), with the
   daily drift, the career ladder, free drift in the stunt park and the
   garage. The physics steps at a fixed 120 Hz from the input record,
   interpolated for drawing at whatever rate the display runs. Every
   step's input is recorded, so a run can be replayed exactly: the ghost
   is the best run's tape driven through a second world in lockstep.

   States: title, career, garage (the screens, the menu camera orbiting
   the car on the line); countdown, drive, results (a run); free (the stunt
   park) and park (its list of challenges); dev (?ground=track or park: the feel prototype's endless drive,
   which the feel probes use through window.__feel).

   Query: ?renderer=webgl2 forces the fallback; ?ground=park or track the
   dev drive; ?tune=1 the tuning panel; ?debug=1 the readout; ?assist=0..1
   the hidden assist level; ?auto=1 the scripted driver drives every run;
   ?title=1 shows the title even on a first visit (the probes' known
   answer for the clicks to gameplay); ?track=CODE opens the Track Lab on
   that track, one click from driving it; ?controls=pro drives a keyboard
   or a gamepad with throttle, brake and handbrake, and ?pro=a, b or c
   picks the handling (briefs/PRO-CONTROLS.md, input/mode.js). */
import { resetDone } from './reset.js';   // first: the global reset of 6 December 2026, before anything reads storage
import { count, countOnce, countVisit, onSite } from './count/count.js';
import { TUNE, LOOP, FIRST, NEWPLAY, CARS2, VERSUS } from './tune.js';
import { createWorld, STEP } from './physics/world.js';
import { createDriver } from './physics/driver.js';
import { groundByName } from './ground/track.js';
import { trackFor, freeGround, STAND_IN as TRACK_STAND_IN } from './ground/source.js';
import { createScene } from './render/scene.js';
import { STAND_IN as CAR_STAND_IN } from './render/car.js';
import { createChaseCamera, carOnScreen } from './camera/chase.js';
import { LOOK as TRACK_LOOK } from './tracks/mesh.js';
import { createInput } from './input/input.js';
import { controls } from './input/mode.js';
import { EASY, PADS, handlingFor, ghostFields, proVariant, roundTwo, profileOf, turned, letsGo } from './physics/profile.js';
import { createScoring } from './scoring/drift.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createPadNav } from './ui/padnav.js';
import { createSdk } from './sdk/crazygames.js';
import { createOnboarding, cornerAhead } from './ui/onboard.js';
import { createTunePanel, loadSavedTune } from './ui/tune.js';
import { createDebug } from './ui/debug.js';
import { createSave, untouched, parkOnly, newStarter } from './loop/save.js';
import { createProgress } from './loop/progress.js';
import { createRace } from './scoring/race.js';
import { fullscreenAvailable, toggleFullscreen, onFullscreenChange, fullscreenIcon } from './ui/fullscreen.js';
import { createSound, soundIcon } from './audio/sound.js';
import { createGhost, compactTape } from './loop/ghost.js';
import { boardOf, parseBoard } from './board/rules.js';
import { createPathRecorder, createPathGhost } from './board/ghost.js';
import { BOARD_ON, getBoard, getRun, postRun, posting, setPosting, raceLink } from './board/client.js';
import { CAREER, CHAPTERS, careerStars, chapterOf, chapterOpen, chapterNeeds, starsToOpen, careerSpec, dailySpec, careerUnlocked, starTargets, starScale, starsFor, coinsFor, lapsFor, goalLine } from './loop/modes.js';
import { missionsFor, allMissionsFor, createMissionJudge, missionTally } from './loop/missions.js';
import { DEFAULT_SETTINGS, tidySettings, labSpec, specFromCode, randomSeed, linkFor, crossoverOffered, format as formatCode } from './lab/lab.js';
import { drawPlan } from './tracks/plan.js';
import { carById, carBox, carRev, carTune, upgradeLevels, ROSTER, UPGRADE_STATS, paintById, PAINTS } from './garage/roster.js';
import { createShowroom } from './garage/showroom.js';
import { lookOf, owns, isItem, KINDS, ITEMS, priceOf } from './garage/cosmetics.js';
import { FIRST_ON } from './first.js';
import { CARS2_ON } from './cars2.js';
import { TURN_ON, cruiseThrottle } from './turn.js';
import { START_PARK, MAP_ON, PADS_ON, CLEAN, KEYS_PEDALS } from './newplay.js';
import { createMap } from './ui/map.js';
import { FX_ON } from './fx.js';
import { createDirector } from './camera/director.js';
import { createTitleCamera, createTitleGuard, freeLand, TITLE } from './camera/title.js';
import { TANDEM } from './tune.js';
import { createRival, gridStart } from './rivals/rival.js';
import { RIVALS, rivalById, rivalOpen, openRivals, rivalPaint, rivalIndex, rivalOnTrack, rivalState, rivalNeeds, rivalsLive } from './rivals/roster.js';
import { createPortraits } from './ui/portraits.js';
import { battleSpec, battleLaps } from './loop/modes.js';
import { createTandem } from './scoring/tandem.js';
import { createLead } from './scoring/lead.js';
import { createPlayer } from './rivals/players.js';
import { runBench, BENCH } from './bench.js';
import { createParkJudge, restandCones, challengeById, parkTally, sayValue, LEVELS } from './park/challenges.js';
import { PARK_TWO } from './park/layout.js';
import { keyLabel } from './input/layout.js';
import { loanTune } from './park/loan.js';
import { nudgeTick, nudgeTaken } from './ui/nudge.js';
import { createLiveUi, liveConfig, lookIndexes } from './live/ui.js';
import { createVersus } from './versus/mode.js';
import { createBoost } from './versus/boost.js';
import { versusTune } from './versus/car.js';
import { t as tr, onLang, setLang, lang as langNow, LANGS, isZh, sayCallout, sayCodeError } from './i18n/index.js';

const query = new URLSearchParams(location.search);
const MAX_STEPS = 8;              // steps per frame before time is dropped
const root = document.getElementById('ui');
const canvas = document.getElementById('world');
const save = createSave();
const scoring = createScoring();
const chase = createChaseCamera();
const input = createInput(root);
const hud = createHud(root);
/* nothing of a run shows until a run starts: the race HUD and the touch
   buttons used to stand on an empty screen while the renderer started
   (about half a second on a phone), which read as a broken splash */
hud.setVisible(false); input.touch.setVisible(false);
const map = MAP_ON ? createMap(hud.el) : null;   // the corner map (briefs/NEW-PLAYER.md, ?map=1): in the HUD, so it shows with it
/* CrazyGames' SDK: nothing unless this build is their package (sdk/host.js) */
const sdk = createSdk();
const screens = createScreens(root, onAction);
/* the menus by gamepad; in a run its back button leaves for the title, or skips the first run's prompts */
const padnav = createPadNav(screens.el, {
  canPress: () => app.state !== 'results' || app.lockout <= 0,
  onEscape: () => { if (app.state === 'drive' || app.state === 'countdown' || app.state === 'free') hud.exit.click(); },   // ESC on a keyboard: the title, always
  onBack: () => { const sk = document.querySelector('#skip'); if (onboard.active && sk && !sk.hidden) sk.click(); else if (app.state === 'drive' || app.state === 'countdown' || app.state === 'free') hud.exit.click(); },
});
const onboard = createOnboarding(root, () => { save.setOnboarded(); sound.ui('tap'); });
const sound = createSound();
if (query.has('assist')) TUNE.ASSIST.LEVEL = Math.max(0, Math.min(1, +query.get('assist') || 0));
let tuned = 0;
if (query.get('tune') === '1') { tuned = loadSavedTune(); createTunePanel(root, () => { /* applied live; nothing to rebuild */ }); }
const debug = query.get('debug') === '1' ? createDebug(root) : null;
const scene = createScene(canvas, { renderer: query.get('renderer') === 'webgl2' ? 'webgl2' : undefined, tier: query.get('tier') || undefined });
const THREE = scene.THREE;
const director = FX_ON ? createDirector(THREE) : null;   // the spectacle round's camera moments, over the chase camera
const titleCam = FIRST_ON ? createTitleCamera() : null;   // the live title's camera (briefs/FIRST-MINUTE.md, ?first=2)
const titleGuard = FIRST_ON ? createTitleGuard() : null;   // and whether the device can afford its car
const autoDrive = query.get('auto') === '1';
/* THE STUNT PARK, LIVE (briefs/PARK-LIVE.md, live/ui.js): only on the web build, at driftfever.com or where ?live= asks; else nothing of it runs */
const liveCfg = liveConfig(query, location);
const livePark = createLiveUi({ hud, sound, cfg: liveCfg, others: () => scene.others(), onRoster: () => { if (app.state === 'park' && document.activeElement && document.activeElement.id !== 'liveNameIn') showMenu('park'); } });
/* the tandem's other car in the park: the nearest other that is sliding, as scoring/tandem.js reads a rival */
const mate = { solid: () => true, world: { car: { x: 0, y: 0, z: 0, yaw: 0, wvx: 0, wvz: 0 } }, runDistance: () => 0, state: { sliding: true }, box: { halfWidth: 0.95 } };
/* RACING ANOTHER PERSON (briefs/VERSUS.md, versus/mode.js): only where live may run; elsewhere it adds nothing and says nothing */
const versus = createVersus({
  save, hud, sound, root, get app() { return app; }, get view() { return view; }, begin: beginVersus, show: showMenu, menuGround, copy: copyText,
  title() { menuGround(); showMenu('title'); },
  backdrop(index) { endLoan(); app.spec = careerSpec(index); app.track = trackFor(app.spec); setGround(app.track, save.state.car, save.state.cars[save.state.car].paint); app.progress = null; app.race = null; app.ghost = null; app.missions = null; scene.setGhost(null); resetRun(); app.driver = null; },
  stars: () => careerStars(save.state),
  fresh() { if (CLEAN && newStarter(save.state)) save.setPaint('starter', NEWPLAY.STARTER_PAINT); },   // a new player who came by a friend's link: the starter in the loan's colour from here, as their first career run would have it, or it changed colour between the two
  menus: s => s === 'title' || s === 'career' || s === 'rivals' || s === 'garage' || s === 'lab' || s === 'board' || s === 'challenge' || (s === 'park' && !app.inPark),
  dress: (car, paint, look) => scene.setRival(car, paint, look), how: () => screens.how(inputSource()), score: () => scoring.state.total, finish: () => finishVersus(),
  results(r) { app.results = r; screens.versusResults(r); }, next(track) { if (app.results) app.results.next = track; screens.versusNext(track); },
  verdict(won) { if (won) { if (FX_ON) scene.fireworks(3); for (let i = 0; i < 3; i++) sound.ui('star', i + 1, 0.2 + i * 0.28); } },
  lend: fn => { if (livePark.lend) livePark.lend(fn); },
});
const devGround = query.get('ground');

/* ---- the run: what the loop is doing now ---- */
const app = {
  state: 'title',
  ground: null, world: null, progress: null, ghost: null, driver: null,
  spec: null, track: null, laps: 0, targets: null, key: null, missions: null,
  countdown: 0, goShown: 0, runTime: 0, menuT: 0, settle: 0, lockout: 0,
  lostTo: {},   // races lost to each rival this visit, for the garage tip
  results: null, picked: null,
  tab: 'cars', preview: {},   // the garage: its section, and what is shown on the car but not bought ({ paint, wheels, glow, smoke }); never saved, never raced
  careerTab: null,   // the career's chapter tab, or null for the current chapter (briefs/MENUS.md)
  lab: null,     // the Track Lab's state: { settings, seed, code, spec, track, message, error }
  rival: null,   // in a drift race (the code says battle): the rival (rivals/rival.js), else null
  tandem: createTandem(),   // the close bonus, stepped only in a race (scoring/tandem.js)
  lead: null,               // in a race: the lead gates, the place and the gap (scoring/lead.js)
  dist: 0, distAlong: 0,    // in a race: the player's metres into the run, unwrapped
  park: null,               // in the stunt park (free drift): the challenges' judge (park/challenges.js), else null
  parkVisits: 0, parkPaid: 0, inPark: false,   // visits this session (the park's time of day moves on with each), the judge's events already paid, and whether the list was opened from inside the park
  titleDriver: null, titleLand: null, titleLook: 0, titleStill: false,   // the live title (briefs/FIRST-MINUTE.md, ?first=2): its driver, the clear place for its car, frames since the title's layout was looked at, and whether its car has stopped for the visit
  profile: EASY,            // how the player's car is driven this run (briefs/PRO-CONTROLS.md): Easy, or Pro and its variant, chosen as the run starts (input/mode.js)
  vs: null, boost: null,    // racing another person (versus/mode.js): the race on the road, and the boost its slides earn, which no other run has; else null
  loan: null, loanDone: false,   // play first (briefs/NEW-PLAYER.md, ?start=park): the car lent for the park (NEWPLAY.LOAN) while the first visit to it lasts, never in the save; and whether a loan has ended this visit, for the title's line
};
const rivalPose = { x: 0, y: 0, z: 0, yaw: 0, car: null };
let box = carBox('starter');

/* ---- the recorder: every step's input, run length encoded ---- */
const tape = [];
function record(i) {
  const last = tape[tape.length - 1];
  if (last && last.s === i.steer && last.t === i.throttle && last.b === i.brake && last.h === i.handbrake) last.n++;
  else tape.push({ n: 1, s: i.steer, t: i.throttle, b: i.brake, h: i.handbrake });
}
function quantise(rec) {
  return { steer: Math.round(rec.steer * 1000) / 1000, throttle: Math.round(rec.throttle * 100) / 100, brake: Math.round(rec.brake * 100) / 100, handbrake: rec.handbrake ? 1 : 0 };
}

/* ---- the world for a ground, with the chosen car ---- */
/* start: in a race, the player's place on the grid (rivals/rival.js
   gridStart); otherwise the track's own start. mine: the car's upgrades
   and cosmetics when they are not the save's (the park's loan,
   briefs/NEW-PLAYER.md); otherwise the save's */
function setGround(ground, carId, paintId, start, mine) {
  app.ground = ground;
  app.rival = null; app.lead = null; scene.setRival(null);
  app.vs = null; app.boost = null; versus.hud.set(null);
  app.park = null; hud.setPark(false);
  const own = mine || save.state.cars[carId];
  app.world = createWorld(start ? Object.assign({}, ground, { start }) : ground, { tune: loanTune(handlingFor(carId, own && own.up, app.profile, !!(mine && mine.first)), mine) });   // the loan may drive on round 2's handling (NEWPLAY.LOAN.first), and faster with ?park=2 (NEWPLAY.LOAN.FAST, park/loan.js)
  app.turned = turned(carId, app.profile, !!(mine && mine.first));   // is this a car the turn reaches (?turn=2, src/turn.js)
  box = carBox(carId);
  scene.setGround(ground);
  if (map) map.setGround(ground);
  /* the car as it races: the cosmetics the save says it wears, never a garage preview (the dev drive has none) */
  const look = app.state === 'dev' ? null : lookOf(mine ? mine.look : save.state.cars[carId]);
  scene.setCar(carId, paintId, look);
  app.liveHex = null;   // a fresh car in its saved paint: the park, live, paints it again
  app.carShown = { id: carId, paint: paintId, look, up: own ? upgradeLevels(own.up) : null };   // for the probes: the car on the ground now
  chase.setCeiling(deckCeiling(ground));
  chase.setRoad(roadAhead(ground));
}

/* The road ahead of the car, for the upright camera's lean into a corner
   (camera/chase.js setRoad): the centre line some metres on, round the
   lap on a circuit, to its end on a sprint. null in the park. */
function roadAhead(ground) {
  const C = ground.centre || [], L = ground.length, n = C.length, loop = ground.kind === 'circuit';
  if (!n || !L || ground.kind === 'park') return null;
  const p = { x: 0, z: 0 }, at = i => loop ? C[((i % n) + n) % n] : C[Math.max(0, Math.min(n - 1, i))];
  return (pose, metres) => { const f = (app.world.along + metres) / L * n, i = Math.floor(f), a = at(i), b = at(i + 1); p.x = a.x + (b.x - a.x) * (f - i); p.z = a.z + (b.z - a.z) * (f - i); return p; };   // between two points of the line, not at the nearer: the view would step from one to the next
}

/* The camera's ceiling under a bridge: while the car is on the road
   beneath (layer 0), the camera stays BRIDGE_CLEAR under the deck's
   underside, easing down as it nears the deck's edge. null on a track
   with no bridge. */
function deckCeiling(ground) {
  const C = ground.centre || [], decks = [];
  for (const b of ground.bridges || []) {
    for (let i = Math.max(0, Math.floor(b.deck[0] / 2)); i <= Math.min(C.length - 1, Math.ceil(b.deck[1] / 2)); i++) decks.push({ x: C[i].x, z: C[i].z, r: C[i].width / 2 + TUNE.CAMERA.BRIDGE_EDGE, under: (C[i].y || 0) - TRACK_LOOK.DECK_THICK });
  }
  if (!decks.length) return null;
  const K = TUNE.CAMERA;
  return (x, z, pose) => {
    let top = Infinity;
    for (const q of decks) {
      if (pose.layer) continue;    // the car is on the bridge or its ramps: the camera follows it over
      const out = Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r);
      top = Math.min(top, q.under - K.BRIDGE_CLEAR + out * K.BRIDGE_EASE);
    }
    return top;
  };
}

/* ---- the loop ---- */
const prev = { x: 0, y: 0, z: 0, yaw: 0 }, pose = { x: 0, y: 0, z: 0, yaw: 0, slip: 0, speed: 0 }, ghostPose = { x: 0, y: 0, z: 0, yaw: 0, car: null };
let acc = 0, last = -1;
const view = { w: 1, h: 1 };
function resize() {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  if (w === view.w && h === view.h) return;
  view.w = w; view.h = h;
  scene.resize(w, h);
}
window.addEventListener('resize', resize);

/* Back to the line: the world, the scoring, the tape and the clock. */
function resetRun() {
  const world = app.world;
  world.reset(); scoring.reset(); hud.reset(); scene.clearMarks();
  if (app.progress) app.progress.reset();
  if (app.race) app.race.reset();
  if (app.missions) app.missions.reset();
  if (app.ghost) app.ghost.reset();
  if (app.path) app.path.reset(world.car);
  if (app.rival) app.rival.reset();
  if (app.park) { app.park.reset(); app.parkPaid = 0; }
  if (app.boost) app.boost.reset();
  app.tandem.reset(); if (app.lead) app.lead.reset(); app.dist = app.ground.start ? app.ground.start.along || 0 : 0; app.distAlong = app.world.along;
  tape.length = 0; acc = 0; last = -1; app.runTime = 0; input.resetRamp();
  prev.x = world.car.x; prev.y = world.car.y || 0; prev.z = world.car.z; prev.yaw = world.car.yaw;
  chase.reset({ yaw: world.car.yaw });
  app.liftWas = false; app.liftV = 0; app.liftSlid = false; app.liftDone = false;   // liftTip, once a run
  if (director) director.reset();
  if (autoDrive && app.state !== 'dev' && app.ground.centre.length) app.driver = app.rival ? createPlayer(app.ground, 'mixed', null, () => (app.rival && app.rival.solid() ? app.rival.world.car : null)) : createDriver(app.ground, { drift: '*' });
}

function stepOnce(rec) {
  const world = app.world, c = world.car;
  prev.x = c.x; prev.y = c.y || 0; prev.z = c.z; prev.yaw = c.yaw;
  const inp = app.driver ? quantise(app.driver.input(world)) : rec;
  if (app.rival) app.rival.step();   // his step first: the player's world meets him where he now is
  world.stepWorld(inp);
  if (app.boost) app.boost.step(world);   // only in a race with another person
  record(inp);
  if (app.rival) {
    /* the tandem: the player's metres into the run, unwrapped, and whether his slide scores this step (as the scoring judges it) */
    let d = world.along - app.distAlong; const Lt = app.ground.length || 0;
    if (app.ground.kind === 'circuit') { if (d < -Lt / 2) d += Lt; else if (d > Lt / 2) d -= Lt; }
    app.dist += d; app.distAlong = world.along;
    const S = TUNE.SCORING, c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
    app.tandem.step(world, app.rival, app.dist, ang >= S.MIN_ANGLE && c.speed >= S.MIN_SPEED && c.vx > 0);
    scoring.step(world, STEP, app.tandem.state);
  } else if (app.liveMate && app.park) {
    /* the live park's tandem (briefs/PARK-LIVE.md 5): the race's close drift, read from the other car's drawn pose; nothing is checked across phones */
    const m = app.liveMate, mc = mate.world.car, S = TUNE.SCORING, c = world.car, ang = Math.abs(c.slip) * 180 / Math.PI;
    mc.x = m.x; mc.z = m.z; mc.yaw = m.yaw; mc.wvx = m.vx || 0; mc.wvz = m.vz || 0;
    app.tandem.step(world, mate, 0, ang >= S.MIN_ANGLE && c.speed >= S.MIN_SPEED && c.vx > 0);
    scoring.step(world, STEP, app.tandem.state);
  } else scoring.step(world, STEP);
  if (app.park) app.park.step(world, scoring.state);   // the park's challenges read the world and the score, and change neither
  if (app.progress) app.progress.step(world);
  if (app.race) app.race.step(world, app.progress.state);
  if (app.lead) app.lead.step(app.progress.state, app.rival.progress.state, app.dist, app.rival.runDistance());
  if (app.missions && app.progress) app.missions.step(world, scoring.state, app.race, app.progress.state);
  if (app.ghost) app.ghost.step();
  if (app.path) app.path.step(c, scoring.state.total);   // where the car went, for the leaderboard (board/ghost.js): read, never changed
  if (world.hit) chase.hit(world.hit.speed);
  if (world.hit && (!app.frameHit || world.hit.speed > app.frameHit.speed)) app.frameHit = { speed: world.hit.speed, hard: world.hit.hard };
}

/* One physics step of a run in 'drive': the clock, and the line. The
   frame loop and the probes' tape replay both go through here. */
function driveStep(rec, end) {
  stepOnce(rec);
  app.runTime += STEP;
  if (app.vs) versus.stepped(end);   // where it is in the race, and the instant it crossed the line
  if (app.progress.state.finished && app.settle === 0) { app.settle = LOOP.FINISH_SETTLE; scoring.bank(); app.finishT = app.runTime; if (app.race) app.race.finish(app.runTime); }
}

const STOP = { steer: 0, throttle: 0, brake: 0, handbrake: 1 };   // DRIFT with no steering: the car stops
let physMs = 0, lastSteps = 0, frameMs = 0, framesRun = 0, prebuilding = FIRST_ON;
function frame(t) {
  const t0 = performance.now();
  if (app.exitAsked) { app.exitAsked = false; if (app.state === 'free') onAction('park-exit'); }   // the park's way out was driven through last frame (parkFrame): the career starts here, between frames
  if (prebuilding && ++framesRun >= 2) prebuilding = scene.prebuild();   // the first minute (briefs/FIRST-MINUTE.md): the effects built ahead, one a frame, once the first frame is up (render/scene.js)
  if (last < 0) last = t;
  const gap = t - last;
  if (FX_ON) scene.frameTime(gap);   // the adaptation reads the browser's frame clock
  const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
  last = t;
  resize();
  const raw = input.read(t);
  padnav.update(t);
  if (app.state === 'title') nudgeTick(dt, !!document.querySelector('#screens .fsbtn.nudge'));   // the title's pulsing full screen button spends the nudges' allowance too (ui/nudge.js)
  sdk.playing(app.state === 'countdown' || app.state === 'drive' || app.state === 'free');
  if (window.__feel.inject) Object.assign(raw, window.__feel.inject);   // the probes' input
  const world = app.world;
  const S = app.state;
  const menu = S === 'title' || S === 'career' || S === 'rivals' || S === 'garage' || S === 'lab' || S === 'park' || S === 'versus';
  if (raw.restart && !menu) { if (S === 'dev' || S === 'free') resetRun(); else if (app.vs) { if (S === 'drive') versus.again(); } else if (S === 'drive' || S === 'countdown') startRun(app.spec, { onboard: onboard.active, duel: app.duel }); }
  let rec = quantise(raw);
  /* the turn (?turn=2, src/turn.js): the throttle the car holds by itself is a cruise, not the whole of it; a pedal or a key held is the whole as always */
  if (TURN_ON && raw.auto && !window.__feel.inject && !app.driver && (S === 'drive' || S === 'free') && app.turned) rec.throttle = Math.round(cruiseThrottle(world.car, app.vs ? VERSUS.CRUISE : undefined) * 100) / 100;
  let steps = 0;
  /* A RACE WITH A PERSON KEEPS THE ROOM'S CLOCK (briefs/VERSUS.md): the count is the time left to its start, and the car is stepped up to it, never past it. null in every other run */
  const vsAt = Math.abs(t - t0) < 250 ? t : t0, shared = app.vs && app.vs.kind === 'live' && (S === 'countdown' || (S === 'drive' && app.settle === 0)) ? versus.clock(vsAt) : null;
  if (S === 'countdown') {
    if (app.vs && app.vs.kind === 'live') app.countdown = shared === null ? LOOP.COUNTDOWN + 1 : -shared / 1000; else app.countdown -= dt;
    const n = Math.max(1, Math.ceil(app.countdown));
    hud.setCount(app.countdown > LOOP.COUNTDOWN ? '' : String(n), false);
    if (n !== app.lastTick && app.countdown <= LOOP.COUNTDOWN) { app.lastTick = n; sound.ui('tick'); }
    if (app.countdown <= 0) { app.state = 'drive'; input.setStarted(true); app.goShown = LOOP.GO_SHOWN; hud.setCount(tr('count.go'), true); acc = 0; sound.ui('go'); sound.launch(); }
  }
  const stepping = S === 'drive' || S === 'results' || S === 'free' || S === 'dev';
  app.liveMate = livePark.enabled && livePark.U.active && S === 'free' && app.park ? livePark.tandem(world.car) : null;
  /* after the line, time slows (the director's beat): the same physics steps, drawn over more frames */
  const finishing = !!director && ((S === 'drive' && app.settle > 0) || (S === 'results' && app.results && app.results.finished));
  if (finishing) {
    if (director.state.finishT < 0) director.finish(world.lateral > 0 ? -1 : 1);
    else if (app.track && app.track.centre) { const h = (app.track.centre[world.centreIndex] || { heading: 0 }).heading, d = world.car.yaw - h; director.clear(world.lateral, Math.cos(d), Math.sin(d), world.halfWidth || 7); }   // the car's own left against the road's, and its nose
  }
  const ts = finishing ? director.timeScale : 1;
  if (stepping) {
    if (S === 'drive' && app.goShown > 0) { app.goShown -= dt; if (app.goShown <= 0) hud.setCount('', false); }
    if (S === 'results') { rec = STOP; app.driver = null; }
    acc = shared === null ? acc + dt * ts : versus.due(shared);
    /* How many steps this frame: the count is rounded up when the
       accumulator is within a millionth of a step, so a 60 Hz frame is
       always two steps and a 120 Hz frame always one, instead of the
       float remainder slipping a step into the next frame. */
    steps = Math.floor(acc / STEP + 1e-6);
    if (steps > (shared === null ? MAX_STEPS : VERSUS.CATCH_UP)) { if (shared !== null) { steps = VERSUS.CATCH_UP; acc = versus.lose(steps); } else { steps = MAX_STEPS; acc = steps * STEP; } }
    const p0 = performance.now();
    /* Pro's keys ramp the throttle and the brake once per physics step
       (input.ramp); anything else reaches the step as it was read */
    const ramping = input.ramping && !window.__feel.inject && !app.driver && S !== 'results';
    for (let i = 0; i < steps; i++) { const r = input.ramp(rec, ramping); if (S === 'drive') driveStep(r, shared === null ? null : shared - (acc - (i + 1) * STEP) * 1000); else stepOnce(r); }
    acc = Math.max(0, acc - steps * STEP);
    physMs = performance.now() - p0; lastSteps = steps;
    if (S === 'drive' && app.settle > 0) { app.settle -= dt * ts; if (app.settle <= 0) finishRun(); }
    if (S === 'results') { app.lockout -= dt; if (app.lockout <= 0 && (raw.action && !padnav.owns() || raw.restart)) onAction('again'); }   // R always goes again; ENTER and SPACE press the ring's button once the keys own the menu (ui/padnav.js KEYNAV)
  }
  /* THE LIVE TITLE (briefs/FIRST-MINUTE.md priority 4, ?first=2): the
     title's car drives track 1 by the look-ahead driver, in steps as a
     run does, framed in the title's clear place; when the device cannot
     afford it (its frames slow, or the quality stepped down) the car goes
     back to the line and stands, framed the same, for the rest of the
     visit; with no clear place the title is as it was */
  const framed = titleFramed(S);
  if (framed && ++app.titleLook >= 30) { app.titleLook = 0; app.titleLand = titleLand(); }   // the title's layout, looked at again now and then (a logo loads, the screen turns)
  if (titleCam) titleShade(framed ? app.titleLand : null);
  const live = framed && !app.titleStill && titleGuard.frame(gap) && scene.adaptState().level === 0;
  if (framed && !live && !app.titleStill) { app.titleStill = true; app.world.reset(); const c0 = app.world.car; prev.x = c0.x; prev.y = c0.y || 0; prev.z = c0.z; prev.yaw = c0.yaw; acc = 0; }   // it cannot: the car back on the line, standing, for the rest of the visit, as the title always was
  if (live) {
    acc += dt;
    let n = Math.floor(acc / STEP + 1e-6);
    if (n > MAX_STEPS) { n = MAX_STEPS; acc = n * STEP; }
    const p0 = performance.now();
    for (let i = 0; i < n; i++) titleStep();
    acc = Math.max(0, acc - n * STEP);
    physMs = performance.now() - p0; lastSteps = n;
  }
  const alpha = stepping || live ? acc / STEP : 0;
  const c = world.car;
  let dy = c.yaw - prev.yaw; if (dy > Math.PI) dy -= 2 * Math.PI; else if (dy < -Math.PI) dy += 2 * Math.PI;
  pose.x = prev.x + (c.x - prev.x) * alpha; pose.y = prev.y + ((c.y || 0) - prev.y) * alpha; pose.z = prev.z + (c.z - prev.z) * alpha; pose.yaw = prev.yaw + dy * alpha;
  pose.slip = c.slip; pose.speed = c.speed; pose.boost = c.boost; pose.layer = c.layer || 0;
  if (titleCam && !framed && titleCam.state.init) titleCam.release(scene.camera);
  if (app.land && S !== 'versus') { app.land = null; scene.camera.clearViewOffset(); }
  if (framed) titleCam.update(pose, dt, scene.camera, view, app.titleLand);
  else if (menu) {
    app.menuT += dt; chase.orbit(pose, app.menuT, scene.camera, view.w / view.h, FIRST_ON && S !== 'park' && app.track ? { yaw: pose.yaw, half: app.track.centre[world.centreIndex || 0].width / 2 } : null);
    /* the race's cards: the car on the track just chosen, in the part of the screen the card leaves clear (looked at three times a second, and moved to as a card gives way to another) */
    if (S === 'versus') {
      if (!app.land || ++app.landLook >= 20) { app.landLook = 0; app.landTo = panelLand(); app.land = app.land || { ...app.landTo }; }
      const k = 1 - Math.exp(-dt / 0.2); app.land.x += (app.landTo.x - app.land.x) * k; app.land.y += (app.landTo.y - app.land.y) * k;
      scene.camera.setViewOffset(view.w, view.h, view.w / 2 - app.land.x, view.h / 2 - app.land.y, view.w, view.h);
    }
  }
  else {
    chase.update(pose, dt, scene.camera, view.w / view.h);
    if (director) director.apply(S === 'countdown' ? 'countdown' : finishing ? 'finish' : 'drive', pose, scene.camera, dt, S === 'countdown' ? 1 - Math.max(0, app.countdown) / LOOP.COUNTDOWN : 0, chase.state, S === 'countdown' || S === 'drive' ? (app.rival ? app.rival.world.car : app.vs ? versus.beside() : null) : null);
  }
  if (director) director.room(scene.camera, view, S === 'results' ? screens.clearRoom() : null, dt);
  const g = app.ghost && (S === 'drive' || S === 'results') ? app.ghost.pose(alpha, ghostPose) : null;
  let rv = null;
  if (app.rival && (S === 'drive' || S === 'countdown' || S === 'results')) {
    const rs = app.rival.scoring.state;
    rv = { pose: app.rival.pose(alpha, rivalPose), world: app.rival.world, mult: rs.chain > 0 ? rs.mult : 1, fade: S === 'results' && app.rivalRanOn ? 1 : app.rival.state.fade };
  }
  versus.tick(vsAt, dt);
  if (app.vs && (S === 'drive' || S === 'countdown' || S === 'results')) rv = versus.frame(vsAt, dt, alpha, acc, scene.camera, THREE, pose);
  if (S !== 'garage') scene.update(pose, world, dt * ts, g, { mult: scoring.state.chain > 0 ? scoring.state.mult : 1, rival: rv });   // the garage draws its showroom, not the world: nothing to move there
  /* THE PARK, LIVE: joined while in the park (driving it or its list), left anywhere else; the other cars drawn, tagged and on the map */
  let lv = null;
  if (livePark.enabled) {
    const parkNow = (S === 'free' && !!app.park) || (S === 'park' && app.inPark);
    if (parkNow && !livePark.U.active) livePark.start(lookIndexes(app.carShown.id, app.carShown.paint, app.carShown.look));
    else if (!parkNow && livePark.U.active) livePark.stop();
    if (livePark.U.active) {
      lv = livePark.frame({ dt, pose, car: world.car, camera: scene.camera, THREE, view, inPark: S === 'free' });
      const cp = scene.camera.position;
      scene.others().update(lv || [], dt * ts, { x: cp.x, z: cp.z });
      if (S === 'free') livePark.tandemFrame(app.tandem.state.mult, dt);
      /* his own car in his colour in the room; kept through a reconnect, and the next ground's car is built in its saved paint */
      const hex = livePark.ownHex;
      if (hex != null && hex !== app.liveHex && app.carShown) { scene.setCarPaint(hex); app.liveHex = hex; }
    } else app.liveHex = null;
  }
  sound.update(world.car, S === 'drive' || S === 'countdown' || S === 'free' || S === 'dev', world.touching);
  if (app.frameHit) { sound.hit(app.frameHit.speed, app.frameHit.hard); if (director && app.frameHit.hard) director.hardHit(); app.frameHit = null; }
  /* the score's sounds, from the callouts it queued this frame */
  const sc = scoring.state;
  if ((app.heardCallouts || 0) > sc.calloutCount) app.heardCallouts = 0;   // the score was reset
  if (sc.calloutCount !== app.heardCallouts) {
    const fresh = Math.min(sc.callouts.length, sc.calloutCount - (app.heardCallouts || 0));
    for (const co of sc.callouts.slice(-fresh)) {
      if (co.kind === 'lost') sound.ui('lost');
      else if (co.kind === 'bank') { const drift = !/^(CLEAN|PACE)/.test(co.text); sound.ui(drift ? 'bank' : 'clean', sc.lastBankMult); if (director && drift) director.bank(sc.lastBankMult); }
    }
    app.heardCallouts = sc.calloutCount;
  }
  /* a mission done this frame: a callout and a cue */
  if (app.missions && app.missions.state.completed !== app.heardMissions) {
    const ev = app.missions.state.events;
    for (let i = app.heardMissions || 0; i < ev.length; i++) hud.notice(tr('mission.done', { text: app.missions.missions[ev[i]].text }), 'mission');
    app.heardMissions = app.missions.state.completed;
    sound.ui('star', 3); sound.ui('coin', 0, 0.2);
  }
  if (app.missionsShown > 0 && S === 'drive') { app.missionsShown -= dt; if (app.missionsShown <= 0) hud.setMissions(null); }
  if ((S === 'drive' || S === 'countdown') && app.targets && app.spec && app.spec.mode !== 'battle') {
    hud.setToBeat(app.duel ? duelLine(S) : goalLine(scoring.state.total, app.targets, app.beatBest));
    /* a star crossed mid run is heard as it is won, not first at the results */
    const got = S === 'drive' ? starsFor(scoring.state.total, app.targets) : 0;
    if (got > (app.starsHeard || 0) && S === 'drive') sound.ui('star', got);
    app.starsHeard = got;
  }
  hud.update(scoring, pose, scene.camera, THREE, view, dt, app.lead ? app.lead.state.player.total : 0);
  if (map && (S === 'drive' || S === 'countdown' || S === 'free')) map.update(pose, app.progress ? app.progress.state : null, g, rv ? rv.pose : null, lv);
  if (app.rival && (S === 'drive' || S === 'countdown')) {
    hud.battle(app.tandem.state, app.rival, scoring.state, rv, scene.camera, THREE, view, dt, S === 'countdown', app.lead.state, app.lead.margin);
    /* the first battle ever: one prompt, as he starts his first slide */
    if (app.battleIntro && app.rival.state.sliding && S === 'drive') { app.battleIntro = false; hud.prompt(tr('race.intro'), 3.2); }
    const tc = app.tandem.state;
    if ((app.heardTandem || 0) > tc.calloutCount) app.heardTandem = 0;
    if (tc.calloutCount !== app.heardTandem) {
      for (const co of tc.callouts.slice(-Math.min(tc.callouts.length, tc.calloutCount - (app.heardTandem || 0)))) { hud.notice(sayCallout(co.text), co.kind); if (co.kind === 'tandem') sound.ui('clean'); }
      app.heardTandem = tc.calloutCount;
    }
  }
  if (S === 'drive') liftTip(raw);
  if (S === 'free' && app.park) parkFrame(dt);
  if (onboard.active) onboard.update(dt, { driving: S === 'drive' || S === 'free', record: raw, source: inputSource(), scoring: scoring.state, cornerAhead: S === 'drive' ? cornerAhead(app.track, world.along) : Infinity, speed: world.car.speed });
  if (onboard.active && onboard.taught) save.setOnboarded();   // the three prompts are done: never again, whatever was being driven
  if (S === 'drive' || S === 'countdown') {
    const p = app.progress.state;
    if (app.vs) hud.setRun(...versus.lap(p, vsAt)); else hud.setRun(app.track.kind === 'circuit' ? tr('run.lap', { n: Math.min(p.laps, p.lap + 1), of: p.laps }) : tr('u.m', { n: Math.round(p.remaining) }), app.runTime.toFixed(1));
  }
  /* the garage draws its showroom into the game's canvas in the game's place */
  const showroom = S === 'garage' ? showroomNow() : null;
  if (showroom) { const st = screens.el.querySelector('.stage'); if (st) showroom.frame(st.getBoundingClientRect(), view.w, view.h); showroom.update(dt); }
  if (!window.__feel.draw) scene.camera.updateMatrixWorld(); else if (showroom) showroom.render(); else scene.render();
  frameMs = performance.now() - t0;
  if (debug) debug.frame(frameMs, physMs, steps, scene.info().submitMs, scene.info(), t);
}

/* ---- the states ---- */
/* FEWER CHOICES UNTIL THE FIRST STAR (22 December 2026, the market
   assessment's round 2): a new player's title offers the career and the
   park; the daily, the rivals, the garage and the Lab come with the first
   star, or at once for anyone who has already used one of them. */
function earlyDays(S) { return FIRST_ON && CLEAN && careerStars(S) === 0 && typeof S.daily.date !== 'string' && !Object.keys(S.rivals).length && !Object.keys(S.lab.codes).length && freshGarage(S); }
function titleInfo() {
  const d = dailySpec();
  return { dailyDate: d.date, dailyName: d.date, dailyKind: d.kind === 'circuit' ? tr('kind.laps', { n: LOOP.LAPS }) : tr('kind.sprint'), standIn: TRACK_STAND_IN, fresh: Object.keys(save.state.career).length === 0, early: earlyDays(save.state), missions: missionTally(save.state, CAREER.length), missionsOf: CAREER.length * 3, labCodes: Object.keys(save.state.lab.codes).length, boards: BOARD_ON, versus: versus.title(), storage: save.status.available, backPay: save.status.backPay || 0, sound: sound.available ? (sound.muted ? 'off' : 'on') : null, music: sound.music ? 'on' : 'off',
    /* the controls (briefs/PRO-CONTROLS.md): only when Pro is on the address; pro is what a keyboard or a gamepad drives with now */
    controls: controls.available ? { pro: controls.proFor(inputSource()), source: inputSource() } : null,
    hintSource: inputSource(),   // the title's hint names the input in use (since 6 December 2026, evening: a desktop had read the phone's slider and GO)
    autoGo: input.touch.pads && inputSource() === 'touch' ? (input.touch.autoGo ? 'on' : 'off') : null,   // the slider drives (input/pads.js AUTO_GO): its toggle, on touch only
    /* play first (briefs/NEW-PLAYER.md): the park's loan has ended this visit and the career is not begun */
    loanOver: app.loanDone && Object.keys(save.state.career).length === 0,
    langOpen: !!app.langOpen,   // the language tile pressed: the bottom row is the choice of three (briefs/SPANISH.md)
    /* the next car up the ladder once the coins cover it (8 December 2026, the author: after beating the first rival he had the coins and saw no clear nudge to the garage): the title's Garage tile carries NEW CAR and opens on that car */
    newCar: (() => { const c = nextCar(save.state); return c && c.price <= save.state.coins ? { id: c.id, name: c.name } : null; })() };
}
function showMenu(name) {
  app.state = name; app.driver = null;
  if (name !== 'versus') versus.left();   // any other screen, and the race and the wait for one are over
  if (name !== 'title') app.langOpen = false;   // the language choice is the title's, and closes when the title is left
  if (name !== 'garage') app.preview = {};   // a preview does not leave the garage
  if (onboard.active) onboard.stop(false);
  hud.setVisible(false); hud.setCount('', false); input.touch.setVisible(false);
  if (name === 'title') { screens.title(save.state, titleInfo()); if (titleCam) { app.titleLand = titleLand(); app.titleLook = 0; } }
  else if (name === 'career') screens.career(save.state, app.careerTab);
  else if (name === 'rivals') showRivals();
  else if (name === 'park') screens.park(save.state, { inPark: app.inPark, live: livePark.enabled ? { name: livePark.name, live: livePark.state === 'live' && app.inPark, code: livePark.code, count: livePark.count, roster: livePark.roster(), msg: app.liveMsg || '', msgBad: !!app.liveMsgBad } : null });
  else if (name === 'garage') showGarage();
  else if (name === 'lab') showLab();
  else if (name === 'board') screens.board(save.state, app.board);
  else if (name === 'challenge') screens.challenge(app.board.run);
  else if (name === 'versus') screens.versus(versus.card());
}

/* THE LEADERBOARDS (round 3, 23 December 2026; board/): the day's track
   and the career's, each with every player's best run to race. app.board:
   { b (the board), data (the Worker's answer, or null while it is
   asked), msg, run (a run somebody's link names) }; app.duel: the run
   being raced, or null. A run is asked for when its row is pressed, and an
   answer that comes after the player has gone elsewhere is dropped. */
const todayBoard = () => boardOf(dailySpec());
let boardAsk = 0;
function showBoard(b, msg) {
  const B = parseBoard(b) ? b : todayBoard(), n = ++boardAsk;
  app.board = { b: B, data: null, msg: msg || '', posting: posting(), today: todayBoard() };
  showMenu('board');
  getBoard(B).then(data => { if (n !== boardAsk || app.state !== 'board') return; app.board.data = data; screens.board(save.state, app.board); });
}
/* the track a run was driven on, or the words for why it cannot be raced here */
function duelSpec(run) {
  const b = parseBoard(run.board);
  if (!b) return { why: tr('bd.gone') };
  if (b.kind === 'daily') return run.board === todayBoard() ? { spec: dailySpec() } : { why: tr('bd.closed') };
  return careerUnlocked(save.state, b.index) ? { spec: careerSpec(b.index) } : { why: tr('bd.locked', { name: CAREER[b.index].name }) };
}
function raceRun(run) {
  const d = duelSpec(run);
  if (d.why) { showBoard(app.board && app.board.b, d.why); return; }
  startRun(d.spec, { duel: run });
}
function askRun(id) {
  const n = ++boardAsk, S = app.state;
  if (S === 'board') { app.board.msg = tr('bd.fetching'); screens.board(save.state, app.board); } else if (S === 'results') screens.boardLine({ ...app.results.board, busy: true });
  getRun(id).then(run => {
    if (n !== boardAsk || app.state !== S) return;
    if (run) { raceRun(run); return; }
    if (S === 'board') { app.board.msg = tr('bd.gone'); screens.board(save.state, app.board); } else screens.boardLine({ ...app.results.board, busy: false, gone: true });
  });
}
/* the line under a raced run's total: the points between the two at this moment of the run */
function duelLine(S) {
  const d = app.duel, gap = Math.round(scoring.state.total - app.ghost.total()), n = Math.abs(gap).toLocaleString('en-AU');
  if (S === 'countdown') return tr('bd.toBeat', { n: d.score.toLocaleString('en-AU'), name: d.name });
  return gap === 0 ? tr('bd.level', { name: d.name }) : tr(gap > 0 ? 'bd.ahead' : 'bd.behind', { n, name: d.name });
}
/* a finished run goes to its board, and the results say where it stands */
function postResult(spec, r) {
  const b = boardOf(spec);
  if (!BOARD_ON || !b || !app.path) return;
  const mine = save.state.cars[save.state.car], bytes = app.path.bytes(), score = Math.round(r.score);
  r.board = { b, state: 'wait', duel: app.duel ? { name: app.duel.name, by: score - app.duel.score } : null };
  const run = { b, score, seconds: Math.round(app.path.seconds() * 10) / 10, stars: r.stars, car: save.state.car, paint: mine.paint, look: lookOf(mine) };
  postRun(run, score > 0 ? bytes : null).then(o => {
    r.board = { ...r.board, ...(o === null ? { state: 'off' } : o.ok ? { state: 'ok', data: o } : { state: 'none' }) };
    if (app.state === 'results' && app.results === r) screens.boardLine(r.board);
  });
}
/* SHARE: the phone's own share sheet, else the words and the link copied */
function shareRun() {
  const r = app.results, B = r && r.board, me = B && B.data && B.data.me;
  if (!me) return;
  const daily = r.mode === 'daily', text = tr(daily ? 'sh.daily' : 'sh.career', { n: Math.round(me.score).toLocaleString('en-AU'), rank: me.rank, of: B.data.total, track: r.name }), url = raceLink(me.id);
  const copy = () => copyText(text + ' ' + url, 'link').then(msg => { B.said = msg.replace(url, url.replace(/^https?:\/\//, '')); if (app.state === 'results' && app.results === r) screens.boardLine(B); });
  if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text, url }).catch(e => { if (e && e.name !== 'AbortError') copy(); }); else copy();
}

/* THE GARAGE (briefs/GARAGE.md): the car looked at stands in the
   showroom in its paint and its cosmetics, with any preview over them,
   and the screen is drawn round it. The preview lives in app.preview
   and nowhere else: a run reads the save. */
let theShowroom = null;   // made the first time the garage is opened, so a visit that never opens it pays nothing for it
function showroomNow() {
  if (!theShowroom) { theShowroom = createShowroom(THREE, scene.renderer); theShowroom.attach(screens.el); }
  return theShowroom;
}
function showGarage() {
  const showroom = showroomNow();
  const id = app.picked || save.state.car, mine = save.state.cars[id], P = app.preview;
  const look = lookOf(mine);
  for (const k of KINDS) if (P[k] && isItem(k, P[k])) look[k] = P[k];
  showroom.show(id, paintById(P.paint || (mine ? mine.paint : carById(id).paint)).hex, look);
  showroom.setSection(app.tab);
  screens.garage(save.state, { picked: app.picked, tab: app.tab, preview: P, next: careerNext() });
}

/* THE RIVALS SCREEN (briefs/RIVALS-LADDER.md): each rival's portrait is
   his car in his paint (the paint he races in against the player's car),
   drawn by the game's renderer the first time the screen opens. */
const portraits = createPortraits(THREE, scene.renderer, () => scene.render());
function showRivals() {
  const mine = save.state.cars[save.state.car] ? save.state.cars[save.state.car].paint : 'cyan';
  if (running) portraits.make(RIVALS.map(d => ({ car: d.car, paint: rivalPaint(d, mine), look: d.look })));
  screens.rivals(save.state, { portrait: portraits.get });
}

/* ---- the Track Lab ---- */
/* The Lab's current track from its settings and seed: the spec, the
   track generated (memoised by trackFor), the code, and the backdrop
   switched to it so the theme and the time of day show behind the
   screen. message is shown once under the code. */
function setLab(settings, seed, message, error) {
  const spec = labSpec(settings, seed);
  if (!spec) { app.lab = { settings: tidySettings(settings), seed, code: '', spec: null, track: null, message: message || tr('lab.noCode'), error: true }; return; }
  const track = trackFor(spec);
  app.lab = { settings: spec.settings, seed, code: spec.code, spec, track, message: message || '', error: !!error };
  save.setLabLast(spec.code);
  app.spec = spec; app.track = track;
  setGround(track, save.state.car, save.state.cars[save.state.car].paint);
  app.progress = null; app.race = null; app.ghost = null; app.missions = null; scene.setGhost(null);
  resetRun(); app.driver = null;
}
/* The Lab opened from the title: the last code shown, or a fresh track. */
function openLab() {
  if (app.lab && app.lab.spec) return;
  const last = save.state.lab.last ? specFromCode(save.state.lab.last) : null;
  if (last && last.spec) setLab(last.spec.settings, last.spec.seed);
  else setLab(DEFAULT_SETTINGS, randomSeed());
}
function showLab() {
  openLab();
  const L = app.lab;
  const best = L.code ? save.labBest(L.code) : null;
  const ghost = L.code && L.track ? !!(ghostFor(firstKey('lab:' + L.code, EASY), L.track) || ghostFor('lab:' + L.code, L.track) || (controls.profileFor(inputSource()).controls === 'pro' && ghostFor('pro:lab:' + L.code, L.track))) : false;
  screens.lab(save.state, { ...L, best, ghost, link: L.code ? linkFor(L.code) : '' });
  const canvas = document.getElementById('plan');
  if (canvas && L.track) drawPlan(canvas, L.track, { labels: Math.min(view.w, view.h) >= 600 });
  L.message = ''; L.error = false;   // shown once
}
/* one setting changed: name=value */
function labSet(arg) {
  const [name, value] = String(arg || '').split('=');
  const s = { ...app.lab.settings };
  if (name === 'bank' || name === 'cross') s[name] = value === 'on'; else s[name] = value;
  if (!crossoverOffered(s)) s.cross = false;
  setLab(tidySettings(s), app.lab.seed);
  showMenu('lab');
}
async function copyText(text, what) {
  let ok = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { ok = false; }
  if (!ok) {
    try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) { ok = false; }
  }
  return ok ? tr('copy.done', { what: tr('copy.' + what) }) : tr('copy.show', { what: tr('copy.' + what), text });
}
/* The title's backdrop: the chosen car on the daily track's line. */
function menuGround() {
  endLoan();
  const spec = FIRST_ON ? careerSpec(0) : dailySpec();   // the live title drives track 1, the newcomer's first (briefs/FIRST-MINUTE.md)
  app.spec = spec; app.track = trackFor(spec);
  scene.setTitle();   // ?look=2 draws the title's backdrop at floodlit dusk (render/scene.js); without it nothing changes
  setGround(app.track, save.state.car, save.state.cars[save.state.car].paint);
  app.progress = null; app.race = null; app.ghost = null; app.missions = null; scene.setGhost(null);
  /* the live title's car is the chosen car as the garage tunes it, under no profile, driven by the scripted slide player (rivals/players.js) with a player's hands */
  if (FIRST_ON) { const mine = save.state.cars[save.state.car]; app.world = createWorld(app.track, { tune: carTune(save.state.car, mine && mine.up) }); app.titleDriver = createPlayer(app.track, 'slide', null, null, { index: 0, car: save.state.car }); app.titleLook = 30; }
  resetRun(); app.driver = null;
  if (FIRST_ON) scene.keepPools(false);   // and on the title only while each is built (render/scene.js prebuild)
}
/* the live title (briefs/FIRST-MINUTE.md priority 4): on the title, with a clear place for the car */
function titleFramed(S) { return !!titleCam && S === 'title' && running && !!app.titleDriver && !!app.titleLand; }
function titleStep() {
  const world = app.world, c = world.car;
  prev.x = c.x; prev.y = c.y || 0; prev.z = c.z; prev.yaw = c.yaw;
  world.stepWorld(quantise(app.titleDriver.input(world)));
}
/* the title's shade over the backdrop, opened round the car's clear place (index.html, #screens.liveland), so the car reads and the buttons keep the shade behind them */
let shadeKey = '';
function titleShade(land) {
  const key = land ? [land.x, land.y, land.w, land.h].join() : '';
  if (key === shadeKey) return;
  shadeKey = key;
  const el = screens.el;
  el.classList.toggle('liveland', !!land);
  if (land) for (const [k, v] of [['--land-x', land.x + land.w / 2], ['--land-y', land.y + land.h / 2], ['--land-rx', land.w * TITLE.SHADE[0]], ['--land-ry', land.h * TITLE.SHADE[1]]]) el.style.setProperty(k, Math.round(v) + 'px');
}
/* where the car is to stand on a screen whose panel (.side) covers the rest, in px: above it on a phone held upright, a little low so that the start's sign is over it, or beside it; the middle of the screen when that leaves no room for a car */
function panelLand() {
  const el = screens.el.querySelector('.screen .side'), r = el && el.getBoundingClientRect(), mid = { x: view.w / 2, y: view.h / 2 }; if (!r || !r.width) return mid;
  const over = r.width > view.w * 0.8, w = over ? view.w : view.w - r.right, h = over ? r.top : view.h;
  return w < 80 || h < 80 ? mid : { x: view.w - w / 2, y: h * (over ? 0.64 : 0.55) };
}
/* the clear place on the title for the car (camera/title.js freeLand): every button, text and logo of it kept clear, and the menus' panel, detail and key legend (briefs/MENUS.md); a logo not loaded yet keeps its whole row */
function titleLand() {
  const el = screens.el.querySelector('.screen.title');
  if (!el || !screens.el.classList.contains('on')) return null;
  const rects = [];
  for (const e of el.querySelectorAll('button, img, h1, p, .coins, .side, .detail:not([hidden]), .legend')) { const r = e.getBoundingClientRect(); if (r.height <= 0) continue; rects.push(r.width > 0 ? r : { left: 0, right: view.w, top: r.top, bottom: r.bottom }); }
  return freeLand(rects, view.w, view.h);
}

/* A saved ghost only drives the track it was recorded on. A ghost from an
   earlier generator version (gen) was recorded on a different layout of
   the same seed, and one from before its car's handling changed (rev)
   drove a different car, so either is ignored, left in the save, and
   replaced by the next ghost worth keeping. */
function ghostFor(key, track) {
  const rec = save.ghost(key);
  if (!rec || rec.gen !== (track.version || 1) || rec.rev !== carRev(rec.car, profileOf(rec.controls, rec.variant))) return null;
  /* a career slot whose seed was replaced: a ghost recorded on another seed, or with none on a slot that has had two, drove another layout */
  const m = /^(?:pads:)?(?:first:)?(?:pro:)?career:(\d+)$/.exec(key), c = m ? CAREER[+m[1]] : null;
  if (c && (rec.seed !== undefined ? rec.seed !== c.seed : c.was !== undefined)) return null;
  /* a Pro slot (briefs/PRO-CONTROLS.md) holds only a Pro run on a variant as it now is: one from before its numbers changed drove another car */
  if (/^(?:first:)?pro:/.test(key) && (rec.controls !== 'pro' || !proVariant(rec.variant) || rec.prorev !== proVariant(rec.variant).rev)) return null;
  /* a pedals slot (briefs/NEW-PLAYER.md) holds only a run on the pedals' profile as it now is */
  if (/^pads:/.test(key) && (rec.controls !== 'pads' || rec.padsrev !== NEWPLAY.PADS.rev)) return null;
  return rec;
}
/* The first minute's starter (briefs/FIRST-MINUTE.md, ?first=2) keeps
   its ghosts under first: in front of the track's key, so a run with the
   switch never replaces a ghost from before it; without the switch the
   keys are as they always were. Every paid car on round 2's handling
   (briefs/ALL-CARS.md, ?cars=2) keeps its ghosts there too. */
const firstKey = (key, profile) => roundTwo(save.state.car, profile) ? 'first:' + key : key;
/* The ghost a run races: on Pro its own best, else the Easy one (which
   replays as Easy, the way it was driven); on Easy only the Easy one, as
   always. The first minute's starter races its own, else a ghost of
   another car on the plain key (a starter ghost there is of the old
   handling, and carRev turns it away). */
function ghostKey(key) { return (app.profile.controls === 'pads' ? 'pads:' : '') + firstKey(app.profile.controls === 'pro' ? 'pro:' + key : key, app.profile); }
/* the slider and the pedals (briefs/NEW-PLAYER.md) race only their own ghosts: an old one was driven by buttons on another handling */
function raceGhost(key, track) { if (app.profile.controls === 'pads') return ghostFor(ghostKey(key), track); return (app.profile.controls === 'pro' ? ghostFor(ghostKey(key), track) : null) || ghostFor(firstKey(key, EASY), track) || ghostFor(key, track); }

/* Which controls the prompts should draw: the source that moved last,
   or, before anything has, the touch pad if it is showing. */
function inputSource() {
  const src = input.record.source;
  if (src === 'keys' && !input.keyUsed && input.touch.el.classList.contains('on')) return 'touch';
  return src;
}

/* TOO FAST FOR THE CORNER (LOOP.LIFT_TIP): one line to a keyboard player at the wall that W held too long put him into */
let liftSaid = (() => { try { return +localStorage.getItem(LOOP.LIFT_TIP.KEY) || 0; } catch (e) { return 0; } })();
function liftTip(raw) {
  const T = LOOP.LIFT_TIP, W = app.world, g = app.ground, met = W.touching && !app.liftWas, v = app.liftV;
  const slid = app.liftSlid; app.liftWas = !!W.touching; if (!W.touching) { app.liftV = W.car.speed; app.liftSlid = scoring.state.drifting; }   // the speed he came at, and whether he was sliding, not what the wall made of it
  if (!met || v < T.SPEED || app.liftDone || liftSaid >= T.TIMES || app.vs || onboard.visible() || raw.source !== 'keys' || !input.keyPedals || !raw.throttle || raw.handbrake || slid || Object.keys(save.state.career).length > T.TRACKS) return;
  const into = c => { const d = W.along - c.from; return g.kind === 'circuit' && d < 0 ? d + g.length : d; };
  if (!(g.corners || []).some(c => c.radius <= T.RADIUS && into(c) >= 0 && into(c) <= c.to - c.from + T.AFTER && (c.dir === 'right') === (W.lateral > 0))) return;
  app.liftDone = true; liftSaid++;
  try { localStorage.setItem(T.KEY, String(liftSaid)); } catch (e) { /* no storage: counted for this visit */ }
  hud.prompt(tr('tip.lift', { w: input.goKey === 'up' ? '▲' : keyLabel('KeyW', 'W') }), T.SECONDS);
}

/* which run this is, over the countdown, so a new player landed in a
   run knows it is the first of a career, and a player in Pro knows it */
function runHead(spec) {
  if (spec.mode === 'career') { const ch = CHAPTERS[chapterOf(spec.index)]; return { label: tr('head.career', { chapter: ch.name.toUpperCase(), n: spec.index + 1, of: CAREER.length }), name: spec.name }; }   // of all 24 since 1 January 2027: "track 2 of 8" was the chapter's, and a player on a phone was never told there are more
  if (spec.mode === 'daily') return { label: tr('head.daily'), name: tr('head.dailyName') };
  if (spec.mode === 'lab') return { label: tr('head.lab'), name: formatCode(spec.code) };
  if (spec.mode === 'battle') { const d = rivalById(spec.rival); return { label: tr('head.race', { name: d.name.toUpperCase() }), name: tr('head.raceName'), battle: true }; }
  return null;
}

/* What a career run did to the ladder, for the results card: unlock is
   the main line (a chapter or a track just opened, or what opens the next
   track), note a second line (another track opened by the same run, or
   how many more stars open the next chapter), nextIndex the track NEXT
   plays. wasOpen and nextChapterWasOpen are the next track and the next
   chapter as they were before the run's result was saved. */
function careerNews(index, wasOpen, nextChapterWasOpen) {
  const c = chapterOf(index), ch = CHAPTERS[c], n = index + 1, up = CHAPTERS[c + 1];
  let unlock = null, note = null, nextIndex = null;
  const trackLine = () => n < ch.to && !wasOpen
    ? careerUnlocked(save.state, n) ? { done: true, text: tr('news.track', { n: n + 1, of: CAREER.length, name: CAREER[n].name }) } : { done: false, text: tr('news.win', { n: n + 1, of: CAREER.length }) }
    : null;
  if (up && !nextChapterWasOpen && chapterOpen(save.state, c + 1)) {
    /* this run opened the next chapter: NEXT goes to its first track */
    unlock = { done: true, chapter: up.id, text: tr('news.chapter', { chapter: up.name, name: CAREER[up.from].name }) };
    nextIndex = up.from;
    const t = trackLine(); if (t && t.done) note = { text: t.text };
  } else {
    if (n < CAREER.length && careerUnlocked(save.state, n)) nextIndex = n;
    unlock = trackLine();
    if (up && !chapterOpen(save.state, c + 1)) note = { text: chapterNeeds(save.state, c + 1) };
  }
  return { unlock, note, nextIndex };
}

/* How this run is driven: Pro on a keyboard or a gamepad when the address
   asks for it and the device has not chosen Easy; Easy on touch, on the
   bench and everywhere else (input/mode.js). Set before the world is
   made, which reads it. */
function chooseProfile(opts) {
  app.profile = opts && opts.bench ? EASY : controls.profileFor(inputSource());
  if (PADS_ON && app.profile === EASY && !(opts && opts.bench) && (inputSource() === 'touch' || (KEYS_PEDALS && inputSource() === 'keys'))) app.profile = PADS;   // the slider and the pedals (briefs/NEW-PLAYER.md, ?pads=2): a touch run on their own profile; since 6 December 2026, evening, a keyboard run too, W as GO (newplay.js KEYS_PEDALS)
  input.setMode(app.profile.controls);
}

/* THE FIRST MINUTE (briefs/FIRST-MINUTE.md, ?first=2): career track
   1's own star targets (FIRST.STARS in tune.js), so a newcomer's first
   run earns a star more often than not; every other run's are as they
   were. */
function firstTargets(spec) { return FIRST_ON && spec.mode === 'career' && spec.index === 0 ? FIRST.STARS.slice() : null; }
/* What the coins already buy (briefs/FIRST-MINUTE.md priority 2), for the
   results' way to the garage: while nothing has been bought, the dearest
   cosmetic the coins buy for the chosen car, else a new paint (FIRST.SHOP_PAINT,
   the cover car's), or null when the coins buy nothing yet. Before any of
   that, always, by the author's word on 6 December 2026: the next car up
   the ladder (the cheapest not owned and dearer than the one driven) the
   moment the coins cover it. */
function nextCar(S) {
  const mine = carById(S.car);
  return ROSTER.filter(c => !S.cars[c.id] && c.price > mine.price).sort((a, b) => a.price - b.price)[0] || null;
}
function shopPick() {
  const S = save.state, id = S.car, mine = S.cars[id];
  if (!FIRST_ON || !mine) return null;
  const car = nextCar(S);
  if (car && car.price <= S.coins) return { kind: 'car', item: car.id, name: car.name, price: car.price, hex: paintById(car.paint).hex };
  if (!freshGarage(S)) return null;
  let best = null;
  for (const kind of KINDS) for (const it of ITEMS[kind]) {
    const p = priceOf(kind, it.id);
    if (p > 0 && p <= S.coins && !owns(mine, kind, it.id) && (!best || p > best.price)) best = { kind, item: it.id, name: tr('shop.' + kind, { name: it.name }), price: p, hex: it.hex === undefined ? null : it.hex };
  }
  if (!best && S.coins >= LOOP.PAINT_PRICE) {
    const p = [paintById(FIRST.SHOP_PAINT), ...PAINTS].find(q => q.id !== mine.paint && q.id !== carById(id).paint);
    if (p) best = { kind: 'paint', item: p.id, name: tr('shop.paint', { name: p.name }), price: LOOP.PAINT_PRICE, hex: p.hex };
  }
  return best;
}
/* nothing bought yet: the starter alone, in its own paint, no upgrade and no cosmetic */
function freshGarage(S) {
  const c = S.cars.starter;
  return Object.keys(S.cars).length === 1 && !!c && (c.paint === carById('starter').paint || c.paint === NEWPLAY.STARTER_PAINT) && UPGRADE_STATS.every(k => !(c.up && c.up[k])) && KINDS.every(k => !(c.own && c.own[k] && c.own[k].length));
}

function startRun(spec, opts) {
  versus.left(true);
  endLoan();
  app.duel = opts && opts.duel || null;   // another player's run to race (board/), in the ghost's place
  app.path = BOARD_ON && boardOf(spec) && !(opts && opts.bench) ? createPathRecorder() : null;
  scoring.setMinSpeed(null);   // a run scores as it always has: the park's floor is the park's (LOOP.PARK.MIN_SPEED)
  app.spec = spec; app.key = spec.key;
  chooseProfile(opts);
  app.track = trackFor(spec);
  if (CLEAN && spec.mode === 'career' && newStarter(save.state)) save.setPaint('starter', NEWPLAY.STARTER_PAINT);   // a new player's first career run: the starter in the loan's colour (6 December 2026, NEWPLAY.STARTER_PAINT)
  const carId = save.state.car, paint = save.state.cars[carId].paint;
  const raceDef = spec.mode === 'battle' ? rivalById(spec.rival) : null;
  /* a race starts level: the rival on his side of the grid, the player on the other */
  setGround(app.track, carId, paint, raceDef ? gridStart(app.track, -(raceDef.side || 1)) : null);
  if (FIRST_ON) scene.keepPools(true);   // the first minute: the effects shown empty through a run, built at its countdown if not before (render/scene.js)
  app.laps = raceDef ? battleLaps(app.track, raceDef) : lapsFor(app.track, spec);
  app.targets = firstTargets(spec) || starTargets(app.track, app.laps, starScale(spec));
  app.progress = createProgress(app.track, app.laps);
  app.race = createRace(app.track, app.laps, scoring);
  /* the career tracks and the daily carry missions; the Lab does not */
  const missions = spec.mode === 'career' || spec.mode === 'daily' ? missionsFor(app.track, app.laps) : null;
  app.missions = missions ? createMissionJudge(missions, app.track, app.laps) : null;
  app.heardMissions = 0;
  /* the list over the countdown; not on the onboarding run, which teaches the core and nothing else (the missions are still judged and paid) */
  const teach = !(opts && opts.bench) && (!!(opts && opts.onboard) || ((!CLEAN || inputSource() !== 'touch') && save.needsOnboarding()));   // since 4 December 2026 (newplay.js CLEAN) never on touch, where GO, the slider and BRAKE say what they do; a keyboard or a pad still learns its keys   // the prompts: the first run of anything, or HOW TO PLAY (never on the bench)
  const listed = missions && !teach;
  const head = runHead(spec);
  hud.setMissions(listed ? missions.map((m, i) => ({ text: m.text, done: !!(save.state.missions[spec.key] || [])[i] })) : null, head);
  app.missionsShown = listed || head ? LOOP.MISSIONS.SHOWN : 0;
  const rec = spec.mode === 'battle' ? null : app.duel || raceGhost(spec.key, app.track);   // no ghost is kept for a battle
  app.ghost = app.duel ? createPathGhost(app.duel) : rec ? createGhost(app.track, rec) : null;
  scene.setGhost(rec ? rec.car : null, rec ? rec.paint : null, rec ? rec.look : null);   // a ghost wears what it ran in; one from before the garage round, the standard ones
  app.beatBest = rec && !app.duel ? rec.score : spec.mode === 'lab' ? (save.labBest(spec.code) ? save.labBest(spec.code).best : 0) : (save.state.career[String(spec.index)] ? save.state.career[String(spec.index)].best : 0);
  hud.setToBeat(goalLine(0, spec.mode === 'battle' ? null : app.targets, app.beatBest));   // the next star's points, live (the frame keeps it), or the best to beat
  /* a race: the rival beside the player on the grid, solid, and the lead gates */
  if (spec.mode === 'battle') {
    const def = raceDef;
    app.rival = createRival(app.track, def, app.laps, app.rivalProbe || undefined);   // rivalProbe: the measurements' disturbances and known answers only
    app.lead = createLead(app.track, app.laps);
    app.world.obstacle = () => app.rival.body();
    scene.setRival(def.car, rivalPaint(def, paint), def.look);
    app.battleIntro = Object.keys(save.state.rivals).length === 0;
    hud.setBattle({ name: def.name });
    hud.setToBeat('');
  } else hud.setBattle(null);
  app.rivalRanOn = false; app.heardTandem = 0;
  app.state = 'countdown'; app.countdown = LOOP.COUNTDOWN; app.settle = 0; app.results = null;
  sound.engineStart(); app.lastTick = 0; app.heardCallouts = 0;
  input.setStarted(false);
  screens.hide(); hud.setVisible(true); input.touch.setVisible(true);
  resetRun();
  hud.setRun(app.track.kind === 'circuit' ? tr('run.lap', { n: 1, of: app.laps }) : tr('u.m', { n: Math.round(app.progress.total()) }), '0.0');
  hud.setCount(String(Math.ceil(LOOP.COUNTDOWN)), false);
  onboard.el.classList.remove('park');
  if (teach) onboard.start(inputSource(), app.profile.controls); else if (onboard.active) onboard.stop(false);
  if (!(opts && opts.bench)) { count('run.' + spec.mode); countOnce('first.run'); readyAsk(); }
}

/* THE ONE QUESTION, now and then on the results (30 December 2026, by the author's word; src/feedback/ask.js says when). Its file is fetched as a visit's first race begins, so nobody waits for it before then; the races finished before it are read from the save at that moment, not after the race */
let ask = null, askComing = false;
function readyAsk() {
  if (ask) { ask.ready(); return; }
  if (askComing || !(onSite() || window.__askTest)) return;
  askComing = true;
  const before = Object.keys(save.state.career || {}).length + Object.keys(save.state.rivals || {}).length;
  import('./feedback/ask.js').then(m => { ask = m.createAsk(before); ask.ready(); }, () => { askComing = false; });
}
function askAction(action, arg) {
  const A = app.state === 'results' && app.results && app.results.ask;
  if (!A || !ask) return;
  if (action === 'say') { if (app.lockout > 0) return; ask.answer(arg); }   // a thumb still on the pedals as the results come up answers nothing
  else if (action === 'say-why') ask.why(arg);
  else if (action === 'say-open') A.open = true;
  else if (action === 'say-skip') ask.skip();
  else { const f = document.getElementById('sayIn'); ask.words(arg !== undefined && arg !== null ? arg : f ? f.value : ''); }
  screens.askCard(A);
  if (action === 'say-open' && padnav.owns()) padnav.focus('say|' + A.answers[0]);
  if (action === 'say' && A.s === 'why' && padnav.owns()) padnav.focus('say-why|' + A.reasons[0]);   // by keys or a pad the ring goes on to the reasons, which stand where the answers did
}
function finishRun() {
  if (app.vs) return finishVersus();
  if (app.spec.mode === 'battle') return finishBattle();
  const spec = app.spec, score = scoring.state.total, best = scoring.state.best;
  const stars = starsFor(score, app.targets);
  /* the stars this track (or today's daily) had before, for the new star bonus */
  const had = spec.mode === 'career' ? ((save.state.career[String(spec.index)] || {}).stars || 0)
    : spec.mode === 'daily' && save.state.daily.date === spec.date ? (save.state.daily.stars || 0) : spec.mode === 'daily' ? 0 : stars;
  const newStars = Math.max(0, stars - had);
  /* a Lab run pays at the Lab's rate and no new star bonus, so the Lab is not a coin farm */
  let coins = spec.mode === 'lab' ? Math.floor(coinsFor(score, stars, spec.mode) * LOOP.LAB.COIN_RATE) : coinsFor(score, stars, spec.mode) + newStars * LOOP.NEW_STAR_BONUS;
  /* the missions: those newly done pay once */
  let missions = null;
  if (app.missions) {
    app.missions.finish(app.runTime, app.world.step);
    const done = app.missions.state.done.slice();
    const fresh = app.missions.probe ? [] : save.missionResult(spec.key, done);   // a probe's judge over every kind is not saved
    coins += fresh.length * LOOP.MISSIONS.COINS;
    const was = save.state.missions[spec.key] || [];
    missions = app.missions.missions.map((m, i) => ({ text: m.text, kind: m.kind, target: m.target, done: !!was[i], doneNow: done[i], fresh: fresh.includes(i), coins: fresh.includes(i) ? LOOP.MISSIONS.COINS : 0, progress: app.missions.state.progress[i], doneAt: app.missions.state.doneAt[i] }));
  }
  let improved = false, nextIndex = null, unlock = null, note = null, offer = null;
  if (spec.mode === 'career') {
    /* say what the career is: a chapter or a track just opened, what opens the next, and how far the next chapter is */
    const n = spec.index + 1, c = chapterOf(spec.index);
    const wasOpen = n < CAREER.length && careerUnlocked(save.state, n), nextChapterWasOpen = c + 1 < CHAPTERS.length && chapterOpen(save.state, c + 1);
    const rivalsBefore = openRivals(save.state);
    improved = save.careerResult(spec.index, stars, score);
    /* the offer repeats (briefs/RIVALS-LADDER.md): a result on a rival's track offers his race whenever he is earned and not yet beaten */
    const here = rivalOnTrack(spec.index), k = here ? rivalIndex(here.id) : -1;
    if (here && rivalState(save.state, k) === 'open') offer = { id: here.id, name: here.name, fresh: !rivalsBefore.includes(here.id) };
    ({ unlock, note, nextIndex } = careerNews(spec.index, wasOpen, nextChapterWasOpen));
  }
  else if (spec.mode === 'daily') improved = save.dailyResult(spec.date, stars, score);
  else if (spec.mode === 'lab') improved = save.labResult(spec.code, stars, score);
  save.addCoins(coins);
  const steps = tape.reduce((s, e) => s + e.n, 0);
  /* a Pro run's best keeps its own ghost, and the ghost records how it was driven (an Easy one records nothing new) */
  const gkey = ghostKey(spec.key);
  const prevGhost = ghostFor(gkey, app.track);
  /* a paid car's ghost from round 2's handling (briefs/ALL-CARS.md, ?cars=2) is not raced without the switch, but it is only replaced by a better run: saves are additive */
  const kept = !CARS2_ON && !prevGhost ? save.ghost(gkey) : null, keptCars2 = kept && kept.car !== 'starter' && kept.rev === CARS2.REV[kept.car] ? kept : null;
  let ghostSaved = false;
  if (steps >= LOOP.GHOST_MIN_STEPS && (!prevGhost || score > prevGhost.score) && !(keptCars2 && keptCars2.score >= score)) {
    ghostSaved = save.setGhost(gkey, { score, best, car: save.state.car, paint: save.state.cars[save.state.car].paint, steps, hash: app.world.hash(), tape: compactTape(tape), when: Date.now(), seconds: app.runTime, gen: app.track.version || 1, ...(spec.mode === 'career' ? { seed: spec.seed } : {}), rev: carRev(save.state.car, app.profile), up: upgradeLevels(save.state.cars[save.state.car].up), look: lookOf(save.state.cars[save.state.car]), ...ghostFields(app.profile), ...(letsGo(save.state.car, app.profile) ? { letgo: 1 } : {}) });
  }
  app.results = { ...(FIRST_ON ? { shop: shopPick() } : {}), finished: true, score, best, parts: { drift: scoring.state.drift, clean: scoring.state.clean, pace: scoring.state.pace }, cleanSectors: app.race ? app.race.state.clean + ' of ' + app.race.state.sectors : '', stars, newStars, targets: app.targets, coins, improved, mode: spec.mode, name: spec.name, seconds: app.runTime, nextIndex, laps: app.laps, kind: app.track.kind, ghostSaved, steps, hash: app.world.hash(), missions, missionTally: missionTally(save.state, CAREER.length), unlock, note, nextFresh: nextIndex !== null && !(save.state.career[nextIndex] || {}).stars, offer, label: runHead(spec) ? runHead(spec).label : '', code: spec.mode === 'lab' ? spec.code : null };
  count('end.' + spec.mode); countOnce('first.finish'); if (stars > 0) countOnce('first.star');
  app.state = 'results'; app.lockout = LOOP.RESULTS_LOCKOUT;
  if (onboard.active) onboard.stop(false);
  save.setOnboarded();
  if (FX_ON && stars > 0) scene.fireworks(stars);
  for (let i = 0; i < stars; i++) sound.ui('star', i + 1, 0.35 + i * 0.28);
  sound.ui('coin', 0, 0.45 + stars * 0.28);
  hud.setCount('', false); hud.setVisible(false); hud.setMissions(null); input.touch.setVisible(false);
  postResult(spec, app.results);
  if (ask) app.results.ask = ask.finished(app.duel ? null : spec);
  screens.results(app.results);
  if (FX_ON) countCoins(0.45 + stars * 0.28);
}
/* RACING ANOTHER PERSON (versus/mode.js, briefs/VERSUS.md): the run on
   the road. The mode's own car whatever the player owns (its looks are the
   player's), a place on the grid, the hidden points for the coins, the
   boost; no stars, no missions, no ghost. o: { run, index, laps, side } */
function beginVersus(o) {
  endLoan(); app.duel = null; app.path = null; app.missions = null; app.targets = null; app.results = null; scoring.setMinSpeed(null);
  app.spec = careerSpec(o.index); app.spec = { ...app.spec, mode: 'versus', key: 'versus' };
  chooseProfile(); if (app.profile.controls === 'pro') { app.profile = EASY; input.setMode(EASY.controls); }
  app.track = trackFor(careerSpec(o.index));
  const carId = save.state.car, start = gridStart(app.track, o.side);
  setGround(app.track, carId, save.state.cars[carId].paint, start);
  app.world = createWorld(Object.assign({}, app.track, { start }), { tune: versusTune() });   // every car in this mode drives the same
  app.turned = true; app.vs = o.run; app.boost = createBoost(app.track); app.laps = o.laps;
  o.run.path = o.run.kind === 'practice' ? null : createPathRecorder();
  if (FIRST_ON) scene.keepPools(true);
  app.progress = createProgress(app.track, o.laps); app.race = createRace(app.track, o.laps, scoring);
  app.ghost = null; scene.setGhost(null); hud.setBattle(null); hud.setToBeat(''); hud.setMissions(null);
  app.missionsShown = LOOP.MISSIONS.SHOWN; app.rivalRanOn = false; app.heardMissions = 0; app.heardCallouts = 0; app.lastTick = 0; app.settle = 0;
  app.state = 'countdown'; app.countdown = o.run.kind === 'practice' ? 1 : LOOP.COUNTDOWN;
  if (onboard.active) onboard.stop(false);
  sound.engineStart(); input.setStarted(false);
  screens.hide(); hud.setVisible(true); input.touch.setVisible(true);
  resetRun(); if (o.run.path) o.run.path.reset(app.world.car);
  hud.setCount('', false);
}
function finishVersus() {
  const r = versus.finish();
  if (!r) { app.settle = 0.05; return; }   // the room has not spoken yet: a moment longer on the road
  app.results = r; app.state = 'results'; app.lockout = LOOP.RESULTS_LOCKOUT;
  hud.setCount('', false); hud.setVisible(false); hud.setMissions(null); input.touch.setVisible(false);
  sound.ui('coin', 0, 0.45);
  screens.versusResults(r);
  if (FX_ON) countCoins(0.45);
}
/* A drift race's end (briefs/DRIFT-RACE.md; the code says battle): the
   rival run on to his line if the player finished first, both totals
   (each car's own score plus the lead and line bonuses it banked), who
   won (a tie is the player's), what each part was worth for each car,
   the coins (the run's at the career rate with no stars, and the prize
   the first time he is beaten), and the next thing to do. No stars, no
   ghost, no missions, nothing in the career: races gate nothing that
   exists. */
function finishBattle() {
  const spec = app.spec, def = rivalById(spec.rival), R = app.rival, L = app.lead.state;
  if (!R.state.finished) { R.finishRun(); app.rivalRanOn = true; }
  /* first home, the player is also paid for every second he was clear (TANDEM.MARGIN_SHARE) */
  const clear = L.owner[L.gates - 1] === 'player' ? Math.max(0, R.state.finishTime - (app.finishT || app.runTime)) : 0, clearPts = app.lead.margin(clear);
  const score = scoring.state.total + L.player.total + clearPts, them = R.points() + L.rival.total, won = score >= them, margin = score - them;
  const before = openRivals(save.state);
  const first = save.rivalResult(def.id, won, margin);
  const opened = openRivals(save.state).find(id => !before.includes(id)) || null;
  const coins = Math.floor(score * LOOP.COIN_PER_POINT) + (first ? def.prize : 0);
  save.addCoins(coins);
  save.setOnboarded();
  if (!won) app.lostTo[def.id] = (app.lostTo[def.id] || 0) + 1;
  const tip = won || (save.state.rivals[def.id] || {}).won ? null : garageTip(def, app.lostTo[def.id]);
  /* a race's results name the next car when the coins cover it, as a run's do (shopPick; 8 December 2026: he beat Kestrow with the coins for the hatch and saw no way to it); a lost race's garageTip says it instead */
  const pick = FIRST_ON && !tip ? shopPick() : null, shop = pick && pick.kind === 'car' ? pick : null;
  const s = scoring.state, rs = R.scoring.state;
  app.results = { finished: true, battle: true, tip, shop, mode: 'battle', score, best: s.best, rival: { id: def.id, name: def.name, total: them, seconds: R.state.finishTime }, won, margin, first, prize: first ? def.prize : 0,
    tandem: s.tandem, parts: { drift: s.drift - s.tandem, clean: s.clean, pace: s.pace, leads: L.player.lead, line: L.player.line, close: s.tandem, clear: clearPts, clearS: clear },
    rivalParts: { drift: R.driftPoints(), clean: rs.clean, pace: rs.pace, leads: L.rival.lead, line: L.rival.line, close: 0 },
    gates: L.gates, leadGates: L.player.gates, rivalGates: L.rival.gates, lineTo: L.owner[L.gates - 1] || null, changes: L.changes,
    coins, name: spec.name, label: runHead(spec).label, seconds: app.runTime, laps: app.laps, kind: app.track.kind, steps: tape.reduce((n, e) => n + e.n, 0), hash: app.world.hash(), rivalHash: R.hash(),
    offer: opened ? { id: opened, name: rivalById(opened).name } : null, next: nextRival(def), career: careerNext(), nextIndex: null, best2: (save.state.rivals[def.id] || {}).best };
  count('end.battle'); countOnce('first.finish');
  app.state = 'results'; app.lockout = LOOP.RESULTS_LOCKOUT;
  if (FX_ON && won) scene.fireworks(3);
  if (won) for (let i = 0; i < 3; i++) sound.ui('star', i + 1, 0.35 + i * 0.28);
  sound.ui('coin', 0, 0.45 + (won ? 3 : 0) * 0.28);
  hud.setCount('', false); hud.setVisible(false); hud.setMissions(null); input.touch.setVisible(false);
  if (ask) app.results.ask = ask.finished(spec);
  screens.results(app.results);
  if (FX_ON) countCoins(0.45 + (won ? 3 : 0) * 0.28);
}
/* After a lost race with a rival not yet beaten: the way to the garage
   (the author, 14 November 2026: he could not beat Varsk in the starter
   and nothing told him to buy a car). Shown when his car is dearer than
   the player's, or from the second loss to him this visit. It names the
   dearest car the coins will buy, else an upgrade step they will, else
   says to earn more; push makes GARAGE the results' main button, once
   there is something to buy and he has been lost to twice. */
function garageTip(def, losses) {
  const S = save.state, mine = carById(S.car), his = carById(def.car);
  if (losses < LOOP.GARAGE_TIP_LOSSES && his.price <= mine.price) return null;
  const car = ROSTER.filter(c => !S.cars[c.id] && c.price > mine.price && c.price <= S.coins).sort((a, b) => b.price - a.price)[0];
  const lv = upgradeLevels((S.cars[S.car] || {}).up), step = UPGRADE_STATS.some(k => lv[k] < LOOP.UPGRADE_PRICES.length && LOOP.UPGRADE_PRICES[lv[k]] <= S.coins);
  const faster = his.price > mine.price ? tr('tip.drives', { name: def.name, car: his.name.toLowerCase() }) : '';
  const text = car ? faster + tr('tip.car', { car: car.name.toLowerCase() }) : step ? faster + tr('tip.upgrade') : faster + tr('tip.earn');
  return { text, car: !!car, push: !!(car || step) && losses >= LOOP.GARAGE_TIP_LOSSES };
}
/* Where the career goes on from here, for a race's results: the first
   open track never finished, else the first open one short of three
   stars; null when there is neither. */
function careerNext() {
  const S = save.state, at = i => { const ch = CHAPTERS[chapterOf(i)]; return { index: i, name: CAREER[i].name, where: tr('where.track', { chapter: ch.name, n: i + 1 }) }; };
  for (let i = 0; i < CAREER.length; i++) if (careerUnlocked(S, i) && !S.career[String(i)]) return at(i);
  for (let i = 0; i < CAREER.length; i++) if (careerUnlocked(S, i) && S.career[String(i)].stars < 3) return at(i);
  return null;
}
/* The rival after def on the ladder, for a race's results: his name, and
   either that he is open (a button) or what still earns him; null after
   the last rival in the game. */
function nextRival(def) {
  const k = rivalIndex(def.id) + 1;
  if (k >= rivalsLive()) return k < RIVALS.length ? null : { last: true };
  const d = RIVALS[k], st = rivalState(save.state, k);
  return { id: d.id, name: d.name, open: st === 'open' || st === 'beaten', beaten: st === 'beaten', needs: rivalNeeds(save.state, k) };
}
/* the results' coins count up from nothing, starting with the coin sound */
let coinTimer = 0;
function countCoins(delay) {
  clearInterval(coinTimer);
  const els = [...document.querySelectorAll('#screens .coinsN')], el = els[0];   // the line under the score, and the breakdown's
  if (!el) return;
  const to = +el.dataset.to || 0, say = s => { for (const e of els) e.textContent = s; }, t0 = performance.now() + delay * 1000, span = 700;
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  say('+0');
  coinTimer = setInterval(() => {
    const k = Math.max(0, Math.min(1, (performance.now() - t0) / span));
    if (!el.isConnected) { clearInterval(coinTimer); return; }
    say('+' + fmt(to * (1 - Math.pow(1 - k, 3))));
    if (k >= 1) clearInterval(coinTimer);
  }, 33);
}

/* FREE DRIFT IS THE STUNT PARK (briefs/PLAYGROUND.md): no timer, no
   results, nothing paid but the challenges' levels, once each. The
   park's time of day moves on with each visit. */
function startFree(opts) {
  versus.left(true);
  endLoan();
  app.loan = (opts && opts.loan) || CLEAN ? NEWPLAY.LOAN : null;   // and from the menu too since 4 December 2026 (newplay.js CLEAN): never the starter in the park   // play first (briefs/NEW-PLAYER.md): the drift build, lent for this visit to the park
  chooseProfile();
  onboard.el.classList.add('park');   // SKIP sits under the park's list button
  if ((!CLEAN || inputSource() !== 'touch') && save.needsOnboarding()) onboard.start(inputSource(), app.profile.controls); else if (onboard.active) onboard.stop(false);   // a new player who picks the park first was shown the controls there (until newplay.js CLEAN)
  app.spec = { mode: 'free', key: 'free', name: tr('park.name') };
  app.track = freeGround(LOOP.PARK.PRESETS[app.parkVisits % LOOP.PARK.PRESETS.length]);
  if (app.track.park) { const src = input.record.source; app.track.park.brakeWord = src === 'pad' ? 'A' : src === 'keys' && input.keyUsed ? 'SPACE' : touchFirst() ? 'BRAKE' : 'SPACE'; }   // the practice lines painted at the start name the button the player has (env/park.js PRACTISE): the input in use once there is one, else the device's
  app.exitSide = 0; app.exitAsked = false; app.exitPrev = null;
  app.parkVisits++;
  if (app.loan) setGround(app.track, app.loan.car, app.loan.paint, null, app.loan);
  else setGround(app.track, save.state.car, save.state.cars[save.state.car].paint);
  app.progress = null; app.race = null; app.ghost = null; app.missions = null; hud.setMissions(null); scene.setGhost(null);
  app.park = createParkJudge(app.track); app.parkPaid = 0; app.inPark = false;
  scoring.setMinSpeed(PARK_TWO ? LOOP.PARK.MIN_SPEED : null);   // the parked donut scores nothing in the park (LOOP.PARK.MIN_SPEED)
  app.state = 'free';
  input.setStarted(false);
  screens.hide(); hud.setVisible(true); hud.setRun('', ''); hud.setToBeat(''); input.touch.setVisible(true);
  hud.setBattle(null);   // a race's points pill must not follow the player into the park (it did until 15 November 2026)
  app.guideSlide = 0; app.guideGap = 1; app.guideLong = false; app.guideHeld = 0; app.guideArmed = false; app.guideDoneT = 0; app.guideIntroT = 0; app.guideOn = false; hud.parkGoal(null);   // the guided goals (LOOP.PARK.GUIDE, parkGuide) start afresh with each visit, from the save's next one
  hud.setPark(true, parkTallyText(), PARK_TWO && CLEAN && !Object.keys(save.state.career).length && (save.state.park.course || 0) >= LOOP.PARK.GUIDE.STEPS.length ? LOOP.PARK.PURPOSE : null);   // what the park is for, while no challenge is live, until the career has a run (LOOP.PARK.PURPOSE)
  if (scene.park()) scene.park().setWon(save.state.park.won);
  resetRun();
  /* the first visit: one line on what the park is, once */
  if (!save.state.park.seen) { if (!CLEAN) hud.parkTip(app.loan ? tr('park.tipLoan') : tr('park.tip'), LOOP.PARK.TIP_SHOWN, app.loan ? 'loan' : ''); save.setParkSeen(); }
}
/* a touch screen, for the words the park paints: its BRAKE pedal, else the keyboard's SPACE */
function touchFirst() { try { return (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0; } catch (e) { return false; } }
/* the loan is for the park and ends as the player leaves it: the title then says so, once a visit, until the career's first run */
function endLoan() { if (app.loan) { app.loan = null; app.loanDone = true; } }
function parkTallyText() { const t = parkTally(save.state.park.won); return t.won + '/' + t.of; }
/* Every frame in the park: the levels the judge says were reached since
   the last frame are paid (the save pays each level once, and the lower
   ones with a higher one) and celebrated with the game's own spectacle;
   knocked cones stand up again once the car is away; the readout says
   what is being counted. */
let padY = true;
function parkFrame(dt) {
  const J = app.park.state;
  if (J.eventCount < app.parkPaid) app.parkPaid = 0;
  if (J.eventCount !== app.parkPaid) {
    for (const ev of J.events.slice(-Math.min(J.events.length, J.eventCount - app.parkPaid))) {
      const paid = save.parkWin(ev.id, ev.level);
      if (!paid.levels.length) continue;
      const top = paid.levels[paid.levels.length - 1], c = challengeById(ev.id);
      hud.parkWon({ id: ev.id, label: c.label, level: LEVELS[top - 1], coins: paid.coins, seconds: LOOP.PARK.WON_SHOWN });
      if (!CLEAN) hud.notice(c.name.toUpperCase() + ' ' + tr('lv.' + LEVELS[top - 1]).toUpperCase() + '  +' + paid.coins, 'mission');   // the readout says it too (newplay.js CLEAN: once is enough)
      if (FX_ON) scene.fireworks(top);
      for (let i = 0; i < top; i++) sound.ui('star', i + 1, i * 0.22);
      sound.ui('coin', 0, top * 0.22);
      hud.setPark(true, parkTallyText());
      if (scene.park()) scene.park().setWon(save.state.park.won);
    }
    app.parkPaid = J.eventCount;
  }
  restandCones(app.world);
  /* THE WAY OUT (park/layout.js EXIT, 5 December 2026, by the author's
     word): the arch driven through between its piers, the way out (from
     the start's side, X.out), starts the career at its next track (the
     first, for a new player); the crossing is judged here and acted on at
     the next frame's start. One way only, since a scripted stranger
     wandering the park crossed it the other way by chance
     (cars2/newcomer.js, 5 December 2026) */
  const X = app.track.park && app.track.park.exit;
  if (X) {
    const c0 = app.world.car, u = X.along === 'x' ? c0.x - X.x : c0.z - X.z, v = X.along === 'x' ? c0.z - X.z : c0.x - X.x, side = u > 0 ? 1 : -1;
    /* where the car crossed the line, between last frame's place and this one's, must be between the piers (a long frame at speed could end past a pier's outside) */
    if (app.exitSide && side !== app.exitSide && side === (X.out || side) && app.exitPrev) { const p = app.exitPrev, t = p.u / (p.u - u), vc = p.v + (v - p.v) * (isFinite(t) ? t : 1); if (Math.abs(vc) < X.gap / 2) app.exitAsked = true; }
    app.exitSide = side; app.exitPrev = { u, v };
  }
  parkGuide(dt);
  const L = J.live, c = L.id ? challengeById(L.id) : null;
  hud.park(L, c ? c.label : '', c ? sayValue(L.id, L.value) : '', L.id ? (save.state.park.won[L.id] || 0) : 0, dt);
  /* the list by gamepad: Y (the top face button) opens it */
  let y = false;
  try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.buttons[3] && p.buttons[3].pressed) y = true; } catch (e) { y = false; }
  if (y && !padY) { openParkList(); padnav.focus(null); }   // the pad opened it, so the pad's ring is up at once and B goes straight back
  padY = y;
}
/* THE GUIDED GOALS (LOOP.PARK.GUIDE, 6 December 2026): a new player's one
   goal at a time in the park, its arrow and distance in the readout, its
   beam on the target; each done pays coins and saves, and the last, the
   career arch, is done by driving through it (park-exit). Only in the park
   twice the size with the clean first minute, until the career has a run. */
function guideActive() {
  const P = app.track && app.track.park;
  return PARK_TWO && CLEAN && !!P && !!P.exit && !Object.keys(save.state.career).length && (save.state.park.course || 0) < LOOP.PARK.GUIDE.STEPS.length;
}
function parkGuide(dt) {
  const GD = LOOP.PARK.GUIDE, P = app.track.park, pk = scene.park();
  if (!guideActive()) { if (app.guideOn) { app.guideOn = false; hud.parkGoal(null); if (pk) pk.setGuide(null); } return; }
  if (!app.guideOn) { app.guideOn = true; const k = save.state.park.course || 0; app.guideIntroN = k; app.guideIntroT = k < GD.STEPS.length - 1 ? GD.INTRO.seconds : 0; }   // each visit opens on the hook (GD.INTRO)
  const n = save.state.park.course || 0, step = GD.STEPS[n], c = app.world.car;
  const sliding = scoring.state.drifting && scoring.state.gap === 0 && !!input.record.handbrake;   // a slide the player made: BRAKE held (since 6 December 2026, evening: a steered slide without it did the goals for a player who had not found BRAKE)
  app.guideGap = sliding ? 0 : app.guideGap + dt;
  if (app.guideDoneT > 0) {   /* DONE, and how long it was held */
    app.guideDoneT -= dt;
    /* NOW HOLD IT means the drift the player is in (25 December 2026): its seconds go on while DONE shows, and only its end starts the count again. The count had wanted a drift begun after the words came up, so whoever did as told and held on read 0.0 s for as long as he held */
    if (step.id === 'hold') { if (sliding && app.guideArmed) app.guideSlide += dt; else if (app.guideGap >= GD.GRACE) { app.guideSlide = 0; app.guideArmed = true; } }
    hud.parkGoal({ done: true, held: app.guideHeld, coins: GD.COINS }); if (pk) pk.setGuide(null);
    return;
  }
  app.guideHeld = 0;
  if (!sliding && app.guideGap >= GD.GRACE) app.guideArmed = true;   // the first step counts only a slide begun after it showed; the hold goes on with the first step's own (below)
  const tg = step.target === 'exit' ? P.exit : null;
  let dist = null, angle = null, done = false;
  if (tg) {
    const dx = tg.x - c.x, dz = tg.z - c.z, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    dist = Math.hypot(dx, dz); angle = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
  }
  if (step.seconds) {   /* a drift held: its seconds, through a break no longer than GRACE */
    const over = app.guideGap >= GD.GRACE;
    if (sliding && app.guideArmed) app.guideSlide += dt;
    if (step.id === 'slide') done = app.guideSlide >= step.seconds;
    else {
      if (app.guideSlide >= step.seconds && !app.guideLong) { app.guideLong = true; sound.ui('star', 1, 0); if (FX_ON) scene.fireworks(1); }   // reached: it is said at once, and the count runs on to the drift's end
      done = app.guideLong && (over || app.guideSlide >= GD.HOLD_MAX);
    }
    if (over && !done) app.guideSlide = 0;
  }
  if (done) {
    countOnce(step.id === 'slide' ? 'first.drift' : 'first.hold');
    app.guideHeld = step.id === 'hold' ? app.guideSlide : 0;
    save.setCourse(n + 1); save.addCoins(GD.COINS); app.guideDoneT = app.guideHeld ? GD.HELD_SHOWN : GD.DONE_SHOWN; app.guideLong = false; app.guideIntroT = 0;
    app.guideArmed = step.id === 'slide'; if (!app.guideArmed) app.guideSlide = 0;   // the drift that did the first step is the one the next asks to be held
    sound.ui('coin', 0, 0); if (FX_ON && step.id === 'slide') scene.fireworks(1);
    hud.parkGoal({ done: true, held: app.guideHeld, coins: GD.COINS }); if (pk) pk.setGuide(null);
    return;
  }
  if (pk) pk.setGuide(tg ? { x: tg.x, z: tg.z } : null);
  if (app.guideIntroT > 0 && n !== app.guideIntroN) app.guideIntroT = 0;   // a step done (or set) while it showed: straight on to the next
  if (app.guideIntroT > 0 && !(app.guideSlide > 0)) {   /* the hook, before the step itself; a drift under way shows its step at once */
    app.guideIntroT -= dt; const I = GD.INTRO, N = String(GD.STEPS.length);
    hud.parkGoal({ intro: [(n ? I.back : I.first).replace('{n}', N).replace('{k}', String(n + 1)), n ? I.thenBack : I.then] });
    return;
  }
  /* the race, one press from the readout: by the input in use, or the arch alone on a gamepad */
  const press = step.id === 'arch' ? ({ touch: 'tap', keys: 'enter' })[inputSource()] || '' : '';
  /* on a keyboard the drift needs W as well: its words alone, HOLD SPACE AND STEER, done from a standstill as they said, sent the car backwards in circles for as long as they were kept (25 December 2026; on touch the slider drives) */
  const text = press ? tr('guide.arch.' + press) : step.id === 'slide' && KEYS_PEDALS && P.brakeWord === 'SPACE' ? tr('guide.slide.keys', { w: keyLabel('KeyW', 'W') }) : step.id === 'hold' && app.guideLong ? tr('guide.letgo') : step.text;   // the seconds reached: how a slide ends, which nothing said (1 January 2027)
  hud.parkGoal({ n: n + 1, of: GD.STEPS.length, word: GD.WORD, text: text.replace('{brake}', tr('bw.' + (P.brakeWord || 'BRAKE'))).replace('{s}', String(step.seconds || '')), angle, dist, held: step.id === 'hold' ? app.guideSlide : null, tap: !!press, free: step.id === 'arch' });
}
/* the last step's readout pressed: the race starts as if the arch had been driven through (at the next frame's start) */
function guideRace() {
  if (app.state !== 'free' || !guideActive() || app.guideDoneT > 0 || LOOP.PARK.GUIDE.STEPS[save.state.park.course || 0].id !== 'arch') return false;
  sound.ui('tap'); app.exitAsked = true; return true;
}
/* the list from inside the park: the park waits as it is */
function openParkList() { if (app.state !== 'free' || !app.park) return; app.inPark = true; showMenu('park'); }
function closeParkList() {
  if (!app.inPark || !app.park) { menuGround(); showMenu('title'); return; }
  app.inPark = false; app.state = 'free'; last = -1; acc = 0;
  screens.hide(); hud.setVisible(true); input.touch.setVisible(true);
}

function onAction(action, arg) {
  /* the title is up before the game is ready (see "go"): a press then is kept and acted on once it is, but full screen needs the press itself */
  if (!running) { if (action === 'fullscreen') toggleFullscreen(); else pendingAction = [action, arg]; return; }
  sound.ui('tap');
  if (versus.action(action, arg)) return;
  switch (action) {
    case 'music': sound.setMusic(!sound.music); showMenu('title'); break;
    /* the language (briefs/CHINESE.md, briefs/SPANISH.md): the tile opens the choice of three in the bottom row's place, with the ring on the language in use; a choice is remembered on the device and everything shown said again (onLang below), and choosing the one in use closes the choice */
    case 'langs': app.langOpen = true; showMenu('title'); if (padnav.owns && padnav.owns()) padnav.focus('lang|' + langNow()); break;
    case 'lang': app.langOpen = false; if (!LANGS.includes(arg) || arg === langNow()) { setLang(arg); showMenu('title'); if (padnav.owns && padnav.owns()) padnav.focus('langs|'); } else setLang(arg); break;
    case 'autogo': if (input.touch.pads) input.touch.setAutoGo(!input.touch.autoGo); showMenu('title'); break;   // the slider drives, or only GO does (input/pads.js AUTO_GO), a preference of the device
    case 'controls': controls.toggle(inputSource()); showMenu('title'); break;   // Pro or Easy for the input in use, a preference of the device (input/mode.js)
    case 'fullscreen': app.fsMine = true; toggleFullscreen(); break;
    case 'sound': sound.setMuted(!sound.muted); soundButton(); showMenu('title'); break;
    case 'say': case 'say-why': case 'say-open': case 'say-skip': case 'say-send': askAction(action, arg); break;   // the one question on the results
    case 'title': menuGround(); showMenu('title'); break;
    case 'career': app.careerTab = null; showMenu('career'); break;
    case 'career-tab': app.careerTab = arg; showMenu('career'); break;   // the career's chapters are tabs (briefs/MENUS.md): Q and E, a pad's shoulders, or a touch
    case 'rival-info': break;   // a rival not yet earned: his row shows his detail (ui/screens.js), and choosing him does nothing
    case 'rivals': menuGround(); showMenu('rivals'); break;
    case 'garage': app.picked = null; app.tab = 'cars'; app.preview = {}; showMenu('garage'); break;
    case 'garage-tab': app.tab = arg; showGarage(); break;
    /* the results' way to the garage (briefs/FIRST-MINUTE.md): the garage on the item the coins buy, shown on the car, its BUY one press away */
    case 'shop': { const [kind, item] = String(arg || '').split(':'); app.picked = kind === 'car' && ROSTER.some(c => c.id === item) && !save.state.cars[item] ? item : null; app.tab = kind === 'paint' || KINDS.includes(kind) ? kind : 'cars'; app.preview = {}; if (kind === 'paint' ? !!PAINTS.find(p => p.id === item) : KINDS.includes(kind) && isItem(kind, item)) app.preview[kind] = item; showMenu('garage'); break; }
    case 'free': startFree(); break;
    case 'park': app.inPark = false; showMenu('park'); break;   // the list from the title: DRIVE starts the park
    case 'park-back': closeParkList(); break;
    case 'park-exit': { if (guideActive()) save.setCourse(LOOP.PARK.GUIDE.STEPS.length); const n = careerNext(); if (n) startRun(careerSpec(n.index)); else { menuGround(); showMenu('career'); } break; }   // the park's way out: the career's next track, or the career's list once every track is done
    case 'park-info': break;   // a card: nothing to do, it is a button so a gamepad can walk the list
    /* THE PARK, LIVE: the name typed in the list, the invite link copied, a player muted for the visit */
    case 'live-name': {
      const field = document.getElementById('liveNameIn');
      const r = livePark.setName(arg !== undefined && arg !== null ? arg : field ? field.value : '');
      app.liveMsg = !r.ok ? r.error : r.blocked ? tr('live.blocked', { name: r.name }) : tr('live.youAre', { name: r.name }); app.liveMsgBad = !r.ok || !!r.blocked;
      if (field) field.blur();
      showMenu('park'); break;
    }
    case 'live-invite': {
      const link = livePark.invite();
      if (!link) break;
      copyText(link, 'Link').then(msg => { app.liveMsg = msg.replace(/^https?:\/\//, ''); app.liveMsgBad = false; if (app.state === 'park') showMenu('park'); });
      break;
    }
    case 'live-mute': livePark.mute(arg); showMenu('park'); break;
    case 'daily': startRun(dailySpec()); break;
    case 'onboard': startRun(careerSpec(0), { onboard: true }); break;
    case 'first': startRun(careerSpec(0)); break;   // a new player's main button: career track 1 in one click
    case 'lab': if (app.state !== 'lab' && app.lab && app.lab.spec) setLab(app.lab.settings, app.lab.seed); showMenu('lab'); break;   // back from a run: the car to the line, the backdrop as the Lab left it
    case 'lab-set': labSet(arg); break;
    case 'lab-new': setLab(app.lab.settings, randomSeed()); showMenu('lab'); break;
    case 'lab-drive': if (app.lab && app.lab.spec) startRun(app.lab.spec); break;
    case 'lab-copy': case 'lab-link': {
      const L = app.lab, code = app.state === 'results' && app.results && app.results.code ? app.results.code : L && L.code;
      if (!code) break;
      copyText(action === 'lab-link' ? linkFor(code) : code, action === 'lab-link' ? 'link' : 'code').then(msg => {
        if (app.state === 'lab') { L.message = msg; showMenu('lab'); }
        else if (app.state === 'results' && app.results) { app.results.message = msg; screens.results(app.results); }
      });
      break;
    }
    case 'lab-code': {
      const field = document.getElementById('codeIn');
      const text = arg !== undefined && arg !== null && arg !== '' ? arg : field ? field.value : '';
      const r = specFromCode(text);
      if (r.error) { if (app.lab) { app.lab.message = tr('lab.notCode', { error: sayCodeError(r.error) }); app.lab.error = true; } showMenu('lab'); }
      else { setLab(r.spec.settings, r.spec.seed, tr('lab.loaded', { code: r.spec.code.slice(0, 4) })); showMenu('lab'); }
      break;
    }
    case 'play-career': { const i = +arg; if (careerUnlocked(save.state, i)) startRun(careerSpec(i)); break; }
    case 'battle': { const d = rivalById(arg); if (d && rivalOpen(save.state, d.id)) startRun(battleSpec(d)); break; }
    case 'again': if (app.vs) { const b = document.querySelector('.results .nxt:not(:disabled)'); if (b) b.click(); } else if (app.spec && app.spec.mode !== 'free') startRun(app.spec, app.duel && app.results && app.results.score < app.duel.score ? { duel: app.duel } : undefined); break;   // the same run again until it is beaten
    /* the leaderboards (board/): a board, a day's or a career track's; a run on it raced; the runs kept on the device or posted; a run shared */
    case 'board': menuGround(); showBoard(arg); break;
    case 'board-tab': showBoard(arg === 'career' ? 'c:' + ((careerNext() || {}).index || 0) : todayBoard()); break;
    case 'board-step': { const b = parseBoard(app.board && app.board.b); if (b && b.kind === 'career') { let i = b.index; do { i = (i + +arg + CAREER.length) % CAREER.length; } while (!careerUnlocked(save.state, i)); showBoard('c:' + i); } break; }
    case 'board-post': setPosting(!posting()); app.board.posting = posting(); screens.board(save.state, app.board); break;
    case 'board-drive': { const b = parseBoard(app.board && app.board.b); if (!b) break; if (b.kind === 'daily') startRun(dailySpec()); else if (careerUnlocked(save.state, b.index)) startRun(careerSpec(b.index)); break; }
    case 'duel': askRun(arg); break;
    case 'challenge': if (app.board && app.board.run) raceRun(app.board.run); break;
    case 'share': shareRun(); break;
    case 'pick-car': app.picked = arg; app.preview = {}; showGarage(); break;
    case 'buy-car': if (save.buyCar(arg, carById(arg).price)) { save.chooseCar(arg); app.picked = arg; app.preview = {}; menuGround(); } showGarage(); break;
    case 'choose-car': if (save.chooseCar(arg)) menuGround(); showGarage(); break;
    case 'upgrade': { const id = app.picked || save.state.car; if (save.buyUpgrade(id, arg) && id === save.state.car) menuGround(); showGarage(); break; }
    /* a paint: the car's own and the one it wears are free and go on at once; any other is shown on the car, and PAINT IT buys it */
    case 'paint': {
      const id = app.picked || save.state.car, car = carById(id), mine = save.state.cars[id];
      if (mine && (arg === car.paint || arg === mine.paint)) { save.setPaint(id, arg); delete app.preview.paint; }
      else app.preview.paint = arg;
      showGarage(); break;
    }
    case 'buy-paint': {
      const id = app.picked || save.state.car, mine = save.state.cars[id];
      if (mine && arg !== mine.paint && save.state.coins >= LOOP.PAINT_PRICE && save.setPaint(id, arg)) { save.addCoins(-LOOP.PAINT_PRICE); delete app.preview.paint; }
      showGarage(); break;
    }
    /* a cosmetic, as kind:id: one already owned goes on at once; any other is shown on the car, and BUY buys it */
    case 'look': {
      const [kind, item] = String(arg || '').split(':'), id = app.picked || save.state.car, mine = save.state.cars[id];
      if (!KINDS.includes(kind) || !isItem(kind, item)) break;
      if (mine && owns(mine, kind, item)) { save.wearCosmetic(id, kind, item); delete app.preview[kind]; }
      else app.preview[kind] = item;
      showGarage(); break;
    }
    case 'buy-look': {
      const [kind, item] = String(arg || '').split(':'), id = app.picked || save.state.car;
      if (save.buyCosmetic(id, kind, item)) delete app.preview[kind];
      showGarage(); break;
    }
  }
}
/* THE LANGUAGE CHANGED (the title's tile, briefs/CHINESE.md): every piece built once has been told (onLang in each); the title is drawn again on its ground, built afresh so the world's words are the new language's, with the ring kept on the tile */
onLang(() => {
  if (app.state !== 'title') return;
  menuGround(); showMenu('title');
  if (document.querySelector('#screens [data-action="langs"]') && padnav.owns && padnav.owns()) padnav.focus('langs|');
});
hud.exit.addEventListener('click', () => { if (versus.leaving()) return; if (app.state !== 'dev') { menuGround(); showMenu('title'); } });
/* the park's list: its button in the HUD, or L or Tab on a keyboard (the same key, or ESC by the menus' keys, comes back) */
hud.goal.addEventListener('click', e => { e.stopPropagation(); guideRace(); });
window.addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON'))) guideRace(); });
hud.plist.addEventListener('click', e => { e.stopPropagation(); sound.ui('tap'); openParkList(); });
window.addEventListener('keydown', e => {
  if (e.code !== 'KeyL' && e.code !== 'Tab') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;   // typing a name in the park's list (live/ui.js)
  if (app.state === 'free' && app.park) { e.preventDefault(); openParkList(); }
  else if (app.state === 'park' && app.inPark) { e.preventDefault(); closeParkList(); }
});
/* F: full screen, anywhere, on and off (8 December 2026, the author: "a key they could press to make it fullscreen"). A key press is a user's gesture, which the browser asks for. */
window.addEventListener('keydown', e => {
  const t = e.target;
  if (e.code !== 'KeyF' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) return;
  if (!fullscreenAvailable()) return;
  e.preventDefault(); app.fsMine = true; toggleFullscreen();
});
/* full screen: a button in the HUD beside the exit, and one on the title */
if (fullscreenAvailable()) { hud.fs.hidden = false; hud.fs.innerHTML = fullscreenIcon(false); }   // on an iPhone's Safari it shows how to add the game to the Home Screen (ui/fullscreen.js)
hud.fs.addEventListener('click', e => { e.stopPropagation(); app.fsMine = true; toggleFullscreen(); });
/* sound on or off: a button in the HUD and one on the title */
function soundButton() { hud.snd.innerHTML = soundIcon(sound.muted); hud.snd.setAttribute('aria-label', tr(sound.muted ? 'aria.soundOff' : 'aria.soundOn')); }
if (sound.available) { hud.snd.hidden = false; soundButton(); }
hud.snd.addEventListener('click', e => { e.stopPropagation(); sound.setMuted(!sound.muted); soundButton(); });
onFullscreenChange(on => {
  hud.fs.innerHTML = fullscreenIcon(on); hud.fs.setAttribute('aria-label', tr(on ? 'aria.fsExit' : 'aria.fs'));
  /* ESC in full screen is the browser's own (it leaves full screen and the game never hears it), so leaving full screen in a run or the park by any way but the game's own button or F is ESC, and goes to the title as ESC does out of full screen (ui/padnav.js KEYNAV). Where the browser offers the Keyboard Lock API (Chromium), full screen locks ESC to the game (ui/fullscreen.js lockEscape), so ESC is the game's there and full screen is left by holding it; this is for the browsers without it. */
  const mine = app.fsMine; app.fsMine = false;
  if (on) nudgeTaken();   // full screen: the nudges have done their job (ui/nudge.js)
  if (!on && !mine && (app.state === 'drive' || app.state === 'countdown' || app.state === 'free')) { hud.exit.click(); return; }
  if (app.state === 'title') showMenu('title');
});

/* ---- go ---- */
let running = false;
/* The title at once, before the 3D is ready, so the first thing a visitor
   sees is the game's own title on its dark ground; the backdrop comes in
   behind it when the renderer has started. A press in that time waits in
   pendingAction. Only a visit bound for the title (not a track link, the
   bench or the probes' ground) draws it early. */
let pendingAction = null;
if (CLEAN) document.body.classList.add('clean');   // the clean first minute's placements (index.html body.clean)
/* PLAY FIRST (briefs/NEW-PLAYER.md, ?start=park): a visitor with nothing in the save lands driving in the stunt park, no click, in the car lent for it; anyone else opens on the title */
const hadSave = !untouched(save.state);   // read before the landing touches it, for the counts (count/count.js)
const raceAsked = BOARD_ON && query.has('race') ? String(query.get('race')).toLowerCase() : null;   // somebody's run, by their link (SHARE)
if (raceAsked !== null) { try { const u = new URL(location.href); u.searchParams.delete('race'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* the address keeps it */ } }
/* a friend's race (?vs=CODE), or the one this page was in when the browser threw it away: straight to it, before the park, the first steps or the title */
const vsAsked = versus.on && query.has('vs') ? query.get('vs') : null;
if (query.has('vs')) { try { const u = new URL(location.href); u.searchParams.delete('vs'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) { /* the address keeps it */ } }
const versusFirst = !devGround && query.get('bench') !== '1' && !query.has('track') && versus.wants(vsAsked);
const playFirst = !devGround && query.get('bench') !== '1' && !query.has('track') && raceAsked === null && !versusFirst && ((START_PARK && (untouched(save.state) || (CLEAN && parkOnly(save.state)))) || !!(liveCfg.on && liveCfg.code));   // an invite (?live=CODE, live/ui.js) lands in the park too
if (!devGround && query.get('bench') !== '1' && !query.has('track') && !playFirst && !versusFirst) {
  try { screens.title(save.state, titleInfo()); lifted(); } catch (e) { screens.hide(); }   // the title comes with the game if it cannot come sooner
}
/* THE WORDMARK (index.html #splash) stands alone on the dark ground from the page's first paint: until the title is drawn, or, playing first, until the park's or the race's first frame, never with the title's buttons. It was made here until 25 December 2026, so all the time the game's files took to come (seconds, on a slow line) the page was empty */
function lifted() { const el = document.getElementById('splash'); if (el) el.remove(); try { sessionStorage.removeItem('driftfever.cg.again'); } catch (e) { /* no storage */ } }
function loop(t) { requestAnimationFrame(loop); frame(t); }   // the next frame asked for first: a fault in one costs that frame, not the game
scene.ready.then(() => {
  resize();
  if (FX_ON) {
    document.body.classList.add('fx');
    /* the low tier has no post pass, so its vignette is a gradient over the canvas (the high tier's is in the grade) */
    if (scene.info().tier === 'low') { const v = document.createElement('div'); v.id = 'vignette'; document.body.insertBefore(v, root); }
  }
  if (devGround) {
    /* the feel prototype's endless drive, for the probes and for tuning */
    app.state = 'dev';
    chooseProfile();   // Easy unless Pro is on the address too
    app.track = groundByName(devGround === 'park' ? 'park' : 'track');
    setGround(app.track, 'starter', 'cyan');
    hud.setVisible(true); hud.setRun(devGround === 'park' ? 'car park' : 'test track', ''); input.touch.setVisible(true); hud.exit.hidden = true;
    resetRun();
    if (autoDrive) app.driver = createDriver(app.track, { drift: app.track.kind === 'circuit' ? 'sweeper' : null });
  } else if (query.get('bench') === '1') {
    /* the bench (bench.js): a heavy race driven by the scripted players,
       measured on both tiers, stopped long before its line; nothing saved */
    runBench({
      root,
      begin() {
        startRun(battleSpec(rivalById(BENCH.RIVAL)), { bench: true });
        app.countdown = 0;
        app.driver = createPlayer(app.ground, 'mixed', null, () => (app.rival && app.rival.solid() ? app.rival.world.car : null));
      },
      end() { app.state = 'bench'; app.driver = null; hud.setVisible(false); input.touch.setVisible(false); },
      tier: () => scene.info().tier,
      setTier: t => scene.setTier(t),
      info: () => scene.info(),
      frameMs: () => frameMs,
      adapt: () => scene.adaptState(),
    });
  } else if (query.has('track')) {
    /* a track link: the Lab on that track, one click from driving it; a
       bad code is a plain message on the Lab, never a crash */
    const r = specFromCode(query.get('track'));
    if (r.error) { openLab(); app.lab.message = tr('lab.notLink', { error: sayCodeError(r.error) }); app.lab.error = true; }
    else setLab(r.spec.settings, r.spec.seed, tr('lab.shared', { code: r.spec.code.slice(0, 4) + '-' + r.spec.code.slice(4, 8) + '-' + r.spec.code.slice(8) }));
    showMenu('lab');
  } else if (versusFirst) {
    versus.boot(vsAsked);
  } else if (playFirst) {
    startFree({ loan: true });
  } else {
    /* every visit opens on the title, the first one too (the author's
       decision, 15 November 2026, after a friend played one track and one
       rival and left without seeing the rest). A new player's main
       button is one click from career track 1, and the prompts come on
       the first run of whatever is picked. */
    menuGround();
    showMenu('title');
    /* a link to somebody's run: it is offered once it is here, if the player has not gone elsewhere */
    if (raceAsked !== null) { const n = ++boardAsk; getRun(raceAsked).then(run => { if (n !== boardAsk || app.state !== 'title') return; const why = run ? duelSpec(run).why : tr('bd.gone'); if (why) { showBoard(todayBoard(), why); return; } app.board = { b: run.board, run }; showMenu('challenge'); }); }
  }
  running = true; lifted();
  if (!devGround && query.get('bench') !== '1') countVisit(hadSave);
  frame(performance.now());
  requestAnimationFrame(loop);
  window.__ready = true;
  if (pendingAction) { const [a, g] = pendingAction; pendingAction = null; onAction(a, g); }
}).catch(e => {
  screens.hide();   // the early title would stand over the message
  lifted();
  const el = document.getElementById('fail');
  el.textContent = tr('fail.renderer') + (e && e.message || e);
  el.hidden = false;
  console.error(e);
});

/* ---- the probe API: the feel probes' window.__feel, unchanged in
   shape, and window.__loop for the game loop's ---- */
window.__feel = {
  draw: true,          // the probes turn the GPU submission off on the way to a frame
  inject: null,        // { steer, throttle, brake, handbrake } written over the live input by the probes
  TUNE, STEP, scoring, chase, scene, input, padnav, sdk, hud, view, pose, tape, groundName: devGround || null, tunedFromDevice: tuned,
  get world() { return app.world; },
  frame, restart: resetRun,
  hash: () => app.world.hash(),
  info: () => ({ ...scene.info(), running, physMs, steps: lastSteps, frameMs, state: app.state }),
  /* opts.player: 'grip', 'slide' or 'mixed', a scripted player with a player's hands (rivals/players.js); else the scripted drifter's options */
  setDriver(opts) { app.driver = opts ? (opts.player ? createPlayer(app.ground, opts.player, opts.drive, () => (app.rival && app.rival.solid() ? app.rival.world.car : null)) : createDriver(app.ground, opts)) : null; return app.driver; },
  /* Replay a tape (run length entries) from a fresh start, no drawing. Returns the hash. */
  replay(t) {
    resetRun();
    for (const e of t) for (let i = 0; i < e.n; i++) stepOnce({ steer: e.s, throttle: e.t, brake: e.b, handbrake: e.h });
    return app.world.hash();
  },
  /* Step a fixed input for n steps from the current state, no drawing. */
  step(n, rec) { const q = quantise(rec); for (let i = 0; i < n; i++) stepOnce(q); return app.world.hash(); },
  tapeCopy: () => tape.map(e => ({ ...e })),
  onScreen(margin) { scene.camera.updateMatrixWorld(); return carOnScreen(THREE, scene.camera, pose, box, margin || 0); },
};
window.__loop = {
  resetDone,   // the keys the global reset removed on this load (src/reset.js), or null
  app, save, LOOP, screens, sound, onboard, standIn: { tracks: TRACK_STAND_IN, cars: CAR_STAND_IN },
  controls, profile: () => app.profile, raceGhostKey: k => ghostKey(k),   // briefs/PRO-CONTROLS.md: the switch, this run's profile, and where its ghost is kept
  lab: { setLab, labSpec, specFromCode, state: () => app.lab && { settings: app.lab.settings, seed: app.lab.seed, code: app.lab.code, message: app.lab.message, error: app.lab.error, track: app.lab.track && { name: app.lab.track.name, length: app.lab.track.length, kind: app.lab.track.kind, corners: app.lab.track.corners.length, bridges: (app.lab.track.bridges || []).length, fallback: !!app.lab.track.fallback, theme: app.lab.track.theme, preset: app.lab.track.preset } } },
  action: onAction, startRun, dailySpec, careerSpec, careerUnlocked, trackFor, battleSpec: id => battleSpec(rivalById(id)), RIVALS, TANDEM,
  get showroom() { return showroomNow(); }, garage: () => ({ picked: app.picked, tab: app.tab, preview: { ...app.preview } }),
  portraits,
  carShown: () => app.carShown, loan: () => app.loan, map, startFree: o => startFree(o),   // briefs/NEW-PLAYER.md: the car on the ground, and the park's loan while it lasts
  park: () => app.park, parkList: { open: openParkList, close: closeParkList },
  versus,   // racing another person (versus/mode.js)
  live: livePark,   // the park, live (live/ui.js): its client, its state and its events, for the probes
  rival: () => app.rival, tandem: () => app.tandem.state, lead: () => app.lead && app.lead.state,
  /* the probes: the next battle's rival with a start offset, a grip share or a driving number changed (rivals/rival.js opts); null for none */
  setRivalProbe(o) { app.rivalProbe = o || null; },
  progress: () => app.progress && app.progress.state,
  results: () => app.results, ask: () => ask,
  ghostHash: () => app.ghost ? app.ghost.hash() : null,
  ghostState: () => app.ghost && app.ghost.world ? { steps: app.ghost.state.steps, done: app.ghost.state.done, x: app.ghost.world.car.x, z: app.ghost.world.car.z, yaw: app.ghost.world.car.yaw } : null,
  showMenu,
  skipCountdown() { if (app.state === 'countdown') { app.countdown = 0; } },
  /* the probes: end the run now, as its line would (briefs/RIVALS-LADDER.md measure 4 reads the offers this way) */
  finishNow() { if (app.state === 'drive' || app.state === 'countdown') finishRun(); return app.results; },
  missions: () => app.missions && { list: app.missions.missions, ...JSON.parse(JSON.stringify(app.missions.state)) },
  /* the probes: judge every mission the current track could carry, not only its three */
  judgeAll() { app.missions = createMissionJudge(allMissionsFor(app.track, app.laps), app.track, app.laps); app.missions.probe = true; app.heardMissions = 0; return app.missions.missions; },
  missionsFor: (track, laps) => missionsFor(track, laps),
  /* Replay a tape through the real run structure on the spec: the
     countdown skipped, every step a drive step, the results computed as
     the run's would be. No drawing. Returns the results. */
  replayRun(spec, t, keepJudge) {
    if (!keepJudge) startRun(spec);
    app.driver = null; app.countdown = 0; app.state = 'drive'; input.setStarted(true);
    for (const e of t) { for (let i = 0; i < e.n; i++) { if (app.settle > 0) break; driveStep({ steer: e.s, throttle: e.t, brake: e.b, handbrake: e.h }); } if (app.settle > 0) break; }
    if (app.settle > 0) finishRun(); else { app.state = 'results'; app.results = null; }
    return app.results;
  },
};
