# Brief: play first, a map, and pedals on touch (29 November 2026)

Branch `crazygames-new-player`, from `main`. Folders: anything under
`game/` the work needs, with two limits: nothing a rival's own driving
reads (`rivals/roster.js` numbers, `rivals/rival.js`), and no change to
any car's handling for keys, pads or the button controls on touch. New:
`game/test/newplay/`, `review/newplay/`. Nothing outside `crazygames/`.
Never push to `main`.

Read `../CLAUDE.md` first, all of it (the Status entries of 22, 23
November most of all), then `../ROADMAP.md`, `../DESIGN.md` and
`briefs/FIRST-MINUTE.md`.

## Why

The author shared the game around and has had **no positive feedback
at all**. Nobody said why; he has been asked. Three decisions of his,
29 November:

1. A brand new player lands **straight in the stunt park, in a fully
   upgraded car, on loan for the park**, "so they can have some fun and
   get used to the game right away".
2. He saw a driving game getting great feedback (a relaxed street
   driving sim, phone screen in landscape) and wants three things from
   its screen: **a semi transparent map in a corner**, **steering by a
   slider** (a thumb drags a knob left and right, part steering, back
   to centre when let go), and **pedals: GO, and BRAKE / DRIFT**.
3. Keep what works: Easy's slide (the assist holds the angle) and round
   2's handling, which on whole presses earns 9 strangers in 10 a star.

The reviewer's warning, given to him, stands as a measure here: a
stick's part steering barely started a slide on round 2's starter
(`review/first/REPORT.md`), and Pro, which gave a player the throttle,
failed on keys (`game/test/controls/release.js`). So the pedals are not
Pro: the slide stays Easy's, and only the throttle stops being
automatic on touch.

## What to build, in priority order

Each behind its own switch until the author has played it; without the
switches the game is `main`'s, to the bit and to the pixel.

1. **Play first** (`?start=park`). A visitor with an empty save (no
   career run, no park level, nothing bought) opens the page and is
   driving in the stunt park, no click, in the drift build (the cover
   car: amber, tri-blades, violet glow) with every upgrade, as a loan:
   - nothing about the loan is written to the save as owned or bought;
     their garage is the starter as today;
   - the prompts (steer, slide, brake) come as they do now for a new
     player's first run of the park; the challenge list is one press
     away as now;
   - leaving the park shows the title, with one line saying the car was
     a loan and the career is where they earn their own, and CAREER
     start here as the main button;
   - park levels won in the loan pay as normal. Report the coins a
     newcomer earns in their first three minutes; if that is more than
     the second car's price, propose a cap and say why, do not set one;
   - a returning player (anything in the save) opens on the title as
     today; HOW TO PLAY and the career are unchanged;
   - sound starts at the first tap, as browsers require; say what a
     player hears before it;
   - the drift build is the fastest car: measure scripted strangers in
     the park in the loan against the starter, on touch and keys (wall
     contacts, spins, challenge levels reached in 3 minutes). If the
     loan is worse for a newcomer, say so and say which car or how many
     upgrades would be better; do not change the brief's car on your
     own.
