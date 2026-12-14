# Simplified Chinese (zh-Hans): the report

`briefs/CHINESE.md`, built 14 December 2026 on the local branch
`crazygames-chinese`, never pushed. The whole game in Simplified Chinese
for a player whose browser asks for it, a tile on the title to switch,
English untouched.

## What a player gets

- **The choice.** The first visit picks by `navigator.languages`: any
  entry starting `zh` means Chinese, everything else English as before
  (literally as briefed: `['en-AU', 'zh-CN']` is Chinese too). The
  title's bottom row has one more tile, which reads **中文** in English
  and **EN** in Chinese (on a phone, where the row's tiles show icons,
  this one shows its word). It switches **at once, without a reload**:
  the title is drawn again in the new language, every piece built once
  (the HUD's own words, the pedals, the park's list button and live bar,
  SKIP, the Home Screen card) is told through `onLang`, and the title's
  ground is built afresh so the sponsors' boards are the new language's.
  `?lang=zh` and `?lang=en` on the address choose too, for links in
  Bilibili descriptions, and are remembered; the tile drops `lang=` from
  the address so a reload keeps what was chosen. The choice is
  `driftfever.cg.lang`, a device preference: **the global reset keeps
  it** (`RESET.KEEP` in `src/reset.js`; `RESET.GEN` is untouched, for the
  reviewer at the merge). `<html lang>` follows: `zh-Hans`, or `en-au`
  as it always said.
- **Every word in Chinese**: the title and every row's detail, the
  career and its chapters, the rivals, the garage's six sections, the
  stunt park's list and its live rows, the Track Lab and its messages,
  the results of a run and of a race, the countdown's card and its GO
  (冲！), the HUD, every callout, mission and prompt (touch, keys and a
  pad), the guided steps and the park's purpose, the nudges and the Home
  Screen card, the pedals (油门, 刹车), the live park's horn, count,
  reactions and callouts; in the world the park's bands and beams with
  their second lines, the practice lines and the arch's lines on the
  ground, the slalom's speed, and the sponsors' boards.

## How it is built

- **One table**: `game/src/i18n/en.js` and `zh.js`, **594 keys** each,
  and `game/src/i18n/index.js`: `t(key, vars)` with `{slot}`s; a value
  may be a function of its slots where English needs a plural (Chinese
  never does). A key missing from Chinese falls back to English and one
  missing from both shows the key, so a gap is seen and never throws.
- **Tables of things** (challenges, cars, paints, wheels, glow, smoke,
  career tracks, chapters, rivals' styles, the park's steps, purpose and
  painted words, the nudges) keep their ids and numbers where they were;
  their words became getters (`worded()`), so everything that reads
  `c.name`, the probes included, gets the chosen language's words with no
  other change.
- **Not touched**: the physics, the scoring, the saves, the ghosts, the
  rivals' driving, the live protocol and the Worker. The scorers still
  write their English callouts, which the sounds and the probes read;
  they are said in Chinese only where shown (`sayCallout`). The Lab's
  code errors are English in `lab/code.js` and said in Chinese the same
  way (`sayCodeError`). Reactions travel as numbers, so each phone says
  them in its own language. `results.cleanSectors` stays "3 of 5" in
  the data and is said 3/5 on the screen.
- **Type**: no font is fetched. The canvases' `system-ui` falls back to
  the phone's own CJK face (PingFang on an iPhone, Noto Sans CJK on
  Android; Noto Sans CJK here, which has the Black weight 900 the bands
  ask for, and `document.fonts.check` says every world font has CJK
  glyphs here). Under `html[lang^="zh"]` the wide tracking set for
  English capitals is 0.02em. Two line heights are held for Chinese
  where the CJK face's taller line box (about 1.45 against 1.16) moved
  things: a run's results at 1.2 (`menus/check.js`: a race's results
  were 6 px too tall for an iPhone SE on its side in Safari, 568x270),
  and in a race on a touch screen the lap and clock's shared line at
  1.15 (`iphone/fit.js`, `newplay/runfit.js`: it sat 1 px on the points
  pill). Tried and taken back: 1.2 for all the menus (a pixel's
  difference in the garage's scrolled pane moved a pad's ring onto a
  hidden tile at 852x310) and for the HUD (the stacked lap and clock on
  a desktop met).
- Two beam lines were cut to fit without a squeeze: the gates' 侧身过
  and the arch's 穿过开赛.

## The glossary (top of `zh.js`, used everywhere)

