# Brief: round 2's handling on every car (4 December 2026)

Branch `crazygames-all-cars`, from `main`. Folders: `game/src/tune.js`
(a new block for this round, and `FIRST` only to read it),
`game/src/physics/profile.js`, `game/src/garage/roster.js` (`carRev`
only), `game/src/main.js` (wiring only), a new switch file
`game/src/cars2.js`, `game/test/cars2/`, `review/cars2/`. Nothing a
rival builds or reads: rivals make their own tune and never come
through `handlingFor`, and that must stay true. Nothing outside
`crazygames/`. Never push to `main`.

Read `../CLAUDE.md` first, all of it, above all the Status entries of 23
November (round 2, its handling, and why Pro kept the old starter), 29
and 30 November. Then `../ROADMAP.md`, `briefs/FIRST-MINUTE.md`,
`review/first/REPORT.md`, `briefs/NEW-PLAYER.md`,
`review/newplay/REPORT.md` and `review/park2/REPORT.md`.

## Why

Round 2 (23 November) fixed the starter coupe for a thumb: a held steer
turns a 22 m circle at 68 km/h and bleeds into a corner, taps are
gentler, a kind wall turns the nose along it and keeps three quarters
of the speed, BRAKE with steering kicks the slide the thumb's way
(`FIRST` in `tune.js`, layered by `handlingFor` in
`physics/profile.js`). The park's loan has driven on it since 29
November and newcomers do much better in it than without it (2 levels
and 5 put backs in 3 minutes without, 4 and 1 with).

**Every car a player buys still drives the old way**: the held button
capped at the old cruise, walls that stop it dead nose first and a put
back with a camera cut. So a player who earns a car gets a car that
feels worse than the one they had. The author's word on 4 December:
build it.

## What to build, in priority order

1. **Every car the player drives on Easy and on the slider and pedals
   gets round 2's handling**, layered as the starter's is (never
   `TUNE`, never the roster's own numbers, never a rival). Its upgrades
   still count. Pro is left as it is (hidden, `?controls=pro`).
2. **Per car where one set does not fit.** `FIRST`'s numbers were set
   for the starter's speeds: `HOLD_CRUISE` 19 m/s, `HOLD_SCRUB`,
   `TURN_LIFT_FROM` 15, `DRIFT_CARVE`. A faster car may need its own
   cruise or carve so that a held steer still makes a corner without
   throwing away the speed the player paid for. Any per car number in
   one named block at the top of `tune.js` with a comment saying what
   it does and what measured it. Start from one set for all; add per
   car numbers only where a measure below fails without them.
3. **Ghosts.** A car's handling revision changes with the switch
   (`carRev`), so neither handling replays the other's ghosts, as round
   2 did for the starter; the old ghosts stay in the save under their
   key. Saves are additive.

Behind its own switch, **`?cars=2`**, in `game/src/cars2.js` as
`first.js` and `newplay.js` are: without it every car is `main`'s to
the bit. Off in Node.

Not this round: the rivals' own driving, prices, star targets, the
park, the controls, the look, Pro.

## Rules

1. **Everything else is `main`'s.** Without the switch every career
   run, ghost and rival race replays to the bit (`park/same.js`,
   `controls/easy.js`); the title and a race are `main`'s to the pixel
   (`look/switch.js`). With the switch, a rival's own world is the
   same to the bit (he reads only his own tune): prove it.
2. **Saves are additive**; nothing in one is changed or dropped.
3. Every tunable named in a block at the top of its file with a
   comment. Australian spelling, no em or en dashes, model names and
   session identifiers never in commits, code or comments.

## Measures, each with a known answer that can fail

Run each in the four paid cars (hatch, tourer, fastback, drift build),
plain and fully upgraded, with and without the switch, and the starter
as the reference. Scripted hands with a phone's inputs on the slider
and pedals, as `park2/parkslider.js` and the round 2 strangers do.

1. **Newcomers.** Ten scripted strangers, three laps of career track 1
   and of one Pro and one Legend track each car can be driven on, and
   three minutes in the park: wall contacts a lap, hard hits, put
   backs, camera cuts, spins, stars. Bar: in every car, with the
   switch, put backs and camera cuts no more than the starter's with
   it, and every number no worse than the same car without it. Known
   answer: the switch's layer taken out reads as `main`'s numbers.
2. **The expert does not lose.** The strong look-ahead driver held to a
   player's hands (`opts.hands` in `rivals/rival.js`), in each car
   against each rival on his own track, over his laps: points, time
   and the result, with and without the switch. Bar: in the car and
   upgrades the author beat each rival in (`CLAUDE.md`, 13 to 15
   November: the fastback and the drift build fully upgraded, the
   tourer for Varsk), the result does not turn from a win into a loss,
   and no car loses more than 5 per cent of its points or 2 per cent
   of its time on any career track. If a car can only pass the
   newcomer bar by failing this one, stop that car, say so with the
   numbers and propose what would pass both. **Do not ship a car that
   is worse for either.** Known answer: a cruise forced to 12 m/s on
   the fastback reads as a loss of time, caught.
3. **Held steer per car.** The circle and speed a held full steer
   settles at, at each car's typical speed on track: every career
   corner still made by a held button (`first/newcomer.js`'s measure),
   and the speed kept, per car, in a table.
4. **Kind walls.** Speed kept and the nose turned along the wall at
   three angles, each car, with and without.
5. **Nothing else changed**: `look/switch.js`, `park/same.js`,
   `controls/easy.js`, `start/boot.js`, `newplay/reverse.js`,
   `park2/speed.js` (the loan is unchanged), and a rival's world with
   the switch the same to the bit. Restore other rounds' review files
   with `git checkout -- review/<round>` after running them.

## How to run things here

- From `crazygames/`, with `PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`.
  2 cores, shared with the reviewer's own work.
- Probes stub the frame loop and advance with `R.runFrames`
  (`game/test/feel/lib.js`), which asks for `controls=easy`, `first=1`,
  `start=title`, `map=0`, `pads=1` and `park=1` unless a probe names
  them: name `first=2` (the shipped handling) and `pads=2` where you
  mean the shipped game, and add `cars=1` to the harness's defaults
  when the switch exists, as every earlier switch was added.
- A foreground command dies at ten minutes: run long probes in the
  background, not with `&`.
- Work in your own worktree; `crazygames/node_modules` there is a
  symlink, never commit it. Commit as `git log -1 --format='%an %ae'`
  gives, small commits, no trailers. **Push the branch after every
  working step.** On 30 November a branch push was seen served on
  driftfever.com for a while (`CLAUDE.md`, last Status entry), so
  every commit you push must load and play as `main` does without the
  switch: before each push, `start/boot.js` or at least a page opened
  with no switch reaching the title without an error. Merge `main` in before the report: the reviewer is
  fixing small things on `main` (`ui/hud.js`, the park's tip, the
  park's first frame) while this runs.

## When done

`review/cars2/REPORT.md`, short, for a phone: what was built, the
tables of the measures with their known answers, every per car number
and why, what his Pixel 9 must confirm, what was cut and why, every
deviation from this brief. If the file cannot be written, put its full
text in your final message. Then a play guide: **driftfever.com/?cars=2**
in his normal browser (his save has every car), which car to try
first, and where on which track to feel the difference. Do not add a
Status entry to `CLAUDE.md`; the reviewer does that at the merge. If
something in this brief turns out to be wrong, stop that part and say
so in the report.
