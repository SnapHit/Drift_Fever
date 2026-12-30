#!/bin/sh
# THE LIVE SITE, CHECKED AGAINST THIS REPOSITORY.
#
#   ./publish-check.sh
#
# WHAT THIS IS FOR, AND WHY THE LAST VERSION WAS USELESS. It had 48
# checks and it did not notice that the site had been frozen three
# sessions behind, that deploys had been failing for days, or that
# /.git was being served. It was written against GitHub Pages and Pages
# stopped being the host. Every check in it was about what Jekyll would
# publish out of a repository, and Jekyll never ran.
#
# THE SITE IS A CLOUDFLARE WORKER. wrangler.jsonc points the assets
# directory at site/, which build-site.js assembles before every deploy;
# driftfever.com and www are custom domains on it, and `npx wrangler
# deploy` is the deploy. What reaches the web is decided by
# build-site.js, which is an allowlist: it copies what is published and
# nothing else.
#
# SINCE 15 NOVEMBER 2026 THE FRONT PAGE IS THE 3D GAME from crazygames/
# and the original one file game is at /classic/.
#
# THE FIRST CHECKS ARE THE ONES THAT MATTER. They compare the live games
# against this working tree, by byte count: the original at /classic/
# against index.html (plus the 32 bytes build-site.js adds to its head,
# CLASSIC_DELTA there), and the 3D game's main module against
# crazygames/game/src/main.js. If they differ the deploy has not landed,
# and that would have caught the frozen site, the failed builds and the
# stale content together. Everything after it assumes the site is
# current; if the first checks fail, fix that before reading the rest.
#
# Two optional arguments, both for testing this script rather than the
# site: where to fetch from, and what the canonical tags should say.
#
#   ./publish-check.sh http://127.0.0.1:8799 https://driftfever.com
#
# curl and grep. Nothing else, so it runs anywhere.

BASE="${1:-https://driftfever.com}"
CANON="${2:-https://driftfever.com}"
BASE="${BASE%/}"
CANON="${CANON%/}"
HERE=$(dirname "$0")

pass=0
fail=0
ok()  { pass=$((pass+1)); printf '  ok    %s\n' "$1"; }
bad() { fail=$((fail+1)); printf '  FAIL  %s\n' "$1"; }

PATHS="/
/about/
/classic/
/car-games-online/
/where-to-play-drift-hunters/
/browser-games-official-sites/
/drift-boss-one-button-games/
/racing-games-online/
/drift-games-online/
/driving-games-online/"

# ------------------------------------------------------------------
printf '\n== IS THE LIVE SITE THIS BUILD\n\n'
CLASSIC_DELTA=32   # the bytes build-site.js adds to the original game's head
LOCAL=$(( $(wc -c < "$HERE/index.html" | tr -d ' ') + CLASSIC_DELTA ))
# --compressed, so the number is the decoded size whatever the Worker
# chose to do on the wire, which is what makes it comparable to a file
# on disk at all.
LIVE=$(curl -sS --compressed "$BASE/classic/" | wc -c | tr -d ' ')
printf '  repo index.html as published %s bytes\n  live /classic/ %s bytes\n' "$LOCAL" "$LIVE"
if [ "$LOCAL" = "$LIVE" ]; then
  ok "the live original game is this build"
else
  bad "THE DEPLOY HAS NOT LANDED. live $LIVE, repo $LOCAL, difference $((LIVE - LOCAL))"
  printf '        run: npx wrangler deploy\n'
  printf '        everything below is measured against a stale site.\n'
fi

LOCAL3=$(wc -c < "$HERE/crazygames/game/src/main.js" | tr -d ' ')
LIVE3=$(curl -sS --compressed "$BASE/src/main.js" | wc -c | tr -d ' ')
printf '  repo 3D game main.js %s bytes\n  live /src/main.js %s bytes\n' "$LOCAL3" "$LIVE3"
if [ "$LOCAL3" = "$LIVE3" ]; then
  ok "the live 3D game is this build"