漂移 drift · 特技公园 stunt park · 生涯 career · 车库 garage · 对手
rivals · 每日赛道 daily drift · 赛道实验室 Track Lab · 金币 coins ·
星 stars · 油门 GO · 刹车 BRAKE · 喇叭 HORN · 连击 chain · 倍率
multiplier · **挑战** for the park's challenges (a level is 档, the three
铜 银 金) · 任务 mission · 分 points · 赛道 track · 圈 lap · 漂移赛
drift race · 冲刺赛 sprint · 改装 upgrade · 车漆 paint · 轮毂 wheels ·
底盘灯 underglow · 烟雾 smoke · chapters 新手 职业 传奇 · the countdown's
GO 冲！ · TANDEM! 追走！ (the drift scene's word for a tandem) · clean
零失误 · SPACE in words 空格 (on a key cap it stays SPACE). The
reactions as briefed: 漂得好！ 跟我来！ 来比一场！ 哈哈哈 GG 🔥, and the
taunts 太慢了！ 菜就多练 就这？ 🥱. Track names are translated and short
(First slide 初次漂移, The gauntlet 鬼门关, Thousand turns 千回百转,
The last bend 最后一弯); the cars are 入门轿跑, 轻量两厢, 巡航跑车,
溜背跑车, 漂移战车; the sponsors are made up Chinese brands (考拉轮胎,
横漂汽水 and the rest).

## What stays as it is, on purpose

- The wordmark and the studio lockup (images), the game's name (DRIFT
  FEVER on its own board and the start banner) and SnapHit.
- Rival names (Kestrow and the rest), the live park's player names and
  generated names ("Amber Fox 27"), GG, VS, km/h, numbers in the game's
  own formatting (1,580), the build label, room codes, the Lab's track
  codes, key caps (ENTER, ESC, Q, E, SPACE, F, H) and a pad's buttons
  (A, B, LB, RB, RT, LT), and iPhone and Safari on the Home Screen card.
- **Player names in the live park stay Latin letters**: the protocol's
  name rules (`live/names.js`), the Worker's checks and the blocked word
  list are English only; the Chinese name box says so (2 到 16
  个英文字母、数字或空格). **Proposed next step, not built**: Chinese typed
  names, which need a protocol change (a name's bytes in UTF-8 against
  the 64 byte message limit), a Chinese blocked word list, and the
  Worker's tests (`live/room.js`).
- The CrazyGames package's line "CrazyGames edition" and the stand in
  build's "test track build" (their portal is English), the content
  pages, `/about/`, `llms.txt` and `SUBMISSION.md`. The tune panel
  (`?tune=1`), the debug readout and the bench are not player facing and
  stay English. Pro's title row (only with `?controls=pro`) is
  translated anyway.

## Measured (every probe in this sandbox's Chromium, software drawing)

New, in `game/test/zh/`:

| probe | result | known answer |
|---|---|---|
| `coverage.js`: every visible text node, every reachable state, 390x844 (an iPhone's Safari) and 1280x720 (keys), 1,161 and 1,180 states, 26,688 and 30,429 texts read | **0** texts with English in Chinese; `<html lang>` zh-Hans; no page errors | the same walk in English: **719** distinct texts (26,137 sightings): caught. The build before this round, measured with `?lang=zh`: 718 |
| `keys.js`: the two tables | 594 keys in both, slots alike, no Latin words in the Chinese but the marks that stay, no em or en dash, all 325 keys the code names present | a broken copy caught on a missing key, an English word and a dash |
| `switch.js` | 11 of 11: a Chinese browser lands in Chinese and an Australian one in English; the tile switches at once with no reload (a mark on the page survives), the HUD's and pedals' words too, and is remembered over the browser both ways; `?lang=` wins and is remembered both ways; the reset wipes the game's keys and keeps the language | the reset at e1fa3b7 (the branch's base), run in Node on the same storage, wipes the choice: caught |
| `world.js`: every world canvas line as drawn (36) | no Chinese line runs further past its span than the English it replaces; 2 Chinese lines are wider than their span at all (the two practice lines on the ground, 1.66 and 1.42 of it, drawn long on purpose as the English is: 18 English lines are, up to 3.10); every line Chinese but the names that stay; CJK glyphs in every font asked for | the widest Chinese line twice over in its span: caught |

Fit, in Chinese (`LANG_QUERY=lang=zh`):

- `menus/check.js`: **252 of 252** views at all 28 sizes. The probe now
  counts Chinese characters as letters: before, it skipped any text with
  no Latin letter or figure, so its 12 px check passed Chinese for the
  wrong reason (so did `ready/sizes.js`, whose 7 px known answer missed
  in Chinese until then; it is caught now).
