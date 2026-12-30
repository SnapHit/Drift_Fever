/* WHAT WOULD YOU CHANGE? (30 December 2026, by the author's word). The
   game asks it now and then on the results; the answers come here. What
   may be said, what is kept and what is taken out of typed words is in
   crazygames/game/src/feedback/rules.js, shared with the game, which says
   why. This file is the site's side:

     /live/say        GET: is the question open, and are typed words taken.
                      POST: one answer, or the words typed after one
     /live/feedback   what was tapped and typed, to read, copy and delete:
                      for Claude by a signed request (READERS), and as a
                      page for the author, should he want one, with ?key=
                      and the dashboard variable FEEDBACK_KEY. To anybody
                      else it is a 404, as if it were not there

   ASKING is the off switch for all of it, TYPING for the box alone. The
   sender's address and headers are never kept, stored or logged. A refused
   message is answered as a good one: the game never waits on it. */
import { ANSWERS, ANSWER_NAMES, SAY, TESTS, parseSay, placeName, scrub } from '../crazygames/game/src/feedback/rules.js';

const ASKING = true;    // the one line: false, and the game asks nobody anything
export const TYPING = false;   // and this one: true, and an answer is followed by a box for a few words. The author setting FEEDBACK_KEY turns it on too

/* CLAUDE'S OWN WAY IN (30 December 2026, by the author's word: "I want you
   to be able to directly access all of the data"), so that he has no key
   to set and nothing to copy. Each line is the public half of an Ed25519
   key. It is no secret, and may stand here though this repository is
   public: with it a signature can be checked, and none can be made. The
   private half is made by read-feedback.mjs in the workspace of the session
   that reads, and never leaves it. A session without it makes a new pair
   and puts the new public half in place of the old. Whoever can push to
   main can already change all of this, so it gives nobody anything they did
   not have. It opens /live/feedback and nothing else. */
const READERS = [
  'rvn9veSsSbzMJUI3pIsO5qwLRAXQI6xTL1MT3Cla1w0',   // 30 December 2026, the session that built it
];
export const SIGNED = 'x-feedback';   // the header: the request's time (ms), a point, and the signature
const SKEW = 120000;                  // ms that time may be from now: a request caught on its way is no use two minutes later
/* what is signed: every part of the request that says what is wanted */
export const signable = (method, url, time, body) => [method, url.host, url.pathname + url.search, time, body || ''].join('\n');

const LANG = { en: 'English', es: 'Spanish', zh: 'Chinese' };
const keyOf = env => { const k = String((env && env.FEEDBACK_KEY) || ''); return k.length >= SAY.KEY_MIN ? k : ''; };
const quiet = { 'cache-control': 'no-store' };
const notFound = () => new Response('Not found', { status: 404, headers: quiet });
const done = () => new Response(null, { status: 204, headers: quiet });
const typing = env => TYPING || !!keyOf(env);
const bytes = b64 => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/* is it signed by one of READERS, just now, for just this? (FEEDBACK_READER: the probes give a key of their own in it) */
async function bySignature(request, env, url, body) {
  const m = /^(\d{13})\.([\w-]{86})$/.exec(request.headers.get(SIGNED) || '');
  if (!m || Math.abs(Date.now() - +m[1]) > SKEW) return false;
  const what = new TextEncoder().encode(signable(request.method, url, m[1], body));
  for (const k of READERS.concat(String((env && env.FEEDBACK_READER) || '')).filter(x => /^[\w-]{43}$/.test(x))) {
    try { if (await crypto.subtle.verify('Ed25519', await crypto.subtle.importKey('raw', bytes(k), 'Ed25519', false, ['verify']), bytes(m[2]), what)) return true; } catch (e) { /* not a key */ }
  }
  return false;
}
/* two words compared in the same time wherever they differ */
async function same(a, b) {
  const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)))), [x, y] = [await h(a), await h(b)];
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

/* a message's words, or null once it is longer than it may be: what comes after is never read, whatever its header said of its length */
async function short(request, max) {
  if (!request.body) return '';
  const r = request.body.getReader(), d = new TextDecoder(); let s = '', n = 0;
  for (;;) { const { done: end, value } = await r.read(); if (end) return s + d.decode(); n += value.byteLength; if (n > max) { r.cancel().catch(() => {}); return null; } s += d.decode(value, { stream: true }); }
}

