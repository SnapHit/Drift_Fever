# Project instructions for crazygames/

This folder is **Drift Fever: CrazyGames edition**, a port of the live game
at driftfever.com onto a real 3D renderer for CrazyGames. One simulation,
two renderers. **Read `BRIEF.md` in full before writing any code.** It is
the source of truth, its stages are the build order, and every hard limit
in it is a hard limit here.

It lives inside the Drift_Fever repository as a separate build. The live
game is `index.html` at the repository root (one self-contained file,
Canvas 2D, served by the root Worker). **A crazygames session changes
nothing outside `crazygames/`.** Gameplay changes happen in the root
`index.html` first, in their own session under the root `CLAUDE.md`, and
are re-vendored here by commit. If the renderer appears to need a gameplay
change, stop and say so. **One recorded exception, by the author's
decision of 11 December 2026: the stunt park, live
(`briefs/PARK-LIVE.md`) touched the root**: `wrangler.jsonc`, the Worker
script `worker/index.js`, the root `package.json` that pins wrangler,
`publish-check.sh` and the root `CLAUDE.md`'s Deploy section, which says
how that Worker is run and deployed. The Worker imports
`game/src/live/protocol.js` and `names.js` from here, so a change to
either changes the Worker: run `game/test/live/room.js` (it starts the
real Worker under `wrangler dev`) and a dry run after one.

## The road to outstanding, 22 November 2026: read ROADMAP.md first

