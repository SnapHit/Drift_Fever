# Round 2's handling on every car (`?cars=2`)

Branch `crazygames-all-cars`, with main ca04442 merged in. Brief: `briefs/ALL-CARS.md`. Probes are in `game/test/cars2/`, numbers in `review/cars2/`.

## The result first

**Every paid car is stopped.** The switch, the layering, the revisions and the ghosts are built and proved, but `CARS2.SHIP` in `tune.js` is empty, so `?cars=2` changes nothing today.

Why, by the brief's rule: with the best per car numbers found, every car passes the newcomer bar on the career tracks by a wide margin, and fails the expert bar.

- **Sarrow.** The strong look-ahead driver beats Sarrow in the hatch, the full fastback and the full drift build on main's handling. On round 2's handling he loses to him in all three, on Easy and on the slider, with 35 to 50 per cent fewer points.
- **Dovane and Varsk.** The full drift build also loses Dovane on the slider, and the full tourer loses Varsk on Easy.
- **The cause.** It is the held turn (`HOLD_GRIP`, the lock cap at speed) and the kick (`KICK_STEER`). With both taken out, the full fastback and drift build beat Sarrow again (`expert-proposal-noheld-s7.json`). But the held turn is what keeps a newcomer off the walls.

## What was built

- **`?cars=2`** (`src/cars2.js`). Off in Node. It needs round 2 on.
- **The layer.** A paid car on Easy or the slider gets `FIRST`, then `CARS2.CAR[car]` (`profile.js`: `cars2Car`, `roundTwoLayer`, `roundTwoTune`). Never `TUNE`, the roster, a rival, Pro or the loan.
- **Stopping a car.** Only cars in `CARS2.SHIP` get the layer; it is empty now.
- **Revisions and ghosts.** `CARS2.REV` is 101 per car, through `carRev`. Ghosts on the new handling go under `first:`, as the starter's do. Old ghosts stay under their own key and are not raced.
- **A ghost guard in `main.js`.** Without the switch, a starter run replaces a paid car's switch ghost in `first:` only if it beats it.
- **The harness.** It asks `cars=1` by default.

## Per car numbers

