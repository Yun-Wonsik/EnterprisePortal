/* 본문과 체험 화면 속 작은 3D 창. 이미 만들어 둔 공장을 다른 카메라로 한 번 더 찍어 옮긴다 */
'use strict';
const Live = (() => {
  const pool = {}, cams = {}; let wait = 0;
  const aisle = () => { const l = (Plant.light || [])[0]; if (!l) return { p: [-18.4, 3.9, 9.6], q: [-18.6, 2, -6], f: 48 }; const x = 'AB'.includes(l[0]) ? -28.5 : -18.5, z = 1.8 - ((+l.slice(3, 5) - 1) * 4 + +l[8]) * 1.2; return { p: [x + ('AC'.includes(l[0]) ? .9 : -.9), 2.9, z + 8.6], q: [x + ('AC'.includes(l[0]) ? -1 : 1), 1.7, z], f: 48 }; };
  const SHOT = { wh: { t: 'lineTour', cam: aisle }, line: { t: 'lineTour', cam: () => { const a = Plant.s.t * .09; return { p: [15 + Math.sin(a) * 7, 5.4, 12.5], q: [14.5 + Math.sin(a) * 5, .7, -1.5], f: 36 }; } }, cell: { t: 'shopTour', cam: () => { const a = Build.s.t * .07; return { p: [24 + Math.sin(a) * 9, 5, 15], q: [24.5 + Math.sin(a) * 7, .9, -1], f: 34 }; } } };
  function mount() { document.querySelectorAll('[data-live]').forEach(el => { const k = el.dataset.live; if (!pool[k]) { pool[k] = document.createElement('canvas'); pool[k].setAttribute('aria-hidden', 'true'); } if (pool[k].parentNode !== el) el.prepend(pool[k]); }); }
  function frame(dt, playing) {
    wait -= dt; if (wait > 0) return; const step = innerWidth < 860 ? .09 : .045, gone = step - wait; wait = step;
    document.querySelectorAll('[data-live]').forEach(el => {
      const r = el.getBoundingClientRect(), k = el.dataset.live, s = SHOT[k]; if (r.bottom < 0 || r.top > innerHeight || !r.width) return; const tour = window[s.t]; tour.open(); const w = tour.world, c = pool[k]; if (!w) { el.classList.add('flat'); return; } if (!c) return mount();
      const g = s.cam(), m = cams[k] || (cams[k] = { p: [...g.p], q: [...g.q], f: g.f }), u = Math.min(1, gone * 2.6); for (let i = 0; i < 3; i++) { m.p[i] += (g.p[i] - m.p[i]) * u; m.q[i] += (g.q[i] - m.q[i]) * u; } m.f += (g.f - m.f) * u;
      const d = Math.min(1.5, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      if (playing) w.update(gone); w.aim(m.p, m.q, m.f, 0, 0); w.draw(0); const v = w.canvas, z = Math.max(W / v.width, H / v.height), a = W / z, b = H / z; c.getContext('2d').drawImage(v, (v.width - a) / 2, (v.height - b) / 2, a, b, 0, 0, W, H);
    });
  }
  return { mount, frame };
})();