CrazyGames rejected the game at Basic Launch review for overall
quality. By the author's word the same day, **only two things are
fixed: it works instantly in a browser, and it is called Drift Fever.
Everything else, the hard constraints below included, is now a default
that a brief may change when it says why.** `ROADMAP.md` is the plan:
what the evidence says, the rounds, and what must be true before
resubmitting. Round 1 was two briefs run in parallel on their own
branches, `briefs/COVER-LOOK.md` and `briefs/PRO-CONTROLS.md`, both
merged and the default since 22 November. Round 2 is
`briefs/FIRST-MINUTE.md` (the first minute, and the starter car a
friend of the author's found "clunky" on track 1), merged on 23
November and the default since that afternoon (`?first=1` for the game
before it).

## The driving baseline, 6 December 2026: do not change it by accident

By the author's word after he played it on his phone: "the drifting
problem is solved - it plays brilliantly and feels like balanced
drifting now. So let's lock that in as the new baseline for the driving
engine and dynamics." **The driving at commit 9109cb5 is the
baseline**, and every later change to how a car drives is measured
against it and needs his word. What it is:

- Round 2's handling (`FIRST`, revision 5) on every career car, starter
  and paid (`CARS2`, revision 105, with each paid car's `CARS2.CAR`:
  the held turn's clock, the pressed kick, `DRIFT_CARVE` 0.9, a kind
  wall starting no drift for 0.4 s), at the career's pace
  (`FIRST.PACE`: ACCEL x1.22, TOP_SPEED x1.33, DRAG x0.77); the park's
  loan, the drift build fully upgraded on the same handling at the
  same scaling.
- **A turn bleeds no speed**: `HOLD_SCRUB` 0, `TURN_LIFT` 0.7, so only
  BRAKE slows the car.
- **The kick only while BRAKE is held** (`KICK_PRESSED` 1), and on
  touch **BRAKE held with steering drives in a slide** (`BRAKE_DRIVES`
  1), so a slide holds for seconds; BRAKE alone brakes and reverses a
  stopped car (`BRAKE_REVERSE` 0.25 s).
- On touch, the slider and pedals (`NEWPLAY.PADS`, revision 6; the
  slider `PADS` in `input/pads.js`: dead middle 0.06, curve 1.6) with
  **steering drives**: a thumb on the slider holds the throttle
  (`AUTO_GO`, on by default, AUTO GO on the title turns it off).
- Keys on the pedals' profile since the evening of 6 December 2026, by
  his word ("make the desktop experience consistent with the mobile
  experience"): W or Up is GO, SPACE, Shift, S or Down is BRAKE, and the
  steering keys never drive (`src/newplay.js` `KEYS_PEDALS`; `?keys=1`
  the keyboard before it, driving itself). Gamepads on Easy, as they
  were. The snapshot was rewritten for it (16 numbers: `BRAKE_DRIVES`
  and `BRAKE_REVERSE` on every keys entry).

**One change to it, 1 January 2027, by his word** ("I agree with all of
them, go ahead and make the fixes"): **a held slide lets go when it is
steered the other way.** Once BRAKE has held a slide for 0.45 s, steering
more than half way the other way swings the car across (`HOLD_LET`,
`HOLD_LET_STEER` in `TURN.ASSIST`, `tune.js`; `game/test/slide/letgo.js`).
Nothing else moved: the snapshot gained the two numbers and a third
drive (`swing`), and none of the old numbers changed. 0 for `HOLD_LET` is
the car as it was.

**The upright camera and pedals are settled too**, 31 December 2026, by
his word after he played them: the gentle lean (`test/upright/lean.js`)
and GO as a full pedal under BRAKE (`test/upright/page.js`). A change to
either needs his word.

**`game/test/baseline/handling.js` is the lock**: it builds every car
as a player drives it (touch and keys, seven cars and upgrade states,
the loan), writes out every handling number and a fixed drive's path,
and compares them with `test/baseline/baseline.json`. It fails on any
difference, name by name (known answer: `--try` with this morning's
`TURN_LIFT` 0.85 is caught). Run it after any change near the physics,
the tunes or the input. A deliberate change, once he has played it,
rewrites the snapshot with `--write` in the same commit, with a Status
entry saying why. The physics' own code (`physics/vehicle.js`,
`world.js`) changing the fixed drive is caught too.

## Progress survives every update, 22 December 2026

From 7 to 22 December every push to `main` that changed the game wiped
every player's progress (`RESET.GEN`), by the author's word, while the
only players were testers. **He ended that on 22 December 2026** after
the market assessment ("Stop the wipes"): promotion is bringing people
back, and a wipe took their cars, stars and coins. So:

- **`RESET.GEN` in `game/src/reset.js` stays `'2026-12-19b'`.** Never
  change it without his word at the time.
- **A change that makes something in a save untrue repairs it** as the
  save is read (`repair` in `game/src/loop/save.js`), once, and keeps
  everything else. Saves are additive. Known answer: a save from the
  build before loads with its stars, coins and cars.
- **Testers start clean with driftfever.com/?fresh=1**, as often as they
  like. It wipes that device, keeps its language, and marks it a
  tester's, which is never counted (`?fresh=0` takes the mark off).

**Said again, and wider, on 1 January 2027: "don't reset any player's
progress from now on."** So an update sets nothing of a player's aside
either: not a best, a ghost, a place on a leaderboard (`BOARD.REV`), a
recorded race (`VS.REV`), nor the ghosts of a car whose revision is
raised. Any of them needs his word at the time.

- **`tools/keep.js` holds all of it, and the site's build runs it first**
  (`build-site.js` at the root): the wipe, the save's key, the two
  revisions, every car's, the 24 tracks, what a player can own or win,
  the Worker's stores, and that saves left by live builds load whole. One
  of them changed, and nothing is deployed. More tracks, cars or paints
  after the ones held pass.
- **A change to the driving keeps the old ghosts by replaying them on the
  handling they were driven with.** Put a word on the record when the new
  one is recorded, and take a record without it as the old one (`letgo`
  in `loop/save.js` and `loop/ghost.js`; `heldOn` in
  `physics/profile.js`). Do not raise a revision for it.
- **`game/test/start/keep.js`** opens those saves (`saves.json`) in the
  game and races every ghost in them to the last digit. Before a change
  to the driving or the save goes out, add one from the live tree
  (`--make "the date"`).

## New direction, 29 October 2026: read DESIGN.md first

The author played the stage 2 greybox and decided the live game's design
does not suit CrazyGames. **The edition is now a new game under the same
name, described in `DESIGN.md`**: a real 3D drift game for teenagers. It
lives in `game/`, ships at `/` on the preview, and is built in the order
DESIGN.md gives, from briefs in `briefs/`.

- The parity rule below now applies only to the greybox (`public/`,
  `sim/`, `parity/`), which stays playable at `/greybox/` for comparison.
  The new game is not bound to the live game's mechanics.
- Everything in "Hard constraints" still applies to the new game, except
  the first bullet (mechanics preserved).
- Parallel sessions each work on their own branch and only in the folders
  their brief names. The reviewer merges to `main`. Never push to `main`
  from a brief's session.
- **Every brief's branch is merged to `main`, whatever it found**, by the
  author's word on 4 December 2026: he reviews each iteration on the
  live site and nowhere else. The reviewer checks it first (its report,
  its known answers, and `park/same.js`, `look/switch.js`,
  `controls/easy.js` and `start/boot.js` without its switch), then merges
  and pushes. **Since 5 December 2026, by his word, there are no new
  switches: a merged build is the default on driftfever.com**, and he
  tests it there ("I don't want you to build on subfolders anymore").
  The old states that already have a switch keep it (`?look=1`,
  `?first=1`, `?park=1`, `?cars=1`, `?clean=1` and the rest), for the
  probes and for comparison.
- `tools/build-site.js` copies everything under `game/` into `dist/`
  except `test/` folders, `*.test.js` and folders holding a `.noship`
  file; `game/later/` does not count towards the initial download.

## The one rule that governs the greybox

**The vendored simulation is identical to the original, and the parity test
is what says so.** `sim/drift-fever-sim.js` is generated. Nobody edits it by
hand, ever. A gameplay difference between this build and driftfever.com is
a bug in whichever one changed last, and the parity test fails the build
until it is resolved.

## Layout

```
BRIEF.md                 the brief, verbatim, the source of truth
CLAUDE.md                this file
vendor/original/COMMIT   the commit of the root index.html the simulation is vendored from
vendor/original/index.html  a byte copy of index.html at that commit, for shallow deploy clones
tools/original.js        reads the original: history when reachable, checked against the copy
tools/vendor.js          slices the simulation out of the original, mechanically
tools/vendor.config.js   the renderer boundary: roots, the cut set, replacements
sim/drift-fever-sim.js   GENERATED: createSim(hooks). Do not edit
sim/VENDOR.json          GENERATED: what was taken, cut and replaced, with lines
parity/                  the parity test. README.md explains it
parity/stamp.json        the last passing run, with the hashes of what it covered
parity/REPORT.md         the last passing run's summary
tools/chrome.js          slices the chrome out of the original, mechanically: overlays, input, audio, the frame
tools/chrome.config.js   the world boundary: the Canvas 2D world is cut, render() is replaced
tools/page.template.html the shipped page, around the original's markup
tools/vendor-three.js    bundles the pinned three.js into public/vendor/
tools/serve.js           the dev server: public/ at the root, sim/ and the music beside it
public/index.html        GENERATED: the shipped page. Do not edit
public/chrome.js         GENERATED: createChrome(SIM, WORLD, DOM), the original's chrome verbatim. Do not edit
public/chrome.css        GENERATED: the original's stylesheet. Do not edit
public/CHROME.json       GENERATED: what was taken, cut and replaced, with lines
public/game.js           the host: makes the simulation, the world and the chrome, wires the hooks
public/world.js          the 3D world: three.js, plain shapes, every tunable in WORLD at the top
public/vendor/           three.js, pinned and bundled locally, with its licence
probes/                  the stage 2 measurements: screen agreement, visibility, frame budget, the review set
review/stage-2/          the stage 2 report, its numbers and the screenshot set
ASSETS.md                every asset, with source and licence
tools/build-site.js      assembles dist/, the web root the preview Worker serves: the game at /, status at /status/
wrangler.jsonc           the preview Worker. dist/ is the assets directory
ci/parity.yml            reference copy; the live one is /.github/workflows/crazygames-parity.yml
```

## Commands

```
npm ci                                   once; Chromium: npx playwright install chromium
npm run vendor                           regenerate sim/ from vendor/original
npm run vendor:report                    the closure, the cut set, what was left behind
npm run vendor:pin                       rewrite vendor/original/index.html from the history at COMMIT
npm run parity                           the full parity test, 28 days, ~minutes
npm run parity:quick                     3 days, ~15 seconds, for iterating
npm run parity -- --stamp                full run, and on a pass write stamp.json and REPORT.md
npm run parity:check                     no browser: is the stamp current for these files
node parity/diagnose.js --group "level 2" --key "drive L2 20261001 centre" --quick
                                         where do the two sides part, and on which fields
node parity/render-feedback.js --days 1  does drawing feed back into the original's simulation (slow)
npm run chrome                           regenerate public/chrome.js, chrome.css and index.html from vendor/original
npm run chrome:report                    the chrome closure, its cut set, the simulation names it writes
npm run vendor:three                     rebuild public/vendor/three.webgpu.min.js from the pinned package
npm run serve                            the greybox page at http://127.0.0.1:8787/
npm run probe:screen                     stage 2 "Done" 2: what is drawn against the simulation's numbers
npm run probe:visibility                 stage 2 "Done" 3: road visible ahead, hazards and jumps against the original
npm run probe:perf                       stage 2 "Done" 4: JavaScript time per frame under CPU throttling
npm run probe:shots                      the review set, greybox and live game side by side
npm run build                            parity:check, then dist/ (prints the initial download, fails above 20MB)
```

The parity test now also drives the shipped page (`public/`) through its
own frame function with the 3D renderer attached, by key and pointer
events as well as by the tapes (K8), and checks it is viewport
independent (K9). Any change under `public/` makes the stamp stale, so a
change to the renderer ends with `npm run parity -- --stamp` and a commit
of the stamp, exactly as a change to the module does.

The parity test runs both sides in one headless Chromium on purpose:
Node's Math library differs from Chromium's in the last bit of `sin` and
`exp`, and the comparison is exact. `PLAYWRIGHT_BROWSERS_PATH` or
`PARITY_CHROMIUM` points it at a browser; otherwise Playwright's own.

The original is read from git when the history has the pinned commit, and
the copy in `vendor/original/index.html` must then match it byte for byte
or everything stops. In a shallow clone (Cloudflare's deploy build clones
shallow, which is why the copy exists) the copy is used, and
`parity:check` still compares its sha256 with the one the last passing run
recorded from the history.

## Re-vendoring, when the game changes

1. Write the commit hash of the root `index.html` to vendor from into
   `vendor/original/COMMIT`, then `npm run vendor:pin` to refresh the copy.
2. `npm run vendor:report`. Read the whole report: anything new under
   "browser globals still reachable" or "taken declarations referencing
   suspect names" is a boundary decision, made in `tools/vendor.config.js`.
3. `npm run vendor`, then `npm run parity:quick`, then diagnose and fix the
   config until it passes, then `npm run parity -- --stamp`.
4. Commit the pin, the copy, the config, the generated module, the stamp and the
   report together, with the commit hash in the message.

The boundary is decided one name at a time, in the config, with a reason.
A cut symbol becomes a stub that forwards to a hook of the same name. A
replaced symbol keeps its simulation half and hands its renderer half to a
hook; the original lines are cited beside the replacement. A function that
turns out to do both (the landing lays tyre marks into the road and throws
grit at the screen in the same body) is replaced, never cut.

## Hard constraints, from the brief, which apply to every change

- Greybox only: every mechanic in BRIEF.md "Preserved exactly" is
  preserved exactly. The parity test is the proof and it is part of the build.
- Initial download 20MB or less; 250MB and 1,500 files total; PEGI 12.
- three.js WebGPURenderer with the WebGL 2 fallback as a first class path.
  The lowest quality tier holds 60fps on WebGL 2 on a five year old
  Chromebook, measured.
- The readability rule: the road edge is the brightest and most saturated
  thing on screen in every preset, the road reads against the terrain, the
  player's car is the most findable car, nothing occludes the road ahead.
- The car is an original design, fixed cyan. Never a recognisable real car.
  Never name anything after a competitor's game.
- Assets: commercial use licences only, CC0 preferred, every one recorded
  in `ASSETS.md` with source and licence. No AI generated images as assets
  in the game. One exception, by the author's word on 15 November 2026:
  cover art and share cards may be built on images he generates, from
  pictures of the game's own cars, never a recognisable real car, with
  the title set from the wordmark and not by the model.
- Zero external requests and no ads, except through the CrazyGames SDK
  adapter, which is a no-op until Full Launch.
- Signs stay metric, matching the run card.

## How work is done

- Every claim is measured. Every probe carries a known-answer case that can
  fail, and a probe that passes for the wrong reason is a defect of the
  probe. The parity test's known answers are K1 to K5 in `parity/README.md`.
- Pick the statistic that can see the failure. A median hides a few bad
  cases; report the worst case and the count.
- One stage at a time, in the brief's order. Do not design ahead.
- The reviewer commits straight to `main`, one push at a time; brief sessions use their branch. Pushing to `main` is the
  deploy, of the live site and of this preview. A change is not finished
  until it is on `main`. Nothing outside `crazygames/` is touched.
- Australian spelling in comments and copy. No em or en dashes.
- Model names and session identifiers never go into commits, code or
  comments.

## Deploy

The preview is a second Cloudflare Worker that imports this same
repository with its root directory set to `crazygames/`. Its
`wrangler.jsonc` points the assets directory at `dist/`, which
`npm run build` assembles after `parity:check` passes; the build command
is `npm ci && npm run build` and the deploy command `npx wrangler deploy`.
Every push to `main` deploys the live site from the repository root and
the preview from here, with no credentials in the repository or in any
session. The preview URL is https://drift-fever-crazygames.novlrgames.workers.dev/,
public and unlisted, by the author's decision on 16 October 2026: no
Cloudflare Access. **Since 22 November 2026, by his word, he plays
everything at driftfever.com and the preview link is no longer used**:
replies do not end with it (his request of 8 November is withdrawn),
and links for play go to driftfever.com, with any switch on the
address there. The preview still deploys from every push, as the
CrazyGames build's own address.
`SETUP.md` has the exact steps, for the parts only the author can do.

**Since 15 November 2026 the new game is also the front page of
driftfever.com**, by the author's decision, with the original at
`/classic/`. The root's `build-site.js` runs this folder's
`tools/build-site.js` and publishes `dist/` without the greybox, status
and lab pages; it replaces `game/index.html`'s `noindex` line, which the
preview keeps, with the canonical and share tags, so that line must stay
exactly one line. So every push to `main` that changes `game/` changes
the live site: after a deploy check the preview's files AND
driftfever.com's (`../publish-check.sh`; `/src/main.js` there matches
`game/src/main.js`, `/classic/` is the root `index.html` plus 32 bytes).
The folder itself is still never served: `/crazygames/` on driftfever.com
is a 404. A save on the preview does not follow a player to
driftfever.com: storage belongs to the origin.

The deploy build checks the parity stamp rather than running the browser
test, because the Workers build image is not guaranteed to have Chromium: a
push that changes the module, the original's pin or the test without a
fresh passing stamp does not deploy. GitHub Actions runs the full test live
(`/.github/workflows/crazygames-parity.yml`, enabled 16 October 2026) on
every push to `main` or a `crazygames-*` branch that touches this folder.

## Status

- Stage 1: done. The simulation is vendored and parity is proven; see
  `parity/REPORT.md`.
- Stage 2: done and merged 24 October 2026; camera fixed after play on 28
  October. Results in `review/stage-2/REPORT.md`. Now the reference at
  `/greybox/`.
- 29 October 2026: new direction, `DESIGN.md`. The feel prototype
  (`briefs/FEEL.md`) is merged and live at `/`; results in
  `review/feel/REPORT.md`, probes in `game/test/feel/`, handling tuned
  over three rounds of play.
- 31 October 2026: the five car models (`briefs/CARS.md`) are merged:
  `game/src/cars/`, the turntable at `/lab/cars.html`, results in
  `review/cars/REPORT.md`. Open: three pairs are hard to tell apart straight
  from behind at 30 m, and a rear wheel vanishes after a sliding frame in
  the sandbox's software WebGL 2 (`game/test/cars/vanish.js`), untested on a
  real GPU.
- 31 October 2026: the track generator (`briefs/TRACKS.md`) is merged:
  `game/src/tracks/`, the browser at `/lab/tracks`, results in
  `review/tracks/REPORT.md`. For the game loop: the physics is flat, so use
  `{ elevation: 0 }` until the car follows the road's height; draw tracks
  with `buildTrackMesh`, not scene.js's closed loop; generate once per
  track (worst 521 ms).
- 31 October 2026: the game loop (`briefs/GAME-LOOP.md`) is merged and live
  at `/`: title, daily drift with a ghost, an eight track career with
  stars, free drift, a garage with coins, the five cars and paint. Results
  in `review/loop/REPORT.md`, probes in `game/test/loop/`, run settings in
  `LOOP` in `tune.js`. Open: star targets, coins and prices are unbalanced
  first guesses for the author to set by play; the countdown releases the
  car at GO; no upgrades or tilt; the vanishing rear wheel shows in the
  software renderer.
- 5 November 2026, after play: corners about 30 per cent wider, softer
  hard hits, a faster car, more sense of speed (field of view, rumble,
  streaks). A drift exit boost is in the physics but off by default
  (`BOOST_MAX` 0). Results in `review/fury/REPORT.md`, the corner probe in
  `game/test/feel/corners.js`.
- 7 November 2026: busier tracks with banked corners and figure eight
  crossovers (`briefs/TRACKS-2.md`, `review/tracks-2/REPORT.md`) and the
  world around them (`briefs/VISUALS.md`, `review/visuals/REPORT.md`) are
  merged and wired into the game: the car, ghost, camera, marks and
  effects follow the road's height and tilt, and the game asks for the
  full track. Career track 3 is now "Crossover", a 772 m figure eight.
  Fixed on the way, in `review/wiring/REPORT.md`: a bank step of up to 14
  degrees in two metres (generator version 3), ground showing through
  banked roads, props on the other lobe of a figure eight, the edge line
  half hidden under barriers, and saved ghosts from an older generator.
  Open: the scripted driver stalls more on the busier, banked tracks
  (0.61 stalls per km against 0.07 on 5 November); nobody has driven a
  bank or a bridge with thumbs yet.
- 8 November 2026, after play: stars were too hard to earn (four or five
  goes for one star on career 1, none in four on career 2). The first
  star now asks about 45 per cent fewer points, eased further on harder
  tracks (`LOOP.STAR_RATE` 0.3, `STAR_HARD_EASE` 0.3), and the second
  and third are 2 and 3.5 times the first. Career 1 is now 440, 890 and
  1,550; career 2 is 210, 420 and 730.
- 8 November 2026, after play: a whole career earned too little to buy a
  car. Coins are now 0.1 a point (was 0.02), 30 a star (was 25), and 100
  more for each star newly won on a track or the day's daily, shown on
  the results screen.
- 8 November 2026, after play: car upgrades. Every owned car can buy
  three steps each of power, grip and steering (`LOOP.UPGRADE_PRICES`
  250, 500 and 900; effects in `LOOP.UPGRADE`), saved per car and
  recorded with each ghost so it replays the car it was. The four paid
  cars had been left slower than the starter by the 5 November speed-up;
  each is now at least as quick, more so the dearer it is (`rev: 2` in
  the roster ignores their old ghosts). A one-off back pay credits 100
  coins for each career star won before the new star bonus (`starPay`
  in the save).
- 8 November 2026, after play: the run was neither a race nor a drift
  test. Now both pay. Clean driving scores: each sector (between
  checkpoints, and the line) with no wall contact pays its share of 65
  per cent of the first star, and the finish pays 40 per cent of it at
  par pace (`SCORING.PAR_SPEED` 18 m/s), more the faster, so a clean run
  at par is one star; the results split drift, clean and pace. Drift
  chains build faster (`CHAIN_STEP` 1.2 s, was 2) and survive 1.5 s of
  straight (`BANK_GAP`), so they link across corners. Corners are 10 to
  30 per cent longer in radius and 3 m wider, and the links between them
  10 to 26 m (generator version 4). Career 3 Crossover is seed 1327. The
  scripted careful driver now earns exactly one star on every career
  track clean; the scripted drifter one or two.
- 8 November 2026, after play: a full screen button, in the HUD beside
  the exit and on the title (`game/src/ui/fullscreen.js`), shown only
  where the browser allows it (not on an iPhone's Safari). On CrazyGames
  their player has its own.
- 8 November 2026: sound, first pass: the engine and the tyres,
  synthesised with Web Audio in `game/src/audio/sound.js` (every level in
  `SOUND`), nothing downloaded. The engine's note follows the revs through
  six gears and rises with wheelspin; the tyres squeal and hiss with the
  drift angle and speed. It starts on the first tap, pauses while the
  page is hidden, and a sound button in the HUD and on the title mutes it
  (remembered on the device). Hits, scrapes, score and UI sounds and
  music are not done. After a listen the same day the engine was
  rebuilt as a deep V8 (it sounded like a fly), and after a second listen
  ("still buzzy, pitch too high") rebuilt again from exhaust pulses, not
  oscillators: each firing strikes fixed low resonances, rendered into
  six seamless loops at set revs as the sound starts and crossfaded
  (`renderEngineLoop`, `SOUND.V8`), revs 650 to 3,900. An AudioWorklet
  would be the natural home but hangs in the sandbox's headless
  Chromium, so it could not be tested here.
  After play the same morning the tyres "sound like a whistle": the
  squeal is now a pre-rendered screech loop (`renderScreechLoop`,
  `SOUND.SCREECH`): four inharmonic partials of noise with wandering
  pitch, chopped by a random stick and slip at 35 to 110 Hz, over a
  broadband scrub. The author offered to find recordings; a CC0
  recording would beat any synthesis.
- 8 November 2026: the synthesis is gone. The author found two Pixabay
  recordings (engine start and idle, a car drifting), recorded in
  `ASSETS.md`; `game/assets/audio/` holds the starter, a seamless idle
  loop and a seamless drift loop cut from them (24 kHz mono WAV, 460 KB,
  fetched after the first tap). The idle loop is pitched up to 2.1 times
  with the revs; the starter plays at each countdown.
- 8 November 2026: the rest of the sound. Three more Pixabay recordings
  from the author (an engine roaring, two crashes): the engine blends
  from the idle loop into a load loop cut from the roar as the revs rise,
  the whole roar plays at GO, and wall hits play a crash by force. The
  barrier grind and the score and menu sounds (countdown, GO, chain
  banked and lost, clean sector, stars, coins, taps) are synthesised.
  The music is the live game's four tracks, copied to `dist/music/` and
  streamed after the first tap, with its own switch on the title. A
  limiter sits last so nothing clips.
  After play the same day: the load loop and the launch now come from
  the author's supercar revs recording (four steady stretches flattened
  to one pitch and joined), and the effects are about 5 dB quieter
  (`SOUND.MASTER` 0.4); the music's level stayed.
  After more play: the engine sounds a further 4.5 dB down, and the
  DRIFT button reads DRIFT BRAKE (on its own it brakes), with the hints
  to match.
- 8 November 2026: the button reads DRIFT / BRAKE. The title carries the
  SnapHit Studios lockup at the top and the live game's orange and red
  Drift Fever wordmark (`game/assets/brand/`), sized by screen height so
  it fits 390x844, 1280x720 and CrazyGames' 800x450 without scrolling;
  the primary button is orange to match. The full screen button hides
  inside another page's frame: CrazyGames' requirements forbid a custom
  one (docs.crazygames.com/requirements/gameplay, checked 8 November).
- 9 November 2026: a reason to come back (`briefs/RETENTION.md`,
  `review/retention/REPORT.md`). A first visit lands in a run of career
  track 1 with no click, with prompts for steer, slide and brake at the
  moments they apply and one SKIP (`game/src/ui/onboard.js`); HOW TO PLAY
  on the title runs it again. Every career track and the daily has three
  missions from its seed and features, judged at the physics rate, 60
  coins each the first time (`LOOP.MISSIONS`). Track Lab builds a track
  from settings, gives it a twelve character code and a `?track=` link,
  keeps a best and a ghost for the last six codes and pays half rate
  (`LOOP.LAB`). Saves are additive; the generator is unchanged without
  the new options. Open: mission targets, coins and the Lab rate are
  first guesses for play; the hold and chain missions were reached by
  the scripted drivers on 1 and 2 of 9 tracks; WASD does not follow an
  AZERTY layout (CrazyGames' quality page asks for it); `tracks2.js`'s
  busyness known answer misses on main too since generator version 4.
- 10 November 2026, after play: a new player landed in career track 1
  did not know it was a career. Every run's countdown now carries a
  heading over the missions ("CAREER · TRACK 1 OF 8" and the track's
  name; DAILY DRIFT; TRACK LAB and the code), the onboarding run
  included, and a career run's results say "Track 2 of 8 unlocked" with
  NEXT as the main button, or "Win a star to unlock track 2 of 8".
  Measured at four sizes by `game/test/retention/heading.js`.
- 10 November 2026, career chapters (`briefs/CHAPTERS.md`,
  `review/chapters/REPORT.md`): the career is 24 tracks in three chapters
  of eight, Rookie (the old eight, unchanged, indices 0 to 7), Pro and
  Legend, one flat `CAREER` list so every save key keeps its meaning.
  Pro opens with 12 Rookie stars and Legend with 14 Pro stars
  (`LOOP.CHAPTERS.OPEN`, first guesses). The sixteen new seeds were
  chosen by measurement: both scripted drivers finish with 0 respawns,
  the careful driver earns a star clean, nothing occludes the road, and
  each chapter has more banks, hairpins and figure eights than the last.
  "Tangle" was renamed "Over and under" (CrazyGames lists Tangle Master).
  Open: the thresholds want play; the new circuits run 91 to 143 s,
  over DESIGN.md's 60 to 120 s; a save with a scripted ghost on all 24
  tracks is 2.2 million characters, and a failed write saves nothing
  after it; at 844x390 the results card scrolls to reach its buttons (as
  it did before chapters).
- 10 November 2026: the save survives full storage. A refused write
  used to leave nothing after it remembered, coins and stars included.
  Now the oldest ghosts go, one at a time, until the save fits
  (`write` in `game/src/loop/save.js`, the author's decision); stars,
  coins, cars and missions are never touched, and nothing is dropped
  when the storage is broken, not full. Measured in Node by
  `game/test/loop/quota.js`.
- 11 November 2026, the spectacle round (`briefs/SPECTACLE.md`,
  `review/spectacle/REPORT.md`): presentation only, nothing read by the
  physics or the score. Smoke, tail-light trails, brake lights, exhaust
  flames, sparks and marks that climb with the multiplier
  (`SHOW` in `env/show.js`); lamps with pools of light, barrier tape, a
  start grid, flags, camera flashes and fireworks (`DRESS` in
  `env/dressing.js`), so night tracks read; a camera director over the
  chase camera for the countdown sweep, the banked chain's kick, the
  hard hit and slow motion with a side on view from the line
  (`DIRECTOR` in `camera/director.js`; `TUNE.CAMERA` untouched); a score
  that pops, heats and flies to the total (`HUD_SHOW`); a results card
  in two columns that fits 844x390. One switch in `game/src/fx.js`:
  `?fx=0` is the game as it was before the round, and `?fx=none` is
  what `?fx=0` used to mean (no particles). Quality adapts
  (`LOOK.ADAPT` in `render/scene.js`, `?adapt=0` turns it off): half of
  the last 90 frames over 22 ms steps down through fewer particles, no
  bloom, then 80 and 65 per cent pixel ratio; it never steps back up,
  but if the steps bought no shorter frames (a device capped at 30
  frames a second) it gives everything back once and stops. Probes in
  `game/test/spectacle/`. Open for play, since the sandbox draws in
  software: frame rate on the phone and the Chromebook at night mid
  slide; whether the smoke is enough by day and too pink at night
  (`SHOW.SMOKE`); whether a second of slow motion is a beat or a wait
  (`DIRECTOR.SLOW`); the lamps' strength and colour; nothing has run on
  real WebGPU. Not done: lit windows in the night skyline, headlights
  reflected in a wet road, sight lines past the new lamp row
  (`visuals/occlusion.js` does not place it). When the bloom is dropped
  on the high tier the colour grade goes with it.
- 11 November 2026, the rivals round (`briefs/RIVALS.md`,
  `review/rivals/REPORT.md`): a tandem battle. A named rival leads a
  run of his career track in his own physics world, stepped in lockstep
  with the player's and driven live by a look-ahead driver
  (`game/src/rivals/`); he reads only his own world, so he is the same
  every time and the player never moves him. The player's drift points
  count up to 2.5 times while both slide and the player is close behind
  or beside him (`TANDEM` in `tune.js`, `scoring/tandem.js`); he is
  solid, and a hard touch loses the chain. The player wins with a total
  at least his. Battles gate nothing, pay coins and a first-win prize,
  earn no stars or missions, keep no ghost, and add `rivals` to the
  save. With no rival every run is the same to the bit (main's tapes
  replay). **Only the first rival, Kestrow on career 1, is in the
  game** (`TANDEM.LIVE` 1): he passed every measure and the scripted
  chaser beats him 9 times in 12 in the starter, 0 in 12 with the bonus
  at nothing. The other five (Tolvo, Varsk, Dovane, Halvik, Sarrow) are
  built and wait behind `?rivals=all`: under small disturbances 2 to 6
  runs in 20 miss the driving bar each, the chaser never beats Tolvo or
  Varsk, and it beats Dovane without the tandem. Open for play: whether
  chasing Kestrow is a thrill (the chase camera sits high, so he looks
  small), the zone and bonus numbers, frame rate in a battle on real
  devices, a First slide battle is about 45 s. Not done: the lead run
  (the rival chasing), a rival's sound. `lab/cars.html` is broken on
  main too (it reads `LOOK.SUN_DIR`, which is gone). Two rounds are
  proposed and not started: garage, playground.
- 11 November 2026, after play of the tandem battle: three findings.
  (1) **The battle is counterintuitive and is to be rebuilt as a drift
  race** (`briefs/DRIFT-RACE.md`, the author's choice): a one on one
  reads as a race, the tandem paid for staying behind, and the player
  cannot hold station because he has no throttle or brake (steering
  and one button; the rival's driver and the scripted chaser both
  lifted and braked, so the fairness measurement proved nothing about
  a player). Start level, highest score wins, a bonus for leading at
  each checkpoint and the line, close slides pay in any position, and
  the rival gets only a player's controls. Not started.
  (2) Nothing said what a clipping zone was. The mission now reads
  "Slide close to N orange walls" and the callout "ORANGE WALL x2".
  (3) "The corners aren't sharp enough to get a drift going" on Harbour
  run. A drift corner is one of at most 42 m radius turning at least 85
  degrees (`game/test/stars/slot.js`); Harbour run and Crossover had
  none, every other career track has two or more. Both have new seeds,
  the author's choice over lower targets: Harbour run 1248 (four drift
  corners) and Crossover 1422 (six), each passing the chapters round's
  bar, and the plain scripted drifter now earns two stars on each. `was`
  in `CAREER` names the old seed: stars, bests and missions stay, and a
  ghost with no seed of its own on those slots is ignored (new career
  ghosts record their seed; `game/test/stars/ghost.js`). Three stars
  was never impossible, though: the look-ahead driver held to a
  player's controls (`opts.hands` in `rivals/rival.js`) scores 2 to
  6.9 times the three star target in the starter on all 24 tracks
  (`game/test/stars/reach.js`, `review/stars/reach.jsonl`), by linking
  one chain through a whole run. So the targets are reachable by a
  machine and nobody knows yet whether by thumbs.
- 12 November 2026, the drift race (`briefs/DRIFT-RACE.md`,
  `review/driftrace/REPORT.md`): the tandem battle rebuilt as a race
  won on points. Both cars start level; the score is the solo score
  plus a lead bonus to the first car through each checkpoint and lap
  line and a larger one to the first across the finish
  (`scoring/lead.js`; `TANDEM.LEAD_SHARE` 2.2 and `LINE_SHARE` 1.0 of
  the first star), and close slides pay the player up to 1.6 times in
  any position. The rival banks leads too. **His driver now has only a
  player's hands** (throttle always on, no brake; a guard in
  `rivals/rival.js` counts 0 inputs changed over his race), and so has
  every scripted player in `game/test/driftrace/`. Kestrow runs four
  laps of First slide in 75 s for 2,662 of his own. The report's
  numbers were measured at the round's first shares (0.45 and 0.3), at
  which a player who led all the way and never slid lost 1,182 to
  2,680, so leading was worth nothing; the reviewer raised them so that
  player about ties (2,672 to 2,662) and any sliding wins it, and a
  player who slides well but trails all the way now loses narrowly
  (4,196 to 4,585). At these numbers, over 20 disturbed races, the grip
  player wins 9, the slide player 12 and the mixed player 6. Still
  failing the brief's bar: the mixed player does not win every race,
  the place does not change hands in 3 of 20 mixed races, a player
  parked on his line is carried for 1.2 s (bar 1 s), and the pin
  release never acts in any scenario. Only Kestrow is in the game; the
  other five drive with a player's hands now and are unmeasured. Open
  for play: whether the race feels like one, the size of the lead
  bonus, contact into the first corner from a level start, the camera's
  move from the grid into the chase view, frame rate (JavaScript p95
  15.1 ms of 16.7 at 6x throttle with a scripted player). Kestrow
  steers at depths a gamepad can give and a phone cannot (a phone's
  steering is -1, 0 or +1). `spectacle/night.js` fails one low tier
  moment on Crossover since its new seed.
- 13 November 2026, the rivals ladder (`briefs/RIVALS-LADDER.md`,
  `review/ladder/REPORT.md`), after the author could not see when a
  race was offered (once, then one card in the career list). Rivals
  have their own screen behind a RIVALS button on the title: all six in
  ladder order, each with his car in his paint drawn by the game's
  renderer (`ui/portraits.js`), his style, track, laps and prize, and
  one of four states: what earns him (ticked as done), RACE, BEATEN
  with the best margin and still raceable, or SOON for one not in the
  game. Earning is as it was, a star on his track and a win over the
  rival before, now a strict chain (a win counts only over a rival who
  was earned). The title's button shows how many are beaten and a RACE
  mark when one is earned and unbeaten. A career result on a rival's
  track offers his race every time he is earned and unbeaten; a race's
  results name the next rival and offer him or say what earns him.
  **Two rivals are in the game** (`TANDEM.LIVE` 2): Kestrow, and Tolvo
  on Tight city in the hatch over three laps (83.5 s, 4,849 of his own;
  in the starter the scripted grip player beats him 0 times in 20, the
  slide player 3, the mixed player 8). Tolvo's corner entry speed was
  set by hand and is on a knife edge (26.2 passes, 26.0 and 26.3 fail),
  though 20 disturbed runs all pass. The ladder stops at Varsk, who
  fails: on every Pro circuit the scripted slide player is 14 to 17 s
  slower over three laps than the other two, so no rival pace gives all
  three a race. That is a fault of the measuring players, not shown to
  be one of the rival. Dovane, Halvik and Sarrow were measured and not
  searched again; Halvik and Sarrow are far too easy (Sarrow scores
  856). The four wait behind `?rivals=all`. The pin release is proved
  (`game/test/ladder/pin.js`). The parked player's 1.2 s hold is the
  game's own stuck recovery (`TUNE.ASSIST.RECOVER_AFTER`), not the
  rival. No screen is reachable by gamepad. Next for the ladder:
  scripted players that are a fair measure on Pro and Legend tracks,
  then rivals three to six. Two rounds are proposed and not started:
  garage, playground.
- 12 November 2026, the rest of the ladder (`briefs/RIVALS-LADDER-2.md`,
  `review/ladder2/REPORT.md`): **stopped at its first priority; still
  two rivals in the game, nothing a player sees changed.** The brief
  was at fault. Its staircase (the three scripted players' wins of 60
  falling from 27 against Kestrow to 12 against Sarrow) was anchored on
  the old players and then asked for new ones: with players searched
  per track to finish within 10 per cent of each other, Kestrow scores
  18 (grip 16, slide 1, mixed 1), because the slide and mixed players
  got quicker by sliding less. A ruler tuned for pace is a poor ruler
  for a race won on points. Kept from the round: `PLAYERS.AT` in
  `rivals/players.js` (per track players, used only by probes; pass on
  First slide alone); `game/test/ladder2/plateau.js` (each driving
  number one per cent either way: Tolvo misses 9 of 38 moves, Kestrow
  13 of 38); all six measured as they stand (Varsk to Sarrow fail the
  driving bar itself, whatever the ruler); and the new player test,
  `game/test/ladder2/newplayer.js`: the shipped build from an empty
  profile by real touches at 390x844 and keys at 1280x720, replaying
  rehearsed presses, `--origin` for the deployed build. It passes but
  for aborted music streams, most likely the sandbox's Chromium having
  no AAC decoder. What it found for a newcomer is in the report (a
  rival offered before the title is seen, "0 LEVEL", the race table,
  Tolvo's track locked without saying so, four SOON cards, 36 px HUD
  buttons). Next for the ladder, if the author agrees: search each
  remaining rival's driving first, and set difficulty by his own
  points a second against his track's three star rate and a pace the
  strong driver with a player's hands can beat, with the scripted
  players only as a sanity check.
- 13 November 2026, the ladder's second attempt
  (`briefs/RIVALS-LADDER-3.md`, `review/ladder3/REPORT.md`): **still
  two rivals in the game, nothing a player sees changed.** Tolvo found
  no plateau in three rounds (best 4 of 38 one per cent moves missing,
  main's 9), so he is unchanged. The chain stopped at Varsk: his
  closest driving (20 of 20 disturbed runs, 2 of 38 moves missing) is
  in the roster behind `?rivals=all`; the strong driver finishes 1.5
  to 4.5 s behind him and scores up to 14 per cent less. Two things
  learnt, both about the bars and not the rivals. One: a zero-miss
  plateau has never been passed by anyone, Kestrow included (13 of
  38); the look-ahead driver picks another line when a number moves
  one per cent, so the bar should allow a miss or two or the driver
  needs changing. Two: "finish first AND outscore him by a quarter"
  asks for opposite things, because sliding scores and costs time. The
  strong driver outscores Kestrow by 20 to 46 per cent and is 3.5 to
  7.9 s behind; the grip player gets home first and scores less.
  Judge headroom on the total a player can reach (points plus what
  getting home first is worth), not on both at once. Kept: the ruler
  (`game/test/ladder3/ruler.js`: multiples of the three star rate
  1.93, 3.69, 4.37, 2.19, 1.18, 3.09 up the ladder, so Dovane and
  Halvik are below Kestrow as they stand), `drive.js`, `search.js`,
  `candidate.js`. Do not start a third search round on the same bars.
- 13 November 2026, after play with all six (`?rivals=all`, the best
  car fully upgraded): the author's decisions, and `review/play13/`.
  (1) **All six rivals are in the game** (`TANDEM.LIVE` 6); they "work
  well and just need tweaking", and from here they are tuned by his
  play, not by a machine ruler. Nothing is SOON. Known as they stand:
  Dovane and Halvik score slower than Kestrow, Sarrow scores 856 when
  nobody is near him, and those three hit walls in some runs.
  (2) He led Varsk all the way, was 12 s clear at the line, and lost
  5,029 to 6,581 while the HUD said "HE LEADS" over "1ST +11.1 s". Two
  changes. The words: the pill is the points gap ("1,637 PTS BEHIND",
  "MOST POINTS WINS" on the grid, never "leads"), the place under the
  car adds what first is worth as things stand ("+1,765 AT THE LINE"),
  and the grid's heading and the results say most points wins. The
  rule: **leading counts for more**, his reasons being that it is what
  a player expects and that it rewards an earned, upgraded car. When
  the player is first home he is paid for every second he is clear of
  the rival (`TANDEM.MARGIN_SHARE` 0.25 of the first star a second, up
  to `MARGIN_CAP` 12 s; `lead.margin`, shown in the First home row).
  That race would now be won by 357. The rival is not paid it, so a
  player who trails scores exactly as before and Kestrow's balance for
  a newcomer is untouched; recorded races replay to the same totals.
  Both numbers are first guesses for play.
  (3) Newcomer fixes: HUD buttons 44 px (were 36), SKIP 44 high, the
  career's back arrow no longer squeezed; a locked rival whose track
  the career has not opened says so on his card ("Rookie track 5, not
  open yet"). `game/test/play13/check.js` measures all of it at three
  sizes. The author plays in a normal browser with a full save, so the
  true new player run is still to come, by him.
- 13 November 2026, **rivals are complete, by the author's word**: he
  beat all six in the best car fully upgraded. His best margins showed
  the ladder upside down (Kestrow +1,672, Tolvo +1,276, Varsk +262,
  Dovane +1,139, Halvik +3,632, Sarrow +3,668), so the last three were
  reset from a scan, not a search (`game/test/play13/scan.js`: every
  track of each one's half of his chapter, every car, upgrade step and
  proven driving; `review/play13/scan.json`, `page.json`). Dovane:
  Tolvo's driving in the tourer with two upgrade steps, three laps of
  Over and under, 94.0 s for 4,086, clean, 0 of 20 disturbed runs miss
  (was 1,897 with 2 hard hits). Halvik: his own driving moved from
  Knot yard to High wire, three laps, 92.1 s for 4,338 with one scrape
  (was 1,234 with 5 hard hits); fragile, all 20 disturbed runs miss
  the bar, mostly by one hard hit, so another browser's arithmetic may
  put him into a wall. Sarrow: Varsk's driving in the plain starter,
  three laps of Endless eight, 94.2 s for 5,201, clean, 0 of 20 miss
  (was the fastback with 9 hard hits); his line is now "Beats you in
  the starter coupe". Points a second: 35, 58, 70, 43, 47, 55, so
  Varsk is still the peak and Dovane is still below Tolvo. Halvik now
  needs a star on High wire. Stored best margins over the old three
  stay in a save and flatter the new ones. Still unknown: whether a
  newcomer in the starter can beat Tolvo.
- 13 November 2026, the author's plan for the end: **when everything
  else is done this game becomes the one served at driftfever.com and
  the original moves to a sub URL.** He thinks it far the better game
  and means to promote it. Not started. It breaks two rules above on
  purpose (this folder never served from driftfever.com; a crazygames
  session changes nothing outside `crazygames/`), so it is its own
  session under the root `CLAUDE.md`, which must be rewritten with it,
  and needs his go-ahead at the time: the root Worker's assets
  directory, `.assetsignore` and `publish-check.sh` all change, saves
  on the old game live under the root origin and must keep working at
  its new address, and old links to the root game should still land
  somewhere sensible.
- 14 November 2026, after the author's own new player run (incognito,
  from an empty save; he beat all six rivals and calls the game
  excellent). Four findings.
  (1) No path from a race's results back into the career: the results
  now carry it. After a win with no new rival to race, NEXT TRACK (the
  first open track never finished, else the first short of three
  stars) is the main button; otherwise CAREER sits under REMATCH
  (`careerNext` in `main.js`).
  (2) He never needed tracks 6 to 8 of Rookie or Pro. **A chapter now
  opens only when every track of the one before has been finished, as
  well as its stars** (`tracksToOpen`, `chapterNeeds` in
  `loop/modes.js`); a save with a run already in a chapter keeps it.
  (3) Too easy: he had the fastback bought and upgraded by the start
  of Pro and never drove anything twice. First step, the economy: cars
  2,500, 5,500, 10,000 and 16,000 (were 900, 1,800, 3,200, 6,000) and
  upgrade steps 400, 900 and 1,800 (were 250, 500, 900); the payout is
  unchanged, about 7,500 for one clean pass of a chapter, and owned
  cars stay owned. Second step, quicker later rivals:
  `briefs/RIVALS-PACE.md`, a background build. Star targets are left
  alone until both are played. All first guesses for play.
  (4) His chosen paint sometimes does not show in a race. Not found by
  reading (every run reads the saved paint); paint is kept per car, so
  a newly bought car starts in its own colour. Deferred by him.
  `game/test/play13/career.js` measures 1 to 3. Not rerun: the
  chapters and garage rounds' own probes, which may now disagree with
  the new rule and prices.
- 14 November 2026, the pace round (`briefs/RIVALS-PACE.md`,
  `review/pace/REPORT.md`): quicker later rivals, two of three. Each
  was searched on his own for more points a second and passes all
  three bars (a clean run in the page, at most 2 of 20 disturbed runs
  and 4 of 38 one per cent moves missing). Dovane: the plain fastback,
  three laps of Over and under, 83.8 s for 6,961, x5.55 of the three
  star rate (was x2.90). Sarrow: the starter with one step of each
  upgrade, three laps of Endless eight, 77.9 s for 5,914, x5.40 (was
  x3.93). **Halvik missed his target** (x4.9): the best that passes
  the bars is the plain hatch over two laps of High wire, 68.6 s for
  3,509, x3.57 (was x3.29 and fragile; he is now robust), and his line
  is "Short and sharp in the light hatch". So the ladder reads 1.93,
  3.69, 4.37, 5.55, 3.57, 5.40: it climbs to Dovane, dips at Halvik,
  and Sarrow sits just under Dovane. High wire and Knot yard were the
  only circuits open to Halvik (the other two in his half are sprints
  under 60 s); a harder Halvik needs another track or a longer search.
  What moved the searches was starting from random drivings
  (`game/test/pace/explore.js`), not from the old ones. Nobody has
  raced the new three: whether a player can beat Dovane at 83 points
  a second is for play. Stored best margins over the old three stay
  in a save.
- 14 November 2026, CrazyGames readiness, first two pieces
  (`game/test/ready/`, `review/ready/`). Their pages were read the same
  day: the quality guidelines ask that keys follow the keyboard's
  layout (their example is ZQSD on AZERTY); nothing on the gameplay,
  technical or quality pages asks for a gamepad, so pad menus are a
  nicety, not a requirement. (1) Letters are bound by where the key
  sits (`e.code` in `input/input.js`), so ZQSD works on AZERTY with no
  rebinding, and the first run's key caps print what the keys at A and
  D print where the browser can say (Chromium's keyboard map).
  (2) Every menu works by gamepad (`ui/padnav.js`, `PADNAV`): d-pad or
  stick moves a focus ring to the nearest button that way, A presses,
  B goes back; in a run the back button (select) leaves for the title
  or skips the first run's prompts. The ring shows only once a pad is
  used. `ready/pad.js` proves every enabled button on title, career,
  rivals, garage and lab is reachable at three sizes. Not measured: the
  results screen by pad, and a real controller (the probe feeds button
  states). Still to do for readiness: the SDK adapter (their script is
  an external request and their SDK throws on any other domain, so it
  must load only when the game is on CrazyGames; the Basic launch needs
  one "Gameplay start" event), frame
  rate on a real GPU and a 4 GB Chromebook, the ten iframe sizes from
  800x450 to 1920x1080 at pixel ratio 1.
- 14 November 2026, after the author's second empty save run: Kestrow
  and Tolvo fell to the starter, Varsk only to a bought and upgraded
  grand tourer, which he had about enough coins for ("just about
  perfect"). Dovane could not be beaten in the best car he could
  afford. Three changes, `game/test/play14/check.js`.
  (1) Nothing told him to buy a car. A lost race with a rival not yet
  beaten now points at the garage (`garageTip` in `main.js`): from the
  first loss when the rival's car is dearer than the player's ("Varsk
  drives the fastback."), else from the second loss to him in a visit
  (`LOOP.GARAGE_TIP_LOSSES`). It names the dearest car the coins will
  buy, else says an upgrade is affordable, else says to earn coins in
  the career. From the second loss, with something to buy, GARAGE is
  the results' main button. Losses are counted for the visit, not
  saved.
  (2) Dovane "just a little" too fast: his slide gain is 1.3, was 1.5:
  83.3 s for 6,464, x5.18 (was 6,961, x5.55), 0 of 20 disturbed runs
  and 0 of 38 moves miss. The ladder reads 1.93, 3.69, 4.37, 5.18,
  3.57, 5.40.
  (3) Touching him wiped the player's chain and cost him nothing. **A
  hard touch with the rival now banks the chain** as it stands
  (`TANDEM.HIT_BANKS`); the multiplier starts again and the speed loss
  is as it was. A wall still loses it. The recorded Kestrow race
  replays to the same totals. Halvik and Sarrow are still unplayed
  since the pace round.
- 14 November 2026, the CrazyGames SDK adapter (`game/src/sdk/`,
  `game/test/ready/sdk.js`). **The preview and driftfever.com never
  load their script**: it is an outside request, and their SDK is
  "disabled" (every call throws) on any domain but theirs and
  localhost. The build says where it is hosted in one line,
  `src/sdk/host.js` (`'web'`), and only **`npm run package:crazygames`**
  (after `npm run build`) writes `'crazygames'`, into
  `dist-crazygames/`: the new game alone, without the greybox, status
  and lab pages, 84 files and 12.1 MB with the music. That folder,
  zipped, is the upload; it is not committed. In their player the
  adapter loads their v3 script, awaits `init`, and sends
  `gameplayStart` when a run begins (the countdown included) and
  `gameplayStop` at its results or a menu, each once; what the game
  asked for while the script loaded is sent when it is ready. Their
  optional loading events are not sent (the boot is over before their
  SDK is ready). No ads, banners, user or data module. A blocked
  script, a rejected init, a disabled environment or a throwing call
  each leave the game as it is on the web, measured with a stand-in
  SDK. Not measured: their real script, which needs their QA tool or a
  localhost run of the package by the author. Their docs give no list
  of their domains, so the host is a build line, not a guess at a
  hostname. Readiness still open: their ten frame sizes, frame rate on
  a real GPU and a 4 GB Chromebook.

- 14 November 2026, the garage round (`briefs/GARAGE.md`,
  `review/garage/REPORT.md`), the author's scope: cosmetics and a
  showroom, **nothing that changes how a car drives**. The garage is
  now the picked car on a turntable in a studio of its own
  (`garage/showroom.js`), dragged to turn, with six sections beside or
  under it: Cars, Paint, Wheels, Glow, Smoke, Upgrades. A press
  previews, BUY buys; previews never reach a save or a race. Five
  wheel designs (`cars/wheels.js`), five underglow colours and five
  smoke colours (`SHOW.UNDERGLOW`, `smokeColours` in `env/show.js`),
  bought and kept per car (`wheels`, `glow`, `smoke`, `own` on each
  car in the save; `garage/cosmetics.js`), prices in `LOOP.COSMETICS`:
  all fifteen on one car are 7,500, the dearest 1,200, first guesses
  for play. Ghosts record their look; Varsk, Dovane, Halvik and Sarrow
  wear wheels (`look` in `rivals/roster.js`), drawn only. Recorded
  runs and the Kestrow race replay to the bit; an old save loads
  unchanged; a save from this build loads in the build before it, but
  that build writes the cosmetics away and the coins do not come back
  (a rollback only). Paint now previews first and needs PAINT IT, and
  is still not kept once changed (60 again), which sits oddly beside
  OWNED wheels. **The readability rule's "most saturated" half was
  never true**: the road edge measures 0.08 to 0.19 of full
  colourfulness and kerbs, walls and tail-lights 0.55 to 0.81 with no
  glow at all, so the glow is held to brightness (edge at least x1.11
  brighter) and to adding 15 per cent less to the road than the edge
  stands over it (`game/test/garage/readable.js`); margins at night
  are thin. Probes in `game/test/garage/` (`run-all.sh`). Open for
  play, all drawn in software here: whether the showroom makes him
  want the next wheel, wheels at race distance on a phone (about 12
  pixels across, told apart by colour), glow strength, Rose smoke
  against the standard red at night, the prices, frame rate (no
  JavaScript cost the probe can see; GPU cost unmeasured). Next: the
  playground round (a stunt park with challenges), approved.
- 14 November 2026, the playground round (`briefs/PLAYGROUND.md`,
  `review/park/REPORT.md`), the author's scope: a stunt park with
  challenges, no timer. Free drift's ground is now a 300 by 200 m
  walled park (`park/layout.js`, drawn by `env/park.js`): a gate ahead
  of the start, a donut pad, twin pillars for a figure eight, seven
  cones, a long curved orange wall, a second gate. Eight challenges
  (`park/challenges.js`, numbers and coins in `LOOP.PARK`): donuts,
  figure eight, slalom, wall ride, gate crasher, long slide, big
  chain, grand tour, each with bronze, silver and gold, 24 levels
  paying 7,500 in all, each once (`park` in the save; a higher level
  first pays the lower with it). A level is won the moment its count
  is reached, with a live readout under the total. The title's button
  is STUNT PARK and opens the list, where DRIVE starts the park (one
  press more than before); a HUD button, L or Tab, or a pad's top face
  button opens the list in the park. The physics, cars, rivals and
  score rules are untouched. Scripted hands with a phone's inputs
  reached all 24 levels, gold in the plain starter on six of eight
  (slalom gold needed the upgraded hatch, gate gold the upgraded
  fastback), so gold is patience more than car for a machine. Brief
  deviations forced by the physics: every solid is round and 4 m
  through (thin walls cannot be built: the physics pushes back points
  up to 2.5 m behind a face), the long wall is curved, the cones are
  30 m apart. **`ladder2/determinism.js` fails on a newer Chromium, on
  main too**: its stored hashes in `review/ladder2/main.json` were
  recorded in another Chromium build, and the physics is the same to
  the bit only within one browser build. `game/test/park/same.js` is
  the measure now: main (from git) and the working copy side by side
  in one browser. It also means a rival's race can differ a little
  between browsers, as the 13 November entry feared for Halvik. The
  sandbox's browsers moved the same day: point
  `PLAYWRIGHT_BROWSERS_PATH` at a folder holding
  `chromium-<n>/chrome-linux/chrome` (the probes' `findChromium` does
  not know `chrome-linux64`). The first writing of this round was lost
  with the machine before any push: **brief sessions push after every
  working step.** Open for play: whether three things to try are seen
  within five seconds (the park is sparse at night at speed), the
  targets and coins, the curved wall's 2.5 m lane on a phone, the
  pillar fade, list first then DRIVE. Not measured: a real GPU, a
  phone, thumbs, the high tier's frame cost.
- 15 November 2026, after the author's third empty save run and his
  first of the stunt park ("brilliant" in the drift build fully
  upgraded). Three changes, `game/test/play15/check.js`.
  (1) **A rival's drift counts at a share** (`TANDEM.RIVAL_DRIFT` 1,
  `driftShare` in `rivals/roster.js`, `points()` in `rivals/rival.js`).
  In the fastback he found Varsk's and Dovane's pace "more or less
  perfect" and their drift points about double his own: Varsk beaten
  only just after many tries, Dovane never. Their driving is untouched;
  the race counts Varsk's drift at 0.9 (6,001 of his own, was 6,581),
  Dovane's at 0.75 (5,043, was 6,464) and Sarrow's, unplayed at his new
  pace, at 0.8 (4,874, was 5,914). Kestrow, Tolvo and Halvik count in
  full. His own scoring and hash never know of it. The lesson: a
  machine with a player's hands links slides a thumb cannot, so a
  rival's points a second say nothing about what a player can match.
  (2) **Pro and Legend ask 1.5 times the star targets**
  (`LOOP.CHAPTERS.STAR_SCALE`, `starScale` in `loop/modes.js`): in the
  fastback he won three stars on every Pro track, with double the
  points on some. Only a career run's targets move; clean sectors, the
  pace, leads and missions still come from the plain first star, races
  and the daily are not scaled, and stars already won are kept. Legend
  has not been played at either scale.
  (3) The wall ride: he never passed 20 m. Its lane is 6 m (was 2.5)
  and its levels 15, 40 and 90 m (were 20, 60, 140).
  All first guesses for play. The parity workflow had failed since
  GitHub's `ubuntu-latest` moved to Ubuntu 26.04, where the pinned
  Playwright cannot install Chromium; by the author's word the same
  day its runner is pinned to `ubuntu-24.04` (the live workflow and
  the copy in `ci/parity.yml`). Unpin it when Playwright is next
  raised.
- 15 November 2026, **the swap**: this game is the front page of
  driftfever.com and the original is at `/classic/` (the root
  `build-site.js`, `wrangler.jsonc`, `publish-check.sh` and `CLAUDE.md`,
  in their own session). The page's icon is the original's orange D and
  its description no longer says CrazyGames edition. The rule "a
  crazygames session changes nothing outside `crazygames/`" stands; the
  earlier lines here that say driftfever.com is unchanged at 1,594,540
  bytes describe the site before the swap.
- 15 November 2026, cover art, first suite for the author to choose
  from (`brand/covers/`, `game/test/brand/`). CrazyGames asks for three
  covers, 1920x1080, 800x1200 and 800x800, with no border, no words but
  the title, no icons and nothing blurry, and says not to use a plain
  screenshot (docs.crazygames.com/requirements/game-covers, read the
  same day); the share card is 1200x630. Four concepts in each of the
  four shapes: chase and sunset at dusk, duel and neon at night. **Every
  picture is drawn by the game's own renderer** on the high tier at
  twice the size (`capture.js`: a race against Varsk on Upper deck
  stopped at step 651, the camera put where a photographer would
  stand, one camera per shape in `shots.json`), then set under the
  wordmark (`compose.js`). No image is generated by anything else, so
  the "no AI generated images" rule holds. `brand/bg/` (the plain
  frames) is not committed; `node game/test/brand/capture.js` then
  `compose.js` makes everything again. Nothing is in use yet: the
  site's `og-card.png` is still the original game's until he picks.
  Their preview video (15 to 20 s, 1080p landscape and 2:3 portrait, no
  sound) is not made. Also fixed: a race's points pill followed the
  player into the stunt park (`hud.setBattle(null)` in `startFree`).
- 15 November 2026: the author found the first covers "not
  impressive" and chose another route: the top car a player can earn
  (the drift build, amber, tri-blades, violet glow) as the hero, and
  key art he generates with an image model from pictures of that car,
  which this folder then sets under the wordmark and cuts to the four
  shapes. The hard constraint above was amended for it. Reference
  pictures in `brand/reference/` (`game/test/brand/reference.js` for
  the five studio angles, `capture.js --shots
  game/test/brand/reference-shots.json` for the two mid slide) and the
  prompts in `brand/PROMPTS.md`. The model's terms of commercial use
  were not verified here: his to check before anything is published.
- 15 November 2026: the author's generated key art came back and he
  thinks it "worked brilliantly". The pictures are in `brand/art/`
  (hero: the drift build alone, in three shapes; battle: with a lime
  car, in two) and the covers made from them in `brand/covers/hero-*`
  and `battle-*` (`compose.js --bg brand/art`). The hero set is the one
  that keeps the game's car; in the battle pictures the lime car reads
  as a real coupe and the amber car lost its tri-blades, so they break
  the exception's own terms as they stand. The landscape art is
  1376x768, scaled up 1.4 times for the 1920x1080 cover. Nothing is in
  use yet: the site's `og-card.png` is unchanged until he says which,
  and until he has checked the model's terms.
- 15 November 2026: **the hero set is the cover art**, the author's
  choice, and he has checked the image model's terms of commercial
  use. The site's share card (`/og-card.png`, the root file) is now
  `brand/covers/hero-share.png`. For CrazyGames: `hero-landscape.png`,
  `hero-portrait.png` and `hero-square.png`. The battle set is not
  used. Still to make: their preview video, from the author's own
  recording of a rival race in the drift build.

- 15 November 2026, the preview video, first cut, from the author's
  phone recording of the start of his race with Sarrow (2424x1080, 60
  frames a second, 20.7 s). CrazyGames asks for 15 to 20 s, no sound,
  1080p in 16:9 and in 2:3, no black bars. Landscape is the left
  1,920 px of the frame, which keeps the two steer buttons whole and
  leaves the DRIFT button and the speed readout out, so the car and the
  score sit right of centre; portrait is the middle 720 px scaled up
  1.5 times to 1080x1620, clear of every touch button. Both 20.0 s, 60
  frames a second, silent. Not committed (`brand/video/`, 51 MB); the
  commands are two ffmpeg lines: `crop=1920:1080:0:0` and
  `crop=720:1080:852:0,scale=1080:1620`. Weak points: touch buttons in
  a clip desktop players will see, the first five seconds carry the
  race's instructions, the portrait is soft, and it does not open on
  the cover. A cleaner source would be a keyboard recording at
  1920x1080, or frames drawn here by the game itself in both shapes.
- 15 November 2026, the preview video, drawn by the game
  (`game/test/brand/video.js`), which replaces the cut from the phone
  recording by the author's word. The drift build in amber on
  tri-blades with the violet glow and every upgrade, against Varsk on
  Upper deck at night, the player's car driven by the look-ahead driver
  with Dovane's numbers (`RIVAL=r3 HANDS=r4`, the pair a scan of eleven
  found with the closest race and no wall touched), nothing forced:
  the game's own camera, score and HUD at a desktop's size, no touch
  buttons. 1,080 frames a sixtieth of a second apart from step 151 in
  each shape, 1920x1080 and 1080x1620, about 2.3 s a frame in software
  with both running. The first 30 frames carry the race's instructions
  and are left out; the cover (`brand/covers/hero-*`) holds for 0.8 s
  and fades over 0.4 s into the race. Both 18.3 s, 60 frames a second,
  silent, 26 and 22 MB, not committed. Joined by ffmpeg: the cover
  looped for 1.2 s, the frames from `-start_number 30`, `xfade` at 0.8
  s. Open for the author's eye: the car is small in a window that
  size, the night is dark, the smoke is the night preset's pink and not
  the cover's white, and Varsk is behind the camera after the first
  few seconds.
- 15 November 2026, the tail-light trails, after the author compared
  the rendered preview with his own recording: he has never seen a
  trail on his phone (a Pixel 9, which draws on WebGPU), and wants
  them. Two causes were possible and both are changed in
  `env/show.js`. (1) By design: dawn tracks drew none and dusk ones at
  0.55; now dawn 0.5 and dusk 0.8 (`SHOW.TRAIL_PRESETS`), and the
  ribbon is wider (`TRAIL_WIDTH` 0.065 to 0.11 m, was 0.045 to 0.085)
  so it reads on a phone with no bloom. His recording was Sarrow's
  race, a dawn track. (2) Perhaps a fault: the ribbon's index buffer
  was rewritten every frame, the only geometry in the game that did
  so; everything with a fixed index shows on his phone. The index is
  fixed now, written once. **Unproven**: the sandbox's Chromium does
  give a WebGPU device (`--enable-unsafe-webgpu
  --use-webgpu-adapter=swiftshader`), the game picks the WebGPU
  backend on it, and the canvas stays blank, so nothing can be told
  apart there. Only his phone can say; `?renderer=webgl2` on the
  address forces the fallback for a comparison, and `?preset=night`
  any time of day. `game/test/webgpu/trails.js` measures (1) on WebGL
  2, both tiers, four times of day. The preview video was drawn with
  Upper deck forced to night, which the game never does (it is a dusk
  track): it should be drawn again on a track that is night in the
  game. Seen on the way: the title still says "CrazyGames edition"
  under the wordmark, on driftfever.com too.
- 15 November 2026, the trails again: the author's phone still drew
  none on driftfever.com and drew them with `?renderer=webgl2`, so the
  fixed index was not it. Two things came of it.
  (1) **The WebGPU backend can now be run in the sandbox**
  (`game/test/webgpu/lib.js`), which the entry above says it cannot.
  Chromium gives a software WebGPU device and draws with it; what
  fails is showing it: the first `getCurrentTexture()` on a canvas
  destroys the device. The probe swaps the canvas' WebGPU context,
  before the page runs, for one that hands the renderer a texture of
  the device's own, and reads the picture back from it. The game and
  three.js are untouched. `W.open` and `W.grab` there; `smoke.js`
  draws the title on both tiers. Every round's probes have only ever
  run the WebGL 2 fallback: the high tier on WebGPU is what a modern
  phone gets (`backend === 'webgl2'` or four cores or fewer is the low
  tier), so new drawing should be looked at here too.
  (2) On that WebGPU, in software, **the trails drew in both forms**
  (`trails-gpu.js`: 5,151 pixels on the high tier, 2,438 on the low,
  as on WebGL 2), so the fault is his phone's GPU or driver and was
  not reproduced. The ribbon is now built as the smoke is, attribute
  for attribute (a soft texture, `alpha`, `tint`, `uv`; it carried one
  four part `glow` colour and no texture), because the smoke has
  always drawn on his phone: the form known to work there, not a
  fault found. The glows (`createGlows`) still use the four part
  `glow` attribute; whether they draw on his phone is not known. If
  the trails still do not show: `?tier=low` (WebGPU without the bloom
  pass) and `?renderer=webgl2&tier=high` (the bloom pass without
  WebGPU) tell the backend from the tier, since `?renderer=webgl2`
  alone changes both.
- 15 November 2026: **the trails draw on the author's phone**, by his
  word, in the smoke's form. So on his Pixel 9 (WebGPU) the old form
  was the fault: a ribbon with one four part `glow` attribute and no
  texture drew nothing, and software WebGPU here drew it. Which part
  (the four part attribute, or no texture) is not known. The glows
  (`createGlows` in `env/particles.js`: brake lights, lamps' glints)
  still carry a four part `glow` attribute, with a texture: whether
  they draw on his phone has not been asked. For new drawing: build
  it as the particles are, and have it seen on a real phone.
- 15 November 2026, getting ready to submit, by the author's word
  (**`SUBMISSION.md`** is the pack: files, the description and
  controls to paste, their rules against where the build stands, and
  the order to do it in). Their pages were read again the same day.
  (1) The title says "CrazyGames edition" only in their package
  (`HOST` in `sdk/host.js`); on the web nothing sits under the
  wordmark. (2) **Their real SDK works with the package**: served from
  localhost, where it runs in its "local" mode, v3.8.0 initialised and
  logged a gameplay start at a run and a stop at the menu. (3) Ten
  16:9 sizes at pixel ratio 1, twelve views each
  (`game/test/ready/sizes.js`): their pages give no list, so the ten
  are ours. It found the Lab's option buttons 34 px high and a 9 px
  line at 800x450; both raised. (4) The results by gamepad
  (`ready/pad.js`): every button reached, A on AGAIN starts again once
  the 0.7 s lockout is over, B goes to the title. (5) The paint that
  "sometimes does not show" (14 November): six garage journeys on
  WebGPU, each read off the screen, all right
  (`game/test/webgpu/paint.js`). Not reproduced. What remains likely
  is a paint shown in the garage and not bought (it needs PAINT IT
  since the garage round), or a new car in its own colour. No rival
  sound, by his word: there is enough going on. Not checked, his
  alone: frame rate on a desktop GPU, a 4 GB Chromebook, Safari, and
  their portal's own preview with the zip.
- 15 November 2026, **the game opens on the title, the first visit
  too**, by the author's decision after a friend's play (one track,
  one rival, then gone, never having seen the park, the garage or the
  Lab). This reverses the 9 November landing in a run with no click.
  On a save with no career run the title's first and main button is
  CAREER, "start here", and it starts track 1 in one click (`first` in
  `main.js`; CrazyGames allows one click at most); once a career run
  is finished the title is as it was, the daily as the main button.
  **The prompts stay, by the reviewer's advice, and follow the player:**
  they come on a new player's first run of anything, the stunt park
  included (`save.needsOnboarding()` in `startRun` and `startFree`),
  and never again once steer, slide and brake are each done or SKIP is
  pressed (`onboard.taught`), whatever was being driven. Their quality
  page asks for the controls to be shown in play. The author doubted
  the prompts were needed at all, with the park to practise in: his
  call still, and taking them out is one line (`teach`). HOW TO PLAY
  is unchanged. `game/test/start/check.js` measures it at four sizes
  from a truly empty profile. `ladder2/newplayer.js` replays presses
  rehearsed for the old landing and is out of date; `ready/pad.js` and
  `retention/heading.js` were moved to the new start.
  After the author's eye the same day: on a phone the new player's
  menu is start here across the top, two pairs, then the Lab across
  (`.menu.fresh`); every row runs edge to edge, measured.
- 21 November 2026, submitting: their portal shows the top-left corner
  its "New" and "Updated" labels cover, and it sat over the D of the
  title on the square cover (and nicked the other two). The covers
  uploaded to CrazyGames are `brand/covers/crazygames-*.png`, the hero
  art with the title moved clear (`compose.js --safe`; zone sizes
  measured in the portal are in the script). The `hero-*` covers and
  the site's share card are unchanged.
- 21 November 2026: **submitted to CrazyGames for a Basic Launch**, by
  the author, and listed in the portal as "Awaiting review". The build
  is the package of commit 43eeb66's tree (main at cd535a3 plus the
  covers). Their QA player ran it from the uploaded folder: Gameplay
  Start and Stop detected, no warnings, load size 0.5 MB, total 12.2 MB.
  Progress save declared as LocalStorage (their Automatic Progress
  Save; no size limit in their docs, the Data module's is 1 MB, and a
  save with many ghosts passes 2 MB). Their "load time" counts the
  seconds on the title before the first run, since the game opens on
  the menu. Not tried before submitting: an iPhone, Edge. Their Basic
  Launch scoring adds click-through rate from 23 November 2026.
- 22 November 2026: **CrazyGames rejected it** at Basic Launch review.
  Their only reason, in full: "The overall quality of the game does not
  yet meet the expectations of our platform", with a pointer to their
  New games list as examples. No specific fault was named.
- 22 November 2026, after the rejection: `ROADMAP.md`, round 1's two
  briefs, and **the bench**: `?bench=1` on any device
  (`game/src/bench.js`) races Varsk on Upper deck with both cars driven
  by the scripted players, measures the tier the device chose and then
  the other for 12 s each after 3 s to settle, shows median fps, the
  slowest 1 per cent, the share of frames over 20 ms and the game's own
  work per frame, with a COPY RESULT button, and stops the race long
  before its line. Nothing is saved and no prompts are shown
  (`game/test/bench/check.js`: localStorage byte for byte the same
  before and after; known answer: 45 ms forced into every frame reads
  as a lower frame rate). `&adapt=0` keeps the quality from stepping
  down mid measure. The sandbox's own numbers mean nothing (software
  drawing). The author's desktop could not be measured the same day:
  its display was asleep and the browser drew about 3 frames a second.
- 22 November 2026, **round 1B, Pro controls, merged behind
  `?controls=pro`** (`briefs/PRO-CONTROLS.md`,
  `review/controls/REPORT.md`, probes in `game/test/controls/`). On a
  keyboard: W or Up the throttle (ramped in physics steps), S or Down
  the brake and then reverse, A D or arrows steer, Space or Shift the
  handbrake; on a pad the triggers are analogue pedals and A or X the
  handbrake. Touch is always Easy, and a keyboard or pad player can pick
  Easy with a CONTROLS toggle on the title (a device preference,
  `driftfever.cg.controls`, never the save). The handling is a profile
  layered on the player's car tune (`physics/profile.js`,
  `PROFILES` in `tune.js`), three variants by `?pro=a|b|c` from most
  helped to least, for the author to pick by play. Two new terms in
  `vehicle.js` (the throttle's angle law in the drift controller, power
  oversteer), both on numbers that are 0 on Easy inside ifs that never
  run there. **Easy is the game as it was, to the bit**: main's tapes,
  live runs and the Kestrow race, with no switch, with the toggle on
  Easy and on touch (`controls/easy.js`, rerun by the reviewer before
  the merge). Ghosts record their profile (`pro:career:0` slots) and an
  old ghost is Easy. Open: tuning per car (5 of 30 car and upgrade
  combinations miss the slide measures, all fully upgraded), rival
  balance and star targets on Pro, the hint hidden in short landscape
  frames as before, the author's pick of a variant.
- 22 November 2026, **round 1A, the cover look, merged behind
  `?look=2`** (`briefs/COVER-LOOK.md`, `review/look/REPORT.md`, probes
  in `game/test/look/`). An environment made at load from each preset's
  own sky and lights (`render/envmap.js`), clear coat paint, glass and
  trim, asphalt grain and wet patches with the lights' streaks in them,
  floodlight towers and a denser venue (`env/venue.js`), white lit
  smoke, a closer and lower camera (the car 15.8 per cent of the width
  in landscape, was about 8), FXAA written in TSL (`render/fxaa.js`)
  with MSAA on the high tier, and career track 1 and the title at
  floodlit dusk. **Without the switch every frame is main's to the
  pixel** (`look/switch.js`, rerun by the reviewer before the merge:
  both tiers, three presets, title and showroom). Two measures fail and
  are open: the paint's reflections are too faint for the brief's bar
  on these faceted cars (the sky fill kept for readability), and on
  WebGL 2 the low tier's own work per frame is 19 to 43 per cent over
  main's (WebGPU within 10). Initial download 2.68 MB. Open for the
  author: the cover pair by eye, everything new on his Pixel 9, the
  bench with and without the look on his desktop and phone. In the
  sandbox: 2 cores, so timing probes pin the GPU process and the page
  to separate cores; a WebGPU page sometimes never gets its device, so
  retry.
- 22 November 2026, evening, by the author's word after he played the
  look on his phone ("it looks better"): **the look and Pro controls
  are the default on driftfever.com**, with no switch. `?look=1` draws
  the game as before the look round, pixel for pixel (`look/switch.js`
  against ddf54e0); `?look=2` still means on. A keyboard or a gamepad
  drives Pro variant a, the most helped, until he picks one by play
  (`?pro=b` or `c` to try the others); the title's CONTROLS toggle or
  `?controls=easy` gives Easy, to the bit the game before round 1B
  (`controls/easy.js`, rerun with the defaults flipped). Touch is
  always Easy. **The probes' harness asks for Easy** (`feel/lib.js`
  adds `controls=easy` unless a probe names `controls` or `pro`),
  because their scripted inputs were written for the DRIFT button; they
  see the look, which is what ships. `garage/readable.js` therefore
  measures the look by default now (68 of 70 in the round). Still open:
  his pick of a variant, the bench on his desktop and phone (both
  waiting for his desktop), and `SUBMISSION.md`'s controls text, which
  says the car drives itself.
- 22 November 2026, evening, **the paint fix**, by the author's word
  (the look round's open measure 1): three changes to how the cars are
  drawn with the look, nothing else. (1) The top coat reads a smoothed
  normal (`ccnormal`; faces meeting at under 55 degrees share it,
  `FINISH_LOOK.COAT` in `cars/build.js`), so a reflection runs across
  the panels instead of turning single facets white; the colour under
  it keeps its facets. (2) A light for the cars alone
  (`LOOK.COVER.CAR_KEY` in `render/scene.js`), from above the camera
  and 35 degrees to one side, aimed as each frame is drawn: 1.3 at
  twilight, 1.4 at night, 0.9 in rain, 0.5 at dusk and none at dawn
  (where it washed the paint out), so the paint reads as its own colour
  at twilight and at night. (3) The player's car no longer takes its
  own headlights: they sit in its nose, and seen from the front they
  burnt a white patch into the bonnet, in the cover pair since the
  round. `?coat=0` and `?key=0` give each back. `?look=1` is still the
  game before the look to the pixel (`look/switch.js` against ddf54e0:
  both tiers, three presets, title and garage), and the car draws on
  WebGPU on both tiers (`look/backends.js`, and read back by eye).
  Measure 1 still fails, a little further: x0.68 at twilight, x0.91 at
  dusk, x1.35 in the showroom (were x0.83, x0.99, x1.31), because a
  smooth coat spreads a bonnet's brightness less, which is its point.
  The paint still does not shine as the cover's does: the cover's gloss
  is bright reflections of a bright, busy scene, and the twilight sky
  the car mirrors is dark. A material's `envMapIntensity` does nothing
  with the scene's environment in three.js 0.184 (it reads
  `scene.environmentIntensity`), so a stronger environment on the paint
  alone needs an envMap of its own. Not measured: the cost, one light
  more on the cars' pixels only. Before and after:
  `review/look/paint-fix.jpg`.
- 23 November 2026, after the author saw it on his phone: **the boot
  no longer shows the race HUD.** For about half a second after
  driftfever.com was typed in, the HUD and the touch buttons (0 POINTS,
  0 KM/H, DRIFT / BRAKE) stood on an empty screen while the renderer
  started, which read as a broken splash screen. Now nothing of a run
  shows until a run starts (the HUD and the touch buttons are hidden as
  they are made, in `main.js`), and the title is drawn the moment the
  game's code runs, before the renderer is ready, with the 3D backdrop
  coming in behind it once it is. A press in that time is kept and
  acted on when the game is ready (full screen at once, as it needs the
  press itself). A track link, the bench and the probes' ground draw
  nothing early. `game/test/start/boot.js` watches the boot on the
  sandbox's WebGPU (on its WebGL 2 the renderer starts inside one task,
  so nothing is ever painted in between), as a phone and as a desktop:
  no HUD, no touch buttons, the title before the game is ready, and a
  press on start here in that time starts career track 1 once it is.
  Known answer: main before the change (23cfd99) shows the HUD and the
  touch buttons and no title, caught. `start/check.js` passes 27 of 27
  with its park screenshot's timeout raised for the sandbox's software
  drawing (not committed). Until the game's code has arrived the page is
  still its plain dark ground.
