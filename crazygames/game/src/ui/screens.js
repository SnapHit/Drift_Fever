/* THE SCREENS. Title, career, rivals, garage, the stunt park's list, the
   Track Lab and the results, as plain DOM over the canvas, each rebuilt
   from the save when shown. Every button carries a data-action and an
   optional data-arg, and one click handler hands them to the host. No
   images but the game's own, no fonts, system text.

   THE MENUS (briefs/MENUS.md, 8 December 2026, the author: the menus were
   "a column of rounded cards in the middle of the screen", the last thing
   looking like a web page). Every menu is one layout: a dark panel down
   the left with plain rows, a line icon before each word and one bar
   behind the chosen row; the game's own 3D world on the right; a detail
   panel there for the chosen row where there is something to say; tabs
   across the top of the panel where screens are siblings (the career's
   chapters, the garage's sections), stepped by Q and E or a pad's
   shoulders; and a key legend at the bottom right naming what the screen
   takes, keys on a keyboard, a pad's buttons on a pad, nothing on touch.
   Held upright on a phone the panel is the bottom half and the world the
   top. The chosen row is ui/padnav.js's focus, which tells this file
   (the 'menufocus' event) so the detail follows it. */
import { nudgeAllowed } from './nudge.js';
import { PADS_ON, KEYS_PEDALS } from '../newplay.js';
import { ROSTER, PAINTS, carById, carTune, upgradeLevels, UPGRADE_STATS, UPGRADE_NAMES } from '../garage/roster.js';
import { CAREER, CHAPTERS, careerUnlocked, careerStars, chapterStars, chapterOpen, chapterNeeds, againLine } from '../loop/modes.js';
import { missionTally } from '../loop/missions.js';
import { LOOP, TANDEM, TUNE } from '../tune.js';
import { fullscreenAvailable, isFullscreen } from './fullscreen.js';
const desk = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return false; } };   // a desktop or laptop: a mouse, and so a keyboard
import { FIELDS } from '../lab/code.js';
import { crossoverOffered, format as formatCode } from '../lab/lab.js';
import { FX_ON } from '../fx.js';
import { BUILD } from '../build.js';
const buildLine = () => `<p class="build">BUILD ${esc(BUILD.id)}${BUILD.when ? ' &middot; ' + esc(BUILD.when) : ''}</p>`;   // which build a play tester is on (src/build.js)
import { HOST } from '../sdk/host.js';
import { ITEMS, STANDARD, KINDS, lookOf, priceOf, owns } from '../garage/cosmetics.js';
import { wheelDesign, wheelIcon, standardIcon } from '../cars/wheels.js';
import { carSpec } from '../cars/index.js';
import { CHALLENGES, LEVELS, parkTally, coinsOf } from '../park/challenges.js';
import { RIVALS, rivalOpen, rivalsLive, rivalNeeds, rivalState, ladderSummary, rivalPaint } from '../rivals/roster.js';
import { keyLabel } from '../input/layout.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stars = (n, dim) => '<span class="stars' + (dim ? ' dim' : '') + '">' + [0, 1, 2].map(i => '<span class="' + (i < n ? 'on' : 'off') + '">&#9733;</span>').join('') + '</span>';
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/* a track's three missions as pips */
const pips = done => '<span class="pips m">' + [0, 1, 2].map(i => '<i class="' + (done && done[i] ? 'on' : '') + '"></i>').join('') + '</span>';

/* THE ICONS: small line drawings, this game's own, 24 units square, drawn in the text's colour */
const ICONS = {
  career: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
  daily: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/><path d="M8.5 14.5h3"/>',
  rivals: '<path d="M4 6l6.5 6L4 18"/><path d="M20 6l-6.5 6L20 18"/>',
  park: '<path d="M12 3.5L16.5 19h-9z"/><path d="M9.2 13.5h5.6M10.4 9h3.2M4 20h16"/>',
  garage: '<path d="M3.5 11L12 4.5l8.5 6.5"/><path d="M6 10v10h12V10"/><path d="M9 20v-5h6v5"/>',
  lab: '<path d="M4 18c3-9 6-1 8.5-6.5S17 5 20 6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/>',
  fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  sound: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  music: '<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.3 2.4c-.6.3-.9.8-.9 1.4v.6"/><path d="M12 16.8v.4"/>',
  autogo: '<path d="M12 4l6.5 8H15v8H9v-8H5.5z"/>',
  controls: '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4"/><path d="M15.5 12h.01M17.5 14h.01"/>',
  back: '<path d="M14.5 5l-7 7 7 7"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  drive: '<path d="M8 5l11 7-11 7z"/>',
  again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4h-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  next: '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',
  track: '<path d="M7 19c-3 0-3.5-4-1-5.5L15 8c2.5-1.5 5 1 3.5 3.5S14 15 11 17s-2 2-4 2z"/>',
  star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  cone: '<path d="M12 4L16 18H8z"/><path d="M10 12.5h4"/><path d="M5 19h14"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
  new: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
};
const ic = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

/* THE KEY LEGEND (briefs/MENUS.md): what the screen takes, each with its key on a keyboard and its button on a pad; on touch none
   (index.html shows .k or .p by #screens[data-dev], which ui/padnav.js keeps). parts: [word, keys, pad], keys and pad as lists of caps */
const capK = k => `<kbd>${esc(k)}</kbd>`;
const capP = k => `<i class="pb${k.length > 1 ? ' wide' : ''}">${esc(k)}</i>`;
function legend(parts) {
  const side = (n, cap) => parts.filter(p => p[n] && p[n].length).map(p => `<span class="lg"><b>${p[0]}</b>${p[n].map(cap).join('')}</span>`).join('');
  return `<div class="legend" aria-hidden="true"><span class="k">${side(1, capK)}</span><span class="p">${side(2, capP)}</span></div>`;
}
const L_SELECT = ['SELECT', ['ENTER'], ['A']], L_BACK = ['BACK', ['ESC'], ['B']];
const L_TABS = word => [word, [keyLabel('KeyQ', 'Q'), keyLabel('KeyE', 'E')], ['LB', 'RB']];

/* a panel's header: the way back, the heading in tall condensed capitals, a tally */
const head = (back, title, tally) => `<header><button type="button" class="back" data-action="${back}" aria-label="back">${ic('back')}</button><h2>${title}</h2>${tally ? `<span class="tally">${tally}</span>` : ''}</header>`;
/* tabs across the top of the panel, with the shoulder buttons' glyphs either side on a pad */
const tabsHtml = (list, on, action) => `<div class="tabs"><i class="sh l" aria-hidden="true"><kbd>${esc(keyLabel('KeyQ', 'Q'))}</kbd><i class="pb wide">LB</i></i>${list.map(([id, label]) => `<button type="button" class="tab${id === on ? ' on' : ''}" data-action="${action}" data-arg="${id}">${label}</button>`).join('')}<i class="sh r" aria-hidden="true"><kbd>${esc(keyLabel('KeyE', 'E'))}</kbd><i class="pb wide">RB</i></i></div>`;

