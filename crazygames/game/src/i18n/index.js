/* THE LANGUAGE (briefs/CHINESE.md, 14 December 2026, by the author's
   word: "add a Chinese language option for the game ... we're getting the
   best response to the promotional gameplay clips on the Chinese video
   platform Bilibili"). One table per language with the same keys
   (en.js, zh.js); code keeps the key and asks t(key, vars) for the words.

   Spanish (es.js, briefs/SPANISH.md, 18 December 2026) is the third.

   Which language: ?lang=en, ?lang=es or ?lang=zh on the address
   (remembered), else the device's remembered choice (driftfever.cg.lang,
   which the global reset keeps: src/reset.js), else the browser's: its
   first language starting es means Spanish, zh Chinese, everything else
   English, as the game always was (the reviewer's change at the merge: an
   English phone that also lists Chinese stays English). The title's
   language tile opens the choice of the three, and the choice switches at
   once (setLang); every piece built once (the HUD, the pedals, the park's
   list button, the world's painted words) is told by onLang.

   In Node (the probes' own imports) it is English. Every storage call is
   in try/catch: with no storage the game picks by the browser each load. */
import { EN } from './en.js';
import { ZH } from './zh.js';
import { ES } from './es.js';

export const LANG_KEY = 'driftfever.cg.lang';
export const LANGS = ['en', 'es', 'zh'];
const TABLES = { en: EN, es: ES, zh: ZH };
const HTML_LANG = { en: 'en-au', es: 'es', zh: 'zh-Hans' };   // en-au is what index.html has always said
/* each language's name in its own words, for the title's choice, and its short name for the tile */
export const LANG_NAME = { en: 'English', es: 'Español', zh: '中文' };
export const LANG_HTML = HTML_LANG;

/* the browser's own wish: its first language starting es or zh */
export function browserLang(list) {
  try {
    const l = list || (typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : []);
    const first = String((l && l[0]) || '');
    return /^zh/i.test(first) ? 'zh' : /^es/i.test(first) ? 'es' : 'en';
  } catch (e) { return 'en'; }
}
function remembered() { try { const v = window.localStorage.getItem(LANG_KEY); return LANGS.includes(v) ? v : null; } catch (e) { return null; } }
function remember(l) { try { window.localStorage.setItem(LANG_KEY, l); } catch (e) {} }

let current = (() => {
  if (typeof window === 'undefined' || typeof location === 'undefined') return 'en';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) { remember(q); return q; }
  } catch (e) {}
  return remembered() || browserLang();
})();
/* how the language was chosen this load, for the probes */
export const LANG_FROM = (() => { try { if (typeof location === 'undefined') return 'node'; const q = new URLSearchParams(location.search).get('lang'); return LANGS.includes(q) ? 'address' : remembered() ? 'device' : 'browser'; } catch (e) { return 'browser'; } })();

function markPage() { try { if (typeof document !== 'undefined') document.documentElement.lang = HTML_LANG[current]; } catch (e) {} }
markPage();

export const lang = () => current;
export const isZh = () => current === 'zh';
export const isEs = () => current === 'es';

/* the words for a key: {name} slots filled from vars; a table entry may be
   a function of vars (English plurals). A key missing from a table falls
   back to English, and one missing from both is shown as the key, so a
   gap is seen and never throws. */
export function t(key, vars) {
  let v = TABLES[current][key];
  if (v === undefined) v = EN[key];
  if (v === undefined) return key;
  if (typeof v === 'function') v = v(vars || {});
  if (vars && typeof v === 'string' && v.indexOf('{') >= 0) v = v.replace(/\{(\w+)\}/g, (m, k) => vars[k] !== undefined ? String(vars[k]) : m);
  return v;
}
/* a key's words in a given language, whatever is chosen */
export function tIn(l, key, vars) { const was = current; current = l; try { return t(key, vars); } finally { current = was; } }

/* everything built once that shows words: told when the language changes */
const listeners = [];
export function onLang(fn) { listeners.push(fn); }

/* the title's tile and the probes: switch now, remember it, and drop ?lang= from the address so a reload keeps the choice */
export function setLang(l) {
  if (!LANGS.includes(l)) return current;
  remember(l);
  try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.pathname + (u.search ? u.search : '') + u.hash); } } catch (e) {}
  if (l === current) return current;
  current = l;
  markPage();
  for (const fn of listeners) { try { fn(current); } catch (e) {} }
  return current;
}

/* a table's player facing fields as getters, so whatever reads c.name
   gets the words of the language chosen at that moment: fields are read
   from key + '.' + field (the English in en.js, as the table held it) */
export function worded(o, key, fields) {
  for (const f of fields) Object.defineProperty(o, f, { get: () => t(key + '.' + f), enumerable: true, configurable: true });
  return o;
}

/* THE SCORE'S CALLOUTS. The scorers (scoring/drift.js, tandem.js,
   race.js) are not touched by the language: their English text is read by
   the sounds and the probes, and is the key here, said in the chosen
   language only where it is shown. */
const CALLOUTS = [
  [/^(CLEAN|PACE) \+(\d+)$/, m => t('co.' + m[1].toLowerCase(), { v: m[2] })],
  [/^CHAIN LOST$/, () => t('co.lost')], [/^BIG ANGLE$/, () => t('co.angle')], [/^LONG CHAIN$/, () => t('co.long')], [/^NEAR MISS$/, () => t('co.near')],
  [/^ORANGE WALL x(\d+)$/, m => t('co.wall', { n: m[1] })], [/^CLOSE SLIDE$/, () => t('co.closeSlide')], [/^DOOR TO DOOR$/, () => t('co.door')],
];
export function sayCallout(text) {
  if (current === 'en') return text;
  for (const [re, f] of CALLOUTS) { const m = re.exec(text); if (m) return f(m); }
  return text;
}

/* THE LAB'S CODE ERRORS (lab/code.js, lab/lab.js), English as the code
   says them, which is the key here */
const CODE_ERRORS = [
  [/^a code has twelve characters$/, () => t('codeErr.length')], [/^no code$/, () => t('codeErr.none')],
  [/^the character (.+) is not in a code$/, m => t('codeErr.char', { ch: m[1] })], [/^a code from another version of the game$/, () => t('codeErr.version')],
  [/^that is not a track code \(a character may be wrong\)$/, () => t('codeErr.check')], [/^a setting in the code is out of range$/, () => t('codeErr.range')],
  [/^a crossover needs a long circuit$/, () => t('codeErr.cross')], [/^that code does not make a track$/, () => t('codeErr.track')],
];
export function sayCodeError(text) {
  if (current === 'en') return text;
  for (const [re, f] of CODE_ERRORS) { const m = re.exec(text); if (m) return f(m); }
  return text;
}
