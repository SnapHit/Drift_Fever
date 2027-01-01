/* THE COUNTS PAGE (/live/stats): the numbers crazygames/game/src/count/
   gathers, and the answers tapped to the one question on the results
   (worker/feedback.js), drawn for a phone. Plain HTML, no script, nothing
   loaded. What players TYPE is never here: this page is open to anyone. */
import { ANSWERS, ANSWER_NAMES, REASONS, REASON_NAMES, isReason } from '../crazygames/game/src/feedback/rules.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '');

/* rows [{ day, e, dev, lang, n }] to per day sums */
export function sumUp(rows) {
  const days = new Map(), dev = {}, lang = {};
  for (const r of rows) {
    if (!days.has(r.day)) days.set(r.day, {});
    const d = days.get(r.day);
    d[r.e] = (d[r.e] || 0) + r.n;
    if (r.e.startsWith('visit.')) { dev[r.dev] = (dev[r.dev] || 0) + r.n; lang[r.lang] = (lang[r.lang] || 0) + r.n; }
  }
  return { days, dev, lang };
}
const total = (days, keys) => { const o = {}; for (const k of keys) for (const [e, n] of Object.entries(days.get(k) || {})) o[e] = (o[e] || 0) + n; return o; };

function card(title, s) {
  const v = e => s[e] || 0, fresh = v('visit.new');
  const visits = fresh + v('visit.same') + v('visit.d1') + v('visit.week') + v('visit.later');
  const runs = v('run.career') + v('run.daily') + v('run.lab') + v('run.battle');
  const line = (label, n, share) => '<tr><td>' + label + '</td><td>' + n + '</td><td>' + (share || '') + '</td></tr>';
  return '<section><h2>' + esc(title) + '</h2><table>'
    + line('Visits', visits) + line('New players', fresh) + line('Came back another day', v('visit.d1') + v('visit.week') + v('visit.later'))
    + '<tr class="h"><td>First times</td><td></td><td>of new</td></tr>'
    + line('Held a drift', v('first.drift'), pct(v('first.drift'), fresh)) + line('Held a long one', v('first.hold'), pct(v('first.hold'), fresh))
    + line('Began a race', v('first.run'), pct(v('first.run'), fresh)) + line('Finished it', v('first.finish'), pct(v('first.finish'), fresh))
    + line('Won a star', v('first.star'), pct(v('first.star'), fresh)) + line('Star inside 2 minutes', v('first.star2m'), pct(v('first.star2m'), fresh))
    + '<tr class="h"><td>Play</td><td></td><td>of visits</td></tr>'
    + line('Stayed 1 minute', v('stay.1'), pct(v('stay.1'), visits)) + line('Stayed 3 minutes', v('stay.3'), pct(v('stay.3'), visits)) + line('Stayed 10 minutes', v('stay.10'), pct(v('stay.10'), visits))
    + line('Runs begun', runs) + line('Career, daily, Lab, rivals', [v('run.career'), v('run.daily'), v('run.lab'), v('run.battle')].join(', '))
    + '</table></section>';
}

/* "What would you change?": how often each answer was tapped, by device and by language, and under an answer the reasons tapped after it, which are no answers of their own. answers [{ day, a, dev, lang, n }] */
const SPLITS = [['All', () => true], ['Phone', r => r.dev === 'phone'], ['Desktop', r => r.dev === 'desktop'], ['English', r => r.lang === 'en'], ['Spanish', r => r.lang === 'es'], ['Chinese', r => r.lang === 'zh']];
function asked(title, answers) {
  const sum = (a, f) => answers.reduce((n, r) => n + ((a === null ? !isReason(r.a) : r.a === a) && f(r) ? r.n : 0), 0), line = (name, a) => '<tr><td>' + esc(name) + '</td>' + SPLITS.map(([, f]) => '<td>' + sum(a, f) + '</td>').join('') + '</tr>';
  return '<h3>' + title + '</h3><table><tr><th>Answer</th>' + SPLITS.map(([n]) => '<th>' + n + '</th>').join('') + '</tr>' + ANSWERS.slice().sort((x, y) => sum(y, SPLITS[0][1]) - sum(x, SPLITS[0][1])).map(a => line(ANSWER_NAMES[a], a) + (REASONS[a] || []).filter(r => sum(a + '.' + r, SPLITS[0][1])).map(r => line('\u2022 ' + REASON_NAMES[r], a + '.' + r)).join('')).join('') + line('All answers', null) + '</table>';
}

