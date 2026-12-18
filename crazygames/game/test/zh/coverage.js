/* THE CHINESE GAME, EVERY WORD (briefs/CHINESE.md, measure 1). The
   shipped game in Chinese (?lang=zh), at 390x844 (an iPhone's Safari, a
   touch screen, with its Home Screen card) and 1280x720 (a desktop with
   a keyboard), taken through every screen and state a player can reach:
   the park as it lands and each guided step, the purpose line, a level
   won, the park's list with its live rows, the live bar, the count and
   the picker, a joined and a left callout, TANDEM!, the title (a new
   player's and one with a save) and every row's detail, the career and
   each chapter tab with every detail, the rivals and every detail, the
   garage in every section with every detail (and a car not owned), the
   Track Lab and its messages, HOW TO PLAY and every first run prompt on
   touch, keys and a pad (Easy, the pedals and Pro), a career run's
   countdown, GO, the HUD while a scripted driver drives (callouts and
   missions as they come), the results lost and won, the daily and a Lab
   run's countdowns and results, a race's countdown, its first line, the
   drive and its results lost twice (the garage tip) and won, the best
   shape line (21 s upright) and the Home Screen card.
   Every visible text node (and every shown input's value) is read in
   each state; any run of two or more Latin letters not on the allowlist
   is a finding, with the state and where it was. The allowlist is the
   names and marks that stay (briefs/CHINESE.md "Stays as it is"): rival
   names, the live park's generated names and the probe's own made up
   players, GG, VS, km/h, Drift Fever, SnapHit, iPhone and Safari (the
   Home Screen card's), the language tile's EN, a pad's RT, LT, LB and
   RB, the build label, room codes, the Lab's track codes, and key caps
   (anything inside a <kbd>).
   Known answer: the same walk with ?lang=en must find hundreds.

   node game/test/zh/coverage.js [--only 390x844,1280x720] [--lang zh] [--no-known]
   writes review/zh/coverage.json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk as walkAll } from './walk.js';
import { RIVALS } from '../../src/rivals/roster.js';
import { NAMES } from '../../src/live/names.js';
import { roomCode } from '../../src/live/protocol.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ONLY = arg('--only', null), LANG = arg('--lang', 'zh'), KNOWN = !args.includes('--no-known');
const OUT = path.join(root, 'review', 'zh');
const SAFARI = `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false });`;
const SIZES = [
  { tag: '390x844', w: 390, h: 844, touch: true, init: SAFARI },
  { tag: '1280x720', w: 1280, h: 720, touch: false, init: null },
].filter(s => !ONLY || ONLY.split(',').includes(s.tag));

/* the probe's own made up players in the live park */
const PLAYERS = ['Kira', 'Velvet Wombat 27'];
const ROOMS = new Set(Array.from({ length: 20 }, (_, i) => { try { return roomCode(i); } catch (e) { return null; } }).filter(Boolean));
const ALLOW_PHRASES = ['Drift Fever', 'DRIFT FEVER', 'SnapHit', 'SNAPHIT', 'km/h', 'KM/H', 'English', 'Español'];   // the language choice names each language in its own words (briefs/SPANISH.md)
const ALLOW_WORDS = new Set(['GG', 'VS', 'EN', 'RT', 'LT', 'LB', 'RB', 'iPhone', 'Safari', 'Driver', ...RIVALS.map(r => r.name), ...RIVALS.map(r => r.name.toUpperCase()), ...NAMES.ADJ, ...NAMES.ANIMAL, ...PLAYERS.flatMap(p => p.split(' '))]);

/* in Node: a text's findings, the runs of Latin letters the allowlist does not cover */
function findings(x) {
  if (x.cap || x.build || x.code || x.input) return [];
  let s = x.t.replace(/\b[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}\b|\b[0-9A-Z]{12}\b/g, ' ');   // a Lab track code, whole or as the game writes it
  for (const p of ALLOW_PHRASES) s = s.split(p).join(' ');
  const runs = s.match(/[A-Za-z]{2,}/g) || [];
  return runs.filter(w => !ALLOW_WORDS.has(w) && !ROOMS.has(w));
}

function judge(out) {
  const all = [], perSize = {};
  for (const [tag, r] of Object.entries(out)) {
    const list = [];
    for (const s of r.states) for (const x of s.texts) { const f = findings(x); if (f.length) list.push({ state: s.name, where: x.where, text: x.t.slice(0, 120), words: f }); }
    perSize[tag] = { states: r.states.length, texts: r.states.reduce((a, s) => a + s.texts.length, 0), findings: list.length, htmlLang: r.htmlLang, errors: r.errors };
    all.push(...list.map(x => ({ size: tag, ...x })));
  }
  /* the distinct strings found, with the first state each was seen in */
  const distinct = new Map();
  for (const x of all) { const k = x.text + '|' + x.where.split(' > ').pop(); if (!distinct.has(k)) distinct.set(k, x); }
  return { all, distinct: [...distinct.values()], perSize };
}

let fails = 0;
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
const walk = l => walkAll(l, SIZES);
const now = judge(await walk(LANG));
for (const [tag, p] of Object.entries(now.perSize)) {
  console.log(tag + ': ' + p.states + ' states, ' + p.texts + ' texts read, <html lang="' + p.htmlLang + '">' + (p.errors.length ? ', page errors: ' + p.errors.join(' | ') : ''));
  say(p.errors.length === 0, tag + ' no page errors');
}
for (const x of now.distinct.slice(0, 400)) console.log('  ' + x.size + ' [' + x.state + '] ' + x.where.split(' > ').slice(-2).join(' > ') + ': "' + x.text + '" (' + x.words.join(', ') + ')');
say(now.distinct.length === 0, 'in ' + LANG + ': ' + now.distinct.length + ' distinct texts with English (' + now.all.length + ' sightings over every state)');
if (LANG === 'zh') say(Object.values(now.perSize).every(p => p.htmlLang === 'zh-Hans'), '<html lang> is zh-Hans');
let known = null;
if (KNOWN && LANG !== 'en') {
  const en = judge(await walk('en'));
  known = { distinct: en.distinct.length, sightings: en.all.length, perSize: en.perSize };
  say(en.distinct.length >= 100, 'known answer: the same walk in English finds ' + en.distinct.length + ' distinct texts (' + en.all.length + ' sightings): ' + (en.distinct.length >= 100 ? 'CAUGHT' : 'MISSED'));
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'coverage' + (ONLY ? '-part' : '') + (LANG !== 'zh' ? '-' + LANG : '') + '.json'), JSON.stringify({ lang: LANG, perSize: now.perSize, distinct: now.distinct, known }, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
