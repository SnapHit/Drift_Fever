/* THE SPANISH TABLE (briefs/SPANISH.md, measure 2): src/i18n/es.js against
   en.js, in Node, no browser.
     1. the same keys, none missing either way;
     2. every value gives a string (a function is called with sample
        slots, both plural forms) and every {slot} the English fills, the
        Spanish fills too;
     3. no Spanish value is the English value unchanged, but the keys
        whose words are the same in both (SAME below: units, marks, names);
     4. no Spanish value holds an English word: the words of every
        English value, less the ones Spanish shares (SHARED below, each a
        real Spanish word or a mark that stays), are the list;
     5. no em or en dash in the table (the project's rule);
     6. every key the game's code asks for by name is in the table.
   Known answer: a copy of es with one key taken out, one value left in
   English and one dash added is caught on 1, 3, 4 and 5.
   Also prints the count of keys and what the Spanish table weighs.

   node game/test/es/keys.js */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { EN } from '../../src/i18n/en.js';
import { ES } from '../../src/i18n/es.js';

const here = path.dirname(fileURLToPath(import.meta.url)), src = path.resolve(here, '..', '..', 'src');
/* keys whose value is the same in Spanish: units, marks, names, a slot alone */
export const SAME = new Set(['u.m', 'u.mNb', 'u.points', 'gr.kg', 'rs.sectors', 'rs.secs', 'copy.show', 'bw.A', 'react.4', 'react.5', 'react.9', 'chap.pro.name', 'ti.pro', 'pt.magenta.name', 'gl.magenta.name', 'sp.drift_fever', 'sp.snaphit', 'vs.RIVAL', 'vs.rival']);
/* words in the English values that are Spanish words too, or marks and names that stay (briefs/SPANISH.md "Stays as it is") */
export const SHARED = new Set(['a', 'no', 'me', 'pro', 'gg', 'vs', 'km', 'h', 'kg', 'pts', 'magenta', 'drift', 'fever', 'snaphit', 'iphone', 'safari', 'rt', 'lt', 'lb', 'rb', 'enter', 'r', 'f', 'l', 'q', 'e', 's', 'x', 'm', 'w', 'd', 'b', 'space', 'radar', 'zigzag', 'total', 'final', 'sector', 'turbo', 'combo', 'neon', 'control', 'controles', 'ok', 'en', 'auto', 'rival', 'koala', 'quokka']);
const SAMPLE = { n: 2, of: 8, v: 120, m: '1.6', s: '3.2', one: false, name: 'Kestrow', car: 'X', chapter: 'C', track: 'T', what: 'W', text: 'T', word: 'W', code: 'ABCD', pts: '42', error: 'E', ch: 'Q', k: 1, pips: '', share: '', brake: 'B', W: 'W', S: 'S', A: 'A', D: 'D' };
const say = (ok, t) => { console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok ? 0 : 1; };
const vals = v => typeof v === 'function' ? [v(SAMPLE), v(Object.assign({}, SAMPLE, { n: 1, one: true }))] : [v];
const slots = v => typeof v === 'string' ? [...new Set((v.match(/\{(\w+)\}/g) || []))].sort() : [];
const plain = s => String(s).replace(/\{\w+\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ');
const words = s => (plain(s).toLowerCase().match(/[a-záéíóúüñ]+/g) || []).filter(w => w.length > 1);   // a single letter is a slot's sample or a key cap
const ENGLISH = new Set(Object.values(EN).flatMap(v => vals(v).flatMap(words)).filter(w => !SHARED.has(w) && /^[a-z]+$/.test(w)));

export function check(en, es) {
  const ek = Object.keys(en), sk = Object.keys(es);
  const missing = ek.filter(k => !(k in es)), extra = sk.filter(k => !(k in en));
  const bad = [], same = [], english = [], dash = [];
  /* a Spanish word that happens to be spelt as an English one in the list: none of these may be used in a way that reads English, so the list is checked whole */
  for (const k of ek) {
    if (!(k in es)) continue;
    const a = vals(en[k]), b = vals(es[k]);
    if (b.some(x => typeof x !== 'string' || !x.length) || a.some(x => typeof x !== 'string')) { bad.push(k + ' gives no string'); continue; }
    const sa = slots(en[k]), sb = slots(es[k]);
    if (typeof en[k] === 'string' && typeof es[k] === 'string' && sa.join() !== sb.join()) bad.push(k + ' slots ' + sa.join(',') + ' / ' + sb.join(','));
    if (!SAME.has(k) && a.join('|') === b.join('|')) same.push(k);
    const found = [...new Set(b.flatMap(words).filter(w => ENGLISH.has(w)))];
    if (found.length && !SAME.has(k)) english.push(k + ': ' + found.join(','));
  }
  for (const [k, v] of Object.entries(es)) { if (vals(v).some(x => /[\u2013\u2014]/.test(String(x))) || /[\u2013\u2014]/.test(String(v))) dash.push(k); }
  return { keys: ek.length, missing, extra, bad, same, english, dash };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let fails = 0;
  const r = check(EN, ES);
  fails += say(!r.missing.length && !r.extra.length, '1. the same ' + r.keys + ' keys in es and en' + (r.missing.length ? '; missing in es: ' + r.missing.join(' ') : '') + (r.extra.length ? '; only in es: ' + r.extra.join(' ') : ''));
  fails += say(!r.bad.length, '2. every value a string, the slots alike' + (r.bad.length ? ': ' + r.bad.join(' | ') : ''));
  fails += say(!r.same.length, '3. no value left as the English but the ' + SAME.size + ' that are the same in both' + (r.same.length ? ': ' + r.same.join(' ') : ''));
  fails += say(!r.english.length, '4. no English word in the Spanish (' + ENGLISH.size + ' English words listed)' + (r.english.length ? ': ' + r.english.join(' | ') : ''));
  fails += say(!r.dash.length, '5. no em or en dash' + (r.dash.length ? ': ' + r.dash.join(' ') : ''));
  /* 6. the keys the code names: t('...'), tr('...'), tw('...') */
  const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== 'i18n') walk(p); } else if (f.endsWith('.js')) files.push(p); } })(src);
  const asked = new Map();
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\b(?:t|tr|tw)\('([\w.-]+)'\s*[,)]/g)) if (!asked.has(m[1])) asked.set(m[1], path.relative(src, f));
  const notIn = [...asked.keys()].filter(k => !(k in ES));
  fails += say(!notIn.length, '6. every key the code asks for by name is in the Spanish table (' + asked.size + ' named)' + (notIn.length ? ': ' + notIn.map(k => k + ' (' + asked.get(k) + ')').join(' ') : ''));
  /* the known answer */
  const broken = Object.assign({}, ES); const gone = Object.keys(broken)[3]; delete broken[gone]; broken['ti.lang'] = EN['ti.lang']; broken['ti.on'] = 's\u00ed\u2014';
  const k = check(EN, broken);
  fails += say(k.missing.includes(gone) && k.same.includes('ti.lang') && k.english.some(x => x.startsWith('ti.lang:')) && k.dash.includes('ti.on'), 'known answer: a broken copy is caught on 1 (' + k.missing.join(',') + '), 3 (' + k.same.join(',') + '), 4 (' + k.english.length + ') and 5 (' + k.dash.join(',') + ')');
  const file = path.join(src, 'i18n', 'es.js'), bytes = fs.statSync(file).size, gz = zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
  console.log('keys: ' + r.keys + '; es.js ' + bytes + ' bytes, ' + gz + ' gzipped');
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
}
