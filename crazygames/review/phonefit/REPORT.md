# Phone fit, 19 December 2026

`briefs/PHONE-FIT.md`, on the local branch `crazygames-fit` from main at
06e02c7, never pushed. Pictures in `before/` (06e02c7) and `after/`,
named `<size>-<language>-<what>.png`; probe logs in `logs/`.

## 1. The reactions picker on a taller phone on its side

**Fault.** With live on, at 852x393, 874x402, 956x440 (an iPhone from
the Home Screen) and 844x390 (Android), the open picker was three
columns of 64 px, four rows deep, straight up from HORN, and reached
the top of the screen over the speed, R and the list button
(`before/*-picker.png`). In all three languages.

**Why that band.** Between the top row (the list button's foot, 82 px
down) and HORN's top (167 px down at 852x393, 162 at 375 px tall) there
are 76 to 80 px: two rows of 36 px only just fit at 393 and do not at
375. Above the car's box (its top 193 px down at 852x393) the band is
free from side to side.

**Fix** (`game/index.html`, the media block for a phone on its side
375 to 500 px tall and over 700 wide). The ten are one row straight
over HORN and the reactions button, 8 px above them, ending at the
button's right edge: 600 px wide, or the room inside the safe area
less 20 px each side if that is less. Each reaction is as wide as its
longest word (auto columns, breaking between words only; equal tenths
broke ¡Sígueme! in two) and never under 44 px. While it is open the
park's readout, the next star's line and the best shape line step
aside, as on a short phone (the readout's foot is 127 px down at
852x393, the picker's top 119). Nothing else moves. A desktop keeps
its three columns over the horn.

**Measured.**
- `iphone/fit.js`, live on, at the four sizes, 800x450 and 1280x720,
  in English, Spanish and Chinese: no finding but the race countdown's
  "total over vs" (one size a run; part 4 below). On 06e02c7: speed,
  R and the list button over the picker at 852x393, 874x402 and
  844x390, R and the list at 956x440 (`logs/fit-06e02c7-...`).
- The full `iphone/fit.js` in English with live on, 28 sizes: 224
  passes, 0 failures (`logs/fit-full-en-live.txt`). Its own known
  answer (1caeaf5) could not run: this worktree's history is shallow
  (66 commits) and does not hold that commit.
- `live/buttons.js` 24 of 24: the picker opens 8 px above its button
  at 915x412 (the brief's bar 16). Its farthest reaction is now 467 px
  from the button there (a row is wider than a block): the cost.
- `phonefit/picker.js` (new): the picture, and every reaction's words
  inside its button with no Latin word broken across two lines, at the
  four sizes in three languages: 12 of 12. Known answer: f5f06f0 (the
  row in equal tenths) breaks ¡Sígueme!; 06e02c7's block breaks
  Spanish words at all four sizes.

## 2. The results on a small phone on its side

**Fault.** `iphone/fit.js` checks only the career results' buttons
and small text, so nobody saw the lines. Measured line by line
(`phonefit/results.js`, new: every text line inside the screen and its
safe area and not cut by a box hiding its overflow; buttons; no
scrolling; no text under 12 px; a race against Kestrow and a career
run, at all 28 sizes): on 06e02c7 a race's table ran 20 to 60 px past
the right edge of its panel at 568x270 and 667x375 (KESTROW, his
numbers, BEST MARGIN), and **far more than the brief said**: BEST
MARGIN, CLEAN 0 OF 12 and BEST CHAIN were cut at their third of the
panel on nearly every phone on its side and at 800x450, in Spanish
also MONEDAS and DERRAPE and upright at eight sizes (mejor margen,
mejor combo), and a career run's last mission was cut at the panel's
foot at 568x270. In Chinese the table fitted; the best margin's number
(-2,662) and 零失误 0/12 ran past their thirds at 568x270 and 667x375.

**Fix** (`game/index.html`):
- the small labels under the results' numbers wrap rather than cut, at
  every size (the cause of most of it);
- on a phone on its side, the results' panel is as wide as the room
  beside the side panel allows, up to 280 px (it was 34 per cent of the
  width, 220 at 568), and the race table's row names wrap;
- on touch, where there is no key legend, the panel runs down to the
  safe area (it kept 48 px free for the legend);
- under 375 px tall, the labels' letter spacing is 0.02em (was 0.08),
  so monedas fits its third at 568;
- the shop line (WINE PAINT, your coins buy it now, 60) wraps rather
  than lose its price to an ellipsis (seen at six sizes in English and
  Spanish).
No word was shortened.

**Measured.** `phonefit/results.js` at 28 sizes, two results each, in
English, Spanish and Chinese: 168 of 168 clean (`logs/results-all-*`).
Known answer: 06e02c7 at 568x270, 874x292 and 667x375 has 6 faulty
results screens in English, 6 in Spanish, 4 in Chinese: caught. The
probe judges a cut top to bottom past 3 px, as a glyph box stands a
px or two proud of the ink (the phone's CJK face most).

**Also run, all passing:** `live/together.js` 35, `menus/check.js`,
`newplay/runfit.js`, `ready/sizes.js`, `baseline/handling.js`
(unchanged: 16 cars, every number the same), `park/same.js`. Their
shared outputs were put back to their committed versions.

## 3. The title on an iPhone on its side in Safari (the reviewer's addition)

**Not reproduced: the title does not scroll on 06e02c7.** The 7 December
Status line ("the title at 290 px tall, which still scrolls") was
written a day before the menus round (8 December), which rebuilt the
title as tiles and made `menus/check.js` judge that nothing scrolls at
every iPhone size; it passes here too.

`phonefit/title.js` (new) measures what `menus/check.js` does not: the
safe area (it judges the screen's edges only), 852x290 (the height
`start/iphone.js` plays Safari at, not in `iphone/sizes.js`), a first
visit's title (CAREER, start here) and the title with the language
choice open, as well as a save with a little in it. At the 28 sizes
and 852x290, three states each, in English, Spanish and Chinese: no
scrolling, every button inside the safe area, no two overlapping, the
wordmark over none, no text under 12 px (`logs/title-all-*.txt`, and
852x290 in all three languages). **The known answer the reviewer asked
for, a check that fails on 06e02c7, cannot be given honestly**: run on
06e02c7 at the ten shortest sizes in English and Spanish it finds 0
faults (`logs/title-06e02c7-*.txt`), and nothing in the game was
changed for this part. The probe's own known answer is `--try` (a
wordmark 160 px tall): at 874x292 and 852x290 the ways in scroll, the
bottom row leaves the safe area and the rows overlap the icon row,
caught. Pictures: `after/*-title-first.png` and `*-title-langs.png` at
568x270, 852x290 and 874x292 in three languages (06e02c7 is the same).

**Seen, not changed** (outside the ask): at 568x270 the two columns are
too narrow for some names with their marks: "Rivals" and "Garage" lose
their RACE and NEW CAR marks to an ellipsis, in English "Daily drift",
"Stunt park" and "Track Lab" too (`menus/check.js` reports these as cut short). A
wider panel at that size (the world beside it matters little on the
title) would give them back.

## 4. The race countdown's "total over vs" (the reviewer's addition)

**What it was: real, but not a layout fault; a stale animation the
probe sometimes caught mid-way.** `iphone/fit.js` measures the race's
countdown stage 20 frames and 380 ms after it asks for the race. A
diagnostic copy of the probe (the same steps, recording the total's
classes and animations at that moment and every change of its class
from the moment the race was asked for) ran three times at 375x667,
393x852, 440x956, 568x270, 874x402, 844x390, 852x393 and 956x440 with
live on (`logs/countdown/before-run*.txt`):
- **in all 24 races the new race's total popped 461 to 527 ms after
  the race began, with no score at all.** The career run before it
  had ended (`finishNow`) by banking a chain, which sends the number
  flying to the total (`fly` in `ui/hud.js`, 560 ms). Starting the
  race took the flying number away (`hud.reset`), but removing an
  element does not stop its animation: it finished on its own and its
  `onfinish` popped the total of the race that had just begun.
- The pop is 0.38 s from 1.35 times the total's size, about its
  centre (`totalPop` in `index.html`). In 2 of 24 the probe's sample
  fell inside it (1.35 and 1.23 times), and in 1 of those the total's
  glyph box reached 2 px into the points pill (852x393: its foot at
  47.0, the pill's top at 45): the one "total over vs" failure in the
  three runs. When it falls is the race between the probe's 380 ms
  of real time and the flight's 560: hence a size or two a full run,
  never the same ones.
- On screen it is a "0" that jumps once, half a second into a
  countdown, for no reason. A player meets it only by starting a run
  within 560 ms of a chain banking, which the results' 0.7 s lockout
  mostly prevents; the overlap itself is the glyph box, which stands
  proud of the ink.

**Fixes, both.**
- The game: `hud.reset` cancels a flying number's animations before
  taking it away, so its finish never fires and the new run's total
  never pops (`ui/hud.js`; no physics, score or save involved). After
  it, the same three runs (`logs/countdown/after-run*.txt`): **0 pops
  and 0 overlaps in 24 races**, against 24 pops, 2 sampled mid-pop and
  1 overlap before.
- The probe: `iphone/fit.js` now measures the total as it settles (it
  finishes the total's running pop before each sample), because the
  pop is a moment by design and a real banked chain in a later stage
  could be caught the same way. Control: with the HUD before the fix
  (06e02c7's `ui/hud.js`) put back, the settled `fit.js` passes the
  eight sizes in two runs out of two (`fit-settled-old-hud-run*.txt`);
  with both fixes, three out of three (`fit-settled-run*.txt`).

## At the last commit

`iphone/fit.js` in full, English, live on, 28 sizes, with the HUD fix:
224 passes, 0 failures (`logs/fit-full-en-live-final.txt`);
`newplay/runfit.js` and `clean/firstminute.js` pass after the HUD fix.
Every shared review file the probes write was put back to its committed
version; this folder holds the results.
