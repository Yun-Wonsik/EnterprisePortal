/* 본문의 움직이는 그림: 여섯 가지 문제, 주문 한 건의 여정, 도입 단계 */
'use strict';
const Story = (() => {
  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)'), ic = UI.icon, set = (el, t) => { if (el.textContent !== t) el.textContent = t; };

  /* 문제마다 짧은 장면. 숫자 k가 박자다 */
  const SCENE = [
    { n: 6, html: `<div class="vz-shelf">${'<i></i>'.repeat(6)}<u></u></div><div class="vz-two"><span>장부<b></b></span><span>실물<b></b></span></div><p></p>`,
      draw(el, k) { const left = 6 - Math.min(k, 4); el.querySelectorAll('.vz-shelf i').forEach((b, i) => b.classList.toggle('out', i >= left)); el.querySelectorAll('.vz-two b').forEach(b => set(b, `${left * 40}개`)); set(el.querySelector('p'), k && k < 5 ? '스캔한 순간 함께 차감' : '장부와 실물 일치'); el.classList.toggle('hit', k > 0 && k < 5); } },
    { n: 5, html: `<div class="vz-feed"><div class="slot"><small>M1-08 자리</small><b>R102</b></div><div class="reel"><i></i><b></b></div></div><p></p>`,
      draw(el, k) { const bad = k < 2; el.dataset.k = k; set(el.querySelector('.reel b'), bad ? 'R103' : 'R102'); el.classList.toggle('no', k === 1); el.classList.toggle('yes', k >= 3); el.classList.toggle('in', k === 1 || k >= 3); set(el.querySelector('p'), ['릴을 스캔합니다', '부품 불일치, 등록 차단', '맞는 릴을 스캔합니다', '일치, 장착 완료', '일치, 장착 완료'][k]); } },
    { n: 6, html: `<ul class="vz-due"><li><span>완제품 재고</span><b>1대</b></li><li><span>생산 중</span><b>2대</b></li><li><span>부족 자재 조달</span><b>14일</b></li></ul><p></p>`,
      draw(el, k) { el.querySelectorAll('li').forEach((l, i) => l.classList.toggle('on', k > i)); el.classList.toggle('yes', k > 3); set(el.querySelector('p'), k > 3 ? '납기와 근거를 바로 답변' : '확인하는 중'); } },
    { n: 6, html: `<svg viewBox="0 0 400 150" aria-hidden="true"><path class="a" d="M92 75H150"/><path class="b" d="M250 75C280 75 280 28 306 28M250 75H306M250 75C280 75 280 122 306 122"/><g class="n1"><rect x="6" y="54" width="88" height="42" rx="6"/><text x="50" y="80">자재 LOT</text></g><g class="n2"><rect x="150" y="54" width="100" height="42" rx="6"/><text x="200" y="80">조립 공정</text></g>${['0117', '0119', '0121'].map((s, i) => `<g class="n3"><rect x="306" y="${9 + i * 47}" width="90" height="38" rx="6"/><text x="351" y="${33 + i * 47}">SN-${s}</text></g>`).join('')}</svg><p></p>`,
      draw(el, k) { el.dataset.k = Math.min(k, 3); set(el.querySelector('p'), ['불량이 나온 자재 LOT', '투입한 공정 확인', '같은 자재를 쓴 제품 3대 확인'][Math.min(k, 2)]); } },
    { n: 6, html: `<ul class="vz-due"><li><span>통보서 발행</span><b>D-7</b></li><li><span>원인과 대책 회신</span><b>수용</b></li><li><span>다음 입고 LOT 확인</span><b>3 / 3</b></li></ul><p></p>`,
      draw(el, k) { el.querySelectorAll('li').forEach((l, i) => l.classList.toggle('on', k > i)); el.classList.toggle('yes', k > 3); set(el.querySelector('p'), k > 3 ? '재발 없음을 확인하고 완료' : ['수입검사 불합격', '회신을 기다리는 중', '대책 적용', '유효성 확인 중'][k]); } },
    { n: 5, html: `<ul class="vz-bars">${[['U3', 100], ['J2', 50], ['U5', 25]].map(b => `<li><span>${b[0]}</span><i><u style="--w:${b[1]}%"></u></i></li>`).join('')}</ul><p></p>`,
      draw(el, k) { el.classList.toggle('on', k > 0); el.classList.toggle('hot', k > 1); set(el.querySelector('p'), k > 1 ? '솔더 브리지의 절반 이상이 U3' : '부품 위치별로 모으는 중'); } }];

  /* 주문 한 건의 여정: 앞 부서가 만든 문서가 다음 부서의 일감이 된다 */
  const TRIP = [
    ['영업', '수주서', 'SO-1204', [['고객', '고객사 A'], ['제품', '자동 분석기 AX-300'], ['수량', '4대']], '제품, 수량, 납기', 'office:due', 'cart'],
    ['생산관리', '작업지시서', 'WO-3101', [['근거', `생산계획 PP-${UI.YM}-09`], ['수량', '2대'], ['공정', '본체 조립부터 6개 공정']], '필요 자재 19품목', 'office:wo', 'doc'],
    ['구매', '구매요청서', `PR-${UI.YM}-01`, [['근거', '자재소요계획'], ['내용', '재고로 부족한 수량만'], ['기한', '조달 기간을 뺀 발주기한']], '입고 예정', 'office:mrp', 'truck'],
    ['창고', '키팅 리스트', 'KT-3101', [['근거', 'WO-3101'], ['품목', '19품목'], ['순서', '먼저 입고된 바코드부터']], '담은 자재의 바코드', 'board:scan', 'box'],
    ['현장 POP', '생산실적', 'WO-3101', [['자재', '출고된 바코드만 투입'], ['작업자', '공정별 배정'], ['실적', '양품, 불량, 재작업']], '측정값과 투입 이력', 'pop:orders', 'play'],
    ['품질', '최종검사 성적서', `FI-${UI.YM}`, [['단위', '제조번호마다 한 장'], ['측정값', '공정검사에서 자동 반영'], ['승인', '품질 책임자']], '출하 가능 여부', 'office:qc', 'check'],
    ['포장과 출하', '박스 라벨', `SN-${UI.YY}`, [['확인', '포장 체크리스트'], ['조건', '승인된 성적서'], ['라벨', '제조번호와 고객']], '출하 실적', '', 'print'],
    ['경영', '종합현황', '오늘', [['생산', '달성률과 비가동'], ['품질', '불량률과 유형'], ['추적', '고객부터 부품까지']], '다음 계획의 근거', 'office:dash', 'chart']];
  let at = 0, held = false;
  function trip(map) {
    $('map8').innerHTML = `<div class="tr-line" role="tablist" aria-label="부서">${TRIP.map((t, i) => `<button type="button" role="tab" data-t="${i}" aria-controls="trDoc"><i>${ic(t[6])}</i><b>${t[0]}</b></button>`).join('')}<em aria-hidden="true">${ic('doc')}</em></div><div class="tr-body" id="trDoc" role="tabpanel"></div>`;
    $('map8').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { held = true; show(+b.dataset.t, map); } });
    $('map8').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && e.target.dataset.t) { held = true; show((at + d + 8) % 8, map); $('map8').querySelector(`[data-t="${at}"]`).focus(); } }); show(0, map);
  }
  function show(i, map) {
    at = i; const t = TRIP[i], nx = TRIP[i + 1], F = map[i][1]; $('map8').style.setProperty('--i', i); $('map8').querySelectorAll('[data-t]').forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; b.classList.toggle('done', n < i); });
    $('trDoc').innerHTML = `<article class="tr-doc"><header><span>${t[1]}</span><b>${t[2]}</b></header><dl>${t[3].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl><p>${nx ? `${nx[0]}에 전달: <b>${t[4]}</b>` : `영업에 전달: <b>${t[4]}</b>`}</p></article><div class="tr-fn"><h3>${t[0]}</h3><ul>${F.map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul>${t[5] ? `<button type="button" class="act" data-open="${t[5]}">이 업무 화면 열기</button>` : ''}</div>`;
  }

  /* 도입 단계: 같은 공장 그림에서 켜진 라인이 늘어난다 */
  const plant = k => `<svg class="pv pv${k}" viewBox="0 0 200 104" aria-hidden="true">${[0, 1, 2, 3].map(i => { const y = 14 + i * 24, on = k === 4 || (k === 3 && i === 1), pick = k === 1 && i === 1; return `<g class="${on ? 'on' : pick ? 'pick' : ''}"><path d="M10 ${y + 10}H190"/>${[28, 84, 140].map((x, n) => `<rect x="${x}" y="${y}" width="32" height="${k === 2 ? 16 : 14}" rx="2"/>${k === 2 ? `<path class="tk" style="--d:${(i * 3 + n) * .18}s" d="M${x + 9} ${y + 8}l5 5 9-10"/>` : ''}`).join('')}${on ? `<circle r="3.4" cy="${y + 10}" style="--d:${i * -.7}s"/>` : ''}</g>`; }).join('')}${k ? '' : '<g class="lens"><circle cx="44" cy="40" r="20"/><path d="M58 55l15 15"/></g>'}</svg>`;

  let beat = [], timer = 0;
  function start(map) {
    trip(map); const box = [...document.querySelectorAll('[data-vz]')]; beat = box.map((el, i) => { el.innerHTML = SCENE[i].html; el.classList.add(`vz${i}`); const k = calm.matches ? SCENE[i].n - 1 : 0; SCENE[i].draw(el, k); return { el, k: i, s: SCENE[i] }; });
    const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    if (!calm.matches) setInterval(() => { if (document.hidden) return; beat.forEach(b => { if (!seen(b.el)) return; b.k = (b.k + 1) % b.s.n; b.s.draw(b.el, b.k); }); if (!held && seen($('trDoc')) && !$('map8').matches(':hover') && !$('map8').contains(document.activeElement) && ++timer % 4 === 0) show((at + 1) % 8, map); }, 1150);
  }
  return { start, plant };
})();
