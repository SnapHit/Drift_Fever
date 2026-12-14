/* THE TWO TABLES (briefs/CHINESE.md "How"): src/i18n/en.js and zh.js,
   in Node, no browser.
     1. the same keys, none missing either way;
     2. every value gives a string (a function is called with sample
        slots) and every {slot} the English fills, the Chinese fills too;
     3. no Chinese value holds a run of two or more Latin letters but the
        marks that stay (briefs/CHINESE.md "Stays as it is");
     4. no em or en dash in either table (the project's rule);
     5. every key the game's code asks for by name is in the table.
   Known answer: a copy of zh with one key taken out, one English word
   put in and one dash added is caught on 1, 3 and 4.
   Also prints the count of keys and what the Chinese table weighs.

   node game/test/zh/keys.js */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from '../../src/i18n/en.js';
import { ZH } from '../../src/i18n/zh.js';

const here = path.dirname(fileURLToPath(import.meta.url)), src = path.resolve(here, '..', '..', 'src');
const ALLOW = ['GG', 'VS', 'EN', 'RT', 'LT', 'iPhone', 'Safari', 'DRIFT FEVER', 'Drift Fever', 'SNAPHIT', 'KM/H', 'km/h'];
const SAMPLE = { n: 2, of: 8, v: 120, m: '1.6', s: '3.2', one: false, name: 'Kestrow', car: 'X', chapter: 'C', track: 'T', what: 'W', text: 'T', word: 'W', code: 'ABCD', pts: '42', error: 'E', ch: 'Q', k: 1, pips: '', share: '', brake: 'B', W: 'W', S: 'S', A: 'A', D: 'D' };
const say = (ok, t) => { console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok ? 0 : 1; };
const val = (v) => (typeof v === 'function' ? v(SAMPLE) : v);
const slots = v => typeof v === 'string' ? [...new Set((v.match(/\{(\w+)\}/g) || []))].sort() : [];

function check(en, zh) {
  const ek = Object.keys(en), zk = Object.keys(zh);
  const missing = ek.filter(k => !(k in zh)), extra = zk.filter(k => !(k in en));
  const bad = [], latin = [], dash = [];
  for (const k of ek) {
    if (!(k in zh)) continue;
    const a = val(en[k]), b = val(zh[k]);
    if (typeof a !== 'string' || typeof b !== 'string' || !b.length) { bad.push(k + ' gives no string'); continue; }
    const sa = slots(en[k]), sb = slots(zh[k]);
    if (typeof en[k] === 'string' && typeof zh[k] === 'string' && sa.join() !== sb.join()) bad.push(k + ' slots ' + sa.join(',') + ' / ' + sb.join(','));
    let s = b.replace(/\{\w+\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ');
    for (const p of ALLOW) s = s.split(p).join(' ');
    const runs = s.match(/[A-Za-z]{2,}/g);
    if (runs) latin.push(k + ': ' + runs.join(','));
  }
  for (const [k, v] of Object.entries(en).concat(Object.entries(zh))) { const x = val(v); if (/[\u2013\u2014]/.test(String(x)) || /[\u2013\u2014]/.test(String(v))) dash.push(k); }
  return { keys: ek.length, missing, extra, bad, latin, dash };
}

let fails = 0;
const r = check(EN, ZH);
fails += say(!r.missing.length && !r.extra.length, '1. the same ' + r.keys + ' keys in both' + (r.missing.length ? '; missing in zh: ' + r.missing.join(' ') : '') + (r.extra.length ? '; only in zh: ' + r.extra.join(' ') : ''));
fails += say(!r.bad.length, '2. every value a string, the slots alike' + (r.bad.length ? ': ' + r.bad.join(' | ') : ''));
fails += say(!r.latin.length, '3. no Latin words in the Chinese but the marks that stay' + (r.latin.length ? ': ' + r.latin.join(' | ') : ''));
fails += say(!r.dash.length, '4. no em or en dash' + (r.dash.length ? ': ' + r.dash.join(' ') : ''));
/* 5. the keys the code names: t('...'), tr('...'), tw('...') and the prefixes it builds on */
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== 'i18n') walk(p); } else if (f.endsWith('.js')) files.push(p); } })(src);
const asked = new Map();
for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\b(?:t|tr|tw)\('([\w.-]+)'\s*[,)]/g)) if (!asked.has(m[1])) asked.set(m[1], path.relative(src, f));
const notIn = [...asked.keys()].filter(k => !(k in EN));
fails += say(!notIn.length, '5. every key the code asks for by name is in the table (' + asked.size + ' named)' + (notIn.length ? ': ' + notIn.map(k => k + ' (' + asked.get(k) + ')').join(' ') : ''));
/* the known answer */
const broken = Object.assign({}, ZH); const gone = Object.keys(broken)[3]; delete broken[gone]; broken['ti.lang'] = 'Language'; broken['ti.on'] = '开\u2014';
const k = check(EN, broken);
fails += say(k.missing.includes(gone) && k.latin.some(x => x.startsWith('ti.lang:')) && k.dash.includes('ti.on'), 'known answer: a broken copy is caught on 1 (' + k.missing.join(',') + '), 3 (' + k.latin.length + ') and 4 (' + k.dash.join(',') + ')');
const bytes = fs.statSync(path.join(src, 'i18n', 'zh.js')).size, enBytes = fs.statSync(path.join(src, 'i18n', 'en.js')).size, ix = fs.statSync(path.join(src, 'i18n', 'index.js')).size;
console.log('keys: ' + r.keys + '; zh.js ' + bytes + ' bytes, en.js ' + enBytes + ' bytes, index.js ' + ix + ' bytes');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
