# The new player: play first, a map, pedals

Branch `crazygames-new-player`. Brief: `briefs/NEW-PLAYER.md`. There are three switches, each on its own. Without them the game is `main`'s (measure 5). The probes are in `game/test/newplay/` and their numbers in `review/newplay/`.

## What was built

1. **Play first, `?start=park`.**
   - An empty save opens straight into the stunt park, driving, with no click. The car is the drift build (amber, tri-blades, violet glow, every upgrade), lent for the park (`NEWPLAY.LOAN` in `tune.js`).
   - Nothing about the loan reaches the save. The park's first tip says the car is on loan.
   - Leaving shows the title with "That drift build was on loan. Earn your own in the career." CAREER start here is the main button.
   - A save with anything in it (`untouched()` in `loop/save.js`) opens on the title as today.
   - **At the review, by the author's word: the loan drives on round 2's handling** (`NEWPLAY.LOAN.first`, `FIRST` layered over the car as on the starter). See measure 2.
2. **The corner map, `?map=1`** (`ui/map.js`).
   - A 2D canvas in the HUD, top right, left of the speed and restart. On a phone held upright it sits under SKIP.
   - The road or park outline is drawn once per ground. Each frame only the marks move: the player is a white arrow, a rival an orange dot, a ghost a blue dot, the next checkpoint a yellow bar.
   - North is up.
3. **Slider and pedals on touch, `?pads=2`** (`input/pads.js`).
   - A slider bottom left: the knob follows the thumb and springs back when let go.
   - GO and BRAKE / DRIFT bottom right. GO holds the throttle; BRAKE / DRIFT does what DRIFT / BRAKE does today.
   - They have their own profile (`NEWPLAY.PADS`), layered like `FIRST`. A part steer past 0.3 bleeds speed as a held button does (`PART_FROM`, `PART_CRUISE`, new physics terms that are 0 in `TUNE`). The slider steers on a curve of 1.6.
   - Prompts: GO, slide to steer, slide, brake. Ghosts are kept under `pads:` with their own revision.

## Measures

### 1. Play first (`newplay/start.js`): PASS

The same results with `?start=park` alone and with all three switches.

| | phone, real touches | desktop, real keys |
|---|---|---|
| first frame after boot | the park, loan car, no click | the same |
| title drawn on the way | never | never |
| driven | yes | yes |
| save in the park and after leaving | starter only, nothing bought | the same |
| leaving | title, loan line, CAREER first | the same |
| page opened again | title | title |

Known answer: `main` with `?start=park` opens on the title. Caught.

### 2. The loan for a newcomer (`newplay/loan.js`)

Ten scripted strangers in the park, first 3 minutes, median (worst). Touch and keys gave identical numbers, because every run is Easy and both give the physics the same input.

| | loan as briefed | starter (as shipped) | loan with round 2's handling |
|---|---|---|---|
| wall contacts | 11 (20) | 15 (28) | 11 (79) |
| hard hits | 7 (13) | 16 (27) | 12 (18) |
| spins | 0 (1) | 3 (8) | 3 (9) |
| put back on the road | **5 (10)** | 2 (3) | 1 (5) |
| seconds on a wall | **7 (12.6)** | 2.7 (4) | 1.9 (5.9) |
| mean speed, m/s | **10.6** | 16.3 | 14.2 |
| levels won | **2 (1)** | 4 (3) | 4 (1) |
| coins in 3 minutes | **160** (most 830) | 530 (830) | 530 (760) |

**The loan as briefed was worse for a newcomer than the starter.** It won half the levels and a third of the coins, was put back on the road more than twice as often, and was slower.

The cause is not the drift build. Round 2 fixed the starter only. On the buttons every paid car still has the old held button (capped near 46 km/h) and walls that stop it dead. Other cars as loans (`loan-other-cars.json`): the hatch, tourer and fastback fully upgraded, and the drift build with no upgrades, all won 2 or 3 levels and were put back 4 to 6 times.

**Decided at the review by the author: the loan gets round 2's handling** (right column). The reviewer reran it as shipped (`loan.js --only touch --cars loan,starter`, `loan-touch-loan-starter.json`): the same numbers to the last figure, no worse than the starter on contacts, spins, hard hits, put backs or levels. Its worst case on contacts (79, one stranger) is noted.

Coins: at most 830 in 3 minutes, against the light hatch's 2,500. **No cap is needed.**

Known answer: the loan built to spin (rear grip halved, spin guard off) reads worse, spins 0 to 2. Caught.

Sound: before the first tap a player hears **nothing**, because browsers only allow sound after a tap or key. The first one starts the engine and tyres (their recordings, 460 KB, are fetched then) and the music if it is on.

### 3. The map (`newplay/map.js`, `mapcost.js`): PASS

Checked at 390x844, 844x390, 800x450 and 1280x720, with touch, in five places: career track 1 with its ghost, the daily, a Lab track, the race with Kestrow, and the park. Checked once with the buttons and again with `?pads=2`: 85 of 85 checks pass each time.
- The map is there in every case.
- It covers no part of the score (sized for "88,888"), no HUD button and no touch control or pedal. It meets no other HUD text either.
- The road ahead (2 to 60 m) and the car are never under it.
- Read back from the picture, the arrow, the rival's dot and the ghost's dot are each within 5 px of where the map says that car is.

