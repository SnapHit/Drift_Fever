/* THE SIZES AN IPHONE'S SAFARI GIVES A PAGE (briefs/IPHONE.md 1), in CSS
   pixels, with the safe-area insets [top, right, bottom, left] the page
   reads through env(safe-area-inset-*). Sources, all read 7 December
   2026, are in review/iphone/REPORT.md; `src` says which rows are a
   source's own figure and which are derived from one (and how).
   safari: 'tab' in Safari with its bars showing, 'home' opened from the
   Home Screen (no bars, navigator.standalone true), null not an iPhone.
   touch: a touch screen. */
export const SIZES = [
  /* on its side, Safari's bars showing, the landscape tab bar on: the least room */
  { name: 'SE 1st gen, side, tab bar',        w: 568, h: 270, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'gist (iOS 15.5)' },
  { name: '17 Pro, side, tab bar',            w: 874, h: 292, sa: [0, 62, 20, 62], safari: 'tab',  src: 'issue 75 (measured, Safari, iPhone 17 Pro)' },
  { name: '15 and 16, side, tab bar',         w: 852, h: 310, sa: [0, 59, 21, 59], safari: 'tab',  src: 'gist (310 high; the width there, 743, is the room between the insets)' },
  { name: '14 class (390), side, tab bar',    w: 844, h: 307, sa: [0, 47, 21, 47], safari: 'tab',  src: 'derived: 390 less the 83 the 15 loses' },
  { name: 'SE 3rd gen, side, tab bar',        w: 667, h: 325, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'gist (iOS 17.2)' },
  { name: 'Pro Max, side, tab bar',           w: 956, h: 330, sa: [0, 62, 21, 62], safari: 'tab',  src: 'derived: 440 less the 110 the 17 Pro loses' },
  { name: '15 Plus, side, tab bar',           w: 932, h: 347, sa: [0, 59, 21, 59], safari: 'tab',  src: 'gist (347 high)' },
  /* on its side without the landscape tab bar: no source gives the height, so the two heights either side of the very short screen's 340 px line and one well over it */
  { name: '15 and 16, side, no tab bar (low)',  w: 852, h: 340, sa: [0, 59, 21, 59], safari: 'tab', src: 'bracket: no source' },
  { name: '15 and 16, side, no tab bar (high)', w: 852, h: 341, sa: [0, 59, 21, 59], safari: 'tab', src: 'bracket: no source' },
  { name: '17 Pro, side, no tab bar (guess)',   w: 874, h: 352, sa: [0, 62, 20, 62], safari: 'tab', src: 'bracket: no source' },
  /* on its side with no bars: from the Home Screen */
  { name: 'SE 3rd gen, side, Home Screen',    w: 667, h: 375, sa: [0, 0, 0, 0],    safari: 'home', src: 'screen size' },
  { name: '15 and 16, side, Home Screen',     w: 852, h: 393, sa: [0, 59, 21, 59], safari: 'home', src: 'screen size, useyourloaf insets' },
  { name: '16 Pro and 17 Pro, side, Home Screen', w: 874, h: 402, sa: [0, 62, 21, 62], safari: 'home', src: 'screen size, useyourloaf insets' },
  { name: 'Pro Max, side, Home Screen',       w: 956, h: 440, sa: [0, 62, 21, 62], safari: 'home', src: 'screen size, useyourloaf insets' },
  /* upright in Safari: the bottom address bar expanded (the least), compact, and minimised */
  { name: 'SE 3rd gen, upright, bar expanded', w: 375, h: 547, sa: [0, 0, 0, 0],   safari: 'tab',  src: 'gist (iOS 17.2)' },
  { name: '17 Pro, upright, bottom bar expanded', w: 402, h: 654, sa: [0, 0, 0, 0], safari: 'tab', src: 'knobs PR 42 (iOS 26.5 simulator)' },
  { name: '15 and 16, upright, bar expanded', w: 393, h: 659, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'gist' },
  { name: '17 Pro, upright, compact bar',     w: 402, h: 714, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'knobs PR 42 (iOS 26.5 simulator)' },
  { name: '15 Plus, upright, bar expanded',   w: 430, h: 739, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'gist' },
  { name: '17 Pro, upright, bar minimised',   w: 402, h: 754, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'knobs PR 42 (iOS 26.5 simulator)' },
  { name: 'Pro Max, upright, compact bar',    w: 440, h: 796, sa: [0, 0, 0, 0],    safari: 'tab',  src: 'derived: 956 less the 160 the 17 Pro loses' },
  /* upright from the Home Screen */
  { name: 'SE 3rd gen, upright, Home Screen', w: 375, h: 667, sa: [20, 0, 0, 0],   safari: 'home', src: 'screen size' },
  { name: '15 and 16, upright, Home Screen',  w: 393, h: 852, sa: [59, 0, 34, 0],  safari: 'home', src: 'screen size, useyourloaf insets' },
  { name: 'Pro Max, upright, Home Screen',    w: 440, h: 956, sa: [62, 0, 34, 0],  safari: 'home', src: 'screen size, useyourloaf insets' },
  /* not an iPhone: these must not get worse (briefs/IPHONE.md 4) */
  { name: 'desktop 1280x720',                 w: 1280, h: 720, sa: [0, 0, 0, 0],   safari: null, touch: false, src: 'the brief' },
  { name: 'CrazyGames 800x450',               w: 800, h: 450, sa: [0, 0, 0, 0],    safari: null, touch: false, src: 'the brief' },
  { name: 'Android, side 844x390',            w: 844, h: 390, sa: [0, 0, 0, 0],    safari: null, touch: true,  src: 'the brief' },
  { name: 'Android, upright 390x844',         w: 390, h: 844, sa: [0, 0, 0, 0],    safari: null, touch: true,  src: 'the brief' },
];
export const tagOf = s => s.w + 'x' + s.h + (s.safari === 'home' ? 'h' : s.safari ? 's' : s.touch ? 't' : 'd');