- 23 November 2026, **the paint shine**, by the author's word (the
  small round 1 fixes): under the lamps (twilight and night) on the high
  tier, the cars' paint mirrors an environment of its own
  (`ENVMAP.CAR_FLOODS` in `render/envmap.js`: the track's own, with the
  floodlight banks bigger, each one soft panel, and a second ring
  higher), with the top coat at 0.2 roughness while it does
  (`LOOK.COVER.CAR_ENV_COAT`), so the panels glide over the roof, the
  boot and the bonnet as soft sheens. Two tries were dropped: the banks
  as grids of lamps, and the coat at its own 0.07, both mirrored as
  broken white streaks across the facets. The showroom keeps its crisp
  studio strips (its car never takes the cars' environment, and at 0.2
  there the strips washed the paint pale); dawn and dusk and the low
  tier are as they were. `?carenv=0` gives the paint fix's look back.
  `?look=1` is still the game before the look to the pixel
  (`look/switch.js` against ddf54e0), and the cars draw on WebGPU on
  both tiers (read back by eye). Measure 1 at twilight x0.74 (was
  x0.68), still under its bar for the reason in the entry above.
  Not measured: the cost, a second environment made when a lit track
  loads on the high tier. Before and after: `review/look/paint-shine.jpg`.
  Also `SUBMISSION.md`'s controls now say what the keys do on Pro.
