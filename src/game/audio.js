// Cozy generative background music, written for this game (no samples, no licence to carry).
// Soft pad chords, a music-box melody on a pentatonic scale, a quiet bass, a long echo, and a light
// ambience (crickets at night, the odd bird by day). Everything is synthesised with Web Audio.
// The same Engine can run live (lookahead scheduler) or into an OfflineAudioContext for testing.

const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [ // Cmaj9 - Am9 - Fmaj9 - G6/9, voiced low and close so phone speakers stay warm
  { pad: [48, 55, 59, 64], bass: 36, scale: [60, 62, 64, 67, 69, 72, 74, 76, 79] },
  { pad: [45, 52, 55, 60], bass: 33, scale: [60, 62, 64, 67, 69, 72, 74, 76, 79] },
  { pad: [41, 48, 52, 57], bass: 29, scale: [60, 62, 64, 67, 69, 72, 74, 76] },
  { pad: [43, 50, 55, 59], bass: 31, scale: [62, 64, 67, 69, 71, 74, 76, 79] },
];
const MOODS = {
  day: { bpm: 66, rest: .42, cutoff: 1500, bass: .16, pad: .2, mel: .22, cricket: 0, bird: 1, hi: 1 },
  night: { bpm: 54, rest: .62, cutoff: 800, bass: .13, pad: .2, mel: .17, cricket: 1, bird: 0, hi: 0 },
};

export class Engine {
  constructor(ctx, dest) {
    this.ctx = ctx; this.mood = 'day'; this.rng = Math.random;
    this.out = ctx.createGain(); this.out.gain.value = 1;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
    this.out.connect(comp); comp.connect(dest);
    // dry bus and an echo-reverb (three feedback delays through a lowpass)
    this.bus = ctx.createGain(); this.bus.gain.value = 1; this.bus.connect(this.out);
    const send = ctx.createGain(); send.gain.value = .5; this.bus.connect(send);
    const rv = ctx.createGain(); rv.gain.value = .55; rv.connect(this.out);
    for (const [d, fb] of [[.29, .42], [.41, .38], [.61, .34]]) {
      const dl = ctx.createDelay(1.5); dl.delayTime.value = d; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
      const g = ctx.createGain(); g.gain.value = fb; send.connect(dl); dl.connect(f); f.connect(g); g.connect(dl); f.connect(rv);
    }
    this.step = 0; this.nextT = 0; this.last = 67; this.chordIdx = -1;
  }
  setMood(m) { if (MOODS[m]) this.mood = m; }
  get cfg() { return MOODS[this.mood]; }

