# The held turn on every paid car (`?cars=2`), second attempt

Branch `crazygames-held-turn`, with main 1892eb0 merged in. Brief: `briefs/HELD-TURN.md`. Probes are in `game/test/held/`, numbers in `review/held/`.

## The result first

**No car ships: `CARS2.SHIP` is empty on this branch.** That is what this round's measures support. Main has all four in it, by the author's word; the reviewer decides at the merge.

- **The expert is fixed.** Over four runs of every rival in every car, he keeps 313 of 314 comparisons with main's wins (157 wins, each checked on Easy and on the slider). Against Sarrow, where the first attempt lost every time, he now wins in the hatch, the full fastback and the full drift build every run.
- **What still fails the expert bar:**
  - his best time is outside main's own band in the plain drift build (Kestrow), the full hatch (Tolvo) and both tourers;
  - one lost win: the full hatch against Sarrow on Easy, in one run of four.
- **What fails the newcomer bar:** on Pro track 1, Legend track 5 and in the park, every car fails it. The first attempt's own run fails it the same way. The failures are:
  - more spins than without the switch, all at a kind wall;
  - more camera cuts than the starter (1 to 3 against 0 to 2);
  - in the park, more hard hits.

  Career track 1 passes in every car. Put backs are 0 everywhere.
- **The brief is wrong here, so that part is stopped.** As written, the newcomer bar cannot be passed by any car on round 2's layer, because the kind wall causes these failures. The first attempt's report read the bar as passed, but its own numbers fail it.

## The mechanism

Two new terms in `physics/vehicle.js`. Each is set by a number that is 0 in `TUNE` and in `FIRST`, so no car anybody drives today changes (`park/same.js`, `controls/easy.js` and `look/switch.js` pass).

**1. The held turn's clock** (`HELD_FROM` 0.05, `HELD_FULL` 0.3, `HELD_EASE` 2).

- The cap does not come on at once. `s.heldT` counts the time the driver asks for more than the held angle on grip. The cap closes in between 0.05 s and 0.3 s of that, and the clock runs back at twice the rate when he asks for less or slides.
- The cap is a clamp, never a scale. The angle asked is the car's own share of its lock, no more than the cap where the cap is.
  - A steer under the held angle never runs the clock.
  - A steer over it is asked for at least the held angle.
  - So more steer never asks for less angle, at any moment and over any hold.
- Why it tells the two drivers apart: on the first attempt's handling, strangers held a steer past the held angle for 0.7 s at the median (p90 1.3 to 1.9 s). The expert held one for 0.06 to 0.13 s (p90 0.14 to 0.93).

**2. `KICK_PRESSED` 1: the kick only while BRAKE is held**, not in the quarter second it eases off.

- On the first attempt's handling, on Sarrow's track, the kick turned the expert's slide the other way in 2,486 steps. 91 in 100 of them came after he had let go: his short brake taps, then his catch steering.
- It turned the strangers' slides in 2,300 steps, 90 in 100 of them while they held it.

**Why both.** The first attempt's proposal was ablated on Sarrow's track (seed 7, a lighter search):

- cap alone out: still loses;
- kick alone out: still loses;
- scrub out: still loses;
- the kick on a press only, cap kept: wins only in the full fastback.

The clock with the pressed kick won with all three cars. 0.05 to 0.3 s was chosen over 0.15 to 0.45 s because its 200 ms taps are gentler. Newcomers in Node and the expert screen were alike.

**Tried and dropped:**
- `HELD_SCRUB` (the scrub waiting for the cap): worse against Sarrow.
- Gentler kind-wall numbers per car (`WALL_TURN` 2 and 1.5, `WALL_NOSE` 20, `WALL_KIND` 0.6): wall spins in Node fell at most from 242 to 194.
- A longer clock for the hatch alone (0.15 to 0.45 s): it fixes the full hatch's flip and its time on Tolvo's track, but is 0.9 s slow on Varsk's on the slider (`bar-c15k-hatch.log`).

## Per car numbers

The same on all four paid cars, in `CARS2.CAR`, with a comment:

| number | value | why |
|---|---|---|
| `HELD_FROM` / `HELD_FULL` / `HELD_EASE` | 0.05 s / 0.3 s / 2 | the clock, above |
| `KICK_PRESSED` | 1 | the kick, above |
| `DRIFT_CARVE` | 0.9 | as the first attempt measured it |

`CARS2.REV` is 102, so ghosts recorded on 101 are not raced.

## Measures

### 1. Monotonic steering (`monotonic.js`)

Each paid car, plain and full, and the starter, on Easy and on the slider:

- at 5, 15, 30 and 45 m/s, on grip and in a 30 degree slide;
- with the clocks at 0 to 1 s;
- inputs 0 to 1 either way.

**Result:** the angle asked never falls, at a moment or over a 1 s hold with the speed pinned. 18 of 18 pass.

