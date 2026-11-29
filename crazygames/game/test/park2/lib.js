/* SHARED BY THE PARK TWICE THE SIZE'S PROBES (briefs/PARK-2.md). The
   playground round's harness (game/test/park/lib.js: the page, the
   scripted hands and a line driven through the real game), writing to
   review/park2/, with the switch on the address and the lines of the
   new places (lines.js beside this). */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as P from '../park/lib.js';

export * from '../park/lib.js';
const here = path.dirname(fileURLToPath(import.meta.url));
export const dir2 = path.join(P.root, 'review', 'park2');
export const shots2 = path.join(dir2, 'shots');
fs.mkdirSync(shots2, { recursive: true });
let fails = 0;
export const say = (pass, msg) => { if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + msg); return pass; };
export const failed = () => fails;
export const writeJson = (file, out) => fs.writeFileSync(path.join(dir2, file), JSON.stringify(out, null, 1));
export const finish = async (env, file, out) => { if (file) writeJson(file, out); if (env) await env.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0); };

/* the new places' lines, beside the playground's own, as window.__hands.lines2 in the page */
export async function loadLines2(page) {
  const ls = fs.readFileSync(path.join(here, 'lines.js'), 'utf8');
  await page.evaluate(async ls => {
    const mod = src => import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    const L = await mod(ls), P = await import('/src/park/layout.js');
    window.__hands.lines2 = L.parkLines2(P.PARK, P.PARK2, window.__hands.H, window.__hands.lines);
    Object.assign(window.__hands.lines, window.__hands.lines2);
  }, ls);
}
/* a page on the title with an empty save and the switch on */
export async function parkPage2(env, vp, query, opts) {
  const pg = await P.parkPage(env, vp, 'park=2' + (query ? '&' + query : ''), opts);
  await loadLines2(pg.page);
  return pg;
}
