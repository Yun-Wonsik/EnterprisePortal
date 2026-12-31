/* 네 프로그램을 담는 틀: 창 모양, 알림, 대화상자, 숫자판, 따라 하기 */
'use strict';

const Demo = (() => {
  const { icon, btn, hm } = UI, $ = id => document.getElementById(id), box = $('app'), app = { modal: null, el: box }; let cur = 0, note = null, timer = 0, np = null, pressed = false, clock = 0; addEventListener("pointerdown", () => { pressed = true; }); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => setTimeout(() => { pressed = false; }, 60));
  app.ask = (t, b, f, cls = '') => { app.modal = { t, b, f, cls }; }; app.toast = (t, k = '') => { note = { t, k }; clearTimeout(timer); timer = setTimeout(() => { note = null; const n = box.querySelector('.toast'); if (n) n.remove(); }, 4200); };
  app.numpad = (t, v, max, done) => { np = { v: String(v), max, done, fresh: true }; app.modal = { t, pad: 1, cls: 'pad' }; }; app.jump = to => { app.modal = null; note = null; open(to); }; app.render = () => render(); app.shown = id => { if (P[cur].id !== id || document.hidden) return false; const r = box.getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > innerHeight * .2; }; app.say = (id, t, k) => { if (P[cur].id === id) { app.toast(t, k); render(); } };
  const P = [Office(app), Pop(app), Line(app), Pda(app), Board(app)];
  const TRY = [
    [['작업지시를 만들고 확정하기', 'office:wo', 'wo'], ['공정마다 작업자 배정하기', 'office:assign', 'asg'], ['부족 수량의 계산 과정 보기', 'office:mrp', 'calc'], ['부족한 자재를 구매요청으로 바꾸기', 'office:mrp', 'pr'], ['성적서를 승인하거나 반려하기', 'office:fi', 'ok|rej'], ['제조번호로 자재까지 추적하기', 'office:trace', 'trace'], ['승인을 기다리는 검사 처리하기', 'office:qc', 'sign'], ['불량이 몰린 부품 위치 찾기', 'office:bad', 'pareto'], ['수입검사 불합격을 업체에 통보하기', 'office:ncr', 'ncr'], ['시장 클레임의 제조 이력 찾기', 'office:claim', 'claim']],
    [['작업을 골라 시작하기', 'pop:orders', 'start'], ['필요한 자재를 모두 투입하기', 'pop:mat', 'mat'], ['검사에 기준을 벗어난 값 넣어 보기', 'pop:qc', 'ng'], ['실적을 확정해 다음 공정 열기', 'pop:res', 'res'], ['수입검사로 자재 합격 처리하기', 'pop:iqc', 'iqc'], ['출하검사와 포장검사 마치기', 'pop:oqc', 'pack']],
    [['틀린 릴이나 기한 지난 릴 걸어 보기', 'line:mat', 'wrong'], ['앞 조가 남긴 일을 확인하고 교대하기', 'line:shift', 'shift'], ['빈 자리를 채우고 초품 승인하기', 'line:mat', 'run'], ['덜 녹은 솔더 크림 써 보기', 'line:shift', 'time'], ['장부와 다른 릴 수량 맞추기', 'line:mat', 'loss'], ['실적을 올리고 이동표 만들기', 'line:res', 'card'], ['소진 알람이 울리면 릴 교체하기', 'line:mat', 'swap'], ['비가동을 기록하기', 'line:down', 'down']],
    [['자재를 입고하고 라벨 발행하기', 'pda:recv', 'recv'], ['키팅 리스트를 스캔해 창고 위치 보기', 'pda:kit', 'guide'], ['나중에 들어온 바코드 먼저 담아 보기', 'pda:kit', 'fifo'], ['키팅을 끝내고 현장에 넘기기', 'pda:kit', 'kit'], ['통신이 끊긴 채로 담고 다시 보내기', 'pda:kit', 'net'], ['모자란 부품을 기타출고로 내보내기', 'pda:etc', 'etc'], ['찢어진 라벨 다시 뽑기', 'pda:stock', 'relabel']],
    [['키팅 리스트를 스캔해 큰 모니터에 띄우기', 'board:scan', 'board'], ['불이 켜진 칸을 눌러 담기', 'board:go', 'light'], ['불이 꺼진 칸을 눌러 보기', 'board:go', 'dark'], ['다 담고 현장에 넘기기', 'pda:hand', 'kit']]];
  $('tabs').innerHTML = P.map((p, i) => `<button type="button" role="tab" id="tab${i}" aria-controls="app" data-i="${i}"><span>${p.sys}</span><b>${p.name}</b><small>${p.where}</small></button>`).join(''); const tabs = [...$('tabs').children];
  const dialog = () => { const m = app.modal; if (!m) return ''; const body = m.pad ? `<output>${np.v || 0}</output><small>최대 ${UI.num(np.max)}</small><div class="np">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '지움', '0', '최대'].map(k => `<button type="button" data-a="npk" data-v="${k}">${k}</button>`).join('')}</div>` : m.b; return `<div class="veil"><div class="modal ${m.cls}" role="dialog" aria-modal="true" aria-labelledby="mTitle"><header><h4 id="mTitle">${m.t}</h4><button type="button" data-a="close" aria-label="닫기">${icon('x')}</button></header><div class="m-body">${body}</div><footer>${m.pad ? btn('close', '닫기', { k: 'b' }) + btn('npok', '확인', { k: 'b main' }) : m.f}</footer></div></div>`; };
  function frameHtml(p) {
    const title = p.device === 'desktop' ? `<div class="w-bar"><i class="logo">E</i><b>${p.brand}</b><span>시연용 자료</span><em aria-hidden="true"><u></u><u></u><u></u></em></div>` : p.device === 'phone' ? `<div class="h-bar"><b>${p.brand}</b><time data-now>${hm()}</time></div>` : `<div class="p-bar"><i class="logo">E</i><b>${p.brand}</b><time data-now>${hm()}</time><button type="button" data-a="home!" aria-label="처음 화면">${icon('home')}</button><span class="me">${icon('user')}${DB.me}</span></div>`;
    return `<div class="win ${p.device}">${title}<div class="body" data-scroll="body">${p.html()}</div>${dialog()}${note ? `<p class="toast ${note.k}" role="status">${note.t}</p>` : ''}</div>`;
  }
  function render() {
    const a = document.activeElement, inside = box.contains(a), d = inside ? a.dataset : {}, key = d.in ? `[data-in="${d.in}"]` : d.a ? `[data-a="${d.a}"]${d.v !== undefined ? `[data-v="${CSS.escape(d.v)}"]` : ''}` : '', pos = d.in && a.type !== 'number' && a.tagName === 'INPUT' ? a.selectionStart : null, had = box.querySelector('.modal'), sc = {}; box.querySelectorAll('[data-scroll],.gridbox,.h-list').forEach((e, i) => { sc[e.dataset.scroll || i] = [e.scrollTop, e.scrollLeft]; }); const view = box.querySelector('h4');
    box.innerHTML = frameHtml(P[cur]); app.mounted && app.mounted(); const now = box.querySelector('h4'), same = view && now && view.textContent === now.textContent;
    box.querySelectorAll('[data-scroll],.gridbox,.h-list').forEach((e, i) => { const s = sc[e.dataset.scroll || i]; if (s && (same || P[cur].device === 'desktop')) { e.scrollTop = s[0]; e.scrollLeft = s[1]; } });
    if (app.modal && !had) { const f = box.querySelector('.modal footer .main') || box.querySelector('.modal button'); if (f && inside) f.focus({ preventScroll: true }); }
    else if (key) { const f = box.querySelector(key); if (f && !f.disabled) { f.focus({ preventScroll: true }); if (pos !== null) f.setSelectionRange(pos, pos); } }
    tries();
  }
  function tries() { const html = TRY[cur].map((t, i) => { const ok = t[2].split('|').some(f => DB.flags.has(f)); return `<li class="${ok ? 'ok' : ''}"><button type="button" data-open="${t[1]}" data-goal="${t[2]}"><i>${ok ? icon('check') : i + 1}</i>${t[0]}</button></li>`; }).join(''); if ($('tries').dataset.h !== html) { $('tries').innerHTML = html; $('tries').dataset.h = html; } }
  function open(to) { const [id, sub] = String(to).split(':'), i = Math.max(0, P.findIndex(p => p.id === id)); note = null; closeModal(); cur = i; tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; }); box.setAttribute('aria-labelledby', `tab${i}`); if (sub) P[i].go(sub); render(); }
  const closeModal = () => { app.modal = null; np = null; P[2].S.sw = null; };
  function act(a, v) { note = null;
    if (a === 'close') closeModal(); else if (a === 'home!') { closeModal(); P[cur].tools.home(); } else if (a === 'jump') { return app.jump(v); }
    else if (a === 'npk') { if (v === '지움') np.v = np.fresh ? '' : np.v.slice(0, -1); else if (v === '최대') np.v = String(np.max); else np.v = String(Math.min(np.max, +((np.fresh ? '' : np.v) + v))); np.fresh = false; } else if (a === 'npok') { const n = np; closeModal(); n.done(Math.min(n.max, +n.v || 0)); } else P[cur].act(a, v); render();
  }
  box.addEventListener('click', e => { if (e.target.classList.contains('veil')) { closeModal(); return render(); } const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset.v); });
  const typed = e => { const k = e.target.dataset.in; if (!k) return; P[cur].input(k, e.target.value); if (!e.isComposing) render(); }; // 한글을 조합하는 동안에는 다시 그리지 않는다
  box.addEventListener('input', typed); box.addEventListener('compositionend', e => setTimeout(() => typed({ target: e.target })));
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && app.modal) { closeModal(); render(); } if (e.key === 'Enter' && e.target.dataset.enter && !e.isComposing) { e.preventDefault(); act(e.target.dataset.enter); } if (e.key === 'Tab' && app.modal) { const l = [...box.querySelectorAll('.modal button:not(:disabled),.modal input')], i = l.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === l.length - 1) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } } });
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) open(P[+b.dataset.i].id); }; $('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); open(P[(cur + d + P.length) % P.length].id); tabs[cur].focus(); } };
  function step(dt) { P[2].step(dt); P[4].step(dt); }
  function live() { const p = P[cur], t = box.querySelector('[data-now]'), n = hm(); if (t && t.textContent !== n) t.textContent = n; if (p.live && p.live(box) && !pressed && ++clock % 6 === 0 && !(box.contains(document.activeElement) && document.activeElement.dataset.in)) render(); }
  return { open, step, live, P, app, act };
})();
