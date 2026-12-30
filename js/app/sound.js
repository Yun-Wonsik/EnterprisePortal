/* 경고음과 스캔음. 브라우저 규칙에 따라 방문자가 한 번이라도 누른 뒤에만 소리가 난다. */
'use strict';
const Sound = (() => {
  let ctx = null, on = true; const wake = () => { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); } else if (ctx.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
  const tone = (f, at, len, vol = .07, type = 'square') => { if (!ctx || !on || ctx.state !== 'running') return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.setValueAtTime(vol, t + len - .03); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); };
  return { get on() { return on; }, toggle() { on = !on; if (on) tone(880, 0, .12); }, scan: () => tone(1900, 0, .08, .05), warn() { tone(880, 0, .16); tone(660, .2, .16); }, alarm() { for (const t of [0, .18, .36]) tone(1240, t, .11, .09); } };
})();
