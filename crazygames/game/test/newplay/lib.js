/* SHARED BY THE NEW PLAYER'S PROBES (briefs/NEW-PLAYER.md). A side is
   this branch or main out of git (first/lib.js extracts it, as
   look/switch.js and park/same.js do); each side serves its own game/.

   server(side)                  { url, close }
   browser(opts)                 a Chromium: WebGL 2 in software, or with opts.webgpu the
                                 sandbox's WebGPU (webgpu/lib.js ARGS)
   context(browser, vp, touch)   an empty profile at that size, a phone's touch with it
   until(page, fn, ms)           polls the page from outside (the WebGPU pages' rule)
   touchHold(page, x, y, ms)     a real finger down, held, lifted (CDP touch events)
   touchAt(page, sel)            the centre of an element
   saveOf(page)                  the save as localStorage holds it, parsed (null for none)
   say, failed, writeJson, dir (review/newplay/)

   Run from crazygames/ with PLAYWRIGHT_BROWSERS_PATH set. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { extractMain, mainCommit, mainRef } from '../first/lib.js';
import { ARGS as GPU_ARGS, FAKE } from '../webgpu/lib.js';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..', '..', '..');   // crazygames/
export const dir = path.join(root, 'review', 'newplay');
fs.mkdirSync(dir, { recursive: true });
export { extractMain, mainCommit, mainRef, FAKE };

let fails = 0;
export const say = (pass, text) => { if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + text); return pass; };
export const failed = () => fails;
export function writeJson(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 1)); }

export const PHONE = { width: 390, height: 844 };
export const PHONE_SIDE = { width: 844, height: 390 };
export const CG = { width: 800, height: 450 };
export const DESKTOP = { width: 1280, height: 720 };

export function sideDir(name) { return name === 'main' ? extractMain() : root; }
export async function server(name) {
  const S = await import(pathToFileURL(path.join(sideDir(name), 'game', 'test', 'feel', 'serve.js')).href + '?' + name);
  const { server: srv, url } = await S.serveGame();
  return { url, close: () => srv.close() };
}
export function findChromium() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (base && fs.existsSync(base)) for (const d of fs.readdirSync(base)) { const p = path.join(base, d, 'chrome-linux', 'chrome'); if (d.startsWith('chromium-') && fs.existsSync(p)) return p; }
  return undefined;
}
export function browser(opts) {
  return chromium.launch({ executablePath: findChromium(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(opts && opts.webgpu ? GPU_ARGS : []), ...((opts && opts.args) || [])] });
}
export async function context(b, vp, touch) {
  return b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, hasTouch: !!touch, isMobile: !!touch });
}
export async function until(page, fn, ms, every = 100, arg) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, every))) if (await page.evaluate(fn, arg).catch(() => false)) return true;
  return false;
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));

const cdps = new WeakMap();
async function cdp(page) { if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page)); return cdps.get(page); }
/* the fingers on the glass, per page: every touch event carries all of them (CDP adds, moves and lifts
   one point at a time by comparing with the event before) */
const fingers = new WeakMap();
async function touchSend(page) {
  const s = await cdp(page), F = fingers.get(page), pts = [...F.values()];
  await s.send('Input.dispatchTouchEvent', pts.length ? { type: F.started ? 'touchMove' : 'touchStart', touchPoints: pts } : { type: 'touchEnd', touchPoints: [] });
  F.started = pts.length > 0;
}
export async function fingerDown(page, id, x, y) {
  if (!fingers.has(page)) fingers.set(page, Object.assign(new Map(), { started: false }));
  const F = fingers.get(page), s = await cdp(page);
  F.set(id, { x, y, id });
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...F.values()] });
  F.started = true;
}
export async function fingerMove(page, id, x, y) { const F = fingers.get(page); if (!F || !F.has(id)) return; F.set(id, { x, y, id }); await touchSend(page); }
export async function fingerUp(page, id) { const F = fingers.get(page); if (!F || !F.has(id)) return; F.delete(id); await touchSend(page); }
/* a finger: down at (x, y), moved along path [[x, y, ms], ...] if given, held ms, lifted */
export async function touchHold(page, x, y, ms, pathPts, id = 1) {
  await fingerDown(page, id, x, y);
  for (const [nx, ny, w] of pathPts || []) { await sleep(w); await fingerMove(page, id, nx, ny); }
  await sleep(ms);
  await fingerUp(page, id);
}
export async function touchAt(page, sel) {
  return page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, sel);
}
export async function saveOf(page) {
  return page.evaluate(() => { try { const k = Object.keys(localStorage).find(k => /^driftfever\.cg\.save\./.test(k)); return k ? JSON.parse(localStorage.getItem(k)) : null; } catch (e) { return { error: String(e) }; } });
}