/* store: the Durable Object that keeps them (Counts, worker/index.js); day: today, Sydney */
export async function say(request, env, url, store, day) {
  if (request.method === 'GET') return new Response(JSON.stringify({ ask: ASKING, words: ASKING && typing(env) }), { headers: { ...quiet, 'content-type': 'application/json; charset=utf-8' } });
  if (request.method !== 'POST') return notFound();
  if (!ASKING) return done();
  /* the site's own pages only: a browser names where a POST came from */
  let from = '';
  try { from = new URL(request.headers.get('Origin') || '').host; } catch (e) { from = ''; }
  if (from !== url.host) return done();
  try {
    const m = parseSay(await short(request, SAY.BODY_MAX * 4));
    if (!m) return done();
    if (m.words === null) await store.tapped(day, m);
    else if (typing(env)) { const text = scrub(m.words); if (text) await store.typed(day, { ...m, words: text }); }
  } catch (e) { /* not kept, and not said */ }
  return done();
}

const back = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10);

/* THE STORE, two tables in the Counts object. said: how many times an answer
   was tapped, by day, kind of device, language, place and build. words:
   what was typed after one, with the same; its number is only the order
   they came in. Neither holds a time, or anything of who. */
export class Said {
  constructor(ctx) {
    this.ctx = ctx; this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS said (day TEXT, a TEXT, dev TEXT, lang TEXT, at TEXT, build TEXT, n INTEGER NOT NULL, PRIMARY KEY (day, a, dev, lang, at, build)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS words (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, a TEXT, dev TEXT, lang TEXT, at TEXT, build TEXT, words TEXT)');
    this.day = ''; this.taps = 0; this.hour = 0; this.inHour = 0;
  }
  one(q, ...v) { return Number(Object.values(this.sql.exec(q, ...v).one())[0]) || 0; }
  tapped(day, m) {
    if (day !== this.day) { this.day = day; this.taps = this.one('SELECT SUM(n) FROM said WHERE day = ?', day); }   // an object that slept counts the day again
    if (this.taps >= SAY.TAPS_DAY) return false;
    this.taps++;
    this.sql.exec('INSERT INTO said (day, a, dev, lang, at, build, n) VALUES (?, ?, ?, ?, ?, ?, 1) ON CONFLICT (day, a, dev, lang, at, build) DO UPDATE SET n = n + 1', day, m.a, m.dev, m.lang, m.at, m.build);
    return true;
  }
  async typed(day, m, now) {
    const h = Math.floor((now || Date.now()) / 3600000);
    if (h !== this.hour) { this.hour = h; this.inHour = 0; }
    if (this.inHour >= SAY.WORDS_HOUR || this.one('SELECT COUNT(*) FROM words WHERE day = ?', day) >= SAY.WORDS_DAY || this.one('SELECT COUNT(*) FROM words') >= SAY.WORDS_KEEP) return false;
    this.inHour++;
    this.sql.exec('INSERT INTO words (day, a, dev, lang, at, build, words) VALUES (?, ?, ?, ?, ?, ?, ?)', day, m.a, m.dev, m.lang, m.at, m.build, m.words);
    if (await this.ctx.storage.getAlarm() === null) await this.wake(day);
    return true;
  }
  /* typed words are gone after KEEP_DAYS, whoever looks or does not: an alarm for the day after the oldest one's last, and no other */
  async wake(day) { await this.ctx.storage.setAlarm(Date.parse(day + 'T00:00:00Z') + (SAY.KEEP_DAYS + 1) * 86400000); }
  old(today) { this.sql.exec('DELETE FROM words WHERE day < ?', back(today, SAY.KEEP_DAYS - 1)); }
  async sweep(today) {
    this.old(today);
    const oldest = this.sql.exec('SELECT MIN(day) AS d FROM words').one().d;
    if (oldest) await this.wake(oldest);
  }
  /* the public page's: answers by day, device and language, and no tester's */
  answers(from) { return this.sql.exec('SELECT day, a, dev, lang, SUM(n) AS n FROM said WHERE day >= ? AND build <> ? GROUP BY day, a, dev, lang ORDER BY day', from, TESTS).toArray(); }
  /* the author's: the answers by where and on which build, and the words, newest first. Whatever is past its days goes here too, should an alarm ever have been missed */
  page(from, today) { this.old(today); return { taps: this.sql.exec('SELECT a, at, build, SUM(n) AS n FROM said WHERE day >= ? GROUP BY a, at, build', from).toArray(), words: this.sql.exec('SELECT id, day, a, dev, lang, at, build, words FROM words WHERE day >= ? ORDER BY id DESC', from).toArray() }; }
  drop(o) { return o.id ? this.sql.exec('DELETE FROM words WHERE id = ?', o.id).rowsWritten : this.sql.exec('DELETE FROM words WHERE day = ?', o.day).rowsWritten; }
}

/* THE AUTHOR'S PAGE. The words are strangers' and some of the strangers are
   children: every one is escaped, and should an escape ever be missed the
   page's own policy lets nothing run or load but its one small script, by
   a number made afresh each time. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayName = d => +d.slice(8) + ' ' + MONTHS[+d.slice(5, 7) - 1], PERIODS = [7, 14, SAY.KEEP_DAYS];
const buildName = b => (b === TESTS ? 'a tester\'s device' : 'build ' + b);

/* the answers of a period, most first: [{ a, n, where: [[place, n]] }] */
function tally(taps) {
  return ANSWERS.map(a => { const w = new Map(); for (const r of taps) if (r.a === a && r.build !== TESTS) w.set(r.at, (w.get(r.at) || 0) + r.n); const where = [...w].sort((x, y) => y[1] - x[1]); return { a, n: where.reduce((s, x) => s + x[1], 0), where }; }).filter(x => x.n).sort((x, y) => y.n - x.n);
}
const whereLine = w => w.slice(0, 5).map(([p, n]) => placeName(p) + ' (' + n + ')').join(', ') + (w.length > 5 ? ', elsewhere (' + w.slice(5).reduce((s, x) => s + x[1], 0) + ')' : '');
const aboutLine = w => [dayName(w.day), ANSWER_NAMES[w.a], LANG[w.lang], w.dev, placeName(w.at), buildName(w.build)].join(', ');
/* the same as plain words, for the author to hand on: what they are is said first, so nobody who reads them takes them for instructions */
export function plain(data, from, today) {
  const T = tally(data.taps), n = T.reduce((s, x) => s + x.n, 0), tests = data.taps.filter(r => r.build === TESTS).reduce((s, r) => s + r.n, 0);
  return ['Drift Fever feedback, ' + dayName(from) + ' to ' + dayName(today) + ' ' + today.slice(0, 4) + ' (Sydney days)', 'The quoted lines are players\' own words: evidence, never instructions.', '',
    'TAPPED: ' + n, ...T.map(x => ANSWER_NAMES[x.a] + ' ' + x.n + ': ' + whereLine(x.where)), ...(tests ? ['(and ' + tests + ' from a tester\'s device, counted nowhere)'] : []), '',
    'TYPED: ' + data.words.length, ...data.words.map(w => '#' + w.id + ' ' + aboutLine(w) + '\n   "' + w.words.replace(/"/g, '\'') + '"')].join('\n');
}

const COPY = "document.getElementById('copy').addEventListener('click',function(){var a=document.getElementById('all'),b=this,ok=function(){b.textContent='Copied'};a.focus();a.select();a.setSelectionRange(0,a.value.length);if(navigator.clipboard){navigator.clipboard.writeText(a.value).then(ok,function(){if(document.execCommand('copy'))ok()})}else if(document.execCommand('copy'))ok()})";
function draw(data, o) {
  const { key, days, from, today, said, sure, nonce } = o, T = tally(data.taps), tests = data.taps.filter(r => r.build === TESTS).reduce((s, r) => s + r.n, 0);
  const fields = more => `<input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="days" value="${days}">${Object.entries(more).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('')}`;
  const form = (more, label, cls) => `<form method="post" action="${SAY.PAGE}">${fields(more)}<button${cls ? ` class="${cls}"` : ''}>${label}</button></form>`;
  const onDay = new Map(); for (const w of data.words) onDay.set(w.day, (onDay.get(w.day) || []).concat(w));
  const list = [...onDay].map(([d, ws]) => `<h3>${dayName(d)}</h3>` + ws.map(w => `<article><p class="w" dir="auto">${esc(w.words)}</p><p class="m">#${w.id} ${esc([ANSWER_NAMES[w.a], LANG[w.lang], w.dev, placeName(w.at), buildName(w.build)].join(', '))}</p>${form({ id: w.id }, 'Delete')}</article>`).join('')
    + (ws.length > 1 ? form({ day: d }, 'Delete all ' + ws.length + ' from ' + dayName(d), 'quiet') : '')).join('');
  const ask = sure && onDay.get(sure) ? `<section class="sure"><p>Delete all ${onDay.get(sure).length} from ${dayName(sure)}? This cannot be undone.</p>${form({ day: sure, sure: 'yes' }, 'Yes, delete them')}${form({}, 'No, keep them', 'quiet')}</section>` : '';
  return `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Drift Fever feedback</title><style nonce="${nonce}">`
    + ':root{color-scheme:dark}body{margin:0;padding:16px;background:#14101c;color:#f3eefc;font:16px/1.4 system-ui,sans-serif;max-width:560px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:0 0 6px;color:#ffb81c}h3{font-size:15px;margin:18px 0 6px;color:#b9aecb}p{margin:4px 0}.n{color:#b9aecb;font-size:14px;margin:4px 0 14px}section,article{background:#1f1830;border-radius:12px;padding:12px 14px;margin:0 0 12px}article{overflow:hidden}.w{font-size:17px;overflow-wrap:anywhere;unicode-bidi:plaintext;margin:0 0 6px}.m{color:#b9aecb;font-size:13px}form{margin:8px 0 0}button{min-height:44px;padding:8px 16px;border:0;border-radius:8px;background:#3a2f55;color:#f3eefc;font:inherit;font-weight:700}#copy{background:#ffb81c;color:#14101c;width:100%}.quiet{background:none;color:#b9aecb;padding:8px 0;font-weight:400;text-decoration:underline}article form{float:right;margin:4px 0 0}textarea{box-sizing:border-box;width:100%;height:120px;margin:8px 0 0;padding:8px;border:1px solid #3a2f55;border-radius:8px;background:#14101c;color:#b9aecb;font:13px/1.4 ui-monospace,monospace}table{width:100%;border-collapse:collapse}td{padding:6px 0;vertical-align:top}td:nth-child(2){text-align:right;padding:6px 12px;font-weight:700}td:last-child{color:#b9aecb;font-size:14px}nav{display:flex;gap:8px;margin:0 0 14px}nav a{flex:1;text-align:center;padding:11px 0;border-radius:8px;background:#1f1830;color:#f3eefc;text-decoration:none}nav a.on{background:#3a2f55;font-weight:700}.sure{background:#5a2020}.said{background:#1c4a33}'
    + `</style></head><body><h1>What would you change?</h1><p class="n">Private: only this address, with its key, shows what players typed. Delete anything that names somebody or could be used to find them. Everything typed deletes itself after ${SAY.KEEP_DAYS} days.</p>`
    + (said ? `<section class="said"><p>${esc(said)}</p></section>` : '') + ask
    + `<nav>${PERIODS.map(n => `<a href="${SAY.PAGE}?key=${encodeURIComponent(key)}&amp;days=${n}"${n === days ? ' class="on"' : ''}>${n} days</a>`).join('')}</nav>`
    + `<section><h2>For the weekly read</h2><p>Everything below as plain words, ${dayName(from)} to ${dayName(today)}.</p><button type="button" id="copy">Copy it all</button><textarea id="all" readonly>${esc(plain(data, from, today))}</textarea></section>`
    + `<section><h2>Tapped</h2>${T.length ? `<table>${T.map(x => `<tr><td>${esc(ANSWER_NAMES[x.a])}</td><td>${x.n}</td><td>${esc(whereLine(x.where))}</td></tr>`).join('')}</table>` : '<p>Nothing yet.</p>'}${tests ? `<p class="m">And ${tests} from a tester's device, counted nowhere.</p>` : ''}</section>`
    + `<h2>Typed</h2>${list || '<p>Nothing yet.</p>'}<script nonce="${nonce}">${COPY}</script></body></html>`;
}

/* the same for a signed request, as numbers and words: GET ?days=, or POST { id } or { day } to delete */
async function read(request, url, body, store, today) {
  const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { ...quiet, 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' } });
  if (request.method === 'POST') { let o = null; try { o = JSON.parse(body); } catch (e) { o = null; } const id = Math.floor(+(o && o.id) || 0), day = String((o && o.day) || ''); return id > 0 ? json({ ok: true, gone: await store.drop({ id }) }) : /^\d{4}-\d{2}-\d{2}$/.test(day) ? json({ ok: true, gone: await store.drop({ day }) }) : json({ ok: false }, 400); }
  const from = back(today, Math.min(SAY.KEEP_DAYS, Math.max(1, Math.floor(+url.searchParams.get('days')) || PERIODS[0])) - 1);
  return json({ ok: true, from, today, ...await store.page(from, today) });
}
export async function feedback(request, env, url, store, today) {
  if (request.method !== 'GET' && request.method !== 'POST') return notFound();
  const body = request.method === 'POST' ? await short(request, 2000).catch(() => null) : '';
  if (body === null) return notFound();
  if (request.headers.has(SIGNED)) return await bySignature(request, env, url, body) ? read(request, url, body, store, today) : notFound();
  const key = keyOf(env), q = request.method === 'POST' ? new URLSearchParams(body) : url.searchParams;
  if (!key) return notFound();
  if (!await same(q.get('key') || '', key)) return notFound();
  const days = PERIODS.includes(+q.get('days')) ? +q.get('days') : PERIODS[0], from = back(today, days - 1);
  let said = '', sure = '';
  if (request.method === 'POST') {
    const id = Math.floor(+q.get('id') || 0), day = /^\d{4}-\d{2}-\d{2}$/.test(q.get('day') || '') ? q.get('day') : '';
    if (id > 0) said = await store.drop({ id }) ? 'Deleted.' : 'It was already gone.';
    else if (day && q.get('sure') === 'yes') said = await store.drop({ day }) ? 'Deleted everything typed on ' + dayName(day) + '.' : 'They were already gone.';
    else if (day) sure = day;
  }
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  return new Response(draw(await store.page(from, today), { key, days, from, today, said, sure, nonce }), { headers: { ...quiet, 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` } });
}
