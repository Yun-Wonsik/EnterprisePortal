'use strict';
{
  // 문의받을 곳. 비워 두면 문의 버튼이 보이지 않는다.
  const CONTACT = { email: 'tomreal@naver.com', phone: '' };

  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)'), S = Plant.s, B = Build, U = Build.s, num = UI.num;
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  if (CONTACT.email) { $('mail').href = `mailto:${CONTACT.email}`; $('mail').hidden = false; const c = document.querySelector('[data-cta]'); c.href = '#maker'; c.textContent = '도입 문의'; }
  if (CONTACT.phone) { $('tel').href = `tel:${CONTACT.phone}`; $('tel').textContent = CONTACT.phone; $('tel').hidden = false; }

  /* 좁은 화면의 메뉴 */
  const burger = $('burger'), menu = on => { document.body.classList.toggle('nav-on', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? '메뉴 닫기' : '메뉴 열기'); };
  burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => { if (!e.target.closest('.burger') && (e.target.closest('#menu a') || !e.target.closest('#menu'))) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nav-on')) { menu(false); burger.focus(); } });

  /* 라인형 공장 */
  const LINE = [
    { rail: '전체', m: [[-42, 47, 40], [3, 0, 4]], p: [-16, 41, 62], q: [4.5, 0, 3], f: 32, spots: [['자재 창고', -21, 5.6, -8], ['SMT 라인', 14, 2.8, 0], ['MI, FCT', 24, 2.6, 11.5], ['장비 조립', 10, 3, 23], ['라인 현황판', 16, 7.4, -20.7]] },
    { id: 'tour', rail: '입고', sys: 'WMS', t: '입고와 동시에 이력이 시작됩니다', d: '입고 의뢰와 실물을 대조하고 박스마다 바코드 라벨을 발행합니다. LOT, 입고일, 유통기한이 이 순간부터 자재와 함께 움직입니다.', live: () => ['방금 발행한 라벨', `L-${UI.YY}${String(1200 + (S.t / 3.1 | 0)).padStart(5, '0')}`], p: [-13.5, 5.2, 23], q: [-20.4, 1, 11.2], f: 32, spots: [['입고 차량', -29, 4, 11.5], ['라벨 발행', -19, 2.4, 11.5]] },
    { rail: '보관', sys: 'WMS', t: '자재를 찾아다니지 않습니다', d: '랙, 단, 열까지 정해 보관합니다. 키팅 리스트를 스캔하면 창고 앞 모니터에 이동 순서가 나오고, 담을 칸에 불이 켜집니다. 같은 품목은 먼저 입고된 바코드부터 안내합니다.', live: () => ['보관 중인 칩 릴', `${S.stock}개`], p: [-18.4, 3.4, 10.2], q: [-18.6, 2.2, -8], f: 42, spots: [["위치등", -20.4, 3.4, .6], ["안내 모니터", -15.4, 3.5, 3.9]] },
    { rail: '키팅', sys: 'WMS', t: '릴은 통째로 나가고, 남은 만큼 돌아옵니다', d: '필요한 저항이 3,000개여도 5,000개짜리 릴이 나갑니다. 불출 수량과 사용 수량을 따로 관리하고, 돌아온 릴은 잔량 그대로 다시 재고가 됩니다.', live: () => ['이번 불출', `R-${String(S.reelNo + 1).padStart(4, '0')}`], p: [3.6, 5.4, 15.6], q: [-3, .9, 6.4], f: 32, spots: [['키팅 랙', -4, 2.4, 5.2]] },
    { rail: '피더', sys: '라인형 MES', t: '오삽은 시작되기 전에 차단합니다', d: '피더 자리와 릴을 함께 스캔해 부품을 대조합니다. 릴이 떨어지기 전에 경고등과 알람으로 알리고, 창고에는 보충 불출을 자동으로 요청합니다.', live: () => S.reel <= 7 ? ['소진 알람, 새 릴 이동 중', `${S.reel}장`, 1] : ['현재 릴로 생산 가능', `${S.reel}장`], p: [8.4, 3.1, 6.6], q: [12.4, .95, .8], f: 33, spots: [['피더 자리', 11, 1.25, 1.5], ['마운터 1', 12, 2.7, 0]] },
    { rail: '생산', sys: '라인형 MES', t: '멈춘 시간까지 데이터로 남깁니다', d: '인쇄, 검사, 장착, 납땜 실적이 실시간으로 집계됩니다. 마운터를 직접 멈춰 보세요. 정체된 보드와 비가동 시간이 그대로 기록됩니다.', button: '<button type="button" class="act" id="downBtn">마운터 1 멈추기</button>', live: () => S.down ? ['비가동: 노즐 막힘', `${Math.floor(S.downSec)}초`] : ['오늘 양품', num(S.good)], p: [15.5, 7, 12.5], q: [11.6, .8, -.2], f: 34, spots: [['마운터 1', 12, 2.7, 0], ['마운터 2', 16.5, 2.7, 0], ['리플로우', 23.5, 2.2, 0], ['AOI', 29.7, 2.5, 0]] },
    { rail: 'Gate', sys: 'MES + WMS', t: '세지 않은 보드는 넘어가지 않습니다', d: 'AOI를 통과한 수량으로 실적을 확정하고 매거진마다 이동표를 붙입니다. Gate에서 스캔하는 순간 재공 위치가 SMT에서 MI로 바뀌어, 공정 사이에 놓인 보드도 찾을 수 있습니다.', live: () => ['AOI 불량률', `${(S.defect / Math.max(1, S.good + S.defect) * 100).toFixed(1)}%`], p: [45.5, 4.4, 14], q: [36.6, 1.3, 3.4], f: 34, spots: [['AOI', 29.7, 2.5, 0], ['Gate', 38, 3, 5.2]] },
    { rail: 'MI, FCT', m: [[19, 5.6, 22], [13.2, .9, 11]], sys: '라인형 MES', t: '수작업 공정도 같은 이력으로 이어집니다', d: 'PCBA 투입부터 부품 삽입, FCT 검사까지 실적이 이어집니다. 불량은 부품 위치와 함께 수리 공정으로 넘어가고, 수리 내용을 남긴 뒤 다시 검사합니다.', live: () => ['FCT 합격', num(541 + S.t % 700 / 5)], p: [15.5, 4.8, 20.6], q: [10.6, .9, 11], f: 36, spots: [['부품 삽입', 15, 2.5, 11.5], ['FCT 검사', 8.5, 2.3, 10.4]] },
    { rail: '장비 조립', sys: '공정형 MES', t: '조립 공정은 제조번호로 관리합니다', d: '라인과 달리 한 대씩 완성하는 조립 현장에는 공정형 MES를 적용합니다. 아래의 공정형 공장에서 한 대가 완성되는 전체 과정을 볼 수 있습니다.', button: '<a class="act" href="#shop">공정형 공장 둘러보기</a>', live: () => ['성능 시험 공정', Shop.status(3).no], p: [8.5, 6.4, 36.5], q: [14.6, .9, 22.4], f: 36, spots: [['본체 조립', 3.6, 2.7, 21], ['총조립', 12.9, 2.7, 21], ['성능 시험', 17.5, 2.9, 22.6], ['최종검사', 26.8, 2.7, 21]] },
    { rail: '관제', m: [[15.8, 9, 17], [15.8, 2.6, -20]], sys: 'ERP', t: '현장의 데이터가 경영의 근거가 됩니다', d: '모든 라인의 계획, 실적, 불량, 비가동을 한 화면에서 확인합니다. 생산 실적과 자재 사용량은 ERP로 이어져 발주와 납기 판단을 뒷받침합니다.', live: () => ['SMT 1라인 달성률', `${(S.good / S.order * 100).toFixed(1)}%`], p: [15.8, 6.2, 3.5], q: [15.8, 4.6, -20], f: 38, spots: [] }];

  /* 공정형 공장: 공정마다 8m씩 떨어져 있다 */
  const at = i => i * 8, log = i => () => ({ title: `${i ? B.no(i) : '키팅 WO-3095'} 기록`, rows: B.records(i) });
  const stop = (i, t, d, spots, more) => ({ rail: B.STAGES[i].name, sys: `공정 ${B.STAGES[i].no}  ${B.STAGES[i].name}`, t, d, log: log(i), p: [at(i) + 3.6, 3.3, 9.2], q: [at(i) + .2, 1.25, -.4], f: 33, m: [[at(i) + 2.2, 3.4, 10.5], [at(i), 1.3, 0]], spots: spots.map(s => [s[0], at(i) + s[1], s[2], s[3]]), ...more });
  const SHOP = [
    { rail: '전체', lift: .05, low: .16, m: [[52, 15, 36], [27, 1, -1]], p: [-9, 12.5, 25], q: [23, .4, -1.5], f: 32, spots: B.STAGES.slice(1, 7).map((c, i) => [c.name, at(i + 1), 2.9, 0]) },
    stop(0, '자재가 다 모여야 조립을 시작합니다', '작업지시를 확정하면 BOM에 따라 키팅 목록이 만들어집니다. 위치 안내를 따라 담으면 먼저 들어온 자재인지 자동으로 확인합니다.', [['키팅 대차', 0, 2.1, .2], ['위치 표시 선반', 0, 2.7, -2.4]], { id: 'shopTour', p: [4.2, 3.6, 9.4], q: [-.6, 1.1, -1.2] }),
    stop(1, '첫 부품부터 이력이 쌓입니다', '프레임을 투입하는 순간부터 제조번호에 기록이 남습니다. 누가, 언제, 어떤 자재로 조립했는지 언제든 확인할 수 있습니다.', [['호이스트', 0, 4.0, 0], ['본체 프레임', -1.1, 1.8, .6]]),
    stop(2, '도면이 바뀐 날, 옛 표준서가 사고를 냅니다', '작업대에 붙은 종이는 개정을 모릅니다. 공정을 열면 최신 작업표준서가 함께 열리고, 핵심 부품은 시리얼까지 대조해 규격이 다른 자재의 투입을 막습니다.', [['전장판', 0, .98, .2], ['전선 작업대', 3.1, 2.3, -2.2]]),
    stop(3, '판정은 기준에 따라 자동으로 내립니다', '측정값을 입력하면 상한과 하한을 기준으로 합격 여부를 판정합니다. 공정검사를 통과해야 다음 공정이 열립니다.', [['조립 로봇', 2.35, 2.9, -.9], ['시료 회전판', -.52, 1.4, .1]]),
    stop(4, '부품이 남은 채 끝났다면, 어딘가 빠진 것입니다', '키팅한 자재와 실제 투입한 자재를 끝까지 대조합니다. 하나라도 빠지면 양품 실적을 등록할 수 없습니다.', [['제어 모니터', 1.42, 1.8, .8], ['배선 하네스', -1, 1.95, -.4]]),
    stop(5, '불합격은 다음 공정으로 넘어가지 않습니다', '시험을 불합격시켜 보세요. 재작업과 재시험을 거쳐 합격해야 공정이 이어지며, 최초 측정값도 이력에 보존됩니다.', [['시험실', 0, 3.3, 0], ['측정 화면', 4.1, 2.8, -1.3]], { button: '<button type="button" class="act" id="failBtn">시험 불합격 처리</button>', p: [at(5) + 6.6, 3.6, 10.4], q: [at(5) + 1.2, 1.45, -.4], f: 34 }),
    stop(6, '실적 확정과 함께 완제품이 됩니다', '커버를 체결하고 외관을 확인합니다. 마지막 공정의 실적을 확정하면 완제품으로 등록되고 최종검사로 이어집니다.', [['외관 조명', -1.9, 3.3, 0], ['유리 도어', .4, 2.2, .7]]),
    stop(7, '성적서는 만드는 동안 채워집니다', '앞 공정에서 잰 값이 성적서에 자동으로 들어갑니다. 품질 책임자가 승인해야 출하할 수 있고, 반려한 성적서도 차수별로 남습니다.', [['최종검사 성적서', 3.2, 2.5, -1.4]], { p: [at(7) + 5.4, 3, 8.8], q: [at(7) + 1.1, 1.3, -.4] }),
    stop(8, '출하한 뒤에도 이력은 이어집니다', '포장 체크리스트를 확인하고 박스 라벨을 발행합니다. 고객이 문제를 알려 오면 제조번호 하나로 공정과 부품까지 거슬러 올라갑니다.', [['박스 라벨', .1, 1.9, .95], ['출하 차량', 13.4, 4.1, .1]], { p: [at(8) + 8.2, 5, 13.6], q: [at(8) + 3.6, 1.3, -.6], f: 38 })];

  const line = window.lineTour = Tour({ root: $('start'), make: World, list: LINE, clock: () => S.t }), shop = window.shopTour = Tour({ root: $('shop'), make: ShopWorld, list: SHOP, clock: () => U.t });

  /* 문제와 해결 */
  const PAIN = [['장부 재고와 실물이 맞지 않습니다', '입고, 불출, 투입, 반납을 모두 바코드로 처리합니다. 생산 실적이 등록되면 사용한 자재가 자동으로 차감되어 장부와 실물이 함께 움직입니다.', 'pda:kit', '창고 PDA 체험하기'], ['자재 하나를 잘못 걸어 LOT 전체를 폐기했습니다', '피더 자리와 릴이 일치하지 않으면 등록되지 않습니다. 모든 자리가 확인되기 전에는 생산을 시작할 수 없습니다.', 'line:mat', '라인 POP 체험하기'], ['납기를 답하는 데 하루가 걸립니다', '완제품 재고, 진행 중인 생산, 부족 자재의 조달 기간을 종합해 납기와 산정 근거를 즉시 제시합니다.', 'office:due', '납기 조회 체험하기'], ['불량의 영향 범위를 알 수 없습니다', '제조번호나 LOT 하나로 거쳐 온 공정과 투입 자재를 확인하고, 같은 자재를 사용한 제품까지 바로 찾아냅니다.', 'office:trace', '이력 추적 체험하기'], ['같은 불량이 다시 들어옵니다', '불합격 자재는 통보서로 업체에 알리고 회신 기한을 셉니다. 대책을 적용한 뒤 들어온 3개 LOT까지 확인해야 끝납니다.', 'office:ncr', '부적합 통보서 체험하기'], ['불량은 세는데 원인은 모릅니다', '유형별 건수에서 부품 위치까지 좁혀 봅니다. 어디에 몰렸는지 보이면 무엇부터 고칠지 정할 수 있습니다.', 'office:bad', '불량 현황 체험하기']];
  $('painList').innerHTML = PAIN.map(p => `<div><div class="vz" data-vz aria-hidden="true"></div><h3>${p[0]}</h3><p>${p[1]}</p><button type="button" data-open="${p[2]}">${p[3]}</button></div>`).join('');

  const MAP = [['영업', ['거래처 관리', '수주 등록과 확정', '납기 조회', '3개월 영업계획']], ['생산관리', ['생산계획', 'BOM과 모델 옵션', '자재소요계획(MRP)', '작업지시', '키팅 목록']], ['구매', ['구매요청', '발주', '입고 의뢰', '공급처 반품']], ['창고', ['입고와 라벨 발행', '위치와 평면도', '피킹과 불출', '선입선출, 유통기한', '이동, 실사, 반납']], ['현장 POP', ['피더 자재 걸기', '자재 투입과 교체', '실적과 불량', '비가동', '작업표준서']], ['품질', ['수입, 공정, 최종검사', '출하검사, 포장검사', '검사 양식과 성적서 승인', '불량 현황과 수리', '부적합 통보서', '시장 클레임']], ['포장과 출하', ['포장 BOM', '포장지시', '체크리스트', '박스 라벨', '출하 확정']], ['경영', ['종합현황', '라인 모니터링', 'LOT, 제조번호 추적', '사용자별 권한']]];
  Story.start(MAP); Mrp.start(); Day.start(); Day.asks();
  const DO = [['현장 진단', '교대 시간에 맞춰 라인과 창고를 함께 돌며, 문서에 없는 실제 순서를 적습니다.', '업무 흐름도'], ['범위 설정', '효과가 큰 공정부터 우선순위를 정하고, 현장에 맞는 MES 유형을 선택합니다.', '화면 목록과 일정표'], ['기준정보 구축', '창고 위치에 이름을 붙이고, 도면과 실제가 다른 BOM부터 바로잡은 뒤 데이터를 옮깁니다.', '데이터 이관 결과서'], ['시범 운영', '한 라인에서 실제 작업지시로 돌립니다. 기존 방식과 나란히 기록해 숫자가 어긋나는 곳을 찾습니다.', '검증 결과와 개선 목록'], ['확대와 안정화', '전체 라인으로 넓힙니다. 교육은 회의실이 아니라 작업자가 쓰는 그 자리에서 합니다.', '사용자 매뉴얼']];
  $('stepsList').innerHTML = DO.map((d, i) => `<li>${Story.plant(i)}<h3>${d[0]}</h3><p>${d[1]}</p><span>${d[2]}</span></li>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (!b) return; Show.stop(); Demo.open(b.dataset.open); Show.guide(b.dataset.goal); (b.closest('#tries') ? $('app') : $('screens')).scrollIntoView({ block: b.closest('#tries') ? 'nearest' : 'start' }); });

  /* 실행 */
  let playing = !calm.matches, before = 0, slow = 0; const plays = [...document.querySelectorAll('.play')];
  const label = () => plays.forEach(p => put(p, playing ? '일시 정지' : '움직이기')); plays.forEach(p => { p.onclick = () => { playing = !playing; label(); }; });
  $('downBtn').onclick = () => { Plant.setDown(!S.down); paint(); };
  $('failBtn').onclick = () => { if (!U.hold) U.failNext = true; if (!playing) { playing = true; label(); } paint(); };
  function paint() {
    Plant.light = DB.lights(); line.paint(); shop.paint(); Demo.live();
    put($('downBtn'), S.down ? '비가동 해제' : '마운터 1 멈추기'); $('downBtn').classList.toggle('on', S.down);
    put($('failBtn'), U.hold ? `재작업 중, ${Math.ceil(U.hold)}초 후 재시험` : U.failNext ? '시험 진행 중' : '시험 불합격 처리'); $('failBtn').disabled = !!(U.hold || U.failNext);
  }
  function frame(t) {
    const ms = t - before, dt = Math.min(.1, ms / 1000); before = t;
    if (playing) { Plant.step(dt / 2); Plant.step(dt / 2); Shop.step(dt); B.step(dt); } Demo.step(dt); Live.frame(dt, playing);
    line.frame(dt, ms, playing); if (shop.near()) shop.open(); shop.frame(dt, ms, playing);
    if (t - slow > 150) { slow = t; paint(); }
    requestAnimationFrame(frame);
  }
  Demo.app.mounted = () => { Live.mount(); setTimeout(Show.ring); }; Live.mount(); Demo.open("office"); label(); paint(); line.open();
  requestAnimationFrame(t => { before = t; frame(t); });
}
