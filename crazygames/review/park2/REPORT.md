# The park twice the size, and a faster loan (30 November 2026)

Brief: `briefs/PARK-2.md`. Branch `crazygames-park-2`. The session could
not write this file itself; it is its final message, set down by the
reviewer. **One switch, `?park=2`**, turns on both the bigger park and
the faster loan; without it the park and the loan are `main`'s. Probes
in `game/test/park2/`; numbers, logs and frames in `review/park2/`.

## What was built

1. **The park is 425 by 290 m**, 2.05 times `main`'s 300 by 200. The
   eight places and the start have not moved; 90 m was added to the
   north and 125 m to the east. From the start you still see the gate
   ahead, the donut pillar on the left and the eight on the right.
2. **Two new challenges**, bronze, silver and gold paid once, numbers
   in `LOOP.PARK`:
   - **Big loop** (`ring`): dead ahead of the start beyond the cones. A
     ring of 16 cones round a tall BIG LOOP pillar, a violet lane
     outside them. Counts cones passed on their outside, one way round,
     in one chain: 4, 16 (one lap), 40. A knocked loop cone restarts
     the count. Its pillar shows through the first gate; a straight run
     meets it in about five seconds (before, it met the empty north
     wall).
   - **Speed trap** (`trap`): a runway up the east side to a red beam
     between two piers, 167 m up the runway, about 330 m on a diagonal
     from the start, 115 m of floor beyond. km/h through it at any
     angle: 150, 190, 225.
   - The grand tour counts the loop and the trap ("of 8"), targets
     still 2, 4, 6. The list and title show 30 levels. The readout says
     LOOP and TRAP. The corner map draws the runway.
3. **The loan is about 30 per cent faster in a straight line**:
   `NEWPLAY.LOAN.FAST`, layered over the loan's handling by
   `park/loan.js`: ACCEL x1.22, TOP_SPEED x1.33, DRAG x0.77. Drag held
   the top speed back, so ACCEL moves the launch and TOP_SPEED with DRAG
   the top. Corners are as before: round 2's held turn still caps a held
   steer at 19 m/s. A bought drift build, every other car, every rival
   and `TUNE` are untouched.
4. **The new solids are cheap**: each new place's pillar or piers is one
   mesh in `main`'s pillar material, feet painted on the ground, the
   beam one material. 4 draw calls more where `main`'s way would add 9;
   one more in view.

Without the switch `park/layout.js` gives exactly `main`'s park.

## Measures

### 1. The park: PASS (`layout.js`, `challenges.js`, `sight5.js`, `list.js`)

| | result | known answer |
|---|---|---|
| area | 123,250 m², x2.05 | |
| reach (flood of everywhere the loan fits) | every place, all 471,300 free cells | loop moved so the eight's pillar stands in its lane: caught |
| nothing solid in the new places | none | runway moved through the gate's piers: caught |
| old places, start, park without switch | where `main` has them; byte for byte | |
| three things readable in 5 s at 390x844, 10 strangers | 4 for every stranger at dusk, night, dawn; `main` gives 3 | start turned to face the south wall: 0, caught |
| list and title at four sizes | 10 cards, "0 of 30", nothing under 44 px, no sideways scroll | without switch: 8 cards, "of 24" |

Every challenge in the loan by scripted hands with a phone's inputs
(each count also remade from the recorded positions; they agree):

| challenge | targets | reached |
|---|---|---|
| Donuts | 1, 4, 10 | 11, gold |
| Figure eight | 2, 4, 8 | 10, gold |
| Slalom | 3, 5, 7 | 6, silver |
| Wall ride | 15, 40, 90 | 414 m, gold |
| Gate | 55, 85, 110 | 114 km/h, gold |
| Long slide | 100, 400, 1,200 | 1,434 m, gold |
| Big chain | 400, 2,500, 10,000 | 24,606, gold |
| Grand tour | 2, 4, 6 | 6, gold |
| **Big loop** | 4, 16, 40 | 42, gold |
| **Speed trap** | 150, 190, 225 | 250 km/h, gold |

Known answers for the new two, all caught: a knocked loop cone restarts
the count (14 knocked, never more than 1 counted); laps inside the cones
add none; the trap's speed remade from positions agrees (174.3 against
174.3); the same drive 22 m west, outside the piers, crosses 0 times.

### 2. Saves: PASS (`saves.js`)

A `main` save with all eight challenges won keeps every level; reaching
a level again pays 0 (16 times); new levels pay once, 0 after a reload;
this build's save in `main`'s `save.js` does not throw, keeps the eight
and drops loop and trap (rollback only). Known answer: `donut` renamed
`donuts` loses its gold, caught.

### 3. The loan: PASS (`speed.js`, `loan.js`)

