# Brief: a held turn that keeps newcomers off walls and costs a good driver nothing (4 December 2026)

Branch `crazygames-held-turn`, from `crazygames-all-cars` (which has
`main` ca04442 merged in). Folders: everything `briefs/ALL-CARS.md`
allows, plus `game/src/physics/vehicle.js` for **new terms only, each on
a number that is 0 in `TUNE` and in `FIRST` as shipped**, so no car
anybody drives today changes. `game/test/held/`, `review/held/`.
Nothing a rival builds or reads. Nothing outside `crazygames/`. Never
push to `main`.

Read `../CLAUDE.md` (Status, 23 November to 4 December), then
`briefs/ALL-CARS.md` and `review/cars2/REPORT.md` in full: this round
starts where that one stopped, with its switch, layer, probes and
numbers.

## Why

`?cars=2` built round 2's handling for every paid car and stopped every
car. Newcomers were far better in all of them (put backs to 0, camera
cuts and contacts down), but the strong look-ahead driver turned wins
into losses: Sarrow in the hatch, the full fastback and the full drift
build; Dovane in the full drift build on the slider; Varsk in the full
tourer on Easy. With the held turn (`HOLD_GRIP`'s lock cap) and the
kick (`KICK_STEER`) taken out, the full fastback and drift build beat
Sarrow again. The author's word on 4 December: try the fix.

## The proposal in the report does not work as written

It said: apply the lock cap and the kick only to a whole press, and
let part steering keep the car's own lock. But `vehicle.js` steers to
`-steerIn * lockDrive`, and the cap lowers `lockDrive`. At 30 m/s the
capped lock is about a tenth of `LOCK_AT_SPEED`, so a slider at 0.95
would turn several times harder than at 1.0. **Steering must never
turn less for more input**: whatever is built, at any speed and any
moment, more steer asks for at least as much angle. Prove it (a
measure below). It would also do nothing on Easy, where every input is
whole, and Easy is where Sarrow and Varsk were lost.

## What to find, in priority order

1. **A held turn that tells a newcomer's hold from a good driver's
   steering**, on Easy and on the slider, for the four paid cars on the
   `CARS2` layer. Candidates, none prescribed; measure before choosing:
   - **By time.** The cap closes in over a press held past some time
     (the report saw the expert almost never hold a full steer for 0.3
     s; a newcomer holds one 95 per cent of a run). A short press
     keeps the car's own lock. Mind round 2's gentle taps.
   - **By slide.** The cap stays off once the car is set up for a
     slide (brake or handbrake pressed in the last moment, or a slip
     angle past a threshold), where a good driver lives.
   - **The kick** only on a press of BRAKE that begins with the steer
     already held, or not on a car already slipping the other way past
     a smaller angle.
   - **A blend** on the slider: the cap's share rising with the input
     past some point, so the angle stays monotonic.
2. **Per car numbers** only where a measure fails without them, in
   `CARS2.CAR`, as before (`DRIFT_CARVE` 0.9 stays unless a measure
   says otherwise).
3. **Ship the cars that pass** by putting them in `CARS2.SHIP`. A car
   that fails either bar stays out, as before.

The starter and the loan are **not** this round's. If a candidate would
help them too, say so with numbers in the report; do not change them.

## Rules

As `briefs/ALL-CARS.md`: everything else `main`'s to the bit and the
pixel; with the switch a rival's world the same to the bit; saves
additive; every tunable in a named block with a comment; Australian
spelling, no em or en dashes, no model names or session identifiers.
A handling change is a new `CARS2.REV`, so ghosts recorded on the
first attempt's layer are not raced.

## Measures, each with a known answer that can fail

1. **Monotonic steering.** For each paid car and the starter, at 5, 15,
   30 and 45 m/s, on grip and in a slide, at hold times 0 to 1 s: the
   front angle asked never falls as the input rises. Known answer: the
   report's proposal (part steer uncapped) fails, caught.
2. **Newcomers**, as `cars2/newcomer.js`, same strangers, tracks and
   park. Bar as before: put backs and camera cuts no more than the
   starter's with round 2, every number no worse than the same car
   without the switch. Report against the first attempt's numbers too.
3. **The expert**, as `cars2/expert.js`, Easy and slider. **The bar is
   rewritten** (the first attempt found the old 5 and 2 per cent finer
   than the measure, which moves up to 26 per cent in points and 10 in
   time against itself): **no win over a rival turns into a loss**, in
   the cars he beat them in, holding across seeds 0 and 7 and both
   search methods; and no time lost beyond main's own spread on that
   track. Known answer: round 2's held turn as the first attempt
   shipped it reads as losses to Sarrow, caught.
4. **Held steer, kind walls, nothing else changed**: `cars2/held.js`,
   `walls.js`, `loan.js`, `rivals.js`, `ghosts.js`, and `look/switch.js`,
   `park/same.js`, `controls/easy.js`, `start/boot.js`,
   `newplay/reverse.js`, `park2/speed.js`. Restore other rounds' review
   files with `git checkout -- review/<round>` after.

## Time

The author's allowance resets on **Saturday 5 December at 21:00
Sydney (10:00 UTC)**. `date -u` tells you the time. Push after every
working step. **By 17:00 Sydney (06:00 UTC) Saturday, stop starting
new searches** and write the report with what is measured; say what
was not reached. A report with one car shipped and honest gaps is
worth more than none.

## How to run things here

As `briefs/ALL-CARS.md`: from `crazygames/` with
`PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`, 2 cores shared with the
reviewer, long probes in the background, your own worktree
(`node_modules` a symlink, never committed), commits as
`git log -1 --format='%an %ae'` gives, no trailers. Every pushed commit
must load and play as `main` does without the switch (`start/boot.js`
before each push). Merge `main` in before the report.

## When done

`review/held/REPORT.md`, short, for a phone: the mechanism chosen and
why, the tables with their known answers, which cars ship, every per
car number and why, what his Pixel 9 must confirm, what was cut, every
deviation. If the file cannot be written, put its full text in your
final message. Then a play guide for **driftfever.com/?cars=2**: which
car first and where to feel it. No Status entry in `CLAUDE.md`; the
reviewer does that at the merge. If this brief turns out to be wrong,
stop that part and say so.