else
  bad "THE 3D GAME IS NOT THIS BUILD. live $LIVE3, repo $LOCAL3"
fi
# the build label (crazygames/game/src/build.js, written at build): the live game names this repo's commit
HEAD7=$(git -C "$HERE" rev-parse --short=7 HEAD 2>/dev/null || echo unknown)
LIVEB=$(curl -sS --compressed "$BASE/src/build.js" | grep -o '"id":"[0-9a-f]*"' | cut -d'"' -f4)
printf '  repo commit %s\n  live build label %s\n' "$HEAD7" "$LIVEB"
if [ "$LIVEB" = "$HEAD7" ]; then ok "the live build label names this commit"; else bad "THE LIVE BUILD LABEL IS $LIVEB, not this commit $HEAD7"; fi
# the front page is the 3D game and may be indexed (the preview's noindex line is replaced at build)
FRONT=$(curl -sS --compressed "$BASE/")
case "$FRONT" in *'src="src/main.js"'*) ok "the front page is the 3D game" ;; *) bad "the front page is not the 3D game" ;; esac
case "$FRONT" in *noindex*) bad "the front page says noindex" ;; *) ok "the front page may be indexed" ;; esac
# the wordmark and the way back from a lost file are in the page itself (25 December 2026)
case "$FRONT" in *'<div id="splash"><img'*'onerror="__lost()"'*) ok "the front page has its wordmark, and asks again for a lost file" ;; *) bad "the front page has no wordmark of its own, or no way back from a lost file" ;; esac

# WHO IS ANSWERING, printed rather than asserted. The whole of this
# session was caused by nobody knowing which host was serving the
# domain, so the answer goes on the report every time.
SRV=$(curl -sSI "$BASE/" | tr -d '\r' | grep -iE '^(server|cf-ray|x-served-by|via):' | head -3)
printf '  answering:\n%s\n' "$(printf '%s' "$SRV" | sed 's/^/        /')"

# IS ANYBODY ELSE STILL SERVING THIS REPOSITORY. The root cause of the
# outage this script was rewritten after was two hosts configured for one
# repository and nobody knowing which one the domain pointed at. A second
# live copy is also a second copy of everything this repository contains,
# under whatever rules THAT host has rather than .assetsignore.
printf '\n== IS ANYTHING ELSE SERVING THIS REPO\n\n'
GH=$(curl -sSL -o /dev/null -w '%{http_code}' --max-time 15 \
     "https://snaphit.github.io/Drift_Fever/" 2>/dev/null)
case "$GH" in
  # 000 IS NOT A PASS. It means curl could not connect at all, which is
  # a blocked network as often as it is a host that is really gone, and
  # a check that goes green because it could not run is the exact shape
  # of the failure this script was rewritten after.
  000) printf '  ????  could not reach snaphit.github.io at all. NOT checked.\n'
       printf '        Confirm by hand that GitHub Pages is off for this repo.\n' ;;
  404) ok "the old GitHub Pages copy is gone (404)" ;;
  *) bad "GitHub Pages is STILL SERVING this repo ($GH)"
     printf '        https://snaphit.github.io/Drift_Fever/\n'
     printf '        Two hosts for one repository is what caused the outage.\n'
     printf '        Turn Pages off in the repository settings.\n'
     GHMD=$(curl -sSL -o /dev/null -w '%{http_code}' --max-time 15 \
            "https://snaphit.github.io/Drift_Fever/BRIEF.md" 2>/dev/null)
     [ "$GHMD" = "200" ] && printf '        And it is serving BRIEF.md (%s).\n' "$GHMD" ;;
esac

# ------------------------------------------------------------------
printf '\n== IS A MISSING PATH REALLY A 404\n\n'
# THE CONTROL, AND WITHOUT IT EVERY 404 BELOW IS WORTHLESS. A Worker
# with single page app fallback answers 200 and the index for anything
# it does not recognise, which would make all nineteen leak checks pass
# while every one of those files was being served.
CTRL=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/no-such-path-9f3a2c7b1e")
if [ "$CTRL" = "404" ]; then
  ok "an unknown path returns 404, so the leak checks below mean something"
