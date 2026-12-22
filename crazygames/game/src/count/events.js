/* WHAT IS COUNTED (22 December 2026, by the author's word: "Count players
   anonymously": counts of visits and play, with no accounts, cookies or
   personal data). The one list, read by the game (count.js) and by the
   Worker (worker/index.js), which drops anything not on it. Each count is
   a number that goes up on a day, kept with the kind of device and the
   game's language and nothing else: no identifier, no address, no name,
   no country, nothing that ties two counts to one person.

   visit.*   the game opened: new (never here before), same (again the same
             day), d1 (the day after the first visit), week (two to seven
             days after it), later (after that, or a save from before the
             counting began)
   first.*   once a device: its first drift held, the first long one, the
             first run begun, the first one finished, the first star, and
             star2m, that star inside two minutes of the first page
   run.*     a run begun, and end.* one driven to its end, by kind
   stay.*    minutes on the page while it could be seen, as each is passed */
export const EVENTS = [
  'visit.new', 'visit.same', 'visit.d1', 'visit.week', 'visit.later',
  'first.drift', 'first.hold', 'first.run', 'first.finish', 'first.star', 'first.star2m',
  'run.career', 'run.daily', 'run.lab', 'run.battle', 'end.career', 'end.daily', 'end.lab', 'end.battle',
  'stay.1', 'stay.3', 'stay.10',
];
export const DEVICES = ['phone', 'desktop'];
export const COUNT_LANGS = ['en', 'es', 'zh'];
export const COUNT = {
  PATH:       '/live/count',
  BODY_MAX:   400,      // characters in one message; the longest the game sends is under 300
  EVENTS_MAX: 16,       // counts in one message
};
/* the message: 'phone|en|visit.new,run.career'. Returns { device, lang, events } or null for anything else */
export function parseCount(text) {
  if (typeof text !== 'string' || !text || text.length > COUNT.BODY_MAX) return null;
  const p = text.split('|');
  if (p.length !== 3 || !DEVICES.includes(p[0]) || !COUNT_LANGS.includes(p[1])) return null;
  const ev = p[2].split(',');
  if (!ev.length || ev.length > COUNT.EVENTS_MAX || !ev.every(e => EVENTS.includes(e))) return null;
  return { device: p[0], lang: p[1], events: ev };
}
