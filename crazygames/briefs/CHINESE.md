# Brief: Simplified Chinese (zh-Hans)

14 December 2026, by the author's word: "add a Chinese language option
for the game ... we're getting the best response to the promotional
gameplay clips on the Chinese video platform Bilibili so I want to build
on that". The author trusts the reviewer's Chinese; no native check is
waiting.

Read `crazygames/CLAUDE.md` first, then this. Work on the local branch
`crazygames-chinese` in its own worktree. **Never push a branch** (push
is the deploy's business, the reviewer's). Commit after every working
step.

## What the player gets

1. **The whole game in Simplified Chinese** for a player whose browser
   asks for Chinese: every word a player reads in the page, in the 3D
   world (the park's painted words and beams, the gate and arch, signs)
   and in every message, menu, card, result, prompt, mission, challenge,
   callout, garage section and item, rival line, nudge and help card.
   Nothing English left a Chinese player has to read to play, except
   what is a name or a universal mark (see "Stays as it is").
2. **The choice, then the device's memory.** The first visit picks by
   `navigator.languages` (any entry starting `zh` means Chinese; every
   other language English, as now). A tile on the title's bottom row
   (beside full screen, sound, music, help and install) reads `中文` in
   English and `EN` in Chinese and switches at once, without a reload if
   it can be done cleanly (a reload is acceptable if the 3D world's
   words need it, but say so). `?lang=zh` and `?lang=en` on the address
   choose too, for links in Bilibili descriptions, and are remembered.
   The choice lives in `driftfever.cg.lang`, a device preference like
   sound and music: **the reset (`reset.js`) must keep it**, so a
   Chinese player is not sent back to English by the next update.
3. **English is untouched.** With English chosen, every frame, word,
   size and layout is the build before, to the pixel where a probe can
   say so (`look/switch.js`, `menus/check.js`, `iphone/fit.js` as they
   are). The physics, scoring, saves, ghosts, rivals and the live
   protocol are not touched at all: `baseline/handling.js` and
   `park/same.js` pass unchanged.

## How

- **One table**: `game/src/i18n/` with `en.js` and `zh.js` (the same
  keys), and a small `t(key, vars)` with `{n}` style slots, plurals
  where English needs them (Chinese does not). Every player facing
  string moves into the table; code keeps the key. Numbers keep the
  game's own formatting (Chinese readers read 1,580 fine).
- **Find every string by measurement, not by reading.** Write the probe
  first (below), run it on the build before, and let its list of English
  words be the to-do list.
- **The world's words** (`env/park.js` `HOW`, `PRACTISE`, the beams, the
  floor lines, the gate and arch; `env/textures.js` signs) are drawn to
  canvases with `system-ui`: Chinese falls back to the phone's own CJK
  font (PingFang on an iPhone, Noto Sans CJK on Android), so **no font is
  downloaded, ever** (the zero external requests rule, and a CJK font is
  megabytes). Weight 900 may not exist in those fonts; check it reads.
  Fit each canvas line to its span as the English is fitted.
- **Type.** CJK has no capitals: `text-transform: uppercase` does
  nothing, which is right. The condensed headings' wide
  `letter-spacing` looks broken in Chinese: under `html[lang^="zh"]` set
  it to a small value or 0. The condensed font face has no CJK glyphs,
  so headings fall back; check every screen by eye in the pictures.
  Chinese runs shorter than English, so nothing should overflow; prove
  it.
- `<html lang>` follows the choice (`zh-Hans` or `en-AU`).
- **Wording.** Natural, short, game-like Simplified Chinese as a
  mainland Bilibili player writes it, not a word for word translation.
  Keep one glossary at the top of `zh.js` and use it everywhere:
  漂移 drift, 特技公园 stunt park, 生涯 career, 车库 garage, 对手
  rivals, 每日赛道 daily, 赛道实验室 Track Lab, 金币 coins, 星 stars,
  油门 GO, 刹车 BRAKE, 喇叭 HORN, 连击 chain, 倍率 multiplier, 关卡 or
  挑战 for the park's challenges (pick one), 铜 银 金 for bronze, silver,
  gold. The live park's reactions in Chinese: 漂得好！, 跟我来！,
  来比一场！, 哈哈哈, GG, 🔥, and the taunts 太慢了！, 菜就多练,
  就这？, 🥱. Reactions travel as numbers, so each phone shows them in
  its own language and the protocol does not change.
- Career track names and the challenge names are words a player reads:
  translate them (e.g. 初次漂移 for First slide; choose with care,
  short). Rival names are names: keep them in Latin letters.

## Stays as it is (on purpose, say so in the report)

- The wordmark (an image) and the studio lockup.
- Rival names, car model codes if any, `GG`, `km/h`, numbers, the build
  label, the 4 letter room codes, track codes in the Lab.
- **Player names in the live park stay Latin letters** for this round:
  the protocol's name rules (`live/names.js`, the Worker's checks, the
  blocked word list) are English only. Chinese typed names need a
  protocol change, a Chinese blocked word list and the Worker's tests:
  propose it as the next step, do not build it.
- The content pages, `/about/` and `llms.txt` (another conversation).
- `SUBMISSION.md` and anything CrazyGames (their portal is English).

## Measure (probes in `game/test/zh/`, each with a known answer that can fail)

1. **`zh/coverage.js`**: the shipped game in Chinese (`?lang=zh`), at
   390x844 and 1280x720, through every screen and state a player can
   reach (title, career and each chapter tab, a run's countdown, HUD,
   callouts, results win and lose, rivals and a race and its results,
   garage every section, the Lab, the park, its list, its guided steps
   and purpose, a level won, the live bar and picker, the nudges and
   the Home Screen card, HOW TO PLAY, the key prompts on a keyboard).
   Every visible text node is read; any run of two or more Latin
   letters not on a short allowlist (the names and marks above) is a
   finding, with where it was. Known answer: the build before (or
   `?lang=en`) fails with hundreds. Report the count, and zero is the
   bar.
2. **The world's words**: pictures of every park cue in Chinese by day
   and at night (`park2/cues.js` with `?lang=zh`), read by eye; and a
   check that no world canvas line runs past its span.
3. **Fit, in Chinese**: `menus/check.js`, `iphone/fit.js` (with
   `LIVE_QUERY=live=on` too), `park2/readoutfit.js`, `park2/goalfit.js`,
   `newplay/runfit.js`, `ready/sizes.js`, each with `lang=zh` added,
   pass as they pass in English.
4. **The switch**: first visit with `navigator.languages`
   `['zh-CN','zh']` lands in Chinese; `['en-AU']` in English; the title
   tile switches both ways and is remembered; `?lang=` wins and is
   remembered; a `RESET.GEN` change keeps the choice (known answer: the
   reset as it is wipes it).
5. **English unchanged**: `look/switch.js`, `menus/check.js`,
   `baseline/handling.js`, `park/same.js`, `start/boot.js`,
   `journey/tenminutes.js`, `live/together.js` pass as on main.
6. Cost: the initial download grows by the Chinese table only (say how
   much); nothing is fetched that was not before.

## Done, and the report

`review/zh/REPORT.md`: what was translated (count of keys), the
glossary, what stays English and why, every probe's numbers, pictures of
each main screen in Chinese at 390x844 and 1280x720
(`review/zh/shots/`), and anything that looked wrong by eye. A Status
entry in `crazygames/CLAUDE.md`. Do not touch `RESET.GEN` (the reviewer
does it at the merge).