else
  bad "an unknown path returns $CTRL, NOT 404. The Worker is falling back."
  printf '        Every 404 check below is void until this is fixed.\n'
fi

# ------------------------------------------------------------------
printf '\n== THE WORKER ANSWERS /live/ AND ONLY /live/\n\n'
# SINCE 11 DECEMBER 2026 a Worker script runs for /live/* (the stunt
# park, live; wrangler.jsonc run_worker_first). /live/health says
# whether rooms are open: open is true only when the dashboard's
# ROOMS_OPEN variable says so. Printed, not judged: shut is a valid
# state. What is judged is that it answers at all, as JSON, uncached.
PCH=$(mktemp)
HL=$(curl -sS --compressed -D "$PCH" "$BASE/live/health" 2>/dev/null)
HLC=$(head -1 "$PCH" 2>/dev/null | awk '{print $2}')
case "$HL" in
  '{"ok":true,"open":true}'*) ok "/live/health answers: rooms OPEN" ;;
  '{"ok":true,"open":true,"races":false}'*) ok "/live/health answers: rooms OPEN, racing people shut (RACES_ON false)" ;;
  '{"ok":true,"open":false}'*) ok "/live/health answers: rooms shut (ROOMS_OPEN unset or false)" ;;
  *) bad "/live/health did not answer as the Worker ($HLC): $(printf '%s' "$HL" | head -c 80)" ;;
esac
grep -qi '^cache-control: no-store' "$PCH" 2>/dev/null && ok "/live/health is not cached" || bad "/live/health has no cache-control: no-store"
rm -f "$PCH"
# the anonymous counts, since 22 December 2026: the page answers (or is
# shut by STATS_KEY), a GET of the counter is a 404, and a message from
# no page of this site adds nothing and is answered 204
code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/live/stats")
case "$code" in 200) ok "200   /live/stats (open)" ;; 404) ok "404   /live/stats (shut by STATS_KEY)" ;; *) bad "$code   /live/stats" ;; esac
code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/live/count")
[ "$code" = "404" ] && ok "404   GET /live/count" || bad "$code, NOT 404   GET /live/count"
code=$(curl -sS -o /dev/null -w '%{http_code}' -X POST --data 'nothing' "$BASE/live/count")
[ "$code" = "204" ] && ok "204   POST /live/count" || bad "$code, NOT 204   POST /live/count"
# the one question on the results (worker/feedback.js, 30 December 2026): whether it is asked and whether typed words are taken (TYPING in worker/feedback.js, or the dashboard's FEEDBACK_KEY), a made up answer adds nothing and is answered 204, the answers have their place on the counts page, and what players typed is shut without its key
SY=$(curl -sS "$BASE/live/say")
case "$SY" in
  '{"ask":true,"words":true}') ok "/live/say: asking, and the box for words is on" ;;
  '{"ask":true,"words":false}') ok "/live/say: asking, taps only (the box for words is off)" ;;
  '{"ask":false,"words":false}') ok "/live/say: asking nobody (ASKING false)" ;;
  *) bad "/live/say did not answer: $(printf '%s' "$SY" | head -c 80)" ;;
esac
code=$(curl -sS -o /dev/null -w '%{http_code}' -X POST --data 'nothing' "$BASE/live/say")
[ "$code" = "204" ] && ok "204   POST /live/say" || bad "$code, NOT 204   POST /live/say"
curl -sS "$BASE/live/stats" | grep -q 'What would you change?' && ok "/live/stats has the answers' place" || printf '  note  /live/stats does not show the answers (shut by STATS_KEY, or an older build)\n'
for u in /live/feedback "/live/feedback?key=" "/live/feedback?key=undefined"; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE$u")
  [ "$code" = "404" ] && ok "404   $u, what players typed" || bad "$code, NOT 404   $u, what players typed"
