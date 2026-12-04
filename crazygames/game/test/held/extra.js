/* A variant (variants.js) as cars2's probes take it: --extra, CARS2.CAR's
   entries for the four paid cars (cars2/newcomer.js puts them into the
   page, cars2/held.js and walls.js layer them in Node).
   node game/test/held/extra.js v   prints the JSON */
import { variantFor } from './variants.js';
const v = process.argv[2] || 'shipped';
const out = {};
for (const car of ['hatch', 'tourer', 'fastback', 'driftbuild']) { const x = variantFor(v, car); if (x) out[car] = x; }
console.log(JSON.stringify(out));
