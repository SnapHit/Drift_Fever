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
import { ROSTER, PAINTS, carById, paintById, carTune, upgradeLevels, UPGRADE_STATS, UPGRADE_NAMES } from '../garage/roster.js';
import { CAREER, CHAPTERS, careerUnlocked, careerStars, chapterStars, chapterOpen, chapterNeeds, againLine, careerLaps } from '../loop/modes.js';
import { FIRST_ON } from '../first.js';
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
import { t, lang, LANGS, LANG_NAME, LANG_HTML } from '../i18n/index.js';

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
  versus: '<circle cx="7.5" cy="8" r="3"/><path d="M2.5 19c0-4 2-6 5-6s5 2 5 6"/><circle cx="17" cy="8" r="3"/><path d="M14.5 13.6c.7-.4 1.5-.6 2.500-.6 3 0 5 2 5 6"/>',
  again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4h-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  next: '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>',
  track: '<path d="M7 19c-3 0-3.5-4-1-5.5L15 8c2.5-1.5 5 1 3.5 3.5S14 15 11 17s-2 2-4 2z"/>',
  star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  cone: '<path d="M12 4L16 18H8z"/><path d="M10 12.5h4"/><path d="M5 19h14"/>',
  board: '<path d="M4 20v-7h5v7M9.5 20V6h5v14M15 20v-9h5v9"/><path d="M3 20h18"/>',
  share: '<path d="M12 15V4M8 7.5L12 3.5l4 4"/><path d="M6 11H5v9h14v-9h-1"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
  new: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
};
const ic = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

/* THE KEY LEGEND (briefs/MENUS.md): what the screen takes, each with its key on a keyboard and its button on a pad; on touch none
   (index.html shows .k or .p by #screens[data-dev], which ui/padnav.js keeps). parts: [word, keys, pad], keys and pad as lists of caps */
const capK = k => `<kbd>${esc(k)}</kbd>`;
const capP = k => `<i class="pb${k.length > 1 ? ' wide' : ''}">${esc(k)}</i>`;
function legend(parts) {
  const side = (n, cap) => parts.filter(p => p[n] && p[n].length).map(p => `<span class="lg"><b>${t('lg.' + p[0])}</b>${p[n].map(cap).join('')}</span>`).join('');   // the word by its key in the language's table (src/i18n/en.js 'lg.*')
  return `<div class="legend" aria-hidden="true"><span class="k">${side(1, capK)}</span><span class="p">${side(2, capP)}</span></div>`;
}
const L_SELECT = ['SELECT', ['ENTER'], ['A']], L_BACK = ['BACK', ['ESC'], ['B']];
const L_TABS = word => [word, [keyLabel('KeyQ', 'Q'), keyLabel('KeyE', 'E')], ['LB', 'RB']];

/* a panel's header: the way back, the heading in tall condensed capitals, a tally */
const head = (back, title, tally) => `<header><button type="button" class="back" data-action="${back}" aria-label="${t('aria.back')}">${ic('back')}</button><h2>${title}</h2>${tally ? `<span class="tally">${tally}</span>` : ''}</header>`;
/* tabs across the top of the panel, with the shoulder buttons' glyphs either side on a pad */
const tabsHtml = (list, on, action) => `<div class="tabs"><i class="sh l" aria-hidden="true"><kbd>${esc(keyLabel('KeyQ', 'Q'))}</kbd><i class="pb wide">LB</i></i>${list.map(([id, label]) => `<button type="button" class="tab${id === on ? ' on' : ''}" data-action="${action}" data-arg="${id}">${label}</button>`).join('')}<i class="sh r" aria-hidden="true"><kbd>${esc(keyLabel('KeyE', 'E'))}</kbd><i class="pb wide">RB</i></i></div>`;