done
code=$(curl -sS -o /dev/null -w '%{http_code}' -H "x-feedback: $(date +%s)000.$(printf 'A%.0s' $(seq 86))" "$BASE/live/feedback")
[ "$code" = "404" ] && ok "404   /live/feedback with a made up signature" || bad "$code, NOT 404   /live/feedback with a made up signature"
# the leaderboards (worker/boards.js, 23 December 2026): a board answers, a made up run is refused, and the author's page is shut without its key
curl -sS "$BASE/live/board?b=c:0" | grep -q '"ok":true' && ok "/live/board answers" || bad "/live/board does not answer"
code=$(curl -sS -o /dev/null -w '%{http_code}' -X POST -H "Origin: $BASE" --data '{"r":1,"b":"c:0"}' "$BASE/live/board")
[ "$code" = "400" ] && ok "400   a made up run posted" || bad "$code, NOT 400   a made up run posted"
code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/live/boards")
[ "$code" = "404" ] && ok "404   /live/boards without a key" || bad "$code, NOT 404   /live/boards without a key"
# racing another person (worker/races.js, 24 December 2026): nothing is opened here. Shut, every door says 503; open, a race is only a WebSocket (426), and recorded runs answer
case "$HL" in *'"open":true'*'"races":false'*|*'"open":false'*) RACEW=503 ;; *) RACEW=426 ;; esac
for u in "/live/race?as=guest&code=ABCDEFGH23" /live/find; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE$u")
  [ "$code" = "$RACEW" ] && ok "$code   $u" || bad "$code, NOT $RACEW   $u"
done
code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/live/run?t=0&near=50000")
case "$HL" in *'"open":true'*) [ "$code" = "200" ] && ok "200   /live/run" || bad "$code, NOT 200   /live/run" ;; *) [ "$code" = "503" ] && ok "503   /live/run, shut" || bad "$code, NOT 503   /live/run" ;; esac
code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE/live/no-such-room-path")
[ "$code" = "404" ] && ok "404   /live/no-such-room-path" || bad "$code, NOT 404   /live/no-such-room-path"

# ------------------------------------------------------------------
printf '\n== THE TEN PAGES, DIRECT, NO REDIRECT FOLLOWED\n\n'
for p in $PATHS; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE$p")
  if [ "$code" = "200" ]; then
    ok "200 direct, no redirect   $p"
  else
    dest=$(curl -sSL -o /dev/null -w '%{num_redirects} hops to %{url_effective} (%{http_code})' "$BASE$p")
    bad "$code at $p   ->  $dest"
  fi
done

# ------------------------------------------------------------------
printf '\n== THE ASSETS THE SITE NEEDS\n\n'
for p in /cabinet.js /cabinet.css /cabinet-cover.webp /llms.txt /sitemap.xml /robots.txt /og-card.png \
         /apple-touch-icon-180.png \
         /music/track-1.m4a /music/track-2.m4a /music/track-3.m4a /music/track-4.m4a /music/track-5.m4a; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE$p")
  [ "$code" = "200" ] && ok "200   $p" || bad "$code, expected 200   $p"
done

# ------------------------------------------------------------------
printf '\n== THE CABINET SHOWS THE COVER AND PLAY\n\n'
# SINCE 9 DECEMBER 2026 the cabinet on the seven pages is the 3D game's
# cover with one PLAY that opens "/" (cabinet.js says why). Nothing is
# framed, so the live script must not load /classic/ or any frame, it
# must carry the cover, and the cover must be a small webp.
CJS=$(curl -sS --compressed "$BASE/cabinet.js")
LJS=$(wc -c < "$HERE/cabinet.js" | tr -d ' ')
[ "$(curl -sS --compressed "$BASE/cabinet.js" | wc -c | tr -d ' ')" = "$LJS" ] && ok "the live cabinet.js is this build ($LJS bytes)" \
  || bad "the live cabinet.js is not this build"
