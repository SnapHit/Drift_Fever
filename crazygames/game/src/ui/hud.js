/* THE HUD. The running total at the top, the live chain by the car
   (projected from its position every frame), the multiplier, callouts
   that rise and fade, a small speed and angle readout, the run's lap or
   distance and time with the best to beat, the 3 2 1 GO countdown, and
   an exit button back to the title. Plain DOM, updated only when a value
   changes, so it costs nothing at 60fps.

   With the spectacle round on (briefs/SPECTACLE.md 4) the score reacts:
   the number by the car pops with weight at every step of the
   multiplier and grows and changes colour with it (HUD_SHOW); a banked
   chain flies from the car to the total, which pops as it lands; a
   lost chain breaks in two and falls. Plain DOM and CSS animations, a
   few elements a second at most. */
import { FX_ON } from '../fx.js';
import { CLEAN } from '../newplay.js';
import { nudgeAllowed, nudgeLineAllowed, nudgeTick, nudgeTaken, nudgeFinish, NUDGE_LIMIT } from './nudge.js';
import { t, t as tr, worded, onLang, sayCallout } from '../i18n/index.js';
/* THE PHONE'S BEST SHAPE (6 December 2026, by the author's word): on a
   touch screen, the turn icon (#rotate) pulses while the phone is held
   upright; once it is turned, the full screen button pulses until the
   game is full screen (where the browser offers it); and if either is
   still to do after NUDGE.AFTER seconds with the HUD up, one line says
   so, once a visit, for NUDGE.SHOWN seconds. Ignoring both is fine:
   nothing else ever asks, and since 9 December 2026 the pulses and the
   turn icon show for a few seconds a visit and stop asking altogether
   after a few visits declined (ui/nudge.js). */
const isFullscreen = () => { try { return !!(document.fullscreenElement || document.webkitFullscreenElement); } catch (e) { return false; } };   // as ui/fullscreen.js says it, without loading that module where there is no page (Node)
export const NUDGE = { AFTER: 20, SHOWN: 6,
  WORDS: worded({}, 'nudge', ['both', 'turn', 'full', 'homeBoth', 'homeFull']) };   // the words in the language's table (src/i18n/en.js 'nudge.*'); home: an iPhone's Safari, where the button shows how (ui/fullscreen.js homeScreenHelp)

export const HUD_SHOW = {
  GROW:        0.12,     // the live number grows this share per multiplier step
  GROW_MAX:    6,        // up to this multiplier
  HEAT_CLASSES: 5,       // h1 to h5: the colour by multiplier (index.html)
  FLY_TIME:    560,      // ms for a banked chain to reach the total
  BREAK_TIME:  700,      // ms a lost chain takes to fall apart
};

/* THE DRIFT RACE'S HUD (briefs/DRIFT-RACE.md 3; the code says battle):
   the rival's total beside the player's, the player's place and the gap
   riding under his car so they read without looking away from the cars,
   the close bonus there while it counts, a pop over the car that banks a
   lead bonus in that car's colour, a tag with the rival's name over his
   car, and an arrow at the edge of the screen with the distance when he
   is out of view. */
export const HUD_BATTLE = {
  METER_BELOW:   46,       // px under the player's car the place, the gap and the close bonus ride
  METER_SEGS:    5,        // segments of the close meter
  POP_UP:        2.6,      // m over a car its lead pop starts
  POP_TIME:      1300,     // ms a lead pop rises and fades
  TAG_UP:        2.3,      // m over the rival's car his tag sits
  EDGE:          34,       // px from the screen's edge the arrow sits
  ARROW_TOP:     84,       // px more below the top edge, clear of the totals
  ARROW_LOW:     0.6,      // and no lower than this share of the height, clear of the pads
  LIVE_SIDE:     118,      // px the live score moves beside the player's car, away from the rival, so it never sits on him
  LIVE_DOWN:     34,       // px down from over the roof
  SMOOTH:        0.12,     // s, the meter's easing
};

