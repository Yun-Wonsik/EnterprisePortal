/* 따라 하기 안내와 자동 시연. 자동 시연도 실제 버튼을 누르므로 화면에 보이는 결과가 모두 진짜다 */
'use strict';
const Show = (() => {
  const box = document.getElementById('app'), calm = matchMedia('(prefers-reduced-motion: reduce)'), q = s => typeof s === 'function' ? q(s() || '.none-such') : [...box.querySelectorAll(s)].find(e => !e.disabled && e.offsetWidth), ok = f => f.split('|').some(x => DB.flags.has(x));

  /* 할 일마다 다음에 누를 곳. 위에서부터 먼저 찾은 것을 알려 준다 */
  const NEXT = {
    wo: [['[data-a=npok]', '수량 확인'], ['[data-a=fix2]', '확정하기'], ['[data-a=fix]', '지시 확정'], ['[data-a=make]', '지시 만들기']], asg: [['[data-a=auto]', '한 번에 추천받기'], ['.asg-who button', '담당자 고르기']],
    pr: [['[data-a=pr]:not([disabled])', '구매요청'], ['[data-a=monAll]', '부족 자재 고르기']], 'ok|rej': [['[data-a=fok]', '승인'], ['.o-fi .list button:has(.info)', '승인요청 건 고르기'], ['[data-a=fall]', '한 번에 판정'], ['[data-a=fex]', '측정값 넣기'], ['[data-a=freq]', '승인 요청']], trace: [['[data-a=tx][aria-pressed=false]', '다른 번호 추적']],
    start: [['[data-a=start]', '작업 시작'], ['[data-a=open]', '작업 고르기']], mat: [['[data-a=all]', '한 번에 투입'], ['[data-a=start]', '먼저 작업 시작'], ['[data-a=go][data-v=mat]', '자재투입 열기'], ['[data-a=open]', '작업 고르기']], ng: [['[data-in=v0]', '20을 넣어 보기'], ['[data-a=go][data-v=qc]', '품질검사 열기'], ['[data-a=start]', '작업 시작'], ['[data-a=open][data-v="WO-3095"]', '총조립 작업 고르기']], res: [['[data-a=confirm2]', '확정'], ['[data-a=go][data-v=res]', '작업실적 열기'], ['[data-a=start]', '작업 시작'], ['[data-a=open]', '작업 고르기']],
    wrong: [['.modal [data-a=hang]', '아무 릴이나 골라 보기'], ['[data-a=reels]', '릴 꺼내기']], run: [['[data-a=npok]', '작업 인원 확인'], ['[data-a=faok]', '양산 시작'], ['[data-a=faall]', '초품 확인'], ['[data-a=hang][data-v="R-0427"]', '맞는 릴'], ['.win:has(.ltabs em) [data-a=reels]', '빈 자리 채우기'], ['[data-a=run]', '생산 시작'], ['[data-a=reels]', '릴 꺼내기']], swap: [['[data-a=swgo]', '릴 꺼내기'], ['.feeders .on', '불이 켜진 자리'], ['.reelbox [data-v="R-0444"]', '맞는 릴 스캔'], ['.alarm [data-a=swap]', '지금 교체']], card: [['[data-a=card]', '이동표 만들기'], ['[data-a=reg]', '실적 올리기'], ['[data-a=regAll]', '전부 넣기']], down: [['.kinds:has([data-a=why][aria-pressed=true]) ~ .foot [data-a=down]', '비가동 시작'], ['[data-a=why]', '사유 고르기']],
    recv: [['[data-a=put]', '추천 위치'], ['[data-a=label]', '라벨 발행'], ['[data-a=po]', '입고할 자재']], guide: [['.slip', '눌러서 스캔']], fifo: [['.modal [data-a=force]', '사유 고르기'], ['.h-list [data-a=lot]:nth-child(2)', '나중에 들어온 바코드'], ['.h-list [data-a=lot]', '담고 다음으로'], ['[data-a=pickgo]', '출고 시작'], ['[data-a=kit][data-v="WO-3101"]', '키팅 고르기'], ['[data-a=kit]', '키팅 고르기']], kit: [['.h-foot [data-a=pickgo]', '출고 시작'], ['.h-net.off [data-a=neton]', '먼저 다시 연결'], ['[data-a=hand]', '출고 확정'], ['[data-a=who]', '인수자 고르기'], ['[data-a=auto]', '한 번에 담기'], ['[data-a=jump]', '인수 확인으로'], ['[data-a=kit][data-v="WO-3101"]', '키팅 고르기'], ['[data-a=kit]', '키팅 고르기']],
    board: [['.slip', '눌러서 스캔']], light: [['.cells .now', '담을 칸'], ['.slip', '눌러서 스캔']], dark: [['.cells button:not(.lit)', '불 꺼진 칸'], ['.slip', '눌러서 스캔']]
  };
  const step = () => [['.modal footer .main', '이어서'], ['[data-a=iok]', '승인'], ['[data-a=ifill]', '한 번에 채우기'], ['[data-a=ireq]', '승인요청'], ['[data-a=isecond]', '2차 확인 요청'], ['[data-a=iopen]', '검사 고르기']]; NEXT.iqc = step(); NEXT.pack = step(); { const on = t => (box.querySelector('h4') || {}).textContent?.includes(t), has = t => box.textContent.includes(t), qcLeft = () => DB.wos.some(w => { const o = w.ops[DB.openOp(w)]; return o && o.st === 'run' && o.who === DB.me && o.qc.some(q => q.ok !== 1); });
    NEXT.res = [['[data-a=confirm2]', '확정'], [() => on('공정검사') && ['[data-a=rework]', '[data-a=okall]', '[data-a=fillqc]', '[data-a=qcdone]'].find(q), '검사부터 마치기'], [() => on('생산실적') && qcLeft() && '[data-a=go][data-v=work]', '검사부터 마치기'], [() => on('생산실적') && has('미투입 자재') && '[data-a=go][data-v=work]', '자재부터 투입하기'], [() => on('생산실적') && (!has('등록한 실적이 없습니다') ? '[data-a=confirm]' : box.querySelector('.cnt output')?.textContent.trim() === '0' ? '[data-a=rall]' : '[data-a=radd]'), '실적 입력'], ['[data-a=all]', '한 번에 투입'], [() => on('자재투입') && '[data-a=go][data-v=work]', '작업 실행으로'],
      [() => { const m = box.querySelector('.menu[data-v=mat] small'), n = m && m.textContent.match(/(\d+) \/ (\d+)/); return n && n[1] !== n[2] && '[data-a=go][data-v=mat]'; }, '자재투입 열기'], [() => on('작업 실행') && qcLeft() && '[data-a=go][data-v=qc]:not([disabled])', '품질검사 열기'], ['[data-a=go][data-v=res]', '작업실적 열기'], ['[data-a=start]', '작업 시작'], ['[data-a=open]', '작업 고르기']]; }
  NEXT.shift = [['[data-a=hok]', '하나씩 확인'], ['[data-a=hdone]', '인수 마치기']]; NEXT.time = [['[data-a=clk][data-v="1"]', '덜 녹은 크림 써 보기']]; NEXT.loss = [['.modal [data-a=loss]', '사유 고르기'], ['[data-a=npok]', '센 수량을 넣고 확인'], ['[data-a=fix]', '수량 맞추기'], ['[data-a=slot][data-v="M1-03"]', '릴 고르기']];
  NEXT.net = [['.h-net.has [data-a=neton]', '다시 연결'], ['[data-a=netoff]', '통신 끊기'], ['[data-a=pickgo]', '출고 시작'], ['[data-a=lot]', '담기'], ['[data-a=kit][data-v="WO-3101"]', '키팅 고르기'], ['[data-a=kit]', '키팅 고르기']]; NEXT.relabel = [['[data-a=relabel]', '사유 고르기'], ['[data-a=torn]', '라벨 재발행'], ['[data-a=lotinfo]', '자재 고르기'], ['[data-a=ex]:nth-child(3)', '위치로 찾기']]; NEXT.etc = [['[data-a=eout]:not([disabled])', '출고'], [() => box.querySelector('[data-a=ewo][aria-pressed=true]') && '[data-a=eitem]', '자재 고르기'], ['[data-a=ewo]', '작업지시 고르기'], ['[data-a=etype]', '출고 유형 고르기']];
  NEXT.sign = [['[data-a=iok]', '승인'], ['.grid [data-a=qrow]:has(.info)', '승인요청 건 고르기'], ['.stats button:has(small)', '검사 종류 고르기']]; NEXT.pareto = [['.grid tr:not(.on) [data-a=btype]', '불량 유형 고르기']]; NEXT.ncr = [['.modal [data-a=ncpick]', '불합격 고르기'], ['[data-a=ncsend]', '발행하기'], ['[data-a=ncnew]', '불합격 불러오기']]; NEXT.claim = [['[data-a=cltrace]', '제조 이력 보기']];
  NEXT.calc = [['.grid [data-a=mon]', '자재 고르기']];
  for (const k of ['ng', 'start', 'mat', 'res']) NEXT[k].unshift(['[data-a=swapjob]', '멈추고 바꾸기'], ['[data-a=instead]', '사유 고르기']);
  let goal = '', had = false, tip = null;
  function ring() { // 다시 그릴 때마다 표시를 옮긴다
    if (tip) { tip.remove(); tip = null; } box.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); if (!goal || auto) return; if (!had && ok(goal)) { goal = ''; return; }
    const modal = box.querySelector('.modal'); for (const [s, t] of NEXT[goal] || []) { const e = q(s); if (!e || (modal && !modal.contains(e))) continue; e.classList.add('hint'); tip = document.createElement('em'); tip.className = 'tip'; tip.textContent = t; const win = box.querySelector('.win'); win.append(tip); place(e, win); return; }
  }
  function place(e, win) { const a = e.getBoundingClientRect(), b = win.getBoundingClientRect(), w = tip.offsetWidth, x = Math.max(6, Math.min(b.width - w - 30, a.left - b.left + a.width / 2 - w / 2)), up = a.top - b.top > 90; tip.style.cssText = `left:${x}px;top:${up ? a.top - b.top - win.clientTop - 42 : a.bottom - b.top - win.clientTop + 10}px`; tip.hidden = a.bottom < b.top + 60 || a.top > b.bottom - 40; }
  box.addEventListener('scroll', () => { const e = box.querySelector('.hint'); if (e && tip) place(e, box.querySelector('.win')); }, true);
  const guide = f => { goal = f || ''; had = goal && ok(goal); ring(); const e = box.querySelector('.hint'); if (e && !e.closest('.modal')) nudge(e); };
  function nudge(e) { for (let p = e.parentElement; p && p !== box; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); if (a.bottom > b.bottom - 70 || a.top < b.top + 50) p.scrollTop += a.top - b.top - b.height / 2; } if (goal) ring(); }

  /* 자동 시연 대본: [제목, 설명, 여는 화면, 누를 곳들]. 이미 끝난 일은 건너뛴다 */
  const kitWait = () => DB.find('WO-3101').kit.st === '대기', w92 = () => DB.find('WO-3092'), fin = () => w92().state === '완료';
  const PLAY = [
    ['작업자 배정', '공정마다 자격이 있는 작업자를 추천받아 배정합니다.', 'office:assign', ['[data-a=auto]']],
    ['스캔과 위치등', '키팅 리스트를 스캔하면 위치와 순서가 뜨고 랙에 불이 켜집니다. 먼저 입고된 바코드부터 담습니다.', 'board:scan', ['.slip[data-v="KT-3101"]', 1600, '.cells .now', 700, '.cells .now', 700, '.cells .now', () => { let n = 0; while (kitWait() && DB.route(DB.find('WO-3101')).length && n++ < 60) Demo.act('cell', DB.route(DB.find('WO-3101'))[0].loc); }, 900], kitWait],
    ['현장 인수', '인수자가 확인하면 출고가 끝나고 현장에서 바로 투입할 수 있습니다.', 'pda:hand', ['[data-a=who]', '[data-a=hand]', 900], kitWait],
    ['릴 소진 알람', '릴이 떨어지기 전에 알람이 울리고, 교체할 릴과 자리를 알려 줍니다.', 'line:mat', [() => { const P = Demo.P[2], x = P.S.orders[0]; const s = x.slots.find(i => i.pos === 'M1-08'); if (!s.q) { P.S.pos = 'M1-08'; Demo.act('hang', 'R-0427'); } const m = x.slots.find(i => i.pos === 'M1-11'); if (x.st !== '생산') { x.people = x.people || 3; x.st = '생산'; } m.q = Math.min(m.q, 168); Demo.app.modal = null; Demo.app.render(); }, 2600, '.alarm [data-a=swap]', 500, '[data-a=swgo]', 500, '.feeders .on', 500, '.reelbox [data-v="R-0444"]', 900], () => Demo.P[2].S.reels.some(r => r.bc === 'R-0444')],
    ['공정 작업', '배정된 작업을 시작하고, 출고된 자재를 투입한 뒤 실적을 확정합니다.', 'pop:orders', ['[data-a=open][data-v="WO-3092"]', '[data-a=start]', '[data-a=go][data-v=mat]', '[data-a=all]', '[data-a=go][data-v=work]', '[data-a=go][data-v=res]', '[data-a=rall]', '[data-a=radd]', '[data-a=confirm]', '[data-a=confirm2]', 1200], () => !fin() && w92().ops[60].st !== 'done'],
    ['성적서 승인', '공정에서 측정한 값이 성적서에 이미 들어 있습니다. 승인하면 제품창고에 등록됩니다.', 'office:fi', [() => { const i = DB.reports.findIndex(r => r.st === '작성중' && r.wo === 'WO-3092'); if (i >= 0) Demo.act('fi', String(i)); }, 500, () => { const e = q('[data-a=fall]'); if (e) e.click(); }, () => { const e = q('[data-a=fex]'); if (e) e.click(); }, 700, '[data-a=freq]', '[data-a=fok]', 1600], () => DB.reports.some(r => r.wo === 'WO-3092' && r.st !== '승인')]];
  let auto = false, run = 0; const cur = document.createElement('div'); cur.className = 'ghost'; cur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-4 7z"/></svg>'; cur.hidden = true; document.body.append(cur);
  const bar = document.getElementById('auto'), wait = ms => new Promise(r => setTimeout(r, ms));
  function face(i) { const s = PLAY[i]; bar.classList.toggle('on', auto); bar.innerHTML = auto ? `<ol>${PLAY.map((p, n) => `<li class="${n < i ? 'ok' : n === i ? 'on' : ''}"><span>${p[0]}</span></li>`).join('')}</ol><p aria-live="polite">${s[1]}</p><button type="button" class="act" data-auto>직접 해 보기</button>` : `<p>작업자 배정부터 자재 출고, 생산, 성적서 승인까지 실제 화면으로 이어서 보여 드립니다.</p><button type="button" class="act" data-auto>자동 시연 보기</button>`; }
  function stop() { if (!auto) return; auto = false; run++; cur.hidden = true; face(0); ring(); }
  // 버튼을 찾아 움직이되 프로그램 창이 화면 밖으로 밀려나지 않게 한다
  function keep(d) { const a = box.getBoundingClientRect(), up = a.top - 200, down = a.bottom - innerHeight + 24; return up >= down ? up : Math.max(up, Math.min(down, d)); }
  async function play() {
    const me = ++run, on = () => auto && me === run; auto = true; goal = ''; document.getElementById('auto').scrollIntoView({ block: 'start' }); 
    for (let i = 0; i < PLAY.length && on(); i++) {
      const [, , to, acts, need] = PLAY[i]; face(i); if (need && !need()) continue; Demo.app.modal = null; Demo.open(to); await wait(60); { const d = keep(0); if (d) scrollBy({ top: d }); } await wait(840);
      for (const a of acts) {
        if (!on()) return; if (typeof a === 'number') { await wait(a); continue; } if (typeof a === 'function') { a(); await wait(500); continue; }
        let e = null; for (let t = 0; t < 40 && on() && !(e = q(a)); t++) await wait(200); if (!e || !on()) break;
        nudge(e); const r = () => { const n = q(a); return n && n.getBoundingClientRect(); }; let b = r(); if (cur.hidden) { cur.style.transform = `translate(${innerWidth / 2}px,${innerHeight / 2}px)`; cur.hidden = false; await wait(40); }
        if (b.top < 200 || b.bottom > innerHeight - 10) { scrollBy({ top: keep(b.top - innerHeight / 2) }); await wait(calm.matches ? 60 : 600); b = r(); if (!b) break; }
        cur.style.transform = `translate(${b.left + Math.min(b.width * .6, 160)}px,${b.top + b.height * .6}px)`; await wait(calm.matches ? 200 : 850); if (!on()) return; cur.classList.add('tap'); await wait(170); cur.classList.remove('tap'); e = q(a); if (e) e.click(); await wait(750);
      }
    }
    if (on()) { stop(); Demo.app.toast('시연을 마쳤습니다. 이제 직접 눌러 보세요.', 'good'); Demo.app.render(); }
  }
  bar.addEventListener('click', e => { if (e.target.closest('[data-auto]')) auto ? stop() : play(); });
  document.addEventListener('pointerdown', e => { if (auto && e.isTrusted && e.target.closest('#app,#tabs,#tries')) stop(); }, true);
  addEventListener('scroll', () => { if (auto && !cur.hidden) cur.hidden = cur.hidden; }, { passive: true }); face(0);
  return { ring, guide, play, stop, get auto() { return auto; } };
})();
