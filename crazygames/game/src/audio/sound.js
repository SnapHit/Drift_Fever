/* SOUND: the engine and the tyres, from two recordings the author chose
   (8 November 2026, after three rounds of synthesis that sounded like a
   fly, a buzz and a whistle). Both are from Pixabay, recorded in ASSETS.md.
   game/assets/audio/ holds what was cut from them, 24 kHz mono WAV, so a
   loop joins without the gap an MP3's padding would leave:

     engine-start.wav   the engine cranking and catching, played once as
                        a run's countdown starts
     engine-idle.wav    a V8 idling, cut into a seamless loop: the engine
                        for the whole run, pitched up with the revs
     drift-loop.wav     a real car drifting, cut into a seamless loop: the
                        tyres, louder with the drift angle and the speed

   The revs come from the speed through a gearbox of SOUND.GEARS: each
   gear runs from SHIFT_RPM to MAX_RPM, so the note climbs, drops at a
   shift, and climbs again; wheelspin and a slide add revs. The idle loop
   is played at a rate that rises with the revs (up to PITCH_MAX times),
   through a low pass that opens and a level that grows, so the idle
   becomes a rev without turning into a chipmunk.

   Nothing here touches the physics: it reads the car once a frame. The
   AudioContext starts on the first tap or key (browsers allow sound only
   after one), the recordings are fetched and decoded then (silent until
   they arrive, and silent for good if they cannot be), it is suspended
   while the page is hidden, and a mute switch sets the master level to
   nothing and is remembered on the device (localStorage, in try/catch).
   Wall hits play one of the author's two crash recordings by force; the
   engine blends from the idle loop into a loop cut from his supercar
   revs recording as the revs rise (four steady stretches, flattened to
   one pitch and joined), and its first rev plays once at GO; a
   grind (filtered noise) runs while the car slides along a barrier; the
   score and menu sounds are short synthesised tones; the music is the
   live game's own four tracks. Every number of taste is in SOUND. */

export const SOUND = {
  MASTER:        0.4,      // the overall level of the sound effects (about 5 dB down after play on 8 November: too loud against the music)
  ENGINE:        0.2,      // the engine's level at idle (the engine family about 4.5 dB down after play on 8 November, and 20 per cent quieter again by the author's word on 8 December: 0.25, 0.13, 0.4, 0.25 and 0.33 before)
  ENGINE_REV:    0.104,     // and how much louder at the limiter
  START:         0.32,      // the starter and catch at a countdown
  TYRES:         0.55,     // the drift recording's level at a full slide
  IDLE_RPM:      650,
  SHIFT_RPM:     1900,     // where a gear starts after an upshift
  MAX_RPM:       3900,     // where it shifts up
  GEARS:         [0, 15, 28, 42, 58, 80],   // m/s at the top of gears one to five (the last is the ceiling)
  SLIDE_RPM:     700,      // revs added at a full rear slide or wheelspin
  RPM_EASE:      0.09,     // s for the revs to follow
  PITCH_MAX:     2.1,      // the idle recording's playback rate at the limiter: higher and it turns into a toy
  CUTOFF:        [900, 5000],   // Hz, the engine's low pass from idle to the limiter
  SQUEAL_FROM:   9,        // degrees of slide before the tyres sing
  SQUEAL_FULL:   36,       // degrees at full voice
  SQUEAL_PITCH:  [0.94, 1.08],  // the drift recording's playback rate, from a light slide to a deep one
  HISS:          0.05,     // a little road noise at speed under everything
  HISS_HZ:       520,
  SPEED_FULL:    18,       // m/s at which the tyres reach full voice
  FADE:          0.25,     // s to fade in or out
  LOAD:          0.2,     // the engine under load (a loop from the supercar revs recording) at the limiter
  LOAD_FROM:     [0.3, 0.75],   // share of the rev range over which the load loop takes over from the idle
  LOAD_RATE:     [0.6, 1.0],  // the load loop's playback rate across the rev range (it was recorded high)
  LAUNCH:        0.264,     // the first rev of the supercar recording, once, at GO
  HIT:           [0.25, 0.9],   // a wall hit's level from a touch to a hard hit
  HIT_FULL:      14,       // m/s of speed lost at which a hit is at full level
  HIT_GAP:       0.18,     // s at least between two hit sounds
  SCRAPE:        0.16,     // the grind while the car slides along a barrier
  UI:            0.35,     // score and menu sounds
  LIVE:          { HORN: 0.9, WHOOSH: 0.8 },
  HORNS:         ['horn-1.wav', 'horn-2.wav', 'horn-3.wav', 'horn-4.wav', 'horn-5.wav'],   // the live park's horns, real recordings the author chose from Pixabay (12 December 2026; ASSETS.md): one a seat, so a horn says who it is (seat 1 the first, round again after five). Fetched after the other recordings; until then, the synthesised two notes   // the live park's horn (at its nearest) and pass through whoosh, as shares of UI (briefs/PARK-LIVE.md)
  MUSIC:         0.384,    // the music's level (20 per cent louder by the author's word on 8 December 2026; was 0.32)
  MUSIC_FILES:   ['music/track-2.m4a', 'music/track-4.m4a', 'music/track-3.m4a', 'music/track-1.m4a', 'music/track-5.m4a'],   // the game's own tracks, beside the page, played in this order from the first and round again, by the author's word (6 December 2026): gospel, the main theme (track-2), east coast rap (track-4), west coast rap (track-3), disco (track-1), then R&B and soul, the theme's early concept, "London 1" (track-5, added the same day, last before the loop). Name them by style, not number
  MUSIC_KEY:     'driftfever.cg.music.v1',
  FILES:         { start: 'engine-start.wav', idle: 'engine-idle.wav', drift: 'drift-loop.wav', load: 'engine-load.wav', launch: 'engine-launch.wav', hitLight: 'hit-light.wav', hitHard: 'hit-hard.wav', hitHard2: 'hit-hard-2.wav' },
  KEY:           'driftfever.cg.sound.v1',
};

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* The revs for a speed: which gear, and how far up it. */
export function rpmFor(speed) {
  const G = SOUND.GEARS, v = Math.max(0, speed);
  let g = 1; while (g < G.length - 1 && v > G[g]) g++;
  const lo = G[g - 1], hi = G[g], f = clamp01((v - lo) / Math.max(1e-6, hi - lo));
  const from = g === 1 ? SOUND.IDLE_RPM : SOUND.SHIFT_RPM;
  return { rpm: from + (SOUND.MAX_RPM - from) * f, gear: g };
}