- 23 November 2026, **round 2, the first minute, merged behind
  `?first=2`** (`briefs/FIRST-MINUTE.md`, `review/first/REPORT.md`,
  probes in `game/test/first/`). The friend's "clunky" was measured
  before anything changed, with scripted strangers playing the first
  run on a phone: a held steer button capped the car at 46 km/h on an
  11 m circle (strangers hold one 95 per cent of the run), taps barely
  turned it, walls stopped it dead nose first and it was put back on
  the road with a camera cut (7 cuts a run, worst 23), the first trail
  and exhaust flame built their materials mid run, and 1 stranger in 10
  earned a star. The slide itself and track 1 were not the clunk, so
  track 1 and Kestrow are unchanged. With the switch, on Easy only (the
  new handling under Pro's throttle rode the walls): the starter's held
  button turns a 22 m circle at 68 km/h and bleeds speed into a corner
  after 0.3 s, taps are gentler, a kind wall turns the nose along it
  and keeps three quarters of the speed, DRIFT with steering kicks the
  slide the thumb's way (`FIRST` in `tune.js`, its own `first:` ghosts
  and revision); the slide and brake prompts come where they help;
  track 1's first star is 380 (was 450); the results show what the
  coins buy (amber paint on a first run) one press from the garage;
  the effects are built on the title, one a frame, so nothing is built
  after GO; the title is live, the player's car drifting track 1 in
  the screen's largest clear stretch, standing on the line if the
  device's frames are slow. Strangers: three laps 92 s (was 132), 9 of
  10 earn a star, 0 camera cuts (was 7), the garage 109 s after the
  page opens. Rivals' own races and every replay are the same to the
  bit with and without the switch; **without it the game is main's**
  (`park/same.js` and `look/switch.js` as shipped, rerun by the
  reviewer against 2fc25d4 before the merge: the bit and the pixel).
  Open: the live title's own work on the low tier is x1.38 on WebGL 2
  and x1.19 on WebGPU against main's title (bar x1.10); on a desktop it
  frames the car in a corner over the road, without the twilight sky;
  a gamepad set to Easy barely slides on the new handling (a stick's
  steering is not all or nothing); with the new starter the rivals win
  more lead bonus off the scripted mixed player; and on keys (Pro a,
  the default) the scripted strangers meet a wall 18.7 times a lap and
  earn no star, which round 2 did not change. For his phone, in a
  private tab: driftfever.com/?first=2.
- 23 November 2026, afternoon, by the author's word after he played it
  on his phone ("I love it, make it the default"): **round 2 is the
  default on driftfever.com.** `?first=1` is the game before the round,
  to the bit and the pixel (`park/same.js` and `look/switch.js` as
  shipped, against d81c452); `?first=2` still means on. It is off in
  Node (`game/src/first.js`), where the probes' own physics runs were
  made without it and there is no page to ask. **The probes' harness
  asks for `first=1`** unless a probe names `first` (`feel/lib.js`), as
  it asks for Easy, because their tapes, scans and bars were made on the
  old starter; `game/test/first/` names it. `start/boot.js` now presses
  start here from inside the page the moment it is drawn (from outside
  it raced a boot of a few tens of milliseconds and often came too
  late) and passes with the round on, 2 runs of 2. Keyboards stay on Pro
  a, which round 2 did not change: the reviewer's advice is Easy as the
  keyboard default until he has played Pro, his call.
- 23 November 2026, evening, after the author played Pro on a desktop
  for the first time: "I turned, tapped drift, countersteered, and the
  car always overturned and crashed into the wall. It's not good."
  **Keyboards start on Easy again**, with round 2's starter; Pro is one
  press away on the title's CONTROLS toggle. Why
  (`game/test/controls/release.js`, his keys in the open with nothing
  to hit): on every Pro variant a slide closes only when the throttle
  lifts, so letting the countersteer key go with W still held, as
  anyone does once the nose points down the road, winds the slide into
  a spin every time (a: 2.4 to 2.7 s after letting go, b: 1.2 to 1.6,
  c: 0.8 to 1.2), and on a track the wall comes first. Neutral steering
  at full throttle asks the drift controller for 95 degrees on variant
  a (`POWER_BASE` plus `POWER_ANGLE`), and keys give only full
  countersteer, none, or full into the slide. The prompt says "throttle
  on, steer against it" and nothing says lift. The round's own measure
  4 asked for that spin, so it is the design failing keys, not a bug;
  the keyboard strangers had shown it (18.7 wall contacts a lap, a star
  in 0 or 1 of 10 runs). On Easy his keys never spin (0 in 24), and the
  same strangers on keys (`first/newcomer.js --only keys-easy`) earn a
  star 9 times in 10 with 2 contacts a lap, 0 put backs and 1 camera
  cut, as on touch. Also fixed on Easy: W and Up were DRIFT / BRAKE, so
  a desktop player holding W to go was holding the brake; now they only
  drive (the car does by itself), and Space, Shift, S and Down are DRIFT
  / BRAKE (`ready/keys.js`, `controls/keys.js`). A gamepad stays on Pro
  (its trigger can feather, and on Easy a stick barely slides with the
  new starter), with the same trap when the stick centres and the
  trigger is held. In `input/mode.js` the toggle keeps 'easy' or 'pro'
  on the device and forgets it when toggled back to the input's own
  default; a device that chose Easy before keeps it; `?controls=pro` or
  any `?pro=` still puts the keys on Pro. `controls/default.js`
  measures it (known answer: main before it, 72dbd14, puts the keys on
  Pro a). Proposed, not started: Pro reworked for keys, so a slide
  holds when the keys are let go and countersteer closes it; its bar is
  `release.js`'s known answer reading no spin.
- 23 November 2026, evening, after the author played Easy on his
  desktop ("the default easy setting works well") and asked whether Pro
  adds much for a player: **Pro is hidden and every run is Easy**, keys,
  gamepads and touch, by his word. The reviewer's reasons: the only
  evidence (his play and the keyboard strangers) favours Easy, Pro was
  a guess from what the leading desktop games offer, Easy keeps its
  skill (chains, three stars, rivals, park golds), and Pro doubles the
  upkeep (its own ghosts and handling, star targets and rivals never
  balanced for it). The title has no CONTROLS toggle; Pro is reached
  only by `?controls=pro` or any `?pro=`, which brings the toggle back
  with its old behaviour, and a stored choice of Pro is ignored without
  the address (`input/mode.js`). Gamepads moved to Easy, where the
  stick is now read all or nothing like a key (full lock once pushed
  `TUNE.CONTROLS.PAD_EASY_FULL` 0.5 of the way, nothing before; on Pro
  it stays analogue), since a stick's part steering barely started a
  slide on round 2's starter: pushed with A it gives the very record the
  right arrow with SPACE gives, and those keys were measured with the
  strangers above. `controls/default.js` measures all of it (known
  answer: main before it, 9a3ac14, shows the toggle and drives a pad on
  Pro). Pro's code, its probes and its rework's starting point
  (`release.js`) are kept, not deleted, in case strangers on a desktop
  or CrazyGames ask for throttle control; the rework is dropped from the
  plan.
- 29 November 2026, **the new player round, merged behind three
  switches** (`briefs/NEW-PLAYER.md`, `review/newplay/REPORT.md`,
  probes in `game/test/newplay/`), by the author's word after he shared
  the game around and had no positive feedback at all. `?start=park`
  (play first): a save with nothing in it (`untouched()` in
  `loop/save.js`) opens driving in the stunt park, no click, in the
  drift build fully upgraded in the cover's look, lent for the park
  (`NEWPLAY.LOAN`) and never written to the save; leaving shows the
  title with a line saying it was a loan and CAREER start here first;
  any other save opens on the title. **At the review, by his word, the
  loan drives on round 2's handling** (`NEWPLAY.LOAN.first`, `FIRST`
  over the car, `handlingFor`'s fourth argument): as briefed, ten
  scripted newcomers in the loan won 2 park levels in 3 minutes against
  the starter's 4, earned 160 coins against 530 and were put back 5
  times against 2; with it 4, 530 and 1. The cause: **round 2's
  handling is on the starter only, so every bought car still has the
  old held button and dead walls**; not changed. `?map=1`: a 2D canvas
  map top right (`ui/map.js`), north up, outline drawn once per ground,
  the player an arrow, a rival and a ghost dots, the next checkpoint a
  bar; clear of the score, HUD buttons and touch controls at four
  sizes, 0.04 ms a frame on WebGL 2 and 0.14 on WebGPU, low tier.
  `?pads=2`: on touch a steering slider (springs back) and GO and BRAKE
  / DRIFT pedals (`input/pads.js`), their own profile (`NEWPLAY.PADS`:
  a part steer past 0.3 bleeds speed as a held button does, through
  `PART_FROM` and `PART_CRUISE`, 0 in `TUNE`) and their own `pads:`
  ghosts; the strangers meet the buttons' bars exactly (a star 9 in 10,
  2 contacts a lap, 0 put backs), the worst of them 6.67 contacts a lap
  against 4.67. Without the switches the game is main's: `park/same.js`,
  `controls/easy.js`, `look/switch.js` and `newplay/start.js` rerun by
  the reviewer before the merge. Open: with `?start=park` the page's
  dark ground shows until the park's first frame (about 3 s on WebGPU
  in the sandbox, where main shows the title at 0.3 s); the park's tip
  overlaps the map on a phone; nothing seen on a real phone. For his
  phone, in a private tab: driftfever.com/?start=park&map=1&pads=2,
  then without `&pads=2`.
- 30 November 2026, after the author played the new player round on
  his phone: the slider and pedals are "definitely the way forward".
  **All three switches are the default** (`src/newplay.js`), by his
  word: a first visit lands driving in the stunt park in the loaned
  drift build, the corner map shows in every run and the park, and
  touch drives on the slider and pedals. Each one's old state is on the
  address: `?start=title`, `?map=0`, `?pads=1`. While the park loads, a
  first visit sees the wordmark alone on the dark ground (`#splash`),
  never the title or a control. **The pedal reads BRAKE** (was BRAKE /
  DRIFT), with the prompts and HOW TO PLAY to match, and **BRAKE
  reverses a stopped car** (`BRAKE_REVERSE` in `NEWPLAY.PADS`, 0.25 s;
  `brakeReverse` in `physics/world.js`, 0 in `TUNE`): held with GO let
  go and the car not rolling forward, the handbrake becomes the
  physics' own reverse. Nose square on a wall it backs off 6.7 m in 2 s
  from 0.45 s, before the stuck recovery's 1.2 s; at speed it stops the
  car first, then reverses; GO and BRAKE together never reverse
  (`game/test/newplay/reverse.js`; known answer: the buttons never
  reverse, caught). Keys and gamepads do not reverse (unchanged). The
  pedals' ghosts are revision 2 (`NEWPLAY.PADS.rev`), so the few
  recorded on revision 1 are not raced. **The probes' harness asks for
  `start=title&map=0&pads=1`** unless a probe names them
  (`feel/lib.js`), as their presses and tapes predate the switches.
  `start/boot.js` opens its title checks with `?start=title` and adds
  the shipped landing (known answer: f26a501 with `?start=park` shows
  only the dark ground). Rerun by the reviewer: `park/same.js`,
  `controls/easy.js`, `look/switch.js`, `newplay/start.js` as shipped,
  `start/boot.js`, `newplay/ghosts.js`, `controls/default.js`,
  `start/check.js`. `SUBMISSION.md`'s mobile controls are the slider,
  GO and BRAKE. Running in its own session: `briefs/PARK-2.md`, the park
  twice the area and filled, and the loan about 30 per cent faster.
- 30 November 2026, **the park twice the size and a faster loan,
  merged behind `?park=2`** (`briefs/PARK-2.md`,
  `review/park2/REPORT.md`, probes in `game/test/park2/`), by the
  author's word. The park is 425 by 290 m (2.05 times), the eight places
  and the start where they were, 90 m added north and 125 m east, with
  two new challenges in `LOOP.PARK`: the big loop (`ring`, 16 cones
  round a pillar dead ahead of the start beyond the cones, counted
  passed outside one way in one chain: 4, 16, 40) and the speed trap
  (`trap`, a runway up the east side: 150, 190, 225 km/h). The tour
  counts 8 places; 30 levels pay 9,390. The loan is about 1.3 times
  quicker in a straight line (`NEWPLAY.LOAN.FAST`, `park/loan.js`:
  ACCEL x1.22, TOP_SPEED x1.33, DRAG x0.77): 0 to 100 km/h 1.50 s (was
  1.96), top 282 km/h (was 216); a held steer is still capped by round
  2's cruise, so corners are unchanged. Ten scripted newcomers on the
  slider and pedals do no worse than in `main`'s loan (put backs 1, worst
  3 against 4; levels 4 against 3). Save keys `ring` and `trap` are kept
  whatever the switch. Without the switch the park and the loan are
  `main`'s byte for byte. Rerun by the reviewer before the merge:
  `park/same.js`, `controls/easy.js`, `look/switch.js`, `start/boot.js`,
  `newplay/reverse.js`, `park2/speed.js`, `saves.js`, `layout.js`,
  `map.js`. Open: the WebGPU first frame read later than `main`'s in 2
  of 3 runs in the sandbox (WebGL 2 level); slalom gold not reached in
  the loan; a level won readout at 390 px reaches under the list button
  (`ui/hud.js`, as on `main`). `SUBMISSION.md` still says 24
  challenges, right until the switch is the default. For his phone, in
  a private tab: driftfever.com/?park=2.
- 30 November 2026, after the author played it ("It's good, make it
  the default"): **the park twice the size and the faster loan are the
  default**; `?park=1` is the park and loan before them, to the bit
  (`?park=2` still means on). **The probes' harness asks for `park=1`**
  unless a probe names `park` (`feel/lib.js`), as the park's lines,
  hands and bars were made in the old park; `game/test/park2/` names it.
  `park2/shipped.js` opens a stranger's address and lands in the new
  park (10 challenges, 425 m) in the faster loan (known answer:
  `?park=1` gives 8 and 300 m, caught). `SUBMISSION.md` says ten
  challenges, 30 levels. Rerun by the reviewer: `park/same.js`,
  `controls/easy.js`, `look/switch.js`, `start/boot.js`,
  `newplay/reverse.js`, `park2/speed.js`, `saves.js`, `map.js`.
- 30 November 2026, by the author's word ("I want to get rid of the
  shaking when the car gets fast"): **no camera shake at speed**
  (`TUNE.CAMERA.SPEED_RUMBLE` 0, was 0.012 m per m/s over 30 m/s). In
  the faster loan at 78 m/s it swung the aim 2.9 to 4.5 degrees peak to
  peak, up to 2.7 in one frame, and 1.9 to 2.9 at the old loan's 60;
  now 0 (`game/test/camera/speed-shake.js`, the chase camera alone in
  Node; known answer: 0.012 put back, caught). Drawn only: the physics
  and every replay are the same (`park/same.js`); `look/switch.js`'s
  two dusk race frames differ, as the car there is over 30 m/s, and
  match to the pixel on the commit before. The field of view and the
  streaks still carry the speed; a hit still shakes. **Seen the same
  day:** after this commit was pushed to a holding branch
  (`crazygames-park-default`) and the one before it to `main`,
  driftfever.com briefly served the holding branch's `tune.js`, then
  `main`'s. So a push to a branch may deploy the live site for a while;
  not confirmed, and the Worker's build settings for branches other
  than `main` are the author's to check.
- 4 December 2026, by the author's word (the small fixes, with
  `briefs/ALL-CARS.md` running in its own session): **the HUD fits with
  the map**, measured at five sizes by `game/test/park2/hudfit.js` (the
  park) and `game/test/newplay/runfit.js` (a career run, a race and the
  daily, at the countdown, 1 s and 4 s after GO). On a phone held
  upright the park's readout sits left, under the buttons, and takes a
  second row rather than reach under the list button, even at the won
  pop's 1.14; the park's first tip sits under it, beside the map; a
  run's first line ("Slide close to him...") sits left of the map; the
  map waits while the countdown's missions are still up (2.5 s after
  GO); the total sits between the sound button and the speed (centred,
  five figures reached under the sound button at 390 px), 24 px from
  five figures and 20 px from six on screens 375 px or narrower
  (`data-len` on `#totalN`, `ui/hud.js`). On a phone on its side the
  park's list button moves up beside the restart (so SKIP keeps its
  place, clear of the GO prompt), the map moves left of it, the tip sits
  under the readout on the left, a run's first line under the map, and
  the countdown's missions under the lap and the points pill. On a
  desktop the readout, the tip and the points pill clear the score's
  POINTS line. Known answer for both probes: f2124c8, caught. Also
  rerun: `newplay/map.js`, `ready/sizes.js`, `play13/check.js`,
  `start/boot.js`, `retention/heading.js`, whose known answer had missed
  since round 2 (track 1's targets come from `FIRST.STARS`, which its
  hundredfold levels never reached; fixed in the probe, the game was
  right). Looked at and left: slalom gold in the loan (the script holds
  GO flat through the weave and passes 6 of 7; a thumb can ease off) and
  the park's WebGPU first frame (one pipeline more of 60 to 72, under
  16 ms all told; the load times' spread is the sandbox's).
- 4 December 2026, **every car on round 2's handling, merged behind
  `?cars=2`** (`briefs/ALL-CARS.md`, `review/cars2/REPORT.md`, probes in
  `game/test/cars2/`), and the new rule above that every build is merged.
  With the switch, the four paid cars on Easy and the slider get `FIRST`
  over the car as the garage tunes it, with `DRIFT_CARVE` 0.9 each (the
  car's own carve, `CARS2.CAR`), their own revisions (`CARS2.REV` 101,
  `carRev`) and `first:` ghosts; a guard in `main.js` keeps a starter run
  from overwriting a paid car's switch ghost unless it beats it. The
  build session stopped every car (`CARS2.SHIP` empty): scripted
  newcomers were far better in all four on the career tracks (put backs
  to 0, camera cuts and contacts down; hard hits and spins up in the park,
  from the kind wall's nose swing), but the strong look-ahead driver
  turned wins into losses against Sarrow (hatch, full fastback, full
  drift build), Dovane (full drift build, slider) and Varsk (full tourer,
  Easy), from the held turn and the kick. **The reviewer put all four in
  `SHIP` at the merge** under the new rule, so the author can feel it;
  only `?cars=2` reaches them. Without the switch every car is `main`'s
  (`park/same.js`, `controls/easy.js`, `look/switch.js` as shipped,
  `start/boot.js`, `cars2/rivals.js`, `cars2/ghosts.js`, rerun against
  ca04442). Running in its own session: `briefs/HELD-TURN.md`, a held
  turn that keeps newcomers off walls and costs a good driver nothing.
- 4 December 2026, night, after the author played on his phone on its
  side and found messages over most of the middle of the screen inside
  30 seconds: **the clean first minute is the default** (`src/newplay.js`
  `CLEAN`; `?clean=1` is the game before it), by his word: "the new
  player should be dropped into a completely clean and intuitive driving
  experience". Measured from an empty save with a scripted thumb for 60 s
  at four sizes (`game/test/clean/firstminute.js`): before, 11 to 13
  messages covered up to all of the middle (the loan's tip, GO, steer,
  slide and brake prompts, the chain's explanation, SKIP, and score
  callouts stacking down the road); now none. On touch no prompts on a
  first run of anything (GO, the slider and BRAKE say what they do; BRAKE
  finds its reverse by use); **a keyboard or a gamepad still gets its key
  prompts**, the reviewer's call, as nothing on screen shows which key
  slides and CrazyGames asks for the controls in play; HOW TO PLAY still
  runs them. No park tip. One callout at a time, small, under the score
  (under the park's readout on a desktop, under the points pill in a
  race, at the bottom between the slider and pedals on a phone on its
  side); a banked or lost chain is shown by its flight or its break and
  not also said, and a park level by its readout and not also called.
  **The stunt park always drives the loaned drift build**, from the menu
  too, never the starter. **A save that has only driven the park lands in
  the park again** (`parkOnly` in `loop/save.js`); it had opened on the
  title once the park had been seen, which is what the author met on a
  second load in a private tab (a private tab keeps its storage until the
  last private tab closes). `game/test/clean/return.js` measures both
  (known answer: `?clean=1` lands on the title and drives the starter).
  **The probes' harness asks for `clean=1`** unless a probe names it.
- 5 December 2026, **the held turn merged behind `?cars=2`**
  (`briefs/HELD-TURN.md`, `review/held/REPORT.md`, probes in
  `game/test/held/`). Two terms in `physics/vehicle.js`, each 0 in `TUNE`
  and `FIRST`: a clock that lets the held turn's cap close in only after
  the thumb has asked for more than the held angle for 0.05 to 0.3 s (a
  clamp, never a scale, so more steer never asks for less angle:
  `held/monotonic.js`), and the kick only while BRAKE is held. On all
  four paid cars (`CARS2.CAR`), `CARS2.REV` 102. The strong driver keeps
  313 of main's 314 wins over four runs, Sarrow included (the first
  attempt lost him in three cars); still short: his best time in seven
  car and track pairs (the tourers most) and one win in one run (the full
  hatch against Sarrow on Easy). Scripted newcomers pass on career track
  1 in every car and fail on Pro, Legend and in the park, from spins at
  the kind wall and camera cuts; the session found the brief's newcomer
  bar unpassable by any car on round 2's layer and stopped there, with
  `SHIP` empty. **The reviewer kept all four in `SHIP`** at the merge,
  under the rule above; only `?cars=2` reaches them. The kind wall's
  spins and the camera are outside that brief and not yet briefed.
- 5 December 2026, by the author's word ("merge the changes to main so
  your latest updates become the default"): **every car on round 2's
  handling, with the held turn, is the default** (`src/cars2.js`;
  `?cars=1` is every car as before, to the bit; `?cars=2` still means
  on), and no new work goes behind a switch (the rule above).
  `game/test/cars2/shipped.js` opens a stranger's address: all four paid
  cars on round 2's handling at revision 102 (known answer: `?cars=1`
  reads revision 2 and off, caught). A paid car's ghosts recorded on the
  old handling stay in the save and are no longer raced; the next run
  worth keeping records a new one. The probes' harness already asked
  for `cars=1`. Not changed by it: the starter, the park's loan, Pro,
  every rival.
- 5 December 2026, after the author played the defaults on his phone:
  "I can no longer hold a slide with the new sliding left and right
  controls ... impossible to hold a slide for longer than about a
  second"; the park gave no clue what to do; no way out of it to the
  career. Three changes, all the default.
  (1) **Holding a slide** (`game/test/slide/hold.js`, in Node). On the
  slider and pedals one thumb works GO and BRAKE, so a slide held on
  BRAKE (as the buttons' DRIFT, the car driving itself, always held one)
  had no throttle and ended with the speed 1.2 to 1.9 s after the kick in
  every car; and the catch every driver makes, the slider the other way,
  ended it in 0.25 s in the loan and the starter, because round 2's kick
  stayed live while BRAKE eased off and swung the slide round the other
  way. Now **BRAKE held with steering drives in a slide**
  (`NEWPLAY.PADS.BRAKE_DRIVES` 1, `vehicle.js`; 0 in `TUNE`): a slide
  lasts 2.9 to 5.1 s with the slider all the way over and 4.1 to 6 half
  over, slowing as it goes; BRAKE alone still brakes and still reverses
  a stopped car. And **the kick only while BRAKE is held** on round 2's
  handling too (`FIRST.ASSIST.KICK_PRESSED` 1, as the paid cars have had
  since the held turn; `FIRST.rev` 3, `NEWPLAY.PADS.rev` 3). Measured
  and dropped: countersteer holding a slide, as a drift game's would
  (strangers on the slider met track 1's walls 3.67 to 6 times a lap
  against 2), and BRAKE also giving full drive and the drift's rear grip
  (6 s slides at 12 to 21 m/s; 3.67 a lap). The strangers on the slider
  meet their bars as before (`newplay/pads.js`: a star in 10 of 10, 2
  wall contacts a lap, worst 6.67, no put backs); on the buttons track 1
  is 1.67 a lap (was 2); the park's three minutes as before
  (`newplay/loan.js`). Known answer: `BRAKE_DRIVES` 0 holds under 2.5 s.
  (2) **The park's cues are in the world** (`env/park.js` `HOW`,
  `PRACTISE`): every place's band and beam carries a second line, what
  to do there, in white under its name ("SLIDE ROUND IT", "WEAVE THE
  CONES", "THROUGH SIDEWAYS"...), and the ground ahead of the start reads
  "STEER + BRAKE = SLIDE" and "HOLD BRAKE TO KEEP SLIDING" (SPACE on a
  device without touch; `main.js` sets `ground.park.brakeWord`). No
  pop-ups. A beam's lines are fitted to the span its piers leave showing.
  (3) **The way out**: an arch of two piers and a beam, CAREER / DRIVE
  THROUGH TO RACE, on the open floor west of the start by the south wall
  (`PARK2.EXIT`), off every line between the start and a place;
  chevrons run along the floor to it from the start, CAREER is painted
  before it, and the map shows it in white. Driven through either way
  between its piers it starts the career's next track
  (`careerNext`: track 1 for a new player), or the career's list once
  every track is done (`park-exit` in `main.js`, judged in `parkFrame`
  and acted on at the next frame's start). Its piers are solid.
  `game/test/park2/exit.js` (known answer: `?park=1` has no arch) and
  `park2/cues.js` (pictures in `review/park2/cues/`). Only in the park
  twice the size, so `?park=1` is unchanged.
  Held for a later round, by his word: the starter cars in the career
  ("too slow and crap").
- 5 December 2026, evening, by the author's word ("on career we need to
  get rid of the first starter car(s), they're too slow and crap"; then
  "do everything in order without checking in"): **the career's pace**
  (`FIRST.PACE` in `tune.js`, applied by `physics/profile.js`
  `handlingFor`). Out of the park a new player met the career in the
  starter at 0 to 100 km/h in 2.75 s and 184 km/h flat out, having just
  driven the loan at 1.50 s and 282. Every car on round 2's handling,
  starter and paid alike, now takes the loan's own scaling (ACCEL x1.22,
  TOP_SPEED x1.33, DRAG x0.77): the starter 2.04 s and 240 km/h, the
  hatch 1.85 s, the fastback 1.70 s, and the drift build with every
  upgrade exactly the loan (`game/test/pace/career.js`; known answer:
  `?first=1&cars=1` reads the old pace). The ladder keeps its order and
  its prices; nothing in a save changes; the loan, rivals, Pro,
  `?first=1` and `?cars=1` are untouched; `FIRST.rev` 4, `CARS2.REV`
  103, so ghosts of the old pace are kept and not raced. The faster
  starter put the strangers on the slider into track 1's walls 4.67
  times a lap (worst 12.67, a star 7 in 10); on the slider a held turn
  now bleeds from 0.15 s at 32 m/s^2 (`NEWPLAY.PADS` `HOLD_AFTER`,
  `HOLD_SCRUB`; rev 4): 2.33 a lap (worst 8.67), a star 10 in 10, no
  put backs. **That is a third of a contact a lap over the newcomers'
  bar of 2**, accepted for the faster car he asked for, and
  `newplay/pads.js` still reports it as a fail. The buttons: 2 a lap
  (worst 3.33). Rivals' races are easier with a faster player: tune by
  his play. Also `game/test/journey/tenminutes.js`: a stranger's first
  ten minutes end to end by real clicks (the park, the arch, two career
  tracks by the look-ahead driver, every title screen and back, the park
  again and out), at 844x390 and 1280x720.