**Known answer, caught in all 8 cars:** the report's proposal (the cap on a whole press only) falls by 8.7 to 12.5 degrees going from 0.99 to 1.

The brief says the capped lock at 30 m/s is "about a tenth". Measured, it is 0.38 to 0.41 of `LOCK_AT_SPEED` (4.6 of 12 degrees in the hatch). So a slider at 0.95 under the proposal would turn about 2.5 times harder, not ten.

### 2. Newcomers (`cars2/newcomer.js` through `held/newcomer.js`, `newtable.js`)

The same ten strangers on the slider. Medians, without the switch → with it:

| car | put backs, 1 / Pro / Legend | camera cuts, 1 / Pro / Legend | contacts a lap, 1 / Pro / Legend | spins, 1 / Pro / Legend | park: hard, spins, put backs |
|---|---|---|---|---|---|
| starter | 0 / 0 / 0 | 0 / 0 / 2 | 1.33 / 4 / 6.67 | 0 / 0 / 0 | 11, 2, 1 |
| hatch | 0→0 / 2→0 / 1→0 | 1→0 / 4→0 / 6→1 | 4.3→1.3 / 10→5.3 / 8→6 | 0→0 / 1→2 / 1→2 | 9→8, 0→2, 4→1 |
| hatch full | 0→0 / 2→0 / 1→0 | 0→0 / 6→0 / 6→1 | 6→3.3 / 9.7→5 / 9.7→7.7 | 0→0 / 2→0 / 1→0 | 8→10, 0→3, 4→1 |
| tourer | 1→0 / 2→0 / 1→0 | 0→0 / 5→1 / 6→3 | 4.3→2.3 / 11→6 / 8.7→8.3 | 0→0 / 3→0 / 2→1 | 8→11, 0→2, 5→1 |
| tourer full | 1→0 / 2→0 / 2→0 | 2→0 / 4→2 / 6→3 | 5.3→3 / 8.7→5.7 / 10.7→10.3 | 0→0 / 1→2 / 2→1 | 7→12, 1→4, 3→1 |
| fastback | 0→0 / 1→0 / 2→0 | 0→0 / 2→0 / 4→2 | 7.3→3.7 / 10.7→9 / 11.7→10 | 0→0 / 0→2 / 1→0 | 9→16, 1→5, 4→1 |
| fastback full | 0→0 / 0→0 / 2→0 | 0→0 / 1→1 / 5→3 | 7.7→5 / 12.7→9 / 14.7→9.3 | 0→0 / 0→1 / 1→0 | 10→13, 1→5, 3→1 |
| drift build | 0→0 / 3→0 / 2→0 | 1→0 / 4→1 / 7→1 | 5.7→2.3 / 11.3→7.3 / 9.7→7.7 | 0→0 / 4→2 / 2→0 | 10→12, 1→2, 4→0 |
| drift build full | 0→0 / 2→0 / 2→0 | 0→0 / 4→1 / 5→1 | 5.3→3.7 / 13→7 / 13.3→9.7 | 0→0 / 1→1 / 2→0 | 9→10, 1→2, 5→0 |

**The bar, strictly:**

| context | this round | the first attempt, same bar |
|---|---|---|
| track 1 | 8 of 8 pass | 8 of 8 |
| Pro | 0 of 8 | 3 of 8 |
| Legend | 3 of 8 | 2 of 8 |
| park | 0 of 8 | 0 of 8 |

Why cars fail:
- **Spins:** every newcomer spin in Node came within 0.5 s of a wall touch. The kind wall turns the travel along the wall in a step, and the probe counts a slip over 80 degrees as a spin. Node counts: main 138, the first attempt 218, this round 242.
- **Camera cuts over the starter:** tourer, tourer full, full fastback and drift build on Pro and Legend.
- **Stars:** the full hatch earns a star in one run fewer.

Contacts, hard hits and put backs on the tracks are better than without the switch in every car.

Known answer: the switch's layer taken out reads main's numbers (cars2/newcomer.js). The "off" side reproduces the first attempt's numbers exactly, for example the full fastback on track 1.

### 3. The expert (`expert.js`, `bar.js`)

Every rival and every paid car, plain and full, on Easy and the slider, over four runs: seeds 0 and 7, each with the generic and the fitted search. Main's handling was run the same way. Wins over four runs are shown as main → this round on Easy / slider:

| rival | hatch | hatch full | tourer | tourer full | fastback | fastback full | drift | drift full |
|---|---|---|---|---|---|---|---|---|
| Kestrow | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 |
| Tolvo | 4→4/4 | 4→4/4 | 3→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 |
| Varsk | 4→4/4 | 4→4/4 | 0→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 |
| Dovane | 4→4/4 | 2→4/4 | 0→0/2 | 1→2/4 | 2→4/4 | 3→4/4 | 0→4/4 | 3→4/4 |
| Halvik | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 | 4→4/4 |
| Sarrow | 2→4/4 | **4→3**/4 | 0→0/0 | 0→0/0 | 2→4/4 | 4→4/4 | 4→4/4 | 3→4/4 |

