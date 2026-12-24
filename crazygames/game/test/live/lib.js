/* SHARED BY THE LIVE PROBES (briefs/PARK-LIVE.md "Testing in this
   sandbox"): the real Worker and its room run locally under `wrangler
   dev` (the pinned wrangler, from the repository root, which runs the
   site's own build first), scripted Node clients speak to it with Node's
   own WebSocket, and a delay proxy (proxy.js) adds round trip and jitter.
   Nothing here reaches beyond this machine.
   ONE AT A TIME: every wrangler dev (and every wrangler deploy --dry-run)
   runs the site's build, which deletes and rebuilds site/ at the
   repository root, so a second one started while a probe runs pulls the
   files out from under the first (seen: 500s for the game's own files). */
import { spawn } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.resolve(here, '..', '..', '..', '..');
export const cg = path.join(repo, 'crazygames');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* wrangler dev on port, with vars ({ ROOMS_OPEN: 'true', ROOMS_MAX: '1' }); resolves once /live/health answers */
export async function startDev(port, vars, opts) {
  /* two of them started at the same moment can reach for the same port of their own (a debugger's): the later one tries again */
  for (let k = 0; ; k++) { try { return await startOnce(port, vars, opts); } catch (e) { if (k >= 3 || !/already in use/.test(String(e.message))) throw e; await sleep(1500 + 1000 * k); } }
}
async function startOnce(port, vars, opts) {
  const bin = path.join(cg, 'node_modules', '.bin', 'wrangler');
  const args = ['dev', '--port', String(port), '--ip', '127.0.0.1', '--log-level', 'warn'];
  for (const [k, v] of Object.entries(vars || {})) args.push('--var', k + ':' + v);
  if (opts && opts.fresh) args.push('--persist-to', fs.mkdtempSync(path.join(os.tmpdir(), 'dev-')));   // an empty store: the leaderboards keep what a probe before posted
  if (opts && opts.persist) args.push('--persist-to', opts.persist);   // a store the probe keeps, to start the Worker on it again (test/versus/room.js)
  const log = [];
  const child = spawn(bin, args, { cwd: repo, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { WRANGLER_SEND_METRICS: 'false' }) });
  child.stdout.on('data', d => log.push(String(d))); child.stderr.on('data', d => log.push(String(d)));
  const origin = 'http://127.0.0.1:' + port;
  const t0 = Date.now();
  while (Date.now() - t0 < ((opts && opts.timeout) || 120000)) {
    try { const r = await fetch(origin + '/live/health'); if (r.ok) { await r.text(); return { origin, port, child, log, stop: () => stopDev(child) }; } } catch (e) { /* not yet */ }
    if (child.exitCode !== null) break;
    await sleep(500);
  }
  stopDev(child);
  throw new Error('wrangler dev did not start:\n' + log.join('').slice(-3000));
}
export async function stopDev(child) {
  try { process.kill(-child.pid, 'SIGTERM'); } catch (e) { /* gone */ }
  for (let i = 0; i < 20 && child.exitCode === null; i++) await sleep(150);
  try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { /* gone */ }
}

/* a scripted socket: every message kept, in order, with its arrival time */
export function connect(wsUrl) {
  return new Promise(resolve => {
    const ws = new WebSocket(wsUrl);
    ws.binaryType = 'arraybuffer';
    const c = { ws, msgs: [], closed: null, opened: false, error: null };
    ws.onopen = () => { c.opened = true; resolve(c); };
    ws.onmessage = e => c.msgs.push({ at: Date.now(), data: typeof e.data === 'string' ? (e.data === 'pong' ? 'pong' : JSON.parse(e.data)) : new Uint8Array(e.data) });
    ws.onclose = e => { c.closed = { code: e.code, reason: e.reason, at: Date.now() }; if (!c.opened) resolve(c); };
    ws.onerror = () => { c.error = true; if (!c.opened) { c.closed = c.closed || { code: 0, reason: 'refused', at: Date.now() }; resolve(c); } };   // Node's WebSocket fires error and no close for a refused upgrade
    c.send = d => ws.send(d);
    c.close = () => { try { ws.close(1000); } catch (e) { /* closed */ } };
    c.json = t => c.msgs.filter(m => m.data && m.data.t === t).map(m => m.data);
    c.bin = type => c.msgs.filter(m => m.data instanceof Uint8Array && (type === undefined || m.data[0] === type)).map(m => m.data);
  });
}
export async function until(fn, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 5000)) { const v = fn(); if (v) return v; await sleep(20); }
  return fn();
}
export { sleep };

/* a plain request with headers fetch will not send (Upgrade): { status, body } */
export function rawGet(url, headers) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { headers: headers || {} }, res => { let body = ''; res.on('data', d => body += d); res.on('end', () => resolve({ status: res.statusCode, body })); });
    req.on('upgrade', (res, socket) => { socket.destroy(); resolve({ status: 101, body: '' }); });
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(new Error('timeout')); });
  });
}

export function joinUrl(origin, q) {
  const u = new URL(origin.replace(/^http/, 'ws') + '/live/join');
  for (const [k, v] of Object.entries(q || {})) u.searchParams.set(k, v);
  return u.toString();
}

/* the outcome of a probe: every check with its known answer, printed and kept */
export function checker(name) {
  const rows = [];
  return {
    rows,
    check(what, ok, detail) { rows.push({ what, ok: !!ok, detail }); console.log((ok ? '  ok    ' : '  FAIL  ') + what + (detail !== undefined ? '   ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); },
    done(extra) {
      const fail = rows.filter(r => !r.ok).length;
      const out = path.join(cg, 'review', 'live', name + '.json');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, JSON.stringify(Object.assign({ probe: name, when: new Date().toISOString(), pass: !fail, rows }, extra || {}), null, 1));
      console.log(fail ? '\nFAIL ' + name + ': ' + fail + ' of ' + rows.length + ' checks failed' : '\nPASS ' + name + ': ' + rows.length + ' checks');
      return !fail;
    },
  };
}
