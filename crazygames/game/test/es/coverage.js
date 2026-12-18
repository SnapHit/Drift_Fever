/* THE SPANISH GAME, EVERY WORD (briefs/SPANISH.md, measure 1). The same
   walk as zh/coverage.js (zh/walk.js: every screen and state a player can
   reach, every row's detail, the prompts on every input, runs, races,
   results, the park and its live bar, the Home Screen card, the title's
   language choice) with ?lang=es and with ?lang=en, at 390x844 (an
   iPhone's Safari) and 1280x720 (a desktop with keys).
   Spanish is written in Latin letters, so a leftover cannot be found by
   its alphabet. A visible Spanish text is a finding when
     A. it is the very text the English walk showed in the same state and
        the same place, or
     B. it holds a word from the English word list (every word of en.js,
        less the words Spanish shares: es/keys.js SHARED),
   unless what is left once the allowlist is taken out has no two letters
   together. The allowlist is what stays (briefs/SPANISH.md "Stays as it
   is"): rival names, the live park's generated names and the probe's own
   made up players, GG, VS, km/h, Drift Fever, SnapHit, iPhone and Safari,
   a pad's RT, LT, LB and RB, the build label, room codes, the Lab's track
   codes, key caps (anything inside a <kbd>), the language choice's
   English and Español (each language in its own words), and the words
   that are the same in both (Pro, magenta, pts, kg).
   Known answer: the English walk read as if it were Spanish (judged by A
   against itself and by B) must find hundreds.

   node game/test/es/coverage.js [--only 390x844,1280x720]
   writes review/es/coverage.json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from '../zh/walk.js';
import { RIVALS } from '../../src/rivals/roster.js';
import { NAMES } from '../../src/live/names.js';
import { roomCode } from '../../src/live/protocol.js';
import { EN } from '../../src/i18n/en.js';
import { SHARED } from './keys.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', null);
const OUT = path.join(root, 'review', 'es');
const SAFARI = `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false });`;
const SIZES = [
  { tag: '390x844', w: 390, h: 844, touch: true, init: SAFARI },
  { tag: '1280x720', w: 1280, h: 720, touch: false, init: null },
].filter(s => !ONLY || ONLY.split(',').includes(s.tag));

const PLAYERS = ['Kira', 'Velvet Wombat 27'];
const ROOMS = new Set(Array.from({ length: 20 }, (_, i) => { try { return roomCode(i); } catch (e) { return null; } }).filter(Boolean));
const ALLOW_PHRASES = ['Drift Fever', 'DRIFT FEVER', 'SnapHit', 'SNAPHIT', 'km/h', 'KM/H', 'English', 'Español'];
const ALLOW_WORDS = new Set(['GG', 'VS', 'RT', 'LT', 'LB', 'RB', 'iPhone', 'Safari', 'Driver', 'Pro', 'PRO', 'magenta', 'Magenta', 'MAGENTA', 'pts', 'PTS', 'kg', ...RIVALS.map(r => r.name), ...RIVALS.map(r => r.name.toUpperCase()), ...NAMES.ADJ, ...NAMES.ANIMAL, ...PLAYERS.flatMap(p => p.split(' '))]);
const ALLOW_LOWER = new Set([...ALLOW_WORDS].map(w => w.toLowerCase()));
const SAMPLE = { n: 2, of: 8, v: 120, m: '1.6', s: '3.2', one: false, name: '', car: '', chapter: '', track: '', what: '', text: '', word: '', code: '', pts: '', error: '', ch: '', k: 1, pips: '', share: '', brake: '', W: '', S: '', A: '', D: '' };
const vals = v => typeof v === 'function' ? [v(SAMPLE), v(Object.assign({}, SAMPLE, { n: 1, one: true }))] : [v];
const wordsOf = s => (String(s).replace(/\{\w+\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').toLowerCase().match(/[a-záéíóúüñ]+/g) || []).filter(w => w.length > 1);
const ENGLISH = new Set(Object.values(EN).flatMap(v => vals(v).flatMap(wordsOf)).filter(w => !SHARED.has(w) && !ALLOW_LOWER.has(w) && /^[a-z]+$/.test(w)));

/* what is left of a text once the allowlist is out: '' when nothing two letters long is left */
function residue(x) {
  if (x.cap || x.build || x.code || x.input) return '';
  let s = x.t.replace(/\b[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}\b|\b[0-9A-Z]{12}\b/g, ' ');
  for (const p of ALLOW_PHRASES) s = s.split(p).join(' ');
  s = s.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, w => ALLOW_WORDS.has(w) || ROOMS.has(w) ? ' ' : w);
  return /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/.test(s) ? s : '';
}
const keyOf = (state, x) => state + '|' + x.where + '|' + x.t;

function judge(out, english) {
  const all = [], perSize = {};
  for (const [tag, r] of Object.entries(out)) {
    const seen = new Set();
    for (const s of english[tag].states) for (const x of s.texts) seen.add(keyOf(s.name, x));
    let n = 0;
    for (const s of r.states) for (const x of s.texts) {
      const rest = residue(x); if (!rest) continue;
      const same = seen.has(keyOf(s.name, x));
      const words = [...new Set((rest.toLowerCase().match(/[a-záéíóúüñ]+/g) || []).filter(w => ENGLISH.has(w)))];
      if (same || words.length) { n++; all.push({ size: tag, state: s.name, where: x.where, text: x.t.slice(0, 120), same, words }); }
    }
    perSize[tag] = { states: r.states.length, texts: r.states.reduce((a, s) => a + s.texts.length, 0), findings: n, htmlLang: r.htmlLang, errors: r.errors };
  }
  const distinct = new Map();
  for (const x of all) { const k = x.text + '|' + x.where.split(' > ').pop(); if (!distinct.has(k)) distinct.set(k, x); }
  return { all, distinct: [...distinct.values()], perSize };
}

let fails = 0;
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
const es = await walk('es', SIZES), en = await walk('en', SIZES);
const now = judge(es, en);
for (const [tag, p] of Object.entries(now.perSize)) {
  console.log(tag + ': ' + p.states + ' states, ' + p.texts + ' texts read, <html lang="' + p.htmlLang + '">' + (p.errors.length ? ', page errors: ' + p.errors.join(' | ') : ''));
  say(p.errors.length === 0, tag + ' no page errors');
}
for (const x of now.distinct.slice(0, 400)) console.log('  ' + x.size + ' [' + x.state + '] ' + x.where.split(' > ').slice(-2).join(' > ') + ': "' + x.text + '"' + (x.same ? ' (as in English)' : '') + (x.words.length ? ' (' + x.words.join(', ') + ')' : ''));
say(now.distinct.length === 0, 'in Spanish: ' + now.distinct.length + ' distinct texts with English (' + now.all.length + ' sightings over every state)');
say(Object.values(now.perSize).every(p => p.htmlLang === 'es'), '<html lang> is es');
/* the known answer: the English walk read as if it were Spanish */
const known = judge(en, en);
say(known.distinct.length >= 100, 'known answer: the English walk read as Spanish finds ' + known.distinct.length + ' distinct texts (' + known.all.length + ' sightings; ' + known.all.filter(x => x.words.length).length + ' by the word list alone): ' + (known.distinct.length >= 100 ? 'CAUGHT' : 'MISSED'));
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'coverage' + (ONLY ? '-part' : '') + '.json'), JSON.stringify({ perSize: now.perSize, distinct: now.distinct, known: { distinct: known.distinct.length, sightings: known.all.length, byWords: known.all.filter(x => x.words.length).length } }, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
