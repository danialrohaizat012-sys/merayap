// Sound effects, all synthesised with Web Audio (no samples, nothing to license). Shares the music mute switch.
// The AudioContext is created on the first tap, because browsers only allow sound after a gesture.
import { music } from './audio.js';

let ctx = null, out = null, noiseBuf = null;
function ac() {
  if (music.muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = .9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (!music.muted) ctx.resume(); });
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const now = () => ctx.currentTime;
function env(g, t, a, peak, hold, rel) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.linearRampToValueAtTime(0, t + a + hold + rel); }
function osc(type, f0, t, dur, peak, { f1 = f0, a = .005, rel = dur * .6, cutoff = 0, pan = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.linearRampToValueAtTime(f1, t + dur);
  env(g, t, a, peak, Math.max(0, dur - a - rel), rel); let n = o; if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); n = f; }
  n.connect(g); route(g, pan); o.start(t); o.stop(t + dur + .05); return o;
}
function route(node, pan) { if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(out); } else node.connect(out); }
function noise(t, dur, peak, { type = 'lowpass', f0 = 800, f1 = f0, q = .7, a = .02, rel = dur * .5, pan = 0 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, Math.max(0, dur - a - rel), rel); s.connect(f); f.connect(g); route(g, pan); s.start(t, Math.random()); s.stop(t + dur + .05); return f;
}
const N = m => 440 * Math.pow(2, (m - 69) / 12);