const CHIPS_AFTER = [4, 0, 6, 5];   // the reactions offered on a race's results, by number (live/protocol.js REACTIONS); all ten are behind the button in the race itself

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
    if (b.dataset.action === 'more') { more(); return; }   // the results' breakdown, this screen's own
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
    const dd = def && el.querySelector('[data-d="' + def + '"]'); if (dd) { dd.classList.add('def'); const li = dd.closest('.list'); if (li && li.scrollHeight > li.clientHeight + 1) li.scrollTop = Math.max(0, dd.offsetTop - li.offsetTop - li.clientHeight / 2 + dd.offsetHeight / 2); }   // the row the keys and a pad start on (ui/padnav.js): the screen's own choice, the next track short of three stars, the rival waiting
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
    const sub = (info.standIn ? 'test track build' : HOST === 'crazygames' ? 'CrazyGames edition' : '') + (info.storage ? '' : ' <em>' + t('ti.noMemory') + '</em>');   // the CrazyGames package and the stand in build stay English: their portal is English
    const L = ladderSummary(save);
    const rivalLine = !L.earned ? t('ti.toRace', { what: esc((L.first[0] || { text: t('ti.winStar') }).text), name: esc(RIVALS[0].name) }) : L.ready.length ? t('ti.beaten', { n: L.beaten, of: L.live }) + ' &middot; ' + t('ti.waiting', { name: esc(RIVALS.find(r => r.id === L.ready[0]).name) }) : t('ti.beaten', { n: L.beaten, of: L.live }) + (L.beaten === L.live ? ' &middot; ' + t('ti.everyOne') : '');
    const D = {
      first: det(t('ti.CAREER'), t('ti.startHere', { n: CAREER.length }), '<p>' + t('ti.firstP') + '</p>'),
      daily: det(t('ti.DAILY'), esc(info.dailyName) + ' &middot; ' + info.dailyKind, (daily ? `<p class="big">${t('ti.best', { n: fmt(daily.best) })} ${stars(daily.stars)}</p>` : '') + '<p>' + t('ti.dailyP') + '</p>'),
      career: det(t('ti.CAREER'), `${total}/${CAREER.length * 3} &#9733; &middot; ${t('ti.missions', { n: info.missions, of: info.missionsOf })}`, '<p>' + t('ti.careerP') + '</p>'),
      rivals: det(t('ti.RIVALS'), rivalLine, '<p>' + t('ti.rivalsP') + '</p>'),
      park: det(t('ti.PARK'), t('ti.parkSub', { n: park.won, of: park.of }), '<p>' + t('ti.parkP') + '</p>'),
      garage: det(t('ti.GARAGE'), esc(car.name), `${info.newCar ? `<p class="buyline">${t('ti.buyNow', { car: esc(info.newCar.name.toLowerCase()) })}</p>` : ''}<p>${esc(car.character)}</p><p>${t('ti.garageP')}</p>`),
      board: det(t('bd.TITLE'), t('bd.sub'), '<p>' + t('bd.p') + '</p>'),
      vs: det(t('vs.TITLE'), t('vs.rule'), '<p>' + t('ti.vsP') + '</p>' + (info.versus && info.versus.races ? '<p class="big">' + t('vs.record', { w: info.versus.wins, n: info.versus.races }) + '</p>' : '')),
      lab: det(t('ti.LAB'), info.labCodes ? t('ti.labSaved', { n: info.labCodes }) : t('ti.labSub'), '<p>' + t('ti.labP') + '</p>'),
      onboard: det(t('ti.HOW'), '', `<p>${hintLine(info.controls || (KEYS_PEDALS && info.hintSource === 'keys' ? { pro: false, source: 'keys' } : null))}</p><p>${t('ti.howP')}</p>`),
      fullscreen: det(t('ti.FS'), '', '<p>' + t('ti.fsP') + (desk() ? t('ti.fsKey') : '') + '</p>'),
      sound: det(t('ti.SOUND'), info.sound === 'on' ? t('ti.on') : t('ti.off'), '<p>' + t('ti.soundP') + '</p>'),
      music: det(t('ti.MUSIC'), info.music === 'on' ? t('ti.on') : t('ti.off'), '<p>' + t('ti.musicP') + '</p>'),
      autogo: det(t('ti.AUTOGO'), info.autoGo === 'on' ? t('ti.on') : t('ti.off'), '<p>' + t('ti.autogoP') + '</p>'),
      controls: det(t('ti.CONTROLS'), info.controls && info.controls.pro ? t('ti.pro') : t('ti.easy'), '<p>' + t('ti.controlsP') + '</p>'),
      /* the language (briefs/CHINESE.md, briefs/SPANISH.md): the tile names the language in use and opens the choice */
      lang: det(t('ti.LANG'), t('ti.langSub'), '<p>' + t('ti.langP') + '</p>'),
    };
    /* the main button: the career until every Rookie track has been driven, then the day's track (22 December 2026; it was the daily after a single run) */
    const lead = FIRST_ON && CAREER.slice(CHAPTERS[0].from, CHAPTERS[0].to).some((c, i) => !save.career[String(CHAPTERS[0].from + i)]) ? 'career' : 'daily';
    const dailyRow = row({ action: 'daily', d: 'daily', cls: !info.fresh && lead === 'daily' ? 'primary' : '', icon: 'daily', label: t('ti.daily'), v: daily ? fmt(daily.best) : t('ti.dailyV') });   // what it is, where a phone has no detail panel to say so; the kind of track is in the detail
    const careerRow = row({ action: 'career', d: 'career', cls: lead === 'career' ? 'primary' : '', icon: 'career', label: t('ti.career'), v: total + '/' + CAREER.length * 3 + ' &#9733;' });
    /* racing a person (versus/mode.js), a row of its own right under the main one; only where it is open */
    const vsRow = info.versus ? row({ action: 'vs', d: 'vs', cls: 'vsbtn', icon: 'versus', label: t('ti.vs'), v: t('ti.vsV') }) : '';
    const parkRow = row({ action: 'park', d: 'park', cls: 'parkbtn', icon: 'park', label: t('ti.park'), v: park.won + '/' + park.of });
    const fs = fullscreenAvailable(), fsOn = isFullscreen();
    const opt = (action, icon, label, v, extra) => `<button type="button" class="mi opt${extra || ''}" data-action="${action}" data-d="${action}" aria-label="${label}${v ? ' ' + v : ''}">${ic(icon)}<b>${label}</b>${v ? `<small>${v}</small>` : ''}</button>`;
    show('title', `
      ${coins(save)}
      <aside class="side">
        <div class="brand">
          <img class="lockup" src="assets/brand/snaphit-lockup.svg" alt="SnapHit Studios. Instant. Play.">
          <h1><img class="wordmark" src="assets/brand/drift-fever-wordmark.svg" alt="Drift Fever"></h1>
          ${sub ? `<p class="sub">${sub}</p>` : ''}
          ${info.backPay ? `<p class="sub pay">${t('ti.backPay', { n: fmt(info.backPay) })}</p>` : ''}
          ${info.loanOver ? `<p class="sub pay loan">${t('ti.loanOver')}</p>` : ''}
        </div>
        <div class="list menu${info.fresh ? ' fresh' : ''}${info.early ? ' early' : ''}">
          ${info.early || info.fresh ? row({ action: 'first', d: 'first', cls: 'primary', icon: 'career', label: t('ti.career'), v: t('ti.startHereV') }) : ''}
          ${info.early ? parkRow + `<p class="more">${t('ti.more')}</p>` : (info.fresh ? vsRow : lead === 'career' ? careerRow + vsRow + dailyRow : dailyRow + vsRow + careerRow) + (info.fresh ? dailyRow : '') + (info.boards ? row({ action: 'board', d: 'board', cls: 'boardbtn', icon: 'board', label: t('ti.board') }) : '') + rivalsButton(save) + parkRow
            + (info.newCar ? row({ action: 'shop', arg: 'car:' + info.newCar.id, d: 'garage', cls: 'garagebtn', icon: 'garage', label: t('ti.garage') + '<i class="mark buy" aria-label="' + t('ti.newCarAria') + '">' + t('ti.newCar') + '</i>', v: esc(car.name) }) : row({ action: 'garage', d: 'garage', icon: 'garage', label: t('ti.garage'), v: esc(car.name) }))
            + row({ action: 'lab', d: 'lab', icon: 'lab', label: t('ti.lab'), v: info.labCodes ? t('ti.labSavedV', { n: info.labCodes }) : t('ti.labV') })}
        </div>
        <div class="opts${info.langOpen ? ' picking' : ''}">${info.langOpen ? langChoice() : `
          ${fs ? opt('fullscreen', 'fullscreen', fsOn ? t('ti.fsExit') : t('ti.fs'), '', desk() && !fsOn && nudgeAllowed() ? ' fsbtn nudge' : ' fsbtn') : ''}
          ${info.sound ? opt('sound', info.sound === 'off' ? 'mute' : 'sound', t('ti.sound'), info.sound === 'on' ? t('ti.on') : t('ti.off')) : ''}
          ${info.sound ? opt('music', 'music', t('ti.music'), info.music === 'on' ? t('ti.on') : t('ti.off')) : ''}
          ${opt('onboard', 'help', t('ti.how'))}
          ${info.autoGo ? opt('autogo', 'autogo', t('ti.autogo'), info.autoGo === 'on' ? t('ti.on') : t('ti.off')) : ''}
          ${info.controls && info.controls.source !== 'touch' ? opt('controls', 'controls', t('ti.controls'), info.controls.pro ? t('ti.pro') : t('ti.easy')) : ''}
          ${langTile()}`}
        </div>
        ${buildLine()}
      </aside>
      <section class="detail"></section>
      ${legend([L_SELECT, ...(fs ? [['FULLSCREEN', ['F'], []]] : [])])}`, D, info.early || info.fresh ? 'first' : lead);
  }
  /* THE LANGUAGE TILE (briefs/CHINESE.md; a choice of three since briefs/SPANISH.md): on the title's bottom row, the language in use by its short name (EN, ES, 中文), always as words (a phone's tiles hide their words and show icons; this one is its word). Pressed, the bottom row becomes the choice in its own space: English, Español and 中文, each in its own language, one press to choose. */
  function langTile() {
    const l = lang();
    return `<button type="button" class="mi opt langbtn" data-action="langs" data-d="lang" aria-haspopup="true" aria-label="${t('ti.langAria')}"><span class="ic lgw" aria-hidden="true" lang="${LANG_HTML[l]}">${t('ti.langSub')}</span><b>${t('ti.lang')}</b></button>`;
  }
  function langChoice() {
    const l = lang();
    return LANGS.map(x => `<button type="button" class="mi opt langpick${x === l ? ' on' : ''}" data-action="lang" data-arg="${x}" data-d="lang" lang="${LANG_HTML[x]}" aria-label="${LANG_NAME[x]}"${x === l ? ' aria-current="true"' : ''}><b>${LANG_NAME[x]}</b></button>`).join('');
  }
  /* THE TITLE'S HINT (briefs/PRO-CONTROLS.md): what the player's own
     input does, in HOW TO PLAY's detail. Without Pro on the address, and on
     touch, it is the line it always was; with it, the keys or the pad as
     they drive now, the letters as this keyboard prints them. */
  function hintLine(c) {
    const easy = PADS_ON ? t('hint.pads') : t('hint.easy');   // the pedals (briefs/NEW-PLAYER.md, ?pads=2)
    if (!c || c.source === 'touch') return easy;
    const L = q => keyLabel('Key' + q, q), pad = c.source === 'pad';
    const K = { W: L('W'), S: L('S'), A: L('A'), D: L('D') };
    if (c.pro) return pad ? t('hint.proPad') : t('hint.proKeys', K);
    if (KEYS_PEDALS && !pad) return t('hint.keysPedals', K);   // the keyboard as the pedals (newplay.js KEYS_PEDALS)
    return pad ? t('hint.pad') : t('hint.keys', K);
  }

  /* THE RIVALS ROW on the title (briefs/RIVALS-LADDER.md): how many are
     beaten, and a mark while a rival is earned and not yet beaten, so
     there is always a reason to choose it; the whole line in the detail */
  function rivalsButton(save) {
    const L = ladderSummary(save);
    return `<button type="button" class="mi rivalsbtn${L.ready.length ? ' ready' : ''}" data-action="rivals" data-d="rivals">${ic('rivals')}<b>${t('ti.rivals')}${L.ready.length ? '<i class="mark" aria-label="' + t('ti.raceWaitingAria') + '">' + t('rv.RACE') + '</i>' : ''}</b><small>${L.beaten}/${L.live}</small></button>`;
  }

  /* A rival's portrait (his car in his paint) or, until it is drawn, a swatch of his paint */
  function portraitOf(d, playerPaint, info) {
    const paint = rivalPaint(d, playerPaint), url = info && info.portrait ? info.portrait(d.car, paint, d.look) : '';
    const hex = (PAINTS.find(p => p.id === paint) || PAINTS[0]).hex.toString(16).padStart(6, '0');
    return url ? `<img class="pic" src="${url}" alt="${esc(t('rv.picAlt', { car: carById(d.car).name, paint: paintById(paint).name }))}">` : `<span class="pic sw" style="--p:#${hex}"></span>`;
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
      const where = esc(c.name) + ' &middot; ' + (c.kind === 'circuit' ? t('kind.laps', { n: d.laps || TANDEM.LAPS }) : t('kind.sprint')) + ' &middot; ' + esc(carById(d.car).name);
      let state, word;
      if (st === 'beaten') { word = t('rv.BEATEN'); state = `<span class="st won"><b>${t('rv.BEATEN')}</b><small>${t('rv.bestPlus', { n: fmt(Math.max(0, e.best)) })}</small><small>${t('rv.again')}</small></span>`; }
      else if (st === 'open') { word = t('rv.RACE'); state = `<span class="st go"><b>${t('rv.RACE')}</b><small>${e ? t('rv.best', { n: (e.best >= 0 ? '+' : '') + fmt(e.best) }) : t('rv.earned')}</small></span>`; }
      else if (st === 'off') { word = t('rv.SOON'); state = `<span class="st off"><b>${t('rv.SOON')}</b><small>${t('rv.notYet')}</small></span>`; }
      else { word = ''; state = `<span class="st lockd"><b>${t('rv.TOEARN')}</b>${rivalNeeds(save, k).map(n => `<small class="${n.done ? 'done' : ''}">${n.done ? '&#10003;' : '&#9675;'} ${esc(n.text + (n.note || ''))}</small>`).join('')}</span>`; }
      const go = st === 'open' || st === 'beaten';
      if (!def && st === 'open') def = 'r' + k;
      const paint = (PAINTS.find(p => p.id === rivalPaint(d, mine)) || PAINTS[0]).hex.toString(16).padStart(6, '0');
      D['r' + k] = `<div class="dpic" style="--rp:#${paint}">${portraitOf(d, mine, info)}</div>` + det(`<span class="rn">${k + 1}</span>${esc(d.name.toUpperCase())}`, `<i>${esc(d.style)}</i>`, `<p>${where}</p><p class="prize"><span class="coin">&#9679;</span> ${t('rv.prize', { n: fmt(d.prize) })}</p>${state}`);
      return `<button type="button" class="mi rcard ${st}" data-rival="${esc(d.id)}" data-d="r${k}" ${go ? `data-action="battle" data-arg="${esc(d.id)}"` : `data-action="rival-info" data-arg="${esc(d.id)}"`} style="--rp:#${paint}">
        <span class="rung">${k + 1}</span>${portraitOf(d, mine, info)}<b>${esc(d.name)}</b><small>${word ? word : ic('lock')}</small></button>`;
    }).join('');
    show('rivals', `${coins(save)}<aside class="side">${head('title', t('ti.RIVALS'), t('ti.beaten', { n: L.beaten, of: L.live }))}<p class="rule">${t('rv.rule')}</p><div class="list">${rows}</div></aside><section class="detail"></section>${legend([L_SELECT, L_BACK])}`, D, def || 'r0');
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
    if (beaten) what = `<span class="state won">${t('rv.BEATEN')}<small>${t('rv.bestPlus', { n: fmt(Math.max(0, e.best)) })}</small></span>`;
    else if (open) what = `<span class="state go">${t('rv.RACE')}<small>${e ? t('rv.best', { n: (e.best >= 0 ? '+' : '') + fmt(e.best) }) : t('rv.prizeShort', { n: fmt(d.prize) })}</small></span>`;
    else what = `<span class="state lockd">${ic('lock')}<small>${rivalNeeds(save, k).filter(n => !n.done).map(n => esc(n.text)).join(' &middot; ')}</small></span>`;
    return `<button type="button" class="mi rivalcard${open ? '' : ' locked'}${beaten ? ' beaten' : ''}" data-action="battle" data-arg="${esc(d.id)}" data-d="v${k}" ${open ? '' : 'disabled'}>
        <span class="vs">VS</span>
        <span class="name"><b>${esc(d.name)}</b><small>${esc(d.style)} &middot; ${t('rv.driftRace')}</small></span>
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
    const unit = (c, v) => c.unit === 'm' ? t('u.m', { n: fmt(v) }) : c.unit === 'km/h' ? v + ' km/h' : t('u.' + c.unit, { n: c.unit === 'points' ? fmt(v) : v });
    const D = { drive: det(inPark ? t('pk.BACK') : t('pk.DRIVE'), t('pk.driveSub'), '<p>' + t('pk.driveP') + '</p>') };
    const cards = CHALLENGES.map(c => {
      const had = won[c.id] || 0;
      const levels = LEVELS.map((name, i) => `<span class="lv ${name}${i < had ? ' got' : ''}"><i>${i < had ? '&#10003;' : '&#9670;'}</i><b>${unit(c, LOOP.PARK.TARGETS[c.id][i])}</b><small><span class="coin">&#9679;</span> ${i < had ? t('pk.won') : fmt(coinsOf(c.id, i + 1))}</small></span>`).join('');
      D['p' + c.id] = det(esc(c.name.toUpperCase()), esc(c.place), `<p>${esc(c.what)}</p><div class="lvs">${levels}</div>`);
      const marks = LEVELS.map((name, i) => `<i class="${name}${i < had ? ' got' : ''}"></i>`).join('');
      return `<button type="button" class="mi pcard${had >= 3 ? ' gold' : ''}" data-action="park-info" data-arg="${c.id}" data-d="p${c.id}">${ic('cone')}<b>${esc(c.name)}</b><small class="marks" aria-label="${t('pk.wonAria', { n: had })}">${marks}</small><span class="lvs" hidden>${levels}</span></button>`;
    }).join('');
    /* THE PARK, LIVE (briefs/PARK-LIVE.md 3, 4 and 6): the player's name to type, the invite link, and who else is here, each a row that mutes them for the visit; only where live runs (live/ui.js), and the invite and the people only while the room is live */
    const lv = info && info.live;
    let liveHtml = '';
    if (lv) {
      D.lname = det(t('lv.NAME'), t('lv.nameSub'), '<p>' + t('lv.nameP') + '</p>');
      D.linvite = det(t('lv.INVITE'), lv.code ? t('lv.room', { code: esc(lv.code) }) : '', '<p>' + t('lv.inviteP') + '</p>');
      liveHtml = `<div class="live"><form class="coderow entry lname" data-action="live-name" data-d="lname"><input id="liveNameIn" type="text" inputmode="text" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="16" value="${esc(lv.name)}" aria-label="${t('lv.nameAria')}"><button type="submit" class="mini" data-action="live-name">${t('lv.NAMEbtn')}</button></form>`
        + (lv.msg ? `<p class="lmsg${lv.msgBad ? ' bad' : ''}">${esc(lv.msg)}</p>` : '')
        + (lv.live ? row({ action: 'live-invite', d: 'linvite', cls: 'linvite', icon: 'next', label: t('lv.invite'), v: esc(lv.code || '') }) : '')
        + (lv.live && lv.roster.length ? `<b class="lhead">${t('lv.inPark', { n: lv.count })}</b>` + lv.roster.map(p => { D['lp' + p.id] = det(esc(p.name), p.muted ? t('lv.mutedSub') : t('lv.hereSub'), `<p>${p.muted ? t('lv.unmuteP') : t('lv.muteP')}</p>`); return row({ action: 'live-mute', arg: p.name, d: 'lp' + p.id, cls: 'lperson' + (p.muted ? ' muted' : ''), icon: p.muted ? 'mute' : 'sound', label: (p.colour ? `<i class="ldot" style="--lc:${p.colour}"></i>` : '') + esc(p.name), v: p.muted ? t('lv.muted') : t('lv.mute') }); }).join('') : '')
        + '</div>';
    }
    show('park', `${coins(save)}<aside class="side">${head(inPark ? 'park-back' : 'title', t('ti.PARK'), t('pk.tally', { n: T.won, of: T.of }))}<div class="drive">${row({ action: inPark ? 'park-back' : 'free', d: 'drive', cls: 'primary', icon: 'drive', label: inPark ? t('pk.back') : t('pk.drive') })}</div><div class="list">${liveHtml}${cards}</div>${buildLine()}</aside><section class="detail"></section>${legend([L_SELECT, L_BACK])}`, D, 'drive');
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
    let def = null, defRank = 9;
    const chapters = CHAPTERS.map((ch, c) => {
      const open = chapterOpen(save, c), size = ch.to - ch.from;
      let done = 0;
      for (let i = ch.from; i < ch.to; i++) { const e = save.missions && save.missions['career:' + i]; if (e) for (const v of e) if (v) done++; }
      const rows = CAREER.slice(ch.from, ch.to).map((tk, k) => {
        const i = ch.from + k, e = save.career[String(i)], playable = careerUnlocked(save, i), m = save.missions && save.missions['career:' + i];
        const nm = m ? m.filter(Boolean).length : 0;
        D['t' + i] = det(esc(tk.name.toUpperCase()), esc(ch.name) + ' &middot; ' + t('cr.trackOf', { n: i + 1, of: CAREER.length }) + ' &middot; ' + (tk.kind === 'circuit' ? t('kind.laps', { n: careerLaps(i) }) : t('kind.sprint')),
          playable ? `<p class="big">${stars(e ? e.stars : 0)}</p><p>${e && e.best ? t('ti.best', { n: fmt(e.best) }) : e ? '' : t('cr.notDriven')}</p><p>${t('cr.missions', { pips: pips(m), n: nm })}</p>` : `<p>${ic('lock')} ${t('cr.locked')}</p>`);
        const rank = !e || !e.stars ? 0 : e.stars < 3 ? 1 : 2; if (c === on && playable && rank < defRank) { def = 't' + i; defRank = rank; }   // the first open track of the chapter with no star yet, as the results' NEXT TRACK goes, else the first short of three, else its first
        return `<button type="button" class="mi row${playable ? '' : ' locked'}" data-action="play-career" data-arg="${i}" data-d="t${i}" ${playable ? '' : 'disabled'}>
        <span class="n">${i + 1}</span>
        <span class="name"><b>${esc(tk.name)}</b></span>
        ${playable ? '<span class="col">' + stars(e ? e.stars : 0) + '</span>' : `<span class="lock">${ic('lock')}</span>`}
      </button>` + rivalCard(save, i);
      }).join('');
      const sub = open ? `${chapterStars(save, c)}/${size * 3} &#9733; &middot; ${t('ti.missions', { n: done, of: size * 3 })}` : esc(chapterNeeds(save, c));
      D['c' + c] = det(esc(ch.name.toUpperCase()), sub, open ? '' : `<p>${ic('lock')} ${esc(chapterNeeds(save, c))}</p>`);
      return `<section class="chapter${open ? '' : ' locked'}" data-chapter="${c}"${c === on ? '' : ' hidden'}><div class="chead"><b>${esc(ch.name.toUpperCase())}</b><small>${sub}</small></div>${rows}</section>`;
    }).join('');
    const tally = missionTally(save, CAREER.length);
    const tabs = tabsHtml(CHAPTERS.map((ch, c) => [String(c), (chapterOpen(save, c) ? '' : ic('lock')) + esc(ch.name.toUpperCase())]), String(on), 'career-tab');
    show('career', `${coins(save)}<aside class="side">${head('title', t('ti.CAREER'), `${careerStars(save)}/${CAREER.length * 3} &#9733; &middot; ${t('ti.missions', { n: tally, of: CAREER.length * 3 })}`)}${tabs}<div class="list">${chapters}</div></aside><section class="detail"></section>${legend([L_SELECT, L_TABS('CHAPTER'), L_BACK])}`, D, def || 'c' + on);
  }

  /* the upgrades of an owned car: a row per stat, its steps as pips and
     the price of the next step */
  function upgrades(save, id) {
    const lv = upgradeLevels(save.cars[id].up), P = LOOP.UPGRADE_PRICES;
    return '<div class="ups">' + UPGRADE_STATS.map(k => {
      const n = lv[k], price = P[n], pips = P.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      const can = price !== undefined && save.coins >= price;
      return `<button type="button" class="up" data-action="upgrade" data-arg="${k}" ${can ? '' : 'disabled'}><b>${UPGRADE_NAMES[k]}</b><span class="pips">${pips}</span><small>${price === undefined ? t('gr.full') : '<span class="coin">&#9679;</span> ' + fmt(price)}</small></button>`;
    }).join('') + '</div>';
  }
  /* a car's numbers, as bars against the roster's best, with its upgrades: power, top speed and weight */
  function numbers(id, up) {
    const of = (c, u) => { const tn = carTune(c, u); return tn ? tn.VEHICLE : TUNE.VEHICLE; };
    const v = of(id, up), all = ROSTER.map(c => of(c.id, null)).concat([v]);
    const bar = (label, k, shown) => { const hi = Math.max(...all.map(x => x[k])), lo = Math.min(...all.map(x => x[k])) * 0.8, f = (v[k] - lo) / Math.max(1e-6, hi - lo); return `<span class="num"><small>${label}</small><i style="--f:${Math.round(f * 100)}%"></i>${shown ? `<em>${shown}</em>` : ''}</span>`; };
    return `<div class="nums">${bar(t('gr.power'), 'ACCEL')}${bar(t('gr.top'), 'TOP_SPEED')}${bar(t('gr.weight'), 'MASS', t('gr.kg', { n: fmt(v.MASS) }))}</div>`;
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
  const TABS = ['cars', 'paint', 'wheels', 'glow', 'smoke', 'upgrades'].map(id => [id]);   // each tab's word in the language's table (src/i18n/en.js 'gr.tab.*')
  const tabWords = () => TABS.map(([id]) => [id, t('gr.tab.' + id)]);
  const hexOf = n => '#' + n.toString(16).padStart(6, '0');
  const coin = n => '<span class="coin">&#9679;</span> ' + fmt(n);
  const needed = n => t('gr.needed', { n: fmt(n), one: n === 1 });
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
    const tabs = tabsHtml(tabWords(), tab, 'garage-tab');
    let pane = '', action = '';
    if (tab === 'cars') {
      pane = '<div class="cards">' + ROSTER.map(c => {
        const own = !!save.cars[c.id];
        return `<button type="button" class="card${c.id === sel ? ' sel' : ''}${own ? ' owned' : ''}" data-action="pick-car" data-arg="${c.id}">
        <span class="swatch" style="background:#${(PAINTS.find(p => p.id === (own ? save.cars[c.id].paint : c.paint)) || PAINTS[0]).hex.toString(16).padStart(6, '0')}"></span>
        <b>${esc(c.name)}</b><small>${own ? (save.car === c.id ? t('gr.chosen') : t('gr.owned')) : coin(c.price)}</small>${!own && save.coins >= c.price ? `<small class="can">${t('gr.BUY')}</small>` : ''}${!own && save.coins < c.price ? `<small class="need">${t('gr.more', { n: fmt(c.price - save.coins) })}</small>` : ''}</button>`;
      }).join('') + '</div>';
      if (!owned) action = `<button type="button" class="big primary" data-action="buy-car" data-arg="${sel}" ${save.coins >= car.price ? '' : 'disabled'}><b>${t('gr.BUY')}</b><small>${coin(car.price)}${save.coins >= car.price ? '' : ' &middot; ' + needed(car.price - save.coins)}</small></button>`;
      else if (!chosen) action = `<button type="button" class="big primary" data-action="choose-car" data-arg="${sel}"><b>${t('gr.DRIVETHIS')}</b></button>`;
      else if (g.next) action = `<button type="button" class="big lead" data-action="play-career" data-arg="${g.next.index}"><b>${t('rs.NEXTTRACK')}</b><small>${esc(g.next.name)}</small></button>`;   // the car is chosen: the next step is to drive it (the back arrow is the way to the title)
      else action = `<button type="button" class="big" data-action="title"><b>${t('gr.CHOSEN')}</b><small>${t('gr.backTitle')}</small></button>`;
    } else if (tab === 'paint') {
      const myPaint = owned ? mine.paint : car.paint, shown = pre.paint || myPaint;
      pane = '<div class="paints">' + PAINTS.map(p => {
        const free = p.id === car.paint || p.id === myPaint;
        return `<button type="button" class="paint${p.id === shown ? ' sel' : ''}${p.id === myPaint ? ' worn' : ''}" data-action="paint" data-arg="${p.id}" style="background:${hexOf(p.hex)}" aria-label="${esc(p.name)}">${p.id === myPaint ? '<small>&#10003;</small>' : free ? '' : '<small>' + LOOP.PAINT_PRICE + '</small>'}</button>`;
      }).join('') + '</div>';
      const p = PAINTS.find(q => q.id === shown) || PAINTS[0];
      if (!owned) action = notYours(car);
      else if (shown === myPaint) action = `<div class="note"><b>${esc(p.name.toUpperCase())}</b><small>${t('gr.onCar')}</small></div>`;
      else action = `<button type="button" class="big primary" data-action="buy-paint" data-arg="${p.id}" ${save.coins >= LOOP.PAINT_PRICE ? '' : 'disabled'}><b>${t('gr.paintIt', { name: esc(p.name.toUpperCase()) })}</b><small>${coin(LOOP.PAINT_PRICE)}${save.coins >= LOOP.PAINT_PRICE ? '' : ' &middot; ' + needed(LOOP.PAINT_PRICE - save.coins)}</small></button>`;
    } else if (KINDS.includes(tab)) {
      const shown = pre[tab] || worn[tab];
      pane = `<div class="items ${tab}">` + ITEMS[tab].map(it => {
        const have = owned && owns(mine, tab, it.id), on = worn[tab] === it.id && (owned || it.id === STANDARD[tab]), price = priceOf(tab, it.id);
        const state = on ? '<small class="st on">&#10003; ' + t('gr.WORN') + '</small>' : have ? '<small class="st">' + t('gr.OWNED') + '</small>' : it.id === STANDARD[tab] ? '<small class="st">' + t('gr.STANDARD') + '</small>' : `<small class="st price">${coin(price)}</small>${save.coins < price ? `<small class="need">${t('gr.more', { n: fmt(price - save.coins) })}</small>` : ''}`;
        return `<button type="button" class="item${it.id === shown ? ' sel' : ''}${on ? ' worn' : ''}${have ? ' owned' : ''}" data-action="look" data-arg="${tab}:${it.id}">${itemPic(tab, it, sel)}<b>${esc(it.name)}</b>${state}</button>`;
      }).join('') + '</div>';
      const it = ITEMS[tab].find(i => i.id === shown) || ITEMS[tab][0], price = priceOf(tab, it.id);
      if (!owned) action = notYours(car);
      else if (shown === worn[tab]) action = `<div class="note"><b>${esc(it.name.toUpperCase())}</b><small>${t('gr.onCar')}</small></div>`;
      else action = `<button type="button" class="big primary" data-action="buy-look" data-arg="${tab}:${it.id}" ${save.coins >= price ? '' : 'disabled'}><b>${t('gr.buyIt', { name: esc(it.name.toUpperCase()) })}</b><small>${coin(price)}${save.coins >= price ? '' : ' &middot; ' + needed(price - save.coins)}</small></button>`;
    } else {
      pane = owned ? upgrades(save, sel) : '<p class="hintline">' + t('gr.upOwn') + '</p>';
      action = owned ? '' : notYours(car);
    }
    const keep = el.querySelector('.garage .pane'), keepTab = keep ? keep.dataset.tab : null, keepTop = keep ? keep.scrollTop : 0;
    show('garage', `${coins(save)}${head('title', t('ti.GARAGE'))}
      <div class="stage"><small class="draghint">${t('gr.drag')}</small></div>
      ${tabs}
      <div class="who"><b>${esc(car.name.toUpperCase())}</b><small>${esc(car.character)}${owned ? '' : ' &middot; ' + coin(car.price)}</small>${tab === 'cars' || tab === 'upgrades' ? numbers(sel, mine && mine.up) : ''}</div>
      <div class="pane" data-tab="${tab}">${pane}</div>
      <div class="act">${action}</div>
      ${legend([L_SELECT, L_TABS('SECTION'), L_BACK])}`);
    if (keepTab === tab) { const now = el.querySelector('.garage .pane'); if (now) now.scrollTop = keepTop; }
  }
  /* a car not owned can be dressed to look at, and bought on the cars section */
  function notYours(car) { return `<button type="button" class="big" data-action="garage-tab" data-arg="cars"><b>${t('gr.notYours')}</b><small>${t('gr.buyToFit', { car: esc(car.name.toLowerCase()) })}</small></button>`; }

  /* THE TRACK LAB. L: { settings, seed, code, track, best, ghost, message,
     error, link }. The plan canvas is drawn by the host after show(),
     because it needs to be in the DOM to have a size: it is the Lab's
     detail, on the right; the settings are the panel's rows. */
  const LABELS = (name, v) => t('lab.' + name + '.' + v);   // each setting's word in the language's table (src/i18n/en.js 'lab.<field>.<value>')
  function seg(name, s, title) {
    const field = FIELDS.find(f => f[0] === name);
    return `<div class="segrow"><small>${title}</small><div class="seg">${field[2].map(v => `<button type="button" class="${s[name] === v ? 'on' : ''}" data-action="lab-set" data-arg="${name}=${v}">${LABELS(name, v)}</button>`).join('')}</div></div>`;
  }
  function toggle(name, s, title, offered) {
    return `<button type="button" class="tog${s[name] ? ' on' : ''}" data-action="lab-set" data-arg="${name}=${s[name] ? 'off' : 'on'}" ${offered === false ? 'disabled' : ''}><span class="sw"></span><b>${title}</b><small>${offered === false ? t('lab.needsLong') : s[name] ? t('ti.on') : t('ti.off')}</small></button>`;
  }
  function lab(save, L) {
    const s = L.settings, tk = L.track;
    const facts = tk ? `${t(tk.kind === 'circuit' ? 'lab.mLap' : 'u.m', { n: fmt(tk.length) })} &middot; ${t('lab.corners', { n: tk.corners.length })}${tk.corners.filter(c => c.bank > 0).length ? ' &middot; ' + t('lab.banked', { n: tk.corners.filter(c => c.bank > 0).length }) : ''}${tk.bridges && tk.bridges.length ? ' &middot; ' + t('lab.crossoverFact') : ''}${tk.fallback ? ' &middot; <em>' + t('lab.plain') + '</em>' : ''}` : '';
    show('lab', `${coins(save)}
      <aside class="side">${head('title', t('ti.LAB'))}
        <div class="coderow"><span class="codelabel">${t('lab.CODE')}</span><span class="code">${formatCode(L.code)}</span><button type="button" class="mini" data-action="lab-copy">${t('lab.COPY')}</button><button type="button" class="mini" data-action="lab-link">${t('lab.LINK')}</button></div>
        ${L.message ? `<p class="status${L.error ? ' bad' : ''}">${esc(L.message)}</p>` : ''}
        <div class="list labctl">
          ${seg('kind', s, t('lab.track'))}
          ${seg('length', s, t('lab.length'))}
          ${seg('style', s, t('lab.style'))}
          <div class="togs">${toggle('bank', s, t('lab.BANKED'))}${toggle('cross', s, t('lab.CROSSOVER'), crossoverOffered(s))}</div>
          ${seg('theme', s, t('lab.scenery'))}
          ${seg('time', s, t('lab.timeOfDay'))}
          <form class="coderow entry" data-action="lab-code"><input id="codeIn" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${t('lab.placeholder')}" maxlength="16" aria-label="${t('lab.codeAria')}"><button type="submit" class="mini" data-action="lab-code">${t('lab.GO')}</button></form>
        </div>
        <div class="row2">
          ${row({ action: 'lab-new', icon: 'new', label: t('lab.new') })}
          ${row({ action: 'lab-drive', cls: 'primary', icon: 'drive', label: t('lab.drive'), v: L.best ? t('ti.best', { n: fmt(L.best.best) }) + (L.ghost ? ' &middot; ' + t('lab.ghost') : '') : tk && tk.kind === 'circuit' ? t('kind.laps', { n: LOOP.LAPS }) : t('kind.sprint') })}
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
    const who = r.won ? t('rs.youWin') : t('rs.heWins', { name: esc(r.rival.name.toUpperCase()) });
    const top = Math.max(1, r.score, r.rival.total), bar = n => Math.max(2, Math.round(n / top * 100));
    const coinsN = FX_ON ? `<b class="coinsN" data-to="${Math.round(r.coins)}">+${fmt(r.coins)}</b>` : `<b>+${fmt(r.coins)}</b>`;
    /* the next rival (briefs/RIVALS-LADDER.md): offered when he is earned, else what still earns him; the rivals screen always */
    const N = r.next, goNext = !!(N && N.id && N.open);
    const nextLine = !N ? '' : N.last ? `<p class="unlock done">${r.won ? t('rs.ladderYours') : t('rs.lastRival')}</p>`
      : N.open ? (r.offer && !r.won ? `<p class="unlock done">${t('rs.nextEarned', { name: esc(N.name) })}</p>` : '')
      : `<p class="unlock nextr">${t('rs.nextNeeds', { name: esc(N.name) })} ${N.needs.map(n => `<span class="${n.done ? 'done' : ''}">${n.done ? '&#10003;' : '&#9675;'} ${esc(n.text)}</span>`).join(' ')}</p>`;
    /* THE NEXT STEP, one: a loss the garage can fix goes there; a win goes on to the next rival, else back into the career (the author, 14 November 2026: he had to go by MENU and CAREER); anything else is the race again. The rest are the small row under it, three at most */
    const C = r.career, T = r.tip, w = T && T.push ? 'garage' : r.won && goNext && !N.beaten ? 'rival' : r.won && C ? 'career' : r.won && goNext ? 'rival' : 'again';   // a rival already beaten comes after the career
    const ways = {
      again: { action: 'again', icon: 'again', label: t('rs.REMATCH'), sub: '' },
      rival: goNext && { action: 'battle', arg: N.id, icon: 'rivals', label: t('bd.RACE', { name: esc(N.name.toUpperCase()) }), short: esc(N.name.toUpperCase()), sub: N.beaten ? t('rs.nextBeaten') : t('rs.nextRival') },
      career: C && { action: 'play-career', arg: C.index, icon: 'career', label: t('rs.NEXTTRACK'), short: t('ti.CAREER'), sub: esc(C.name) },
      garage: T && { action: 'garage', icon: 'garage', label: t('ti.GARAGE'), sub: T.car === false ? '' : t('rs.fasterCar') },
      rivals: { action: 'rivals', icon: 'rivals', label: t('ti.RIVALS') },
    };
    const rest = ['again', 'garage', 'rival', 'career', 'rivals'].filter(k => k !== w && ways[k]).slice(0, 2);
    const P = r.parts || {}, Q = r.rivalParts || {}, gates = Math.max(0, (r.gates || 1) - 1);
    const trow = (label, x, y, hint) => `<tr><th>${label}${hint ? ` <small>${hint}</small>` : ''}</th><td>${x}</td><td>${y}</td></tr>`;
    const n = v => fmt(v || 0);
    const table = `<table class="race"><thead><tr><th></th><th class="you">${t('rs.YOU')}</th><th class="him">${esc(r.rival.name.toUpperCase())}</th></tr></thead><tbody>
      ${trow(t('rs.drift'), n(P.drift), n(Q.drift))}${trow(t('rs.clean'), n(P.clean), n(Q.clean))}${trow(t('rs.pace'), n(P.pace), n(Q.pace))}
      ${trow(t('rs.led'), n(P.leads) + ` <small>${r.leadGates || 0}/${gates}</small>`, n(Q.leads) + ` <small>${r.rivalGates || 0}/${gates}</small>`)}
      ${trow(t('rs.firstHome'), r.lineTo === 'player' ? '+' + n((P.line || 0) + (P.clear || 0)) + (P.clear ? ` <small>${t('rs.clear', { s: (P.clearS || 0).toFixed(1) })}</small>` : '') : '', r.lineTo === 'rival' ? '+' + n(Q.line) : '')}
      ${trow(t('rs.close'), n(P.close), '')}</tbody></table>`;
    show('results', `
      <div class="card battle${r.won ? ' won' : ' lost'}"><div class="rsview"></div>
        <section class="hero">
          <p class="runlabel">${esc(r.label)}</p><h2 class="who" style="--d:${[...who].reduce((n, c) => n + (c > '\u2e80' ? 1.5 : 1), 0)}">${who}</h2>
          <p class="margin">${r.won ? (r.margin ? t('rs.by', { n: fmt(r.margin) }) : t('rs.tie')) : t('rs.short', { n: fmt(-r.margin) })}<span class="trackname">${esc(r.name)} &middot; ${t('rs.mostWins')}</span></p>
          <div class="duel">
            <div class="side2 you"><span class="nm">${t('rs.YOU')}</span><span class="n">${fmt(r.score)}</span><i style="--w:${bar(r.score) / 100}"></i></div>
            <div class="side2 him"><span class="nm">${esc(r.rival.name.toUpperCase())}</span><span class="n">${fmt(r.rival.total)}</span><i style="--w:${bar(r.rival.total) / 100}"></i></div>
          </div>
          ${T ? `<p class="unlock tip">${esc(T.text)}</p>` : nextLine}
        </section>
        <section class="extras">${askHtml(r.ask)}${strip(coinsN + (r.prize ? `<small>${t('rs.firstWin', { n: fmt(r.prize) })}</small>` : ''))}${r.shop ? shopLine(r.shop) : ''}</section>
        ${acts(ways[w], rest.map(k => ways[k]))}
        ${sheet(`${table}
          <div class="facts"><span>${coinsN}<small>${t('rs.coins')}${r.prize ? `<span class="fw"> &middot; ${t('rs.firstWin', { n: fmt(r.prize) })}</span>` : ''}</small></span><span><b>${t('rs.secs', { s: r.seconds.toFixed(1) })}</b><small>${t('rs.race')}</small></span><span><b>${r.best2 !== undefined && r.best2 > -1e9 ? (r.best2 >= 0 ? '+' : '') + fmt(r.best2) : ''}</b><small>${t('rs.bestMargin')}</small></span></div>`)}
      </div>
      ${legend([L_SELECT, ['AGAIN', ['R'], []], ['MENU', ['ESC'], ['B']]])}`);
    fitResults();
  }

  /* THE PIECES OF BOTH RESULTS (23 December 2026, the author: "it's a
     cramped screen and the next tap the player should tap isn't obvious
     at all"). One job to an area: the finished car in the clear; how it
     went; at most three quiet lines of what else there is; and ONE solid
     button, the next step, always the same size in the same place, over a
     small row of the other ways on. The breakdown is behind DETAILS on a
     phone and beside it all on a desktop. */
  function acts(main, rest) {
    const attrs = o => `data-action="${o.action}"${o.arg !== undefined ? ` data-arg="${esc(o.arg)}"` : ''}`;
    return `<div class="acts"><button type="button" class="nxt primary" ${attrs(main)}>${ic(main.icon)}<span><b>${main.label}</b>${main.sub ? `<small>${main.sub}</small>` : ''}</span><i class="arr" aria-hidden="true"></i></button>
      <div class="row2">${[...rest, { action: 'title', icon: 'menu', label: t('rs.MENU') }].map(o => `<button type="button" class="sec" ${attrs(o)}${o.off ? ' disabled' : ''}>${ic(o.icon)}<b>${o.short || o.label}</b></button>`).join('')}</div></div>`;
  }
  /* what the run paid, and the way to its breakdown: one line, one button */
  const strip = (coins, more) => `<button type="button" class="strip" data-action="more" aria-expanded="false"><span class="pay"><span class="coin">&#9679;</span>${coins}</span>${more || ''}<span class="det">${t('rs.DETAILS')}${ic('next')}</span></button>`;
  const sheet = body => `<section class="detail"><header><h3>${t('rs.DETAILS')}</h3><span class="x"></span></header>${body}</section>`;
  /* DETAILS opened or closed on a phone; the X is there only while it is open, so a pad's B and ESC close it first (padnav.js goBack) */
  function more() {
    const c = el.querySelector('.results .card'), x = c && c.querySelector('.detail .x'); if (!x) return;
    const on = c.classList.toggle('more');
    x.innerHTML = on ? `<button type="button" class="back" data-action="more" aria-label="${t('aria.back')}">${ic('close')}</button>` : '';
    c.querySelector('.strip').setAttribute('aria-expanded', String(on));
  }
  /* THE ONE QUESTION (30 December 2026, by the author's word; src/feedback/): on the results now and then, "What would you change?" with its answers to tap and an X to skip it, both one tap; after an answer, where the site takes them, a box for a few words. The answers stand where there is room for them, over the coins and away from the next step; on a short screen it is one line that opens them over the score (fitResults).
     After Steering, one more tap first: what about it (1 January 2027; feedback/rules.js REASONS), in the answers' own place and size.
     A: { s: 'ask' | 'why' | 'words' | 'done' | 'gone', answers, reasons: that answer's or null, max, a: the answer given, 'steering' or 'steering.slow', open: opened from its one line, wrote, draft } (feedback/ask.js) */
  function askHtml(A) {
    if (!A || A.s === 'gone') return '';
    if (A.s === 'done') return `<section class="ask said"><p>${t(A.wrote ? 'ask.helped' : 'ask.thanks')}</p></section>`;
    const w = A.s === 'words', y = A.s === 'why', [a, r] = String(A.a || '').split('.'), q = t(w && r && r !== 'other' ? 'ask.more' : w || y ? 'ask.m.' + a : 'ask.q');
    const chip = (action, arg, label) => `<button type="button" class="ans" data-action="${action}" data-arg="${arg}">${label}</button>`;
    return `<section class="ask${w ? ' words' : ''}${y ? ' why' : ''}${A.open ? ' opened' : ''}" role="group" aria-label="${q}"><header><b class="askq">${q}</b>${w ? '' : `<button type="button" class="askgo" data-action="say-open"><b>${q}</b>${ic('next')}</button>`}<button type="button" class="askx" data-action="say-skip" aria-label="${t('ask.skipAria')}">${ic('close')}</button></header>
      ${w ? `<form class="askform" data-action="say-send"><textarea id="sayIn" rows="2" maxlength="${A.max}" enterkeyhint="send" autocomplete="off" spellcheck="false" placeholder="${t('ask.hint')}" aria-label="${q}">${esc(A.draft || '')}</textarea><button type="submit" class="mini" data-action="say-send">${t('ask.SEND')}</button></form><small class="asknote">${t('ask.note')}</small>`
        : `<div class="answers">${y ? A.reasons.map(x => chip('say-why', x, t('ask.w.' + x))).join('') : A.answers.map(x => chip('say', x, t('ask.a.' + x))).join('')}</div>`}</section>`;
  }
  /* the question as it now stands, in its place: nothing else is drawn again. By keys the box takes the typing at once; a touch screen's keyboard waits to be asked for */
  function askCard(A) {
    const c = el.querySelector('.results .card'), d = c && c.querySelector('.ask'); if (!d) return;
    const html = askHtml(A); if (html) d.outerHTML = html; else d.remove();
    fitResults();
    const f = c.querySelector('.ask textarea'); if (f && el.dataset.dev === 'keys') f.focus({ preventScroll: true });
  }
  el.addEventListener('keydown', e => {
    if (e.target.tagName !== 'TEXTAREA' || e.isComposing || e.keyCode === 229) return;   // ENTER that picks a Chinese word is the keyboard's own
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) onAction('say-send', e.target.value); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.blur(); }
  });
  /* the stars as a road to the next one: a piece of bar to each, filled as far as the score got, the star and its points at its end */
  const starRoad = (score, targets, n) => `<div class="road stars">${targets.map((g, i) => { const from = i ? targets[i - 1] : 0, k = Math.max(0, Math.min(1, (score - from) / Math.max(1, g - from))); return `<span class="leg${i < n ? ' on' : ''}" style="--w:${k.toFixed(3)};--i:${i}"><i></i><b class="${i < n ? 'on' : 'off'}">&#9733;</b><small>${fmt(g)}</small></span>`; }).join('')}</div>`;

  /* THE WAY TO THE GARAGE (briefs/FIRST-MINUTE.md priority 2, ?first=2):
     what the coins already buy, shown with its colour and price, one
     press from the garage where it is on the car and BUY is the button.
     s: { kind, item, name, price, hex } (main.js shopPick); kind 'car' is the
     next car up the ladder, opened in the garage's Cars with BUY on it */
  function shopLine(s) {
    const sw = s.hex === null || s.hex === undefined ? ic('garage') : `<span class="sw" style="--c:${hexOf(s.hex)}"></span>`;
    return `<button type="button" class="tile shopgo" data-action="shop" data-arg="${esc(s.kind)}:${esc(s.item)}">${sw}<span class="what"><b>${esc(s.name.toUpperCase())}</b><small>${s.kind === 'car' ? t('rs.fasterCar') + ' &middot; ' : ''}<span class="fw">${t('rs.buyNow')} &middot; </span><span class="nw">${coin(s.price)}</span></small></span>${ic('next')}</button>`;
  }
  /* THE RESULTS of a run: see THE PIECES above.
     r: { score, best, stars, targets, coins, improved, mode, name, label, seconds, nextIndex, nextFresh, unlock, note, laps, kind, missions, code, shop } */
  function results(r) {
    if (r.ask) { const f = el.querySelector('#sayIn'); if (f) r.ask.draft = f.value; }   // the same results drawn again: what was being typed stays
    if (r.battle) return battleResults(r);
    const coinsN = FX_ON ? `<b class="coinsN" data-to="${Math.round(r.coins)}">+${fmt(r.coins)}</b>` : `<b>+${fmt(r.coins)}</b>`;
    const hasNext = r.nextIndex !== null && r.nextIndex !== undefined, top = r.stars >= r.targets.length;
    /* THE NEXT STEP, one: a star won goes on, to a track that has none yet, or from three stars to whatever is next; otherwise it is this one again, and the button says how far short it was */
    const go = hasNext && r.stars > 0 && (r.nextFresh || top || !!(r.unlock && r.unlock.done));
    const again = { action: 'again', icon: 'again', label: t('rs.GOAGAIN'), sub: top ? t('rs.beatBest') : esc(againLine(r.score, r.targets)) };
    const next = hasNext && { action: 'play-career', arg: r.nextIndex, icon: 'next', label: t('rs.NEXTTRACK'), short: t('rs.NEXT'), sub: esc(CAREER[r.nextIndex].name) + (r.unlock && r.unlock.done ? ' &middot; ' + t('rs.justOpen') : '') };
    const lab = r.code && { action: 'lab', icon: 'lab', label: t('rs.LAB') };
    /* a track that just opened is said by the button that drives it; a new chapter, or what opens the next track, is said here */
    const U = r.unlock, news = U && (!U.done || U.chapter || !go) ? `<p class="unlock${U.done ? ' done' : ''}">${esc(U.text)}</p>` : '';
    const M = r.missions, tally = M ? `<span class="ms${M.some(m => m.fresh) ? ' fresh' : ''}">&#10003; ${t('ti.missions', { n: M.filter(m => m.done).length, of: M.length })}</span>` : '';
    const rival = r.offer ? `<button type="button" class="tile rivalgo" data-action="battle" data-arg="${esc(r.offer.id)}">${ic('rivals')}<span class="what"><b>${t('bd.RACE', { name: esc(r.offer.name.toUpperCase()) })}</b><small>${r.offer.fresh ? t('rs.raceHimNew') : t('rs.raceHim')}</small></span>${ic('next')}</button>` : '';
    const shop = r.shop ? shopLine(r.shop) : '';
    show('results', `
      <div class="card run"><div class="rsview"></div>
        <section class="hero">
          ${r.label ? `<p class="runlabel">${esc(r.label)}</p>` : ''}<h2>${esc(r.name)}</h2>
          <div class="score"><span class="n" style="--d:${fmt(r.score).length}">${fmt(r.score)}</span><span class="l">${r.improved ? `<em>${t('rs.newBest')}</em>` : ''}<span>${t('rs.points')}</span></span></div>
          ${starRoad(r.score, r.targets, r.stars)}
          ${go && !top ? `<p class="need">${esc(againLine(r.score, r.targets))}</p>` : ''}${news}
        </section>
        <section class="extras">${askHtml(r.ask)}
          ${strip(coinsN, tally)}
          ${r.board && r.board.state !== 'none' ? `<div class="bdline">${boardStrip(r.board)}</div>` : ''}
          ${r.code ? `<div class="coderow"><span class="codelabel">${t('lab.CODE')}</span><span class="code">${formatCode(r.code)}</span><button type="button" class="mini" data-action="lab-copy">${t('lab.COPY')}</button><button type="button" class="mini" data-action="lab-link">${t('lab.LINK')}</button></div>${r.message ? `<p class="status">${esc(r.message)}</p>` : ''}` : ''}
          ${r.offer && r.offer.fresh ? rival + shop : shop + rival}
        </section>
        ${acts(go ? next : again, (go ? [again] : [next]).concat(lab).filter(Boolean))}
        ${sheet(`${r.parts ? `<div class="parts"><span><b>${fmt(r.parts.drift)}</b><small>${t('rs.driftL')}</small></span><span><b>${fmt(r.parts.clean)}</b><small>${t('rs.cleanL')}${r.cleanSectors ? ' ' + t('rs.sectors', { s: String(r.cleanSectors).replace(/^(\d+) of (\d+)$/, (m, a, b) => t('u.nOf', { n: a, of: b })) }) : ''}</small></span><span><b>${fmt(r.parts.pace)}</b><small>${t('rs.paceL')}</small></span></div>` : ''}
          <div class="facts"><span><b>${fmt(r.best)}</b><small>${t('rs.bestChain')}</small></span><span><b>${t('rs.secs', { s: r.seconds.toFixed(1) })}</b><small>${t('rs.run')}</small></span><span>${coinsN}<small>${t('rs.coins')}${r.newStars ? ' &middot; ' + t('rs.newStars', { n: r.newStars }) : ''}</small></span></div>
          ${M ? `<div class="missions">${M.map(m => `<span class="${m.done ? 'done' : ''}${m.fresh ? ' fresh' : ''}">${m.done ? '&#10003;' : '&#9671;'} ${esc(m.text)}${m.fresh ? ' <b>+' + m.coins + '</b>' : ''}</span>`).join('')}</div>` : ''}
          ${r.note ? `<p class="chapnote">${esc(r.note.text)}</p>` : ''}`)}
      </div>
      ${legend([L_SELECT, ['AGAIN', ['R'], []], ['MENU', ['ESC'], ['B']]])}`);
    fitResults();
  }

  /* THE LEADERBOARDS (round 3, 23 December 2026; src/board/). On the
     results: where the run stands, the run just above it to race, and
     SHARE; the raced run's own line first. Filled in when the Worker
     answers, in the space kept for it, so nothing moves. b: { b, state
     (wait, ok, off, none), data, duel { name, by }, busy, gone, said } */
  function boardStrip(b) {
    const D = b.data, me = D && D.me, up = D && D.above;
    const duel = b.duel ? `<p class="duelres${b.duel.by >= 0 ? ' won' : ''}">${b.duel.by > 0 ? t('bd.beat', { name: esc(b.duel.name), n: fmt(b.duel.by) }) : b.duel.by === 0 ? t('bd.tied', { name: esc(b.duel.name) }) : t('bd.short', { name: esc(b.duel.name), n: fmt(-b.duel.by) })}</p>` : '';
    const ok = b.state === 'ok', where = b.state === 'wait' ? t('bd.posting') : b.state === 'off' ? t('bd.notPosted') : !ok ? t('bd.noNet') : me ? '' : D.full ? t('bd.notTop', { n: D.total }) : t('bd.see');
    const go = `<button type="button" class="tile bdgo" data-action="board" data-arg="${esc(b.b)}">${ic('board')}<span class="what">${where ? `<small>${where}</small>` : `<b>${t('bd.place', { n: me.rank })}</b> <small>${t('bd.of', { of: D.total })}</small>`}</span></button>`;
    const chase = up ? `<button type="button" class="tile bdrace" data-action="duel" data-arg="${esc(up.id)}"><span class="what"><b>${b.said ? esc(b.said) : b.busy ? t('bd.fetching') : b.gone ? t('bd.gone') : t('bd.RACEW')}</b><small>${esc(up.name)} &middot; ${fmt(up.score)}</small></span></button>` : b.said ? `<span class="tile"><span class="what"><small>${esc(b.said)}</small></span></span>` : '';
    const share = me ? `<button type="button" class="tile bdshare" data-action="share" aria-label="${t('sh.SHARE')}">${ic('share')}</button>` : '';
    return duel + `<div class="bdrow3">${go}${chase}${share}</div>`;
  }
  function boardLine(b) { const d = el.querySelector('.results .bdline'); if (d) { if (b.state === 'none') d.remove(); else d.innerHTML = boardStrip(b); fitResults(); } }   // no answer: no line, rather than one that says so
  /* THE RESULTS ALWAYS FIT, and leave the car its room: where a short screen cannot hold it all, what matters least goes first, one line at a time. The next step, the row under it, the score and the stars always stay */
  const SPARE = ['.runlabel', '.trackname', '.unlock:not(.done)', '.need', '.hero h2:not(.who)', '.duelres', '.unlock', '.bdline'];
  const ROOM = 0.24, ROOM_ASK = [0.205, 0.24], ROOM_TWO = [0.32, 0.5];   // the part of an screen's height kept clear for the car, and for a rival and the garage both to be offered, upright and on its side (the second goes first: a rival just earned stands before what the coins buy, that before a rival waiting); and, that once, for the question with its answers out
  /* the question's own way: its answers stand where these lines alone can make the room, less pressing than it is this once; where they cannot, it is one line. The box for words is never one line: it opens over the score, as the answers do from theirs */
  const ASK_SPARE = ['.bdline', '.runlabel', '.trackname', '.unlock:not(.done)', '.need'];
  function fitResults() {
    const c = el.querySelector('.results .card'); if (!c) return;
    const lines = qs => qs.flatMap(q => [...c.querySelectorAll(q)]), cards = lines(['.shopgo, .rivalgo']).reverse(), all = cards.concat(lines(SPARE)), ask = c.querySelector('.ask');
    const hero = c.querySelector('.hero'), ex = c.querySelector('.extras'), foot = c.querySelector('.acts'), det = c.querySelector('.detail'), up = innerHeight > innerWidth;
    const box = e => e.getBoundingClientRect(), hide = e => e.style.setProperty('display', 'none', 'important'), phone = () => !!c.querySelector('.strip').offsetParent;
    const over = part => up ? Math.max(0, innerHeight * part - box(hero).top, box(foot).bottom - innerHeight) : Math.max(0, box(hero).bottom + 6 - box(foot).top, box(foot).bottom - innerHeight) + (c.classList.contains('asking') ? 0 : phone() ? Math.max(0, innerHeight * part - box(ex).top) : ask && det ? Math.max(0, 8 - box(det).top) : 0);   // a desktop's lines stand beside the car, not under it
    /* one line at a time from the list, until it fits: what is still over */
    const fit = (list, room) => {
      for (const e of all) e.style.removeProperty('display');
      if (cards.length > 1 && over(ROOM_TWO[up ? 0 : 1]) >= 1) hide(cards[0]);
      let was = over(room);
      for (const e of list) { if (was < 1) break; if (e.style.display === 'none') continue; hide(e); const now = over(room); if (now < was) was = now; else e.style.removeProperty('display'); }
      return was;
    };
    c.classList.remove('asking'); if (ask) ask.classList.remove('slim');
    const said = !!ask && ask.classList.contains('said'), narrow = () => lines(['.ans']).some(b => b.scrollWidth > b.clientWidth);   // four across is too many for a word of this language here
    if (!ask || (said ? fit(all, ROOM) : fit(cards.concat(lines(ASK_SPARE)), ROOM_ASK[up ? 0 : 1])) >= 1 || narrow()) {
      if (ask && ['words', 'why', 'opened'].some(x => ask.classList.contains(x))) c.classList.add('asking'); else if (ask && !said) ask.classList.add('slim');
      fit(all, ROOM);
    }
    const x = ask && ask.querySelector('.askx'); if (x) x.classList.toggle('back', c.classList.contains('asking'));   // over the score, ESC and a pad's B shut it before they leave for the menu
    room = null;
  }
  addEventListener('resize', () => { if (current === 'results') fitResults(); });
  /* the clear part of the screen, for the camera to put the car in (main.js): [cx, cy, w, h] in px, measured once a layout */
  let room = null;
  function clearRoom() { if (current !== 'results') return null; if (!room) { const v = el.querySelector('.rsview'); if (!v) return null; const q = v.getBoundingClientRect(); room = [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; } return room; }
  /* The board: TODAY or a career track, DRIVE, then the best runs, each a
     button that races it, and the player's own under them when it is not
     among them. B: { b, data, msg, posting, today } */
  function board(save, B) {
    const today = B.b === B.today, i = today ? -1 : +String(B.b).slice(2), D = B.data, tk = today ? null : CAREER[i];
    const Dt = { drive: det(today ? t('ti.DAILY') : esc(tk.name.toUpperCase()), today ? t('bd.todaySub') : t('bd.careerSub'), '<p>' + t('bd.p') + '</p>'), post: det(t('bd.POST'), B.posting ? t('ti.on') : t('ti.off'), '<p>' + t('bd.postP') + '</p>') };
    const line = (r, n, me) => { const id = 'b' + n; Dt[id] = det(esc(r.name), t('bd.pts', { n: fmt(r.score) }) + ' &middot; ' + esc(carById(r.car).name), '<p>' + (me ? t('bd.yoursP') : t('bd.raceP')) + '</p>');
      return `<button type="button" class="mi row bdr${me ? ' me' : ''}" data-action="duel" data-arg="${esc(r.id)}" data-d="${id}" aria-label="${esc(r.name)} ${fmt(r.score)}"><span class="n">${n}</span><span class="name"><b>${esc(r.name)}</b><small>${me ? t('bd.you') + ' &middot; ' : ''}${esc(carById(r.car).name)}</small></span><span class="col">${fmt(r.score)}</span></button>`; };
    const rows = !D ? `<p class="bdmsg">${t('bd.loading')}</p>` : !D.ok ? `<p class="bdmsg">${t('bd.noNet')}</p>` : !D.top.length ? `<p class="bdmsg">${t('bd.empty')}</p>` : D.top.map((r, k) => line(r, k + 1, r.me)).join('') + (D.me && D.me.rank > D.top.length ? line(D.me, D.me.rank, true) : '');
    const step = today ? '' : `<div class="bdstep"><button type="button" class="mini" data-action="board-step" data-arg="-1" aria-label="${t('bd.prevAria')}">${ic('back')}</button><b>${i - CHAPTERS.find(c => i >= c.from && i < c.to).from + 1} &middot; ${esc(tk.name)}</b><button type="button" class="mini nextb" data-action="board-step" data-arg="1" aria-label="${t('bd.nextAria')}">${ic('back')}</button></div>`;
    show('board', `${coins(save)}<aside class="side">${head('title', t('bd.TITLE'), D && D.ok && D.me ? t('bd.rank', { n: D.me.rank, of: D.total }) : D && D.ok && D.total ? t(D.total === 1 ? 'bd.run1' : 'bd.runs', { n: D.total }) : '')}${tabsHtml([['today', t('bd.TODAY')], ['career', t('ti.CAREER')]], today ? 'today' : 'career', 'board-tab')}${step}
      ${B.msg ? `<p class="bdmsg say">${esc(B.msg)}</p>` : ''}
      <div class="list">${row({ action: 'board-drive', d: 'drive', cls: 'primary', icon: 'drive', label: today ? t('bd.driveToday') : t('bd.driveTrack') })}${rows}${row({ action: 'board-post', d: 'post', cls: 'bdpost', icon: 'share', label: t('bd.post'), v: B.posting ? t('ti.on') : t('ti.off') })}</div></aside><section class="detail"></section>${legend([L_SELECT, L_TABS('SECTION'), L_BACK])}`, Dt, 'drive');
  }
  /* a link to somebody's run opened: who, how much, on what, and RACE */
  function challenge(run) {
    const career = String(run.board).startsWith('c:'), name = career ? CAREER[+run.board.slice(2)].name : t('bd.todayName');
    show('challenge', `<aside class="side">${head('title', t('bd.CHALLENGE'))}
      <p class="chwho"><b>${esc(run.name)}</b> ${t('bd.challenges')}</p><p class="chn">${fmt(run.score)}</p><p class="chsub">${t('bd.chOn', { track: esc(name) })} &middot; ${esc(carById(run.car).name)}</p>
      <div class="list">${row({ action: 'challenge', cls: 'primary', icon: 'rivals', label: t('bd.raceIt') })}${row({ action: 'title', icon: 'menu', label: t('bd.notNow') })}</div></aside>${legend([L_SELECT, L_BACK])}`);
  }

  /* RACING ANOTHER PERSON (briefs/VERSUS.md; versus/mode.js card says what is on it): the menu, the wait, a friend's challenge, a link that is gone. One solid next step on each, or none while there is nothing to do but wait a moment */
  const chips = list => `<div class="chips">${list.map(n => `<button type="button" class="chip" data-action="vs-react" data-arg="${n}">${t('react.' + n)}</button>`).join('')}</div>`;
  /* THE TRACK, chosen (25 December 2026): its shape from above, its name and laps, and a way each side through the set. T: { name, laps, n, of, gates [x, z] } */
  function outline(gates) {
    const xs = gates.map(g => g[0]), zs = gates.map(g => g[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), k = Math.min(56 / (Math.max(...xs) - x0), 36 / (Math.max(...zs) - z0)), w = (Math.max(...xs) - x0) * k, h = (Math.max(...zs) - z0) * k;
    const P = gates.map(g => [(64 - w) / 2 + (g[0] - x0) * k, (44 - h) / 2 + (g[1] - z0) * k]), f = v => v.toFixed(1), mid = i => { const a = P[i % P.length], b = P[(i + 1) % P.length]; return f((a[0] + b[0]) / 2) + ' ' + f((a[1] + b[1]) / 2); };
    return `<svg class="vmap" viewBox="0 0 64 44" aria-hidden="true"><path d="M${mid(0)}${P.map((p, i) => { const q = P[(i + 1) % P.length]; return 'Q' + f(q[0]) + ' ' + f(q[1]) + ' ' + mid(i + 1); }).join('')}Z"/><circle cx="${f(P[0][0])}" cy="${f(P[0][1])}" r="3"/></svg>`;   // the dot: the line
  }
  const stepper = T => `<div class="vstep" role="group" aria-label="${t('vs.track')}"><button type="button" class="mini" data-action="vs-track" data-arg="-1" aria-label="${t('bd.prevAria')}">${ic('back')}</button><span class="vt" aria-live="polite">${outline(T.gates)}<span><b>${esc(T.name)}</b><small>${T.laps}</small></span></span><button type="button" class="mini nextb" data-action="vs-track" data-arg="1" aria-label="${t('bd.nextAria')}">${ic('back')}</button></div>`;
  function versus(c) {
    const was = el.querySelector('.versus .padfocus'), keep = was && was.dataset.action, side = was && was.dataset.arg;
    show('versus', `<aside class="side ${c.name}">${head(c.back, c.title, c.tally ? esc(c.tally) : '')}
      <div class="vsleft"><div class="vstext">${c.who ? `<p class="vswho">${esc(c.who)}</p>` : ''}${c.sub ? `<p class="vssub">${esc(c.sub)}</p>` : ''}
      ${c.lines.filter(Boolean).map((l, i) => `<p class="vsl${i ? ' more' : ''}">${esc(l)}</p>`).join('')}
      ${c.link ? `<p class="vslink">${esc(c.link)}</p>` : ''}</div>${c.step ? stepper(c.step) : ''}</div>
      <div class="list">${c.rows.map(r => row(r)).join('')}</div>${c.chips ? chips(c.chips) : ''}</aside>${legend([L_SELECT, L_BACK])}`);
    if (keep) { const b = el.querySelector(`.versus [data-action="${keep}"]${side ? `[data-arg="${side}"]` : ''}`); if (b) b.classList.add('padfocus'); }
  }
  /* the results' next step is on another track: its name alone changes, under the thumb that changed it */
  function versusNext(track) { const s = el.querySelector('.versusr .nxt small'); if (!s) return; s.textContent = t('vs.onTrack', { track }); s.classList.remove('said'); void s.offsetWidth; s.classList.add('said'); }
  /* a race's time: seconds to the hundredth, as a stopwatch says it, or to the thousandth where a hundredth would not tell the two apart */
  const secs = (ms, fine) => { const n = fine ? ms / 1000 : Math.floor(ms / 10) / 100, m = Math.floor(n / 60); return m ? m + ':' + (n - m * 60).toFixed(fine ? 3 : 2).padStart(fine ? 6 : 5, '0') : n.toFixed(fine ? 3 : 2); };
  /* its results: who won, both times, the margin, the coins and the race again. r: versus/mode.js result() */
  function versusResults(r) {
    const N = esc(r.name.toUpperCase()), who = r.wait ? t('vs.checking') : r.off ? t('vs.OFF') : r.tie ? t('vs.DEADHEAT') : r.won ? t('rs.youWin') : t('rs.heWins', { name: N });
    const d = r.margin === null ? '' : t('rs.secs', { s: (r.margin / 1000).toFixed(r.photo ? 3 : 2) });
    const how = r.wait ? t(r.reaching ? 'vs.reaching' : 'vs.checkingP') : r.off ? t('vs.offP') : r.meLeft ? t('vs.youLeft') : r.tie ? t('vs.tieP') : r.gone && r.won ? t('vs.gaveUp', { name: esc(r.name) }) : r.photo ? t(r.won ? 'vs.photoWon' : 'vs.photoLost', { s: d }) : r.margin !== null ? t(r.won ? 'vs.byWon' : 'vs.byLost', { s: d }) : r.driving ? t('vs.stillOn', { name: esc(r.name) }) : r.late ? t('vs.neverHome', { name: esc(r.name) }) : r.meLate ? t('vs.tooLate') : '';
    const time = (ms, no) => ms === null || ms === undefined ? no : t('rs.secs', { s: secs(ms, r.photo || (r.margin !== null && r.margin < 10)) });
    const mark = r.recorded ? `<small>${t('vs.recorded')}</small>` : r.rival ? `<small>${t('vs.rival')}</small>` : '';
    const mine = `<div class="side2 you${r.won ? ' first' : ''}"><span class="nm">${t('rs.YOU')}</span><span class="n">${time(r.mine, t('vs.dnf'))}</span></div>`, his = `<div class="side2 him${r.won === false ? ' first' : ''}"><span class="nm">${N}${mark}</span><span class="n">${time(r.theirs, r.wait ? '...' : r.driving ? t('vs.driving') : t('vs.dnf'))}</span></div>`;
    const coinsN = FX_ON ? `<b class="coinsN" data-to="${Math.round(r.coins)}">+${fmt(r.coins)}</b>` : `<b>+${fmt(r.coins)}</b>`;
    /* THE NEXT STEP, one: the race again while the other is there to have it; otherwise somebody else */
    const live = r.kind === 'live', again = r.asked ? { action: 'none', icon: 'again', label: t('vs.WAITING'), sub: t('vs.waitFor', { name: esc(r.name) }), cls: 'asked' } : { action: 'vs-again', icon: 'again', label: t('rs.REMATCH'), sub: r.away ? t('vs.awayBefore', { name: esc(r.name) }) : r.theyAsk ? t('vs.wantsOn', { name: esc(r.name), track: esc(r.next) }) : t('vs.onTrack', { track: esc(r.next) }), want: !!r.theyAsk && !r.away };
    const other = { action: 'vs-quick', icon: 'versus', label: t(live ? 'vs.QUICK' : 'vs.NEXTOPP'), short: t('vs.QUICKS'), sub: live && !r.off && !r.moved ? t('vs.hasGone', { name: esc(r.name) }) : t('vs.onTrack', { track: esc(r.next) }) };
    const friend = { action: 'vs-friend', icon: 'share', label: t('vs.FRIEND') };
    /* what the coins are for: a loser who slid can be paid more than a winner who did not, and it looked like a mistake */
    const slid = r.coins - r.bonus, paid = r.bonus ? (slid > 0 ? t('vs.drifts', { n: fmt(slid) }) + ' &middot; ' : '') + t('vs.bonus', { n: r.bonus }) : slid > 0 ? t('vs.forDrifting') : '';
    /* the track of the next one, a press at a time, until somebody has asked for it: then it is settled, and the button stays where it was, dead, so that a thumb on its way there does not land on the one that leaves the race */
    const track = [{ action: 'vs-track', arg: 1, icon: 'track', label: t('vs.TRACK'), off: live && r.can && (r.asked || r.theyAsk) }];
    const main = live && r.can ? again : other, rest = track.concat(r.stars === 0 ? [{ action: 'first', icon: 'career', label: t('vs.CAREER') }] : live && r.can ? [{ ...other, sub: '' }] : [friend]);
    show('results', `
      <div class="card battle versusr${r.wait || r.off || r.tie ? ' even' : r.won ? ' won' : ' lost'}"><div class="rsview"></div>
        <section class="hero">
          <p class="runlabel">${esc(r.track)} &middot; ${t('kind.laps', { n: r.laps })}</p><h2 class="who" style="--d:${[...who].reduce((n, c) => n + (c > '\u2e80' ? 1.5 : 1), 0)}">${who}</h2>
          ${how ? `<p class="margin">${how}</p>` : ''}
          <div class="duel">${r.won === false ? his + mine : mine + his}</div>
          ${r.improved ? `<p class="unlock done">${t('vs.best')}</p>` : ''}
        </section>
        <section class="extras"><p class="strip plain"><span class="pay"><span class="coin">&#9679;</span>${coinsN}</span>${paid ? `<small>${paid}</small>` : ''}</p>${live && r.can ? chips(CHIPS_AFTER) : ''}</section>
        ${acts(main, rest)}
      </div>
      ${legend([L_SELECT, ['AGAIN', ['R'], []], ['MENU', ['ESC'], ['B']]])}`);
    { const b = el.querySelector('.nxt'); if (b && r.asked && main === again) { b.disabled = true; b.classList.add('asked'); } else if (b && main.want) b.classList.add('want'); }
    fitResults();
  }

  return { el, show, hide, title, career, rivals, park, garage, lab, results, askCard, clearRoom, board, boardLine, challenge, versus, versusResults, versusNext, how: src => hintLine(src === 'touch' ? null : { pro: false, source: src }), get current() { return current; } };
}

export { fmt };