/* decodeAudioData as a promise, for the older Safari that only calls back */
function decode(ctx, data) {
  return new Promise((res, rej) => { const p = ctx.decodeAudioData(data, res, rej); if (p && p.then) p.then(res, rej); });
}
/* the recordings, fetched from beside the game; fetchBytes is replaceable for a test render */
const getAudio = name => fetch(new URL('../../assets/audio/' + name, import.meta.url)).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer(); });
export async function loadBuffers(ctx, fetchBytes) {
  const get = fetchBytes || getAudio;
  const out = {};
  for (const k of Object.keys(SOUND.FILES)) out[k] = await decode(ctx, await get(SOUND.FILES[k]));
  return out;
}
/* the live park's horns, each on its own: one that fails to arrive leaves its seat on the synthesised horn */
export async function loadHorns(ctx, fetchBytes) {
  const get = fetchBytes || getAudio;
  const out = [];
  for (const f of SOUND.HORNS) { try { out.push(await decode(ctx, await get(f))); } catch (e) { out.push(null); } }
  return out;
}

/* The graph, on any AudioContext (a live one, or an OfflineAudioContext
   for a test render), from the decoded recordings. update() sets every
   level for a moment in time; start() plays the starter. */
export function buildVoices(ctx, out, buffers) {
  /* a gentle limiter last, so a crash over a full slide never clips */
  const limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -8; limiter.knee.value = 6; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.15;
  limiter.connect(out);
  const master = ctx.createGain(); master.gain.value = 0; master.connect(limiter);
  // engine: the idle loop, pitched and opened up with the revs
  const idle = ctx.createBufferSource(); idle.buffer = buffers.idle; idle.loop = true;
  const idleGain = ctx.createGain(); idleGain.gain.value = 1;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = SOUND.CUTOFF[0];
  const engine = ctx.createGain(); engine.gain.value = 0;
  idle.connect(idleGain); idleGain.connect(lp); lp.connect(engine); engine.connect(master);
  const loadSrc = ctx.createBufferSource(); loadSrc.buffer = buffers.load; loadSrc.loop = true;
  const load = ctx.createGain(); load.gain.value = 0;
  loadSrc.connect(load); load.connect(lp);
  // the grind along a barrier
  const scrapeBand = ctx.createBiquadFilter(); scrapeBand.type = 'bandpass'; scrapeBand.frequency.value = 1700; scrapeBand.Q.value = 1.3;
  const scrapeChop = ctx.createGain(); scrapeChop.gain.value = 0.6;
  const chop = ctx.createOscillator(); chop.type = 'square'; chop.frequency.value = 23;
  const chopDepth = ctx.createGain(); chopDepth.gain.value = 0.35; chop.connect(chopDepth); chopDepth.connect(scrapeChop.gain);
  const scrape = ctx.createGain(); scrape.gain.value = 0;
  scrapeBand.connect(scrapeChop); scrapeChop.connect(scrape); scrape.connect(master);
  // tyres: the drift loop
  const drift = ctx.createBufferSource(); drift.buffer = buffers.drift; drift.loop = true;
  const squeal = ctx.createGain(); squeal.gain.value = 0;
  drift.connect(squeal); squeal.connect(master);
  // a little road noise at speed
  const len = Math.floor(ctx.sampleRate * 2), nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
  let seed = 12345; for (let i = 0; i < len; i++) { seed = (seed * 1103515245 + 12345) >>> 0; d[i] = seed / 2147483648 - 1; }
  const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
  const hissBand = ctx.createBiquadFilter(); hissBand.type = 'bandpass'; hissBand.frequency.value = SOUND.HISS_HZ; hissBand.Q.value = 0.8;
  const hiss = ctx.createGain(); hiss.gain.value = 0;
  noise.connect(hissBand); hissBand.connect(hiss); hiss.connect(master);
  noise.connect(scrapeBand);
  idle.start(); drift.start(); noise.start(); loadSrc.start(); chop.start();
  let rpm = SOUND.IDLE_RPM, startedAt = -1;
  /* the starter, once: the idle loop stays down while it plays */
  function start(t) {
    const s = ctx.createBufferSource(); s.buffer = buffers.start;
    const g = ctx.createGain(); g.gain.value = SOUND.START;
    s.connect(g); g.connect(master); s.start(t);
    startedAt = t;
  }
  /* car: { speed m/s, slip rad, rearSlide, spinning, hb }; on: the car is
     being driven (else everything fades); level: the master level; t: the
     context time this is for; dt: seconds since the last update */
  function update(car, on, level, t, dt, touching) {
    const k = 1 - Math.exp(-dt / SOUND.RPM_EASE);
    const slide = car ? Math.max(clamp01((car.rearSlide || 0) - 0.6), car.spinning ? 1 : 0) : 0;
    const want = car ? rpmFor(car.speed).rpm + slide * SOUND.SLIDE_RPM : SOUND.IDLE_RPM;
    rpm += (Math.min(SOUND.MAX_RPM + 300, want) - rpm) * k;
    const r = clamp01((rpm - SOUND.IDLE_RPM) / (SOUND.MAX_RPM - SOUND.IDLE_RPM)), tc = 0.03;
    idle.playbackRate.setTargetAtTime(1 + (SOUND.PITCH_MAX - 1) * r, t, tc);
    const L = smooth(SOUND.LOAD_FROM[0], SOUND.LOAD_FROM[1], r);
    loadSrc.playbackRate.setTargetAtTime(SOUND.LOAD_RATE[0] + (SOUND.LOAD_RATE[1] - SOUND.LOAD_RATE[0]) * r, t, tc);
    load.gain.setTargetAtTime(SOUND.LOAD / SOUND.ENGINE * L, t, tc);
    lp.frequency.setTargetAtTime(SOUND.CUTOFF[0] + (SOUND.CUTOFF[1] - SOUND.CUTOFF[0]) * r, t, tc);
    // while the starter plays, the idle loop waits, then swells in as the engine catches
    const sinceStart = startedAt < 0 ? 99 : t - startedAt, catchUp = smooth(1.4, 2.0, sinceStart);
    engine.gain.setTargetAtTime((SOUND.ENGINE + SOUND.ENGINE_REV * r) * catchUp, t, tc);
    // the idle fades as the load takes over (the load loop runs through the same gain and filter)
    idleGain.gain.setTargetAtTime(1 - 0.85 * L, t, tc);
    scrape.gain.setTargetAtTime(car && touching ? SOUND.SCRAPE * smooth(2, 15, car.speed) : 0, t, 0.03);
    const angle = car ? Math.abs(car.slip || 0) * 180 / Math.PI : 0;
    const voice = car ? smooth(SOUND.SQUEAL_FROM, SOUND.SQUEAL_FULL, angle) * smooth(2, SOUND.SPEED_FULL, car.speed) : 0;
    const hb = car && car.hb > 0.5 && car.speed > 3 ? 0.6 : 0;
    const v = Math.max(voice, hb);
    squeal.gain.setTargetAtTime(SOUND.TYRES * v, t, 0.05);
    const P = SOUND.SQUEAL_PITCH;
    drift.playbackRate.setTargetAtTime(P[0] + (P[1] - P[0]) * smooth(SOUND.SQUEAL_FROM, 60, angle), t, 0.08);
    hiss.gain.setTargetAtTime(car ? SOUND.HISS * smooth(5, 40, car.speed) : 0, t, 0.05);
    master.gain.setTargetAtTime(on ? level : 0, t, SOUND.FADE / 3);
  }
  function oneShot(buf, level, t, rate) {
    const s = ctx.createBufferSource(); s.buffer = buf; if (rate) s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = level;
    s.connect(g); g.connect(master); s.start(t);
  }
  let lastHit = -1, hitTurn = 0;
  /* a wall hit: speed is the speed it took off, hard as the physics judged it */
  function hit(speed, hard, t) {
    if (t - lastHit < SOUND.HIT_GAP) return;
    lastHit = t;
    const v = SOUND.HIT[0] + (SOUND.HIT[1] - SOUND.HIT[0]) * clamp01(speed / SOUND.HIT_FULL);
    const buf = hard ? ((hitTurn++ & 1) ? buffers.hitHard2 : buffers.hitHard) : buffers.hitLight;
    oneShot(buf, v, t, 0.94 + 0.12 * ((hitTurn * 0.618) % 1));
  }
  function launch(t) { oneShot(buffers.launch, SOUND.LAUNCH, t); }
  /* the score and menu sounds: short synthesised tones */
  function tone(t, f, dur, type, level, slideTo) {
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function ui(kind, n, t) {
    const U = SOUND.UI;
    if (kind === 'tick') tone(t, 660, 0.12, 'triangle', U);
    else if (kind === 'go') { tone(t, 990, 0.35, 'triangle', U); tone(t, 1485, 0.3, 'sine', U * 0.4); }
    else if (kind === 'bank') { const up = Math.min(5, n || 1); tone(t, 784, 0.12, 'triangle', U * 0.8); tone(t + 0.07, 1046 * Math.pow(2, up / 24), 0.22, 'triangle', U * 0.8); }
    else if (kind === 'clean') tone(t, 1318, 0.16, 'sine', U * 0.6);
    else if (kind === 'lost') { tone(t, 330, 0.28, 'square', U * 0.35, 165); }
    else if (kind === 'star') { const base = [784, 988, 1175][Math.max(0, Math.min(2, (n || 1) - 1))]; tone(t, base, 0.3, 'triangle', U); tone(t + 0.06, base * 1.5, 0.35, 'sine', U * 0.5); }
    else if (kind === 'coin') { tone(t, 1976, 0.08, 'square', U * 0.25); tone(t + 0.07, 2637, 0.2, 'square', U * 0.25); }
    else if (kind === 'tap') tone(t, 1200, 0.045, 'sine', U * 0.5);
    else if (kind === 'horn') horn(t, U * SOUND.LIVE.HORN * (n === undefined ? 1 : n));
    else if (kind === 'hornseat') { const level = U * SOUND.LIVE.HORN * (n.level === undefined ? 1 : n.level), b = horns.length ? horns[(((n.seat || 1) - 1) % horns.length + horns.length) % horns.length] : null; if (b) hornRec(t, level, b); else horn(t, level); }
    else if (kind === 'whoosh') whoosh(t, U * SOUND.LIVE.WHOOSH * (n === undefined ? 1 : n));
  }
  /* a seat's recorded horn (SOUND.HORNS), at a level by how near it is: full, at most, a little over the synthesised one, as a recording's energy is spread */
  let horns = [];
  function hornRec(t, level, buffer) {
    if (!(level > 0.002)) return;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const g = ctx.createGain(); g.gain.value = Math.min(1, level * 2.2);
    src.connect(g); g.connect(master); src.start(t);
  }
  /* THE LIVE PARK (briefs/PARK-LIVE.md): another car's horn, at a level by how near it is (live/ui.js), and the whoosh of two cars passing through each other. Synthesised: a two note horn through a soft filter, and a sweep of filtered noise */
  function horn(t, level) {
    if (!(level > 0.002)) return;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; f.connect(master);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.02); g.gain.setValueAtTime(level, t + 0.26); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36); g.connect(f);
    for (const hz of [392, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(hz, t); o.connect(g); o.start(t); o.stop(t + 0.4); }
  }
  let whooshBuf = null;
  function whoosh(t, level) {
    if (!(level > 0.002)) return;
    if (!whooshBuf) { whooshBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.6), ctx.sampleRate); const d = whooshBuf.getChannelData(0); let r = 12345; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823.5 - 1; } }
    const src = ctx.createBufferSource(); src.buffer = whooshBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(280, t + 0.5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 0.6);
  }
  return { update, start, hit, launch, ui, master, rpm: () => rpm, setHorns(h) { horns = h || []; }, get hornCount() { return horns.filter(Boolean).length; } };
}

