# Brief: a park twice the size, and a faster loan (30 November 2026)

Branch `crazygames-park-2`, from `main`. Folders: `game/src/park/`,
`game/src/env/park.js`, `game/src/tune.js` (`LOOP.PARK` and
`NEWPLAY.LOAN` only), `game/src/ui/map.js` (only if the park's outline
needs it), `game/src/main.js` (wiring only), `game/test/park2/`,
`review/park2/`. Nothing a rival, a career run, the daily or the Lab
reads. Nothing outside `crazygames/`. Never push to `main`.

Read `../CLAUDE.md` first, all of it (the Status entries of 14
November, the playground round, and 29 and 30 November most of all),
then `../ROADMAP.md`, `briefs/PLAYGROUND.md`, `briefs/NEW-PLAYER.md`
and `review/newplay/REPORT.md`.

## Why

The author's word, 30 November, after playing the new player round
on his phone: the slider and pedals are "definitely the way forward",
and the stunt park is where a new player now lands, in the loaned
drift build. He asked for two things here:

1. **The stunt park at least twice as big, filled**: about twice the
   area (300 by 200 m today, so about 425 by 285 m), with new things to
   try in the added space, not the same eight spread thinner.
2. **The loan about 30 per cent faster**: the drift build as lent in
   the park (`NEWPLAY.LOAN`) only. A drift build bought in the garage,
   every other car and every rival are unchanged.

While this runs, the reviewer is putting three things on `main`: the
slider and pedals, the corner map and the park start as the default
(each switch's old state still on the address: `?pads=1`, `?map=0`,
`?start=title`), the brake pedal labelled BRAKE, and the brake
reversing the car when it is stopped. Merge `main` in before you
measure the loan and before the report.

## What to build, in priority order

1. **The park, twice the area.** Keep the eight challenges, their ids
   and the meaning of every level in a save (`park.won`); a level won
   stays won. Their places may move. In the added space, at least two
   new things to try, each a challenge with bronze, silver and gold
   paid once, numbers and coins in `LOOP.PARK`, chosen for a thumb on
   the slider and pedals in the loan: for example a long outer loop
   marked by cones to link a drift all the way round, a tight cone box
   to spin in, a second long wall. The physics' rules from the
   playground round stand (every solid round and at least 3.2 m
   through, the ground flat). From the start, at least three things to
   try must be readable within five seconds at 390x844, by day and at
   night (the playground round found the park sparse at night at
   speed). The grand tour counts the new places too.
2. **The loan, about 30 per cent faster.** Top speed on a straight
   and acceleration from a standstill to 100 km/h, each about 30 per
   cent better than the loan on `main`, in `NEWPLAY.LOAN` and layered as
   its handling is (never `TUNE`, never the roster). Say which numbers
   moved and why. Round 2's held turn caps a held steer at its cruise,
   so most of the gain shows on straights: measure where it shows.

Not this round: the career, rivals, the garage, prices, sound, the
controls.

## Rules

1. **Everything else is `main`'s.** Every career run, ghost and
   rival race replays to the bit (`park/same.js`, `controls/easy.js`);
   the title and a race are `main`'s to the pixel (`look/switch.js`).
2. **Saves are additive.** Nothing in a save is changed or dropped;
   the loan never reaches a save.
3. **Instant.** Initial download at or under 4 MB, the park's first
   frame no later than `main`'s. The low tier's own work a frame in
   the park at most 10 per cent over `main`'s park, on WebGL 2 and
   WebGPU (`game/test/webgpu/lib.js`); say what it is at night on the
   high tier.
4. New drawing is built as the particles and the park's existing
   pieces are, since his Pixel 9 drew nothing for geometry built
   otherwise, and is read back on both backends.
5. Every tunable named in a block at the top of its file with a
   comment. Australian spelling, no em or en dashes, model names and
   session identifiers never in commits, code or comments.

## Measures, each with a known answer that can fail

1. The park's area at least twice `main`'s, every challenge reachable
   and won by scripted hands with a phone's inputs on the slider and
   pedals, bronze in the loan (gold where it can be). Known answer: a
   challenge's place moved inside a solid is caught.
2. A save from `main` with park levels won keeps every one, and a level
   reached again pays nothing twice. Known answer: a level's id renamed
   loses it, caught.
3. The loan: top speed and 0 to 100 km/h against `main`'s loan, and
   ten scripted newcomers in the park for three minutes
   (`newplay/loan.js`, as shipped, the slider and pedals): wall
   contacts, hard hits, spins, put backs, levels and coins, against
   `main`'s loan and the starter. **If the faster loan is worse for a
   newcomer than `main`'s loan on put backs or levels, say so with the
   numbers and propose the speed that is not; do not ship worse.**
   Report coins in the first three minutes against the light hatch's
   2,500. Known answer: the loan's speed left as it was reads as no
   faster.
4. The map shows the whole new park and covers no control
   (`newplay/map.js`).
5. Nothing else changed: `look/switch.js`, `park/same.js`,
   `controls/easy.js`, `start/check.js`, `start/boot.js`. Restore other
   rounds' review files with `git checkout -- review/<round>` after
   running them.

Look at your own frames after every step, at 390x844 and 1280x720, by
day and at night. If a stranger landing in the park would not want to
drive to something within five seconds, it is not done.

## How to run things here

- From `crazygames/`, with `PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`.
  2 cores, shared with the reviewer's own probes: timing only side by
  side in one run, with the GPU process and the page pinned
  (`look/cost.js`).
- Probes stub the frame loop and advance with `R.runFrames`
  (`game/test/feel/lib.js`), which asks for the old controls and
  starter unless a probe names them; read it after merging `main`, as
  the reviewer is adding the new switches' old states to it.
- On WebGPU pages poll with `page.evaluate`, not `waitForFunction`; a
  fresh browser per page, and retry when the device never comes.
- `start/check.js` stops on its park screenshot's 30 s timeout in
  software; raise it for a run, do not commit it.
- A foreground command dies at ten minutes: run long probes in the
  background.
- Work in your own worktree; `crazygames/node_modules` there is a
  symlink, never commit it. Commit as `git log -1 --format='%an %ae'`
  gives, small commits, no trailers. **Push the branch after every
  working step.** Merge `main` in before the report.

## When done

`review/park2/REPORT.md`, short, for a phone: what was built, the
tables of the measures with their known answers, what his Pixel 9 must
confirm, what was cut and why, every deviation from this brief. If the
file cannot be written, put its full text in your final message. Then a
play guide: open **driftfever.com/?park=2** or whatever switch you put
it behind (a switch is needed until he has played it; without it the
park is `main`'s) in a private tab, drive the loan for three minutes,
and say whether the park is worth exploring. Do not add a Status entry
to `CLAUDE.md`; the reviewer does that at the merge. If something in
this brief turns out to be wrong, stop that part and say so in the
report.