- 5 December 2026, night (the author's "do everything in order"): two
  more. (1) **A kind wall starts no drift on the paid cars**
  (`CARS2.CAR` `WALL_NO_DRIFT` 0.4 s, `world.js` `kindWall` on a track
  only, `vehicle.js` `wallHold`; `CARS2.REV` 104): the travel put along
  the wall while the nose came round read as a slide starting, which the
  drift controller then held, the newcomers' spins at walls on Pro and
  Legend. Strangers on the slider in the hatch and the full tourer, Pro
  track 1 and Legend track 5, 6 runs each: spins 8 to 2 in all, camera
  cuts 11 to 4, contacts about the same
  (`review/cars2/newcomer-wall*.json`). On track 1 mixed: contacts down
  (hatch 3.33 to 2, full tourer 6.67 to 5.33), stars in 6 runs 6 to 5
  and 4 to 1. Not in the park (no fewer spins, more put backs) and not
  on the starter (track 1's contacts on the slider 2.33 to 3.33). (2)
  **The park's arch counts one way, out** (westward, `park.exit.out`):
  a scripted stranger wandering the park crossed it by chance and was
  sent to the career (`cars2/newcomer.js`, which now shuts the arch for
  its park runs). Both checked by `park2/exit.js`, `journey/tenminutes.js`
  and the usual regressions.
- 5 December 2026, night: **the preview video drawn again**
  (`game/test/brand/video.js`, now on the track's own time of day; the
  first cut forced night on a dusk track). The drift build fully
  upgraded, at the career's pace, against Varsk on Upper deck at dusk,
  driven by the look-ahead driver with Halvik's numbers (`RIVAL=r3
  HANDS=r5`, from frame 2221: the best of five drivings scanned, no wall
  touched, within 20 m of Varsk 56 per cent of the time), 1,080 frames
  in each shape, the cover held 0.8 s and faded over 0.4 s into the
  race: `brand/video/drift-fever-preview-landscape-1920x1080.mp4` and
  `-portrait-1080x1620.mp4`, both 18.8 s, 60 frames a second, silent,
  45 and 31 MB, not committed (`brand/.gitignore`); the 15 November cut
  is in `brand/video/old-15nov/`.
- 5 December 2026, night, **the first fifteen minutes** (the author's
  "review and improve the first 15 minutes of gameplay"; probes in
  `game/test/first15/`, pictures in `review/first15/`). Two changes, both
  the default, neither touching the physics, a tune or a save.
  (1) **The goal is on the screen in a run.** Nothing in a run named a
  star: the total counted up under POINTS and the targets were first
  seen on the results. The line under the total (which read the best, or
  nothing on a first run) now names the next star's points, live: "380
  for 1 star", "900 for 2 stars", "1,580 for 3 stars" (`goalLine` in
  `loop/modes.js`); on a track whose three stars are won it is the best
  to beat, as before, and a race is unchanged. A star crossed mid run is
  heard as it is won. A run's callout sits under the line on a phone
  upright and on a desktop (it sat where the line is). `first15/goal.js`
  in Node, `first15/page.js` in the page at 844x390, 390x844 and
  1280x720: the line right in every reading of track 1, touching no
  button, map, lap or speed, no callout over it (known answer: a race's
  grid names no star).
  (2) **GO AGAIN says why.** Its line read "DRIFT / BRAKE, Enter or R",
  a button a phone has not had since the pedals; it now says how far the
  run fell short of its next star ("42 more points for 3 stars", the
  journey's own first run: 1,538 against 1,580), or "Enter or R" with
  all three (`againLine`, `first15/again.js`).
  Rerun on the branch, all passing: `park/same.js`, `controls/easy.js`,
  `start/boot.js`, `journey/tenminutes.js` at both sizes,
  `newplay/runfit.js`, `clean/firstminute.js`.
  Measured and left alone: **the park's first reward is quick enough**
  (`first15/reward.js`, six strangers on the slider, the park as it
  ships: the first level at 12.9 to 33.1 s, median 20, all inside 60 s,
  2 to 4 levels in the first minute). Bronze for the long slide and the
  big chain eased to 60 m and 250 points moved two strangers' first
  level by 2.3 and 3.2 s and nobody else's, so it was dropped. What the
  probe does show: **the park goes quiet in its second minute** (3 of 6
  win nothing more after 60 s; the three levels that come by wandering,
  slide, chain and tour, are spent, and in two minutes nobody scored a
  gate sideways or a donut, and one stranger alone won the trap, the
  loop and the wall), and nothing then points at the CAREER arch, which
  is west of a start that faces north and not in the first view. `newplay/loan.js --query` never reaches
  the page (the query sits inside a comment), so it measures the old
  park on the buttons whatever is asked. Not done, proposed: a nudge to
  the arch once the easy bronzes are won; silver steps nearer bronze;
  REMATCH's line in a race ("DRIFT / BRAKE, Enter or R" still); CAREER
  as the title's main button until Rookie is well under way (after one
  career run it is the daily).
- 6 December 2026, after the author's play on his phone, two of three.
  (1) **The music plays gospel, east coast rap, west coast rap, then
  disco**, and round again (`SOUND.MUSIC_FILES` in `audio/sound.js`:
  files 2, 4, 3, 1), by his word after three tries, the last of which
  had gospel and east coast rap the wrong way round. By his ear: track-1
  is disco, track-2 gospel, track-3 west coast rap, track-4 east coast
  rap. Talk about the tracks by style. Later the same day, by his word, a
  fifth: **track-5, R&B and soul, "London 1"**, a very early concept of
  the main theme (the gospel track, first), played last before the loop;
  his file re-encoded to match the others (AAC 128 kbit/s, 44.1 kHz
  stereo, loudness matched, metadata stripped), in the repository's
  `music/` with `publish-check.sh` checking it; the original game still
  plays its own four. (2) **The results name the next car the moment the coins cover
  it** ("the player is always prompted to upgrade their car to the next
  available one as soon as they have enough points"): he had the coins
  for the hatch and the results' way to the garage offered him wheels.
  The next car is the cheapest not owned and dearer than the one driven
  (`nextCar` in `main.js`), offered before any cosmetic or paint and
  whatever has been bought ("LIGHT HATCH, a faster car, your coins buy
  it now"); pressed, the garage opens on Cars with that car picked and
  BUY live. With the coins short of it, the line is as it was (a
  cosmetic or paint while nothing is bought, else nothing). A lost
  race's `garageTip` is unchanged: it still names the dearest car the
  coins buy. `game/test/first15/nextcar.js`, seven saves (known answer:
  on 13693e6 four of them fail, and the first names the tri-blade
  wheels, as he met it).
  (3) **A turn bleeds no speed** ("the car slows down significantly
  when I turn it. It shouldn't do that - it should only slow when I hit
  brake", in the hatch on a phone upright). Measured in Node
  (`game/test/turn/speed.js`): on the slider every car, from any speed,
  was pinned at 96 km/h within a fraction of a second with the slider
  half over and at 68 km/h all the way, by the held turn's scrub (FIRST
  14 m/s^2 after 0.3 s; the pedals' profile 32 after 0.15 s, from three
  tenths of the way over through `PART_FROM`). Upright the slider is
  narrower, so a thumb sits further over. Now `FIRST.VEHICLE.HOLD_SCRUB`
  0, the pedals' `PART_*` and harder scrub gone, and `TURN_LIFT` 0.7
  (TUNE's 0.85 lost up to 2.8 m/s over 3 s at full lock): a turn held on
  GO neither slows nor gathers the straight's speed, on every round 2
  car, the loan, keys and the slider. `FIRST.rev` 5, `CARS2.REV` 105,
  `NEWPLAY.PADS.rev` 6. **The cost, measured and accepted by his word:**
  scripted strangers on track 1, who hold GO and seldom brake, meet a
  wall 9 times a lap on the slider (was 2.33, worst 22.67) and a star in
  6 of 10 (was 10), and 8.33 a lap on the keys (star 8 of 10); no put
  backs. Speed into a corner is now the player's to shed with BRAKE. If
  his play finds the corners too hard, the levers are a gentle scrub at
  full lock only, or the career's pace (`FIRST.PACE`), not a return to
  the old pin.
- 6 December 2026, morning, by the author's word, for the first player:
  (1) **The stunt park is 1.3 times as wide and as deep**, 553 by 378 m
  (`PARK2.BOUNDS`; was 425 by 290), the room added evenly round all four
  edges (64 m west and east, 44 m north and south), every place, cone
  and the start where they stood: "add another 30% of empty space around
  the edges ... not hitting the wall too often while they're playing and
  learning". Six scripted strangers on the slider, two minutes each
  (`game/test/park2/room.js`, the known answer the old edges put back in
  the page): the outer wall met 23 times in all against 74, worst
  stranger 7 against 37, every wall 76 against 169, time within 25 m of
  the edge 10 per cent against 27. `?park=1` is unchanged.
  (2) **The way out is lit** ("pulsing lights ... on the floor and pulse
  towards the arch with arrows ... a message on the ground"): glowing
  yellow arrows on the floor every 5 m from the start to the arch and on
  through it, with a wave of light running towards the arch at 16 m/s
  (`EXIT_PULSE` in `env/park.js`: one instanced mesh with a soft
  texture and a colour per arrow, the form the smoke uses, which draws on
  his phone; the wave set in `update()`), and two lines on the floor
  before it, DRIVE THROUGH THE ARCH at 34 m and TO START YOUR CAREER at
  23 m, in place of the painted CAREER (the beam still says it). Seen
  from the start, facing north, the arrows glow at the left edge of the
  screen. `game/test/park2/beacon.js` (10 arrows, each on the way and
  pointing at the arch, each pulsing, crests in order towards it; known
  answer `?park=1`, none); pictures in `review/park2/cues/`.
  (3) **A new player's career car is the loan's colour** ("once the new
  player starts the first mission of the career, their car should be
  coloured yellow ... less jarring"): a save with no career track
  finished, the starter alone and in its own cyan, has the starter
  painted amber (`NEWPLAY.STARTER_PAINT`, the loan's and the cover's
  colour) as its first career run starts, through the arch or from the
  menu (`newStarter` in `loop/save.js`, `startRun` in `main.js`, with
  `CLEAN`), and keeps it as any paint is kept. A returning player's
  starter keeps its paint, cyan included. `untouched` counts a starter
  in amber as unchanged, so a first career run left unfinished still
  lands back in the park. `game/test/first15/yellow.js` (known answer:
  `?clean=1` keeps cyan). One side effect: the results' first paint
  offer is no longer amber, which the starter now wears.
  Rerun, all passing: `park/same.js`, `controls/easy.js`,
  `start/boot.js`, `look/switch.js`, `clean/return.js`,
  `clean/firstminute.js`, `journey/tenminutes.js`, `park2/exit.js`,
  `park2/shipped.js`, `first15/page.js`, `first15/nextcar.js`,
  `loop/quota.js`. Failing on the commit before too, so not from these
  changes and not fixed: `newplay/start.js`'s known answer, and the old
  save checks of `garage/saves.js` and `park/saves.js` (each builds its
  "old" side from current main, which has moved on).
- 6 December 2026, **every player's progress wiped once**, by the
  author's word ("It's fine to wipe the settings for all players
  globally, we still have zero outside players"), so he can play a true
  first visit on his phone, where clearing a private tab did not clear
  it. `src/reset.js`, imported first by `main.js`: the first load on any
  device that has not recorded `RESET.GEN` removes every
  `driftfever.cg.*` key (every save version, sound, music, controls, the
  tuner) and records it, so it happens once a device. The original
  game's `driftfever.*` keys are left alone. To wipe everyone again,
  change `GEN`. Skipped under automation unless the page sets
  `window.__resetTest`, as the probes seed saves before load.
  `game/test/start/reset.js` (known answer: under automation without it
  nothing goes); `start/boot.js`, `clean/return.js`, `park/same.js`
  rerun.
- 6 December 2026, **steering drives**, from the first outside player's
  feedback (an experienced gamer, through the author: "for mobile play,
  go, brake, and steering is an uncomfortable grip ... sometimes you need
  to brake and hit go at the same time while steering ... steering having
  the accelerator built in. By default. And an option to toggle that off
  for people who use a different grip"), the author's go-ahead. On the
  slider and pedals a thumb on the slider, centred or not, holds the
  throttle as GO does (`PADS.AUTO_GO` in `input/pads.js`; GO lights,
  `.go.auto`), so the right thumb is free for BRAKE: steer and BRAKE
  slides with the throttle on, BRAKE with the slider centred slows the
  car (41 to 26 m/s in 1.5 s), and with the thumb off the slider BRAKE
  still reverses a stopped car. GO still drives on its own. The title's
  AUTO GO ON/OFF, on touch only, keeps the choice on the device
  (`driftfever.cg.autogo`); the onboarding's go prompt follows it.
  `game/test/newplay/autogo.js` (known answer: AUTO GO off, the resting
  thumb leaves the car still). **The cost, measured and not hidden:** the
  scripted strangers on the slider, whose only way to ease off was to
  lift GO and who seldom brake, now cannot ease off without lifting the
  steering thumb: on track 1 they meet a wall 11 times a lap (was 9) and
  earn a star in 4 of 10 (was 6) (`newplay/pads.js`); in the park their
  walls are 240 in two minutes for six (was 76) and the outer wall 152
  (was 23), and the bigger park no longer beats the old edges for them
  (`park2/room.js` fails, 152 against 97); one of six had no park level
  inside 60 s (`first15/reward.js`). How much of that is the scripted
  players, built for manual GO, and how much is real, only people can
  say; the lever if it is real is the default (`AUTO_GO` false), one
  line. Rerun, passing: `park/same.js`, `controls/easy.js`,
  `start/boot.js`, `newplay/reverse.js`, `clean/return.js`,
  `clean/firstminute.js`, `journey/tenminutes.js`, `first15/page.js`,
  `park2/exit.js`.
- 6 December 2026, **the driving is the baseline**, by the author's word
  after he played steering drives ("it plays brilliantly and feels like
  balanced drifting now"): the section near the top of this file, and
  its lock, `game/test/baseline/handling.js` with `baseline.json` (16
  cars and inputs, 105 numbers each and a fixed drive).
- 6 December 2026, from a second play tester and his son, through the
  author, and his own thought; none of it touches the driving baseline
  (`baseline/handling.js` passes).
  (1) **GO smaller, BRAKE bigger** ("make the accelerator a bit smaller
  so it's easier to tap the brake to initiate a drift"): GO
  min(14vw, 66px) by min(26vw, 112px, 29vh), BRAKE min(27vw, 128px) by
  min(36vw, 160px, 38vh) (both were min(20vw, 96px) by min(34vw,
  150px)); with steering driving, BRAKE is the pedal the right thumb
  lives on. The vh caps keep a race's first line clear of BRAKE on a
  phone on its side (`newplay/runfit.js`, which caught it without them).
  (2) **The parked donut scores nothing in the park** ("you can kind of
  cheat by just endlessly donuting"): full lock and BRAKE settles into a
  circle that never ends at about 6 m/s, just over TUNE's 6 m/s scoring
  floor, so it built the chain's x8 for ever and won the long slide and
  the big chain sitting still, for coins. In the park twice the size
  nothing scores below `LOOP.PARK.MIN_SPEED` 9 m/s (`setMinSpeed` in
  `scoring/drift.js`, set by `startFree`, cleared by `startRun`); a real
  slide round the donut pillar runs 13 to 20 m/s. The career, races and
  rivals keep TUNE's 6 (a parked donut there makes 185 points a minute
  against track 1's 380 first star). `game/test/park2/donut.js` (known
  answer: the floor off, the same donut builds 826 at x8 and wins the
  long slide).
  (3) **The park says what it is for** ("didn't quite understand what
  the purpose was from initial start"): while no challenge is live, the
  readout's own place reads WIN STUNTS FOR COINS / FOLLOW THE LIGHTS TO
  RACE (`LOOP.PARK.PURPOSE`, `.idle` in `index.html`), until the career
  has a run; any live challenge takes the place as before.
  (4) **Turn to landscape**, the author's own: on a touch screen held
  upright, in a run or the park, a silent phone icon pulses and tips on
  its side, at the right under the map (`#rotate`, `ui/hud.js` and
  `index.html`), gone when the phone is turned; still under reduced
  motion.
  Rerun, passing: `park/same.js`, `controls/easy.js`, `start/boot.js`,
  `newplay/autogo.js`, `newplay/runfit.js`, `clean/firstminute.js`,
  `clean/return.js`, `journey/tenminutes.js`, `park2/exit.js`,
  `park2/beacon.js`. Failing on the commit before too: `park2/hudfit.js`
  at 844x390 (with `?clean=1`'s tip, the go prompt now points at the
  slider and sits under it; not shipped, as the clean first minute shows
  neither) and `first15/reward.js` (one stranger of six wins no park
  level inside 60 s since steering drives).
- 6 December 2026, **the phone's best shape**, by the author's word ("a
  flashing icon on the full screen icon after the player has turned
  their phone. If they choose to ignore both all good but let's just add
  a message after a sensible number of seconds"): on a touch screen,
  once the phone is on its side the full screen button pulses yellow
  until the game is full screen (only where the browser offers full
  screen; never on an iPhone's Safari or inside another page's frame);
  and if the phone is still upright, or not yet full screen, 20 s after
  the HUD is up one line says so ("For the best experience, turn your
  phone and go full screen", or the half still to do), for 6 s, once a
  visit, beside the turn icon upright and under the park's readout on
  its side (`NUDGE` in `ui/hud.js`, `#orient` and `#fs.nudge` in
  `index.html`). Nothing else ever asks. `game/test/start/orient.js`
  (upright, on its side, on its side with no full screen; known answer:
  a desktop gets none). `clean/firstminute.js` now judges the line on
  its own (at most once, 6.6 s, 12 per cent of the middle: 3, 2, 10 and
  0 per cent at its four sizes) rather than as clutter; `runfit.js` and
  `start/boot.js` rerun.
- 6 December 2026, 12:55, **every player's progress wiped again**
  (`RESET.GEN` '2026-12-06b'), by the author's word: "I'm now in the
  process of getting playtest feedback at the same time as iterating it
  so I need to draw a line in the sand". Every play tester's next load
  of the build at 75ef56d or later starts as a first visit.
- 6 December 2026, **the build label**, by the author's word, for play
  testers: the title and the park's list end with a small "BUILD
  <commit> · <day month hh:mm>" (Sydney time of the commit), so feedback
  names the build it is about. `game/src/build.js` says `dev` in the
  repository; `tools/build-site.js` writes the deployed commit into
  `dist/src/build.js` (the builder's own commit variable if it gives
  one, else git, else `local`), and the root `publish-check.sh` now
  checks the live label names the commit it is checking. `ready/sizes.js`
  (nothing scrolls at the ten sizes) and `start/boot.js` rerun.
- 6 December 2026, afternoon, **guided goals in the park**, the author's
  pick of three fixes after a third play tester (twice, the second time
  on the build with the purpose line): "I don't know what I'm supposed to
  be doing. Don't [know] what's a high score or low score. I drive
  towards what look like 'things' in the background and hit a small
  wall" and "I don't know what 'follow the lights' means. I can't read
  what is written on the pillars. Don't know where I'm going or what the
  point is" (`LOOP.PARK.GUIDE`, `parkGuide` in `main.js`, `parkGoal` in
  `ui/hud.js`, the beam in `env/park.js`). A new player in the park has
  one goal at a time in the readout's own place, in the HUD's letters
  (not on a pillar): 1/4 DRIVE THROUGH THE GATE (dead ahead of the
  start), 2/4 SLIDE: HOLD BRAKE AND STEER (1.2 s of a scoring slide),
  3/4 SLIDE PAST THE DONUT PILLAR (a scoring slide within 30 m of it),
  4/4 NOW RACE: DRIVE THROUGH THE CAREER ARCH. A yellow arrow beside the
  words turns towards the target and the metres count down, and a
  pulsing column of light stands on the target in the world. Each of the
  first three pays 50 coins, with a DONE +50 for 1.6 s; the arch starts
  the career. The goal holds the readout over a live challenge (a level
  won still pops). Saved as `park.guide` (goals done; old saves load
  with none), so a player who leaves comes back to the next; once the
  career has a run, or all four are done, nothing is guided. The idle
  purpose line now ends THE CAREER ARCH STARTS THE RACING (was FOLLOW
  THE LIGHTS TO RACE, which he did not understand). Not touched: the
  pillars' own lettering, the music (one opinion, by the author's word,
  left as it is), the driving (`baseline/handling.js` passes).
  `game/test/park2/guide.js` drives all four goals, a reload and the
  arch (known answer: `?clean=1` shows no goal). Rerun, passing:
  `clean/firstminute.js`, `park/same.js`, `controls/easy.js`,
  `start/boot.js`, `start/orient.js`, `park2/donut.js`,
  `journey/tenminutes.js`, `clean/return.js`, `park2/exit.js`,
  `park2/beacon.js`, `newplay/runfit.js`; failing as on the commit before:
  `park2/hudfit.js` at 844x390 under `?clean=1`, `first15/reward.js`.
- 6 December 2026, 17:13, **every player's progress wiped a third time**
  (`RESET.GEN` '2026-12-06c'), by the author's word, so every play tester
  meets the guided goals from a first visit.
- 6 December 2026, 17:20, **measured: a push to any branch deploys
  driftfever.com.** An empty commit (f645bbd, the same files as main)
  pushed to `crazygames-branchprobe` was built by Workers Builds for
  `drift-fever` and served at driftfever.com within two minutes (its
  build label read f645bbd), until main was pushed again. So the 30
  November sighting was real: **never push a branch to GitHub to try
  something out**; it goes to every player. Work on a branch stays local
  until it is merged, or the author changes the Worker's branch builds
  in Cloudflare (non-production branches to upload a version with a
  preview address, or not to build at all).
- 6 December 2026, evening, **`?turn=2`, a switch, off unless the
  address asks** (`src/turn.js`, `TURN` in `tune.js`), on the branch
  `crazygames-turn` for the author to send one play tester a link:
  "Turning is pretty bad, I seem to always be crashing into walls".
  Without the switch the game is the baseline to the bit
  (`baseline/handling.js` unchanged and passing, `park/same.js`,
  `turn2/page.js`). **The cause, measured** (`game/test/turn2/walls.js`,
  in Node, 20 scripted strangers on the slider, track 1): since a turn
  bleeds no speed and a thumb on the slider holds the whole throttle,
  they reach the three corners at 37, 36 and 33.5 m/s (fastest 46), and
  the tyres turn those corners (39, 68 and 34 m) at 25, 33 and 23 m/s: a
  held steer on grip is a 64 m circle at 32 m/s and 101 m at 40. 605 of
  their 645 walls are in the corners. BRAKE does not save them: with the
  slider over it starts a slide and sheds nothing, straight it needs 33
  to 42 m and the straights are 36 to 80 m; strangers who press it for
  0.6 to 1.2 s before every corner meet 16.7 walls a lap against 12.5.
  The steering itself is not short of lock or late: past half way the
  slider already asks for all the tyres give. **The switch, two things,
  neither of which ever slows the car:** (1) the cruise: the throttle
  the car holds by itself (the slider alone on touch, no W or Up on a
  keyboard on Easy) is full to 30 m/s and eases to nothing by 33
  (`TURN.CRUISE`), so the car settles at 32.7 m/s (117 km/h); in a slide
  and through its boost it is full; GO held (W or Up on keys, which did
  nothing before) is the whole throttle as always. (2) The held turn's
  grip: at speed a held steer on grip asks for a circle no wider than
  34 m and both axles get the grip for it, up to twice their own
  (`TURN_RADIUS`, `TURN_GRIP_MAX`, in `physics/vehicle.js`; 34 m up to
  33 m/s, 50 m at 40), never in a slide. On every car on round 2's
  handling and the park's loan, never Pro or rivals. Ghost revisions a
  thousand on with the switch (`carRev`: the starter 1005, paid cars
  1105), so neither side races the other's ghosts (they share a slot: a
  better run on one side replaces the other's ghost). **Measured, off
  against on.** In the page, 20 strangers' first run of track 1
  (`newplay/pads.js --nogo`, the slider alone): walls a lap 7.67 (worst
  16.33) to 3.67 (worst 9), a star in 12 to 20 of 20, score 425 to 711,
  hard hits a lap 3.67 to 1.33; holding GO as well (`pads.js` as it
  was): 8.67 (worst 22.67) to 7 (worst 9.67), a star in 10 to 19 of 20;
  no put backs on either. Keys on Easy, 10 strangers (`turn2/page.js`):
  8.33 (worst 14) to 4.33 (worst 8), a star in 8 to 9. In Node, the
  slider alone, three laps: the starter 9.5 (worst 21.67) to 1.33
  (worst 5.33), the paid cars 7.3 to 8 down to 2.3 to 4.3 (worst 14.33,
  the drift build fully upgraded), a lap 19.9 to 18.1 s; holding GO 12.5
  to 7.83. The park, six strangers, two minutes (`park2/room.js
  --query turn=2`): the outer wall met 80 times to 8 holding GO, 31 to 3
  on the slider alone; every wall 119 to 65 and 71 to 41. A slide held
  on BRAKE lasts as long to 0.01 s in 16 cases; a full turn on GO loses
  at most 1.46 m/s (bar 1.5; `turn/speed.js --extra`). **What it does
  not fix, and what got worse:** a player who also holds GO gets only
  the grip (7 walls a lap, not 2); the remaining walls on the slider
  alone are slides started at the cruise, which run wide until the
  drift's own scrub has them at 24 m/s (strangers who slide as often as
  after the prompt: 4.3 a lap in Node); on the slider alone the car
  tops out at 117 km/h, so the park's speed trap and gates need GO; the
  scripted slide player meets 6 walls in three laps against 3. **The
  conflict with "it should only slow when I hit brake":** the old bar of
  2 walls a lap was met only by pinning a held turn to 19 to 27 m/s
  (1 a lap in Node); a gentle scrub of 4 to 14 m/s^2 buys little (7 to
  11 a lap), and the grip alone needs four times the tyres' own and
  corners entered at 55 m/s to reach 2. Probes: `turn2/walls.js`
  (Node), `turn2/page.js` (the page, both sides), `turn2/sim.js`
  (shared); `newplay/pads.js` and `park2/room.js` take `--nogo` and
  `--query`. Not pushed: the reviewer merges.
