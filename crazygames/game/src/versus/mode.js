/* RACING ANOTHER PERSON, AS A PLAYER MEETS IT (briefs/VERSUS.md). This is
   everything between the race's connection (client.js), the opponent
   (foe.js), the HUD (hud.js) and main.js, which owns the world, the
   screens and the frame. Three ways in:

   RACE A FRIEND makes a race and opens the share sheet with its link in
   one tap; the race waits for the friend while this phone is in another
   app, or drives the track alone. A friend's link (?vs=CODE) goes straight
   to the race: one card, one button.
   QUICK RACE starts at once against a recorded run near the player's own
   level, or one of the game's rivals where there is none yet, while the
   player waits in line for a person; if one comes both are offered the
   race.
   A CALL says to everybody free that somebody is waiting.

   NOBODY IS LEFT STANDING (24 December 2026, from the independent test).
   One start is one run: the instant the room gave is remembered (begun),
   so nothing that happens to the line can put a player back on the grid of
   a race they have driven. A start called off is told to both. The same
   player's newest window has the seat, whoever they are in the race, and
   the older one says where it went. A link opened after its race says it
   is over, and offers the race again while the other is there. Nobody
   waits for a stranger longer than the room does (VS.MEET_MS).

   THE TRACK IS CHOSEN (25 December 2026, by the author's word after he had
   raced: "we'll also need to allow them to choose the track they want to
   play"). One pick, always the next race's: changed on the menu, by the
   host while a friend is waited for (the friend sees it on the card and is
   told when it changes) and on the results, where the first to ask for
   another race chooses. It moves on to the next of the set by itself as a
   race begins. Two strangers race on the track of whoever had been looking
   longer. The room has the last word on all of it (worker/races.js).

   WHERE IT RUNS. Only on driftfever.com with the rooms open (the Worker's
   /live/health), never in CrazyGames' package. Anywhere else, or shut or
   out of reach, there is no way in and nothing is said. The probes set
   window.__vsTest.

   H, the host's side (main.js): { app, save, hud, sound, view, root,
     begin(o) a run on the road, backdrop(career index), show(menu),
     title(), menuGround(), copy(text, what), stars(), menus(state),
     dress(car, paint, look) the other car, how() the controls in words,
     score(), results(r), next(track) the name of the track the results' next step is on, finish() the run's end, verdict(won), lend(fn) the reactions' button } */
import { HOST } from '../sdk/host.js';
import { VERSUS, LOOP } from '../tune.js';
import { STEP } from '../physics/vehicle.js';
import { CAREER } from '../loop/modes.js';
import { RIVALS } from '../rivals/roster.js';
import { lookOf } from '../garage/cosmetics.js';
import { lookIndexes, lookFromIndexes, reactionWord } from '../live/ui.js';
import { poseFlags } from '../live/client.js';
import { t, onLang } from '../i18n/index.js';
import { ask, playerKey, posting } from '../board/client.js';
import { fromBase64, toBase64, BOARD } from '../board/rules.js';
import { VS, makeCode, readCode } from './rules.js';
import { SET } from './set.js';
import { gridStart } from '../rivals/rival.js';
import { createRace, createFind } from './client.js';
import { personFoe, recordedFoe, rivalFoe } from './foe.js';
import { standing } from './ahead.js';
import { createVersusHud } from './hud.js';
import { DRIVERS } from './drivers.js';

const KEPT = 'driftfever.cg.vs', CALLS = 'driftfever.cg.calls', PICK = 'driftfever.cg.vstrack';   // PICK: the next race's track, by its number in the career
const BUILD_MS = 350;          // a track is built once a thumb going through them has rested this long
const GRID_MS = 4200;          // ms before the start the two are put on the grid: a word before it, the count after
const GET_MS = 1900;           // the longest a quick race waits, over its own count, for a recorded run
const CALL_MS = 12000;         // a call is up this long
const CHIPS = [2, 3, 5, 6];      // the reactions offered on the waiting screens, by number
const SITES = ['driftfever.com', 'www.driftfever.com'];
const mode = (() => { try { return typeof window !== 'undefined' && (window.__vsTest || (HOST === 'web' && SITES.includes(location.hostname) && !navigator.webdriver)); } catch (e) { return false; } })();
const box = { get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }, set(s, k, v) { try { if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) { /* for this visit */ } } };
const session = (() => { try { return window.sessionStorage; } catch (e) { return { getItem: () => null, setItem() {}, removeItem() {} }; } })();
const local = (() => { try { return window.localStorage; } catch (e) { return { getItem: () => null, setItem() {}, removeItem() {} }; } })();

