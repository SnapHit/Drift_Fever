/* NAMES IN THE LIVE PARK (briefs/PARK-LIVE.md 3). The first time, a
   generated name (an adjective, an animal and a number, "Amber Fox 27"),
   so nobody has to type; a player may type their own in the park's list:
   2 to 16 characters, letters, numbers and spaces. A name holding a
   blocked word (live/blocked.js) becomes a generated one, here on the
   sender's phone and again in the room, which runs this same file.
   No storage here: the game keeps the name on the device (live/ui.js). */
import { PARTS, WORDS } from './blocked.js';

export const NAMES = {
  MIN: 2, MAX: 16,
  ADJ: ['Amber', 'Swift', 'Lucky', 'Neon', 'Turbo', 'Silver', 'Crimson', 'Cosmic', 'Rapid', 'Sunny', 'Misty', 'Jolly',
    'Brave', 'Clever', 'Fizzy', 'Wild', 'Mellow', 'Rocket', 'Frosty', 'Golden', 'Lunar', 'Solar', 'Dusty', 'Zippy',
    'Velvet', 'Copper', 'Coral', 'Indigo', 'Minty', 'Stormy', 'Breezy', 'Chilli'],
  ANIMAL: ['Fox', 'Owl', 'Wombat', 'Koala', 'Gecko', 'Otter', 'Panda', 'Falcon', 'Tiger', 'Lynx', 'Moose', 'Dingo',
    'Emu', 'Kiwi', 'Orca', 'Badger', 'Hawk', 'Puma', 'Yak', 'Quokka', 'Numbat', 'Bilby', 'Heron', 'Raven',
    'Shark', 'Seal', 'Crab', 'Wolf', 'Hare', 'Magpie', 'Galah', 'Lizard'],
};

/* a typed name tidied (spaces trimmed and single), or null when it is not one we take */
export function cleanName(raw) {
  const s = String(raw === undefined || raw === null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (s.length < NAMES.MIN || s.length > NAMES.MAX) return null;
  if (!/^[A-Za-z0-9 ]+$/.test(s)) return null;
  if (!/[A-Za-z]/.test(s)) return null;   // at least one letter: "27" is not a name
  return s;
}

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
export function isBlocked(name) {
  const low = String(name || '').toLowerCase();
  const read = low.replace(/[0-9]/g, d => LEET[d] || d);
  const joined = read.replace(/[^a-z]/g, ''), joinedRaw = low.replace(/[^a-z]/g, '');
  for (const p of PARTS) if (joined.includes(p) || joinedRaw.includes(p)) return true;
  const words = new Set(read.split(/[^a-z]+/).concat(low.split(/[^a-z]+/)).filter(Boolean));
  for (const w of WORDS) if (words.has(w)) return true;
  return false;
}

/* rnd: a function giving 0 to 1 (Math.random by default) */
export function generatedName(rnd) {
  const r = rnd || Math.random;
  for (let k = 0; k < 50; k++) {
    const n = NAMES.ADJ[Math.floor(r() * NAMES.ADJ.length)] + ' ' + NAMES.ANIMAL[Math.floor(r() * NAMES.ANIMAL.length)] + ' ' + (10 + Math.floor(r() * 90));
    if (n.length <= NAMES.MAX && !isBlocked(n)) return n;
  }
  return 'Driver ' + (10 + Math.floor(r() * 90));
}

/* the name a player will go by: theirs when it is one we take and not blocked, else a generated one */
export function nameFor(raw, rnd) {
  const c = cleanName(raw);
  return c && !isBlocked(c) ? c : generatedName(rnd);
}
