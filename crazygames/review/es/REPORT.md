# Spanish (es): the report

`briefs/SPANISH.md`, built 18 December 2026 on the local branch
`crazygames-spanish`, never pushed. The whole game in neutral Latin
American Spanish for a browser whose first language is Spanish, a choice
of three languages on the title, English and Chinese as they were but for
the language tile.

## What a player gets

- **The choice.** The first visit picks by the browser's **first**
  language: `es` Spanish (`es-MX`, `es-ES`, `es-419`, any), `zh` Chinese,
  anything else English. The title's language tile now shows the language
  in use by its short name (**EN**, **ES**, **中文**; on a phone, where the
  row's tiles show icons, this one shows its word), and a press turns the
  bottom row itself into the choice: **English, Español, 中文**, each in
  its own language and with its own `lang` attribute, the one in use
  underlined in amber. One press to open, one to choose, by touch, mouse,
  keys (ENTER, arrows) or a pad (A, d-pad): the ring lands on the language
  in use when the choice opens. The choice takes the row's own space at
  every size (never taller or wider: 358x56 at 390x844, and at 1280x720
  one line of 48 where the row was 140), switches **at once without a
  reload**, as Chinese does, and is remembered in `driftfever.cg.lang`,
  which the reset already keeps. Choosing the language in use closes the
  choice; leaving the title closes it. B or ESC with the choice open does
  nothing (the title has no back), so a player who opened it by mistake
  presses the language in use. `?lang=es` chooses too and is remembered.
  `<html lang>` is `es`.
- **Every word in Spanish**: everything the Chinese round put in the table
  (title, career, rivals, garage, park, Lab, results, countdown, HUD,
  callouts, missions, prompts on every input, guided steps, nudges, Home
  Screen card, pedals, live park, the world's painted words and the
  sponsors' boards).

## How it is built

- `game/src/i18n/es.js`, **595 keys**, the same as `en.js` and `zh.js`
  (594, and one new: `lab.drive`, the Lab's own DRIVE, Drive in English
  and 出发 in Chinese as before, so Spanish could say Ir there and Jugar
  in the park's list);
  `index.js` takes `es` in `LANGS`, its table, `<html lang="es">`,
  `browserLang` (first language `es`), `LANG_NAME` and `LANG_HTML`.
  Plurals are functions of their slots as in English.
- The tile and the choice: `langTile` and `langChoice` in
  `ui/screens.js`, actions `langs` (open) and `lang` (choose) in
  `main.js` (`app.langOpen`, closed by `showMenu` for any other screen),
  CSS `.title .opts.picking` in `index.html`.
- **English changed in one place, the tile**: it read 中文 (the other
  language) and now reads EN (the one in use) and opens the choice; its
  detail reads "Play in English, Spanish or Simplified Chinese." Chinese
  likewise: 中文 on the tile, 可选英语、西班牙语或简体中文。 in the detail.
  Nothing else in either table changed.
- **One layout change for Spanish, scoped to `html[lang="es"]`**: the
  Lab's code row (CÓDIGO, the code, COPIAR, URL) has closer spacing
  round its words (gap 4 px, the label's and buttons' tracking 0.02em,
  the buttons' side padding 7 px), because the code itself was cut short
  on a phone held upright even with URL for ENLACE. Type sizes are
  untouched everywhere; every other fit was won by shorter wording.
- Not touched: `RESET.GEN`, the physics, scoring, saves, ghosts, rivals,
  `live/protocol.js`, `live/names.js`, the Worker, anything outside
  `crazygames/`.

## The glossary (top of `es.js`, used everywhere)

derrape (drift, slide) · derrapar · auto (car) · parque de trucos, short
Parque (stunt park) · carrera (career; a run on a career track) · duelo,
duelo de derrape (a drift race against a rival) · retar (to race a rival)
· rivales · pista del día, Del día on the title's row (daily drift) ·
Taller de pistas, short Taller (Track Lab) · garaje · monedas · estrellas
· GAS (the GO pedal) · FRENO · BOCINA (horn) · ¡YA! (the countdown's GO)
· combo (chain) · cobrar (to bank) · multiplicador · retos (the park's
challenges; nivel, bronce, plata, oro) · misión · puntos, pts · pista
(track) · vuelta (lap) · control (checkpoint) · esprint · limpio · ritmo
· mejora · pintura · ruedas · neón (underglow) · humo · prestado (loan)
· fantasma · récord (best) · neumáticos · trompos, TROMPO on its band
(donuts) · zigzag (slalom) · tándem · girar · retroceder · aro (the
park's gates; the narrow one MINI on its band) · portal (the career arch)
· chapters Novato, Pro, Leyenda · cars Cupé base, Compacto, Gran
turismo, Deportivo, Bólido de derrape (all masculine). `tú` throughout,
never `vosotros` or `usted`; inverted marks and accents in capitals too
(ÁREA style: MÁS PUNTOS GANA, ¡GANASTE!, CÓMO JUGAR, AÚN NO ES TUYO).
Reactions: ¡Buen derrape!, ¡Sígueme!, ¡Te reto!, JAJAJA, GG, 🔥, and the
taunts ¡Muy lento!, Te falta nivel, ¿Eso es todo?, 🥱. Sponsors are made
up Spanish brands (NEUMÁTICOS KOALA, FRENOS ARAÑA, GASOLINA CÓNDOR and
the rest).

## Shortened to fit, and where

Measured first, then cut; nothing was ellipsized or set smaller to fit.

- **The world's words** (`es/world.js`, against the English squeeze line
  for line): the donut band DONUTS to TROMPO (TROMPOS 1.11 of its span
  against the English 0.93), its line RODÉALO (DERRAPA ALREDEDOR 1.37),
  BIG LOOP to ANILLO (GRAN ANILLO 1.49), the gate GATE to ARO (PUERTA
  1.62 against 1.09; PASO and ARCO were also over), NARROW to MINI
  (ESTRECHA 2.52 against 2.14), CAREER to PORTAL (CARRERA 1.88 against
  1.55, PORTAL 608 of its 610 px allowance), the wall's line DERRAPA
  AQUÍ, the practice lines on the ground GIRA CON FRENO and NO SUELTES
  FRENO (GIRO + FRENO = DERRAPE was 2.60 against 2.40, and every form
  with "= DERRAPE" or ESPACIO was over), the arch's second line Y EMPIEZA
  TU CARRERA. Because the gates became ARO, the career arch is a PORTAL
  in every line that names it (ARO and ARCO side by side would be one
  letter apart).
- **The menus** (`menus/check.js`, its new "cut short" report against
  English at the same size): the title's rows Parque (Parque de trucos
  was cut at 800x450), Taller (cut at 390x844), Del día (Derrape diario
  and Pista diaria cut at 568x270), the garage's mark NUEVO, the rivals'
  mark ¡YA!; the park's heading PARQUE and the Lab's TALLER (cut at
  390x844 to 844x390); the Lab's DUNAS (DESIERTO cut at 800x450), GIROS
  (CERRADAS cut at 568x270), Otra pista (Trazado nuevo cut); the key
  legend's F says PANTALLA (PANTALLA COMPLETA met the panel at 800x450,
  301 px²); the rivals' cards say duelo (duelo de derrape cut where the
  English fits, at 852x310 to 956x440); the rivals' mark on the title is
  VS (RETAR, RETO and ¡YA! were cut at 375 to 402 wide where RACE is
  not); the Lab's DRIVE is Ir (Jugar beside 3 vueltas was cut at 375
  wide) and its link button URL (with ENLACE the code was cut from 375
  to 402 wide, and at 852x310 to 874x402). After these, every line
  Spanish cuts short at every size is one English cuts at the same size
  and view (the rivals' card lines in the career and the garage's NEW
  CAR mark, cut by design).
- **A race's results on an iPhone SE in Safari on its side (568x270)**
  needed scrolling by 15 px: the next rival's line wrapped to three
  lines. Now Para Tolvo: ○ Una estrella en Callejones ○ Vence a Kestrow
  (Tight city is Callejones, was Ciudad estrecha), and Nuevo rival:
  {name} for "Next rival earned".
- **`iphone/fit.js` at 568x270**: the race's first line and the Home
  Screen nudge took four lines in the 130 px message box where the
  English takes three, and so reached the road (461 px²): now "Derrapa
  cerca de él: suma más, delante o detrás" and "Pantalla completa: toca
  el botón amarillo" (the nudged button is solid yellow); GO AGAIN's
  line "Faltan 338 para 1 estrella" (with "puntos" it wrapped and pushed
  MENÚ off the screen).

## Stays as it is, on purpose

- The wordmark, the studio lockup, DRIFT FEVER and SNAPHIT (also on their
  boards), rival names, the live park's player names and generated names,
  GG, VS, km/h, the build label, room codes, Lab track codes, key caps
  inside `<kbd>` (SPACE, ENTER, ESC, W, A, D, F, Q, E) and a pad's
  buttons (A, B, RT, LT, LB, RB), iPhone and Safari on the Home Screen
  card. In words the keys are Spanish (ESPACIO, Arriba, las flechas) as
  the Chinese round said 空格; on the cap it stays SPACE.
- **Numbers keep the game's own formatting** (1,580 and 12.1 s), as the
  brief says: Mexico reads them that way, Spain and most of South America
  write 1.580 and 12,1.
- Pro (the chapter and the Pro controls) and magenta are the same words
  in Spanish.
- **Player names in the live park stay A to Z, 0 to 9 and spaces.** The
  Spanish name box says so ("De 2 a 16 letras sin acentos ni ñ, números
  y espacios"). Proposed, not built: names with accents and ñ need
  `live/names.js` and the Worker's checks to accept them, the name's
  length counted in UTF-8 bytes against the 64 byte message limit (an
  accented letter is two), the blocked word list matched after folding
  accents (NFD, marks dropped) so ñ and accents cannot dodge it, a
  Spanish blocked word list, and `live/room.js` for the Worker.
- The CrazyGames package's line and the stand in build's line, the tune
  panel, the debug readout and the bench, as in the Chinese round; the
  content pages, `/about/`, `llms.txt`, `SUBMISSION.md` and everything
  outside `crazygames/`.

## Measured (the sandbox's Chromium, software drawing)

New, in `game/test/es/`:

| probe | result | known answer |
|---|---|---|
| `coverage.js`: the Chinese round's walk (now in `zh/walk.js`, one state more: the language choice open) with `?lang=es` and `?lang=en`, 390x844 (Safari) and 1280x720 (keys), 1,162 and 1,181 states, 26,710 and 30,454 texts read. A Spanish text is a finding when it is the English walk's very text in the same state and place, or holds a word from en.js's word list (less the words Spanish shares) | **0** in Spanish; `<html lang>` es; no page errors (run again after the last wording changes: 0 again) | the English walk read as Spanish: **709** distinct texts (25,878 sightings): caught |
| `keys.js` | 595 keys, slots alike, 17 values the same as English and each on the list (units, marks, Pro, magenta, the names), no English word in any value (511 listed), no em or en dash, all 326 keys the code names present; es.js 28,507 bytes, 10,472 gzipped | a broken copy caught on a missing key, a value left in English, an English word and a dash |
| `switch.js` | 24 of 24: `['es-MX','es']` and `['es-ES']` land in Spanish, `['en-AU','es']` in English, `['zh-CN']` in Chinese, nothing stored; the tile by a real tap at 390x844 and click at 1280x720 opens the three in the row's space and each switches at once with no reload (a mark survives; HUD's puntos, pedals GAS and FRENO) and is remembered over the browser; the language in use closes the choice; keys and a made up pad open and choose; `?lang=es` wins and is remembered; the reset keeps Spanish | the language module at 18e7810 (from git, in Node) sends `['es-MX','es']` to English: caught |
| `world.js`: 36 world lines as drawn | no Spanish line squeezed past the English it replaces; 11 Spanish lines wider than their span at all (the English: 18), the most 2.65 (the English 3.10); every line Spanish but DRIFT FEVER and SNAPHIT | the widest line twice over in its span: caught |

Fit, in Spanish (`LANG_QUERY=lang=es`):

- `menus/check.js`: **252 of 252** views at all 28 sizes (and rerun at
  the 22 sizes the last cuts touched: all passed). The probe now also reports lines cut short
  with an ellipsis (not judged; English cuts some by design: the rivals'
  card lines in the career, the garage's NEW CAR mark, Lab codes, and at
  568x270 Stunt park and Track Lab); over the 252 views Spanish cut 113
  lines to the English 88 before the last cuts above, and after them
  none that English does not cut at the same size and view.
- `iphone/fit.js --noref`: 224 of 224 at all 28 sizes after the 568x270
  cuts above (the first run: 222 and the two at 568x270, rerun there
  alone: all passed). The race countdown's known flake did not show.
- `iphone/fit.js` with `LIVE_QUERY=live=on`: 217 pass, 7 fail, every one
  known on main: the reactions' picker over the speed, R and the list
  button at 852x393, 874x402, 956x440 and 844x390, and the countdown's
  "total" flake at 375x667, 393x852 and 440x956 (from the Home Screen).
- `park2/readoutfit.js`: every readout state at all 26 sizes inside the
  screen and its box. `park2/goalfit.js`: 4 of 4 (PASO 4 DE 4 · A
  COMPETIR: CRUZA EL PORTAL); **its failures were never counted** since
  the Chinese round (`if (!ok) fails++` sat inside a comment), fixed.
  `newplay/runfit.js`: 49 pass, its known answer f2124c8 caught.
  `ready/sizes.js`: 10 sizes and their known answers, all passed.

English and Chinese unchanged:

- `look/switch.js` (MAIN_REF 18e7810): race on both tiers and three
  presets, title and garage, **0 pixels differ** in all 8; one pixel
  caught.
- `menus/check.js` in English: **252 of 252**; in Chinese: **252 of 252**.
- `zh/coverage.js` (`--no-known`, its known answer measured at the merge
  of the Chinese round): **0** texts with English at both sizes, the
  language choice included (English and Español are on its allowlist, as
  each language's own name).
- `zh/switch.js`, moved to the choice (the tile opens it, 中文 or English
  chooses; the tile reads EN in English and 中文 in Chinese): 13 of 13,
  its known answer caught. `zh/keys.js`: all passed.
- `baseline/handling.js`: 16 cars, every number the same.
  `park/same.js`: 8 of 8. `start/boot.js`: 18 of 18.
  `journey/tenminutes.js`: 38 of 38. `live/together.js`: 35 checks under
  `wrangler dev`.

Probes changed: `zh/coverage.js` (its walk moved to `zh/walk.js`, shared
with `es/coverage.js`, plus the language choice; English and Español
allowed), `zh/switch.js` (the choice), `menus/check.js` (reports lines
cut short), `park2/goalfit.js` (Spanish, and its failure count). In
English each says what it said before.

## Pictures

- `review/es/shots/`: every menu at 1280x720 (keys) and 390x844 (touch):
  title, career, rivals, garage, garage wheels, the park's list, the Lab,
  a run's results and a race's results (`menus/check.js --shots`); the
  HUD (`hud-*`, `es/shots.js`): the park as it lands, sliding, GO with
  the key prompt, a run under way, its results, a race; and the title
  with the language choice open in Spanish and in English at both sizes
  (`title-langs-*`).
- `review/es/fit-es.json` and `fit-es-live.json`: `iphone/fit.js`'s
  numbers in Spanish (the shared `review/iphone/fit.json` is left as it
  was).

## Looked at by eye

- Every screen reads; accents and ¡ ¿ draw in every face here, the
  condensed headings included (they fall back to the system face in the
  sandbox, as in English).
- The results' right panel on an iPhone SE on its side (568x270) runs off
  the screen's right edge, cutting its last column and "MEJOR MARGEN" as
  it cuts "BEST MARGIN" in English: not this round's.
- "RUEDAS DISCOS" (the results' offer of the Discs wheels) reads as a
  product name, as "DISCS WHEELS" does.
- Not seen here: San Francisco and Roboto's letter widths (every fit is
  this sandbox's system face; the tightest, PORTAL on the arch's band,
  has 2 px), a real phone, and a Spanish speaker. **Nobody who speaks
  Spanish has checked the wording.**

## Least sure of

Te falta nivel (Skill issue) and JAJAJA (LOL); aro for the park's gates,
MINI for the narrow one and portal for the career arch (all three chosen
by width); GIRA CON FRENO / NO SUELTES FRENO on the ground (no "= slide"
any more); Del día on the title's row; GAS for GO and "Gas automático"
for AUTO GO; PANTALLA for the F key's legend; VS as the rivals' mark, Ir for the Lab's DRIVE and URL for its link button (all three chosen by width); the iPhone's share sheet
label (es-MX iOS says "Agregar a inicio", Spain's "Añadir a pantalla de
inicio": both are written); the car names (Deportivo for the fastback,
Bólido de derrape); the track names, most of all Alfiler (Pin drop),
Revueltas (Switchbacks), El desafío (The gauntlet) and Cielo de curvas
(Hairpin heaven); Portazo (Gate crasher); sí / no for on / off; 1.º EN
META and PTS ARRIBA / ABAJO in a race; "Te alcanza para" (Latin American;
Spain says "puedes comprar").

## Cost

- `es.js` 28,507 bytes, **10,472 gzipped**. Everything under `game/` but
  `test/`: 2,498,599 to 2,530,405 bytes, **+31,806**; the code and page
  alone, gzipped, 501,529 to 513,045, **+11,516 bytes**. Every player
  fetches the Spanish table (a static import, as the Chinese one is);
  nothing else is fetched that was not before, no font.