/* today: the newest day, 'YYYY-MM-DD' (Sydney) */
export function statsPage(rows, today, answers) {
  const { days, dev, lang } = sumUp(rows);
  const back = n => new Date(Date.parse(today + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10);
  const week = Array.from({ length: 7 }, (_, i) => back(i));
  const table = Array.from({ length: 30 }, (_, i) => back(i)).filter(d => days.has(d)).map(d => {
    const s = days.get(d), y = days.get(new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10)) || {}, v = e => s[e] || 0;
    return '<tr><td>' + d.slice(5) + '</td><td>' + (v('visit.new') + v('visit.same') + v('visit.d1') + v('visit.week') + v('visit.later')) + '</td><td>' + v('visit.new') + '</td><td>' + v('first.star') + '</td><td>' + v('visit.d1') + (y['visit.new'] ? ' <i>' + pct(v('visit.d1'), y['visit.new']) + '</i>' : '') + '</td></tr>';
  }).join('');
  const mix = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => esc(k) + ' ' + n).join(', ') || 'none yet';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Drift Fever counts</title><style>'
    + ':root{color-scheme:dark}body{margin:0;padding:16px;background:#14101c;color:#f3eefc;font:16px/1.4 system-ui,sans-serif;max-width:560px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:0 0 6px;color:#ffb81c}p{color:#b9aecb;margin:4px 0 14px;font-size:14px}section{background:#1f1830;border-radius:12px;padding:12px 14px;margin:0 0 14px}table{width:100%;border-collapse:collapse}td,th{padding:5px 0;text-align:right;font-variant-numeric:tabular-nums}td:first-child,th:first-child{text-align:left}td:nth-child(3){color:#b9aecb;width:64px}.h td{color:#b9aecb;font-size:13px;padding-top:12px}.d td,.d th{width:auto;color:inherit}.d th{font-size:13px;color:#b9aecb;font-weight:400}i{font-style:normal;color:#b9aecb;font-size:13px}h3{font-size:14px;margin:12px 0 2px;color:#b9aecb}.q{overflow-x:auto}.q td,.q th{width:auto;color:inherit;font-size:13px;padding:5px 0 5px 3px}.q th{font-size:10.5px;color:#b9aecb;font-weight:400}.q td:first-child,.q th:first-child{padding-left:0}.q tr:last-child td{border-top:1px solid #3a2f55}'
    + '</style></head><body><h1>Drift Fever counts</h1><p>Anonymous: numbers only, no names, addresses or identifiers. Days are Sydney days.</p>'
    + card('Today', total(days, [today])) + card('Yesterday', total(days, [back(1)])) + card('Last 7 days', total(days, week))
    + '<section class="q"><h2>What would you change?</h2><p>Asked on the results once a player has finished a few races. One tap, one answer.</p>' + (answers && answers.length ? asked('Last 7 days', answers.filter(r => r.day >= back(6))) + asked('Last 31 days', answers) : '<p>No answers yet.</p>') + '</section>'
    + '<section class="d"><h2>By day</h2><table><tr><th>Day</th><th>Visits</th><th>New</th><th>Star</th><th>Next day</th></tr>' + (table || '<tr><td>Nothing yet</td></tr>') + '</table></section>'
    + '<p>Next day: players who came back the day after their first visit, as a share of the day before\'s new players.<br>Visits by device, 30 days: ' + mix(dev) + '. By language: ' + mix(lang) + '.</p></body></html>';
}