export function createSound() {
  let ctx = null, voices = null, muted = false, loading = false, startWanted = false;
  try { muted = localStorage.getItem(SOUND.KEY) === 'off'; } catch (e) { muted = false; }
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  function start() {
    if (!AC) return;
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
      if (!voices && !loading) {
        loading = true;
        loadBuffers(ctx).then(b => { voices = buildVoices(ctx, ctx.destination, b); if (startWanted && performance.now() - startWanted < 1500) voices.start(ctx.currentTime); startWanted = false; return loadHorns(ctx).then(h => { if (voices) voices.setHorns(h); }); }).catch(() => { /* no recordings: the game plays on in silence */ });
      }
    } catch (e) { ctx = null; voices = null; }
  }
  const unlock = () => start();
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    try { if (document.hidden) ctx.suspend(); else ctx.resume(); } catch (e) {}
  });
  let last = 0;
  function update(car, on, touching) {
    if (!voices || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, dt = Math.min(0.1, Math.max(0.001, t - last || 0.016)); last = t;
    voices.update(car, on && !muted, SOUND.MASTER, t, dt, touching);
  }
  /* the engine starting, at a run's countdown */
  function engineStart() {
    if (muted) return;
    if (voices && ctx) voices.start(ctx.currentTime); else startWanted = performance.now();   // the recordings are still on their way
  }
  function setMuted(m) { muted = !!m; try { localStorage.setItem(SOUND.KEY, muted ? 'off' : 'on'); } catch (e) {} if (voices && ctx) voices.master.gain.setTargetAtTime(0, ctx.currentTime, 0.02); music.sync(); }
  const live = () => voices && ctx && ctx.state === 'running' && !muted;
  function hit(speed, hard) { if (live()) voices.hit(speed, hard, ctx.currentTime); }
  function launch() { if (live()) voices.launch(ctx.currentTime); }
  /* ui(kind, n, delay): a score or menu sound, delay seconds from now */
  function ui(kind, n, delay) { if (live()) voices.ui(kind, n, ctx.currentTime + (delay || 0)); }
  /* the live park's horn of a seat (1 to 11), at level (1 at its nearest) */
  function hornOf(seat, level) { if (live()) voices.ui('hornseat', { seat, level }, ctx.currentTime); }

  /* THE MUSIC: the live game's four tracks, in order, looping round,
     streamed by one audio element (nothing is fetched before the first
     tap, and a track that will not load is skipped). Its own switch, as
     well as the sound switch, both remembered. */
  const music = (() => {
    let on = true, el = null, idx = 0, fails = 0;
    try { on = localStorage.getItem(SOUND.MUSIC_KEY) !== 'off'; } catch (e) { on = true; }
    function play() {
      if (!el) {
        if (typeof Audio === 'undefined') return;
        el = new Audio(); el.preload = 'auto'; el.volume = SOUND.MUSIC;
        el.addEventListener('ended', () => { idx = (idx + 1) % SOUND.MUSIC_FILES.length; el.src = SOUND.MUSIC_FILES[idx]; sync(); });
        el.addEventListener('error', () => { if (++fails > SOUND.MUSIC_FILES.length) return; idx = (idx + 1) % SOUND.MUSIC_FILES.length; el.src = SOUND.MUSIC_FILES[idx]; sync(); });
        el.src = SOUND.MUSIC_FILES[idx];
      }
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    }
    function sync() {
      const want = on && !muted && unlocked && !(typeof document !== 'undefined' && document.hidden);
      if (want) play(); else if (el) el.pause();
    }
    return {
      sync,
      get on() { return on; },
      set(v) { on = !!v; try { localStorage.setItem(SOUND.MUSIC_KEY, on ? 'on' : 'off'); } catch (e) {} sync(); },
    };
  })();
  let unlocked = false;
  const unlockMusic = () => { unlocked = true; music.sync(); };
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlockMusic, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => music.sync());

  return { update, engineStart, setMuted, hit, launch, ui, horn: hornOf, get hornsLoaded() { return voices ? voices.hornCount : 0; }, get muted() { return muted; }, get available() { return !!AC; }, get running() { return !!ctx && ctx.state === 'running'; }, get loaded() { return !!voices; },
    get music() { return music.on; }, setMusic: v => music.set(v) };
}

/* the speaker icon, crossed when muted */
export function soundIcon(muted) {
  const body = 'M4 9h4l5-4v14l-5-4H4z';
  const extra = muted ? 'M16 9l5 6M21 9l-5 6' : 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12';
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${body}" fill="currentColor"/><path d="${extra}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}
