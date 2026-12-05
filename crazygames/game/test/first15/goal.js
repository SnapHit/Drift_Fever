/* THE GOAL ON THE SCREEN IN A RUN (the first fifteen minutes, 5 December
   2026): the line under the total names the next star's points, live. In
   Node, on loop/modes.js goalLine, with track 1's own targets (380, 900,
   1,580). Known answer: the line as it was (the best, or nothing on a
   first run) names no star at any score, caught by the same test.

   node game/test/first15/goal.js */
import { goalLine } from '../../src/loop/modes.js';
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const T = [380, 900, 1580], old = (score, targets, best) => best ? 'best ' + best : '';
const want = [[0, '380 for 1 star'], [379, '380 for 1 star'], [380, '900 for 2 stars'], [899.9, '900 for 2 stars'], [900, '1,580 for 3 stars'], [1579, '1,580 for 3 stars']];
for (const [score, line] of want) say(goalLine(score, T, 0) === line, 'a first run at ' + score + ': "' + goalLine(score, T, 0) + '"');
say(goalLine(1580, T, 0) === '3 stars', 'a first run with all three: "' + goalLine(1580, T, 0) + '"');
say(goalLine(500, T, 1538) === '900 for 2 stars', 'two stars held here, 500 so far: the next star of this run ("' + goalLine(500, T, 1538) + '")');
say(goalLine(1600, T, 1538) === 'best 1538', 'all three in this run with a best held: "' + goalLine(1600, T, 1538) + '"');
say(goalLine(0, T, 2100) === 'best 2100' && goalLine(1200, T, 2100) === 'best 2100', 'three stars already won here: the best to beat, as before ("' + goalLine(0, T, 2100) + '")');
say(goalLine(700, null, 0) === '' && goalLine(700, null, 640) === 'best 640', 'no targets (a race): as before');
say(want.every(([score]) => !/star/.test(old(score, T, 0)) && !/star/.test(old(score, T, 1538))), 'known answer: the old line names no star at any score, caught');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