Known answer: the map moved over the score is caught at every size and in every mode, 20 of 20.

Cost on the low tier, in a run of track 1, against a bar of 0.25 ms a frame:

| | the map's own work a frame | whole frame, median, with / without the map |
|---|---|---|
| WebGL 2 | 0.038 ms | 1.7 / 1.1 ms |
| WebGPU | 0.139 ms | 2.9 / 2.8 ms |

The whole-frame figures are noisy in software. On both backends the map's arrow was read back within 0.7 px of the car. Known answer: half a millisecond added inside the map's update reads over the bar (0.53 and 0.61 ms). Caught.

### 4. The slider and pedals (`newplay/pads.js`): PASS, just

Ten strangers' first run of track 1 on a phone, median (worst).

| | buttons | slider and pedals | slider, no spring (known answer) |
|---|---|---|---|
| strangers with a star | 9 of 10 | **9 of 10** | 10 of 10 |
| three laps | 91.8 s (98.6) | 71.3 s (85.4) | 77.2 s (94.5) |
| score | 454 (371) | 636 (347) | 650 (409) |
| mean speed, m/s | 18.2 | 23.3 | 22.1 |
| wall contacts a lap | 2 (4.67) | **2 (6.67)** | 3.33 (4) |
| hard hits a lap | 1.67 (2.67) | 1.33 (3) | 2 (2.67) |
| put back on the road | 0 (1) | **0 (0)** | 0 (0) |
| spins | 2 (6) | 0 (1) | 1 (3) |
| crawling | 2.7 s (5.5) | 0.5 s (2.4) | 0.8 s (3.4) |
| camera cuts | 0 (3) | 0 (0) | 0 (3) |

Every bar is met, and exactly on the bar: a star for 9 of 10, 2 wall contacts a lap, 0 put backs. The worst stranger on the slider meets more walls (6.67 a lap) than the worst on the buttons (4.67). Laps are faster, scores higher and spins fewer.

How it got there:
- With no profile, the strangers ran at 24 m/s and met 2.67 walls a lap. A thumb is never quite at full lock, so the held button's speed bleed never came.
- The part-steer bleed alone brought it to 2.33 a lap (worst 12.7).
- The curve of 1.6 brought it to 2.

Known answer: the slider without its spring back reads worse on contacts (2 to 3.33) and time (71 to 77 s). Caught.

Ghosts (`newplay/ghosts.js`): PASS.
- A pedals run keeps its ghost under `pads:first:career:0` with `NEWPLAY.PADS.rev`.
- It replays to the bit and to the same score (488).
- Buttons' ghosts and pedals' ghosts never race each other, and every save key is kept.
- Known answer: with its revision changed, the pedals' ghost is not raced.

### 5. Nothing else changed: PASS

All against main 4156159; every known answer caught.
- `park/same.js`: 8 of 8.
- `controls/easy.js`: 6 of 6.
- `controls/default.js`: 10 of 10, its known answer run against 9a3ac14, since `main` now includes the change it tests.
- `look/switch.js`: 0 pixels differ as the harness opens it (9 of 9) and as shipped with `look=2&first=2` (9 of 9).
- `ready/sizes.js`: 12 of 12.
- `start/boot.js`: 11 of 11.
- `start/check.js`: 27 of 27, with its park screenshot's timeout raised for the run and not committed.
- The other rounds' review files were restored afterwards.

### Instant (rule 3, `newplay/instant.js`): PASS

- Initial download 2.76 MB, under the 4 MB bar.
- The first 3D frame with all three switches is no later than main's: 1,767 ms against 2,150 on WebGL 2 and 3,118 against 3,932 on WebGPU (medians of 5).
- Nothing new is fetched before the first tap except the three new code files.
- Both known answers caught.

## His Pixel 9 must confirm

- The first frame is the park and the amber car, with nothing to tap.
- The park's tip sits clear of SKIP and reads over the map.
- The map is readable and not in the way. It is plain 2D canvas, not three.js.
- The slider's knob follows the thumb and springs back, and a small slide is a gentle turn.
- GO and BRAKE / DRIFT are easy to hit, and a thumb on the slider and one on a pedal work together.
- The prompts' arrows point at GO, the slider and BRAKE / DRIFT.
- It is silent until the first touch.

## Cut, and why

- **A coin cap.** Not needed.
- **Shorter pedals in landscape.** They are 150 px tall on a 390 px screen, but measured clear of the map and every HUD button.
- **A map that turns with the car.** Keeping north up means the outline is drawn only once.

## Deviations from the brief

- **Dark screen before the park.** A play-first visitor sees the page's dark ground until the park's first frame (on WebGPU in the sandbox, about 3 s against main's title at 0.3 s). Main shows the title there.
- **The pedals' profile applies to any car driven by the slider**, not only the starter. Its speed bleed only acts with round 2's held turn, which only the starter (and now the loan) has.
- **The slider stranger sometimes lets go of the slider to centre it.** Without that, removing the spring changed nothing in the strangers' numbers.
- **The loan's handling**, changed at the review by the author's word (measure 2).

## Play guide

In a private tab (an empty save), on the phone:

1. **driftfever.com/?start=park&map=1&pads=2**. Play two minutes in the park, leave by the cross, then play career track 1.
2. In a new private tab, **driftfever.com/?start=park&map=1**. Do the same.

The question: which would a stranger keep playing?