export function createVersus(H) {
  const V = { on: !!mode, open: null, asked: false, race: null, find: null, as: null, screen: null, drawn: 0, run: null, offer: null, call: null, heard: new Set(), quick: null, msg: '', shared: false, joining: false, met: null, name: '', leaveT: 0, sure: false, visT: null, begun: 0, kept: null, quiet: false, down: false, rest: 0, restT: 0, fulls: 0, fullT: null, here: '', turnT: null, pick: Math.max(0, SET.findIndex(T => String(T.index) === box.get(local, PICK))) };
  const hud = createVersusHud(H.hud);
  const now = () => performance.now();
  const calls = () => box.get(local, CALLS) !== '0';
  const stand = () => { V.run = null; hud.set(null); H.lend(null); H.hud.quiet(false); };   // the run let go of
  /* a name with its number: never parted from it by the end of a line, and whole where it is short enough */
  const whole = n => { const s = String(n || ''); return s.length <= 17 ? s.replace(/ /g, '\u00a0') : s.replace(/ (?=\d+$)/, '\u00a0'); };
  const other = () => { const R = V.race; if (!R) return null; const s = R.S.seats[1 - R.S.seat]; return s || null; };
  const otherName = () => { const n = (other() || {}).name || V.met; return n ? whole(n) : t('vs.aFriend'); };
  const mineLook = () => { const S = H.save.state, c = S.cars[S.car]; return lookIndexes(S.car, c.paint, lookOf(c)); };
  const trackName = i => CAREER[SET[i].index].name;
  const picked = i => { V.pick = i; box.set(local, PICK, String(SET[i].index)); };
  /* may this player choose the race's track now? The host, until the first start is called */
  const choosing = () => { const S = V.race && V.race.S; return !!S && V.as === 'host' && S.seat < 1 && !S.n && !S.start && !S.over; };
  const inRace = () => !!(V.run && V.run.kind === 'live' && H.app.vs === V.run);

  /* ---- whether there is a way in at all ---- */
  function look() {
    if (!V.on || V.asked) return;
    V.asked = true;
    fetch('/live/health', { cache: 'no-store', credentials: 'omit' }).then(r => r.json()).then(o => { V.open = !!(o && o.open && o.races !== false); }).catch(() => { V.open = false; }).then(() => { if (V.open && H.app.state === 'title' && !H.app.langOpen) H.show('title'); listen(); });
  }

  /* ---- hearing that somebody wants a race ---- */
  function finder() {
    if (V.find) return V.find;
    V.find = createFind({ origin: location.origin, key: playerKey(), on: heardFind });
    return V.find;
  }
  /* the quiet connection is there for a player who could take a race up: after a first star, with the calls on, the page in view */
  function listen() {
    const want = V.on && V.open && !document.hidden && ((calls() && H.stars() > 0) || !!V.quick) && !V.race && now() >= V.restT;   // restT: the place people are found could not be reached, and is left alone for a while, longer each time
    if (want) finder().start(); else if (V.find && !V.quick && !document.hidden) { V.find.stop(); }
  }
  function heardFind(e) {
    if (e.type === 'call') { if (!V.heard.has(e.name) && calls()) V.call = { id: e.id, name: e.name, until: now() + CALL_MS, asked: false }; }
    else if (e.type === 'gone') { if (V.call && V.call.id === e.id && !V.call.asked) V.call = null; }
    else if (e.type === 'offer') { V.call = null; V.offer = { id: e.id, name: e.name, me: e.me, them: e.them, until: e.until }; if (!e.me) H.sound.ui('star', 2); }
    else if (e.type === 'yes') { if (V.offer) V.offer.them = true; }
    else if (e.type === 'no') { const was = V.offer || (V.call && V.call.asked ? V.call : null); V.offer = null; if (V.call && V.call.asked) V.call = null; if (was && (was.me || was.asked)) tellLine(t('vs.noAnswer', { name: was.name }), 4000); }
    else if (e.type === 'match') { V.offer = null; V.call = null; if (busyElsewhere()) return; if (V.find) V.find.S.seeking = false; V.quick = null; enter(e.code, 'match', null, e.track); V.met = e.name; }
    else if (e.type === 'state') { if (e.state === 'in') V.rest = V.restT = 0; else if (e.state === 'lost') { V.rest = Math.min(600000, V.rest ? V.rest * 2 : 30000); V.restT = now() + V.rest; } }
    toast();
  }

  /* a run of another kind on the road: a career race, the day's, a rival's. A match that comes then came too late: the answer to the call was taken back as that run began (left) */
  const busyElsewhere = () => !H.app.vs && (H.app.state === 'countdown' || H.app.state === 'drive');

  /* ---- a race's room ---- */
  function enter(code, as, token, track) {
    drop(true); stand(); V.fulls = 0; H.fresh(); join(code, as, token, track);
  }
  function join(code, as, token, track) {
    V.as = as; V.shared = false; V.joining = as === 'guest'; V.msg = ''; V.begun = 0; V.sure = false; V.kept = null; V.down = false; V.here = '';
    if (V.find) { V.find.stop(); V.offer = null; V.call = null; }
    V.race = createRace({ origin: location.origin, code, as, key: playerKey(), look: mineLook(), token, track, on: heard, fault: e => console.error(e) });
    V.race.start();
    if (as !== 'guest') { screen(as === 'match' ? 'meet' : 'wait'); } else screen('join');
    toast();
  }
  const pending = () => { try { const o = JSON.parse(box.get(session, KEPT)); return o && readCode(o.code) && Date.now() - o.at < VS.WAIT_MS ? o : null; } catch (e) { return null; } };
  function remember() { const R = V.race; if (R && R.S.token) box.set(session, KEPT, JSON.stringify({ code: R.S.code, token: R.S.token, as: V.as, at: Date.now(), shared: V.shared, go: !V.joining, over: !!R.S.verdict })); }
  function forget() { box.set(session, KEPT, null); }
  /* the race let go: gone: said to the room; else the socket is only closed */
  function drop(gone) { const R = V.race; clearTimeout(V.fullT); clearTimeout(V.turnT); if (!R) return; V.race = null; if (gone) R.leave(); else R.drop(); forget(); V.met = null; listen(); }

  function heard(e) {
    const R = V.race; if (!R) return;
    const S = R.S, screenOf = () => (V.as === 'match' || S.n ? 'meet' : V.as === 'guest' ? 'join' : 'wait');
    if (e.type === 'hi') {
      V.quiet = false;
      if (other()) V.met = other().name; else if (S.names[1 - S.seat]) V.met = S.names[1 - S.seat];
      if (e.back) { if (inRace()) hud.say(standsAt(V.run), true); else if (V.track !== S.track) rebuild(); redraw(); return; }
      /* which of the two this player is, the room says: the host who tapped the link they sent is the host still, and it has been sent */
      if (S.kind === 'friend') { const host = S.seat === 0; if (host && V.as !== 'host') { V.shared = true; V.joining = false; } V.as = host ? 'host' : 'guest'; } else { V.as = 'match'; V.joining = false; }
      if (S.n) V.joining = false;   // between two races of one pair there is no invitation left to take up
      remember();
      if (S.over || S.verdict) { V.begun = S.start; prepare(); screen('done'); return; }   // the link tapped again after its race, or the page loaded again on the results
      if (S.start) { drop(true); dead('left'); return; }   // the page was thrown away in the middle of a race: nothing is left of the car to go on with
      prepare(); screen(screenOf());
    } else if (e.type === 'no') {
      const why = e.why, was = { code: S.code, as: V.as, token: S.token, shared: V.shared, joining: V.joining }, U = V.run; V.race = null; forget();
      if (V.quiet) { V.quiet = false; H.title(); return; }   // only this page's own memory of a race that has ended since: nothing the player asked about
      /* the friend's own link, opened from a message and a moment later in the browser proper: the room keeps the first one's seat a few seconds (VS.STAND_IN_MS), so ask again before saying it is full */
      if (why === 'full' && was.as === 'guest' && !U && V.fulls < 2) { V.fulls++; V.fullT = setTimeout(() => join(was.code, 'guest'), 2600); redraw(); return; }
      if (why === 'moved') { V.kept = was; if (U && U.kind === 'live' && U.result) { U.ended = U.moved = true; redraw(); return; } }
      else if (U && U.kind === 'live' && H.app.state !== 'countdown') return lost();
      dead(why);
    } else if (e.type === 'state') {
      if (e.state === 'lost') { if (V.run && V.run.kind === 'live') return lost(); V.race = null; forget(); if (V.quiet) { V.quiet = false; H.title(); return; } dead('net'); }
      else { const down = e.state === 'retry'; if (down && inRace() && !V.run.out) hud.say(t('vs.reaching'), true); if (down !== V.down) { V.down = down; redraw(); } }
    } else if (e.type === 'seat') {
      if (e.here && !e.left) V.sure = false;   // somebody has come: no more talk of closing it
      const nm = e.name ? whole(e.name) : otherName(); if (e.name && e.i !== S.seat) V.met = e.name;   // kept after the seat has gone, for the words that say so
      if (inRace()) { if (e.back) hud.say(t('vs.back2', { name: nm })); else if (!e.here && !e.left && !V.run.foeOut && !V.run.verdict) hud.say(t('vs.outOfTouch', { name: nm }), true); }
      else if (V.run && V.run.kind === 'practice') { H.lend(e.here && !e.left ? react : null); if (e.left) hud.say(t('vs.hasGone', { name: nm }), true); else if (!e.back) { hud.say(t('vs.here', { name: nm }), true); H.sound.ui('star', 2); } }
      else if (H.app.state === 'versus' && e.i !== S.seat && e.here && !e.left && !e.back && V.here !== e.name) { V.here = e.name; H.sound.ui('star', 2); }   // somebody has come to the race: the phone may be on the table
      redraw();
    } else if (e.type === 'go') { V.msg = ''; H.sound.ui('star', 3); if (V.run && V.run.kind === 'practice') hud.say(t('vs.toGrid', { name: otherName() }), true); redraw(); }
    else if (e.type === 'track') { V.msg = t('vs.changed', { name: otherName() }); H.sound.ui('star', 1); rebuild(); redraw(); }
    else if (e.type === 'off') {
      /* the start called off, on both phones: from the grid, or from the road if this one was away and came back to find the race it thought had begun */
      V.begun = 0; V.msg = e.me ? t('vs.youAway') : t(e.why === 'left' ? 'vs.leftBefore' : 'vs.awayBefore', { name: otherName() });
      if (inRace()) { stand(); prepare(); screen(screenOf()); } else if (V.run && V.run.kind === 'practice') hud.say(V.msg, true);
      redraw();
    } else if (e.type === 'out') { if (inRace()) { if (e.me) { V.run.out = e.why; hud.say(t('vs.youLeft'), true); } else { V.run.foeOut = e.why; if (!V.run.verdict) hud.say(t(e.why === 'cut' ? 'vs.cutOff' : 'vs.goneDrive', { name: V.run.name }), true); } redraw(); } }
    else if (e.type === 'verdict') { remember(); if (V.run && V.run.kind === 'live') { V.run.verdict = S.verdict; if (inRace() && V.run.home === null && S.verdict.win === 1 - S.seat) hud.say(t('vs.isHome', { name: otherName() }), true); if (V.run.result) settle(); } }
    else if (e.type === 'home') { if (V.run && V.run.kind === 'live') { if (e.me && e.ms === null && V.run.home === null) V.run.out = 'late'; if (V.run.result) settle(); } }
    else if (e.type === 'again') { if (!e.me) H.sound.ui('star', 2); redraw(); }   // the other wants another: heard, as they may be looking at anything by now
    else if (e.type === 'over') redraw();
    else if (e.type === 'next') { V.begun = 0; V.msg = ''; V.joining = false; remember(); stand(); prepare(); screen('meet'); }
    else if (e.type === 'end') {
      const U = V.run; V.race = null; forget();
      if (U && U.kind === 'live' && U.home !== null && !U.verdict) return lost();
      if (U && U.kind === 'live' && U.verdict) { U.ended = true; redraw(); listen(); return; }   // on the results, or on the way to them
      if (V.screen === 'done' && H.app.state === 'versus') { dead('over'); return; }
      dead(e.why === 'noshow' && V.met ? 'noShow' : e.why === 'left' && V.met ? 'theyLeft' : 'gone');
    } else if (e.type === 'react') { H.sound.ui('clean'); if (V.run && H.app.vs === V.run && (H.app.state === 'drive' || H.app.state === 'countdown')) hud.bubble(e.n, false); else tellLine(otherName() + ': ' + reactionWord(e.n), 3000); }
  }
  /* what stands to be said over the road once this phone's own line is back: nothing, as a rule */
  const standsAt = R => (R.out ? t('vs.youLeft') : R.verdict || !R.foeOut ? '' : t(R.foeOut === 'cut' ? 'vs.cutOff' : 'vs.goneDrive', { name: R.name }));
  /* the room lost for good in the middle of a race: said, and the player goes on to the results with nobody's loss */
  function lost() { const R = V.run; V.race = null; forget(); if (!R) return; if (!R.verdict) { R.verdict = { win: -2, why: 'cut', ms: [null, null], out: [null, null], me: 0, won: null, margin: null }; if (H.app.vs === R && !R.result) hud.say(t('vs.cutOff', { name: R.name }), true); } R.ended = true; if (R.result) settle(); }

  /* the race's own track behind the screens, and READY once it has been drawn */
  function prepare() { const R = V.race; if (!R) return; H.backdrop(SET[R.S.track].index); V.drawn = 0; V.track = R.S.track; }
  /* another track chosen, here or by the other: built once the choosing has rested, behind the screen or under the wheels of whoever is practising. A start called meanwhile builds its own (live) */
  function rebuild() { clearTimeout(V.turnT); V.turnT = setTimeout(() => { const R = V.race; if (!R || R.S.start || V.track === R.S.track) return; if (V.run && V.run.kind === 'practice') { practise(); if (V.msg) hud.say(V.msg, true); } else if (H.app.state === 'versus') prepare(); }, BUILD_MS); }
  /* a press on the chooser: d on through the set, or back */
  function turn(d) {
    const n = SET.length, on = i => (i + d + n) % n, R = V.race, S = R && R.S;
    if (H.app.state === 'results') { const r = V.run && V.run.result && result(V.run); if (r && r.can && (r.asked || r.theyAsk)) return; picked(on(V.pick)); if (V.quick && V.find) V.find.seek(true, V.pick); H.next(trackName(V.pick)); return; }   // the name alone: the results are not drawn again under the thumb
    if (!R || V.screen === 'done') { if (card().step) { picked(on(V.pick)); redraw(); } return; }
    if (!choosing()) return;
    const i = on(S.track); if (R.choose(i)) { picked(i); rebuild(); redraw(); }
  }
  /* the guest is ready once they have pressed RACE; the host and two strangers as soon as the track is there */
  const willing = () => !V.joining && !(V.run && V.run.result && V.race.S.over);

  /* ---- the screens (ui/screens.js card): what is said, and the one next step ---- */
  /* the track of another race with this other: the one it was asked for on, or else this player's pick */
  const nextOn = asked => { const S = V.race && V.race.S; return trackName(asked && S && Number.isInteger(S.after) ? S.after : V.pick); };
  const stepper = i => ({ name: trackName(i), laps: t('kind.laps', { n: SET[i].laps }), n: i + 1, of: SET.length, gates: SET[i].gates });
  function screen(name) { V.screen = name; H.show('versus'); }
  function redraw() { if (H.app.state === 'versus') H.show('versus'); else if (H.app.state === 'results' && V.run && V.run.result) H.results(result(V.run)); }
  /* nothing to go on with here: what became of it, and one next step. Off the road first, if this comes while the player drives */
  function dead(why) { V.why = why; V.msg = ''; if (V.run) { stand(); H.menuGround(); } screen('dead'); }
  function card() {
    const R = V.race, S = R && R.S, on = S && S.seat >= 0 ? t('vs.on', { track: trackName(S.track), n: SET[S.track].laps }) : '';
    const o = other(), sw = { action: 'vs-calls', icon: 'sound', label: t('vs.calls'), v: calls() ? t('ti.on') : t('ti.off'), cls: 'small' };
    if (V.screen === 'menu') {
      const W = H.save.state.versus || {}, rec = W.races ? t('vs.record', { w: W.wins || 0, n: W.races }) : '';
      return { name: 'menu', title: t('vs.TITLE'), lines: [t('vs.rule'), rec], step: stepper(V.pick), back: 'title', rows: [
        { action: 'vs-friend', cls: 'primary', icon: 'share', label: t('vs.friend'), v: t('vs.friendV') },
        { action: 'vs-quick', icon: 'versus', label: t('vs.quick'), v: t('vs.quickV') }, sw] };
    }
    /* one next step: a new player goes to the game (they cannot make a race yet, so they are told to ask for one); anybody else makes a race of their own, or looks for another stranger where it was a stranger who went */
    const fresh = H.stars() === 0 || !V.open, onward = why => { const f = { action: 'vs-friend', icon: 'share', label: t('vs.friend'), v: t('vs.friendV') }, q = { action: 'vs-quick', icon: 'versus', label: t('vs.quick'), v: t('vs.quickV') }, two = why === 'day' ? [q] : V.as === 'match' || why === 'busy' ? [q, f] : [f, q]; two[0].cls = 'primary'; return fresh ? [{ action: 'vs-play', cls: 'primary', icon: 'drive', label: t('vs.play') }] : two; };
    if (V.screen === 'dead') {
      const why = V.why || 'gone', nm = { name: V.met ? whole(V.met) : t('vs.aFriend') };
      const rows = why === 'moved' && V.kept ? [{ action: 'vs-here', cls: 'primary', icon: 'drive', label: t('vs.here2') }] : why === 'playing' ? [{ action: 'vs-play', cls: 'primary', icon: 'drive', label: t('vs.play') }] : onward(why);
      return { name: 'dead', title: t('vs.TITLE'), who: t('vs.no.' + why + 'T', nm), lines: [t(fresh && (why === 'gone' || why === 'over') ? 'vs.no.ask' : 'vs.no.' + why, nm)].concat(V.msg ? [V.msg] : []), back: 'title', rows };
    }
    /* the link opened again after its race, or the page loaded again on the results: how it went, and the race again while the other is there */
    if (V.screen === 'done') {
      const v = S && S.verdict, nm = V.met ? whole(V.met) : t('vs.aFriend'), mine = S && S.seats[S.seat], asked = !!(mine && mine.again) || (S && S.wants === S.n), can = !!(o && o.here !== false) && S.state !== 'over';
      const line = !v || v.win === -2 ? '' : v.tie ? t('vs.wasTie') : v.won ? t('vs.youWon') : t('vs.theyWon', { name: nm }), theirs = !!(o && o.again);
      return { name: 'done', title: t('vs.TITLE'), who: t('vs.no.overT'), sub: line, lines: [can ? asked ? t('vs.waitFor2', { name: nm }) : theirs ? t('vs.wantsOn', { name: nm, track: nextOn(true) }) : t('vs.here', { name: nm }) : t(fresh ? 'vs.no.ask' : 'vs.no.over')], step: can && !asked && !theirs ? stepper(V.pick) : null, back: 'vs-leave', rows: can ? asked ? [] : [{ action: 'vs-again', cls: 'primary', icon: 'again', label: t('vs.again') }] : onward() };
    }
    const lines = l => (S && S.state === 'retry' ? [t('vs.reaching')] : l);   // this phone's own line is down: said, and nothing else that may no longer be so
    const left = R && S.startAt !== null ? Math.max(0, Math.ceil((S.startAt - now()) / 1000)) : null, soon = left !== null;
    if (V.screen === 'join') {
      const nm = S && S.seats[0] ? whole(S.seats[0].name) : '', inn = S && S.state === 'in' && S.seat >= 0;
      if (!inn) return { name: 'join', title: t('vs.TITLE'), who: t('vs.opening'), lines: [], back: 'vs-leave', rows: [] };
      const how = [t('vs.rule'), H.how()];
      if (V.joining) return { name: 'join', title: t('vs.TITLE'), who: t('vs.wants', { name: nm }), sub: on, lines: lines(V.msg ? [V.msg, how[1]] : how), back: 'vs-leave', rows: [{ action: 'vs-accept', cls: 'primary', icon: 'drive', label: t('vs.raceNow') }] };
      return { name: 'join', title: t('vs.TITLE'), who: soon ? t('vs.startsIn', { s: left }) : o && o.here ? t('vs.ready', { name: nm }) : t('vs.onWay', { name: nm }), sub: on, lines: lines(V.msg ? [V.msg] : soon || (o && o.here) ? how.slice(1) : [t('vs.tellThem'), how[1]]), back: 'vs-leave', chips: o && o.here ? CHIPS : null, rows: soon ? [] : [{ action: 'vs-practise', cls: 'primary', icon: 'track', label: t('vs.practise') }] };
    }
    if (V.screen === 'meet') return { name: 'meet', title: t('vs.TITLE'), who: soon ? t('vs.startsIn', { s: left }) : t('vs.meeting', { name: otherName() }), sub: on, lines: lines([V.msg || t('vs.rule')]), back: 'vs-leave', chips: o && o.here ? CHIPS : null, rows: [] };
    /* the host, waiting; or asked whether to close the race, until somebody comes */
    if (V.sure && !soon && !(o && o.here)) return { name: 'sure', title: t('vs.friendT'), who: t('vs.closeT'), sub: on, lines: [t('vs.closeSure')], back: 'vs-stay', rows: [{ action: 'vs-stay', cls: 'primary', icon: 'versus', label: t('vs.stay') }, { action: 'vs-leave', icon: 'close', label: t('vs.close') }] };
    const link = location.host + '/?vs=' + (S ? S.code : '');
    return { name: 'wait', chips: o && o.here ? CHIPS : null, title: t('vs.friendT'), who: soon ? t('vs.startsIn', { s: left }) : o && o.here ? t('vs.opened', { name: whole(o.name) }) : !S || S.seat < 0 ? t('vs.opening') : V.shared ? t('vs.waiting') : t('vs.sendFirst'), sub: choosing() && !soon ? '' : on, step: choosing() && !soon ? stepper(S.track) : null, lines: lines([V.msg, soon ? '' : o && o.here ? t('vs.reading') : t('vs.keep')]), link: soon || (o && o.here) || (S && V.msg.includes(S.code)) ? '' : link, back: 'vs-leave', rows: soon ? [] : o && o.here ? [{ action: 'vs-practise', cls: 'primary', icon: 'track', label: t('vs.practise') }] : V.shared ? [
      { action: 'vs-practise', cls: 'primary', icon: 'track', label: t('vs.practise') }, { action: 'vs-send', icon: 'share', label: t('vs.sendAgain') }] : [
      { action: 'vs-send', cls: 'primary', icon: 'share', label: t('vs.send') }, { action: 'vs-practise', icon: 'track', label: t('vs.practise') }] };
  }

  /* the link sent: the phone's share sheet, else copied. Called inside the tap, as a share sheet asks */
  function share() {
    const R = V.race, code = R && R.S.code; if (!code) return;
    const url = location.origin + '/?vs=' + code, text = t('vs.shareText');
    const sent = () => { V.shared = true; V.msg = ''; remember(); redraw(); };
    const copy = () => H.copy(text + ' ' + url, 'Link').then(m => { V.msg = m.replace(/https?:\/\//g, ''); V.shared = true; remember(); redraw(); });
    let sheet = false; try { sheet = !!navigator.share && matchMedia('(pointer: coarse)').matches; } catch (e) { sheet = false; }
    if (sheet) navigator.share({ text, url }).then(sent).catch(e => { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }

  /* ---- a quick race ---- */
  function near(i) {
    const W = H.save.state.versus || {}, b = W.best || {}, l = W.last || {}, k = String(i), par = DRIVERS[i][0].ms;
    if (l[k]) return Math.round((l[k] + (b[k] || l[k])) / 2);
    /* a track not raced yet: as far off its easy pace as on the ones that were */
    const seen = Object.keys(l).filter(j => DRIVERS[j]).map(j => l[j] / DRIVERS[j][0].ms); return Math.round(par * (seen.length ? seen.reduce((a, x) => a + x, 0) / seen.length : 1.02));
  }
  function quick() {
    drop(true); V.met = null;
    const i = V.pick, Q = V.quick = { track: i, run: undefined, at: 0 };
    V.restT = 0; listen(); finder().start(); V.find.seek(true, i);
    ask(VS.RUN + '?t=' + i + '&near=' + near(i), { headers: { 'x-player': playerKey() } }).then(o => { const path = o && o.ok && o.run ? fromBase64(o.run.path) : null; Q.run = path && path.length >= BOARD.BYTES * 20 && path.length % BOARD.BYTES === 0 ? { ...o.run, path } : null; });
    begin({ kind: 'quick', track: i, side: -1 });
  }
  /* the quick race's opponent, once it is known: a recorded run, or a rival near the player's level */
  function oppose(R) {
    const Q = V.quick, track = H.app.track, T = SET[R.track];
    if (Q && Q.run) { R.name = whole(Q.run.name); R.more = t('vs.RECORDED'); R.recorded = true; R.theirMs = Q.run.ms; R.foe = recordedFoe(Q.run, track, R.along0, T.metres); dress(Q.run.car, Q.run.paint, Q.run.look); }
    else {
      const want = near(R.track) * 0.985, D = DRIVERS[R.track].slice().sort((a, b) => Math.abs(a.ms - want) - Math.abs(b.ms - want))[0], d = RIVALS.find(x => x.id === D.rival);
      R.name = d.name; R.more = t('vs.RIVAL'); R.rival = d.id; R.foe = rivalFoe(D, track, 1, T.laps, T.metres); dress(d.car, d.paint, d.look);
    }
    hud.set({ name: R.name, more: R.more }); H.hud.setMissions(null, heading(R));
  }
  const heading = R => R.kind === 'practice' ? null : { label: trackName(R.track) + ' \u00b7 ' + t('kind.laps', { n: SET[R.track].laps }), name: R.name ? t(R.recorded ? 'vs.headRec' : R.rival ? 'vs.headRival' : 'vs.head', { name: R.name }) : t('vs.quick'), battle: true };

  /* the other car as this phone draws it: its own model, paint and extras; but two of the same car in the same paint could not be told apart, so then the other is drawn in the flame of its name's tag (or cyan, if that is what both wear) */
  function dress(car, paint, look) { const S = H.save.state; H.dress(car, car === S.car && paint === S.cars[S.car].paint ? (paint === 'flame' ? 'cyan' : 'flame') : paint, look); }

  /* ---- a run: o { kind, track, side } ---- */
  function begin(o) {
    const T = SET[o.track], R = V.run = { kind: o.kind, track: o.track, T, startAt: null, dist: 0, along: 0, along0: 0, steps: 0, used: 0, lost: 0, home: null, driven: null, foe: null, name: '', more: '', verdict: null, out: null, foeOut: null, result: null, place: 0, gap: null, fired: 0, best: ((H.save.state.versus || {}).best || {})[o.track] || 0 };
    V.leaveT = 0; hud.set(null); H.lend(null); H.hud.quiet(o.kind !== 'practice');
    if (o.kind !== 'practice') picked((o.track + 1) % SET.length);   // the next one, unless they choose
    H.begin({ run: R, index: T.index, laps: o.kind === 'practice' ? 99 : T.laps, side: o.side });
    R.along0 = H.app.track.start.along || 0; R.along = H.app.world.along; R.slot = gridStart(H.app.track, -(o.side || 1));
    if (o.kind === 'live') {
      const him = other(), L = lookFromIndexes((him && him.look) || [0, 0, 0, 0, 0]);
      R.name = otherName(); R.foe = personFoe(V.race, H.app.track, R.along0); dress(L.car, L.paint, L.look); hud.set({ name: R.name }); H.lend(react);
      if (V.race) R.startAt = V.race.S.startAt;
    } else if (o.kind === 'practice') { hud.set({ name: '', alone: true }); hud.say(waitingLine(), true); if (other() && other().here) H.lend(react); }
    else hud.set({ name: '' });
    H.hud.setMissions(null, heading(R));
    toast();
  }
  const waitingLine = () => (other() && other().here ? t('vs.here', { name: otherName() }) : V.as === 'guest' ? t('vs.onWay', { name: otherName() }) : t('vs.practiceSay'));
  function practise() { if (!V.race) return; V.track = V.race.S.track; V.drawn = 0; begin({ kind: 'practice', track: V.race.S.track, side: V.race.S.seat === 0 ? 1 : -1 }); }
  function live() { const S = V.race.S; V.begun = S.start; begin({ kind: 'live', track: S.track, side: S.seat === 0 ? 1 : -1 }); }

  /* the race's clock at the frame's own time, ms: under nought before the start; null while nothing is set. Against a person it is the room's; otherwise it is this phone's own steps, as in every other run */
  function clock(at) {
    const R = V.run; if (!R) return null;
    if (R.kind === 'live') return V.race ? V.race.clock(at) : R.startAt === null ? null : at - R.startAt;
    return H.app.state === 'countdown' ? -H.app.countdown * 1000 : R.steps * STEP * 1000;
  }
  /* the seconds of the race's clock the car has not been driven through yet, and the choice to let all but the last n steps of them go */
  const due = ms => { const R = V.run; R.now = Math.max(0, ms / 1000); return Math.max(0, R.now - R.used); };
  const lose = n => { const R = V.run, keep = n * STEP; R.lost += R.now - R.used - keep; R.used = R.now - keep; return keep; };
  const lap = (p, at) => { const R = V.run, ms = R.home !== null ? R.home : Math.max(0, clock(at) || 0); return [R.kind === 'practice' ? t('vs.PRACTICE') : t('run.lap', { n: Math.min(p.laps, p.lap + 1), of: p.laps }), R.kind === 'practice' ? '' : (ms / 1000).toFixed(1)]; };

  /* ---- called by main.js ---- */
  /* every frame, whatever is on the screen */
  let slowT = 0, secs = null;   // slowT: s to the next look at whether to listen; secs: the second of the count last said
  function tick(at, dt) {
    if (!V.on) return;
    const R = V.race, state = H.app.state;
    if (R) {
      const S = R.S;
      /* READY: the race's track built and drawn behind the screen (or being driven), the page in view */
      if (S.state === 'in' && S.ready !== S.n && !S.start && !S.over && willing() && V.track === S.track && !document.hidden && (state === 'versus' || (V.run && V.run.kind === 'practice') || (state === 'results' && V.run && V.run.result))) { if (++V.drawn > 3) R.ready(); }
      /* to the grid */
      const c = R.clock();
      if (c !== null && c > -GRID_MS && !S.verdict && S.start !== V.begun && S.state !== 'over') live();   // one start, one run: whatever becomes of the line, a race is never driven twice
      else if (c !== null && c < 0) { const s = Math.ceil(-c / 1000); if (s !== secs) { secs = s; if (V.run && V.run.kind === 'practice' && c < -GRID_MS) hud.say(t('vs.toGridIn', { name: otherName(), s: Math.max(1, Math.ceil((-c - GRID_MS) / 1000)) }), true); if (state === 'versus') redraw(); } }
      if (V.run && R === V.race && V.run.kind === 'live' && R.S.startAt !== null) V.run.startAt = R.S.startAt;
    }
    /* gone too long, or never home in the time there was: the room has said so and there is no line to wait for, so once it has said who won, a moment, and the results */
    { const U = V.run; if (U && U.kind === 'live' && U.out && U.verdict && !U.result && H.app.vs === U && state === 'drive') { U.outT = (U.outT || 0) + dt; if (U.outT > 1.4) H.finish(); } }
    slowT -= dt; if (slowT <= 0) { slowT = 1; listen(); }
    if (V.offer && now() > V.offer.until) { const f = V.offer; V.offer = null; V.find.later(f.id); if (f.me) tellLine(t('vs.noAnswer', { name: f.name }), 4000); }   // run out is not a no: hands were on the wheel, and it may come again at the end of the run
    if (V.call && now() > V.call.until) V.call = null;
    if (V.line && now() > V.line.until) V.line = null;
    if (state === 'title') look();
    toast();
  }
  /* one physics step of the drive done: end, the race ms it ended at */
  function stepped(end) {
    const R = V.run, w = H.app.world, L = H.app.track.length;
    let d = w.along - R.along; if (d < -L / 2) d += L; else if (d > L / 2) d -= L;
    R.along = w.along; R.dist += d; R.steps++; R.used += STEP;
    if (R.foe) R.foe.step();
    if (R.path && R.home === null) R.path.step(w.car, Math.max(0, R.dist) * 100);
    if (H.app.progress.state.finished && R.home === null) {
      const over = d > 0 ? Math.max(0, Math.min(1, (R.dist - R.T.metres) / d)) : 0;
      /* against a person the line is crossed at a time on the race's own clock, however many steps this phone managed; against a recorded run or a rival, who keep this phone's own steps, by those */
      R.driven = (R.steps - over) * STEP * 1000;
      R.home = R.kind === 'live' && end !== null ? end - over * STEP * 1000 : R.driven;
      if (R.kind === 'live' && V.race) V.race.finish(R.home);
      return true;
    }
    return false;
  }
  /* the frame drawn: the opponent for the scene and the map, and the HUD. behind: s of the frame not yet stepped */
  function frame(at, dt, alpha, behind, camera, THREE, pose) {
    const R = V.run; if (!R || H.app.vs !== R) return null;
    const state = H.app.state, c = H.app.world.car, ms = clock(at), counting = state === 'countdown';
    if (R.kind === 'quick' && !R.foe && (V.quick && V.quick.run !== undefined || ms > -(LOOP.COUNTDOWN * 1000 - GET_MS))) oppose(R);
    if (R.kind === 'live' && V.race && state === 'drive') V.race.pose({ x: c.x, z: c.z, yaw: c.yaw, vx: c.wvx, vz: c.wvz, dist: R.dist, slip: c.slip, steer: c.steer, flags: poseFlags(c) }, at - behind * 1000);
    const F = R.foe ? R.foe.frame(ms === null ? -1 : ms, dt, alpha) : null;
    if (F) R.stands = F.pose;
    const mine = R.dist + c.speed * behind;
    if (F && !counting && R.home === null && state === 'drive') {
      const gone = R.foeOut === 'left' || R.foeOut === 'cut', theirs = R.kind !== 'live' && R.foe.home() !== null ? R.T.metres + 50 : F.dist;
      const s = gone ? { place: 1, gap: null } : R.verdict && R.verdict.win >= 0 && R.verdict.win === 1 - R.verdict.me ? { place: 2, gap: null } : standing(mine, theirs, c.speed, F.speed, R.place);
      R.place = s.place; R.gap = s.gap;
      if (R.kind !== 'live' && R.foe.home() !== null && !R.toldHome) { R.toldHome = true; hud.say(t('vs.isHome', { name: R.name }), true); }
      if (R.toldHome) R.gap = null;
    }
    const B = H.app.boost;
    if (B && B.state.fired !== R.fired) { R.fired = B.state.fired; if (R.fired) H.sound.ui('whoosh', 1.6); }
    if (R.kind === 'live' && F && state === 'drive' && R.home === null && !R.verdict && !R.foeOut) { const quiet = F.age > 1.7 && !(V.race && V.race.shaky()); if (quiet !== !!R.quiet) { R.quiet = quiet; hud.say(t(quiet ? 'vs.outOfTouch' : 'vs.back2', { name: R.name }), quiet); } }
    const done = state === 'results';
    if (state === 'drive' || counting) hud.frame({ place: R.kind === 'practice' ? 0 : R.place, gap: R.home !== null ? null : R.gap, boost: B ? B.state : null, foe: F, counting, camera, THREE, view: H.view, pose, dt, done: (R.foeOut && R.foeOut !== 'late') || (R.verdict && R.verdict.win >= 0 && R.verdict.win === 1 - R.verdict.me) });
    if (!F || (done && F.fade >= 0.95)) return F ? { ...F, fade: 1 } : null;
    return R.foeOut && R.foeOut !== 'late' ? { ...F, fade: 1 } : F;
  }
  /* where the other car stands, for the camera over the count and just after GO, which has both in its picture (camera/director.js). null with nobody to race */
  function beside() { const R = V.run; return !R || H.app.vs !== R || R.kind === 'practice' ? null : R.stands || R.slot; }
  /* the line crossed and the settle over: the results, or null while the room has not spoken (a moment, as a rule) */
  function finish() {
    const R = V.run; if (!R) return null;
    if (R.kind === 'live') { if (!R.verdict && !R.out && now() - (R.homeT = R.homeT || now()) < 1500) return null; }
    else {
      let theirs = R.foe ? R.foe.home() : null;
      if (R.recorded) theirs = R.theirMs;   // his own time, to the millisecond, not to a sample of his path
      else if (R.foe && theirs === null) { for (let k = 0; k < 120 * 90 && R.foe.home() === null; k++) R.foe.step(); theirs = R.foe.home(); }
      const win = theirs === null || R.home < theirs ? 0 : Math.round(R.home) === Math.round(theirs) ? -1 : 1;
      R.verdict = { win, why: 'line', ms: [Math.round(R.home), theirs === null ? null : Math.round(theirs)], out: [null, null], me: 0, won: win === 0 ? true : win === 1 ? false : null, tie: win === -1, margin: theirs === null ? null : Math.abs(R.home - theirs), photo: theirs !== null && Math.abs(R.home - theirs) < VS.PHOTO_MS };
    }
    /* the points were added up out of sight: they make coins at the career's rate, and nothing else */
    R.result = { score: H.score(), coins: R.home === null ? 0 : Math.floor(H.score() * LOOP.COIN_PER_POINT), bonus: 0, paid: false };   // a run never finished pays nothing, as everywhere
    H.save.addCoins(R.result.coins);
    settle();
    keepRun(R);
    if (R.kind === 'quick' && V.find) V.find.again(V.pick);   // the wheel let go: whoever was here to race a moment ago may be offered now
    return result(R);
  }
  /* the verdict known: the win's bonus and the record, once */
  function settle() {
    const R = V.run, v = R && R.verdict; if (!R || !R.result) return;
    if (v && !R.result.paid) {
      R.result.paid = true;
      const live_ = R.kind === 'live', won = v.won === true || v.tie, real = v.why === 'line';   // no bonus for a walkover, so two pages of one's own earn nothing
      R.result.bonus = won && real ? (live_ ? VERSUS.COINS.WIN : VERSUS.COINS.QUICK) : 0;
      if (R.result.bonus) H.save.addCoins(R.result.bonus);
      R.result.first = H.save.versusResult(R.track, R.home === null ? null : Math.round(R.home), live_ && v.win !== -2 ? (v.won === true ? 1 : 0) : null);
      H.verdict(v.won === true);
    }
    redraw();
  }
  function result(R) {
    const v = R.verdict, i = v ? v.me : 0, S = V.race && V.race.S, o = other(), live_ = R.kind === 'live';
    const theirs = v ? v.ms[1 - i] : null, dnf = v && v.out[1 - i];
    /* can: the race again is offered while the other is there to have it; not with somebody who dropped out and is not back. next: the track it, or else the next race, is on */
    const can = live_ && !!S && S.state !== 'over' && !R.ended && !!o && !(o.here === false && (R.foeOut || dnf)), asked = !!(S && ((S.seats[S.seat] && S.seats[S.seat].again) || S.wants === S.n)), theyAsk = !!(o && o.again);
    return { versus: true, finished: true, kind: R.kind, name: R.name, recorded: !!R.recorded, rival: !!R.rival, track: trackName(R.track), laps: R.T.laps, wait: !v, won: v ? v.won : null, tie: !!(v && v.tie), off: !!(v && v.win === -2), why: v ? v.why : '', photo: !!(v && v.photo),
      mine: R.home === null ? null : Math.round(v && v.ms[i] !== null && v.ms[i] !== undefined ? v.ms[i] : R.home), theirs, driving: !!(v && theirs === null && !dnf && live_ && v.why === 'line'), gone: dnf === 'left' || (v && v.why === 'left'), late: dnf === 'late', meLate: R.out === 'late' || !!(v && v.out[i] === 'late'), meLeft: R.out === 'left' || !!(v && v.out[i] === 'left'), margin: v && v.margin !== null && v.margin !== undefined ? v.margin : null,
      coins: R.result.coins + R.result.bonus, bonus: R.result.bonus, score: R.result.score, best: R.best, improved: !!R.result.first && R.best > 0,
      can, asked, theyAsk, next: nextOn(can && (asked || theyAsk)), away: !!o && o.here === false, reaching: !!(S && S.state === 'retry'), moved: !!R.moved, soon: S && S.startAt !== null && !S.verdict, stars: H.stars() };
  }
  /* a run driven to its line is kept for others to race, if the player lets their runs be posted (the leaderboards' own switch) */
  function keepRun(R) {
    if (!posting() || R.home === null || !R.path || R.sent) return;
    const bytes = R.path.bytes(), S = H.save.state, mine = S.cars[S.car];
    if (!bytes) return;
    R.sent = true;
    ask(VS.RUN, { method: 'POST', body: JSON.stringify({ r: VS.REV, track: R.track, player: playerKey(), ms: Math.round(R.driven), car: S.car, paint: mine.paint, look: lookOf(mine), path: toBase64(bytes) }) });
  }

  /* ---- calls, offers and quiet lines, over whatever is on the screen ---- */
  const bar = document.createElement('div'); bar.id = 'vscall'; bar.hidden = true;
  bar.innerHTML = '<span><b></b><small></small></span><button type="button" class="yes"></button><button type="button" class="nope">&#10005;</button>';
  H.root.appendChild(bar);
  bar.querySelector('.yes').addEventListener('click', e => { e.stopPropagation(); accept(); });
  bar.querySelector('.nope').addEventListener('click', e => { e.stopPropagation(); refuse(); });
  window.addEventListener('keydown', e => { if (bar.hidden || e.repeat || (e.target && e.target.tagName === 'INPUT')) return; if (e.code === 'KeyY' && !bar.querySelector('.yes').hidden) accept(); else if (e.code === 'KeyN') refuse(); });
  function tellLine(text, ms) { V.line = { text, until: now() + ms }; }
  function accept() {
    H.sound.ui('tap');
    if (V.offer) { V.offer.me = true; V.find.yes(V.offer.id); }
    else if (V.call) { V.heard.add(V.call.name); V.call.asked = true; V.call.until = now() + 23000; V.find.yes(V.call.id); }
    toast(true);
  }
  function refuse() { H.sound.ui('tap'); if (V.offer) { V.find.no(V.offer.id); V.offer = null; if (V.quick && H.app.state === 'results') V.find.look(); }   // during a run the next one waits for its end; here there may be another at once
    else if (V.call) { V.heard.add(V.call.name); if (V.call.asked) V.find.no(V.call.id); V.call = null; } V.line = null; toast(true); }
  /* where one may be shown. An offer is the player's own asking, so it may come over a quick race, quietly; a call only where nothing is being driven but the park, and never to a newcomer */
  function may() {
    const s = H.app.state, busy = !!V.race;
    if (V.offer) return !busy && s !== 'countdown';   // not over the start: it waits its few seconds and there are twenty
    if (V.call) return !busy && !V.quick && calls() && H.stars() > 0 && (H.menus(s) || s === 'results' || s === 'free' || s === 'versus');
    return !!V.line && (H.menus(s) || s === 'results' || s === 'versus' || s === 'free' || (!!V.run && V.run.kind !== 'live' && s === 'drive'));
  }
  let shown = '';
  function toast(force) {
    const ok = may(), o = ok && V.offer, c = ok && !o && V.call, l = ok && !o && !c && V.line, driving = H.app.state === 'drive' || H.app.state === 'countdown' || H.app.state === 'free';
    const waiting = (o && o.me) || (c && c.asked), key = !ok ? '' : [o ? 'o' : c ? 'c' : 'l', (o || c || {}).name || (l && l.text), waiting, o && o.them, driving, H.app.state === 'versus' ? 'v' : ''].join('|');
    if (key === shown && !force) return;
    shown = key; bar.hidden = !ok;
    if (!ok) return;
    if (c && !c.asked) V.heard.add(c.name);   // told of this caller once
    bar.className = (driving ? 'drive' : 'menu') + (l ? ' line' : '');
    bar.querySelector('b').textContent = o || c ? (driving ? (o || c).name : whole((o || c).name)) : l.text;   // over a run the bar is narrow, and the name breaks where it must
    bar.querySelector('small').textContent = l ? '' : waiting ? t('vs.asking') : o ? t(o.them ? 'vs.isReady' : 'vs.found') : t('vs.wantsRace');
    const yes = bar.querySelector('.yes'), no = bar.querySelector('.nope'); yes.hidden = !!l || !!waiting; yes.textContent = t('vs.RACE'); no.hidden = !!l; no.setAttribute('aria-label', t('bd.notNow'));
  }
  onLang(() => { shown = '?'; });

  function hidden() {
    const R = V.race, h = document.hidden;
    clearTimeout(V.visT);
    if (R) { if (h) R.hide(); else { R.show(); R.nudge(); } }
    if (V.find) { if (h) V.visT = setTimeout(() => { if (document.hidden && V.find) V.find.stop(); }, 60000); else { V.find.nudge(); listen(); } }
  }
  if (V.on) { document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', () => { if (V.race) V.race.hide(); }); window.addEventListener('online', () => { if (V.race) V.race.nudge(); }); }

  /* ---- the player's presses. Returns true when the press was this mode's */
  function action(a, arg) {
    if (!V.on) return false;
    switch (a) {
      case 'vs': H.menuGround(); V.msg = ''; { const p = pending(); if (V.race) { redraw(); screen(V.race.S.verdict ? 'done' : V.as === 'match' || V.race.S.n ? 'meet' : V.as === 'guest' ? 'join' : 'wait'); } else if (p && p.as === 'host' && !p.over) enter(p.code, p.as, p.token); else screen('menu'); } return true;
      case 'vs-friend': V.met = null; V.quick = null; if (V.find) V.find.seek(false); enter(makeCode(b => crypto.getRandomValues(b)), 'host', null, V.pick); share(); return true;
      case 'vs-send': share(); return true;
      case 'vs-calls': box.set(local, CALLS, calls() ? '0' : '1'); if (!calls()) V.call = null; listen(); redraw(); toast(); return true;
      case 'vs-quick': quick(); return true;
      case 'vs-track': turn(+arg < 0 ? -1 : 1); return true;
      case 'vs-practise': practise(); return true;
      case 'vs-accept': V.joining = false; V.msg = ''; V.drawn = 0; remember(); redraw(); return true;
      case 'vs-leave': {
        const was = V.as;
        /* the way back from the wait closes the race, and with it the link a friend may be about to open: asked once, with a button for each answer */
        if (was === 'host' && V.race && V.shared && V.screen === 'wait' && !V.sure && !(other() && other().here)) { V.sure = true; V.msg = ''; redraw(); return true; }
        V.sure = false; drop(true); stand(); if (was === 'guest' && H.stars() === 0) { H.title(); return true; } H.menuGround(); screen('menu'); return true;
      }
      case 'vs-stay': V.sure = false; redraw(); return true;
      case 'vs-here': { const k = V.kept; if (k) { enter(k.code, k.as, k.token); V.shared = k.shared; V.joining = k.joining; redraw(); } return true; }
      case 'vs-play': H.title(); return true;
      case 'vs-again': if (V.race) { V.race.again(V.pick); H.sound.ui('star', 1); redraw(); } return true;
      case 'vs-react': if (V.race && V.race.react(+arg)) { tellLine(t('rs.YOU') + ': ' + reactionWord(+arg), 1800); toast(); } return true;
    }
    return false;
  }
  /* the way out of a run (X, ESC): a race with a person is lost by it, so it asks once. Returns true when the press was used up asking */
  function leaving() {
    const R = V.run; if (!R || H.app.vs !== R) return false;
    if (R.kind === 'live' && R.home === null && !R.out && now() > V.leaveT) { V.leaveT = now() + 3500; hud.say(t('vs.leaveSure'), true); setTimeout(() => { if (V.run === R && now() >= V.leaveT - 50 && R.home === null) hud.say(''); }, 3550); return true; }
    if (R.kind === 'practice' && V.race) { stand(); prepare(); screen(V.as === 'guest' ? 'join' : 'wait'); return true; }   // back to the waiting screen: the race is still open
    return false;
  }
  /* the player has gone to another part of the game. driving: to a run or to the park, and then a yes given to a call is taken back, or its race would come and pull them off the road */
  function left(driving) {
    clearTimeout(V.fullT); if (V.race) drop(true);
    if (V.quick) { V.quick = null; if (V.find) V.find.seek(false); V.offer = null; }
    if (driving && V.find) { if (V.offer) V.find.no(V.offer.id); if (V.call && V.call.asked) { V.find.no(V.call.id); V.call = null; } V.offer = null; }
    if (V.run) stand(); listen(); toast();
  }
  /* R: from the grid again, alone; a race has no second start */
  function again() { if (V.run && V.run.kind === 'practice') practise(); }
  function react(n) { if (V.race && V.race.react(n)) { if (H.app.vs) hud.bubble(n, true); return true; } return false; }

  return {
    get on() { return V.on; }, V, hud, action, tick, stepped, frame, beside, finish, clock, due, lose, lap, again, leaving, left, react, card,
    title: () => (V.on && V.open ? { races: (H.save.state.versus || {}).races || 0, wins: (H.save.state.versus || {}).wins || 0 } : null),
    /* a friend's link, or a race this very page was in when it was thrown away; called once the game is ready. */
    wants(asked) { return V.on && (asked !== null && asked !== undefined || !!pending()); },
    boot(asked) {
      const p = pending(), code = readCode(asked), mineAgain = p && (!asked || p.code === code);
      V.asked = true; V.open = true; V.screen = 'join'; V.as = 'guest';
      fetch('/live/health', { cache: 'no-store', credentials: 'omit' }).then(r => r.json()).catch(() => null).then(o => { V.open = !!(o && o.open && o.races !== false); if (asked && !code) { V.open = !!(o && o.open && o.races !== false); dead('gone'); return; } if (!V.open) { if (code) dead(o ? 'shut' : 'net'); else { forget(); H.title(); } return; } if (mineAgain) { enter(p.code, p.as, p.token); V.shared = !!p.shared; V.joining = p.as === 'guest' && !p.go; V.quiet = !asked && !!p.over; } else enter(code, 'guest'); });
      H.menuGround(); screen('join');
    },
  };
}
