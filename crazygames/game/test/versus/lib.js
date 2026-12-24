/* SHARED BY THE PROBES OF RACING ANOTHER PERSON (briefs/VERSUS.md): the
   real Worker under wrangler dev (test/live/lib.js), scripted Node players
   on the game's own client (src/versus/client.js), and a look into the
   rooms' storage on this machine's disk, which nothing on the web can
   have. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { startDev as start, checker as check, sleep, until } from '../live/lib.js';
import { createRace, createFind } from '../../src/versus/client.js';
import { makeCode, VS } from '../../src/versus/rules.js';
import { SET } from '../../src/versus/set.js';
export { sleep, until, VS, SET };

export const checker = name => check('../versus/' + name);   // its result in review/versus/
export const freshStore = () => fs.mkdtempSync(path.join(os.tmpdir(), 'races-'));
export const startDev = (port, vars, opts) => start(port, vars, opts);
export const code = () => makeCode(a => crypto.getRandomValues(a));
let made = 0;
export const key = tag => ((tag || 'probe') + (++made).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2)).toLowerCase().replace(/[^a-z0-9]/g, 'x').padEnd(24, 'z').slice(0, 24);

/* what is kept on disk by the Races objects: { objects, rows } , rows being every row that is not Cloudflare's own bookkeeping, with the open races' list apart */
export function stored(dir) {
  const out = { files: 0, races: 0, open: 0, alarms: 0 };
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
  const root = path.join(dir, 'v3', 'do');
  if (!fs.existsSync(root)) return out;
  for (const d of fs.readdirSync(root)) {
    if (!/Races/.test(d)) continue;
    for (const f of fs.readdirSync(path.join(root, d))) {
      if (!f.endsWith('.sqlite')) continue;
      out.files++;
      const db = new DatabaseSync(path.join(root, d, f), { readOnly: true });
      const has = t => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t), n = t => (has(t) ? db.prepare('SELECT COUNT(*) AS n FROM ' + t).get().n : 0);
      out.races += n('_cf_KV'); out.open += n('open');
      db.close();
    }
  }
  return out;
}

/* today's races opened and seconds driven: read, and written while the Worker is stopped. Returns whether there was a row to write to */
function onTally(dir, f) {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), root = path.join(dir, 'v3', 'do'); let out = null;
  for (const d of fs.readdirSync(root)) if (/Races/.test(d)) for (const x of fs.readdirSync(path.join(root, d))) if (x.endsWith('.sqlite')) { const db = new DatabaseSync(path.join(root, d, x)); if (db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'tally'").get()) out = f(db) || out; db.close(); }
  return out;
}
export const setTally = (dir, n, secs) => !!onTally(dir, db => { db.prepare('UPDATE tally SET n = ?, secs = ?').run(n, secs || 0); return db.prepare('SELECT * FROM tally').get(); });
export const tally = dir => onTally(dir, db => db.prepare('SELECT * FROM tally').get());

/* a scripted player in a race: every event kept with when it came */
export function player(origin, o) {
  const P = { log: [], key: o.key || key(), faults: [] };
  P.r = createRace({ origin, code: o.code, as: o.as || 'guest', key: P.key, look: o.look || [1, 2, 3, 4, 5], token: o.token, track: o.track, WebSocket: o.WebSocket, now: o.now, wall: o.wall, on: e => { P.log.push({ at: Date.now(), ...e }); if (o.on) o.on(e, P); }, fault: e => P.faults.push(e) });
  P.S = P.r.S;
  P.got = t => P.log.filter(e => e.type === t);
  P.wait = (t, ms, n) => until(() => P.got(t).length >= (n || 1) && P.got(t)[(n || 1) - 1], ms || 6000);
  P.r.start();
  /* drives: a place ten times a second from dist (ms) => metres into the run, until told to stop */
  P.drive = at => { P.stopDriving(); P.timer = setInterval(() => { const t = performance.now(), c = P.r.clock(t); if (c === null || c < 0) return; const d = at(c); P.r.pose({ x: 0, z: -d, yaw: 0, vx: 0, vz: -30, dist: d, slip: 0, steer: 0, flags: 0 }, t); }, 25); };
  P.stopDriving = () => { clearInterval(P.timer); P.timer = null; };
  P.stop = () => { P.stopDriving(); P.r.drop(); };
  P.bye = () => { P.stopDriving(); P.r.leave(); };
  /* the socket torn away, with nothing said and nothing tried again */
  P.cut = () => { P.stopDriving(); P.r.link.stop(); };
  return P;
}
/* two people in one race, both ready: { a (the host), b, code, start } */
export async function pair(origin, o) {
  const c = code(), x = o || {};
  const a = player(origin, { code: c, as: x.as || 'host', ...(x.a || {}) }); await a.wait('hi');
  const b = player(x.originB || origin, { code: c, as: x.as || 'guest', ...(x.b || {}) }); await b.wait('hi');
  if (x.ready !== false) { a.r.ready(); b.r.ready(); await a.wait('go'); await b.wait('go'); }
  return { a, b, code: c };
}
export function finder(origin, o) {
  const x = o || {}, P = { log: [], key: x.key || key('find') };
  P.f = createFind({ origin, key: P.key, on: e => P.log.push({ at: Date.now(), ...e }) });
  P.S = P.f.S; P.got = t => P.log.filter(e => e.type === t); P.wait = (t, ms, n) => until(() => P.got(t).length >= (n || 1) && P.got(t)[(n || 1) - 1], ms || 6000);
  P.f.start();
  P.stop = () => P.f.stop();
  return P;
}
