/* THE RESULTS' REASON TO GO AGAIN (the first fifteen minutes, 5 December
   2026): the line under GO AGAIN says how far the run fell short of its
   next star. In Node, on loop/modes.js againLine, with track 1's own
   targets (380, 900, 1,580) and the journey's own first run (1,538).
   Known answer: the line as it was ("DRIFT / BRAKE, Enter or R") names no
   shortfall, caught by the same test.

   node game/test/first15/again.js */
import { againLine } from '../../src/loop/modes.js';
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const T = [380, 900, 1580];
const names = (line, short, star) => new RegExp('^' + short + ' more points? for ' + star + ' stars?$').test(line);
const cases = [[1538, '42', 3], [0, '380', 1], [379.2, '1', 1], [380, '520', 2], [899, '1', 2], [900, '680', 3]];
for (const [score, short, star] of cases) say(names(againLine(score, T), short, star), score + ' points: "' + againLine(score, T) + '"');
say(againLine(200, T) === '180 more points for 1 star', 'one star is singular: "' + againLine(200, T) + '"');
say(againLine(1580, T) === 'Enter or R' && againLine(9999, T) === 'Enter or R', 'three stars won: no shortfall, the keys ("' + againLine(1580, T) + '")');
say(againLine(1234567 - 2000000, [2000000]).includes(','), 'thousands are grouped: "' + againLine(0, [2000000]) + '"');
say(!names('DRIFT / BRAKE, Enter or R', '42', 3), 'known answer: the old line names no shortfall, caught');
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
