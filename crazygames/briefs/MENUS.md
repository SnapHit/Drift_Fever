# The menus

Written 8 December 2026 for a build session on the branch `crazygames-menus`.

## Why

The author, after a desktop play on 8 December: the game is "genuinely excellent ... probably one of the best html browser games on the market". The menus are what is left looking like a web page: a column of rounded cards in the middle of the screen, each with a small grey line under its name.

He wants the menus on desktop and phone to take their inspiration from the menus of the most popular game of the year, a big open world crime game his players will know well. He sent six photographs of its menus on a television. What they show, in words (the pictures are not in the repository; they are another company's artwork):

- **A list down the left, plain words, not cards.** Six to nine items, one per row, in a clean sans serif in mixed case, with a small line icon before each word. The chosen row has a solid light bar behind it, full width of the column; the others sit on the dark panel with nothing around them.
- **The world stays on the right.** The left column is a dark translucent panel about a third of the width; the right two thirds show the scene (a map, a photo, the car), so the menu feels part of the game, not a page over it.
- **A key legend at the bottom right.** Every action the screen takes, in condensed capitals, each followed by its button glyph: "SELECT ✕ BACK ○", "PURCHASE ✕ BACK ○", "RECENTER L3 · 3D VIEW R3 · ADD MARKER □ · CLOSE MENU ○". Nothing else on screen explains the controls.
- **Tabs across the top, stepped with the shoulder buttons.** "L1 · CONTROL SCHEME · CONTROLLER · GAMEPLAY · DISPLAY · ... · R1", the chosen tab lit; or "L1 JASON & LUCIA · MAP · BRIEF · PROGRESS R1" over the map.
- **A detail panel for the highlighted item.** In the store, a big picture of the item, its name in tall condensed capitals, two lines of description and a price; in the map, a card with the place's name, a line of description and three rows of figures (security, take value, key valuables).
- **Headings in tall condensed capitals** ("ROBBERIES", "SETTINGS", "CAMERA", "GANADO RETRO BUILD"); items and descriptions in plain mixed case.
- **A row of picture tiles** for things to buy, the chosen tile with a white border and a little lift.
- Money top right, small: two figures with their icons.

## What to make

The game's own menus, rebuilt in that spirit, on every screen that is a menu: the title, the career, the rivals, the garage, the stunt park's list, the Track Lab, HOW TO PLAY, the results.

- **Layout.** On a desktop and a phone on its side: a left column panel with the list, the game's live 3D backdrop showing on the right (the title already draws the car drifting behind; keep it, and give each screen a fitting backdrop where one is cheap: the showroom car for the garage, the track for a career track, the rival's car for a rival). A detail panel on the right for the highlighted item where there is something to say (a career track's stars, best and missions; a rival's car, track, laps and prize; a park challenge's levels; a car's numbers and price).
- **Upright on a phone**: the list across the bottom half, big enough for thumbs (rows at least 48 px), the backdrop above; the detail folds into the row or a short panel. Measure it at the sizes in `game/test/iphone/sizes.js`.
- **The key legend**, bottom right, on every menu: on a keyboard "SELECT ENTER · BACK ESC" and whatever else the screen takes (Q E for tabs, F full screen); on a gamepad the pad's glyphs (A, B, LB, RB); on touch nothing (the rows speak for themselves). Use the same key caps the game already draws (`kbd` in `index.html`). This replaces the title's keys line and the ESC chips on the back arrows from 8 December.
- **Tabs** where screens are siblings, stepped by Q and E on a keyboard and the shoulder buttons on a pad (and tappable): the career's three chapters; the garage's sections (Cars, Paint, Wheels, Glow, Smoke, Upgrades); the rivals' six. Decide what earns tabs and say why.
- **Type.** Headings in tall condensed capitals, items in a clean sans serif. **No outside fonts**: zero external requests is a hard rule. Use the system's condensed faces with a stack that degrades well, or draw a condensed face as an asset already in the build if one with a commercial licence exists (record it in `ASSETS.md`), or set the headings from the wordmark's own lettering style. Measure what each platform actually renders.
- **Colour.** Keep the game's own identity: the orange and red wordmark, amber, the dark navy panels. The chosen row's bar may be light, as theirs is, or the game's amber; pick by contrast and say why.
- **Navigation.** Everything stays reachable by keys and pad (`ui/padnav.js`, `KEYNAV` and the pad) and by touch and mouse. The ring becomes the highlight bar: one look for the chosen row whatever the device. Up and down move in a list; left and right move between the list and the detail or along tiles; ESC and B go back; ENTER and A choose.

## What not to do

- **Copy nothing of theirs**: no artwork, logo, fonts, icons, wording or colour scheme lifted from that game, and never name anything after it (`crazygames/CLAUDE.md`, hard constraints). The layout ideas (a list on the left, a key legend, tabs, a detail panel) are common to many games and are what to take.
- Do not change the physics, any tune, the score or a save (`game/test/baseline/handling.js` must pass unchanged; `park/same.js` must pass).
- Do not slow the boot: the title is drawn before the renderer is ready (`start/boot.js`). Keep the initial download under 20 MB and the title's first paint as quick as it is now.
- Do not add a new address switch: when merged this is the default. Keep `?start=title`, `?clean=1` and the rest working.

## Read first

- `crazygames/CLAUDE.md` in full, especially the Status entries from 4 to 8 December (the clean first minute, the iPhone in Safari, the desktop by keys).
- `game/src/ui/screens.js` (every menu), `game/index.html` (their styles), `game/src/ui/padnav.js`, `game/src/main.js` (`showMenu`, `onAction`), `game/src/garage/showroom.js`.

## Measure

Every claim measured, every probe with a known answer that fails on main as it stands (commit f4721cc):

- one probe that opens every menu at 1280x720, 800x450, 844x390, 390x844 and the iPhone sizes, and checks: nothing scrolls to reach a needed control; nothing overlaps; text at least 12 px; every button reachable by keys and pad (`ready/pad.js` already walks the pad); the key legend shows the keys the screen really takes on a keyboard, a pad's glyphs on a pad, nothing on touch;
- pictures of every menu before and after at 1280x720 and 844x390, into `review/menus/`;
- regressions: `baseline/handling.js`, `park/same.js`, `start/boot.js`, `desktop/keys.js` (update it to the new legend), `ready/pad.js`, `ready/sizes.js`, `journey/tenminutes.js`, `iphone/fit.js` (its results stage), `play13/check.js`, `first15/page.js`, `first15/nextcar.js`, `retention/heading.js`, `garage/` (its probes walk the garage's sections).

## Rules for this session

- **Work only in your worktree on the branch `crazygames-menus`. Never push anything to GitHub**, not the branch and not main: on this repository a push to any branch deploys driftfever.com to every player. Commit locally after every working step. The reviewer merges.
- Commit with `git -c user.name="SnapHit" commit`; no trailers, model names or session ids.
- Change nothing outside `crazygames/`.
- When done: a Status entry in `crazygames/CLAUDE.md`, and a report (what changed and why, before and after pictures, probe results, what could not be measured, open questions for the author).