| car | number | why |
|---|---|---|
| all four | `DRIFT_CARVE 0.9` (the car's own) | `FIRST`'s 0.55 cost the full cars' expert 3 to 20 per cent of his time. It turned Dovane, Sarrow and Varsk into losses (`expert-bar-first*.json`). With 0.9 his time is main's or better against five of six rivals (`expert-bar-carve*.json`). Newcomers stay far better than without the switch (`newcomer-carve.json`). |

These are measured but **not shipped**.

## Measures

### 1. Newcomers

Ten strangers on the slider and pedals; the cars use 0.9 carve. The tracks are career track 1, Pro track 9 and Legend track 21, three laps each, plus three minutes in the park. Figures are medians, without the switch → with it.

| car | put backs, 1 / Pro / Legend | camera cuts, 1 / Pro / Legend | contacts a lap, Legend | park: hard hits, spins, put backs |
|---|---|---|---|---|
| starter (ref) | 0 / 0 / 0 | 0 / 0 / 2 | 6.67 | 11, 2, 1 |
| hatch | 0→0 / 2→0 / 1→0 | 1→0 / 4→0 / 8→1 | 8→7.3 | 9→10, 0→1, 4→1 |
| hatch full | 0→0 / 2→0 / 1→0 | 0→0 / 5→0 / 5→1 | 9.7→7 | 8→12, 0→2, 4→1 |
| tourer | 1→0 / 2→0 / 1→0 | 0→0 / 6→2 / 8→4 | 8.7→7 | 8→10, 0→3, 5→0 |
| tourer full | 1→0 / 2→0 / 2→0 | 2→0 / 4→2 / 5→4 | 10.7→9 | 7→12, 1→4, 3→1 |
| fastback | 0→0 / 1→0 / 2→0 | 0→0 / 1→1 / 4→4 | 11.7→9.3 | 9→13, 1→4, 4→1 |
| fastback full | 0→0 / 0→0 / 2→0 | 0→0 / 1→0 / 5→2 | 14.7→10.7 | 10→13, 1→3, 3→1 |
| drift build | 0→0 / 3→0 / 2→0 | 1→0 / 4→0 / 7→1 | 9.7→7 | 10→12, 1→2, 4→0 |
| drift build full | 0→0 / 2→0 / 2→0 | 0→0 / 4→0 / 6→4 | 13.3→8.3 | 9→14, 1→4, 5→1 |

- **Tracks:** every car is better with the switch. Put backs fall to 0, and camera cuts and contacts drop.
- **Over the starter:** camera cuts stay above the starter's on Legend for the tourer, the fastback and the full drift build (4 against 2).
- **The park:** hard hits and spins rise in every car, as they did for the starter and the loan. 4 in 5 of the spins come at a wall, from the kind wall's nose swing.

Known answer: with the layer taken out in the page, the fastback matches main run for run, 10 of 10. Caught.

### 2. The expert (`expert.js`)

The strong look-ahead driver races each rival on his own track, keeping his best of the generic drivings plus 32 searched ones. The random draws are the same on every handling.

| car vs rival | main | `FIRST` alone | `FIRST` + carve (Easy / slider) | no held turn, no kick |
|---|---|---|---|---|
| fastback full v Sarrow | WIN 7847 | loss 6057 | loss 4897 / loss 4698 | WIN 7173 / WIN 8567 |
| drift build full v Sarrow | WIN 9658 | loss 5024 | loss 4765 / loss 4929 | WIN 9573 / WIN 8596 |
| drift build full v Dovane | WIN | loss 6676 | WIN 8080 / loss 5002 | - |
| fastback full v Dovane | WIN 8322 | WIN 7699 / loss on slider | WIN / WIN | - |
| tourer full v Varsk | WIN 7933 | loss 4865 | loss 5821 / WIN 7962 | - |
| hatch v Sarrow | WIN 7866 | - | loss 4986 / loss 4785 | - |

Known answer, a 12 m/s cruise on the fastback:
- **Races:** caught on Varsk's track (+5.7 per cent). Kestrow's and Tolvo's read faster.
- **Alone:** missed; all three tracks read faster.
- **Why:** the expert almost never holds a full steer for 0.3 s, so he does not see the cruise.

### 3. Held steer (`held.js`)

From 30 m/s, held full steer, without → with:

| car | settles (m/s) | circle (m) | quarter turn (m across) | thumb meets a wall, corners of 406 |
|---|---|---|---|---|
| starter | 18.4 | 22.3 | 24.5 | 1 |
| hatch | 15.1→18.5 | 14.5→22 | 36→24 | 75→3 |
| hatch full | 13.1→18.4 | 10.9→17.9 | 33→20 | 85→8 |
| tourer | 16.3→18.5 | 16.5→22.7 | 37→25 | 98→3 |
| tourer full | 14.2→18.4 | 11.9→18 | 34→21 | 106→7 |
| fastback | 23.6→19 | 34.9→24.4 | 45→27 | 172→57 |
| fastback full | 23.8→19 | 32.7→19.9 | 42→23 | 177→76 |
| drift build | 16.1→18.4 | 16.6→21.1 | 38→23 | 109→3 |
| drift build full | 13.7→18.4 | 11.6→17.5 | 34→20 | 111→11 |

- **Every career corner:** the tightest holds a 29.2 m circle. With the switch every car's held circle fits every corner; without it, the fastback misses 42 to 43.
- **The fastback:** it is the one car whose held speed falls, and it still meets 57 to 76 corners' walls.

Known answer: main's starter before round 2 settles at 12.9 m/s on 10.9 m. Caught.

### 4. Kind walls (`walls.js`)

Speed kept 0.5 s after the hit:

| | without | with |
|---|---|---|
| 15 degrees | 0.76 to 0.82 | 0.73 to 0.78 |
| 35 degrees | 0.55 to 0.62 | 0.48 to 0.77 |
| 70 degrees | 0 (nose 74 to 82 degrees in) | 0.58 to 0.61 (nose 36 to 41 degrees past the line) |

Nobody is ever put back. Known answer: every car without the layer keeps 0. Caught.

### 5. Nothing else changed

All of these pass against ca04442:

- **Regression probes:** `look/switch.js` (0 pixels), `park/same.js`, `controls/easy.js`, `newplay/reverse.js`, `park2/speed.js`, and `start/boot.js` before every push.
- **`cars2/loan.js`:** the loan's 99 numbers are the same with the switch. Its known answer is caught.
- **`cars2/rivals.js`:** all six rivals' own points and hashes are the same on main, without and with the switch. As shipped, the switch is the same to the bit. Its known answer is caught.
- **`cars2/ghosts.js`:** 6 of 6, plus its known answer.

Other rounds' review files were restored.

## Proposal

1. **Change the held turn.** Apply the lock cap and the kick only to a whole press, a button or the slider at its end; part steering keeps the car's own lock. This is a change to `physics/vehicle.js`, outside this brief.
2. **Then ship with the carve.** Rerun `expert.js` against Sarrow and Dovane, with seeds 0 and 7.
3. **Rewrite the expert bar** as win or loss, plus time beyond the measure's own spread.

## His Pixel 9 must confirm

Nothing yet.

## Cut

- **The expert alone on all 24 career tracks:** about four hours at a useful search depth, and the race measure had already stopped every car.
- **A park fix for the kind wall's spins:** they are the starter's and the loan's behaviour, as approved.

## Deviations

- **Every car is stopped.**
- **The expert bar is finer than its measure.** Main against itself moves up to 26 per cent in points on Sarrow's track (7,211, 9,060, 9,711), and up to 10 per cent in time between search methods. I judged only on win or loss flips that hold across both seeds and both methods.
- **Fitted drivings are left out by default.** Drivings searched on main's handling favour main: on Sarrow's track they score 8,184 and 9,302 on main and about 2,200 on the new handling.
- **The expert is analogue.** Easy's inputs are all or nothing, so he is closest to the slider; both handlings were measured.
- **The park bar fails** on hard hits and spins for every car under every setting tried. It is the kind wall's own behaviour.
- **Newcomers run without prompts**, the starter included.
- **Held corners are judged geometrically**, plus a held button thumb on all 24 tracks.
- **Outside the folders:** the `main.js` ghost guard, and `feel/lib.js`, as the brief asked.

## Play guide

`driftfever.com/?cars=2` plays exactly like main today. To feel the trade first, the reviewer can put the drift build in `CARS2.SHIP` on a test branch. Then play Rookie track 1 for the held corners, and Legend track 5, Sarrow's, where the hairpins show what the held turn costs a good driver.
