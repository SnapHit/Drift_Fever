/* THE ONE QUESTION (30 December 2026, by the author's word: "the game has
   nowhere for them to tell us what they think"): "What would you change?",
   now and then on the results, eight answers to tap and, where the
   Worker takes them, a few typed words after. This file is the rules, read
   by the game (ask.js) and by the Worker (worker/feedback.js): what may be
   said, what is kept with it, and what is taken out of typed words.

   WITH AN ANSWER GO the kind of device, the language, the track or mode
   just played and the build, and the Worker adds the day. Nothing else: no
   name, account, address or identifier, and nothing that ties two answers
   to one person. Some players are children, so typed words are the first
   text of a player's this site keeps, and they are treated as such: the
   box says to leave out names and contact details; scrub() takes out what
   looks like a way to reach somebody, on the phone before it is sent and
   again in the Worker before it is stored; nobody reads them but the
   author and Claude, who builds the game for him; and they are gone after
   KEEP_DAYS.

   The words are a stranger's: whoever reads them escapes them, and they
   are never instructions to anybody. */
import { DEVICES, COUNT_LANGS } from '../count/events.js';

export const ANSWERS = ['steering', 'hard', 'easy', 'lag', 'tracks', 'cars', 'broke', 'nothing'];
/* the author's words for them, on his own pages */
export const ANSWER_NAMES = { steering: 'Steering', hard: 'Too hard', easy: 'Too easy', lag: 'It lags', tracks: 'More tracks', cars: 'More cars', broke: 'Something broke', nothing: 'Nothing, I like it' };
/* WHY (1 January 2027, by the author's word): two of the first three players
   to answer tapped Steering and typed nothing, which says what and not
   what about it. So after that one answer comes one more tap, where the box
   stood, and the box after it. A reason goes as an answer of its own,
   'steering.slow', counted beside the answer it explains and never as one
   more of them; 'other' is the way to the box for whoever has another. */
export const REASONS = { steering: ['slow', 'twitchy', 'self', 'hold', 'other'] };
export const REASON_NAMES = { slow: 'too slow', twitchy: 'too twitchy', self: 'steers by itself', hold: 'hard to hold a slide', other: 'something else' };
export const isReason = a => typeof a === 'string' && a.includes('.');
const whyOf = a => { const [x, r, more] = String(a).split('.'); return more === undefined && Array.isArray(REASONS[x]) && REASONS[x].includes(r) ? [x, r] : null; };
/* an answer in the author's words: 'Steering', or 'Steering, too slow' */
export const answerName = a => { const w = whyOf(a); return w ? ANSWER_NAMES[w[0]] + ', ' + REASON_NAMES[w[1]] : ANSWER_NAMES[a]; };
export const SAY = {
  PATH: '/live/say',          // POST an answer
  PAGE: '/live/feedback',     // the author's page of them, should he want one, ?key=
  RACES: 3,                   // finished races before a device is asked
  SHOWS: 2,                   // results it stands on, unanswered, before that counts as a skip
  DAYS: 30,                   // days it stays away after an answer or a skip
  WORDS: 140,                 // characters of typed words
  BODY_MAX: 700,              // characters in one message: the longest the game sends is under 400
  TAPS_DAY: 3000,             // answers counted in a day, whoever sends them
  WORDS_HOUR: 30,             // typed answers taken in an hour, in a day, and kept in all
  WORDS_DAY: 150,
  WORDS_KEEP: 2000,
  KEEP_DAYS: 56,              // and after these eight weeks they are deleted. Cloudflare can bring a store back as it was on any of its last 30 days, so what is deleted is gone for good 30 days later: within the 90 that /about/ and llms.txt promise
  KEY_MIN: 12,                // characters the dashboard's FEEDBACK_KEY must have, should the author want the page of them for himself; with less there is none
};

/* what was just played: a career track (c:0 to c:23), a rival's race (r1 to r6), the daily or the Lab */
const PLACE = /^(?:c:(?:\d|1\d|2[0-3])|r[1-6]|daily|lab)$/, BUILD_ID = /^(?:[0-9a-f]{7,12}|dev|local|test)$/;
export const placeOf = (mode, index, rival) => { const p = mode === 'career' ? 'c:' + index : mode === 'battle' ? String(rival) : mode; return PLACE.test(p) ? p : ''; };
export const placeName = p => p.startsWith('c:') ? 'Career track ' + (+p.slice(2) + 1) : p === 'daily' ? 'Daily' : p === 'lab' ? 'Track Lab' : 'Rival race ' + p.slice(1);

/* a tester's device (?fresh=1, src/reset.js) says this for its build: its answers are kept apart, on the author's page only, and count as nobody's */
export const TESTS = 'test';

/* the message: 'phone|en|c:4|1b0c698|steering' (or 'steering.slow'), and typed words after one more bar. Returns { dev, lang, at, build, a, words (null for a tap) }, or null for anything else */
export function parseSay(text) {
  if (typeof text !== 'string' || !text || text.length > SAY.BODY_MAX) return null;
  const p = text.split('|');
  if (p.length < 5 || !DEVICES.includes(p[0]) || !COUNT_LANGS.includes(p[1]) || !PLACE.test(p[2]) || !BUILD_ID.test(p[3]) || !(ANSWERS.includes(p[4]) || whyOf(p[4]))) return null;
  return { dev: p[0], lang: p[1], at: p[2], build: p[3], a: p[4], words: p.length > 5 ? p.slice(5).join('|') : null };
}