  tone(freq, t, dur, { type = 'sine', gain = .1, a = .01, rel = dur, cutoff = 0, detune = 0, dest = this.bus } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + a); g.gain.setValueAtTime(gain, t + Math.max(a, dur - rel)); g.gain.linearRampToValueAtTime(0, t + dur);
    let node = o; if (cutoff) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = .4; o.connect(f); node = f; }
    node.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  pluck(freq, t, vel = 1) { // music-box / kalimba-like: sine with a short bright partial
    const c = this.cfg, v = c.mel * vel, c2 = this.ctx;
    this.pluckVoice(freq, t, v, 2.4); this.pluckVoice(freq * 4.01, t, v * .16, .35);
    if (this.rng() < .25) this.pluckVoice(freq * 2, t + .02, v * .12, .8);
    void c2;
  }
  pluckVoice(freq, t, gain, len) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + len + .05);
  }
  chord(i, t, len) {
    const ch = CHORDS[i % CHORDS.length], c = this.cfg;
    ch.pad.forEach((n, k) => { // two slightly detuned voices per note, slow swell
      const f = midi(n), a = 2.4;
      this.tone(f, t, len + 2.4, { type: 'triangle', gain: c.pad / 6, a, rel: 3, cutoff: c.cutoff, detune: -5 + k });
      this.tone(f * 2, t, len + 2.4, { type: 'sine', gain: c.pad / 14, a: a + .6, rel: 3, cutoff: c.cutoff, detune: 5 });
    });
    this.tone(midi(ch.bass + 12), t, len + 1.2, { type: 'sine', gain: c.bass, a: .5, rel: 2 });
  }
  cricket(t) { // a short run of chirps, quiet
    const c = this.ctx, base = 4300 + this.rng() * 500, n = 3 + Math.floor(this.rng() * 3);
    for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), tt = t + i * .055; o.type = 'sine'; o.frequency.value = base;
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.011, tt + .008); g.gain.linearRampToValueAtTime(0, tt + .035); o.connect(g); g.connect(this.out); o.start(tt); o.stop(tt + .05); }
  }
  bird(t) { // a soft two-note chirp
    const c = this.ctx; [0, .13].forEach((dt, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(2800 + i * 500, t + dt); o.frequency.exponentialRampToValueAtTime(3900 + i * 400, t + dt + .09);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.012, t + dt + .02); g.gain.linearRampToValueAtTime(0, t + dt + .11); o.connect(g); g.connect(this.bus); o.start(t + dt); o.stop(t + dt + .13); });
  }

  // Schedules everything that starts before time `until` (seconds on ctx clock).
  schedule(until) {
    const c = this.cfg, spb = 60 / c.bpm, stepLen = spb / 2;
    if (this.nextT === 0) this.nextT = this.ctx.currentTime + .15;
    while (this.nextT < until) {
      const t = this.nextT, s = this.step, ci = Math.floor(s / 16) % CHORDS.length;
      if (s % 16 === 0) { this.chordIdx = ci; this.chord(ci, t, stepLen * 16); }
      const ch = CHORDS[ci], strong = s % 4 === 0;
      if (this.rng() > c.rest + (strong ? -.18 : 0)) { // melody: a gentle random walk on the scale
        const pool = ch.scale; let i = pool.indexOf(this.last); if (i < 0) i = 3;
        i = Math.max(0, Math.min(pool.length - 1, i + [-2, -1, -1, 0, 1, 1, 2][Math.floor(this.rng() * 7)]));
        this.last = pool[i]; this.pluck(midi(this.last), t + (this.rng() - .5) * .03, strong ? 1 : .75);
      }
      if (s % 32 === 12 && c.hi && this.rng() < .5) this.pluck(midi(this.last + 12), t + stepLen, .45); // a high sparkle now and then
      if (c.cricket && s % 3 === 0 && this.rng() < .5) this.cricket(t + this.rng() * stepLen);
      if (c.bird && s % 24 === 7 && this.rng() < .6) this.bird(t + this.rng() * stepLen);
      this.step++; this.nextT += stepLen;
    }
  }
}

// ---- live player with a mute switch, started from a user gesture
class Music {
  constructor() { this.ctx = null; this.eng = null; this.timer = null; this.muted = false; this.mood = 'day'; this.vol = .5; try { this.muted = localStorage.getItem('merayap_mute') === '1'; } catch (e) {} this.listeners = []; }
  onChange(fn) { this.listeners.push(fn); }
  emit() { this.listeners.forEach(f => f(this.muted)); }
  start() { // call from a pointer/touch event
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0; this.master.connect(this.ctx.destination);
      this.eng = new Engine(this.ctx, this.master); this.eng.setMood(this.mood);
      document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else if (!this.muted) this.ctx.resume(); });
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    this.master.gain.cancelScheduledValues(this.ctx.currentTime); this.master.gain.setTargetAtTime(this.vol, this.ctx.currentTime, 1.2); // fade in
    if (!this.timer) this.timer = setInterval(() => { if (this.ctx.state === 'running') this.eng.schedule(this.ctx.currentTime + .6); }, 150);
  }
  setMood(m) { this.mood = m; if (this.eng) this.eng.setMood(m); }
  setMuted(v) {
    this.muted = v; try { localStorage.setItem('merayap_mute', v ? '1' : '0'); } catch (e) {}
    if (v) { if (this.ctx) { this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .15); setTimeout(() => { if (this.muted && this.ctx) this.ctx.suspend(); }, 700); } } else this.start();
    this.emit();
  }
  toggle() { this.setMuted(!this.muted); }
  duck(on) { if (this.ctx && !this.muted) this.master.gain.setTargetAtTime(on ? this.vol * .45 : this.vol, this.ctx.currentTime, .3); }
}
export const music = new Music();
