# The iPhone in Safari

Written 7 December 2026 for a build session on the branch `crazygames-iphone`.

## Why

Most phone players will be on an iPhone, and nearly all of them will play in Safari with its bars showing. They will not add the game to the Home Screen. A play tester on an iPhone held on its side, with Safari's bars and tab bar showing, had about 290 px of height for the game. His words were: "so much stuff on the screen lol dunno where to look". His screenshot showed four things:

- the goal readout across the left of the screen;
- BRAKE drawn over the map;
- the map and the list button touching;
- the score's label hidden.

Some of this was fixed on main this morning (commit 867508c; see the last two Status entries of `crazygames/CLAUDE.md`):

- every `vh` in `index.html` now has a `dvh` twin;
- under 340 px tall, the map is hidden and the readout and slider are smaller;
- on Safari, the full screen button explains how to add the game to the Home Screen.

That is a start, not an audit. The author wants **the iPhone in Safari to be a good experience in its own right**: on-screen messages placed where they do not interrupt play, and nothing over the road ahead.

## Read first

Read these before writing any code:

- `crazygames/CLAUDE.md`, in full. It governs this folder.
  - **The driving baseline section binds you.** Nothing here may change how a car drives. `game/test/baseline/handling.js` must pass unchanged.
  - The Status entries from 4 to 7 December cover the HUD fits, the clean first minute, the guided goals, the phone's best shape and the iPhone.
- `crazygames/ROADMAP.md`.
- The HUD (`game/src/ui/hud.js`), its styles (`game/index.html`), the onboarding (`game/src/ui/onboard.js`), the pedals (`game/src/input/pads.js`) and `game/src/ui/fullscreen.js`.

## The job

1. **The sizes.** Establish the CSS viewport sizes an iPhone's Safari gives a page, from current sources (Apple, WebKit, or well-sourced measurements), not from memory. Write each source and the date you read it into your report. Cover:
   - devices: from the iPhone SE to the Pro Max;
   - upright: with the bottom address bar compact and expanded;
   - on its side: with and without the landscape tab bar.

   Also find the safe-area insets on its side (the notch or Dynamic Island on one side, the home indicator at the bottom). Chromium cannot produce `env(safe-area-inset-*)`, so find a faithful way to simulate those insets in the probes.

2. **The audit.** At each size, from an empty save (`start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2`, touch on), list everything a new player sees in the first five minutes:
   - in the park: the guided goals and their DONE pop, the readout, level-won pops, the idle purpose line, the full screen nudge line, the turn icon, the map, the buttons, the slider and pedals;
   - through the arch: the countdown's heading and missions, the run's first line, callouts, the goal line under the total;
   - the results.

   For each element, give where it lands, how long it stays, and what it covers.

3. **The rule.** Define the region that must stay clear: the road ahead of the car and the car itself, and say how you derived it. Then define where messages may live: the edges and corners not used by the thumbs.

4. **The fixes.** Move, shrink, shorten or time messages so the rule holds at every size. Prefer one clear place for messages over many. Keep text legible: no text under 12 px. Thumbs must keep their controls, and the controls must stay clear of Safari's own swipe areas at the edges.
   - Do not hide information a new player needs, such as the goal.
   - Desktop and Android must not get worse. Measure them too: 1280x720, 844x390, 390x844, and CrazyGames' 800x450.

5. **The probe.** Write one probe that checks the rule and the fits at every size, with a known answer that fails on main before your changes, as every probe here carries. Rerun the regressions that apply: `baseline/handling.js`, `park/same.js`, `start/boot.js`, `start/iphone.js`, `start/orient.js`, `newplay/runfit.js`, `park2/hudfit.js` (it fails on main at 844x390 under `?clean=1`; that failure is known), `park2/goalfit.js`, `park2/guide.js`, `clean/firstminute.js`, `ready/sizes.js`, `journey/tenminutes.js`.

## Rules for this session

- **Work only in `/home/claude/wt-iphone` on the branch `crazygames-iphone`. Never push anything to GitHub, not the branch and not main.** On this repository a push to any branch deploys driftfever.com to every player. Commit locally after every working step. The reviewer merges.
- Commit with `git -c user.name="SnapHit" commit`. Use no trailers, model names or session ids.
- No new address switch: your work becomes the default when merged, by the author's standing word. Change nothing outside `crazygames/`.
- Every claim must be measured, and every probe needs a known answer that can fail. Report worst cases and counts, not only medians.
- The sandbox has 2 cores. Set `PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`. After a run, restore the review files you do not mean to keep: `git checkout -- crazygames/review; git clean -fdq crazygames/review`.
- Use Australian spelling, no em or en dashes, and sentence case.
- At the end, add one Status entry to `crazygames/CLAUDE.md` and write `crazygames/review/iphone/REPORT.md`. The report covers:
  - the sizes and sources;
  - the audit before and after, as a table;
  - what moved and why;
  - what could not be measured without a real iPhone.

  Then stop and report.