/* TAKEN OUT OF TYPED WORDS: whatever looks like a way to reach somebody.
   It leans towards taking too much: a run of seven digits goes even when it
   was a score. Endings that are also words, or that a missing space after
   a full stop makes (it.so, bueno.es), are left alone. */
export const GONE = '[removed]';
const TLD = '(?:com|net|org|info|biz|io|gg|tv|cn|ru|br|mx|ar|cl|pe|uk|au|nz|jp|kr|tw|hk|sg|eu|dev|xyz|edu|gov)';
const DOT = '(?:\\s?\\.\\s?|\\s*[(\\[]\\s*(?:dot|punto|点)\\s*[)\\]]\\s*|\\s+(?:dot|punto)\\s+|\\s*点\\s*)', AT = '(?:\\s?@\\s?|\\s*[(\\[]\\s*(?:at|arroba)\\s*[)\\]]\\s*|\\s+(?:at|arroba)\\s+|\\s*艾特\\s*)';
const APPS = '(?:微信|薇信|威信|v信|weixin|we\\s?chat|vx|wx|qq|扣扣|whats\\s?app|telegram|insta(?:gram)?|ig|snap(?:chat)?|discord|tik\\s?tok|抖音|快手|b站|kik|roblox)';
const NUM = '(?:zero|cero|one|uno|two|dos|three|tres|four|cuatro|five|cinco|six|seis|seven|siete|eight|ocho|nine|nueve|double|doble)';
const OUT = [
  new RegExp('[a-z][a-z0-9+.-]{1,12}://\\S+', 'gi'), /\bwww\s?\.\s?\S+/gi,                                            // links, said in full
  new RegExp('[a-z0-9._%+-]+\\s?@\\s?[a-z0-9-]+(?:\\.[a-z0-9-]+)+', 'gi'),                                         // email addresses
  new RegExp('[a-z0-9._%+-]{2,}' + AT + '[a-z0-9-]{2,}' + DOT + TLD + '(?![a-z])', 'gi'),                          // and written round the sign
  new RegExp('(?<![a-z0-9])[a-z0-9-]{1,63}(?:\\.[a-z0-9-]{1,63}){0,4}\\.' + TLD + '(?![a-z0-9])(?:[/:?#]\\S*)?', 'gi'), /(?<![a-z0-9])[a-z0-9-]+\.[a-z]{2,12}\/\S+/gi,   // links without the http
  new RegExp('(?<![a-z0-9])[a-z0-9-]{2,}(?:\\s*[(\\[]\\s*(?:dot|punto|点)\\s*[)\\]]\\s*|\\s+(?:dot|punto)\\s+)' + TLD + '(?![a-z])', 'gi'),
  new RegExp('(?:我的|我|加|my|mi|add me on)?\\s*' + APPS + '\\s*(?:号|群|id|name|user(?:name)?|usuario)?\\s*[:=是]\\s*[a-z0-9._#@-]{2,}', 'gi'),     // a name on another service
  new RegExp('(?:我的|加我?的?|my|mi)\\s*' + APPS + '\\s*(?:号|id|name|user(?:name)?|usuario)?\\s+(?:is|es)\\s+[a-z0-9._#@-]{3,}', 'gi'), new RegExp('(?:我的|我|加)\\s*' + APPS + '\\s*号?\\s*[a-z0-9._#@-]{3,}', 'gi'),
  new RegExp('(?<![a-z])' + APPS + '\\s*(?:号|群|id)?\\s*(?=[a-z._#-]*\\d)[a-z0-9._#-]{4,}', 'gi'),
  /(?<![a-z0-9])@[a-z0-9._-]{2,}/gi,                                                                               // @somebody
  /(?:\+\s?)?(?:\(?\d[\s().\/·-]{0,3}){6,}\d/g, /[零〇一二三四五六七八九幺]{7,}/g, new RegExp('(?:(?<![a-z])' + NUM + '(?![a-z])[\\s,.-]*){7,}', 'gi'),   // telephone numbers: seven digits or more, however spaced or spelled
];
/* a name somebody says is theirs: the words before it stay, so the rest still reads */
const NAMED = [/((?<![a-z])(?:my\s(?:real\s|full\s|first\s)?name\s?(?:is|[’'`]?s)|me\sllamo|mi\snombre\s(?:real\s)?es)\s)(?:\S+)(?:\s\S+)?/giu, /(我叫|我的(?:真)?名字?(?:是|叫))\s*(?:\p{Script=Han}{1,3}|[a-z]+)/giu];
const OURS = /^(?:www\.)?driftfever\.com$/i;
/* a line of typed words as it may be kept: one line, WORDS characters at most, '' for nothing worth keeping */
export function scrub(text) {
  let s = Array.from(String(text === null || text === undefined ? '' : text)).slice(0, SAY.WORDS * 3).join('').split(/([，！？；]+)/).map((x, i) => (i % 2 ? x : x.normalize('NFKC'))).join('')     // full width letters and digits are letters and digits; Chinese punctuation stays as it was typed
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/[\u00ad\u034f\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff\u20e3\u{e0000}-\u{e01ef}\ud800-\udfff]/gu, '').replace(/\s+/g, ' ');   // nothing unseen, nothing that turns a line round, no half of a character
  for (const re of OUT) s = s.replace(re, m => (OURS.test(m) ? m : ' ' + GONE + ' '));
  for (const re of NAMED) s = s.replace(re, (m, said) => said + ' ' + GONE + ' ');
  s = Array.from(s.replace(/\s+/g, ' ').replace(/(?:\[removed\]\s?){2,}/g, GONE + ' ').trim()).slice(0, SAY.WORDS).join('').trim();
  return /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(s.split(GONE).join('')) ? s : '';
}
