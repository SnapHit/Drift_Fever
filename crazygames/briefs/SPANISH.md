# Brief: Spanish (es)

18 December 2026, by the author's word: "I want to go ahead with the
Spanish language option now." It is built on the language system the
Chinese round made (`briefs/CHINESE.md`, `review/zh/REPORT.md`,
`game/src/i18n/`). Read `crazygames/CLAUDE.md` first, then the Chinese
brief and its report, then this.

Work on the local branch `crazygames-spanish` in its own worktree.
**Never push a branch** (push is the deploy, and the reviewer's).
Commit locally after every working step.

**Be economical.** The author's weekly allowance is nearly spent. Do not
rerun a whole probe suite to check one fix: rerun the sizes or states
that failed, and run each full suite once at the end.

## What the player gets

1. **The whole game in Spanish** for a player whose browser's first
   language starts `es`: everything the Chinese round put in the table,
   in neutral Latin American Spanish (es-419). Use `tú`, never
   `vosotros` or `usted`, and no regional slang. Use words read the same
   in Mexico, Argentina, Colombia and Spain: `auto` for car (not `coche`
   or `carro`), `derrape` and `derrapar` for drift, `garaje`, `carrera`,
   `monedas`, `estrellas`. Short, punchy, game-like, the way a teenage
   player writes it, never word for word. Keep a glossary at the top of
   `es.js` and use it everywhere. Use inverted marks (`¡`, `¿`) and
   accents properly, in capitals too (`ÁREA`, `DERRAPE`, `AÑO`).
2. **Three languages, one choice.** The title's language tile today
   toggles between two languages. With three it becomes a choice: the
   tile shows the current language's short name and a press offers
   English, Español and 中文, each written in its own language. Keep it
   one press to open and one to choose, reachable by touch, mouse, keys
   and gamepad (`ui/padnav.js`), within the bottom row's existing size
   at every size the probes use. It switches at once, without a reload,
   as Chinese does. `?lang=es` chooses too and is remembered. The first
   visit picks by the browser's **first** language: `es` means Spanish,
   `zh` Chinese, anything else English. The choice is the same
   `driftfever.cg.lang` the reset already keeps. `<html lang>` is `es`.
3. **English and Chinese are untouched.** Every English frame, word and
   layout is the build before, to the pixel where a probe can tell.
   Chinese is unchanged apart from the language tile. The physics,
   scoring, saves, ghosts, rivals, the live protocol and the Worker are
   not touched: `baseline/handling.js` and `park/same.js` pass unchanged.

## The hard part: Spanish is long

Chinese ran shorter than English, so its round never stressed the tight
layouts. Spanish typically runs a fifth to a third longer, and the phone
layouts have under 10 px to spare in places (the iPhone in Safari on
its side, the park's readout and goals, the pedals' labels, the
results, the reactions' picker, the world's beams). The rules:

- **Shorter wording first.** Pick a shorter Spanish phrase over a
  smaller type size. Never go under the game's 12 px floor, and never
  ellipsize a line a player needs to read.
- A layout change made for Spanish stays scoped to `html[lang="es"]` so
  English and Chinese do not move.
- The world's canvas words (beams, floor lines, the arch, signs) are
  fitted to their spans. Measure the squeeze per line against the
  English line it replaces (`zh/world.js` does this for Chinese); a
  Spanish line squeezed past what English already is gets a shorter
  wording.

## Stays as it is (say so in the report)

- The wordmark, the studio lockup, rival names, `GG`, `VS`, `km/h`,
  numbers, key caps, the build label, room codes and track codes.
- **Player names in the live park stay A to Z, 0 to 9 and spaces**
  (`live/names.js`, the Worker's checks): accents and `ñ` in typed
  names need a protocol and Worker change. Propose it; do not build it.
- The content pages, `/about/`, `llms.txt`, `SUBMISSION.md`, anything
  outside `crazygames/`.

## Measure (probes in `game/test/es/`, each with a known answer that can fail)

1. **`es/coverage.js`**: the same walk as `zh/coverage.js`, with
   `?lang=es`, at 390x844 and 1280x720. Spanish uses Latin letters, so a
   leftover cannot be found by alphabet: a visible text that is
   identical to the English walk's text in the same place, or a word
   from an English word list, is a finding, unless it is on the short
   allowlist above or the same word in both languages (`GG`, `km/h`,
   `Drift Fever`). Design it so it can see the failure. Known answer:
   `?lang=en` read as if it were Spanish fails with hundreds. Zero is
   the bar.
2. **`es/keys.js`**: the same keys and slots as `en.js`, every value a
   string, no em or en dash, every key the code asks for present. Known
   answer: a broken copy is caught.
3. **`es/switch.js`** (or `zh/switch.js` extended): a first visit with
   `['es-MX','es']` lands in Spanish, `['es-ES']` too, `['en-AU','es']`
   in English, `['zh-CN']` in Chinese; the tile opens the choice and
   each of the three switches at once and is remembered; `?lang=es`
   wins and is remembered; a `RESET.GEN` change keeps it. `zh/switch.js`
   must still pass.
4. **`es/world.js`**: every world line in Spanish, its squeeze against
   the English line, with pictures of the park's words by day and at
   night (`park2/cues.js` with `CUES_OUT`).
5. **Fit, in Spanish** (`LANG_QUERY=lang=es`): `menus/check.js`,
   `iphone/fit.js` (and with `LIVE_QUERY=live=on`),
   `park2/readoutfit.js`, `park2/goalfit.js`, `newplay/runfit.js`,
   `ready/sizes.js`. Each passes as it passes in English. The known
   failures on main are not yours to fix (the race countdown's "total"
   flake, and with live on the reactions' picker at 852x393, 874x402,
   956x440 and 844x390), but name them.
6. **English and Chinese unchanged**: `look/switch.js`, `menus/check.js`
   in both, `zh/coverage.js`, `baseline/handling.js`, `park/same.js`,
   `start/boot.js`, `live/together.js`, `journey/tenminutes.js`.
7. Cost: what the Spanish table adds to the download (bytes, gzipped).

## Done, and the report

`review/es/REPORT.md`: the count of keys, the glossary, what stays
English and why, every probe's numbers, what was shortened to fit and
where, pictures of each main screen and the HUD in Spanish at 390x844
and 1280x720 (`review/es/shots/`), the language choice open on the
title at both sizes, and anything that looked wrong by eye. A Status
entry at the end of `crazygames/CLAUDE.md`. Do not touch `RESET.GEN`
(the reviewer does it at the merge). Nobody who speaks Spanish has
checked the wording yet; say which lines you are least sure of.