- 6 December 2026, evening, after the author's own play, two fixes, the
  default.
  (1) **The guided goals ask for what they say** ("I had done very
  little and definitely hadn't completed 4 challenges but I got
  something like a '4/4 go to career arch to race' message"). Steering
  alone at speed starts a scoring slide, so the slide goal and the donut
  goal were done for a player who had not found BRAKE, and "4/4" read as
  four done. Now both count only a slide with BRAKE held, begun after
  the goal showed (the donut's for 0.8 s within 30 m), and the readout
  says GOAL 1 OF 4 · and the goal, wrapping clear of the map (on a phone
  on its side goal 4's line had run under the map and the list button;
  `park2/goalfit.js`, four sizes). `game/test/park2/guideintent.js`: scripted strangers
  who never touch BRAKE reached goal 2 or 3 in 3 of 4 runs before, now
  none past 1; those who slide with BRAKE all get the slide goal
  (known answer: a220c22 fails both). `park2/guide.js` drives all four.
  (2) **The keyboard is GO and BRAKE**, as on the phone (the baseline
  section above): W or Up drives, the car rolls when it is let go, SPACE
  brakes, slides with steering and reverses a stopped car. A new
  keyboard player is prompted "Hold W to drive" (it waits until then),
  and the title's hint names the keys (it had shown the phone's words on
  a desktop). `game/test/newplay/keys.js` (known answer: `?keys=1`, a
  steer press and the car drives off by itself). **The probes' harness
  asks for `keys=1`** unless a probe names it. Not changed: gamepads
  (still Easy, the car driving itself), and `?turn=2`'s cruise, which a
  keyboard no longer reaches (it holds the throttle only when the car
  does).
- 7 December 2026, **an iPhone's Safari**, after a play tester on an
  iPhone, on its side with Safari's bars and tab bar showing ("so much
  stuff on the screen lol dunno where to look"); most phone players will
  be on an iPhone. Three findings, all the default.
  (1) **Safari's `vh` is the height with its bars hidden**, so every vh
  cap was too big there: BRAKE stood over the map. Every vh in
  `index.html` now has a `dvh` twin after it (browsers without `dvh`
  keep the vh).
  (2) **A very short screen** (on its side, under 340 px tall; Safari
  left him about 290): the map is hidden, the park's readout smaller,
  the slider no taller than a quarter of the screen.
  (3) **Safari gives a page no full screen**, so the button was hidden
  there. It now shows on an iPhone's Safari (`navigator.standalone`
  false, `homeScreenHelp` in `ui/fullscreen.js`), pulses on its side as
  on Android, and pressed it shows how: Share, Add to Home Screen, open
  it from there (the page already says `apple-mobile-web-app-capable`,
  so it opens without Safari's bars). It stops pulsing once read; the
  one line after 20 s says to tap it. Opened from the Home Screen there
  is no button. **The Home Screen game keeps its own progress** (an
  iPhone keeps a Home Screen web app's storage apart from Safari's), and
  the card says so. `game/test/start/iphone.js` plays Safari in Chromium
  (no Fullscreen API, `standalone` false) at 852x290 and from the Home
  Screen at 852x393 (known answer: with the Fullscreen API the button
  never shows the help). Not measured: a real iPhone, its notch's
  safe area on its side, and the title at 290 px tall, which scrolls to
  reach its lower buttons as it did before.
- 7 December 2026, 09:50, **every player's progress wiped a fourth time**
  (`RESET.GEN` '2026-12-07a'), by the author's word, so the iPhone play
  tester meets the iPhone build from a first visit.
- 7 December 2026, **the iPhone in Safari** (`briefs/IPHONE.md`; numbers
  in `review/iphone/fit.json`, pictures in `review/iphone/shots/`).
  **The rule: on a touch screen nothing sits over the car or the road
  ahead of it.** The clear region is derived from the game's own camera
  at each size: the car's box, and the ground the car can reach in
  1.5 s at 30 m/s on any line down to a 34 m circle, 2 m either side.
  The road starts at 0.38 to 0.43 of the height on a phone on its side
  and 0.45 upright; on an iPhone on its side in Safari the car reaches
  the bottom edge, so nothing fits under it. Messages live in the band
  above the road, behind `#hud.dock` (`ui/hud.js`, `pointer: coarse`;
  a desktop is as it was): the task at the top left (the park's goal
  and readout; a run's lap, clock and a race's place), the score in the
  middle (the total, the next star, a race's points pill, **the live
  number, which left the car's roof for a line under the total**), and
  **one place for what comes and goes** (the callouts, a race's first
  line, the best shape line), one at a time: top right on a very short
  screen, under the score where the map has the right, beside the turn
  icon upright. A callout's words wait while either line is up. The
  countdown's heading and missions go at GO on a phone (were 2.5 s
  more). The slider and pedals are 20 px from the edges (Safari's back
  and forward swipes; a touch on them calls `preventDefault` on
  `touchstart`), and on its side the slider ends short of the car
  (264 to 270 px on an iPhone 15 to 17 Pro, was 300 and 25 to 31 px
  into the car; 300 still at 844 px with no inset). No map at 374 px
  tall or less, or 700 px wide or less (was 340: at 341 it came back
  into the road). No text under 12 px. The results show every button
  without scrolling, at 1280x720 too. The sizes are from web sources
  read the same day (`game/test/iphone/sizes.js`): the iPhone 17 Pro
  in Safari on its side with its tab bar is 874x292, insets 62 left
  and right and 20 below. **`game/test/iphone/fit.js` is the measure**:
  28 sizes (an iPhone from the SE to the Pro Max both ways, in Safari
  and from the Home Screen; 1280x720, 800x450, 844x390, 390x844), 31
  stages each, with the insets really set
  (`Emulation.setSafeAreaInsetsOverride`, as Chromium makes no
  `env(safe-area-inset-*)` of its own): 0 findings, against 855 in the
  clear region, 279 overlaps, 26 outside the screen or safe area, 1,624
  small texts, 750 controls in the edge swipes and 42 results faults on
  the build before (known answer: 1caeaf5 at 874x292 and 852x310,
  caught). Reported and not judged: the count and GO over the grid, and
  a desktop's number, place and key prompts by the car.
  `baseline/handling.js` passes unchanged; `park/same.js`,
  `start/boot.js`, `start/iphone.js`, `start/orient.js`,
  `newplay/runfit.js`, `park2/goalfit.js`, `park2/guide.js`,
  `ready/sizes.js` and `journey/tenminutes.js` pass; `park2/hudfit.js`
  fails as on main (844x390 under `?clean=1`).
  **`clean/firstminute.js`'s callout band now starts at 0.38 of the
  height** (was 0.2): a phone's callouts sit above the measured road,
  not at the bottom. Not measured, as nothing here is a real iPhone:
  the sizes themselves (Safari on its side without the tab bar is in
  no source and is bracketed), San Francisco's letter widths (every
  wrap depends on them, and the tightest fits have under 10 px to
  spare), whether the edge swipes are really stopped, iOS 26's
  floating bottom bar upright, the shorter slider under a thumb, and
  the title at 290 px tall, which still scrolls. Open for the author:
  the live number under the total on phones (back by the car is `dock`
  in `ui/hud.js`, and the rule then fails), and whether a desktop
  should follow the same rule.
- 7 December 2026, **the stunt park 681 by 640 m** (`PARK2.BOUNDS`; was
  553 by 378), by the author's word after he crashed at the speed trap
  ("there's not enough runway beyond the arch ... very little downside
  to adding plenty of space around the playground so new players can
  really just free play"). 150 m of open floor beyond the outermost
  thing on the west, east and south, and 320 m past the trap's line to
  the north: the loan needs 264 m from the trap's gold (225 km/h) and
  294 m from 250 km/h to stop on BRAKE with a second to react, and the
  old north wall was 159 m past the line (`game/test/park2/runout.js`,
  in Node; known answer: the bounds before fail). Every place, cone, the
  start and the arch where they stood. Six scripted strangers, two
  minutes each (`park2/room.js`, whose known answer is now the park of 6
  December): the outer wall 30 times against 124, worst stranger 12
  against 53. Cost (`park2/cost.js`, low tier, WebGL 2): draw calls as
  before, the game's work within 10 per cent, triangles 219,000 against
  148,000 (the floor's bay lines over twice the area; the GPU's own time
  not measured). The corner map draws the places about a fifth smaller.
  Rerun, passing: `park2/layout.js`, `baseline/handling.js`,
  `park2/map.js`, `beacon.js`, `exit.js`, `guide.js`, `guideintent.js`,
  `shipped.js` (its width moved to 681), `park/same.js`,
  `start/boot.js`.
- 7 December 2026, evening, after the author's play on his phone, two
  fixes. (1) **The full screen nudge is unmissable**: a pale yellow
  pulse on a pale button was "almost impossible to notice" against the
  dusk sky, so the nudged button is solid yellow with a dark icon and a
  dark outline, beating to 1.2 times, with a yellow ring thrown out each
  second (`#fs.nudge` in `index.html`; under reduced motion, still).
  (2) **The park's guided steps open on what they are for**: "why is
  there a message about a goal presented to the new player immediately
  without any context at all?". Each visit opens for 3.5 s on LEARN TO
  DRIFT IN 4 QUICK STEPS / THEN YOUR FIRST RACE (on a return, LEARN TO
  DRIFT: STEP n OF 4), never before the last step, which says NOW RACE
  itself; the steps count while it shows (`LOOP.PARK.GUIDE.INTRO`). The
  readout says STEP n OF 4, not GOAL (`GUIDE.WORD`). `park2/guide.js`
  reads the intro, then step 1 with its arrow. Rerun, passing:
  `park2/goalfit.js`, `clean/firstminute.js`, `journey/tenminutes.js`,
  `iphone/fit.js` (its 568x270 race countdown overlap came once and not
  in two reruns), `start/orient.js`, `start/iphone.js`, `start/boot.js`.
  **`park2/guideintent.js` is flaky**: on the same code its wandering
  stranger 206 reached the slide step in 1 run of 4 (the bar wants every
  stranger who slides with BRAKE to); its other checks pass.
- 7 December 2026, 17:45, **every player's progress wiped a fifth time**
  (`RESET.GEN` '2026-12-07b'), and from now on at the end of every
  update, by the author's word (the rule near the top of this file).
- 7 December 2026, evening, **the barriers banded red and white**, from
  Justin on his iPhone ("the walls are a bit hard to see ... they blend
  in pretty easy") and the author's "make them much more obvious". Every
  barrier but a clipping zone's (still orange, as it means something)
  is painted in bands of red and white, one 2 m segment each, on every
  kind (concrete, tyres and fence; the tyres had been nearly the road's
  own grey), in place of the cover look's panels (`VENUE_DRAW.BANDS` in
  `env/venue.js`; only with the look, so `?look=1` is as it was,
  `look/switch.js` passes). The white is held under the edge line
  (`visuals/probes.js readability` passes). Measured mid slide on career
  tracks 1 to 6 at 844x390, low tier (`game/test/walls/seen.js`, each
  frame drawn with and without the barriers; `review/walls/`): the
  pattern inside a barrier (delta E between barrier pixels 6 px apart)
  went from 2.1 to 18.7 to 6.1 to 28 (15.4 to 23.1 on track 1, 3.2 to
  15.1 at dawn); against what is behind, better on three tracks and a
  little worse on two (track 1 median 20.1 to 17.5; dawn 18.1 to 14.7,
  the white against a pale sky). Not changed: the barriers' height (1 m;
  taller would show from further but can hide the road past the inside
  of a corner) and the park's outer tyre wall. `spectacle/night.js`
  fails as before (5 of 8 moments both tiers on the old barriers; 6 and
  5 with the bands). `park/same.js` passes. Every player's progress
  wiped (`RESET.GEN` '2026-12-07c').
