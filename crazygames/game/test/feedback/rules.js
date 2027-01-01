/* THE QUESTION'S RULES, in Node (src/feedback/rules.js): what a message may
   say, and what is taken out of typed words, in the game's three languages.
   Known answer: the raw words, not scrubbed, are caught holding every one
   of the contact details.   node game/test/feedback/rules.js */
import { ANSWERS, ANSWER_NAMES, GONE, REASONS, REASON_NAMES, SAY, answerName, isReason, parseSay, placeOf, placeName, scrub } from '../../src/feedback/rules.js';
import { CAREER } from '../../src/loop/modes.js';
import { LOOP } from '../../src/tune.js';
let bad = 0, n = 0; const say = (ok, s, x) => { n++; if (!ok) { bad++; console.log('FAIL ' + s + (x === undefined ? '' : ' ' + JSON.stringify(x))); } };

/* the message */
for (const a of ANSWERS) say(parseSay('phone|zh|c:4|1b0c698|' + a).a === a && !!ANSWER_NAMES[a], 'an answer parses: ' + a);
/* a reason after an answer (1 January 2027): an answer of its own, for the answers that have them and no other */
for (const [a, rs] of Object.entries(REASONS)) { say(ANSWERS.includes(a) && !isReason(a) && rs.length === 5, 'an answer with reasons: ' + a); for (const r of rs) { const m = parseSay('phone|zh|c:4|1b0c698|' + a + '.' + r); say(m && m.a === a + '.' + r && m.words === null && isReason(m.a) && !!REASON_NAMES[r] && answerName(m.a) === ANSWER_NAMES[a] + ', ' + REASON_NAMES[r], 'a reason parses: ' + a + '.' + r, m); } }
say(parseSay('phone|zh|c:4|1b0c698|steering.slow|a few words').words === 'a few words' && answerName('hard') === 'Too hard', 'and may have words after it');
for (const x of ['hard.slow', 'steering.', '.slow', 'steering.rude', 'steering.slow.hold', 'steering.length', 'constructor.slow', '__proto__.slow', 'steering slow']) say(parseSay('phone|en|c:4|1b0c698|' + x) === null, 'no reason: ' + x);
for (let i = 0; i < CAREER.length; i++) say(!!parseSay('desktop|en|' + placeOf('career', i) + '|1b0c698|hard'), 'career track ' + (i + 1));
for (const r of LOOP.RIVALS || []) say(placeOf('battle', 0, r.id) === r.id && /^Rival race \d$/.test(placeName(r.id)), 'rival ' + r.id);
say(placeOf('daily') === 'daily' && placeOf('lab') === 'lab' && placeOf('versus') === '' && placeOf('career', 24) === '' && placeName('c:0') === 'Career track 1', 'places');
const W = parseSay('phone|es|daily|dev|broke|a|b | c'); say(W && W.words === 'a|b | c' && parseSay('phone|es|daily|dev|broke').words === null && parseSay('phone|es|daily|dev|broke|').words === '', 'typed words may hold a bar', W);
for (const t of ['', null, 7, 'phone|en|c:4|1b0c698', 'tv|en|c:4|1b0c698|hard', 'phone|fr|c:4|1b0c698|hard', 'phone|en|c:24|1b0c698|hard', 'phone|en|r7|1b0c698|hard', 'phone|en|c:4|<b>|hard', 'phone|en|c:4|1b0c698|rude', 'phone|en|c:4|1b0c698|hard|' + 'x'.repeat(SAY.BODY_MAX)]) say(parseSay(t) === null, 'refused: ' + String(t).slice(0, 40));