export function createHud(root) {
  const el = document.createElement('div');
  el.id = 'hud';
  el.innerHTML = `
    <div id="total"><span id="totalN">0</span><span id="totalL">points</span><span id="toBeat"></span></div>
    <div id="live"><span id="liveN"></span><span id="liveM"></span></div>
    <div id="callouts"></div>
    <div id="readout"><span id="speed">0</span><span class="u">km/h</span><span id="angle">0</span><span class="u">deg</span></div>
    <div id="runinfo"><span id="lap"></span><span id="clock"></span></div>
    <div id="count"></div>
    <div id="missions" hidden></div>
    <canvas id="streaks"></canvas>
    <div id="boost">BOOST</div>
    <div id="vs" hidden><span class="vsl">VS</span><b id="vsName"></b><span id="vsN">0</span><span id="vsLead"></span></div>
    <div id="meter" hidden><div id="place"><b id="placeN">1ST</b><span id="gapT"></span><span id="lineT"></span></div><div id="close" hidden><i></i><i></i><i></i><i></i><i></i><b id="meterT"></b></div></div>
    <div id="tag" hidden><b id="tagName"></b><span id="tagMult"></span></div>
    <div id="arrow" hidden><span class="ar">&#9650;</span><b id="arrowD"></b></div>
    <div id="prompt1" hidden></div>
    <div id="park" hidden><b id="parkT"></b><span id="parkA">&#9650;</span><span id="parkP"><i></i><i></i><i></i></span><em id="parkW"></em></div>
    <div id="parktip" hidden></div>
    <button type="button" id="plist" aria-label="the park's challenges" title="Challenges (L)" hidden><span>&#9776;</span><b id="plistN"></b></button>
    <button type="button" id="exit" aria-label="back to the title">&#10005;</button>
    <button type="button" id="fs" aria-label="full screen" hidden></button>
    <button type="button" id="snd" aria-label="sound" hidden></button>
    <div id="orient" hidden></div>
    <div id="rotate" aria-hidden="true"><svg viewBox="0 0 64 64" width="64" height="64"><g class="ph"><rect x="22" y="10" width="20" height="36" rx="4" fill="none" stroke="#fff" stroke-width="3.5"/><circle cx="32" cy="41" r="1.8" fill="#fff"/></g><path d="M12 40 A22 22 0 0 0 34 58" fill="none" stroke="#ffd34d" stroke-width="3.5" stroke-linecap="round"/><path d="M28 52 L34 58 L27 62" fill="none" stroke="#ffd34d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;   // TURN TO LANDSCAPE (6 December 2026, the author's word): a silent pulsing phone, only on a touch screen held upright, in a run or the park (index.html #rotate)
  root.appendChild(el);
  /* the words built into the HUD above, in the chosen language, and again when it changes (src/i18n/index.js) */
  function label() {
    el.querySelector('#totalL').textContent = t('hud.points'); el.querySelector('#readout .u:last-child').textContent = t('hud.deg'); el.querySelector('#boost').textContent = t('hud.boost');
    const pl = el.querySelector('#plist'); pl.setAttribute('aria-label', t('hud.plistAria')); pl.title = t('hud.plistTitle');
    el.querySelector('#exit').setAttribute('aria-label', t('hud.exitAria'));
  }
  label(); onLang(label);
  /* THE DOCK (briefs/IPHONE.md, 7 December 2026: nothing over the car or the road ahead). On a touch screen the live number, and in a race the place under the car, leave the car: the number sits under the total it is about to join, the place under the lap and the clock (index.html #hud.dock). A desktop keeps both by the car. */
  const dock = (() => { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  if (dock) { el.classList.add('dock'); el.querySelector('#total').appendChild(el.querySelector('#live')); el.querySelector('#runinfo').appendChild(el.querySelector('#meter')); }
  const total = el.querySelector('#totalN'), live = el.querySelector('#live'), liveN = el.querySelector('#liveN'), liveM = el.querySelector('#liveM');
  const callouts = el.querySelector('#callouts'), speed = el.querySelector('#speed'), angle = el.querySelector('#angle');
  const lapEl = el.querySelector('#lap'), clockEl = el.querySelector('#clock'), countEl = el.querySelector('#count'), toBeat = el.querySelector('#toBeat'), exit = el.querySelector('#exit'), fs = el.querySelector('#fs'), snd = el.querySelector('#snd'), missionsEl = el.querySelector('#missions');
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let lastTotal = -1, lastLive = -1, lastMult = -1, lastSpeed = -1, lastAngle = -1, lastNear = null, lastVisible = null, lastLap = '', lastClock = '', lastCount = '', lastBeat = '';
  let shown = 0;
  const v = { x: 0, y: 0, z: 0 };
  let lastText = '', lastHeat = 0;
  const totalBox = el.querySelector('#total');
  const vs = el.querySelector('#vs'), vsName = el.querySelector('#vsName'), vsN = el.querySelector('#vsN'), vsLead = el.querySelector('#vsLead');
  const meter = el.querySelector('#meter'), segs = [...meter.querySelectorAll('i')], meterT = el.querySelector('#meterT');
  const placeBox = el.querySelector('#place'), placeN = el.querySelector('#placeN'), gapT = el.querySelector('#gapT'), lineT = el.querySelector('#lineT'), closeBox = el.querySelector('#close');
  const tag = el.querySelector('#tag'), tagName = el.querySelector('#tagName'), tagMult = el.querySelector('#tagMult');
  const arrow = el.querySelector('#arrow'), arrowD = el.querySelector('#arrowD'), prompt1 = el.querySelector('#prompt1');
  const bat = { rivalX: null, on: false, k: 0, lastN: -1, lastLead: '', lastSeg: -1, lastMode: '', lastT: '', lastTag: null, lastArrow: null, lastMult: '', promptT: 0, lastPlace: '', lastGap: '', heard: 0 };
  const carPx = { x: 0, y: 0 };
  let tmpV = null;
  /* a banked chain flies from where the number was to the total */
  function fly(text) {
    const d = document.createElement('div');
    d.className = 'fly ' + (lastHeat ? 'h' + lastHeat : '');
    d.textContent = text;
    el.appendChild(d);
    const r = total.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
    if (dock) { v.x = x1; v.y = r.bottom + 40; }   // docked, the number leaves from under the total
    const anim = d.animate([
      { transform: 'translate(' + v.x + 'px,' + (v.y - 30) + 'px) translate(-50%,-50%) scale(1.25)', opacity: 1 },
      { transform: 'translate(' + ((v.x + x1) / 2) + 'px,' + (Math.min(v.y, y1) - 40) + 'px) translate(-50%,-50%) scale(1.1)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(0.55)', opacity: 0.2 },
    ], { duration: HUD_SHOW.FLY_TIME, easing: 'cubic-bezier(0.5, 0, 0.75, 1)' });
    const done = () => { d.remove(); total.classList.remove('pop'); void total.offsetWidth; total.classList.add('pop'); };
    anim.onfinish = done;
    setTimeout(() => { if (d.isConnected) done(); }, HUD_SHOW.FLY_TIME + 200);   // where animations do not run
  }
  /* a lost chain breaks in two and falls */
  function shatter(text) {
    if (dock) { const r = total.getBoundingClientRect(); v.x = r.left + r.width / 2; v.y = r.bottom + 40; }
    for (const side of [-1, 1]) {
      const d = document.createElement('div');
      d.className = 'shard ' + (side < 0 ? 'l' : 'r');
      d.textContent = text;
      el.appendChild(d);
      const base = 'translate(' + v.x + 'px,' + (v.y - 30) + 'px) translate(-50%,-50%)';
      d.animate([
        { transform: base, opacity: 1 },
        { transform: base + ' translate(' + side * 46 + 'px, 70px) rotate(' + side * 28 + 'deg)', opacity: 0 },
      ], { duration: HUD_SHOW.BREAK_TIME, easing: 'cubic-bezier(0.3, 0, 0.9, 0.6)' }).onfinish = () => d.remove();
      setTimeout(() => d.remove(), HUD_SHOW.BREAK_TIME + 200);
    }
  }
  /* SPEED STREAKS: thin lines rushing out from the centre of the screen,
     fading in above STREAK_FROM m/s and strongest while boosting. Drawn
     only; a fixed pool, so nothing allocates per frame. */
  const STREAK_FROM = 28, STREAK_FULL = 52, STREAKS = 40;
  const sc = el.querySelector('#streaks'), sx = sc.getContext('2d'), boostEl = el.querySelector('#boost');
  const pool = [];
  let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < STREAKS; i++) pool.push({ a: rnd() * Math.PI * 2, r: rnd(), sp: 0.6 + rnd() * 0.8 });
  let lastBoost = false, streakOn = false;
  function streaks(pose, view, dt) {
    const k = Math.min(1, Math.max(0, (pose.speed - STREAK_FROM) / (STREAK_FULL - STREAK_FROM))) * 0.55 + (pose.boost > 0 ? 0.45 : 0);
    if (k <= 0.01) { if (streakOn) { sx.clearRect(0, 0, sc.width, sc.height); streakOn = false; } return; }
    streakOn = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(view.w * dpr), H = Math.round(view.h * dpr);
    if (sc.width !== W || sc.height !== H) { sc.width = W; sc.height = H; }
    sx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.42, R = Math.hypot(W, H) * 0.6;
    sx.lineCap = 'round';
    for (const p of pool) {
      p.r += p.sp * dt * (1.2 + k * 2.4);
      if (p.r > 1) { p.r -= 1; p.a = rnd() * Math.PI * 2; }
      const r0 = (0.35 + p.r * 0.65) * R, len = (0.04 + 0.12 * k) * R * p.r;
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      sx.strokeStyle = 'rgba(220,245,255,' + (0.35 * k * p.r).toFixed(3) + ')';
      sx.lineWidth = (1 + 1.5 * k) * dpr;
      sx.beginPath(); sx.moveTo(cx + ca * r0, cy + sa * r0); sx.lineTo(cx + ca * (r0 + len), cy + sa * (r0 + len)); sx.stroke();
    }
  }
  /* THE PARK'S READOUT (briefs/PLAYGROUND.md 2): what is being counted,
     as it is counted ("DONUTS 3"), three pips for the levels (lit for
     those this count has reached, gold for those already won and paid),
     and for a moment the level just won and what it paid. It sits under
     the total at the top, never over the car. */
  const parkBox = el.querySelector('#park'), parkT = el.querySelector('#parkT'), parkW = el.querySelector('#parkW'), parkPips = [...el.querySelectorAll('#parkP i')], parkTip = el.querySelector('#parktip'), plist = el.querySelector('#plist'), plistN = el.querySelector('#plistN');
  /* the phone's best shape (NUDGE above): the full screen button pulses on a phone turned on its side, and the one line once a visit */
  const orientEl = el.querySelector('#orient'), mq = q => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
  const nd = { t: 0, said: false, showT: 0, fsOn: false, rotOn: true, after: 0, upAtEnd: false };
  const rotateEl = el.querySelector('#rotate');
  /* ONE MESSAGE AT A TIME (briefs/IPHONE.md): the best shape line, a race's first line and the score's callouts share one place on a touch screen (index.html, the events' place), so while one of the two lines is up a callout's words are not shown (its sound, its flight and the score still are), and the best shape line waits for the place to be free */
  const quiet = () => !prompt1.hidden || (dock && !orientEl.hidden);   // a race's first line and its callouts share a place on a desktop too
  /* the countdown's card (the run's heading and its missions) is on the screen: the best shape line never covers it (8 December 2026: upright it sat over "Drive a clean lap" on a race's card) */
  const cardUp = () => !missionsEl.hidden && missionsEl.getClientRects().length > 0;
  const busy = () => cardUp() || (dock && (!prompt1.hidden || callouts.childElementCount > 0));
  function nudge(dt) {
    if (!el.classList.contains('hidden') && mq('(pointer: fine)')) {   /* a desktop: the full screen button pulses until the game is full screen, from the first frame (8 December 2026, the author: "a pulsing nudge to make the game fullscreen as soon as it loads") */
      const on = !fs.hidden && !isFullscreen() && nudgeAllowed();   // and only for its allowance (ui/nudge.js, 9 December 2026)
      if (on !== nd.fsOn) { nd.fsOn = on; fs.classList.toggle('nudge', on); }
      nudgeTick(dt, on);
      return;
    }
    if (el.classList.contains('hidden') || !mq('(pointer: coarse)')) { if (nd.fsOn) { nd.fsOn = false; fs.classList.remove('nudge'); } return; }
    /* A PHONE'S NUDGES, IN ORDER (9 December 2026, the author after a test: the turn icon "doesn't appear for long enough. Make it appear until the end of the 'for the best experience' message"; and a player who keeps the phone upright should still be nudged to go full screen, "immediately after the 'for the best experience' message finishes"). Held upright: the turn icon shows until the one line has been said and has gone; then, if the phone is still upright, the full screen button pulses for NUDGE_LIMIT.SECONDS. On its side: the full screen button pulses until the line has gone. Then nothing more that visit (ui/nudge.js nudgeFinish, which also counts a visit declined). */
    const upright = mq('(orientation: portrait)'), fsTo = !fs.hidden && !isFullscreen() && document.documentElement.dataset.homehelp !== 'seen';
    if (nd.wasUp && !upright) nudgeTaken();   // the phone was turned: the player takes the nudges (ui/nudge.js)
    nd.wasUp = upright;
    const k = dt > 0 && dt < 0.25 ? dt : 0;
    if (nd.showT > 0) { nd.showT -= k; if (nd.showT <= 0 || (!upright && !fsTo)) { nd.showT = 0; orientEl.hidden = true; nd.upAtEnd = upright; } }
    else if (!nd.said && (upright || fsTo) && nudgeLineAllowed()) {
      nd.t += k;
      if (nd.t >= NUDGE.AFTER && !busy()) { nd.said = true; nd.showT = NUDGE.SHOWN; const home = (() => { try { return navigator.standalone === false; } catch (e) { return false; } })();
        orientEl.textContent = NUDGE.WORDS[upright ? (!fs.hidden ? (home ? 'homeBoth' : 'both') : 'turn') : (home ? 'homeFull' : 'full')]; orientEl.hidden = false; }
    }
    const lineOver = nd.said && nd.showT <= 0;
    if (lineOver) nd.after += k;
    const live = nudgeAllowed();
    if (live && lineOver && (!nd.upAtEnd || nd.after >= NUDGE_LIMIT.SECONDS || !fsTo)) nudgeFinish();   // the order has run its course
    const rotateOn = nudgeAllowed() && upright && !lineOver;
    const fsNudge = nudgeAllowed() && fsTo && (lineOver ? nd.upAtEnd && nd.after < NUDGE_LIMIT.SECONDS : !upright);
    if (fsNudge !== nd.fsOn) { nd.fsOn = fsNudge; fs.classList.toggle('nudge', fsNudge); }
    if (rotateOn !== nd.rotOn) { nd.rotOn = rotateOn; rotateEl.classList.toggle('off', !rotateOn); }
  }
  const parkA = el.querySelector('#parkA');
  const pk = { goal: null, goalKey: '', goalAng: null, on: false, text: '', pips: '', won: '', wonT: 0, wonId: null, tipT: 0, tally: '', shown: false, idle: null, idleOn: false };
  return {
    el, exit, fs, snd, plist, goal: parkBox,
    /* the park's HUD on or off: the list button with its tally ("7/24") and the readout */
    /* idle: [what, where] the readout says while no challenge is live (6 December 2026: a new player did not see the park's purpose), or null */
    setPark(on, tally, idle) {
      pk.on = !!on; plist.hidden = !on; el.classList.toggle('inpark', !!on);
      if (idle !== undefined) { pk.idle = idle || null; pk.shown = null; }
      if (!on) { parkBox.hidden = true; parkTip.hidden = true; pk.shown = false; pk.text = ''; pk.pips = ''; pk.won = ''; pk.wonT = 0; pk.tipT = 0; }
      if (on && tally !== undefined && tally !== pk.tally) { pk.tally = tally; plistN.textContent = tally; }
    },
    /* one line on what the park is, for a while */
    parkTip(text, seconds, cls) { parkTip.textContent = text; parkTip.hidden = false; pk.tipT = seconds || 5; parkTip.className = cls || ''; },   // cls: 'loan' for play first's line (briefs/NEW-PLAYER.md), placed under the prompts' SKIP on a phone
    /* a level just won: { id, label, level (bronze, silver or gold), coins, seconds } */
    parkWon(w) { pk.wonT = w.seconds || 2.6; pk.wonLabel = w.label; pk.wonLevel = w.level; pk.wonCoins = w.coins; pk.wonId = w.id; },
    /* the guided goal in the readout's place (LOOP.PARK.GUIDE): { n, of, word, text, angle (radians, 0 ahead, + right) or null, dist (m) or null, done, held (s) or null, tap, free (a level won may cover it) }, { intro: [line, line] }, or null */
    parkGoal(g) { pk.goal = g || null; },
    /* every frame in the park: live { id, value, level } from the judge, label and said its words, won the saved level of that challenge */
    park(live, label, said, won, dt) {
      if (!pk.on) return;
      if (pk.tipT > 0) { pk.tipT -= dt; if (pk.tipT <= 0) parkTip.hidden = true; }
      if (pk.wonT > 0) pk.wonT -= dt;
      if (pk.goal && !pk.goal.free) pk.wonT = 0;   // the opening steps before the race have the readout to themselves: a level won in the middle of the hold is paid, and does not cover the seconds being counted
      const winning = pk.wonT > 0;
      if (pk.goal && !winning) {   /* a guided goal has the readout while it lasts: over a live challenge too, so the way on is always there */
        const g = pk.goal, secs = typeof g.held === 'number' && (g.held > 0 || !g.done) ? t('rs.secs', { s: g.held.toFixed(1) }) : '';
        const key = (g.intro ? g.intro.join('|') : g.n + '|' + g.text) + '|' + (g.done ? 'd' : '') + '|' + secs + '|' + (g.dist === null || g.dist === undefined ? '' : Math.round(g.dist / 5) * 5);
        if (!pk.shown || pk.idleOn !== 'goal') { pk.shown = true; pk.idleOn = 'goal'; parkBox.hidden = false; }
        if (key !== pk.goalKey) { pk.goalKey = key; pk.text = ''; pk.won = ''; pk.pips = ''; pk.goalAng = undefined;   // the arrow is set again for every new text (an intro has none)

          parkT.textContent = g.intro ? g.intro[0] : g.done ? (secs ? t('guide.held', { s: g.held.toFixed(1) }) : t('park.done')) + (g.coins ? '  +' + g.coins : '') : t('park.goal', { word: g.word || t('park.goalWord'), n: g.n, of: g.of, text: g.text });
          parkW.textContent = g.intro ? g.intro[1] : g.done ? '' : secs ? secs : g.dist === null ? '' : t('u.mNb', { n: Math.round(g.dist) });   // the hold's seconds as they are held, or the metres to the target, never split from their unit when the line wraps
          parkBox.className = 'goal' + (g.done ? ' done' : '') + (g.tap ? ' tap' : '') + (secs && !g.done ? ' held' : ''); }
        const ang = g.done || g.intro || g.angle === null || g.angle === undefined ? null : Math.round(g.angle * 180 / Math.PI / 3) * 3;
        if (ang !== pk.goalAng) { pk.goalAng = ang; parkA.style.display = ang === null ? 'none' : ''; if (ang !== null) parkA.style.transform = 'rotate(' + ang + 'deg)'; }
        return;
      }
      if (pk.idleOn === 'goal') { pk.idleOn = null; pk.shown = null; pk.goalKey = ''; pk.goalAng = undefined; parkA.style.display = 'none'; pk.text = ''; pk.won = ''; parkBox.className = ''; }
      const show = winning || !!live.id, idle = !show && !!pk.idle;
      if (show !== pk.shown || idle !== pk.idleOn) { pk.shown = show; pk.idleOn = idle; parkBox.hidden = !show && !idle; parkBox.classList.toggle('idle', idle); }
      if (idle) {   /* nothing live: what the park is for, in the readout's own place, until the career has a run */
        if (pk.text !== pk.idle[0]) { pk.text = pk.idle[0]; parkT.textContent = pk.idle[0]; }
        if (pk.won !== pk.idle[1]) { pk.won = pk.idle[1]; parkW.textContent = pk.idle[1]; parkBox.className = 'idle'; }
        return;
      }
      if (!show) return;
      /* while a level just won is up, the line is that challenge's (with its count, if it is the one still being counted) */
      const text = winning ? pk.wonLabel + (live.id === pk.wonId ? ' ' + said : '') : label + ' ' + said;
      if (text !== pk.text) { pk.text = text; parkT.textContent = text; }
      const wonText = winning ? t('lv.' + String(pk.wonLevel).toLowerCase()).toUpperCase() + (pk.wonCoins ? ' +' + pk.wonCoins : '') : '';
      if (wonText !== pk.won) { pk.won = wonText; parkW.textContent = wonText; parkBox.className = winning ? 'won ' + pk.wonLevel : ''; if (winning) { parkBox.classList.remove('pop'); void parkBox.offsetWidth; parkBox.classList.add('pop'); } }
      const lv = live.id && (!winning || live.id === pk.wonId) ? live.level : 0, had = live.id && (!winning || live.id === pk.wonId) ? won : 0, pips = lv + ':' + had;
      if (pips !== pk.pips) { pk.pips = pips; parkPips.forEach((p, i) => { p.className = i < had ? 'paid' : i < lv ? 'on' : ''; }); }
    },
    setVisible(on) { el.classList.toggle('hidden', !on); },
    /* text for the lap or distance slot and the clock; '' hides */
    setRun(lap, clock) {
      if (lap !== lastLap) { lastLap = lap; lapEl.textContent = lap; }
      if (clock !== lastClock) { lastClock = clock; clockEl.textContent = clock; }
    },
    setToBeat(text) { if (text !== lastBeat) { lastBeat = text; toBeat.textContent = text; } },
    /* over the countdown: which run this is (head: { label, name }) and
       the track's missions ([{ text, done }]); neither hides the box */
    setMissions(list, head) {
      if (!list && !head) { if (!missionsEl.hidden) { missionsEl.hidden = true; missionsEl.innerHTML = ''; } return; }
      missionsEl.innerHTML = (head ? '<i>' + esc(head.label) + '</i><strong>' + esc(head.name) + '</strong>' : '')
        + (list && list.length ? '<b>' + t('hud.missions') + '</b>' + list.map(m => '<span class="' + (m.done ? 'done' : '') + '">' + (m.done ? '&#10003;' : '&#9671;') + ' ' + esc(m.text) + '</span>').join('') : '');
      missionsEl.classList.toggle('headed', !!head);
      missionsEl.classList.toggle('battle', !!(head && head.battle));
      missionsEl.hidden = false;
      if (!orientEl.hidden) { nd.showT = 0; orientEl.hidden = true; nd.said = false; }   // the card comes first; the best shape line waits until it has gone, and is said then
    },
    /* a one line notice that rises and fades like the score's callouts */
    notice(text, kind) {
      if (quiet()) return;
      if (CLEAN) callouts.textContent = '';   // one at a time (newplay.js CLEAN)
      const d = document.createElement('div');
      d.className = 'callout ' + (kind || 'good');
      d.textContent = text;
      callouts.appendChild(d);
      setTimeout(() => d.remove(), 1500);
    },
    /* '' for none, else the big number or GO */
    setCount(text, go) {
      if (text !== lastCount) { lastCount = text; if (text) el.classList.toggle('started', !!go);   /* the start lights are over at GO: a touch screen clears the countdown's missions then (index.html #hud.dock.started) */  countEl.textContent = text; countEl.classList.toggle('on', !!text); countEl.classList.toggle('go', !!go); if (text) { countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); } }
    },
    /* extra: in a race, the lead and line bonuses the player has banked, shown in his total */
    update(score, pose, camera, THREE, view, dt, extra) {
      nudge(dt);
      const s = score.state, shownTotal = s.total + (extra || 0);
      if (!tmpV) tmpV = new THREE.Vector3();
      streaks(pose, view, dt || 1 / 60);
      const boosting = pose.boost > 0;
      if (boosting !== lastBoost) { lastBoost = boosting; boostEl.classList.toggle('on', boosting); }
      if (shownTotal !== lastTotal) { lastTotal = shownTotal; const t = String(shownTotal); total.textContent = t; if (total.dataset.len !== String(t.length)) total.dataset.len = t.length; }   // its length, so a phone held upright can set a long total smaller (index.html, 4 December 2026)
      const kmh = Math.round(pose.speed * 3.6), deg = Math.round(s.angle);
      if (kmh !== lastSpeed) { lastSpeed = kmh; speed.textContent = String(kmh); }
      if (deg !== lastAngle) { lastAngle = deg; angle.textContent = String(deg); }
      if (bat.on) { const q = tmpV.set(pose.x, (pose.y || 0) + 0.2, pose.z).project(camera); carPx.x = (q.x * 0.5 + 0.5) * view.w; carPx.y = (-q.y * 0.5 + 0.5) * view.h; }
      const visible = s.chain >= 1;
      if (visible !== lastVisible) { lastVisible = visible; live.classList.toggle('on', visible); }
      if (visible) {
        const n = Math.round(s.chain);
        if (n !== lastLive) { lastLive = n; liveN.textContent = String(n); lastText = String(n) + (s.mult > 1 ? ' x' + s.mult : ''); }
        if (s.mult !== lastMult) {
          const up = s.mult > lastMult && lastMult > 0;
          lastMult = s.mult; liveM.textContent = s.mult > 1 ? 'x' + s.mult : ''; live.classList.add('bump'); setTimeout(() => live.classList.remove('bump'), 180);
          if (FX_ON) {
            const h = Math.min(HUD_SHOW.HEAT_CLASSES, s.mult);
            for (let k = 1; k <= HUD_SHOW.HEAT_CLASSES; k++) live.classList.toggle('h' + k, k === h);
            lastHeat = h;
            live.style.setProperty('--k', String(1 + HUD_SHOW.GROW * (Math.min(HUD_SHOW.GROW_MAX, s.mult) - 1)));
            if (up) { live.classList.remove('pop'); void live.offsetWidth; live.classList.add('pop'); }
          }
        }
        if (s.near !== lastNear) { lastNear = s.near; live.classList.toggle('near', s.near); }
        // project the car's roof to the screen
        const p = new THREE.Vector3(pose.x, 1.9, pose.z).project(camera);
        v.x = (p.x * 0.5 + 0.5) * view.w; v.y = (-p.y * 0.5 + 0.5) * view.h;
        /* in a battle, beside the car on the side away from the rival, as far as the screen allows */
        if (bat.on && bat.rivalX !== null) { const side = bat.rivalX > v.x ? -1 : 1; v.x = Math.max(70, Math.min(view.w - 70, v.x + side * HUD_BATTLE.LIVE_SIDE)); v.y += HUD_BATTLE.LIVE_DOWN; }
        if (!dock) live.style.transform = 'translate(' + Math.round(v.x) + 'px,' + Math.round(v.y) + 'px)';
      }
      if (s.calloutCount < shown) shown = 0;
      const fresh = Math.min(s.callouts.length, s.calloutCount - shown);
      for (let i = s.callouts.length - fresh; i < s.callouts.length; i++) {
        const c = s.callouts[i];
        /* THE CLEAN FIRST MINUTE (newplay.js CLEAN): a banked chain already flies to the total and a lost one already breaks and falls, so neither is said in words as well; one callout at a time, small, out of the road (index.html body.clean) */
        const carried = CLEAN && FX_ON && ((c.kind === 'bank' && !/^(CLEAN|PACE)/.test(c.text)) || (c.kind === 'lost' && lastText));
        if (!carried && !quiet()) {
          if (CLEAN) callouts.textContent = '';
          const d = document.createElement('div');
          d.className = 'callout ' + c.kind;
          d.textContent = sayCallout(c.text);   // the words in the chosen language (src/i18n/index.js); the English text is the scorer's own, read by the sounds
          callouts.appendChild(d);
          setTimeout(() => d.remove(), 1500);
        }
        if (FX_ON && c.kind === 'bank' && !/^(CLEAN|PACE)/.test(c.text)) fly(c.text.split(' ')[0]);
        else if (FX_ON && c.kind === 'lost' && lastText) shatter(lastText);
      }
      shown = s.calloutCount;
    },
    /* the battle: { name } or null */
    setBattle(b) {
      bat.on = !!b; bat.rivalX = null; vs.hidden = !b; meter.hidden = true; tag.hidden = true; arrow.hidden = true; prompt1.hidden = true; bat.lastN = -1; bat.lastLead = ''; bat.lastSeg = -1; bat.lastMode = ''; bat.lastT = ''; bat.lastTag = null; bat.lastArrow = null; bat.k = 0; bat.lastPlace = ''; bat.lastGap = ''; bat.lastLine = ''; bat.heard = 0;
      el.classList.toggle('battle', !!b);
      if (b) { vsName.textContent = b.name.toUpperCase(); tagName.textContent = b.name.toUpperCase(); }
    },
    /* one line, once, at the moment it applies */
    prompt(text, seconds) { if (!missionsEl.hidden) { missionsEl.hidden = true; missionsEl.innerHTML = ''; }   /* the countdown's box gives way to the race's first line (they met at 800x450) */
      if (dock) { callouts.textContent = ''; if (!orientEl.hidden) { nd.showT = 0; orientEl.hidden = true; } } prompt1.textContent = text; prompt1.hidden = false; prompt1.classList.remove('in'); void prompt1.offsetWidth; prompt1.classList.add('in'); bat.promptT = seconds || 3; },
    /* every frame of a race: t the close bonus's state, rival, the
       player's score state, rv the rival's drawn pose (or null), lead the
       lead gates' state (scoring/lead.js) */
    battle(t, rival, mine, rv, camera, THREE, view, dt, counting, lead, marginOf) {
      if (!bat.on) return;
      const L = lead || { player: { total: 0 }, rival: { total: 0 }, place: 1, gap: 0, events: [], eventCount: 0 };
      const theirs = rival.points() + L.rival.total, ours = mine.total + L.player.total;
      /* the pill is the points, which decide the race: his total and how far ahead or behind on points the player is. "Leads" is never said here: who is ahead on the road is the place under the car */
      const shown = counting ? '' : String(theirs);
      if (shown !== bat.lastN) { bat.lastN = shown; vsN.textContent = shown; }
      const ahead = ours > theirs ? 'ahead' : ours < theirs ? 'behind' : 'level';
      const leadT = counting ? tr('race.mostWins') : ahead === 'level' ? tr('race.level') : tr(ahead === 'ahead' ? 'race.ahead' : 'race.behind', { n: Math.abs(ours - theirs).toLocaleString('en-AU') });
      if (leadT !== bat.lastLead) { bat.lastLead = leadT; vs.className = counting ? 'level' : ahead; vsLead.textContent = leadT; }
      if (bat.promptT > 0) { bat.promptT -= dt; if (bat.promptT <= 0) prompt1.hidden = true; }
      /* under the player's car: his place and the gap, and the close bonus while it counts */
      /* over the countdown the sweep swings round the cars, so the place waits for GO */
      if (counting) { if (!meter.hidden) meter.hidden = true; }
      else if (meter.hidden) meter.hidden = false;
      const place = counting ? tr('race.grid') : L.place === 1 ? tr('race.first') : tr('race.second');
      if (place !== bat.lastPlace) { bat.lastPlace = place; placeN.textContent = place; placeBox.className = counting ? 'grid' : L.place === 1 ? 'first' : 'second'; }
      const gap = counting || !rival.solid() || L.gap < 0.05 ? '' : (L.place === 1 ? '+' : '-') + L.gap.toFixed(1) + ' s';
      if (gap !== bat.lastGap) { bat.lastGap = gap; gapT.textContent = gap; }
      /* what being first is worth at the line as things stand: the line bonus and the margin so far */
      const atLine = !counting && L.place === 1 && rival.solid() && L.lineValue ? tr('race.atLine', { n: (L.lineValue + (marginOf ? marginOf(L.gap) : 0)).toLocaleString('en-AU') }) : '';
      if (atLine !== bat.lastLine) { bat.lastLine = atLine; lineT.textContent = atLine; }
      const live = rival.solid() && t.together;
      bat.k += ((live ? t.k : 0) - bat.k) * (1 - Math.exp(-dt / HUD_BATTLE.SMOOTH));
      const mode = live && t.mult > 1 ? 'on' : 'off';
      if (mode !== bat.lastMode) { bat.lastMode = mode; closeBox.hidden = mode === 'off'; closeBox.className = mode; }
      if (mode === 'on') {
        const seg = Math.max(1, Math.round(bat.k * HUD_BATTLE.METER_SEGS));
        if (seg !== bat.lastSeg) { bat.lastSeg = seg; segs.forEach((g, i) => g.classList.toggle('lit', i < seg)); }
        const text = tr('race.close', { m: t.mult.toFixed(1) });
        if (text !== bat.lastT) { bat.lastT = text; meterT.textContent = text; }
      }
      if (!dock) meter.style.transform = 'translate(' + Math.round(carPx.x) + 'px,' + Math.round(carPx.y + HUD_BATTLE.METER_BELOW) + 'px) translate(-50%, 0)';
      /* a lead bonus banked by either car: a pop over that car, in its colour */
      if (bat.heard > L.eventCount) bat.heard = 0;
      if (L.eventCount !== bat.heard) {
        const fresh = L.events.slice(-Math.min(L.events.length, L.eventCount - bat.heard));
        for (const e of fresh) {
          const mineE = e.who === 'player';
          let x = view.w / 2, y = view.h * 0.3;
          if (dock) { const r = vs.getBoundingClientRect(); x = r.left + r.width / 2 + (mineE ? -70 : 70); y = r.bottom + 14; }   /* docked: under the points pill, the player's to the left, never over a car */
          else if (mineE) { x = carPx.x; y = carPx.y - 40; }
          else if (rv) { const q = tmpV.set(rv.pose.x, (rv.pose.y || 0) + HUD_BATTLE.POP_UP, rv.pose.z).project(camera); if (q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1) { x = (q.x * 0.5 + 0.5) * view.w; y = (-q.y * 0.5 + 0.5) * view.h; } else { const r = vs.getBoundingClientRect(); x = r.left + r.width / 2; y = r.bottom + 18; } }
          const d = document.createElement('div');
          d.className = 'leadpop ' + (mineE ? 'you' : 'him') + (e.kind === 'line' ? ' line' : '');
          d.textContent = tr(e.kind === 'line' ? 'race.firstHome' : 'race.lead', { v: e.v });
          d.style.left = Math.round(Math.max(60, Math.min(view.w - 60, x))) + 'px'; d.style.top = Math.round(Math.max(40, Math.min(view.h - 40, y))) + 'px';
          el.appendChild(d);
          setTimeout(() => d.remove(), HUD_BATTLE.POP_TIME);
        }
        bat.heard = L.eventCount;
      }
      /* the tag over his car, or the arrow at the edge when he is out of view */
      if (!rv || rival.state.fade >= 0.95 || !rival.solid() && rival.state.fade > 0.5) { bat.rivalX = null; if (!tag.hidden) tag.hidden = true; if (!arrow.hidden) arrow.hidden = true; return; }
      const p = tmpV.set(rv.pose.x, (rv.pose.y || 0) + HUD_BATTLE.TAG_UP, rv.pose.z).project(camera);
      const inView = p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1;
      bat.rivalX = p.z < 1 ? (p.x * 0.5 + 0.5) * view.w : null;
      if (inView && bat.promptT > 0) { if (!tag.hidden) tag.hidden = true; if (!arrow.hidden) arrow.hidden = true; }   // the prompt says who he is
      else if (inView) {
        if (tag.hidden) tag.hidden = false; if (!arrow.hidden) arrow.hidden = true;
        tag.style.transform = 'translate(' + Math.round((p.x * 0.5 + 0.5) * view.w) + 'px,' + Math.round((-p.y * 0.5 + 0.5) * view.h) + 'px) translate(-50%, -100%)';
        const m = rival.scoring.state.chain > 0 && rival.scoring.state.mult > 1 ? 'x' + rival.scoring.state.mult : '';
        if (m !== bat.lastMult) { bat.lastMult = m; tagMult.textContent = m; }
      } else {
        if (!tag.hidden) tag.hidden = true;
        if (counting) { if (!arrow.hidden) arrow.hidden = true; return; }   // the countdown's sweep has both cars in its frame by design
        if (arrow.hidden) arrow.hidden = false;
        /* the direction on the screen: behind the camera the projection flips */
        let ax = p.x, ay = p.y; if (p.z > 1) { ax = -ax; ay = -ay; }
        const len = Math.hypot(ax, ay) || 1; ax /= len; ay /= len;
        const E = HUD_BATTLE.EDGE, hw = view.w / 2 - E, hh = view.h / 2 - E, sc = Math.min(hw / Math.max(1e-6, Math.abs(ax)), hh / Math.max(1e-6, Math.abs(ay)));
        /* kept clear of the top row of the HUD and of the pads at the bottom */
        const x = view.w / 2 + ax * sc, y = Math.max(E + HUD_BATTLE.ARROW_TOP, Math.min(view.h * HUD_BATTLE.ARROW_LOW, view.h / 2 - ay * sc)), ang = Math.atan2(ax, ay) * 180 / Math.PI;
        arrow.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -50%)';
        arrow.firstElementChild.style.transform = 'rotate(' + Math.round(ang) + 'deg)';
        const d = tr('u.m', { n: Math.round(Math.hypot(rv.pose.x - camera.position.x, rv.pose.z - camera.position.z)) });
        if (d !== bat.lastArrow) { bat.lastArrow = d; arrowD.textContent = d; }
      }
    },
    reset() { shown = 0; callouts.innerHTML = ''; lastTotal = -1; lastLive = -1; lastMult = -1; lastText = ''; bat.heard = 0; for (const d of el.querySelectorAll('.fly, .shard, .leadpop')) { for (const a of d.getAnimations()) a.cancel(); d.remove(); } },   // cancelled, not only taken away: a removed number's flight still finished and popped the next run's total half a second into its countdown (19 December 2026, the "total over vs" of iphone/fit.js)
  };
}