2. **The corner map** (`?map=1`). Semi transparent, in a top corner,
   in every run and the park: the track or park outline, the player as
   the clearest mark, a rival and a ghost as smaller marks, the next
   checkpoint. It must not cover the score, the HUD buttons or any
   touch control at 390x844, 844x390, 800x450 and 1280x720, and it
   must not break the readability rule (the road ahead stays clear and
   the player's car the most findable). Cheap: draw the outline once
   per track on a 2D canvas or in the DOM, move the marks each frame;
   no new 3D geometry. Its own work per frame on the low tier, measured
   on both backends.
3. **Slider and pedals on touch** (`?pads=2`), as in his picture: a
   steering slider at the bottom left (the knob follows the thumb,
   -1 to +1, springs back to centre when let go), and at the bottom
   right a GO pedal and a BRAKE / DRIFT pedal, big and labelled. GO
   holds the throttle; with GO let go the car rolls and slows. BRAKE /
   DRIFT does what DRIFT / BRAKE does today: on its own it brakes, with
   steering it slides, and the slide is Easy's. Touch only; keys and
   pads are unchanged.
   - The starter on round 2's handling is tuned for whole presses. Make
     part steering work on it as a touch profile layered like `FIRST`
     (never `TUNE` for every car): a small slide of the thumb is a
     gentle turn, and a slide can be started and held at part steer.
   - Ghosts on this profile get their own key and revision, as `first:`
     did; old ghosts are not raced against it.
   - Measure with scripted strangers on a phone (`game/test/first/`'s
     harness, a stranger's thumb on the slider: late, overshooting,
     sometimes let go, GO held most of the time and lifted when unsure),
     on track 1 from an empty save: the slider and pedals must do at
     least as well as today's buttons (star in at least 9 of 10,
     contacts a lap no worse than 2, put backs no worse than 0 median).
     If they cannot, stop and say so with the numbers.

Not this round: keys or gamepads, rivals, star targets, prices, sound.

## Rules

1. **The switches.** Without `?start=park`, `?map=1` and `?pads=2`
   every frame of the title and a race is `main`'s (`look/switch.js`
   as shipped) and every recorded run, ghost and rival race replays to
   the bit (`park/same.js`, `controls/easy.js`).
2. **Saves are additive.** Nothing in a save is changed or dropped;
   the loan never reaches a save.
3. **Instant.** Initial download at or under 4 MB, the first frame no
   later than `main`'s, nothing fetched before the first tap that
   `main` does not fetch.
4. **Both backends, both tiers.** New drawing is read back on WebGL 2
   and WebGPU (`game/test/webgpu/lib.js`). His Pixel 9 has drawn
   nothing for geometry built unlike the particles; the map is 2D for
   that reason too. List everything his phone must confirm.
5. Every tunable named in a block at the top of its file with a
   comment. Australian spelling, no em or en dashes, model names and
   session identifiers never in commits, code or comments.

## Measures, each with a known answer that can fail

1. Play first: from an empty profile, by real touches at 390x844 and
   keys at 1280x720, the first frame after boot is the park with the
   loan car, no click; the save after leaving holds no loan; a returning
   save opens on the title. Known answer: `main` opens on the title.
2. The loan for a newcomer, as in priority 1, with the starter as the
   comparison.
3. The map: present in every run and the park at four sizes, covering
   no button or control, marks where the cars are (read back from the
   picture). Known answer: the map placed over the score is caught.
4. The pedals: the stranger table as in priority 3. Known answer: the
   slider with its spring back removed (the knob stays where let go)
   reads worse on the table's own numbers.
5. Nothing else changed: `look/switch.js`, `park/same.js`,
   `controls/easy.js`, `controls/default.js`, `start/check.js`,
   `start/boot.js`, `ready/sizes.js`. Restore other rounds' review
   files with `git checkout -- review/<round>` after running them.

Look at your own frames after every step, at 390x844 and 1280x720. If a
stranger watching the first minute would not want to keep playing, it
is not done.

## How to run things here

- From `crazygames/`, with `PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`.
  2 cores: timing only side by side in one run, with the GPU process
  and the page pinned (`look/cost.js`).
- Probes stub the frame loop and advance with `R.runFrames`
  (`game/test/feel/lib.js`), which asks for `controls=easy` and
  `first=1` unless a probe names them: name `first=2` to get the
  handling that ships.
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

`review/newplay/REPORT.md`, short, for a phone: what was built, the
tables of the measures with their known answers, what his Pixel 9 must
confirm, what was cut and why, every deviation from this brief. If the
file cannot be written, put its full text in your final message. Then a
play guide: open **driftfever.com/?start=park&map=1&pads=2** in a
private tab (an empty save), play two minutes in the park, leave, play
career track 1; then the same without `&pads=2`. The question: which
would a stranger keep playing? Do not add a Status entry to
`CLAUDE.md`; the reviewer does that at the merge. If something in this
brief turns out to be wrong, stop that part and say so in the report.