/* taken out: [the words, what must not be left in them, what must be] */
const OUT = [
  ['email me at kid.smith99@gmail.com please', 'kid.smith', 'please'], ['kid @ example . com', null, ''], ['KID@EXAMPLE.CO.UK is me', 'KID@', 'is me'], ['kid (at) gmail (dot) com', 'gmail', ''], ['write to kid at gmail dot com ok', 'gmail', 'ok'],
  ['mi correo es ana_perez@hotmail.com.mx gracias', 'ana_perez', 'gracias'], ['ana arroba gmail punto com', 'gmail', ''], ['我的邮箱12345678@qq.com谢谢', '12345678', '谢谢'], ['ｋｉｄ＠ｇｍａｉｌ．ｃｏｍ', 'gmail', ''],
  ['call 0412 345 678 now', '345', 'now'], ['+61 (4) 1234-5678', '1234', ''], ['555-1234', '555', ''], ['my number is 0412.345.678', '345', 'number'], ['电话１３８００１３８０００', '138', '电话'], ['一三八零零一三八零零零', '八零零', ''], ['0️⃣4️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣', '0', ''], ['zero four one two three four five six seven', 'four one', ''], ['cinco cinco uno dos tres cuatro cinco seis', 'dos tres', ''],
  ['see https://evil.example/x?y=1 lol', 'evil', 'lol'], ['www.evil.example is good', 'evil', 'is good'], ['go to evil.com/free now', 'evil', 'now'], ['join discord.gg/abc123', 'abc123', 'join'], ['bit.ly/3xYz', '3xYz', ''], ['evil dot com', 'evil', ''], ['javascript://alert(1) hm', 'alert', 'hm'],
  ['加我微信 abc12345 一起玩', 'abc12345', '一起玩'], ['微信号：coolkid', 'coolkid', ''], ['QQ 123456789', '123456', ''], ['my insta is cool.kid', 'cool.kid', ''], ['mi instagram es ana.perez', 'ana.perez', ''], ['snap: coolkid99', 'coolkid', ''], ['follow @cool_kid pls', 'cool_kid', 'pls'], ['我微信coolkid', 'coolkid', ''], ['me  llamo   Ana', 'Ana', ''], ['kid   at   gmail   dot   com', 'gmail', ''], ['mi insta es ana_p', 'ana_p', ''],
  ['my name is Kid Smith and it is too hard', 'Smith', 'and it is too hard'], ['hi my names kid', 'kid', 'hi my names'], ["My name's Kid", 'Kid', ''], ['me llamo Ana Pérez, más pistas', 'Pérez', 'más pistas'], ['mi nombre es Luis', 'Luis', ''], ['我叫小明，太难了', '小明', '太难了'], ['我的名字是王小明', '小明', ''],
];
let raw = 0; for (const [t, no, yes] of OUT) { const s = scrub(t); say((no === null || !s.toLowerCase().includes(no.toLowerCase())) && (!yes || s.includes(yes)) && (yes || s === '' || s.includes(GONE)), 'taken out: ' + t, s); if (no && t.normalize('NFKC').replace(/[\ufe0f\u20e3]/g, '').toLowerCase().includes(no.toLowerCase())) raw++; }
say(raw === OUT.filter(o => o[1]).length, 'known answer: the raw words hold all of them', raw);
/* and what people really say stays as it was */
const KEEP = ['the steering is too twitchy at high speed', 'I scored 24123 and lost to Kestrow by 312 points!', 'too hard on track 3, 5 and 7', 'it lags on my phone (Pixel 6a) after 10 minutes', 'more cars please!!! 🚗🔥', 'make it faster. 200 km/h is slow', 'good game.more tracks', 'fix it.so good', 'add a discord server', 'my snap back to the track is weird', 'the name on the board is not mine', 'soy malo en las curvas', '我的车太慢', '加速太慢了', 'my car is too slow', 'I like the music, 10/10', 'at the start it froze', 'la dirección es muy sensible, no me gusta', 'se traba en la pista 4.es divertido', 'más autos y más circuitos por favor', '¡Ñandú! está bueno.es muy rápido', '转向太灵敏了，希望能调', '第3关太难了，跑了20次都没有3颗星', '希望增加更多赛道和车辆', '卡顿，闪退两次！', '为什么没有倒车？真的很需要；谢谢', 'one two three go', 'driftfever.com is slow at school', 'ok', '👍', 'line is too thin', 'Q and E are swapped', 'race 1 vs 2 vs 3 vs 4'];
for (const t of KEEP) { const s = scrub(t); say(s === t.replace(/\ufe0f/g, ''), 'left alone: ' + t, s); }
/* the shape of it */
say(Array.from(scrub('很'.repeat(500))).length === SAY.WORDS && Array.from(scrub('🚗'.repeat(300))).length === SAY.WORDS, 'cut at ' + SAY.WORDS + ' characters, never through one');
say(scrub('half \ud83d a car') === 'half a car' && scrub('a\nb\r\n\tc') === 'a b c' && scrub('  ') === '' && scrub('...!!') === '' && scrub(null) === '' && scrub('kid@gmail.com') === '' && scrub('kid@gmail.com 0412345678') === '', 'one line; nothing for nothing, or for contact details alone');
say(!/[\u200b-\u200f\u202a-\u202e]/.test(scrub('abc\u202egnp.exe\u200b')) && scrub('k\u200bi\u200bd\u200b@gmail.com hi') === GONE + ' hi', 'nothing unseen left in it, and unseen letters hide nothing', scrub('k\u200bi\u200bd\u200b@gmail.com hi'));
say(scrub(scrub('ring 0412 345 678 or kid@gmail.com, thanks')) === scrub('ring 0412 345 678 or kid@gmail.com, thanks'), 'the same twice, as the phone and then the Worker do it');
{ const t0 = performance.now(); for (const s of ['1 '.repeat(350), 'a.'.repeat(350), 'a@'.repeat(350), '('.repeat(700), 'zero '.repeat(140), 'qq'.repeat(350), 'a-'.repeat(350) + '.', 'www.'.repeat(175)]) scrub(s); const ms = performance.now() - t0; say(ms < 200, 'nothing typed can hold it up', ms); }
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'PASS feedback/rules: ' + n + ' checks'); process.exit(bad ? 1 : 0);
