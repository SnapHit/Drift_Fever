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