- `iphone/fit.js` (`--noref`): 221 checks pass at all 28 sizes; 3 fail,
  each the race countdown's known flake ("total over vs" at 568x270, the
  total outside the safe area at 393x852 and 440x956 from the Home
  Screen). The same flake in English this round: 4 (at 852x340,
  874x402, 956x440 and 440x956); a second English run at those four
  passed all, and main (e1fa3b7) beside it failed 956x440 the same way.
- `iphone/fit.js` with `LIVE_QUERY=live=on`: 219 pass; 5 fail: the
  reactions' picker over the speed, R and the list button at 852x393,
  874x402, 956x440 (from the Home Screen) and 844x390, and the
  countdown flake at 667x375 and 844x390. **The picker overlaps are on
  main too, in English**: main with live on fails 852x393 (3 overlaps),
  874x402 (3), 956x440 (2) and 844x390 (3), exactly as this branch does
  in English and in Chinese. Not this round's; a fix for the next one.
- `park2/readoutfit.js`: 156 readouts at 26 sizes, every letter inside
  the screen and its box. `park2/goalfit.js`: 4 of 4. `newplay/runfit.js`:
  49 pass (its known answer f2124c8 caught). `ready/sizes.js`: 12 of 12
  with its known answers caught.

English unchanged:

- `look/switch.js`: race (both tiers, three presets), title and garage,
  main against this branch, **0 pixels differ** in every case; one
  pixel changed is caught.
- `menus/check.js`: 252 of 252 (twice, before and after the probe's
  Chinese letters). The title has one more tile (中文); nothing scrolls
  or overlaps.
- `baseline/handling.js`: 16 cars, every number the same. `park/same.js`:
  8 of 8, main and branch to the same hashes. `start/boot.js` 18 of 18,
  `journey/tenminutes.js` 38 of 38, `live/together.js` 35 checks under
  `wrangler dev`.
- `iphone/fit.js`: as above, the race countdown's flake only.

Probes changed for this round: `feel/lib.js` takes `LANG_QUERY`;
`iphone/fit.js` says its own test lines (the purpose, a joined callout,
the race's first line, a mission) in the page's language and falls back
to the English when measuring a build before the table (`--ref`);
`park2/goalfit.js` reads step 4 in either language; `park2/readoutfit.js`
uses the challenge's own name in Chinese; `park2/cues.js` takes
`CUES_OUT`; `menus/check.js` and `ready/sizes.js` count Chinese
characters as letters. In English each says what it said before.

## Pictures

- `review/zh/shots/`: every menu at 1280x720 (keys) and 390x844
  (touch): title, career, rivals, garage, garage wheels, the park's
  list, the Lab, a run's results and a race's results (`menus/check.js
  --shots`), and the HUD (`hud-*`): the park as it lands and sliding,
  GO with the key prompt, a run under way, its results, a race.
- `review/zh/cues/`: the park's world words by day (dusk) and at night
  at 844x390 and 390x844 (`park2/cues.js`): the start with the practice
  lines, the arch, the donut pillar, the slalom's speed, the outer wall.

## Looked at by eye

- Every screen reads; the headings, which ask for a condensed face with
  no CJK glyphs, fall back to the system's CJK face cleanly, bold. The
  bands' 900 weight reads as heavy CJK (Noto Sans CJK Black here; an
  iPhone's PingFang tops out at Semibold, so there they will be lighter:
  not measurable here).
- The practice lines on the ground are squeezed to their plate as the
  English always is (less: 1.66 against 2.40): tall narrow characters
  that read from the low camera; on a real phone's face it wants a look.
- Mixed lines (a rival's Latin name in a Chinese sentence) keep a space
  each side of the name.
- Not seen here: PingFang and an iPhone's own rendering, the canvases'
  CJK fallback on Android Chrome and the Chromebook, and a Chinese
  reader's opinion. **No native speaker has checked the wording.**

## Cost

- The three new modules: `zh.js` 25,842 bytes (9,977 gzipped), `en.js`
  25,210 (8,730 gzipped; the English moved out of the code) and
  `index.js` 6,395 (2,632 gzipped). Everything under `game/` but
  `test/` grows from 2,435,749 to 2,497,191 bytes, **+61,442 (+2.5 per
  cent)**; the code and page alone, gzipped, 428,869 to 450,826,
  **+21,957 bytes**. So the download grows by the Chinese table and the
  English one it pairs with (the code did not shrink by as much as the
  English moved out of it, as every string became a `t()` call). Every
  player fetches both tables; loading `zh.js` only for a Chinese player
  would save an English player about 10 KB gzipped at the price of a
  dynamic import at boot: not done.
- **Nothing is fetched that was not before but those three modules**:
  the page loaded in Chinese and in English, through the title, the
  garage and the Lab, made 105 requests each, every one to its own
  origin, no font file, nothing outside.