| | 0 to 100 | top | at 100 m | 200 m | 400 m |
|---|---|---|---|---|---|
| `main`'s loan | 1.96 s | 216 km/h | 156 | 188 | 209 |
| `?park=2` | 1.50 s (x1.31) | 282 (x1.31) | 184 | 227 | 262 |
| known answer: FAST out | 1.96 s | 216 | | | caught |

The starter, the hatch and a bought drift build, all fully upgraded,
have the same handling with the switch, all 99 numbers.

Ten scripted newcomers, slider and pedals, three minutes from an empty
save, median (worst):

| | `main` | park 2, fast loan | park 2, `main`'s loan | park 2, starter | `main`'s park, starter |
|---|---|---|---|---|---|
| wall contacts | 19 (34) | 15 (42) | 20 (53) | 10 (31) | 20 (35) |
| hard hits | 20 (31) | 14 (28) | 22 (29) | 12 (20) | 17 (24) |
| spins | 5 (8) | 4 (8) | 4 (11) | 3 (8) | 5 (7) |
| put backs | **1 (4)** | **1 (3)** | 1 (7) | 1 (1) | 2 (4) |
| levels (fewest) | **3 (2)** | **4 (3)** | 4 (3) | 4 (3) | 4 (2) |
| coins (most) | 260 (630) | 530 (630) | 530 (1,110) | 410 (1,380) | 530 (630) |

**The faster loan is no worse than `main`'s on put backs or levels.**
One stranger met more walls at worst (42 against 34). Coins top out at
630 in three minutes against the light hatch's 2,500.

### 4. The map: PASS (`map.js`, `newplay/map.js` with `park=2&pads=2`)

At four sizes the corners, the loop's pillar and 16 cones, the trap and
both ends of the runway are inside the map and drawn where they are,
read back from the picture. Known answer: the map fitted to `main`'s
park loses the trap, caught. `newplay/map.js` 85 of 85.

### 5. Nothing else changed: PASS

`look/switch.js` 9 of 9 (0 pixels), `park/same.js` 8 of 8,
`controls/easy.js` 6 of 6, `start/boot.js` 18 of 18, `start/check.js`
all (timeout raised for the run only). Other rounds' review files
restored.

### Instant (rule 3)

| | result |
|---|---|
| initial download | 2.78 MB, PASS |
| low tier's own work a frame, park, mid slide | WebGL 2 x1.05 dusk, x0.86 night; WebGPU x1.03, x1.00. Bar x1.10: PASS. Known answer, 500 extra meshes: caught |
| high tier at night | WebGL 2 2.8 against 2.8 ms; WebGPU 3.0 against 3.2 |
| first frame, WebGL 2 (9 loads) | 1,697 against 1,700 ms, PASS |
| first frame, WebGPU | **not shown to pass**: 4,156 v 3,705 (5 loads), 3,066 v 4,075, 4,125 v 3,148 (9 each) |

The sandbox's WebGPU loads spread by half either way. The park's first
frames compile one pipeline more than `main`'s (of 60 to 72): scenery
props laid out differently on a bigger ground, `env/`, outside the
brief.

## His Pixel 9 must confirm

The merged pillar and piers with painted feet; the trap's beam; the BIG
LOOP band through the gate at night; how 280 km/h feels and whether
115 m beyond the trap is room to stop or turn; whether a thumb can hold
a lap of the loop.

## Cut, and why

- A third new thing: a cone box to spin in needs about 44 m across (a
  held slide in the loan circles at 17 to 23 m); a second long wall
  repeats the wall ride.
- Entering the runway fast from the south end: at 195 km/h along the
  south the hands overshot it. The diagonal works.

## Deviations

- One switch for both the park and the loan.
- 425 by 290 m, not 285.
- Newcomers measured by `park2/loan.js` with `park2/parkslider.js`, as
  `newplay/loan.js` drives the buttons.
- Trap gold proven with the slider held at most 0.6 off centre: at
  220 km/h a fifth of the slider turns 2.5 degrees a second and full
  lock cuts the drive.
- Slalom gold not reached in the loan (6 of 7).
- The five second rule's definition is the session's own: a place's
  name, letters at least 7 px, on screen clear of the HUD, for 0.3 s.
- Tour targets unchanged, so gold is 6 of 8 places.
- All 30 levels pay 9,390 coins; first guesses.
- A level won readout at 390 px reaches under the list button, as the
  gate's does on `main` (`ui/hud.js`, outside the brief).

## Play guide

In a private tab, **driftfever.com/?park=2**. Hold GO through the gate,
slide round the big loop outside the cones; find the runway on the east
side and go through the trap flat out. After three minutes: is the park
worth exploring, and is the loan fun at that speed?
