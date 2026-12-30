/* 스크롤로 따라가는 3D 둘러보기. 라인형 공장과 공정형 공장이 같은 코드를 쓴다.
   steps: 카메라 위치 p, 바라보는 곳 q, 화각 f, 좁은 화면용 카메라 m, 물체 위 이름표 spots, 오른쪽 숫자 live, 기록 log */
'use strict';

const Tour = ({ root, make, list, clock, side = 1 }) => {
  const $ = s => root.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  $('.steps').insertAdjacentHTML('beforeend', list.slice(1).map((s, i) => `<div class="step" ${!i && s.id ? `id="${s.id}"` : ''}><article><b class="sys">${s.sys}</b><h2>${s.t}</h2><p>${s.d}</p>${s.log ? '<div class="log"><b></b><ul></ul></div>' : '<dl><dt></dt><dd></dd></dl>'}${s.button || ''}</article></div>`).join(''));
  const steps = [...root.querySelectorAll('.step')], stage = $('.stage'), canvas = $('canvas'), railBox = $('.rail'), hero = steps[0].querySelector('.acts').lastElementChild;
  railBox.innerHTML = list.map((s, i) => `<button type="button" data-i="${i}"><span>${s.rail}</span></button>`).join('');
  railBox.onclick = e => { const b = e.target.closest('button'); if (b) scrollTo({ top: scrollY + root.getBoundingClientRect().top + steps[0].offsetHeight * +b.dataset.i }); };
  const rails = [...railBox.children]; $('.spots').innerHTML = '<span></span>'.repeat(6); const spots = [...$('.spots').children];
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), cam = { p: [...list[0].p], q: [...list[0].q], f: 32, sx: 0, sy: 0 };
  let world = null, failed = false, now = 0, pointer = [0, 0], size = '';
  addEventListener('pointermove', e => { pointer = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });

  function shot(i) { // 화면 비율에 맞춰 거리와 치우침을 정한다
    const small = innerWidth < 860, own = small && list[i].m, s = own ? { p: own[0], q: own[1], f: list[i].f } : list[i], back = own ? 1 : small ? 1.35 : Math.max(1, 1.75 / (innerWidth / innerHeight));
    return { p: s.p.map((v, k) => s.q[k] + (v - s.q[k]) * back), q: s.q, f: s.f, sx: small ? 0 : (i ? .16 : .1) * side, sy: small ? (i ? -.17 : .16) : i ? .02 : list[0].low ?? .2 };
  }
  function aim(dt, first) {
    const h = steps[0].offsetHeight, at = Math.max(0, Math.min(steps.length - 1, -steps[0].getBoundingClientRect().top / h)), i = Math.min(steps.length - 2, Math.floor(at)), f = at - i;
    const u = Math.max(0, Math.min(1, (f - .22) / .56)), q = u * u * (3 - 2 * u), a = shot(i), b = shot(i + 1), k = first || calm.matches ? 1 : 1 - Math.pow(.0015, dt);
    now = Math.round(at); const goal = { p: mix(a.p, b.p, q), q: mix(a.q, b.q, q) }; goal.p[1] += Math.sin(Math.PI * q) * Math.min(9, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) * (list[0].lift ?? .22));
    cam.p = mix(cam.p, goal.p, k); cam.q = mix(cam.q, goal.q, k); for (const key of ['f', 'sx', 'sy']) cam[key] += (a[key] + (b[key] - a[key]) * q - cam[key]) * k;
    const sway = calm.matches ? 0 : 1, far = Math.hypot(...cam.p.map((v, n) => v - cam.q[n])) * .035;
    world.aim([cam.p[0] + (pointer[0] * 2 + Math.sin(clock() * .16)) * far * sway, cam.p[1] - pointer[1] * far * sway, cam.p[2]], cam.q, cam.f, cam.sx, cam.sy);
    const box = hero.getBoundingClientRect(), marks = Math.abs(at - now) < .28 ? list[now].spots : [], big = innerWidth >= 860, panel = now && big ? Math.max(innerWidth * .04, (innerWidth - 1280) / 2) + 470 : 0;
    spots.forEach((el, n) => {
      const s = marks[n]; let show = false;
      if (s) { const [x, y, ok] = world.project(s[1], s[2], s[3]), pad = big ? 60 : 40; show = ok && x > Math.max(pad, panel) && x < innerWidth - pad - (big ? 60 : 0) && y > 100 && y < innerHeight - 40 && (now || y > box.bottom + 40 || x > Math.max(box.right, big ? innerWidth * .52 : innerWidth) + 60); if (show) { put(el, s[0]); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; } }
      el.className = show ? 'on' : '';
    });
    $('.play').classList.toggle('low', !now);
    rails.forEach((r, n) => { if ((n === now) !== r.hasAttribute('aria-current')) n === now ? r.setAttribute('aria-current', 'step') : r.removeAttribute('aria-current'); });
  }
  function fill(i) {
    const s = list[i], el = steps[i]; if (!i) return;
    if (s.log) { const l = s.log(), html = l.rows.map(r => `<li class="${r[2]}"><span>${r[0]}</span><b>${r[1]}</b></li>`).join(''); put(el.querySelector('.log>b'), l.title); const ul = el.querySelector('ul'); if (ul.dataset.h !== html) { ul.innerHTML = html; ul.dataset.h = html; } }
    else { const l = s.live(); put(el.querySelector('dt'), l[0]); el.querySelector('dl').classList.toggle('hot', !!l[2]); put(el.querySelector('dd'), l[1]); }
  }
  function open() {
    if (world || failed) return;
    try { world = make(canvas); } catch (e) { failed = true; console.warn('3D 화면을 열 수 없습니다.', e); root.classList.add('flat'); return; }
    world.update(.016); aim(0, true); world.draw(0); canvas.classList.add('ready');
    new ResizeObserver(() => { const s = `${canvas.clientWidth}x${canvas.clientHeight}`; if (s === size) return; size = s; world.resize(); aim(0, true); world.draw(0); }).observe(canvas);
  }
  steps.forEach((_, i) => fill(i));
  return {
    open, get world() { return world; }, paint: () => fill(now),
    near: () => { const r = root.getBoundingClientRect(); return r.top < innerHeight * 2.5 && r.bottom > -innerHeight; },
    frame(dt, ms, playing) { if (!world) return; const r = stage.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= innerHeight) return; if (playing) world.update(dt); aim(dt); world.draw(ms); }
  };
};