**Known answer:** the first attempt's handling against Sarrow loses:
- the hatch in 0 of 4 on Easy and the slider (main won 2);
- the full fastback won 1 and 0 of 4 (main 4);
- the full drift build 0 and 0 (main 3).

Caught.

**Time.** The expert's quickest best time over the four runs must be no slower than main's slowest. It fails:

| car | rival | this round's quickest (s) | main's slowest (s) |
|---|---|---|---|
| drift build | Kestrow | 73.33 Easy, 73.58 slider | 72.65 |
| full hatch | Tolvo | 78.31 | 78.08 |
| full tourer | Tolvo | 76.26 | 75.49 |
| full tourer | Varsk | 82.11 Easy, 80.68 slider | 80.66 |
| tourer | Halvik | 59.62 Easy, 59.86 slider | 58.29 |
| tourer | Sarrow | 90.68 Easy, 93.18 slider | 89.51 |
| full tourer | Sarrow | 83.34 Easy, 84.78 slider | 83.06 |

Everything else is inside main's band.

**How noisy the time is.** A quick look, the generic drivings only, averaged over all 48 cars and tracks:
- this round is 1.4 per cent quicker than main, and 14 of 48 are over 1 per cent slower;
- the first attempt: 0.4 per cent quicker, 18 slower;
- the held turn with no cap at all: 4 slower.

Main against itself moves by up to 8 per cent (the full fastback on Varsk's track, 77.5 to 85.4 s).

### 4. Held steer, kind walls, nothing else changed

- **`cars2/held.js`:** every car's held circle fits every career corner. The held thumb meets walls in this many corners of 406 (main, the first attempt, this round):
  - hatch 75, 3, 11; full 85, 8, 14;
  - tourer 98, 3, 10; full 106, 7, 11;
  - fastback 172, 57, 57; full 177, 76, 78;
  - drift build 109, 3, 8; full 111, 11, 20.

  The known answer is caught.
- **Taps (`taps.js`):** a 200 ms tap at 20 to 30 m/s turns 5.9 to 8.7 degrees. The first attempt turned 4.2 to 8.2, main 6.8 to 11.1.
- **`cars2/walls.js`:** no car is put back. Nose first, the speed kept is 0.58 to 0.61. The known answer is caught.
- **All pass after the merge** (`regress/merged-*`):
  - `start/boot.js`, `park/same.js`, `controls/easy.js`, `look/switch.js`;
  - `newplay/reverse.js`, `park2/speed.js`;
  - `cars2/loan.js`, `rivals.js`, `ghosts.js`.

## What his Pixel 9 must confirm

The reviewer can put a car in SHIP on a test branch to try these:

- whether a held slider at speed closing in over 0.3 s reads as one corner or as a change mid corner;
- whether a quick flick now feels like the car's own steering;
- whether BRAKE still kicks the slide his thumb's way.

## Cut

- **Newcomers on keys (Easy buttons) in the page:** only in Node (`strangers.js`), where they match the first attempt.
- **The expert alone on all 24 career tracks.**
- **A fix for kind-wall spins and camera cuts:** `physics/world.js` and the camera are outside this brief's folders.

## The starter and the loan

The held turn's numbers on the starter, in Node only: newcomers were neither clearly better nor worse. On the slider, contacts a lap were 24.7, 69.0 and 92.7 before and 17.7, 104.7 and 86.3 after. Not changed.

## Deviations

- **The newcomer bar is stopped:** no car on round 2's layer passes it, so I ship nothing.
- **The time bar** is judged on the expert's quickest best time over the four runs. The stricter reading, every run, is reported too.
- **Two new state fields in `vehicle.js`:** `s.heldT` (the clock) and `s.asked` (the angle asked, read only by `monotonic.js`). No physics reads `s.asked`.
- **Expert runs were split across several background jobs,** because each is stopped at two hours. `expert.js` goes on where a run stopped; no result was run twice.
- **Main merged twice:** 5f58d34 and 1892eb0. The SHIP conflict was settled as this round's measures support.

## Play guide

As this branch stands, `driftfever.com/?cars=2` plays every paid car as main does. If the reviewer keeps main's SHIP (all four), try these, in his normal browser with his full save:

1. **The full drift build on Legend track 5 (Sarrow's):** hold the slider through the hairpins, then flick and tap BRAKE. A short steer turns as sharply as the car always did. A held one settles into round 2's corner within a third of a second.
2. **Race Sarrow in the full fastback.** On the first attempt the expert lost to him in nearly every run; on this branch he wins every run.
