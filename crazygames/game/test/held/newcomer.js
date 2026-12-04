/* MEASURE 2, NEWCOMERS (briefs/HELD-TURN.md): cars2/newcomer.js as it
   stands (the same ten strangers on the slider and pedals, career track
   1, Pro track 1, Legend track 5 and three minutes in the park, in the
   page), with a variant put into CARS2.CAR in the page (its --extra,
   extra.js), its file moved to review/held/newcomer-<variant>.json and
   review/cars2 restored. Every other argument is passed on (--configs,
   --contexts, --sides, --runs).

   node game/test/held/newcomer.js --variant v [--name part] [cars2/newcomer.js's arguments] */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..');
const args = process.argv.slice(2), i = args.indexOf('--variant'), j = args.indexOf('--name');
const variant = i >= 0 ? args[i + 1] : 'shipped', name = j >= 0 ? args[j + 1] : null;   // --name: the file's suffix, for a run in parts
const rest = args.filter((_, k) => k !== i && k !== i + 1 && k !== j && k !== j + 1);
const extra = spawnSync(process.execPath, [path.join(here, 'extra.js'), variant], { encoding: 'utf8' }).stdout.trim();
const out = 'held-' + variant;
const r = spawnSync(process.execPath, [path.join(root, 'game/test/cars2/newcomer.js'), '--extra', extra, '--out', out, ...rest], { cwd: root, stdio: 'inherit' });
const from = path.join(root, 'review/cars2/newcomer-' + out + '.json'), to = path.join(root, 'review/held/newcomer-' + variant + (name ? '-' + name : '') + '.json');
if (fs.existsSync(from)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to); console.log('written ' + path.relative(root, to)); }
spawnSync('git', ['checkout', '--', 'review/cars2'], { cwd: root, stdio: 'inherit' });
process.exit(r.status || 0);