case "$CJS" in *"/cabinet-cover.webp"*) ok "the cabinet shows the cover" ;; *) bad "the cabinet does not name /cabinet-cover.webp" ;; esac
case "$CJS" in *"'/classic/'"*|*"createElement('iframe')"*) bad "the cabinet still frames a game" ;; *) ok "the cabinet frames nothing" ;; esac
case "$CJS" in *"PLAY"*) ok "the cabinet carries PLAY" ;; *) bad "the cabinet has no PLAY" ;; esac
cov=$(curl -sS -o /dev/null -w '%{http_code} %{content_type} %{size_download}' "$BASE/cabinet-cover.webp")
set -- $cov
if [ "$1" = "200" ] && [ "$2" = "image/webp" ] && [ "$3" -le 153600 ]; then ok "the cover is a webp of $3 bytes"
else bad "the cover: $cov (want 200 image/webp, 150 KB or less)"; fi
# The pages describe the 3D game: none of the old game's lines survive.
for p in $PATHS; do
  case "$p" in /|/classic/) continue ;; esac
  stale=$(curl -sS --compressed "$BASE$p" | grep -o -i 'in the panel\|panel below\|halves of the screen\|built as one file\|single file\|two-minute game\|everyone in the world' | head -1)
  [ -z "$stale" ] && ok "no old-game line on   $p" || bad "an old-game line on $p: $stale"
done

# ------------------------------------------------------------------
printf '\n== PEOPLE AND AI TOOLS LOOKING FOR DRIFT FEVER FIND IT\n\n'
# /about/ (9 December 2026) is the page about the game itself, and the
# front page carries who and what it is as structured data.
AB=$(curl -sS --compressed "$BASE/about/")
case "$AB" in *'<h1>Drift Fever</h1>'*) ok "/about/ is headed Drift Fever" ;; *) bad "/about/ has no Drift Fever heading" ;; esac
case "$AB" in *'"@type": "VideoGame"'*) ok "/about/ says it is a VideoGame" ;; *) bad "/about/ has no VideoGame data" ;; esac
case "$FRONT" in *'"@type":"VideoGame"'*) ok "the front page says it is a VideoGame" ;; *) bad "the front page has no VideoGame data" ;; esac
case "$FRONT" in *'"@type":"WebSite"'*) ok "the front page names the site" ;; *) bad "the front page has no WebSite data" ;; esac

# ------------------------------------------------------------------
printf '\n== .git IS NOT ON THE WEB\n\n'
# THE WORST OF THEM, and it is worst because it is not the current
# files, it is every commit ever made. A served .git/config and
# .git/objects is the whole history, recoverable by anybody who thinks
# to look.
for p in /.git/HEAD /.git/config /.git/index /.git/COMMIT_EDITMSG \
         /.git/refs/heads/main /.git/logs/HEAD /.git/packed-refs; do
  code=$(curl -sSL -o /dev/null -w '%{http_code}' "$BASE$p")
  [ "$code" = "404" ] && ok "404   $p" || bad "$code, NOT 404   $p"
done

# ------------------------------------------------------------------
printf '\n== NO MARKDOWN IS SERVED\n\n'
# Generated from what is actually in the repository, so a document added
# later is checked without anybody remembering to add it here.
MD=$(ls "$HERE" | grep '\.md$')
if [ -z "$MD" ]; then
  printf '  (no markdown at the root to check)\n'
else
  for f in $MD; do
    code=$(curl -sSL -o /dev/null -w '%{http_code}' "$BASE/$f")
    [ "$code" = "404" ] && ok "404   /$f" || bad "$code, NOT 404   /$f"
  done
fi
# And the two folders full of it.
for p in /_content/ /_content/1-car-games.md /_reference/ /_reference/snaphit-index.html; do
  code=$(curl -sSL -o /dev/null -w '%{http_code}' "$BASE$p")
  [ "$code" = "404" ] && ok "404   $p" || bad "$code, NOT 404   $p"
done