export const sfx = {
  unlock() { ac(); },
  // Animal Crossing style "gibberish" speech: a short bleep per letter. base = the speaker's voice pitch (midi), ch = the letter.
  blip(base = 64, ch = 'a') { if (!ac()) return; const t = now(), k = ch.toLowerCase().charCodeAt(0) || 97, step = [0, 2, 4, 7, 9, 12, 5, 11][k % 8] + (k % 3 === 0 ? 1 : 0), f = N(base + step), v = 'aeiou'.includes(ch.toLowerCase()) ? .09 : .06;
    osc('square', f, t, .075, v * .5, { f1: f * (1 + ((k % 5) - 2) * .03), rel: .05, cutoff: 2600 }); osc('triangle', f * 2, t, .06, v * .4, { rel: .04 }); },
  click() { if (!ac()) return; const t = now(); osc('sine', 760, t, .07, .09, { f1: 560 }); osc('triangle', 1520, t, .04, .03); },
  back() { if (!ac()) return; const t = now(); osc('sine', 520, t, .08, .08, { f1: 380 }); },
  tick(i = 0) { if (!ac()) return; const t = now(); osc('triangle', 1000 + (i % 3) * 140, t, .05, .07, { rel: .04 }); noise(t, .02, .03, { type: 'highpass', f0: 3000 }); },
  draw() { if (!ac()) return; const t = now(); noise(t, .35, .1, { type: 'bandpass', f0: 500, f1: 3500, q: 1.2, a: .05 }); [72, 76, 79, 84].forEach((m, i) => osc('sine', N(m), t + .28 + i * .09, 1.1, .1, { rel: .9 })); },
  card() { if (!ac()) return; const t = now(); noise(t, .22, .08, { type: 'bandpass', f0: 700, f1: 4000, q: 1, a: .03 }); osc('sine', N(79), t + .18, .7, .09, { rel: .6 }); osc('sine', N(84), t + .27, .9, .09, { rel: .8 }); },
  stamp() { if (!ac()) return; const t = now() + .28; noise(t, .12, .4, { f0: 220, f1: 70, a: .003, rel: .1 }); osc('sine', 90, t, .22, .22, { f1: 50, a: .003, rel: .2 }); noise(t + .02, .18, .07, { type: 'highpass', f0: 2500, f1: 1500, a: .004, rel: .15 }); noise(t - .28, .26, .05, { type: 'bandpass', f0: 800, f1: 2400, q: 1, a: .12, rel: .1 }); },
  // fishing
  cast() { if (!ac()) return; const t = now(); noise(t, .45, .1, { type: 'bandpass', f0: 500, f1: 2600, q: 1.1, a: .06, rel: .3 }); osc('sine', 330, t, .3, .03, { f1: 220 }); },
  splash(big = false) { if (!ac()) return; const t = now(); noise(t, big ? .7 : .45, big ? .22 : .14, { type: 'lowpass', f0: 3000, f1: 400, a: .005, rel: big ? .55 : .35 }); noise(t + .03, .3, .06, { type: 'highpass', f0: 3500, f1: 2500, a: .005, rel: .25 }); osc('sine', 170, t, .2, .06, { f1: 80 }); },
  bite() { if (!ac()) return; const t = now(); osc('square', 880, t, .12, .06, { cutoff: 2600 }); osc('square', 1175, t + .13, .16, .06, { cutoff: 2600 }); this.splash(); },
  reel() { if (!ac()) return; const t = now(); noise(t, .03, .08, { type: 'bandpass', f0: 2200, f1: 1600, q: 5, a: .002, rel: .025 }); },
  snap() { if (!ac()) return; const t = now(); noise(t, .08, .3, { type: 'highpass', f0: 4000, f1: 2500, a: .002, rel: .07 }); osc('triangle', 300, t + .05, .35, .07, { f1: 110, rel: .3 }); },
  fish() { if (!ac()) return; const t = now(); this.splash(true); [72, 76, 79, 84].forEach((m, i) => osc('triangle', N(m), t + .25 + i * .1, .5, .09, { rel: .4 })); },
  // kart engine: one saw voice whose pitch follows the speed
  engineStart() { if (!ac() || this._eng) return; const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); g.gain.setTargetAtTime(.05, now(), .2); this._eng = { o, o2, f, g }; },
  engineSet(v, boost) { const e = this._eng; if (!e) return; const t = now(); e.o.frequency.setTargetAtTime(60 + v * 7.5 + (boost ? 40 : 0), t, .08); e.o2.frequency.setTargetAtTime((60 + v * 7.5) * .5, t, .08); e.f.frequency.setTargetAtTime(500 + v * 45, t, .1); },
  engineStop() { const e = this._eng; if (!e) return; this._eng = null; const t = now(); e.g.gain.setTargetAtTime(0, t, .1); setTimeout(() => { try { e.o.stop(); e.o2.stop(); } catch (er) {} }, 600); },
  beep(high = false) { if (!ac()) return; const t = now(); osc('square', high ? 880 : 520, t, high ? .5 : .18, .06, { cutoff: 2400, rel: high ? .4 : .12 }); },
  boost() { if (!ac()) return; const t = now(); noise(t, .7, .16, { type: 'bandpass', f0: 400, f1: 3200, q: 1.2, a: .05, rel: .5 }); osc('sawtooth', 160, t, .6, .05, { f1: 520, cutoff: 1800 }); },
  slip() { if (!ac()) return; const t = now(); osc('sine', 900, t, .5, .07, { f1: 260 }); noise(t, .4, .08, { type: 'bandpass', f0: 2500, f1: 900, q: 3, a: .01, rel: .3 }); },
  hit() { if (!ac()) return; const t = now(); noise(t, .25, .3, { f0: 600, f1: 120, a: .003, rel: .2 }); osc('triangle', 200, t, .3, .1, { f1: 70 }); },
  coin() { if (!ac()) return; const t = now(); osc('square', N(83), t, .08, .04, { cutoff: 3000 }); osc('square', N(88), t + .07, .35, .04, { cutoff: 3000, rel: .3 }); },
  // a passing car: engine hum with a doppler bend, tyre hiss, sometimes a short honk
  car(pan = (Math.random() < .5 ? -1 : 1) * (.3 + Math.random() * .6), vol = 1, honk = Math.random() < .12) {
    if (!ac()) return; const t = now(), dur = 1.8 + Math.random() * .8, base = 62 + Math.random() * 30, dir = pan < 0 ? 1 : -1;
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * (dir > 0 ? 1.12 : .9), t); o.frequency.linearRampToValueAtTime(base * (dir > 0 ? .9 : 1.12), t + dur);
    f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(520, t + dur * .5); f.frequency.linearRampToValueAtTime(240, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07 * vol, t + dur * .5); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(f); f.connect(g); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.setValueAtTime(pan, t); p.pan.linearRampToValueAtTime(-pan, t + dur); g.connect(p); p.connect(out); } else g.connect(out); o.start(t); o.stop(t + dur + .05);
    noise(t, dur, .035 * vol, { type: 'bandpass', f0: 1400, f1: 900, q: .6, a: dur * .45, rel: dur * .45, pan });
    if (honk) { const h = t + dur * .35; osc('square', 420, h, .28, .035 * vol, { cutoff: 1800, pan }); osc('square', 530, h, .28, .03 * vol, { cutoff: 1800, pan }); }
  },
  // arrival scenes, each about 4.6 s to match the CSS animation
  plane() {
    if (!ac()) return; const t = now();
    noise(t, 3.2, .16, { type: 'bandpass', f0: 500, f1: 1700, q: .8, a: 1.6, rel: 1.4 });        // jet pass-by
    osc('sawtooth', 190, t, 3.2, .035, { f1: 330, a: 1.4, rel: 1.5, cutoff: 900 });
    noise(t + 3.15, .09, .35, { f0: 160, f1: 90, a: .004, rel: .08 });                          // touchdown thump
    noise(t + 3.2, 1.7, .13, { type: 'lowpass', f0: 1200, f1: 200, a: .05, rel: 1.4 });          // reverse thrust and slowing
    noise(t + 3.18, .5, .06, { type: 'highpass', f0: 2500, f1: 1800, a: .01, rel: .4 });         // tyre chirp
  },
  bus() {
    if (!ac()) return; const t = now();
    osc('sawtooth', 52, t, 2.7, .08, { f1: 40, a: .4, rel: 1.2, cutoff: 330 }); osc('sawtooth', 104, t, 2.7, .03, { f1: 80, a: .4, rel: 1.2, cutoff: 500 });
    noise(t, 2.5, .05, { f0: 500, f1: 260, a: .8, rel: 1.4 });                                  // road rumble
    noise(t + 2.2, .12, .25, { type: 'bandpass', f0: 2500, f1: 1800, q: 4, a: .01, rel: .1 });   // brake squeal
    noise(t + 2.6, .75, .14, { type: 'highpass', f0: 3200, f1: 2200, a: .02, rel: .6 });         // air-brake hiss
    osc('sawtooth', 50, t + 2.7, 1.6, .05, { f1: 48, a: .3, rel: 1, cutoff: 280 });              // idle
    noise(t + 3.9, .45, .1, { type: 'highpass', f0: 3000, f1: 2400, a: .02, rel: .35 });         // door hiss
  },
  train() {
    if (!ac()) return; const t = now();
    [311, 392].forEach(f => osc('sawtooth', f, t, 1.0, .05, { f1: f * .98, a: .06, rel: .5, cutoff: 1500 }));  // horn
    noise(t + .3, 2.8, .09, { f0: 400, f1: 180, a: .9, rel: 1.4 });                             // rolling
    for (let i = 0; i < 12; i++) { noise(t + .6 + i * (.18 + i * .018), .04, .05, { type: 'bandpass', f0: 1200, f1: 900, q: 3, a: .004, rel: .03 }); }  // wheel clacks, slowing
    noise(t + 2.3, 1.1, .05, { type: 'bandpass', f0: 2600, f1: 1500, q: 8, a: .05, rel: .8 });  // brake squeal
    noise(t + 3.4, .6, .09, { type: 'highpass', f0: 3000, f1: 2000, a: .02, rel: .5 });         // air release
    osc('sine', N(76), t + 3.7, .6, .09, { rel: .5 }); osc('sine', N(72), t + 4.05, .8, .09, { rel: .7 }); // door chime
  },
};