export function createScreens(root, onAction) {
  const el = document.createElement('div');
  el.id = 'screens';
  el.dataset.dev = desk() ? 'keys' : 'touch';
  root.appendChild(el);
  let details = {}, detailDefault = null;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-action]');
    if (!b || b.disabled || b.tagName === 'FORM') return;
    e.preventDefault();
    if (b.dataset.d && details[b.dataset.d] !== undefined) showDetail(b.dataset.d);   // a row that does nothing (a locked rival, a park challenge) shows its detail when pressed, the one way a touch screen chooses a row
    onAction(b.dataset.action, b.dataset.arg);
  });
  /* the chosen row (ui/padnav.js): its detail */
  el.addEventListener('menufocus', e => { const b = e.detail; showDetail(b && b.dataset && b.dataset.d && details[b.dataset.d] !== undefined ? b.dataset.d : detailDefault); });
  /* a form (the code entry) submits by its button or by Enter in its field */
  el.addEventListener('submit', e => { const f = e.target.closest('form[data-action]'); if (!f) return; e.preventDefault(); onAction(f.dataset.action, (f.querySelector('input') || {}).value); });
  let current = null;

  function show(name, html, det, def) {
    current = name;
    details = det || {}; detailDefault = def || null;
    el.innerHTML = '<div class="screen m2 ' + name + '">' + html + '</div>';
    el.classList.add('on');
    el.classList.toggle('bare', name === 'garage');   // the garage shows the showroom through, not the menus' backdrop
    const dd = def && el.querySelector('[data-d="' + def + '"]'); if (dd) dd.classList.add('def');   // the row the keys and a pad start on (ui/padnav.js): the screen's own choice, the next track short of three stars, the rival waiting
    const f = el.querySelector('.padfocus') || el.querySelector('button.primary[data-d]');
    showDetail(f && f.dataset.d && details[f.dataset.d] !== undefined ? f.dataset.d : detailDefault);
  }
  function showDetail(id) {
    const d = el.querySelector('.screen > .detail');
    if (!d || !Object.keys(details).length) return;   // a screen whose detail is its own (the Lab's plan, the results' breakdown)
    const html = id && details[id] !== undefined ? details[id] : '';
    if (d.dataset.on === (id || '')) return;
    d.dataset.on = id || '';
    d.innerHTML = html;
    d.hidden = !html;
  }
  function hide() { current = null; el.classList.remove('on', 'bare'); el.innerHTML = ''; }

  function coins(save) { return '<div class="coins"><span class="coin">&#9679;</span> ' + fmt(save.coins) + '</div>'; }
  /* a row in a panel's list: an icon, its words, a short value at its right */
  const row = (o) => `<button type="button" class="mi${o.cls ? ' ' + o.cls : ''}" data-action="${o.action}"${o.arg !== undefined ? ` data-arg="${esc(o.arg)}"` : ''}${o.d ? ` data-d="${o.d}"` : ''}${o.disabled ? ' disabled' : ''}>${o.icon ? ic(o.icon) : ''}<b>${o.label}</b>${o.v ? `<small>${o.v}</small>` : ''}</button>`;
  /* a detail panel's body: a heading, a line under it, and what else */
  const det = (h, sub, body) => `<h3>${h}</h3>${sub ? `<p class="dsub">${sub}</p>` : ''}${body || ''}`;

  function title(save, info) {
    const daily = save.daily && save.daily.date === info.dailyDate ? save.daily : null;
    const total = careerStars(save), park = parkTally(save.park && save.park.won), car = carById(save.car);
    /* under the wordmark: which edition, only in the package made for CrazyGames (on the web it is simply the game: the author, 15 November 2026), and a warning when nothing can be saved */
    const sub = (info.standIn ? 'test track build' : HOST === 'crazygames' ? 'CrazyGames edition' : '') + (info.storage ? '' : ' <em>(no memory on this device)</em>');
    const L = ladderSummary(save);
    const rivalLine = !L.earned ? esc((L.first[0] || { text: 'Win a star' }).text) + ' to race ' + esc(RIVALS[0].name) : L.ready.length ? L.beaten + '/' + L.live + ' beaten &middot; ' + esc(RIVALS.find(r => r.id === L.ready[0]).name) + ' is waiting' : L.beaten + '/' + L.live + ' beaten' + (L.beaten === L.live ? ' &middot; every one' : '');
    const D = {
      first: det('CAREER', 'Start here &middot; track 1 of ' + CAREER.length, '<p>Win a star on a track to open the next. Every run pays coins for the garage.</p>'),
      daily: det('DAILY DRIFT', esc(info.dailyName) + ' &middot; ' + info.dailyKind, (daily ? `<p class="big">best ${fmt(daily.best)} ${stars(daily.stars)}</p>` : '') + '<p>A new track every day. Beat your best before midnight.</p>'),
      career: det('CAREER', `${total}/${CAREER.length * 3} &#9733; &middot; ${info.missions}/${info.missionsOf} missions`, '<p>Three chapters of eight tracks: Rookie, Pro and Legend. Stars open the next.</p>'),
      rivals: det('RIVALS', rivalLine, '<p>Six drivers, one ladder. Most points wins the drift race.</p>'),
      park: det('STUNT PARK', `free drift &middot; ${park.won} of ${park.of} levels won`, '<p>No timer. Drive to a place and try it: each level pays once.</p>'),
      garage: det('GARAGE', esc(car.name), `${info.newCar ? `<p class="buyline">Your coins buy the ${esc(info.newCar.name.toLowerCase())} now.</p>` : ''}<p>${esc(car.character)}</p><p>Buy cars, paint, wheels, glow, smoke and upgrades.</p>`),
      lab: det('TRACK LAB', info.labCodes ? info.labCodes + ' of your tracks saved' : 'make and share tracks', '<p>Pick the settings, get a code, send it to a friend.</p>'),
      onboard: det('HOW TO PLAY', '', `<p>${hintLine(info.controls || (KEYS_PEDALS && info.hintSource === 'keys' ? { pro: false, source: 'keys' } : null))}</p><p>Choose it to drive track 1 with the prompts.</p>`),
      fullscreen: det('FULL SCREEN', '', '<p>The whole screen for the game.' + (desk() ? ' F does it from anywhere.' : '') + '</p>'),
      sound: det('SOUND', info.sound === 'on' ? 'on' : 'off', '<p>The engine, the tyres and the hits.</p>'),
      music: det('MUSIC', info.music === 'on' ? 'on' : 'off', '<p>Five tracks, round and round.</p>'),
      autogo: det('AUTO GO', info.autoGo === 'on' ? 'on' : 'off', '<p>On: a thumb on the slider drives, so the other thumb is free for BRAKE. Off: only GO drives.</p>'),
      controls: det('CONTROLS', info.controls && info.controls.pro ? 'Pro' : 'Easy', '<p>Pro: the throttle and the handbrake are yours. Easy: the car drives itself.</p>'),
    };
    const fs = fullscreenAvailable(), fsOn = isFullscreen();
    const opt = (action, icon, label, v, extra) => `<button type="button" class="mi opt${extra || ''}" data-action="${action}" data-d="${action}" aria-label="${label}${v ? ' ' + v : ''}">${ic(icon)}<b>${label}</b>${v ? `<small>${v}</small>` : ''}</button>`;
    show('title', `
      ${coins(save)}
      <aside class="side">
        <div class="brand">
          <img class="lockup" src="assets/brand/snaphit-lockup.svg" alt="SnapHit Studios. Instant. Play.">
          <h1><img class="wordmark" src="assets/brand/drift-fever-wordmark.svg" alt="Drift Fever"></h1>
          ${sub ? `<p class="sub">${sub}</p>` : ''}
          ${info.backPay ? `<p class="sub pay">+${fmt(info.backPay)} coins for the stars you have already won</p>` : ''}
          ${info.loanOver ? `<p class="sub pay loan">That drift build was on loan. Earn your own in the career.</p>` : ''}
        </div>
        <div class="list menu${info.fresh ? ' fresh' : ''}">
          ${info.fresh ? row({ action: 'first', d: 'first', cls: 'primary', icon: 'career', label: 'Career', v: 'start here' }) : ''}
          ${row({ action: 'daily', d: 'daily', cls: info.fresh ? '' : 'primary', icon: 'daily', label: 'Daily drift', v: daily ? fmt(daily.best) : esc(info.dailyKind) })}
          ${info.fresh ? '' : row({ action: 'career', d: 'career', icon: 'career', label: 'Career', v: total + '/' + CAREER.length * 3 + ' &#9733;' })}
          ${rivalsButton(save)}
          ${row({ action: 'park', d: 'park', cls: 'parkbtn', icon: 'park', label: 'Stunt park', v: park.won + '/' + park.of })}
          ${info.newCar ? row({ action: 'shop', arg: 'car:' + info.newCar.id, d: 'garage', cls: 'garagebtn', icon: 'garage', label: 'Garage<i class="mark buy" aria-label="your coins buy a new car">NEW CAR</i>', v: esc(car.name) }) : row({ action: 'garage', d: 'garage', icon: 'garage', label: 'Garage', v: esc(car.name) })}
          ${row({ action: 'lab', d: 'lab', icon: 'lab', label: 'Track Lab', v: info.labCodes ? info.labCodes + ' saved' : '' })}
        </div>
        <div class="opts">
          ${fs ? opt('fullscreen', 'fullscreen', fsOn ? 'Exit full screen' : 'Full screen', '', desk() && !fsOn && nudgeAllowed() ? ' fsbtn nudge' : ' fsbtn') : ''}
          ${info.sound ? opt('sound', info.sound === 'off' ? 'mute' : 'sound', 'Sound', info.sound === 'on' ? 'on' : 'off') : ''}
          ${info.sound ? opt('music', 'music', 'Music', info.music === 'on' ? 'on' : 'off') : ''}
          ${opt('onboard', 'help', 'How to play')}
          ${info.autoGo ? opt('autogo', 'autogo', 'Auto go', info.autoGo === 'on' ? 'on' : 'off') : ''}
          ${info.controls && info.controls.source !== 'touch' ? opt('controls', 'controls', 'Controls', info.controls.pro ? 'Pro' : 'Easy') : ''}
        </div>
        ${buildLine()}
      </aside>
      <section class="detail"></section>
      ${legend([L_SELECT, ...(fs ? [['FULL SCREEN', ['F'], []]] : [])])}`, D, info.fresh ? 'first' : 'daily');
  }
  /* THE TITLE'S HINT (briefs/PRO-CONTROLS.md): what the player's own
     input does, in HOW TO PLAY's detail. Without Pro on the address, and on
     touch, it is the line it always was; with it, the keys or the pad as
     they drive now, the letters as this keyboard prints them. */
  function hintLine(c) {
    const easy = PADS_ON ? 'Slide to steer, hold GO to drive. BRAKE with steering throws the tail out; on its own it brakes, and held when stopped it reverses.' : 'Steer left and right. DRIFT / BRAKE with steering throws the tail out; on its own it brakes. The car drives itself.';   // the pedals (briefs/NEW-PLAYER.md, ?pads=2)
    if (!c || c.source === 'touch') return easy;
    const L = q => keyLabel('Key' + q, q), pad = c.source === 'pad';
    if (c.pro) return pad
      ? 'RT drives, LT brakes and then reverses, the stick steers and A is the handbrake. Throw the tail out, then hold the slide with the throttle and countersteer.'
      : L('W') + ' or Up drives, ' + L('S') + ' or Down brakes and then reverses, ' + L('A') + ' ' + L('D') + ' or the arrows steer and SPACE is the handbrake. Throw the tail out, then hold the slide with the throttle and countersteer.';
    if (KEYS_PEDALS && !pad) return L('W') + ' or Up drives. The arrows or ' + L('A') + ' ' + L('D') + ' steer. SPACE with steering throws the tail out; on its own it brakes, and held when stopped it reverses.';   // the keyboard as the pedals (newplay.js KEYS_PEDALS)
    return pad
      ? 'The stick steers. A with steering throws the tail out; on its own it brakes. The car drives itself.'
      : 'The arrows or ' + L('A') + ' ' + L('D') + ' steer. SPACE with steering throws the tail out; on its own it brakes. The car drives itself.';
  }

  /* THE RIVALS ROW on the title (briefs/RIVALS-LADDER.md): how many are
     beaten, and a mark while a rival is earned and not yet beaten, so
     there is always a reason to choose it; the whole line in the detail */
  function rivalsButton(save) {
    const L = ladderSummary(save);
    return `<button type="button" class="mi rivalsbtn${L.ready.length ? ' ready' : ''}" data-action="rivals" data-d="rivals">${ic('rivals')}<b>Rivals${L.ready.length ? '<i class="mark" aria-label="a race is waiting">RACE</i>' : ''}</b><small>${L.beaten}/${L.live}</small></button>`;
  }

  /* A rival's portrait (his car in his paint) or, until it is drawn, a swatch of his paint */
  function portraitOf(d, playerPaint, info) {
    const paint = rivalPaint(d, playerPaint), url = info && info.portrait ? info.portrait(d.car, paint, d.look) : '';
    const hex = (PAINTS.find(p => p.id === paint) || PAINTS[0]).hex.toString(16).padStart(6, '0');
    return url ? `<img class="pic" src="${url}" alt="${esc(carById(d.car).name)} in ${esc(paint)}">` : `<span class="pic sw" style="--p:#${hex}"></span>`;
  }
  /* THE RIVALS SCREEN: all six in ladder order, a row each (his number, his
     car small, his name, his state), and the chosen one in the detail: his
     car large, how he drives, his track, laps, car and prize, and what
     earns him (ticked when done), or RACE, or BEATEN with the best margin.
     A rival not yet earned is still a row, so keys, a pad and a touch
     reach his detail, but choosing him does nothing.
     Rivals are not tabs: six names in ladder order read as a ladder, and
     the next one to earn is always in sight. info: { portrait(car, paint) } */
  function rivals(save, info) {
    const L = ladderSummary(save), mine = save.cars[save.car] ? save.cars[save.car].paint : 'cyan';
    const D = {};
    let def = null;
    const rows = RIVALS.map((d, k) => {
      const st = rivalState(save, k), e = save.rivals && save.rivals[d.id], c = CAREER[d.track];
      const where = esc(c.name) + ' &middot; ' + (c.kind === 'circuit' ? (d.laps || TANDEM.LAPS) + ' laps' : 'sprint') + ' &middot; ' + esc(carById(d.car).name);
      let state, word;
      if (st === 'beaten') { word = 'BEATEN'; state = `<span class="st won"><b>BEATEN</b><small>best +${fmt(Math.max(0, e.best))}</small><small>race again</small></span>`; }
      else if (st === 'open') { word = 'RACE'; state = `<span class="st go"><b>RACE</b><small>${e ? 'best ' + (e.best >= 0 ? '+' : '') + fmt(e.best) : 'earned, not yet raced'}</small></span>`; }
      else if (st === 'off') { word = 'SOON'; state = `<span class="st off"><b>SOON</b><small>not in the game yet</small></span>`; }
      else { word = ''; state = `<span class="st lockd"><b>TO EARN HIM</b>${rivalNeeds(save, k).map(n => `<small class="${n.done ? 'done' : ''}">${n.done ? '&#10003;' : '&#9675;'} ${esc(n.text + (n.note || ''))}</small>`).join('')}</span>`; }
      const go = st === 'open' || st === 'beaten';
      if (!def && st === 'open') def = 'r' + k;
      const paint = (PAINTS.find(p => p.id === rivalPaint(d, mine)) || PAINTS[0]).hex.toString(16).padStart(6, '0');
      D['r' + k] = `<div class="dpic" style="--rp:#${paint}">${portraitOf(d, mine, info)}</div>` + det(`<span class="rn">${k + 1}</span>${esc(d.name.toUpperCase())}`, `<i>${esc(d.style)}</i>`, `<p>${where}</p><p class="prize"><span class="coin">&#9679;</span> ${fmt(d.prize)} for the first win</p>${state}`);
      return `<button type="button" class="mi rcard ${st}" data-rival="${esc(d.id)}" data-d="r${k}" ${go ? `data-action="battle" data-arg="${esc(d.id)}"` : `data-action="rival-info" data-arg="${esc(d.id)}"`} style="--rp:#${paint}">
        <span class="rung">${k + 1}</span>${portraitOf(d, mine, info)}<b>${esc(d.name)}</b><small>${word ? word : ic('lock')}</small></button>`;
    }).join('');
    show('rivals', `${coins(save)}<aside class="side">${head('title', 'RIVALS', `${L.beaten}/${L.live} beaten`)}<p class="rule">Earn each one with a star on his track and a win over the one before.</p><div class="list">${rows}</div></aside><section class="detail"></section>${legend([L_SELECT, L_BACK])}`, D, def || 'r0');
  }

  /* A rival's row on the career screen, after his track (briefs/RIVALS.md
     3): locked (and what earns him, in the player's words), open, or
     beaten with the best margin. */
  function rivalCard(save, index) {
    const k = RIVALS.findIndex(r => r.track === index);
    if (k < 0 || k >= rivalsLive()) return '';
    const d = RIVALS[k], open = rivalOpen(save, d.id), e = save.rivals && save.rivals[d.id];
    const beaten = !!(e && e.won);
    let what;
    if (beaten) what = `<span class="state won">BEATEN<small>best +${fmt(Math.max(0, e.best))}</small></span>`;
    else if (open) what = `<span class="state go">RACE<small>${e ? 'best ' + (e.best >= 0 ? '+' : '') + fmt(e.best) : 'prize ' + fmt(d.prize)}</small></span>`;
    else what = `<span class="state lockd">${ic('lock')}<small>${rivalNeeds(save, k).filter(n => !n.done).map(n => esc(n.text)).join(' &middot; ')}</small></span>`;
    return `<button type="button" class="mi rivalcard${open ? '' : ' locked'}${beaten ? ' beaten' : ''}" data-action="battle" data-arg="${esc(d.id)}" data-d="v${k}" ${open ? '' : 'disabled'}>
        <span class="vs">VS</span>
        <span class="name"><b>${esc(d.name)}</b><small>${esc(d.style)} &middot; drift race</small></span>
        ${what}
      </button>`;
  }

  /* THE STUNT PARK'S LIST (briefs/PLAYGROUND.md 3): DRIVE first, then
     every challenge a row with its levels as three marks; the chosen one
     in the detail: its place, what to do, its three targets, which are won
     and what each pays. Each challenge is a button that does nothing, so
     keys and a pad walk the list and a touch shows its detail.
     info.inPark: opened from the park's HUD, so the way out is back to the
     park; otherwise from the title, and DRIVE starts the park. */
  function park(save, info) {
    const won = (save.park && save.park.won) || {}, T = parkTally(won), inPark = !!(info && info.inPark);
    const unit = (c, v) => c.unit === 'm' ? fmt(v) + ' m' : c.unit === 'km/h' ? v + ' km/h' : c.unit === 'points' ? fmt(v) + ' pts' : c.unit === 'places' ? v + ' places' : v + ' ' + (v === 1 ? c.unit.replace(/s$/, '') : c.unit);
    const D = { drive: det(inPark ? 'BACK TO THE PARK' : 'DRIVE', 'the stunt park', '<p>No timer. Drive to a place and try it: the game counts as you go. Each level pays once.</p>') };
    const cards = CHALLENGES.map(c => {
      const had = won[c.id] || 0;
      const levels = LEVELS.map((name, i) => `<span class="lv ${name}${i < had ? ' got' : ''}"><i>${i < had ? '&#10003;' : '&#9670;'}</i><b>${unit(c, LOOP.PARK.TARGETS[c.id][i])}</b><small><span class="coin">&#9679;</span> ${i < had ? 'won' : fmt(coinsOf(c.id, i + 1))}</small></span>`).join('');
      D['p' + c.id] = det(esc(c.name.toUpperCase()), esc(c.place), `<p>${esc(c.what)}</p><div class="lvs">${levels}</div>`);
      const marks = LEVELS.map((name, i) => `<i class="${name}${i < had ? ' got' : ''}"></i>`).join('');
      return `<button type="button" class="mi pcard${had >= 3 ? ' gold' : ''}" data-action="park-info" data-arg="${c.id}" data-d="p${c.id}">${ic('cone')}<b>${esc(c.name)}</b><small class="marks" aria-label="${had} of 3 won">${marks}</small><span class="lvs" hidden>${levels}</span></button>`;
    }).join('');
    /* THE PARK, LIVE (briefs/PARK-LIVE.md 3, 4 and 6): the player's name to type, the invite link, and who else is here, each a row that mutes them for the visit; only where live runs (live/ui.js), and the invite and the people only while the room is live */
    const lv = info && info.live;
    let liveHtml = '';
    if (lv) {
      D.lname = det('YOUR NAME', 'what the others in the park see over your car', '<p>2 to 16 letters, numbers and spaces. Kept on this device.</p>');
      D.linvite = det('INVITE A FRIEND', lv.code ? 'room ' + esc(lv.code) : '', '<p>Copies a link that brings a friend into this park, if it has space.</p>');
      liveHtml = `<div class="live"><form class="coderow entry lname" data-action="live-name" data-d="lname"><input id="liveNameIn" type="text" inputmode="text" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="16" value="${esc(lv.name)}" aria-label="your name"><button type="submit" class="mini" data-action="live-name">NAME</button></form>`
        + (lv.msg ? `<p class="lmsg${lv.msgBad ? ' bad' : ''}">${esc(lv.msg)}</p>` : '')
        + (lv.live ? row({ action: 'live-invite', d: 'linvite', cls: 'linvite', icon: 'next', label: 'Invite a friend', v: esc(lv.code || '') }) : '')
        + (lv.live && lv.roster.length ? `<b class="lhead">In the park: ${lv.count}</b>` + lv.roster.map(p => { D['lp' + p.id] = det(esc(p.name), p.muted ? 'muted for this visit' : 'in the park now', `<p>${p.muted ? 'Press to hear their horn and see their reactions again.' : 'Press to hide their horn and reactions for this visit.'}</p>`); return row({ action: 'live-mute', arg: p.name, d: 'lp' + p.id, cls: 'lperson' + (p.muted ? ' muted' : ''), icon: p.muted ? 'mute' : 'sound', label: (p.colour ? `<i class="ldot" style="--lc:${p.colour}"></i>` : '') + esc(p.name), v: p.muted ? 'muted' : 'mute' }); }).join('') : '')
        + '</div>';
    }
    show('park', `${coins(save)}<aside class="side">${head(inPark ? 'park-back' : 'title', 'STUNT PARK', `${T.won}/${T.of} won`)}<div class="drive">${row({ action: inPark ? 'park-back' : 'free', d: 'drive', cls: 'primary', icon: 'drive', label: inPark ? 'Back to the park' : 'Drive' })}</div><div class="list">${liveHtml}${cards}</div>${buildLine()}</aside><section class="detail"></section>${legend([L_SELECT, L_BACK])}`, D, 'drive');
  }

  /* THE CAREER: three chapters of eight, each a tab (Q and E, a pad's
     shoulders, or a touch), its tracks the rows, a rival's row after his
     track. The chosen track in the detail: its chapter and number, laps,
     stars, best and missions; a locked chapter says what opens it. The
     chapters are tabs because they are siblings of one size, so a whole
     chapter fits the panel without the list scrolling past it; the tab
     opens on the player's current chapter, the furthest one open.
     tab: the chapter to show, or null for the current one */
  function career(save, tab) {
    let currentCh = 0;
    for (let c = 0; c < CHAPTERS.length; c++) if (chapterOpen(save, c)) currentCh = c;
    const on = tab !== null && tab !== undefined && CHAPTERS[+tab] ? +tab : currentCh;
    const D = {};
    let def = null, defFull = false;
    const chapters = CHAPTERS.map((ch, c) => {
      const open = chapterOpen(save, c), size = ch.to - ch.from;
      let done = 0;
      for (let i = ch.from; i < ch.to; i++) { const e = save.missions && save.missions['career:' + i]; if (e) for (const v of e) if (v) done++; }
      const rows = CAREER.slice(ch.from, ch.to).map((t, k) => {
        const i = ch.from + k, e = save.career[String(i)], playable = careerUnlocked(save, i), m = save.missions && save.missions['career:' + i];
        const nm = m ? m.filter(Boolean).length : 0;
        D['t' + i] = det(esc(t.name.toUpperCase()), esc(ch.name) + ' &middot; track ' + (k + 1) + ' of ' + size + ' &middot; ' + (t.kind === 'circuit' ? LOOP.LAPS + ' laps' : 'sprint'),
          playable ? `<p class="big">${stars(e ? e.stars : 0)}</p><p>${e && e.best ? 'best ' + fmt(e.best) : 'not driven yet'}</p><p>missions ${pips(m)} ${nm} of 3</p>` : `<p>${ic('lock')} Win a star on the track before to open it.</p>`);
        if (c === on && playable && (!def || (!(e && e.stars >= 3) && defFull))) { def = 't' + i; defFull = !!(e && e.stars >= 3); }   // the first track of the chapter short of three stars, else its first
        return `<button type="button" class="mi row${playable ? '' : ' locked'}" data-action="play-career" data-arg="${i}" data-d="t${i}" ${playable ? '' : 'disabled'}>
        <span class="n">${k + 1}</span>
        <span class="name"><b>${esc(t.name)}</b></span>
        ${playable ? '<span class="col">' + stars(e ? e.stars : 0) + '</span>' : `<span class="lock">${ic('lock')}</span>`}
      </button>` + rivalCard(save, i);
      }).join('');
      const sub = open ? `${chapterStars(save, c)}/${size * 3} &#9733; &middot; ${done}/${size * 3} missions` : esc(chapterNeeds(save, c));
      D['c' + c] = det(esc(ch.name.toUpperCase()), sub, open ? '' : `<p>${ic('lock')} ${esc(chapterNeeds(save, c))}</p>`);
      return `<section class="chapter${open ? '' : ' locked'}" data-chapter="${c}"${c === on ? '' : ' hidden'}><div class="chead"><b>${esc(ch.name.toUpperCase())}</b><small>${sub}</small></div>${rows}</section>`;
    }).join('');
    const tally = missionTally(save, CAREER.length);
    const tabs = tabsHtml(CHAPTERS.map((ch, c) => [String(c), (chapterOpen(save, c) ? '' : ic('lock')) + esc(ch.name.toUpperCase())]), String(on), 'career-tab');
    show('career', `${coins(save)}<aside class="side">${head('title', 'CAREER', `${careerStars(save)}/${CAREER.length * 3} &#9733; &middot; ${tally}/${CAREER.length * 3} missions`)}${tabs}<div class="list">${chapters}</div></aside><section class="detail"></section>${legend([L_SELECT, L_TABS('CHAPTER'), L_BACK])}`, D, def || 'c' + on);
  }

  /* the upgrades of an owned car: a row per stat, its steps as pips and
     the price of the next step */
  function upgrades(save, id) {
    const lv = upgradeLevels(save.cars[id].up), P = LOOP.UPGRADE_PRICES;
    return '<div class="ups">' + UPGRADE_STATS.map(k => {
      const n = lv[k], price = P[n], pips = P.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      const can = price !== undefined && save.coins >= price;
      return `<button type="button" class="up" data-action="upgrade" data-arg="${k}" ${can ? '' : 'disabled'}><b>${UPGRADE_NAMES[k]}</b><span class="pips">${pips}</span><small>${price === undefined ? 'full' : '<span class="coin">&#9679;</span> ' + fmt(price)}</small></button>`;
    }).join('') + '</div>';
  }
  /* a car's numbers, as bars against the roster's best, with its upgrades: power, top speed and weight */
  function numbers(id, up) {
    const of = (c, u) => { const t = carTune(c, u); return t ? t.VEHICLE : TUNE.VEHICLE; };
    const v = of(id, up), all = ROSTER.map(c => of(c.id, null)).concat([v]);
    const bar = (label, k, shown) => { const hi = Math.max(...all.map(x => x[k])), lo = Math.min(...all.map(x => x[k])) * 0.8, f = (v[k] - lo) / Math.max(1e-6, hi - lo); return `<span class="num"><small>${label}</small><i style="--f:${Math.round(f * 100)}%"></i>${shown ? `<em>${shown}</em>` : ''}</span>`; };
    return `<div class="nums">${bar('Power', 'ACCEL')}${bar('Top speed', 'TOP_SPEED')}${bar('Weight', 'MASS', fmt(v.MASS) + ' kg')}</div>`;
  }

  /* THE GARAGE (briefs/GARAGE.md): one screen with the car on show. The
     stage is an empty rectangle the showroom draws the car into
     (garage/showroom.js), on the right as the world is on every menu,
     and the panel on the left: six sections as tabs (Q and E, a pad's
     shoulders), the section's tiles, the car's name, words and numbers,
     and one action. A press on an item not owned shows it on the car, a
     preview; the action then buys it. A press on one already owned fits
     it. Every item says what it is: worn, owned, or its price, and how
     many coins short the player is of one out of reach.
     G: { picked (the car looked at, or null for the chosen one), tab,
     preview: { paint, wheels, glow, smoke } (ids shown but not bought) } */
  const TABS = [['cars', 'CARS'], ['paint', 'PAINT'], ['wheels', 'WHEELS'], ['glow', 'GLOW'], ['smoke', 'SMOKE'], ['upgrades', 'UPGRADES']];
  const hexOf = n => '#' + n.toString(16).padStart(6, '0');
  const coin = n => '<span class="coin">&#9679;</span> ' + fmt(n);
  const needed = n => fmt(n) + ' more coin' + (n === 1 ? '' : 's') + ' needed';
  /* an item's picture: the wheel drawn from its own numbers, the glow as a lit pad, the smoke as a puff */
  function itemPic(kind, item, carId) {
    if (kind === 'wheels') { const d = wheelDesign(item.id); return d ? wheelIcon(d, 44) : standardIcon(carSpec(carId).wheel, 44); }
    if (kind === 'glow') return item.hex === null ? '<span class="gpic off"></span>' : `<span class="gpic" style="--c:${hexOf(item.hex)}"></span>`;
    return item.hex === null ? '<span class="spic"></span>' : `<span class="spic" style="--c:${hexOf(item.hex)}"></span>`;
  }
  function garage(save, G) {
    const g = G && typeof G === 'object' ? G : { picked: G || null };
    const sel = g.picked || save.car, tab = TABS.some(t => t[0] === g.tab) ? g.tab : 'cars', pre = g.preview || {};
    const car = carById(sel), mine = save.cars[sel], owned = !!mine, chosen = save.car === sel;
    const worn = lookOf(mine);
    const tabs = tabsHtml(TABS, tab, 'garage-tab');
    let pane = '', action = '';
    if (tab === 'cars') {
      pane = '<div class="cards">' + ROSTER.map(c => {
        const own = !!save.cars[c.id];
        return `<button type="button" class="card${c.id === sel ? ' sel' : ''}${own ? ' owned' : ''}" data-action="pick-car" data-arg="${c.id}">
        <span class="swatch" style="background:#${(PAINTS.find(p => p.id === (own ? save.cars[c.id].paint : c.paint)) || PAINTS[0]).hex.toString(16).padStart(6, '0')}"></span>
        <b>${esc(c.name)}</b><small>${own ? (save.car === c.id ? 'chosen' : 'owned') : coin(c.price)}</small>${!own && save.coins < c.price ? `<small class="need">${fmt(c.price - save.coins)} more</small>` : ''}</button>`;
      }).join('') + '</div>';
      if (!owned) action = `<button type="button" class="big primary" data-action="buy-car" data-arg="${sel}" ${save.coins >= car.price ? '' : 'disabled'}><b>BUY</b><small>${coin(car.price)}${save.coins >= car.price ? '' : ' &middot; ' + needed(car.price - save.coins)}</small></button>`;
      else if (!chosen) action = `<button type="button" class="big primary" data-action="choose-car" data-arg="${sel}"><b>DRIVE THIS</b></button>`;
      else action = `<button type="button" class="big" data-action="title"><b>CHOSEN</b><small>back to the title</small></button>`;
    } else if (tab === 'paint') {
      const myPaint = owned ? mine.paint : car.paint, shown = pre.paint || myPaint;
      pane = '<div class="paints">' + PAINTS.map(p => {
        const free = p.id === car.paint || p.id === myPaint;
        return `<button type="button" class="paint${p.id === shown ? ' sel' : ''}${p.id === myPaint ? ' worn' : ''}" data-action="paint" data-arg="${p.id}" style="background:${hexOf(p.hex)}" aria-label="${p.name}">${p.id === myPaint ? '<small>&#10003;</small>' : free ? '' : '<small>' + LOOP.PAINT_PRICE + '</small>'}</button>`;
      }).join('') + '</div>';
      const p = PAINTS.find(q => q.id === shown) || PAINTS[0];
      if (!owned) action = notYours(car);
      else if (shown === myPaint) action = `<div class="note"><b>${esc(p.name.toUpperCase())}</b><small>on the car</small></div>`;
      else action = `<button type="button" class="big primary" data-action="buy-paint" data-arg="${p.id}" ${save.coins >= LOOP.PAINT_PRICE ? '' : 'disabled'}><b>PAINT IT ${esc(p.name.toUpperCase())}</b><small>${coin(LOOP.PAINT_PRICE)}${save.coins >= LOOP.PAINT_PRICE ? '' : ' &middot; ' + needed(LOOP.PAINT_PRICE - save.coins)}</small></button>`;
    } else if (KINDS.includes(tab)) {
      const shown = pre[tab] || worn[tab];
      pane = `<div class="items ${tab}">` + ITEMS[tab].map(it => {
        const have = owned && owns(mine, tab, it.id), on = worn[tab] === it.id && (owned || it.id === STANDARD[tab]), price = priceOf(tab, it.id);
        const state = on ? '<small class="st on">&#10003; WORN</small>' : have ? '<small class="st">OWNED</small>' : it.id === STANDARD[tab] ? '<small class="st">STANDARD</small>' : `<small class="st price">${coin(price)}</small>${save.coins < price ? `<small class="need">${fmt(price - save.coins)} more</small>` : ''}`;
        return `<button type="button" class="item${it.id === shown ? ' sel' : ''}${on ? ' worn' : ''}${have ? ' owned' : ''}" data-action="look" data-arg="${tab}:${it.id}">${itemPic(tab, it, sel)}<b>${esc(it.name)}</b>${state}</button>`;
      }).join('') + '</div>';
      const it = ITEMS[tab].find(i => i.id === shown) || ITEMS[tab][0], price = priceOf(tab, it.id);
      if (!owned) action = notYours(car);
      else if (shown === worn[tab]) action = `<div class="note"><b>${esc(it.name.toUpperCase())}</b><small>on the car</small></div>`;
      else action = `<button type="button" class="big primary" data-action="buy-look" data-arg="${tab}:${it.id}" ${save.coins >= price ? '' : 'disabled'}><b>BUY ${esc(it.name.toUpperCase())}</b><small>${coin(price)}${save.coins >= price ? '' : ' &middot; ' + needed(price - save.coins)}</small></button>`;
    } else {
      pane = owned ? upgrades(save, sel) : '<p class="hintline">Upgrades are bought for a car you own.</p>';
      action = owned ? '' : notYours(car);
    }
    const keep = el.querySelector('.garage .pane'), keepTab = keep ? keep.dataset.tab : null, keepTop = keep ? keep.scrollTop : 0;
    show('garage', `${coins(save)}${head('title', 'GARAGE')}
      <div class="stage"><small class="draghint">drag to turn</small></div>
      ${tabs}
      <div class="who"><b>${esc(car.name.toUpperCase())}</b><small>${esc(car.character)}${owned ? '' : ' &middot; ' + coin(car.price)}</small>${tab === 'cars' || tab === 'upgrades' ? numbers(sel, mine && mine.up) : ''}</div>
      <div class="pane" data-tab="${tab}">${pane}</div>
      <div class="act">${action}</div>
      ${legend([L_SELECT, L_TABS('SECTION'), L_BACK])}`);
    if (keepTab === tab) { const now = el.querySelector('.garage .pane'); if (now) now.scrollTop = keepTop; }
  }
  /* a car not owned can be dressed to look at, and bought on the cars section */
  function notYours(car) { return `<button type="button" class="big" data-action="garage-tab" data-arg="cars"><b>NOT YOURS YET</b><small>buy the ${esc(car.name.toLowerCase())} to fit this</small></button>`; }

  /* THE TRACK LAB. L: { settings, seed, code, track, best, ghost, message,
     error, link }. The plan canvas is drawn by the host after show(),
     because it needs to be in the DOM to have a size: it is the Lab's
     detail, on the right; the settings are the panel's rows. */
  const LABELS = { kind: { circuit: 'CIRCUIT', sprint: 'SPRINT' }, length: { short: 'SHORT', medium: 'MEDIUM', long: 'LONG' }, style: { flowing: 'FLOWING', technical: 'TECHNICAL', hairpins: 'HAIRPINS', mixed: 'MIXED' }, theme: { forest: 'FOREST', coastal: 'COAST', desert: 'DESERT', docks: 'DOCKS', mountain: 'ALPINE' }, time: { dusk: 'DUSK', night: 'NIGHT', dawn: 'DAWN', rain: 'RAIN' } };
  function seg(name, s, title) {
    const field = FIELDS.find(f => f[0] === name);
    return `<div class="segrow"><small>${title}</small><div class="seg">${field[2].map(v => `<button type="button" class="${s[name] === v ? 'on' : ''}" data-action="lab-set" data-arg="${name}=${v}">${LABELS[name][v]}</button>`).join('')}</div></div>`;
  }
  function toggle(name, s, title, offered) {
    return `<button type="button" class="tog${s[name] ? ' on' : ''}" data-action="lab-set" data-arg="${name}=${s[name] ? 'off' : 'on'}" ${offered === false ? 'disabled' : ''}><span class="sw"></span><b>${title}</b><small>${offered === false ? 'needs a long circuit' : s[name] ? 'on' : 'off'}</small></button>`;
  }
  function lab(save, L) {
    const s = L.settings, t = L.track;
    const facts = t ? `${fmt(t.length)} m${t.kind === 'circuit' ? ' lap' : ''} &middot; ${t.corners.length} corners${t.corners.filter(c => c.bank > 0).length ? ' &middot; ' + t.corners.filter(c => c.bank > 0).length + ' banked' : ''}${t.bridges && t.bridges.length ? ' &middot; crossover' : ''}${t.fallback ? ' &middot; <em>plain layout</em>' : ''}` : '';
    show('lab', `${coins(save)}
      <aside class="side">${head('title', 'TRACK LAB')}
        <div class="coderow"><span class="codelabel">CODE</span><span class="code">${formatCode(L.code)}</span><button type="button" class="mini" data-action="lab-copy">COPY</button><button type="button" class="mini" data-action="lab-link">LINK</button></div>
        ${L.message ? `<p class="status${L.error ? ' bad' : ''}">${esc(L.message)}</p>` : ''}
        <div class="list labctl">
          ${seg('kind', s, 'track')}
          ${seg('length', s, 'length')}
          ${seg('style', s, 'style')}
          <div class="togs">${toggle('bank', s, 'BANKED')}${toggle('cross', s, 'CROSSOVER', crossoverOffered(s))}</div>
          ${seg('theme', s, 'scenery')}
          ${seg('time', s, 'time of day')}
          <form class="coderow entry" data-action="lab-code"><input id="codeIn" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="have a code? type it here" maxlength="16" aria-label="track code"><button type="submit" class="mini" data-action="lab-code">GO</button></form>
        </div>
        <div class="row2">
          ${row({ action: 'lab-new', icon: 'new', label: 'New layout' })}
          ${row({ action: 'lab-drive', cls: 'primary', icon: 'drive', label: 'Drive', v: L.best ? 'best ' + fmt(L.best.best) + (L.ghost ? ' &middot; ghost' : '') : t && t.kind === 'circuit' ? LOOP.LAPS + ' laps' : 'sprint' })}
        </div>
      </aside>
      <section class="detail planbox"><canvas id="plan"></canvas><div class="planinfo">${facts}</div></section>
      ${legend([L_SELECT, L_BACK])}`);
  }

  /* A drift race's results (briefs/DRIFT-RACE.md 3; the code says
     battle): who won, both totals, what each part was worth for each car
     (drift, clean, pace, leads, the line, close), the coins, and REMATCH
     and the next thing to do. r: { won, score, rival: { name, total },
     margin, parts, rivalParts, gates, leadGates, rivalGates, lineTo,
     coins, prize, offer, label, name, seconds, best2 } */
  function battleResults(r) {
    const who = r.won ? 'YOU WIN' : esc(r.rival.name.toUpperCase()) + ' WINS';
    const top = Math.max(1, r.score, r.rival.total), bar = n => Math.max(2, Math.round(n / top * 100));
    const coinsN = FX_ON ? `<b class="coinsN" data-to="${Math.round(r.coins)}">+${fmt(r.coins)}</b>` : `<b>+${fmt(r.coins)}</b>`;
    /* the next rival (briefs/RIVALS-LADDER.md): offered when he is earned, else what still earns him; the rivals screen always */
    const N = r.next, goNext = !!(N && N.id && N.open);
    const next = goNext ? `<button type="button" class="big${r.won ? ' primary' : ''}" data-action="battle" data-arg="${esc(N.id)}">${ic('rivals')}<b>${esc(N.name.toUpperCase())}</b><small>${N.beaten ? 'next, beaten' : 'next rival'}</small></button>` : '';
    const nextLine = !N ? '' : N.last ? `<p class="unlock done">${r.won ? 'The whole ladder is yours' : 'The last rival on the ladder'}</p>`
      : N.open ? (r.offer ? `<p class="unlock done">&#128275; Next rival earned: ${esc(N.name)}</p>` : '')
      : `<p class="unlock nextr">Next, ${esc(N.name)}: ${N.needs.map(n => `<span class="${n.done ? 'done' : ''}">${n.done ? '&#10003;' : '&#9675;'} ${esc(n.text)}</span>`).join(' ')}</p>`;
    /* back into the career from a race (the author, 14 November 2026: he had to go by MENU and CAREER). After a win with no new rival to race, the next track is the main button; otherwise it sits under REMATCH */
    const C = r.career, careerMain = !!(C && r.won && !goNext);
    const rematch = cls => `<button type="button" class="big${cls}" data-action="again">${ic('again')}<b>REMATCH</b>${cls === ' primary' || !C ? '<small>Enter or R</small>' : ''}</button>`;
    const careerBtn = cls => C ? `<button type="button" class="big${cls}" data-action="play-career" data-arg="${C.index}">${ic('career')}<b>${cls ? 'NEXT TRACK' : 'CAREER'}</b><small>${cls ? esc(C.where) + ' &middot; ' : ''}${esc(C.name)}</small></button>` : '';
    const rivalsBtn = `<button type="button" class="big" data-action="rivals">${ic('rivals')}<b>RIVALS</b></button>`, menuBtn = `<button type="button" class="big" data-action="title">${ic('menu')}<b>MENU</b></button>`;
    /* a lost race points at the garage (main.js garageTip): its line takes the next rival's place, and GARAGE takes RIVALS' button, or the main one once it is pushed */
    const T = r.tip, garageBtn = cls => `<button type="button" class="big${cls}" data-action="garage">${ic('garage')}<b>GARAGE</b>${cls ? '<small>a faster car</small>' : ''}</button>`;
    const main = T && T.push ? garageBtn(' primary') : careerMain ? careerBtn(' primary') : rematch(r.won && goNext ? '' : ' primary');
    const row2 = T && T.push ? rematch('') + careerBtn('') + menuBtn : T ? (C ? careerBtn('') : rivalsBtn) + garageBtn('') + menuBtn : !C ? next + rivalsBtn + menuBtn : careerMain ? rematch('') + rivalsBtn + menuBtn : goNext ? next + careerBtn('') + menuBtn : careerBtn('') + rivalsBtn + menuBtn;
    const P = r.parts || {}, Q = r.rivalParts || {}, gates = Math.max(0, (r.gates || 1) - 1);
    const trow = (label, x, y, hint) => `<tr><th>${label}${hint ? ` <small>${hint}</small>` : ''}</th><td>${x}</td><td>${y}</td></tr>`;
    const n = v => fmt(v || 0);
    const table = `<table class="race"><thead><tr><th></th><th class="you">YOU</th><th class="him">${esc(r.rival.name.toUpperCase())}</th></tr></thead><tbody>
      ${trow('Drift', n(P.drift), n(Q.drift))}${trow('Clean', n(P.clean), n(Q.clean))}${trow('Pace', n(P.pace), n(Q.pace))}
      ${trow('Led at gates', n(P.leads) + ` <small>${r.leadGates || 0}/${gates}</small>`, n(Q.leads) + ` <small>${r.rivalGates || 0}/${gates}</small>`)}
      ${trow('First home', r.lineTo === 'player' ? '+' + n((P.line || 0) + (P.clear || 0)) + (P.clear ? ` <small>${(P.clearS || 0).toFixed(1)} s clear</small>` : '') : '', r.lineTo === 'rival' ? '+' + n(Q.line) : '')}
      ${trow('Close', n(P.close), '')}</tbody></table>`;
    show('results', `
      <div class="card split battle${r.won ? ' won' : ' lost'}">
        <aside class="side col a">
          <p class="runlabel">${esc(r.label)}</p><h2 class="who">${who}</h2><p class="trackname">${esc(r.name)} &middot; most points wins</p>
          <div class="duel">
            <div class="side2 you"><span class="nm">YOU</span><span class="n">${fmt(r.score)}</span><i style="width:${bar(r.score)}%"></i></div>
            <div class="side2 him"><span class="nm">${esc(r.rival.name.toUpperCase())}</span><span class="n">${fmt(r.rival.total)}</span><i style="width:${bar(r.rival.total)}%"></i></div>
          </div>
          <p class="margin">${r.won ? (r.margin ? 'by ' + fmt(r.margin) : 'a tie is yours') : fmt(-r.margin) + ' short'}</p>
          ${T ? `<p class="unlock tip">${esc(T.text)}</p>` : nextLine}
          ${r.shop ? shopLine(r.shop) : ''}
          <div class="acts">${main}<div class="row2">${row2}</div></div>
        </aside>
        <section class="detail col b">
          ${table}
          <div class="facts"><span>${coinsN}<small>coins${r.prize ? ' &middot; first win +' + fmt(r.prize) : ''}</small></span><span><b>${r.seconds.toFixed(1)} s</b><small>race</small></span><span><b>${r.best2 !== undefined && r.best2 > -1e9 ? (r.best2 >= 0 ? '+' : '') + fmt(r.best2) : ''}</b><small>best margin</small></span></div>
        </section>
      </div>
      ${legend([L_SELECT, ['AGAIN', ['R'], []], ['MENU', ['ESC'], ['B']]])}`);
  }

  /* THE WAY TO THE GARAGE (briefs/FIRST-MINUTE.md priority 2, ?first=2):
     what the coins already buy, shown with its colour and price, one
     press from the garage where it is on the car and BUY is the button.
     s: { kind, item, name, price, hex } (main.js shopPick); kind 'car' is the
     next car up the ladder, opened in the garage's Cars with BUY on it */
  function shopLine(s) {
    const sw = s.hex === null || s.hex === undefined ? '' : `<span class="sw" style="--c:${hexOf(s.hex)}"></span>`;
    return `<button type="button" class="shopgo" data-action="shop" data-arg="${esc(s.kind)}:${esc(s.item)}">${sw}<span class="what"><b>${esc(s.name.toUpperCase())}</b><small>${s.kind === 'car' ? 'a faster car &middot; ' : ''}your coins buy it now &middot; ${coin(s.price)}</small></span><span class="go">GARAGE &#9654;</span></button>`;
  }
  /* THE RESULTS: the score, the stars and what to do next in the panel;
     the breakdown (targets, parts, facts, missions, a Lab code) in the
     detail on the right; upright, the breakdown above and the panel
     under it.
     r: { score, best, stars, targets, coins, improved, mode, name, label, seconds, nextIndex, unlock, note, laps, kind, missions, code, shop } */
  function results(r) {
    if (r.battle) return battleResults(r);
    const targets = r.targets.map((t, i) => `<span class="${r.score >= t ? 'on' : 'off'}">&#9733; ${fmt(t)}</span>`).join('');
    const coinsN = FX_ON ? `<b class="coinsN" data-to="${Math.round(r.coins)}">+${fmt(r.coins)}</b>` : `<b>+${fmt(r.coins)}</b>`;
    show('results', `
      <div class="card split">
        <aside class="side col a">
          ${r.label ? `<p class="runlabel">${esc(r.label)}</p>` : ''}<h2>${esc(r.name)}</h2>
          <div class="score"><span class="n">${fmt(r.score)}</span><span class="l">points${r.improved ? ' &middot; NEW BEST' : ''}</span>${stars(r.stars)}</div>
          ${r.unlock ? `<p class="unlock${r.unlock.done ? ' done' : ''}">${r.unlock.done ? '&#128275; ' : ''}${esc(r.unlock.text)}</p>` : ''}
          ${r.shop ? shopLine(r.shop) : ''}
          <div class="acts">
            <button type="button" class="big${r.unlock && r.unlock.done ? '' : ' primary'}" data-action="again">${ic('again')}<b>GO AGAIN</b><small class="againwhy">${esc(againLine(r.score, r.targets))}</small></button>
            <div class="row2">
              ${r.nextIndex !== null && r.nextIndex !== undefined ? `<button type="button" class="big${r.unlock && r.unlock.done ? ' primary' : ''}" data-action="play-career" data-arg="${r.nextIndex}">${ic('next')}<b>NEXT</b><small>${esc(CAREER[r.nextIndex].name)}</small></button>` : ''}
              ${r.offer ? `<button type="button" class="big rivalgo" data-action="battle" data-arg="${esc(r.offer.id)}">${ic('rivals')}<b>${esc(r.offer.name.toUpperCase())}</b><small>${r.offer.fresh ? 'race him, just earned' : 'race him'}</small></button>` : ''}
              ${r.code ? `<button type="button" class="big" data-action="lab">${ic('lab')}<b>LAB</b><small>change the track</small></button>` : ''}
              <button type="button" class="big" data-action="title">${ic('menu')}<b>MENU</b></button>
            </div>
          </div>
        </aside>
        <section class="detail col b">
          <div class="targets">${targets}</div>
          ${r.parts ? `<div class="parts"><span><b>${fmt(r.parts.drift)}</b><small>drift</small></span><span><b>${fmt(r.parts.clean)}</b><small>clean${r.cleanSectors ? ' ' + r.cleanSectors : ''}</small></span><span><b>${fmt(r.parts.pace)}</b><small>pace</small></span></div>` : ''}
          <div class="facts"><span><b>${fmt(r.best)}</b><small>best chain</small></span><span><b>${r.seconds.toFixed(1)} s</b><small>run</small></span><span>${coinsN}<small>coins${r.newStars ? ' &middot; ' + r.newStars + ' new star' + (r.newStars > 1 ? 's' : '') : ''}</small></span></div>
          ${r.missions ? `<div class="missions">${r.missions.map(m => `<span class="${m.done ? 'done' : ''}${m.fresh ? ' fresh' : ''}">${m.done ? '&#10003;' : '&#9671;'} ${esc(m.text)}${m.fresh ? ' <b>+' + m.coins + '</b>' : ''}</span>`).join('')}</div>` : ''}
          ${r.code ? `<div class="coderow"><span class="codelabel">CODE</span><span class="code">${formatCode(r.code)}</span><button type="button" class="mini" data-action="lab-copy">COPY</button><button type="button" class="mini" data-action="lab-link">LINK</button></div>${r.message ? `<p class="status">${esc(r.message)}</p>` : ''}` : ''}
          ${r.note ? `<p class="chapnote">${esc(r.note.text)}</p>` : ''}
        </section>
      </div>
      ${legend([L_SELECT, ['AGAIN', ['R'], []], ['MENU', ['ESC'], ['B']]])}`);
  }

  return { el, show, hide, title, career, rivals, park, garage, lab, results, get current() { return current; } };
}

export { fmt };
