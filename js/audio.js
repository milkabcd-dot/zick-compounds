/* All sound is synthesised, there are no audio files. */
(function () {
const Z = window.Z; let ac, master, timer, beat = 0;
const A = Z.audio = { mute: false };
function note(f, len, type, vol, when = 0, to) {
  if (!ac || A.mute) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .02);
}
function hiss(len, vol, freq, when = 0) {
  if (!ac || A.mute) return; const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start(ac.currentTime + when);
}
A.unlock = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination); } ac.resume(); } catch (e) {} };
A.music = () => { A.unlock(); if (timer || !ac) return; timer = setInterval(() => { if (A.mute || document.hidden) return; const root = [220, 175, 262, 196][(beat >> 3) % 4]; note(root * [1, 1.5, 2, 1.5, 2.5, 2, 1.5, 2][beat % 8], .22, 'triangle', .035); if (beat % 4 === 0) note(root / 2, .6, 'sine', .07); beat++; }, 230); };
const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];
A.fx = {
  tap() { note(420, .07, 'sine', .08, 0, 620); }, swipe() { note(300, .14, 'sine', .06, 0, 520); },
  spark(n = 0) { const f = scale[Math.min(n, 7)]; note(f, .16, 'triangle', .13); note(f * 1.5, .22, 'sine', .08, .05); },
  star() { [659, 880, 1047, 1319].forEach((f, i) => note(f, .22, 'triangle', .1, i * .06)); },
  hit() { note(220, .35, 'sawtooth', .1, 0, 55); hiss(.3, .25, 900); }, locked() { note(180, .1, 'square', .05); note(140, .16, 'square', .05, .11); },
  key(i) { note(i ? 784 : 587, .14, 'square', .05); hiss(.05, .12, 3000); }, open() { note(200, .5, 'sine', .12, 0, 900); hiss(.4, .1, 2400); },
  wrong() { note(311, .22, 'triangle', .13, 0, 260); note(233, .4, 'triangle', .13, .2, 175); },
  right() { [523, 659, 784, 1047, 1319].forEach((f, i) => { note(f, .35, 'triangle', .12, i * .08); note(f / 2, .3, 'sine', .07, i * .08); }); },
  drop() { note(500, .12, 'sine', .05, 0, 250); }, charge() { note(260, .8, 'sine', .1, 0, 1040); },
  launch() { hiss(3.6, .5, 500); note(60, 3, 'sawtooth', .07, 0, 180); }
};
A.buzz = p => { try { if (!A.mute && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p); } catch (e) {} };
})();