- 7 December 2026, evening, by the author's word after he played both:
  (1) **the turn is the default driving** ("?turn=2 is definitely an
  improvement and we should make that the default driving dynamic"):
  `src/turn.js` is on unless `?turn=1`, the game before it to the bit
  (`turn2/page.js`); **the driving baseline now includes it**
  (`baseline/handling.js` builds every car with the turn's grip and
  snapshots its cruise; rewritten with `--write`, 51 numbers moved, the
  known answer still caught). Ghosts are the turn's revisions (the
  starter 1005, paid cars 1105), so older ones are kept and not raced.
  **The probes' harness asks for `turn=1`** unless a probe names it.
  `cars2/shipped.js` now expects the turn's revisions. Reset
  `'2026-12-07d'`.
  (2) **The stunt park's places spread** ("all of the different
  activities in the stunt park spread out much more and also spread out
  more evenly"): an even grid 200 m between neighbours
  (`PARK2.SPREAD`): the start and the first gate at the south middle; a
  middle row of the narrow gate, the donut pillar (dead ahead, beyond
  the first gate) and the figure eight; a far row of the long wall, the
  big loop and the cone line; the speed trap on its own runway out east;
  the arch 70 m west of the start as before. The park is 949 by 773 m
  (was 681 by 640), 150 m of open floor beyond the outermost thing and
  320 m past the trap's line (`park2/runout.js`). `PARK` keeps its own
  places for `?park=1`, to the byte (`park2/layout.js`, which now also
  checks no two places are within 150 m: the closest are 200). The
  ground's lettering at the start now follows the start
  (`PRACTISE.z0`). Six strangers, two minutes each (`park2/room.js`,
  whose known answer is now `?park=1`): the outer wall 12 times against
  84, worst 5 against 24. Cost (`park2/cost.js`, low tier): draw calls
  x1.04 to x1.07, work within 10 per cent, triangles 272,000 (the
  floor's bay lines). Probes moved to the new places: `park2/exit.js`
  and `journey/tenminutes.js` read the arch from the ground,
  `park2/shipped.js` 949 m. Rerun, passing: `park2/shipped.js`,
  `exit.js`, `beacon.js`, `guide.js`, `goalfit.js`, `map.js`,
  `speed.js`, `donut.js`, `journey/tenminutes.js`,
  `clean/firstminute.js`, `park/same.js`. Reset `'2026-12-07e'`.
- 8 December 2026, **the game by keys on a desktop**, by the author's
  word after a laptop play ("we're currently forcing the player to
  switch from using keys to using their mouse ... make it all key-based
  more like regular PC gaming and then make it subtly clear to the
  players which keys do what ... a pulsing nudge to make the game
  fullscreen as soon as it loads"). (1) **The menus by keyboard**
  (`KEYNAV` in `ui/padnav.js`, the pad's ring and moves): the arrows or
  W A S D move the ring, ENTER or SPACE presses, ESC or BACKSPACE goes
  back; on a fine pointer the ring shows on each menu's main button from
  the start, until the mouse is used, and any key brings it back; a text
  field keeps its keys. On the results ENTER and SPACE press the ring's
  button and R still goes again. (2) **ESC goes to the title** from a
  run or the park, over a first run's key prompts too (a pad's back
  button still skips those). In full screen the browser keeps ESC and
  the game never hears it, so leaving full screen in a run or the park
  by any way but the game's own button or F also goes to the title; the
  Keyboard Lock API would hand ESC over, but Chrome asks the player's
  permission for it since version 130 (developer.chrome.com, read the
  same day), so it is not used. (3) **F toggles full screen**, anywhere.
  (4) **Key caps** on a desktop only: the title's last line (arrows
  choose, ENTER go, ESC menu, F full screen), F on the title's full
  screen button, ESC on every menu's back arrow, ESC and F on the HUD's
  exit and full screen buttons (`kbd`, `::before` chips in
  `index.html`). (5) **The full screen button pulses on a desktop from
  the first frame** until the game is full screen, the title's and the
  HUD's (`#fs.nudge`, `.fsbtn.nudge`). `game/test/desktop/keys.js`:
  the title from an empty save by keyboard.press alone at 1280x720: the
  ring, the keys line and the pulse; the arrows and W A S D; ENTER on
  STUNT PARK and ESC back; ENTER on CAREER into a run with its pulse and
  key caps; F asks for full screen; ESC to the title; a mouse click
  drops the ring and a key brings it back (known answer: a touch screen
  gets none of it). `start/orient.js`'s known answer now expects a
  desktop's own pulse; `iphone/fit.js` reads the arch from the ground.
  Rerun, passing: `ready/pad.js`, `ready/sizes.js`, `start/boot.js`,
  `newplay/keys.js`, `ready/keys.js`, `journey/tenminutes.js`,
  `play13/check.js`, `first15/page.js`, `iphone/fit.js`,
  `start/orient.js`. Reset `'2026-12-08a'`.
- 8 December 2026, **the menus** (`briefs/MENUS.md`, on the branch
  `crazygames-menus`; pictures in `review/menus/before/` and `after/`),
  after the author's desktop play: the menus were the last thing that
  looked like a web page. Every menu (the title, the career, the
  rivals, the garage, the stunt park's list, the Track Lab, the results
  of a run and of a race) is one layout now, taken from the layout ideas
  in his photographs and nothing else of that game: **a dark panel down
  the left with plain rows**, mixed case, a line icon of this game's own
  before each word (`ICONS` in `ui/screens.js`, in `ASSETS.md`), a short
  value at the row's right; **one bar behind the chosen row**, whatever
  the device (it is `ui/padnav.js`'s focus: keys, a pad, a mouse moving
  over a row, a Tab key's focus; a touch never shows it); **the game's
  world on the right** (the title's live car, kept clear of the panel by
  `titleLand`; the showroom's car in the garage, now on the right with
  the panel on the left; the Lab's plan); **a detail panel** there for
  the chosen row (a title row's words, HOW TO PLAY's controls; a track's
  chapter, laps, stars, best and missions; a rival's car large, how he
  drives, track, laps, car, prize and what earns him; a challenge's
  place, what to do and its three levels; the garage's car name, words
  and new numbers, power, top speed and weight; the results' breakdown);
  **tabs** for the career's three chapters and the garage's six
  sections, stepped by Q and E or a pad's LB and RB (and tapped); and
  **a key legend** at the bottom right naming what the screen takes
  (SELECT ENTER, CHAPTER or SECTION Q E, BACK ESC, AGAIN R, FULL SCREEN
  F; on a pad A, B, LB, RB), nothing on touch, by `#screens[data-dev]`
  which padnav keeps. It replaces the title's keys line and the back
  arrows' ESC chips of 8 December. Rivals and the park's ten challenges
  are not tabs: six names in ladder order read as a ladder with the next
  to earn in sight, and the park is one list. Upright on a phone the
  panel is the bottom half (rows 48 px), the detail a short panel above
  it, the world above that; the title's six ways in go in two columns
  there and on a phone on its side, where the wordmark sits beside the
  lockup. The bar is the wordmark's amber, not a light bar: ink on it
  11 to 1, the bar on the panel 11.5 to 1, and it keeps the game's own
  colours. Headings are tall condensed capitals from the systems' own
  condensed faces (`--cond` in `index.html`; nothing fetched), falling
  back to the system's bold; `game/test/menus/fonts.js` says the sandbox
  draws DejaVu Sans Condensed, 102 per cent as wide as the rows' face,
  so it is not narrower here; what a phone, a Mac, Windows or a
  Chromebook draw was not measured. Locked rivals have a row
  (`rival-info`, does nothing) so their detail is reachable; the career
  opens on the current chapter and the next track short of three stars
  (`careerTab`, `career-tab`). `game/test/menus/check.js` opens all nine
  menus at all 28 sizes of `iphone/sizes.js` (insets set) and checks
  that nothing scrolls to reach a control (the title, the rivals and the
  results never scroll; a long list scrolls in its own box), nothing
  overlaps, no text under 12 px, every control reached by the arrows and
  by a pad's d-pad, rows 48 px upright and controls 44 px on touch, and
  the legend: shown on a keyboard and a pad with the keys the screen
  really takes (ESC, Q and E, LB and RB each tried), not on touch. All
  252 views pass; known answer: f4721cc fails 45 of 45 views at five
  sizes (`review/menus/check-f4721cc.json`). Probes changed for the new
  screens: `desktop/keys.js` reads the legend and moves along the
  options' row; `play13/check.js` reads Tolvo's note from his detail.
  The driving, the score and the saves are untouched
  (`baseline/handling.js` and `park/same.js` pass). Rerun, passing:
  `start/boot.js`, `desktop/keys.js`, `ready/pad.js`, `ready/sizes.js`,
  `journey/tenminutes.js`, `iphone/fit.js` (all 28 sizes, its results
  stage included), `play13/check.js`, `first15/page.js`,
  `first15/nextcar.js`, `retention/heading.js`, and of `garage/`
  `layout.js`, `controls.js` (whose Enter on a Tab-focused button had
  pressed the ring's button since the keys of 8 December), `buy.js`,
  `wearing.js`, `looks.js showroom`; not rerun, as they draw the world
  and not the menus: `looks.js race`, `readable.js`, `adapt.js`. `RESET.GEN` is
  '2026-12-08b', changed by the reviewer at the merge under the 7
  December rule (the build session's tools refused it). At the review:
  a screen's title keeps its whole word and the tally beside it wraps
  (at 844x390 the career's header read "CAR..."), and GO AGAIN's
  shortfall wraps rather than being cut ("200 more point...");
  `menus/check.js` reran, 252 of 252.
  Known on the commit before too: `garage/saves.js`'s old save check.
  Not done: a backdrop per career track (a track takes up to 521 ms to
  build, not cheap on every highlight), so the career and the rivals
  show the title's ground behind and a rival's car in his detail. Open
  for the author: the look on his phone and desktop, the condensed face
  each draws, whether the title's two columns on a phone on its side
  read as a list, and the amber bar against a light one.
- 8 December 2026, evening, **every menu row is a tile**, by the
  author's word after he played the menus ("make sure the menu items
  take up the available space and look more like buttons - there isn't
  clear distinction between each option yet ... lots of black space,
  especially on landscape on mobile"). Each row in a panel has a lighter
  ground, a fine edge, rounded corners and a gap from the next; the
  chosen row is still the one amber bar, a rival's colour stripe and the
  primary's amber edge stay. The title's ways in fill the panel between
  the wordmark and the options (rows of at least 44 px, 58 px upright,
  the list at most 600 px tall on a large desktop), each tile its word
  over its value with a larger icon, so "Starter coupe" no longer cuts;
  the options are four tiles across the panel on a phone. Styles only,
  last in `index.html`'s sheet (`TILES`). `menus/check.js` 252 of 252
  (it caught the title scrolling by 2 px on an iPhone SE on its side in
  Safari, 568x270; the gap there is 4 px); `ready/sizes.js`,
  `desktop/keys.js`, `ready/pad.js`, `start/boot.js`, `iphone/fit.js`
  and `baseline/handling.js` pass. Every player's progress wiped
  (`RESET.GEN` '2026-12-08c').
- 8 December 2026, evening, after the author's long play on a desktop
  ("it's great"), four fixes, all the default.
  (1) **ESC stays the game's in full screen**: ESC out of the garage
  had also left full screen. Where the browser has the Keyboard Lock
  API (Chrome, Edge, Opera), the game's own full screen now locks ESC
  to the game (`lockEscape` in `ui/fullscreen.js`): ESC goes back or
  to the title as it does out of full screen, and the player leaves
  full screen by holding ESC for two seconds, as the browser says.
  The 8 December note above that Chrome asks permission for it was
  wrong: Chrome planned a prompt from version 131 and did not launch it
  (developer.chrome.com/blog/keyboard-lock-pointer-lock-permission,
  updated 17 March 2026, read 8 December 2026). Firefox and Safari have
  no lock, and ESC there still leaves full screen as before.
  `desktop/keys.js` checks the lock (known answer: c20c974, no lock).
  (2) **The next car, after a race and on the title**: he beat Kestrow
  with the coins for the hatch and saw no nudge. A race's results now
  carry the way to the garage a run's do (the next car up the ladder
  once the coins cover it, `shop` in `finishBattle`; a lost race's
  `garageTip` says it instead), and the title's Garage tile carries a
  pulsing NEW CAR and opens the garage on that car with BUY live
  (`newCar` in `titleInfo`). `first15/nextcar.js` cases H to J (known
  answer: c20c974 fails H and I).
  (3) **The wall ride is easier** ("far too difficult"): a scrape no
  longer ends it, only the slide ending does, and the slide may flicker
  for 0.8 s (`WALL_GRACE`; the park's 0.35 `GRACE` before); the lane is
  9 m from the wall (was 6) with its painted edge moved out to match;
  bronze, silver and gold are 10, 25 and 50 m (were 15, 40 and 90).
  (4) **The slalom is easier and marked** ("too difficult and poorly
  marked"): the dashed line straight through the cones, which read as a
  line to drive along, is gone; glowing arrows on the floor weave
  through the cones, each passed on the side its ticks show, with a
  wave running along them the way to go (`SLALOM_PATH` in
  `env/park.js`, built as the way out's arrows are); the beam says
  FOLLOW THE ARROWS. It is judged whether or not a drift chain is alive
  (it had asked for a slide every 1.5 s as well as the weave); the
  count starts again when a cone is knocked or the car is 40 m from the
  cone line (`SLALOM_AWAY`). Levels as before, 3, 5 and 7.
  Measured in the park before the spread (`park/challenges.js`, the
  scripted hands, which link slides a thumb cannot, so this shows the
  judge and the count made again agree, not what a person finds hard):
  the wall ride 475 m against 387 under the old rule in five laps, the
  slalom 6 in the starter both ways. `park/challenges.js known` now
  says a scrape does not end the wall ride. `park2/challenges.js`'s
  lines were drawn for the park before the spread of 7 December and no
  longer reach its places (donut, eight, wall and slalom all 0 on main
  too): out of date, not fixed. Passing: `baseline/handling.js`,
  `park/same.js`, `desktop/keys.js`, `menus/check.js`, `iphone/fit.js`,
  `ready/sizes.js`, `ready/pad.js`, `start/boot.js`, `park2/guide.js`,
  `park2/exit.js`, `journey/tenminutes.js`, `first15/nextcar.js`,
  `park2/cues.js` (a new view of the slalom). Every player's progress
  wiped (`RESET.GEN` '2026-12-08d').
- 8 December 2026, night, three more, all the default.
  (1) **The music 20 per cent louder and the engine 20 per cent
  quieter**, by the author's word: `SOUND.MUSIC` 0.384 (was 0.32), and
  the engine family `ENGINE` 0.2, `ENGINE_REV` 0.104, `LOAD` 0.2,
  `LAUNCH` 0.264 and the starter `START` 0.32 (were 0.25, 0.13, 0.25,
  0.33 and 0.4). Levels as gains, so each is about 1.6 dB up or 1.9 dB
  down. Not heard here.
  (2) **The best shape line never covers the countdown's card**, found
  in the author's promotion work: on a phone held upright "turn your
  phone and go full screen" sat over the first mission ("Drive a clean
  lap") on the card before a race. The line now waits while the card
  is on the screen (`cardUp` in `ui/hud.js`), and a line already up
  when a card comes goes at once and is said once the card has gone.
  `start/orient.js` case 4 (known answer: 4972fa7 covers the card for
  65 of 180 frames and keeps the line over a new card).
  (3) **The stunt park's outer wall is banded red and white**, in 2 m
  bands as the career's barriers are (`EDGE_BAND`, `VENUE_DRAW.BANDS`),
  both faces and the top, by his word: the dark tyre wall was still not
  clear. The long wall stays orange (it means the wall ride). Pictures
  `review/park2/cues/844x390-edge-*.png` (`park2/cues.js`, a new view
  of the west wall). Passing: `baseline/handling.js`, `park/same.js`,
  `start/boot.js`, `start/orient.js`, `clean/firstminute.js`,
  `newplay/runfit.js`, `iphone/fit.js`, `park2/guide.js`,
  `park2/cues.js`, `journey/tenminutes.js`. Every player's progress
  wiped (`RESET.GEN` '2026-12-08e').
- 9 December 2026, **the daily drift's track is tight, varied and
  checked** (`src/tracks/daily.js`), by the author's word after a test
  on his phone: the daily's "race tracks with long wide corners are
  virtually unplayable with a drifting car ... The daily tracks should
  be tight and varied and fun". The daily had asked the generator for
  its plain racing mix: over a year of days from 9 December, 40 days
  had no drift corner at all (radius at most 42 m, turning at least 85
  degrees, as `stars/slot.js` counts them), 202 a corner wider than
  60 m, and 9 December itself was a 702 m circuit of sweepers. Now each
  day draws one of three drift mixes (`DAILY.MIXES`: tight, switchback,
  hairpins; no sweepers or long multi apex corners) and a difficulty
  from 0.45 to 0.75, both from its seed, and its track must pass
  `DAILY.BAR`: at least 4 drift corners on a circuit and 3 on a sprint,
  none wider than 60 m, no straight over 120 m; a day whose track fails
  tries the next candidate seed drawn from it, up to 30
  (`dailyTrack`, used by `trackFor` for a spec with `pick: 'daily'`).
  It follows from the date alone, so everyone gets the same track on
  the same day. `test/daily/tight.js`, a year in Node: every day passes
  (drift corners worst 3, median 5; widest 60 m; longest straight
  120 m), a median of 2 candidates and at worst 23, the slowest day
  306 ms to generate here; the plain mix fails 310 of 365 (known
  answer). `test/daily/drive.js`, 30 days in Node with the chapters
  round's scripted drivers: every new daily finished by both, one with
  a respawn by the drifter (Dec 20) as one of the old ones had; drift
  points a second 6.9 against 6.3; the careful driver, who never
  slides, earns fewer stars (0.77 against 1.0), as a drift test should
  ask. Plans: `review/daily/plans.png`.
  **The scenery never stands inside a barrier** (`placeScenery` in
  `env/scenery.js`): on tight courses folded back on themselves a box's
  corner could reach inside a barrier on 7 of 60 new dailies (the
  placer keeps a circle clear); anything whose footprint does is now
  dropped, which changes nothing on a course where nothing does
  (`look/switch.js` passes with the daily's pick off; with it on, its
  title frame differs because the probes' title drives the daily under
  `?first=1`). `play15/check.js` now reads the wall ride's numbers of 8
  December. Passing: `baseline/handling.js`, `park/same.js`,
  `start/boot.js`, `newplay/runfit.js`, `play15/check.js`,
  `first15/page.js`, `journey/tenminutes.js`. `iphone/fit.js` fails at
  956x330 in 2 of 3 runs on a race's countdown ("total over vs"), and in
  1 of 3 on the live build before this change: the flaky countdown
  overlap, not from it. Every player's progress wiped (`RESET.GEN`
  '2026-12-09a').
- 9 December 2026, **the nudges give up** (`src/ui/nudge.js`), by the
  author's word: "we also need to cater to players who don't actually
  want to rotate their phones or go fullscreen on desktop or mobile. If
  we nudge them indefinitely we're only going to annoy them". The full
  screen button's pulse (in the HUD and on the title) and the turn icon
  share one allowance a visit, `NUDGE_LIMIT.SECONDS` 12, counted only
  while one is on the screen; then the pulse stops and the turn icon
  goes. The one line still comes once a visit at 20 s, as he asked on 6
  December. A visit that spent its allowance without the player going
  full screen or turning the phone counts as declined; after
  `NUDGE_LIMIT.VISITS` 3 declined visits the device is asked nothing
  more (no pulse, no turn icon, no line). Going full screen or turning
  the phone clears the count (`driftfever.cg.nudge`, wiped with every
  reset like the rest). `game/test/start/nudges.js`: a phone on its
  side, upright, a desktop's title and the run after, a device that has
  declined three times, and F clearing the count (known answer:
  20ca63d fails all five). Passing: `start/orient.js`,
  `desktop/keys.js`, `start/iphone.js`, `start/boot.js`,
  `clean/firstminute.js`, `menus/check.js`, `journey/tenminutes.js`,
  `baseline/handling.js`. Every player's progress wiped (`RESET.GEN`
  '2026-12-09b').
- 9 December 2026, morning, **a phone's nudges in order**, after the
  author's test: the turn icon "doesn't appear for long enough. Make it
  appear until the end of the 'for the best experience' message", and a
  player who keeps the phone upright should still be nudged to go full
  screen, "immediately after the 'for the best experience' message
  finishes" (`nudge` in `ui/hud.js`, `nudgeFinish` in `ui/nudge.js`).
  Held upright: the turn icon from the start until the one line (20 s,
  for 6 s) has gone; then, if still upright, the full screen button
  pulses for `NUDGE_LIMIT.SECONDS` 12. On its side: the full screen
  button pulses until the line has gone. Then nothing more that visit,
  and the visit counts as declined unless the player went full screen
  or turned the phone (three declined and the device is asked nothing,
  as before). A desktop is as it was (12 s of pulse a visit).
  `start/nudges.js` cases 1 and 2 rewritten (known answer: 2524597
  drops the turn icon before the line and never pulses upright).
  Passing: `start/orient.js`, `start/iphone.js`, `clean/firstminute.js`,
  `newplay/runfit.js`, `start/boot.js`, `desktop/keys.js`,
  `journey/tenminutes.js`. `iphone/fit.js` fails only on a race's
  countdown ("total over vs", at 874x352 and 852x393 this run), the
  flaky overlap seen on the builds before. Every player's progress
  wiped (`RESET.GEN` '2026-12-09c').
- 10 December 2026, **the slalom made easier again**, after the author
  still could not complete it by hand. Measured first, in Node, with a
  steady follower driving the park's loan through the cones at held
  speeds (`game/test/park2/slalom.js`): with seven cones 30 m apart and
  a knocked cone starting the count again, gold was possible only up
  to 22 m/s (79 km/h), and the loan runs far faster; above that every
  weave clipped cones and went back to the start. Now, in the park twice
  the size: six cones 50 m apart (`PARK2.SPREAD.SLALOM`), levels 2, 4
  and 6 (`LOOP.PARK.TARGETS.slalom`); a knocked cone no longer sets the
  count back, but the car's middle must pass at least 1.5 m beside a
  cone for it to count (`SLALOM_BESIDE`, so driving straight down the
  line counts nothing); the arrows weave 4 m either side (a 63 m radius
  at their tightest); and EASE OFF: 100 KM/H is painted on the cone line
  before the arrows, with the challenge's text saying the same. The
  steady hand now reaches gold up to 30 m/s (108 km/h), a hand a fifth
  of a second late up to 26 m/s (94 km/h), and straight down the line
  counts 0 (the probe's bar; known answer: the slalom of 9 December
  reaches gold only to 22 m/s). The old park (`?park=1`) keeps its
  seven cones 30 m apart, with the new levels and rules.
  `park/challenges.js known` now says a knocked cone does not set the
  count back; the probes' own counter (`park/count.js`) follows the new
  rules. Passing: `park2/layout.js`, `park2/map.js`, `park2/guide.js`,
  `park2/shipped.js`, `park2/cues.js`, `park/same.js`,
  `baseline/handling.js`, `play15/check.js`, `menus/check.js`,
  `journey/tenminutes.js`. Every player's progress wiped (`RESET.GEN`
  '2026-12-10a').
- 11 December 2026, **the stunt park, live** (`briefs/PARK-LIVE.md`, on
  the branch `crazygames-live`, never pushed; probes in
  `game/test/live/`, results in `review/live/`). Built to the brief, not
  yet deployed. With rooms open, entering the park (first visit, the
  menu, a return, or a friend's `?live=CODE` link, which lands in the park
  from any save) joins a room with space; every phone still drives its own
  car exactly as before. **The room** (the root's `worker/index.js`,
  `LiveRoom`, one SQLite-backed Durable Object class, WebSocket
  Hibernation) relays and never simulates: 11 a room, 20 rooms at most,
  each with a fixed four letter code (`live/protocol.js` `roomCode`), an
  incoming message over 64 bytes or over 30 in a second closes its socket,
  malformed input is dropped, horns, reactions and name changes are
  spaced, blocked names are made generated again there. **The phone**
  (`live/client.js`, shared with the probes' Node players): a 17 byte
  pose (centimetres, 1/256 of a turn, speed, slide angle, steer, flags,
  its own clock) about ten a second while moving and someone else is
  here, one every 2 s standing still, nothing but a ping every 20 s alone;
  others drawn about 120 ms in the past (100 plus what their jitter asks,
  at most 250), carried on for 0.3 s past their newest pose; after a drop
  (every push restarts every room) it reconnects by itself to the same
  room within seconds, the cars standing meanwhile, and nobody is said to
  have left or joined for it unless they are not back within 12 s.
  **What a player sees** (`live/ui.js`, `render/others.js`): the count as
  a second line inside the park's list button ("3 here"; the button's
  label says "3 in the park": under it there was no room, measured);
  "Kira joined" and "Kira left" through the callouts' one place; each other
  car in its own model, paint, wheels and glow, with marks while it
  slides, smoke and tail-light trails from effect kits lent to the nearest
  sliding cars (one on the low tier, two on the high), drawn plain past
  45 m (no wheels, underglow or shadow) and not at all past 260 m; a name
  tag over it, faded from 35 m to gone at 110 m, that mutes the player for
  the visit when pressed (horn and reactions hidden, tag dimmed and
  struck through), as the list's row does; a dot on the corner map in its
  paint; a puff and a whoosh when two cars pass through each other. HORN
  (H) and six reactions (keys 1 to 6: Nice drift!, Follow me!, Race you!,
  LOL, GG and a fire) show only with someone else here, above the pedals;
  the horn throws a ring from the car and is heard louder the closer (to
  140 m); a reaction is a bubble over the car for 2 s. Sliding within a
  few metres of a sliding car counts the drift up to 1.6 times (the race's
  own `scoring/tandem.js` on the other car's drawn pose) and says TANDEM!.
  The park's list has the name to type (2 to 16 letters, numbers and
  spaces; a generated "Amber Fox 27" the first time; blocked words,
  `live/blocked.js`, give a generated one on the phone and in the room;
  kept on the device in `driftfever.cg.live.name`), INVITE A FRIEND (copies
  `?live=CODE`) and who is in the park. **Live runs only on the web build
  at driftfever.com or where `?live=` asks** (`?live=on` for a local
  server, `?live=off` to stop it); CrazyGames' package never makes it.
  Solo is always the fallback and says nothing: rooms shut, full,
  unreachable or the device offline. **The probes' own server answers
  `/live/health` as the Worker does with rooms shut, and
  `LIVE_QUERY=live=on` runs any probe on the shared harness (and
  `start/boot.js`) with live on.**
  Measured (all passing): `live/room.js` 32 checks under `wrangler dev`
  (the 12th connection goes to the next room, or is refused with one room
  allowed; 65 bytes closes 4009, 31 in a second 4008, 30 does not; spaced
  horns and reactions; blocked names); `live/together.js` 34 in the page
  (joined and left, names, mute, horn and reactions both ways and spaced,
  tandem, pass through, a room restart); `live/off.js` 15 (shut, full,
  unreachable, offline, `?live=off`: one health request at most, nothing
  shown, no error); `live/invite.js` 7; `live/drawn.js`, the drawn car
  against the sender's true path through a delay proxy (`live/proxy.js`)
  at 20, 150 and 300 ms round trip each way with jitter: 99th percentile
  0.038, 0.039 and 0.036 m, worst 0.047, 0.049 and 0.10 m, so within the
  metre at every link; how far behind the true car it is drawn, median
  3.0, 6.2 and 10.1 m (the cost of drawing in the past over two links);
  `live/session.js`: ten scripted players 8.8 messages a second each (the
  scripted loan never stops, so an upper bound), 150 bytes a second, 80
  received; still among others 0.5; alone 0.05; a room restart back in
  3.4 s of its process being stopped, with nothing said. **Cost** (Cloudflare's Durable Objects pricing,
  read 11 December 2026: incoming messages bill 20 to a request, outgoing
  free, duration on 128 MB while a room is awake): about 1,600 requests a
  player-hour, and at worst 461 GB-s for every hour a room holds two or
  more (a room with poses arriving never sleeps; alone it does). Free plan:
  100,000 requests and 13,000 GB-s a day, so about 63 player-hours a day
  or 28 room-hours a day, whichever comes first, shared with Raywake on
  the same account. Workers Paid: 1 million requests and 400,000 GB-s a
  month included, about 628 player-hours and 868 room-hours, then about
  US$0.24 a thousand player-hours and US$5.76 a thousand room-hours.
  `live/frame.js` on the low tier: ten near cars add 166 to 186 draw calls
  over three runs (on 102 alone), about 61,000 to 65,000 triangles and
  under 0.25 ms of the game's own work a frame; ten far cars add 52. `iphone/fit.js` with live on, a new stage showing the
  count, horn, reactions open and a joined callout: 223 of 224 at all 28
  sizes, the one the race countdown's flaky "total over vs" at 667x325.
  `menus/check.js` with live on: 252 of 252. The regressions the brief
  names pass both plain and with live on: `park/same.js`,
  `park2/guide.js`, `start/boot.js`, `journey/tenminutes.js`,
  `clean/firstminute.js`; and `baseline/handling.js` unchanged.
  Not measured here: real phones (the GPU's cost of the extra draw calls,
  the tags and bubbles under a thumb, the horn and whoosh by ear, the fire
  emoji's font), real networks (mobile carriers, Wi-Fi to 4G, a phone put
  away), Cloudflare itself (where room-0 is placed: the first visitor
  decides, and a room placed far away adds its distance to everyone's
  round trip; whether the billed duration matches the worst case), and
  real people. **Open for the author:** in the shipped park everyone
  drives the loaned drift build (newplay.js CLEAN), so every other car is
  the same amber car and only the tags tell them apart; the count reads
  "3 here" rather than "3 in the park". `RESET.GEN` is for the reviewer at
  the merge.
- 11 December 2026, 22:30 Sydney, by the author in Cloudflare's
  dashboard: **the rooms are open** (`ROOMS_OPEN` `true`, Production
  only; still the free plan, Workers Paid to come before the game is
  shared widely) and **builds for non-production branches are off**, so
  the 6 December entry's "a push to any branch deploys driftfever.com"
  no longer holds; briefs still keep their branches local. Checked on
  driftfever.com the same minute: `/live/health` reads `open:true`, and
  two WebSocket clients joined room BTGH, the second seeing the first
  and the first told of the second.
- 11 December 2026, evening, by the author's word: **each player in the
  park, live, has their own colour.** Everyone drives the same loaned
  car, so each car is painted by its seat in the room
  (`LIVE_COLOURS`, `liveColour` in `live/ui.js`): the room gives each
  joiner the lowest number not in use, 1 to 11, so no two cars in a room
  share a colour at any moment and every phone paints a player the same
  colour, the player's own car too (`scene.setCarPaint`, from
  `livePark.ownHex` in `main.js`). Seat 1 is the loan's amber, so a
  player alone looks as before; then cyan, magenta, lime, flame, white,
  violet, blue, mint, pink and tangerine. The colour also marks the map
  dot, a stripe under the name tag and a dot in the park's list. The
  look's own paint is no longer drawn in the park. No Worker or protocol
  change. A reconnect (every push) can move a player to another seat
  and colour. `game/test/live/colours.js`, 12 checks (known answer: the
  bots send flame in their look, which the old drawing showed);
  `live/room.js` 32 of 32; `RESET.GEN` '2026-12-11b'.
- 12 December 2026, after the author's play on his phone held upright:
  **the park's readout never runs past the screen.** The purpose line
  ("WIN STUNTS FOR COINS / THE CAREER ARCH STARTS THE RACING") kept
  `#park`'s `white-space: nowrap` upright, so its second line ran off
  the right edge (at 412x915, letters to 481 px). Now the purpose's two
  lines wrap inside the readout's width, and so does a guided step's
  opening second line ("THEN YOUR FIRST RACE", which left its box at
  320 px wide); a step's metres keep their unit with a no-break space
  (`ui/hud.js`), CSS at the end of `index.html`'s style.
  `game/test/park2/readoutfit.js`: the shipped park at 26 sizes, 320 to
  1920 wide, both ways round, touch and not, every letter of the
  readout's every state (four steps, the purpose, a level won) inside
  the screen and its box (known answer: the build before, 44fe85a,
  fails 412x915's purpose, as he saw it). `RESET.GEN` '2026-12-12a'.
- 12 December 2026, 05:40 Sydney, after the author's test with two
  tabs on his phone ("the emoji and horn buttons don't work"): **HORN
  and the reactions take a thumb.** The slider and pedals' layer
  (`#pads`, the whole screen, so a thumb can slide onto a pedal) lay
  over the live bar and took every tap; the bar now stands above it
  (`#livebar` z-index 3), taking touches only on its buttons, so the
  pedals and slider keep theirs. `game/test/live/buttons.js`: real
  touches at 412x915 and 915x412 with a player in the room, 18 checks
  (known answer: 51b2591 fails all 12 of the buttons' checks).
  `live/colours.js` now expects the seat actually let go (two joining at
  once may take 2 and 3 either way round). `live/together.js` 34,
  `live/colours.js` 12. `RESET.GEN` '2026-12-12b'.
- 12 December 2026, morning, by the author's word after his two tab
  test: (1) **each seat has a real horn.** The synthesised horn "doesn't
  sound real"; he chose five Pixabay recordings (ASSETS.md), cut to
  0.8 to 1.8 s, faded and loudness matched, 24 kHz mono WAV, 284 KB in
  all (`game/assets/audio/horn-1.wav` to `horn-5.wav`, `SOUND.HORNS`).
  A player's horn is his seat's (seat 1 horn-1, round again after five),
  his own press and others hearing it alike (`sound.horn(seat, level)`,
  `live/ui.js`), so a horn says who it is as the colour does. They are
  fetched after the other recordings; until they arrive, or if one
  fails, that seat keeps the synthesised horn. `game/test/live/horns.js`
  (11 checks; known answer: before they arrive no recording starts).
  (2) **On a phone held upright the six reactions open just above the
  reactions button**, two by three, the map stepping aside while they
  show (they sat across the top, 664 px from the button; now 163 at
  412x915). `live/buttons.js` checks the farthest within 200 px, all on
  screen and over nothing else (known answer: 44ec7bb, 664 px).
  `RESET.GEN` '2026-12-12c'.
- 12 December 2026, later the same morning: **the upright reactions
  are one column straight up from their button**, not two by three,
  because `iphone/fit.js` with `LIVE_QUERY=live=on` found the two by
  three over the car's roof at seven upright sizes (a control may stand
  beside the car, never on it). Six of 44 px under 700 px tall would
  reach the list button, so there they are 40 px with 2 px gaps, and
  under 600 px tall (Safari's bars on a small iPhone) there is no room
  for a column and they are two by three, 12 px clear of the car. Fit
  rerun at 375x547, 393x659, 375x667, 402x714, 390x844 and 440x956: no
  finding but the race countdown's known "total" flake. `live/buttons.js`
  now judges the picker by its gap to the button (within 16 px; the
  build before put it 664 px away). `RESET.GEN` '2026-12-12d'.
- 12 December 2026, 07:00 Sydney, by the author's word ("not all just
  happy happy love joy"): (1) **four taunts** join the reactions, ten in
  all (`REACTIONS` in `live/protocol.js`, which the Worker reads): Too
  slow!, Skill issue, Is that all? and a yawn, cheeky and never cruel
  for a room that may hold teenagers; keys 1 to 9 and 0. The picker is
  two rows of five, or upright two narrow columns of five (58 px) above
  the button, clear of the car's right side, and under 600 px tall five
  across, two deep, clear of its roof; the map steps aside while it
  shows. A phone still on the build before shows nothing for a taunt
  (it reads only six). (2) **No ring round a car when its horn
  sounds.** (3) **A player's horns go in turn**, from his seat's
  (`U.hornN` for his own, `U.hornsOf` for each other's, counted as they
  arrive and started afresh when a seat is let go), so a phone that
  joined after someone's first horn hears his in another order, which
  costs nothing in a protocol that stays as it was.
  `live/buttons.js` 24 checks (the horns in turn; no ring; the ten at
  the button), `live/together.js` turned round for the ring and key 0,
  `live/room.js` 32. `RESET.GEN` '2026-12-12e'.
- 12 December 2026, the taunts' review: **the Worker relayed only the
  first six reactions** (`type < MSG.REACT + 6` in `worker/index.js`),
  so a taunt reached nobody; it now reads `REACTIONS.length`, caught by
  `live/together.js`'s new key 0 check (a Node pair confirmed it).
  `live/room.js`'s out of range byte is now past the list (32 of 32).
  The ten's layout, fitted by `iphone/fit.js` with live on at 13 sizes
  (every short phone on its side, upright from 375x547 to 440x956, and
  800x450): on a short phone on its side one row of ten across the band
  under the top row, the readout and the next star's line stepping
  aside while it shows (two rows met HORN); upright two columns of 52 px
  (58 met the car's side at 390 wide); on a taller screen on its side
  and with a mouse three columns above the buttons (five met the car).
  Also from that run: the purpose line's wider room (this morning's
  wrap fix) is upright only, as on its side with a mouse it met the map
  at 800x450; `readoutfit.js` passes at 800x450 to 1920x1080.
- 14 December 2026, **Simplified Chinese** (`briefs/CHINESE.md`, on the
  branch `crazygames-chinese`, never pushed; `review/zh/REPORT.md`), by
  the author's word: the best response to the promotional clips is on
  Bilibili. The whole game in Simplified Chinese for a browser that asks
  for it (the browser's first language starting `zh`; the build asked
  for any entry, and the reviewer narrowed it at the merge so an English
  phone that also lists Chinese stays English), else English as before. A tile on the title's bottom row reads 中文 in English and EN
  in Chinese and switches **at once, without a reload** (the title drawn
  again, every piece built once told through `onLang`, the title's
  ground built afresh so the sponsors' boards change); `?lang=zh` and
  `?lang=en` choose too, for links in Bilibili descriptions. The choice
  is `driftfever.cg.lang`, and **the global reset keeps it**
  (`RESET.KEEP` in `src/reset.js`). Merged with `RESET.GEN`
  '2026-12-14a': everyone's progress wiped again, the language kept. One table: `src/i18n/en.js` and `zh.js`, 594
  keys each, the glossary at the top of `zh.js`; `t(key, vars)` in
  `src/i18n/index.js`. Tables of things (challenges, cars, paints,
  wheels, glow, smoke, tracks, chapters, rivals' styles, the park's steps
  and painted words) keep their ids and numbers where they were and their
  words became getters (`worded`), so whatever reads `c.name`, the
  probes included, gets the chosen language. **Not touched**: physics,
  scoring, saves, ghosts, rivals, the live protocol and the Worker; the
  scorers' English callouts are said in Chinese only where shown
  (`sayCallout`), reactions travel as numbers and each phone says them
  in its own language. No font is fetched: canvases fall back to the
  phone's own CJK face. Stays English on purpose: names (rivals, live
  players, Drift Fever, SnapHit), GG, VS, km/h, key caps, the build
  label, room and track codes, and the CrazyGames package's own line.
  **Live player names stay Latin letters**; Chinese names need a
  protocol change, a Chinese blocked word list and the Worker's tests,
  proposed and not built. New probes in `game/test/zh/`: `coverage.js`
  (every visible text node through every reachable state at 390x844 and
  1280x720: 0 English texts in Chinese; the same walk in English 719,
  the known answer), `keys.js`, `switch.js` (11 checks; known answer: the
  reset before this round wipes the choice), `world.js` (36 world lines,
  none squeezed more than the English it replaces). `LANG_QUERY=lang=zh`
  runs any probe on the shared harness in Chinese; `menus/check.js` and
  `ready/sizes.js` now count Chinese characters as letters (they saw
  only Latin ones, so their small text check passed Chinese for the
  wrong reason); `iphone/fit.js` says its own test lines in the page's
  language and measures a build before the table with `--ref`.
  Fit numbers in the report. Seen on the way, on main too: with live on,
  the reactions' picker meets the speed, R and the list button at
  852x393, 874x402 and 956x440 (Safari from the Home Screen), in English
  as in Chinese.
- 18 December 2026, **Spanish** (`briefs/SPANISH.md`, on the local
  branch `crazygames-spanish`, never pushed; `review/es/REPORT.md`), by
  the author's word: "I want to go ahead with the Spanish language
  option now". The whole game in neutral Latin American Spanish (`tú`,
  auto, derrape) for a browser whose **first** language starts `es`;
  `zh` Chinese, anything else English as before. **The title's language
  tile is now a choice of three**: it shows the language in use (EN, ES,
  中文) and a press turns the bottom row, in its own space, into English,
  Español and 中文, each in its own words; one press chooses, by touch,
  mouse, keys or a pad (the ring lands on the language in use), at once
  without a reload. `?lang=es` chooses too; the choice is the same
  `driftfever.cg.lang` the reset keeps. `<html lang="es">`. One table
  more, `src/i18n/es.js`, 595 keys (one new in all three, `lab.drive`)
  with its glossary at the top
  (Parque and Taller where room is short, duelo for a rival's race, aro
  for the park's gates and portal for the career arch, GAS and FRENO on
  the pedals). Every fit was won by shorter wording but one: the Lab's
  code row has closer spacing under `html[lang="es"]`, no smaller type. English changed only in the tile (it read 中文,
  the other language; now EN, and its detail names the three) and
  Chinese the same. Not touched: physics, scoring, saves, ghosts,
  rivals, the live protocol and the Worker. Merged with `RESET.GEN`
  '2026-12-19a': everyone's progress wiped again, the language kept. Stays as it is:
  names, GG, VS, km/h, numbers in the game's own formatting (1,580),
  key caps, the build label, room and track codes, and **live player
  names, still A to Z** (accents and ñ need the protocol, the Worker's
  checks, UTF-8 lengths against the 64 byte limit and an accent folding
  blocked word list: proposed, not built). New probes in
  `game/test/es/`: `coverage.js` (the Chinese walk, now `zh/walk.js`,
  with `?lang=es` and `?lang=en`: a Spanish text the same as the
  English one in the same state and place, or holding an English word,
  is a finding; 0, against 709 for the English walk read as Spanish),
  `keys.js`, `switch.js` (24 checks; known answer: the module at
  18e7810 sends `es-MX` to English), `world.js` (no world line squeezed
  past its English), `shots.js` (the HUD and the choice).
  `LANG_QUERY=lang=es` runs any probe in Spanish. `menus/check.js` now
  reports lines cut short with an ellipsis (not judged; English cuts
  some by design), and `park2/goalfit.js` counts its failures again (the
  count had sat inside a comment since the Chinese round). Known on main
  and seen again: with live on, the reactions' picker at 852x393,
  874x402, 956x440 and 844x390, and the race countdown's "total" flake.
  Cost: es.js 10.5 KB gzipped, fetched by every player. **Nobody who
  speaks Spanish has checked the wording**; the report lists the lines
  least sure of.
- 19 December 2026, **the phone fit** (`briefs/PHONE-FIT.md`, on the
  local branch `crazygames-fit`, never pushed; `review/phonefit/REPORT.md`,
  pictures before and after there), by the author's word for new
  players on phones. (1) **The reactions picker on a taller phone on its
  side** (375 to 500 px tall, over 700 wide: 852x393, 874x402, 956x440,
  844x390) is one row of ten straight over HORN and the reactions
  button, 8 px above them, in the band between the top row and the car
  (three by two had reached up over the speed, R and the list button,
  in every language); each reaction as wide as its longest word and at
  least 44 px, words never broken; the readout, the next star's line
  and the best shape line step aside while it shows. `iphone/fit.js`
  with live on passes there in all three languages and in full (28
  sizes, English); `live/buttons.js` 24 (gap 8 px; the farthest
  reaction is now 467 px from the button at 915x412, the cost of a
  row). New `game/test/phonefit/picker.js` (the picture; words inside
  their buttons, none broken; known answer f5f06f0's equal tenths break
  ¡Sígueme!). (2) **The results, every line**: new
  `game/test/phonefit/results.js` measures every text line of a race's
  and a career run's results inside the screen and safe area and not
  cut by its box, at the 28 sizes. On 06e02c7 far more was cut than the
  small iPhone's table: BEST MARGIN, CLEAN 0 OF 12 and BEST CHAIN at
  their thirds on nearly every phone on its side and at 800x450, more
  in Spanish and upright. Now the labels wrap, the panel on a phone on
  its side is as wide as the room allows up to 280 px with the table's
  row names wrapping, on touch it runs down to the safe area (no key
  legend to keep room for), the labels' spacing is tighter under 375 px
  tall, and the shop line wraps rather than lose its price. 168 of 168
  in each of three languages (known answer: 06e02c7 caught in all
  three). `iphone/fit.js`'s own known answer (1caeaf5) needs a history
  deeper than a shallow worktree has. Two more on the same branch, by
  the author's word through the reviewer. (3) **The title on an iPhone
  on its side does not scroll, and did not on 06e02c7**: the 7 December
  line "the title at 290 px tall, which still scrolls" was overtaken by
  the menus round the next day. New `game/test/phonefit/title.js` adds
  the safe area, 852x290, a first visit's title and the language choice
  open to what `menus/check.js` judged: all clean at 29 sizes in three
  languages, and 0 faults on 06e02c7, so no failing known answer exists
  (its own, `--try`, a too tall wordmark, is caught). Seen and left: at
  568x270 the title's two columns cut RACE, NEW CAR and some names
  short. (4) **The race countdown's "total over vs" was not a flake of
  layout but a stale animation**: the run before ended by banking a
  chain, whose number flew to the total; `hud.reset` took the number
  away but its animation still finished and popped the new race's
  total about half a second in (24 of 24 races), and the probe's
  sample sometimes fell in the 0.38 s pop (2 of 24; one reached 2 px
  into the points pill). `hud.reset` now cancels the flight (0 pops in
  24), and `iphone/fit.js` measures the total settled. Merged with
  `RESET.GEN` '2026-12-19b': everyone's progress wiped again.
- 22 December 2026, **round 1 of the market assessment's plan: keep
  players and start seeing them** (`claude/MARKET-ASSESSMENT.md` in the
  project; the author's "Yes I agree to all of it"). (1) The wipes have
  ended and `?fresh=1` is the tester's (the section near the top;
  `start/reset.js`, checks 5 and 6). (2) **Anonymous counts**
  (`game/src/count/`: `events.js` is the one list, read by the game and
  the Worker; `count.js` gathers and posts): visits (new, the same day,
  the day after, the week, later), a device's first drift, long drift,
  run, finish and star, that star inside two minutes, runs begun and
  finished by kind, and 1, 3 and 10 minutes on the page. Sent with the
  kind of device and the game's language and nothing else. The device
  remembers the day it first came, the day it last came and which firsts
  it has given (`driftfever.cg.count`); none of that is sent. Counted
  only on driftfever.com: never on the preview, a localhost, the
  CrazyGames package, under automation, or on a tester's device. The
  Worker's side is in the root `CLAUDE.md`; the numbers are at
  driftfever.com/live/stats. `game/test/count/count.js` (23 checks, the
  real Worker under `wrangler dev`). `events.js` is imported by the
  Worker, so a change to it changes the Worker.
- 22 December 2026, **round 2 of the same plan: a sharper first
  minute** (the five rounds are at the top of `ROADMAP.md`).
  (1) **One hook, one number.** A first visit's park opens on HOW LONG
  CAN YOU HOLD A DRIFT? and has three steps, not four
  (`LOOP.PARK.GUIDE`, `parkGuide`): drift for a second with BRAKE; hold
  one for three, its seconds counting live in the readout, on past three
  to the drift's end and then said (YOU HELD IT FOR 4.2 S; no count past
  `HOLD_MAX`); then race. Until the race step they have the readout to
  themselves: a medal won in the middle of the hold is paid and does not
  cover it. (2) **The race is one press away**: on the last step the
  readout is a button (touch or click, Enter on a keyboard), and the
  arch still works. The gate and donut pillar steps are gone.
  (3) **Rookie's four circuits run two laps** (`CAREER`'s `laps`,
  `careerLaps`; not the daily, the Lab, Pro, Legend or the races), and
  track 1's stars ask 200, 600 and 1,050 (`FIRST.STARS`). The scripted
  strangers' first run takes 43 s (65 before) and wins a star in 10 of 10
  (8 of 10 before). (4) **The title** says Career and Stunt park alone
  until a star is won or anything else has been used, then all six; the
  main button is Career until every Rookie track has been driven, then
  the daily. (5) **Saves**: `park.course` replaces `park.guide`, carried
  over; bests and ghosts made over three laps on the four shortened
  tracks are set aside whole under `driftfever.cg.laps3`, not deleted,
  and everything else stays (`start/laps2save.js`). `RESET.GEN`
  untouched. Probes: `park2/guide.js` rewritten, new
  `start/firstlook.js` (pictures at four sizes in three languages) and
  `start/laps2save.js`; `iphone/fit.js` draws the hook, the seconds and
  the button. Known: two of the six scripted wanderers in
  `park2/guideintent.js` never hold BRAKE and steer for a second, as
  before the round.
- 23 December 2026, **upright is a way to play, not a mistake to
  correct**, by the author's word ("My own personal way to play was
  always portrait"). This ends the turn to landscape of 6 December.
  (1) **Nothing asks a player to turn the phone**: the turn icon and
  the line are gone in every language. Upright the full screen button
  pulses for 12 s, 20 s in, and no words are said; on its side it is as
  it was (`ui/hud.js`, `ui/nudge.js`; `start/orient.js`,
  `start/nudges.js`). (2) **The camera leans into the corner, upright
  only** (a sixth of it since 31 December: he could not play it; and the
  pedals of (3) resized the same day)
  (`TUNE.CAMERA.LOOK` `LEAD_*`, `camera/chase.js`, `roadAhead`
  in `main.js`): towards the road 1.2 s ahead, part of the way round the
  car and part past it, capped so the car stays whole on the screen;
  never in the park, on its side or facing back. `FOV_PORTRAIT` 78 (was
  74). Drawn only: the physics never sees it. Measured on all 24 tracks
  (`upright/sight.js`): under a second of road in sight in 6 to 12% of
  frames near a corner (46% before at 390x844, 11% on its side). (3) **The controls**: BRAKE stands
  on GO at the right edge, about the same area as before, and the slider
  takes the rest of the width (224 px at 412, was 181), so a thumb has a
  third more travel and finer steering; HORN and the reactions sit side
  by side over BRAKE. On its side nothing moved. (4) New upright work is
  looked at upright first: `iphone/fit.js` at its eleven upright sizes,
  `upright/page.js` (real touches; `--tracks` drives all 24) and
  `upright/shots.js` for pictures. Not seen on a real phone.
- 23 December 2026, **round 3, competition** (`src/board/`; the root
  `CLAUDE.md` has the Worker's rules). A finished daily or career run
  posts itself; the results say where it stands (#12 of 80), offer the
  run just above to race, and SHARE (the phone's share sheet, else
  copied) with a link, `/?race=<id>`, that opens on that run's challenge.
  The title has a Leaderboard tile once the first star is won: TODAY, or
  a career track by the arrows, the best ten and the player's own, each
  pressed to race it. In such a race their car is the ghost and the line
  under the total is the points between the two at that moment of the
  run ("124 behind Solar Fox 61"). Races with the computer rivals, the
  Lab and the park have no board. A career run by a link needs its track
  open; a day's run needs its day. POST MY SCORES off keeps every run on
  the device. Off everywhere but driftfever.com (`board/client.js`
  `BOARD_ON`; probes set `window.__boardTest`, and `BOARD_FAKE=1` gives
  the fit probes a full board). `path` recording only reads the car: the
  driving baseline is untouched.
  Also: **the countdown stands under the mission card** on an upright
  phone, wherever the card ends (`placeCount` in `ui/hud.js`; the
  author's Pixel showed the card over the 1), and `iphone/fit.js` now
  fails when they meet.
- 23 December 2026, **the results rebuilt round one next step**, by the
  author's word after playing round 3 ("it's a cramped screen and the
  next tap the player should tap isn't obvious at all"). (1) **One solid
  amber button is the next step**, the same height in the same place
  whatever ended (`acts` in `ui/screens.js`): a star won goes on to the
  next track when that one has no star yet (or this run opened it, or
  won all three); otherwise GO AGAIN, saying how far short the next star
  was; a race won goes to the next rival, else the career; a race lost
  is the REMATCH, or the garage when the coins fix it. At most three
  small buttons stand under it. Never two solid buttons, never the next
  step in the small row. (2) **The finished car stands in the clear**:
  the panel is a shade that fades up, not a box, and the camera slides
  and draws back until the car is in the part left free (`room` in
  `camera/director.js`; drawn only). (3) The three stars are a bar that
  fills towards the next. (4) **The breakdown is behind DETAILS** on a
  phone, both ways up, and beside it all on a desktop. (5) `fitResults`
  drops the least important line where there is no room; a new rival
  and what the coins buy both show only where the car keeps its room.
  (6) The ring starts on the next step after every run (`shut` in
  `ui/padnav.js`; it had stayed on the button that began the run).
  `game/test/results/check.js` is the measure (eight endings of
  `cases.js` at 28 sizes, each with DETAILS open, and the choices
  themselves), `shots.js` the pictures. A new line on the results goes
  into `cases.js` first. Not seen on a real phone.
- 23 December 2026, later: **every menu's next step wears the solid
  bar on a touch screen** (the author: "checked all the others to make
  sure they don't have the same issues?"; they had). A keyboard and a
  pad show it by the ring; a phone has no ring, and showed a thin edge
  or nothing. One rule in `index.html` (THE NEXT STEP ON EVERY MENU):
  with no ring up, `.primary`, or the `def` row of the career and the
  rivals, is solid amber, and only that. The career opens on its first
  open track with no star, as the results do (it was the first short of
  three), scrolled into sight. The garage's button for the chosen car is
  NEXT TRACK, not a way back to the title, and a car the coins cover
  says BUY. Upright, the title's NEW CAR tag shows (it was cut to
  "Garage..."). A race's results put the career before a rival already
  beaten. `game/test/menus/look.js` takes the pictures; the five rarer
  race endings are in `results/cases.js`.
- 24 December 2026, **racing another person** (`src/versus/`,
  `briefs/VERSUS.md`, `review/versus/REPORT.md`; the root `CLAUDE.md`
  has the Worker's rules). A row on the title under the main one, from
  the first star, only where the rooms are open. Three ways in: a friend
  by a link (`/?vs=CODE`), a quick race, a call to everybody free. What
  binds a later change:
  - **The first across the line wins and nothing else counts.** No
    points on the screen; they are added up out of sight for the coins.
    By his word ("it'll only confuse and annoy them").
  - **Drifting must pay, for ordinary hands as well as good ones.** Two
    bars: `test/versus/boost.js` (scripted drivers who slide well,
    newcomers' walls, cheats) and `test/versus/people.js` (the same
    ordinary person, once only steering and once sliding too). As first
    built the mode passed the first and failed the second: sliding cost
    most people half a second to six a race. Boost is earned by the
    degrees of road a slide carries round (after the first 20), fires by
    itself on the straight, and a hard hit leaves three quarters of it
    (`versus/boost.js`). A slide goes from 16 degrees at a light touch to
    40 at a full push, not the career's 30 to 46. The boost and the
    mode's one car (`VERSUS` in `tune.js`, `versus/car.js`) exist nowhere
    else: `baseline/handling.js` and `park/same.js` pass unchanged. Any
    change to the car, the boost or a track of the set: `search.js` (the
    scripted drivers' numbers), then `boost.js`, `people.js`,
    `rivals.js --write` and `--join`, and raise `VS.REV`.
  - **The set is career tracks 1, 3, 17, 19 and 23**, easiest first, and
    since 25 December 2026 **the players choose from it** (his word after
    he had raced; "Racing another person" in the root `CLAUDE.md` has who
    chooses when). One pick (`V.pick`, kept as `driftfever.cg.vstrack` by
    career number) is always the next race's: it is on the menu, the
    host's wait and the results, it begins on the first and easiest, and
    it moves on to the next as a race begins. All 24 are not offered:
    these five have passed the bar above, and another joins once it has.
    Track 9 went: its bends of 45 to 54 m are wider than a slide
    goes, and sliding there lost to steering with every number tried.
    Track 21 went too: it paid good hands and cost clumsy ones seven
    seconds (the independent test's own model).
  - **A mouse lying still chooses no button, on any menu**
    (`ui/padnav.js`): a screen rebuilt by a key puts a new row under it,
    the browser says it was entered, and ENTER pressed twice on the track
    made a race. Once a next race is asked for, its TRACK button stays in
    its place, dead: were it gone, the way out of the race would be under
    the thumb.
  - **The room alone says who won**; the phone shows what it said and
    never claims a win first. The other car is drawn where it is now
    (`versus/ahead.js`), not 100 ms ago as in the park, and place and
    gap come from progress on the shared clock.
  - **Against a person the car is stepped up to the race's clock**
    (`VERSUS.CATCH_UP` steps a frame at most), so a slow phone loses
    nothing it could have driven; every other run steps as it always
    has. Nothing from the network touches the player's car.
  - **A recorded run is called recorded, a rival a rival, everywhere.**
    Nothing says how many people are about.
  - **A new player by a link** goes straight to the race, and their next
    visit is still a newcomer's: `parkOnly` in `loop/save.js` does not
    count a race as having played. The save gains `versus`
    (added on the first race; `RESET.GEN` unchanged).
  - **One start is one run** (`V.begun` in `mode.js`). Whatever happens to
    the line, nobody is put back on the grid of a race they have driven;
    until 24 December 2026 a winner whose phone dropped out at the line
    was. Every way of being left standing that the independent test found
    is walked in `test/versus/deadends.js`: a new screen or a new answer
    from the room gets its way out there.
  - `mode.js` runs the mode, `main.js` only the frame. The probes set
    `window.__vsTest`; `fit.js` shows every screen without a server.
  - The frame loop asks for its next frame before it draws this one, so a
    fault costs a frame and not the game (a posted run with a car nobody
    has froze it). Posted runs are held to `garage/ids.js`.
  - **What is drawn is tested by looking at what is drawn.** Until the
    pictures of the second independent test a person's car was never on
    the screen, only its smoke, lights and name: one frame without a
    rival hid him in `render/scene.js` and only a change in his fade
    showed him again. Every probe had read where the car was.
    `test/versus/seen.js` asks whether it is drawn, on four screens.
  - **The camera** (`camera/director.js`, drawn only, every mode): over
    the count both cars are in the picture (`versus.beside()`), from
    further off on a screen held upright; and after the line it goes
    round the end of the car to the other side when the car slides up
    against the wall it would look through (`clear`).
  - **The camera behind the menus swings behind the car and inside the
    road** (`orbit` in `camera/chase.js`, 25 December 2026). It went all
    the way round, and for three eighths of every round it was in or
    beyond the start's gantry, its name back to front. On the race's
    cards the lens is shifted so that the car on the track just chosen
    stands where the card leaves the screen clear (`panelLand` in
    `main.js`). `test/camera/menu.js` holds both, on all 24 tracks.
  - Nothing nudges in a race of two (`hud.quiet`), the other's name is
    never over the count, and a computer rival is called one.
  Not seen on a real phone, a real network, or with two real people.
- 25 December 2026, **why new visitors never start a race**
  (`review/newvisitors/REPORT.md`, by the author's agreement of 24
  December). The counts split by device and language
  (`/live/stats?json=1` has both): desktop visitors go before their first
  drift, Chinese phone players at the three second hold, and whoever gets
  past the steps races. Four faults, fixed, each with a known answer:
  (1) **NOW HOLD IT counts the drift the player is in** (`parkGuide`):
  the drift that did the first step goes on being counted while DONE
  shows. It had wanted a new one and read 0.0 s for as long as an
  obedient player held on. `park2/guide.js` had always let go first, so
  it never saw it: **a probe of words on the screen does what the words
  say, to the letter, from a standstill** (checks 7 and 8).
  (2) **A keyboard's first step names W** (`guide.slide.keys`): HOLD
  SPACE AND STEER alone, from a standstill, drives the car backwards in
  circles.
  (3) **The wordmark is in `index.html` itself** (`#splash`), with a line
  moving under it after a second; `lifted()` in `main.js` takes it away.
  The game is 120 files, and the last of them used to draw it.
  (4) **A file that does not come** (`__lost` in `index.html`, the
  `onerror` of the one module script) loads the page again, twice,
  counted in the visit's `sessionStorage`, then says so with a button; a
  wait of 20 s is said too. Its words are in the page, as the tables are
  among the files waited for: a new language adds its three there.
  `start/wait.js` is the measure of (3) and (4).
  Chromium's own slow line emulation stalls now and then with this many
  files at once: a page stuck in a probe that uses it is the tool's
  doing (48 of 48 loads came without it, and 24 of 24 of the live site).
- 30 December 2026, **the one question on the results**
  (`src/feedback/`, the root `worker/feedback.js`; the rules on what is
  kept are in the root `CLAUDE.md`). By the author's word: people had
  begun to play and had nowhere in the game to say what they thought.
  - **When** (`ask.js`): from the third race a device has finished, on a
    run's or a rival's results; passed by, once more on the next; then,
    as after an answer or a skip, not for 30 days. Never after a race
    with a person or against a recorded run. A save from before counts.
    The site is asked first, during the race before it, whether it is
    listening, so nothing is asked that nobody would hear; a failed send
    is never shown. `main.js` fetches the file as a visit's first race
    begins: the first load pays nothing for it.
  - **Where** (`askHtml`, `askCard` and `fitResults` in `ui/screens.js`):
    between the score and the coins, away from the next step, **which it
    never moves by a pixel** (`results/check.js` holds it to that at
    every size, in each language). The shop, the rival's offer and the
    board's line give it their place that once. Where a short screen has
    no room for the answers, or a word of the language does not fit four
    across, it is one line that opens them over the score.
  - **The box for words is on since 31 December, by his word** (`TYPING`
    in the root `worker/feedback.js`); the site tells the game, so that
    one line is the switch. Each answer has its own follow-up question
    (`ask.m.*`), and the empty box says typing is optional (`ask.hint`).
    How the answers are read is in the root `CLAUDE.md`.
  - The box takes the typing at once by keys; on a phone it waits for a
    tap. ENTER sends, but not the ENTER that picks a Chinese word; ESC
    leaves the box, then the screen. A chip answers nothing during
    `RESULTS_LOCKOUT`, when thumbs are still on the pedals.
  - A new answer goes in `ANSWERS` and `ANSWER_NAMES` (`rules.js`) and in
    the three tables (`ask.a.*`, `ask.m.*`).
  Not seen on a real phone with its keyboard up: iOS and Chrome slide the
  page to show the box, as they do for the Lab's code and the park's name.
  Measured with the keyboard's height taken away: the question, the box
  and SEND, 98 px, stand above it together at every size but a 568 px
  phone on its side, and what was typed and where stays when the page is
  resized under it.
- 31 December 2026, **the upright camera and GO**, after the author
  played it upright on his phone. Two findings, and one of them was a
  fault of 23 December that its own test had passed.
  (1) **The lean into a corner is gentle** ("I find the corner camera
  movement really off-putting - it makes the gameplay very jerky and
  unnatural. I think we can keep the corner camera movement but need to
  greatly lessen it"). It was meant as a share of the angle to the road
  ahead with a limit; nearly every corner asked for more than the limit,
  so it was thrown from one end to the other, 22 degrees of picture each
  way, with the car pushed 14% of the width aside in 56% of all frames.
  Now (`LEAD_*` in `TUNE.CAMERA.LOOK`, `camera/chase.js`): up to 6
  degrees round the car, eased up to and never reached, in and out
  through two stages, and the car keeps its place. Half of all frames
  turn 2.8 degrees or less (was 16.8), at most 8 degrees a second (51),
  and the picture turns no more suddenly than with no lean (it was three
  times as sudden). `roadAhead` in `main.js` reads between two points of
  the centre line. **What it costs**: upright a player sees about half a
  second less road by a corner (1.8 s, was 2.4, at 412x785; 1.7 with no
  lean). Standing the camera further back, or a wider lens, wins back
  little for a smaller car, and was left. `upright/lean.js` holds all of
  it, and fails the camera he played on all four counts. **The lesson**:
  `upright/sight.js` had asked how fast the view turned and not how
  suddenly, nor where the car went. Measure what a player would feel.
  (2) **GO upright is a full pedal** ("too small and is placed too far
  down in the lower right side of the phone - it doesn't feel natural to
  have to move my thumb that far down the screen"). It had been treated
  as the spare pedal because steering drives; he holds it for full speed.
  At 412x785 it is 100 px tall (was 46), its middle 89 px up (was 37),
  level with the slider's, with BRAKE, 105 px (was 128), over it. The
  pair is in shares of the height (`--pedF`, `--pedG`, `--pedB`, `--pedT`
  on `body`, upright only) and ends at 68% of the way down: the car, in
  every slide, stays above 66%. A thumb in the gap between them presses
  the nearer, and one under GO presses GO (`PEDALS` in `input/pads.js`,
  apart from `PADS`, which the handling lock counts). HORN stands on
  `--pedT`. The slider, and everything on its side, are where they were.
  `upright/page.js` by real touches, all 24 tracks with `--tracks`.
  (3) Upright, HOW TO PLAY's prompts stand over the slider and what they
  speak of lights itself (`padcue`): the box had come down on BRAKE.
  (4) On a desktop a callout in the park stands under both lines of the
  goal: it lay across the second since the keyboard's first step grew one
  on 25 December. `iphone/fit.js` at 1280x720 had been failing on it.
  (5) **Settled**: he played it the same morning, "the issues are fixed"
  and it is "playing very well again". So this lean and these pedals are
  what upright is from here: a change to either needs his word.
- 1 January 2027, **what the first answers found**. Three taps in the game,
  two of them "Steering" (`claude/PLAYER-FEEDBACK.md` in the project has
  the investigation). He agreed to four fixes and asked that nobody's
  progress be reset. They went out one at a time. The first:
  (1) **A held slide lets go when it is steered the other way.** BRAKE with
  any steering held a slide of 30 degrees or more the way it was already
  going, so a player in a right hand slide who steered left with BRAKE
  still down went on round to the right at 44 degrees a second, on keys
  and on the slider, until he let one of them go. It is the one place
  found where the car did not do what the hand said. Now it answers in
  0.2 s, 0.31 s at the slowest, over 576 slides on 16 cars.
  What it must not touch, it does not, to the last digit: a tap of BRAKE,
  a light catch, steering into the slide, every rival (they tap it for
  0.1 to 0.34 s), Pro and the original. Nothing spins, and swinging from
  side to side earns no more than it did. What it costs: a player who
  keeps BRAKE down and steers the wrong way for a second now goes that
  way, where the hold used to carry him round.
  (2) **Nobody loses a ghost to it**, a best or a place on a board: an old
  ghost says by leaving `letgo` out that it was driven before, and
  replays as it was driven. `tools/keep.js` and `start/keep.js` are new
  with it ("Progress survives every update", above).
  (3) **SPACE, Shift, the arrows, ENTER and R work through an input
  method.** Chinese, Japanese and Korean typing can hand a key on as
  'Process', or a space twice as wide: W A S D were read by where they
  sit, and these by what they print, so they did nothing.
  `ready/keys.js`.
- 1 January 2027, the second of the four: **words**, in three languages.
  (1) **How a slide ends.** HOW TO PLAY's hold step, after its three
  seconds, says NOW LET GO TO STRAIGHTEN UP (`guide.letgo`). Nothing had
  said it, and the slide it teaches never ended by itself.
  (2) **W before a tight corner.** Track 1's first tight corner is 34 m
  round, and W held flat arrives at 150 km/h, where a held key turns 65 m:
  the car cannot make it, whatever the player does, and it reads as bad
  steering. So at a computer, a new player who has held W into the outside
  wall of one is told once a run, as he meets it, "Too fast to turn. Let go of
  W before a tight corner." (`liftTip` in `main.js`, `LOOP.LIFT_TIP`:
  three times on a device, and not once he has driven more than five
  career tracks; the key is named as his keyboard prints it). Not in
  a slide, not with BRAKE down, not against a person, never over HOW TO
  PLAY's own words. `newplay/lifttip.js`.
  (3) **The career counts its tracks to 24**: TRACK 2 OF 24, not "2 of 8"
  by chapter, in the heading, the list and the news after a run. A player
  on a phone had asked for more tracks after the second of 24. The daily's
  tile says "new every day" until it has been driven that day, and the
  Lab's "make your own" (`ti.dailyV`, `ti.labV`).
  (4) On a desktop the prompt line keeps clear of the map, and is timed.
  `retention/heading.js` is right again: it had looked for a line the
  results have not had since 24 December. `park2/goalfit.js` has the hold,
  the size 320x568 and today's turning.
- 1 January 2027, the third of the four: **after "Steering", what about
  it**. Five to tap where the eight answers stood (too slow, too twitchy,
  steers by itself, hard to hold a slide, something else), sent at once,
  then the box for a few words as before, under "Thanks! Anything to
  add?". The next step does not move and the skip is still one tap. Three
  languages; by keys and a pad the ring goes on to the reasons. What is
  kept, and how it is counted, is in the root `CLAUDE.md` ("The one
  question"); `/about/` and `llms.txt` say so. `feedback/rules.js`,
  `store.js`, `ask.js` (the game and the real Worker) and
  `results/check.js` at 28 sizes.