# ------------------------------------------------------------------
printf '\n== NO DOTFILE IS SERVED\n\n'
for p in /.assetsignore /.gitignore /.env /.DS_Store /.wrangler/ /.jekyll-cache/; do
  code=$(curl -sSL -o /dev/null -w '%{http_code}' "$BASE$p")
  [ "$code" = "404" ] && ok "404   $p" || bad "$code, NOT 404   $p"
done

# ------------------------------------------------------------------
printf '\n== THE REST OF WHAT MUST NOT BE PUBLISHED\n\n'
for p in /brand/ /brand/make-og-card.js /build-pages.js /build-site.js /publish-check.sh \
         /wrangler.jsonc /_config.yml /CNAME /package.json /package-lock.json /node_modules/ \
         /worker/ /worker/index.js \
         /crazygames/ /crazygames/CLAUDE.md /site/ /greybox/ /status/ /lab/; do
  code=$(curl -sSL -o /dev/null -w '%{http_code}' "$BASE$p")
  [ "$code" = "404" ] && ok "404   $p" || bad "$code, NOT 404   $p"
done

# ------------------------------------------------------------------
printf '\n== THE SITEMAP AND ROBOTS\n\n'
sm=$(curl -sS "$BASE/sitemap.xml" | tr '<' '\n' | grep '^loc>' | sed 's/^loc>//')
n=$(printf '%s\n' "$sm" | grep -c 'http')
[ "$n" = "10" ] && ok "the sitemap lists exactly 10 URLs" \
                || bad "the sitemap lists $n URLs, expected 10"
for u in $sm; do
  case "$u" in
    "$CANON"/*) ;;
    *) bad "sitemap entry is on the wrong host: $u"; continue ;;
  esac
  case "$u" in */) ;; *) bad "sitemap entry has no trailing slash: $u"; continue ;; esac
  want=$(printf '%s\n' "$PATHS" | grep -c "^${u#$CANON}\$")
  [ "$want" = "1" ] && ok "in the sitemap and in the ten   ${u#$CANON}" \
                    || bad "sitemap lists a URL that is not one of the ten: $u"
done
for p in $PATHS; do
  printf '%s\n' "$sm" | grep -q "^$CANON$p\$" \
    || bad "one of the ten is missing from the sitemap: $p"
done

# ------------------------------------------------------------------
printf '\n== EVERY CANONICAL AGAINST THE URL IT SITS ON\n\n'
for p in $PATHS; do
  got=$(curl -sSL "$BASE$p" | tr '>' '\n' | grep -i 'rel="canonical"' \
        | sed -E 's/.*href="([^"]*)".*/\1/' | head -1)
  want="$CANON$p"
  if [ -z "$got" ]; then bad "no canonical at all on   $p"
  elif [ "$got" = "$want" ]; then ok "canonical matches   $got"
  else
    bad "canonical mismatch on $p"
    printf '        it says  %s\n        want     %s\n' "$got" "$want"
  fi
done

# ------------------------------------------------------------------
printf '\n== THE SHARE CARD RESOLVES\n\n'
img=$(curl -sS "$BASE/" | tr '>' '\n' | grep -i 'property="og:image"' \
      | sed -E 's/.*content="([^"]*)".*/\1/' | head -1)
printf '  og:image on the game root is  %s\n' "$img"
case "$img" in
  "$CANON"/*) ok "og:image is absolute and on the canonical host" ;;
  *) bad "og:image is not on the canonical host: $img" ;;
esac
hdr=$(curl -sS -o /dev/null -w '%{http_code} %{content_type} %{size_download}' \
      "$BASE${img#$CANON}")
case "$hdr" in
  200\ image/*) ok "og:image resolves: $hdr" ;;
  *) bad "og:image does not resolve: $hdr" ;;
esac

# ------------------------------------------------------------------
printf '\n'
if [ "$fail" = "0" ]; then
  printf '  ALL CLEAR, %s checks against %s\n\n' "$pass" "$BASE"
  exit 0
fi
printf '  %s FAILED, %s passed, against %s\n\n' "$fail" "$pass" "$BASE"
exit 1
