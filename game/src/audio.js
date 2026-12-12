// Tiny synthesized sound effects (WebAudio, no assets, no network).
let ctx = null;
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  play: () => tone(660, 0.09, 'triangle', 0.06, 220),
  hit: () => tone(160, 0.16, 'sawtooth', 0.07, -90),
  block: () => tone(320, 0.12, 'square', 0.04, 60),
  bell: () => { tone(523, 0.7, 'sine', 0.09); tone(784, 0.5, 'sine', 0.05); },
  hurt: () => tone(110, 0.22, 'sawtooth', 0.09, -50),
  win: () => { tone(523, 0.25, 'triangle', 0.08); setTimeout(() => tone(659, 0.25, 'triangle', 0.08), 140); setTimeout(() => tone(784, 0.4, 'triangle', 0.08), 280); },
};
