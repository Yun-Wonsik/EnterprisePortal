/* 네 프로그램이 함께 쓰는 예시 자료. 한 화면에서 처리하면 다른 화면이 같은 값을 읽는다.
   새로고침하면 처음 상태로 돌아간다. */
'use strict';

const DB = (() => {
  const { pad, day, work, diff } = UI, M = (n, spec, u, lead, safe, sn = 0) => ({ n, spec, u, lead, safe, sn });
  const ITEM = {
    'AX-300': { n: '자동 분석기 AX-300', u: '대' }, 'AX-200': { n: '자동 분석기 AX-200', u: '대' },
    'FR-1200': M('메인 프레임', '알루미늄 1200×650', 'EA', 14, 3, 1), 'CL-0400': M('기둥 프로파일', '45×45 L1700', 'EA', 7, 16), 'PL-0310': M('작업대 플레이트', '1060×540', 'EA', 10, 3), 'BT-M8': M('육각 볼트 M8', 'L25 SUS', 'EA', 3, 300),
    'CT-0450': M('제어 보드', 'Rev.C', 'EA', 21, 3, 1), 'PS-2400': M('전원 모듈', '24V 600W', 'EA', 14, 3, 1), 'RL-0024': M('릴레이', '24V 4P', 'EA', 7, 30), 'CB-0012': M('차단기', 'AC 220V 20A', 'EA', 7, 30),
    'TR-0048': M('시료 회전판', '48구', 'EA', 18, 2, 1), 'LG-0600': M('리니어 가이드', 'L600', 'EA', 20, 4), 'SM-0400': M('서보 모터', '400W', 'EA', 28, 6, 1),
    'HN-0211': M('배선 하네스', 'AX 공용', 'SET', 9, 3), 'VT-0320': M('밸브 유닛', '16포트', 'EA', 16, 3, 1), 'MN-0150': M('제어 모니터', '15인치', 'EA', 10, 3, 1), 'BR-0725': M('고정 브래킷', 'SUS 2T', 'EA', 5, 40),
    'CV-0101': M('옆 커버', '좌우 1조', 'SET', 12, 3), 'CV-0102': M('앞 커버', '좌우 공용', 'EA', 12, 6), 'DR-0110': M('유리 도어', '강화 5T', 'EA', 15, 3), 'LB-0900': M('제품 명판', 'AL 60×20', 'EA', 3, 20)
  };
  const FILL = [['NT-M6', '너트 M6'], ['WS-M8', '평와셔 M8'], ['CT-150', '케이블 타이'], ['SP-020', '스페이서'], ['TB-008', '단자대'], ['FN-120', '냉각 팬'], ['HS-010', '수축 튜브'], ['GR-004', '구리스'], ['KN-030', '손잡이'], ['CS-075', '캐스터']]; FILL.forEach(f => { ITEM[f[0]] = M(f[1], '', 'EA', 5, 0); });
  const ROUTE = [[10, '본체 조립', '조립 A'], [20, '전장 조립', '전장'], [30, '구동부 조립', '조립 B'], [40, '총조립', '총조립'], [50, '성능 시험', '시험실'], [60, '커버와 외관', '조립 C']];
  const BOM300 = { 10: [['FR-1200', 1], ['CL-0400', 4], ['PL-0310', 1], ['BT-M8', 24]], 20: [['CT-0450', 1], ['PS-2400', 1], ['RL-0024', 7], ['CB-0012', 9]], 30: [['TR-0048', 1], ['LG-0600', 2], ['SM-0400', 3]], 40: [['HN-0211', 1], ['VT-0320', 1], ['MN-0150', 1], ['BR-0725', 8]], 50: [], 60: [['CV-0101', 1], ['CV-0102', 2], ['DR-0110', 1], ['LB-0900', 1]] };
  const BOM = { 'AX-300': BOM300, 'AX-200': { ...BOM300, 30: [['TR-0048', 1], ['LG-0600', 1], ['SM-0400', 2]], 40: [['HN-0211', 1], ['MN-0150', 1], ['BR-0725', 6]] } };
  const QC = { 40: [['체결 토크', 'N·m', 11, 13], ['배선 극성', ''], ['이동 간섭', '']], 50: [['반복 정밀도', 'mm', 0, .03], ['위치 정밀도', 'mm', 0, .05], ['온도 안정도', '℃', -.5, .5], ['비상정지 동작', '']] };
  const flat = code => Object.entries(BOM[code]).flatMap(([op, l]) => l.map(([c, q]) => [c, q, +op]));

  /* 재고: 바코드 하나가 한 줄 [품목, 수량, 위치, 입고 후 지난 날] */
  let seq = 41200; const barcode = () => `L-${pad(seq++, 6)}`;
  const lots = [['FR-1200', 3, 'A-R01-1-1', 21], ['FR-1200', 4, 'A-R01-1-3', 6], ['CL-0400', 12, 'A-R01-2-2', 34], ['CL-0400', 40, 'A-R02-2-1', 9], ['PL-0310', 2, 'A-R02-1-2', 28], ['PL-0310', 5, 'A-R02-1-4', 5], ['BT-M8', 180, 'B-R01-3-2', 41], ['BT-M8', 1000, 'B-R01-3-3', 12],
    ['CT-0450', 2, 'C-R01-2-1', 25], ['CT-0450', 6, 'C-R01-2-2', 8], ['PS-2400', 3, 'C-R01-1-3', 19], ['PS-2400', 4, 'C-R02-1-1', 4], ['RL-0024', 60, 'C-R02-3-2', 17], ['CB-0012', 70, 'C-R02-3-4', 30],
    ['TR-0048', 2, 'A-R03-1-2', 15], ['TR-0048', 2, 'A-R03-2-2', 3], ['LG-0600', 5, 'A-R03-3-1', 22], ['LG-0600', 6, 'A-R03-3-4', 7], ['SM-0400', 4, 'C-R03-1-2', 36], ['SM-0400', 5, 'C-R03-1-4', 11],
    ['HN-0211', 6, 'C-R03-3-1', 13], ['VT-0320', 5, 'A-R04-2-3', 18], ['MN-0150', 6, 'C-R04-2-2', 10], ['BR-0725', 120, 'B-R02-2-1', 26], ['CV-0101', 5, 'B-R03-1-1', 14], ['CV-0102', 9, 'B-R03-1-3', 14], ['DR-0110', 2, 'B-R04-1-2', 20], ['DR-0110', 3, 'B-R04-1-4', 2], ['LB-0900', 80, 'B-R02-4-4', 33]
  ].map(([item, qty, loc, age]) => ({ bc: barcode(), item, qty, loc, age }));
  const RACK = { 1: ['A-R01', 'A-R02', 'A-R03', 'A-R04', 'B-R01', 'B-R02', 'B-R03', 'B-R04'], 2: ['C-R01', 'C-R02', 'C-R03', 'C-R04', 'D-R01', 'D-R02'], F: ['F-R01', 'F-R02', 'F-R03'] };
  [...RACK[1], ...RACK[2]].forEach((r, i) => { for (let l = 1; l <= 4; l++) for (let c = 1; c <= 4; c++) { const h = (i * 37 + l * 13 + c * 29) % 17, loc = `${r}-${l}-${c}`; if (h < 6 && !lots.some(x => x.loc === loc)) lots.push({ bc: barcode(), item: FILL[(i + l * 3 + c) % 10][0], qty: 50 + h * 45, loc, age: 5 + h * 9 }); } });
  const stock = code => lots.filter(l => l.item === code && !l.hold).reduce((a, l) => a + l.qty, 0), fifo = code => lots.filter(l => l.item === code && l.qty > 0 && !l.hold).sort((a, b) => b.age - a.age);

  /* 작업지시. ops[공정] = {st: wait|run|pause|done, good, bad, used:[{item, bc, qty}], qc:[{n,u,lo,hi,v,ok}], who} */
  let snSeq = 117; const SN = () => `SN-${UI.YY}-${pad(++snSeq, 4)}`, OLD = {}; Object.keys(ITEM).forEach((c, i) => { OLD[c] = `L-0${40100 + i * 7}`; });
  const WHO = ['김현수', '이정민', '박서준', '최은영', '정민재', '한지우'], qcOf = (op, fill) => (QC[op] || []).map(([n, u, lo, hi], i) => ({ n, u, lo, hi, v: !fill ? '' : hi === undefined ? '' : op === 40 ? '12.1' : ['0.018', '0.021', '0.2'][i], ok: fill ? 1 : 0 }));
  function order(no, item, qty, { state = '지시확정', done = 0, run = 0, plan = '', from = 0, to = 5, kit = '완료', cust = '' } = {}) {
    const w = { no, item, qty, state, plan, from: day(from), to: day(to), cust, sns: state === '생성' ? [] : Array.from({ length: qty }, SN), ops: {}, kit: { no: no.replace('WO', 'KT'), st: kit, rows: [] }, issued: [] };
    ROUTE.forEach(([op], i) => { const fin = op <= done; w.ops[op] = { st: fin ? 'done' : op === run ? 'run' : 'wait', good: fin ? qty : 0, bad: 0, used: fin ? BOM[item][op].map(([c, q]) => ({ item: c, bc: OLD[c], qty: q * qty })) : [], qc: qcOf(op, fin), who: fin || op === run ? WHO[i] : '', plan: kit === '완료' ? WHO[i] : '', at: fin ? day(from - 6 + i) : null, sec: 0, res: [] }; });
    if (kit === '완료') flat(item).filter(x => x[2] > done).forEach(([c, q, op]) => w.issued.push({ item: c, bc: OLD[c], qty: q * qty, left: q * qty, op })); return w;
  }
  const plans = [{ no: `PP-${UI.YM}-09`, item: 'AX-300', qty: 4, out: 2, due: day(26), so: 'SO-1204', cust: '고객사 A' }, { no: `PP-${UI.YM}-11`, item: 'AX-200', qty: 3, out: 0, due: day(33), so: 'SO-1207', cust: '고객사 B' }, { no: `PP-${UI.YM}-12`, item: 'AX-300', qty: 5, out: 0, due: day(41), so: 'SO-1211', cust: '고객사 C' }];
  const find = no => wos.find(w => w.no === no), wos = [order('WO-3088', 'AX-300', 1, { state: '완료', done: 60, plan: `PP-${UI.YM}-02`, from: -9, to: -3, cust: '고객사 D' }), order('WO-3090', 'AX-200', 2, { state: '완료', done: 60, plan: `PP-${UI.YM}-04`, from: -7, to: -1, cust: '고객사 B' }),
    order('WO-3092', 'AX-300', 1, { state: '진행', done: 50, plan: `PP-${UI.YM}-05`, from: -5, to: 1, cust: '고객사 A' }), order('WO-3095', 'AX-300', 2, { state: '진행', done: 30, plan: `PP-${UI.YM}-07`, from: -3, to: 4, cust: '고객사 C' }), order('WO-3097', 'AX-200', 1, { state: '진행', done: 10, run: 20, plan: `PP-${UI.YM}-08`, from: -1, to: 7, cust: '고객사 E' })];
  let woSeq = 3101;
  function kitting(w) { // 먼저 들어온 바코드부터 배정
    w.kit.st = '대기'; w.kit.rows = flat(w.item).map(([c, q, op]) => ({ item: c, need: q * w.qty, got: 0, op }));
  }
  function release(w) { w.state = '지시확정'; w.sns = Array.from({ length: w.qty }, SN); kitting(w); }
  { const w = order(`WO-${woSeq++}`, 'AX-300', 2, { state: '생성', plan: `PP-${UI.YM}-09`, from: 1, to: 10, kit: '없음', cust: '고객사 A' }); release(w); wos.push(w); }
  function create(p, qty) { const w = order(`WO-${woSeq++}`, p.item, qty, { state: '생성', plan: p.no, from: 2, to: 12, kit: '없음', cust: p.cust }); wos.push(w); p.out += qty; return w; }

  /* 작업자 배정. 숙련: A 단독 작업, B 작업 가능, 없음 배정 불가 */
  const ME = '홍길동', SKILL = { 김현수: { 10: 'A', 40: 'B', 60: 'B' }, 이정민: { 20: 'A', 40: 'B' }, 박서준: { 10: 'B', 30: 'A' }, 최은영: { 40: 'A', 50: 'B' }, 정민재: { 30: 'B', 50: 'A' }, 한지우: { 20: 'B', 60: 'A' }, 홍길동: { 10: 'B', 20: 'B', 30: 'B', 40: 'A', 50: 'B', 60: 'A' } };
  find('WO-3092').ops[60].plan = ME; find('WO-3095').ops[40].plan = ME;
  const load = n => wos.filter(w => ['지시확정', '진행'].includes(w.state)).reduce((a, w) => a + ROUTE.filter(([op]) => w.ops[op].st !== 'done' && (w.ops[op].who || w.ops[op].plan) === n).length, 0);
  const advise = op => Object.keys(SKILL).filter(n => SKILL[n][op]).sort((a, b) => load(a) - load(b) || (SKILL[a][op] < SKILL[b][op] ? -1 : 1))[0];

  /* 검사 5종. 항목과 기준값은 모두 시연용으로 새로 쓴 예시다. 줄 형식은 성적서와 같다 */
  const FORM = {
    iqcE: [['포장과 서류', [['포장 파손 없음'], ['품번과 수량 일치'], ['공급처 성적서 첨부']]], ['외관', [['기판과 단자 손상'], ['커넥터 휨']]], ['전기 특성', [['입력 전압', 'V', 23.5, 24.5, '24.1'], ['절연 저항', 'MΩ', 100, 999, '320']]]],
    iqcM: [['포장과 서류', [['포장 파손 없음'], ['품번과 수량 일치'], ['공급처 성적서 첨부']]], ['외관', [['찍힘과 긁힘'], ['도장과 도금 상태']]], ['치수', [['길이 편차', 'mm', -.5, .5, '0.12'], ['직각도', 'mm', 0, .2, '0.06']]]],
    oqc: [['구성 확인', [['제조번호와 출하지시 일치'], ['부속품 수량'], ['설명서와 성적서 동봉']]], ['외관 재확인', [['운반 중 긁힘 없음'], ['도어 여닫힘']]], ['동작 재확인', [['전원 투입과 초기화'], ['누설 전류', 'mA', 0, .5, '0.11']]]],
    pack: [['완충과 고정', [['움직이는 부품 고정'], ['완충재 위치'], ['방습제 투입']]], ['박스', [['총중량', 'kg', 80, 130, '104.6'], ['밴딩과 봉인'], ['취급 주의 표시']]], ['라벨', [['제조번호 바코드 읽힘'], ['고객과 배송지 일치']]]]
  };
  const sheet = f => FORM[f].map(([n, l]) => ({ n, rows: l.map(([t, u, lo, hi, ex]) => ({ n: t, u, lo, hi, ex, v: '', ok: 0 })) })), insp = { iqc: [], oqc: [], pack: [] }, iseq = { iqc: 40, oqc: 17, pack: 14 }, HEAD = { iqc: 'IQ', oqc: 'OQ', pack: 'PK' };
  function inspect(type, d, form = type) { const r = { type, no: `${HEAD[type]}-${UI.YM}-${pad(++iseq[type], 3)}`, round: 1, st: '작성중', by: '홍길동', why: '', sect: sheet(form), ...d }; insp[type].unshift(r); return r; }
  const ELEC = ['CT-0450', 'PS-2400', 'SM-0400', 'VT-0320', 'MN-0150'], arrive = (lot, po) => { lot.hold = 1; return inspect('iqc', { sn: lot.bc, item: lot.item, qty: lot.qty, lot, from: po }, ELEC.includes(lot.item) ? 'iqcE' : 'iqcM'); };
  function pqc() { return wos.flatMap(w => [40, 50].map(op => { const o = w.ops[op], at = openOp(w); if (w.state === '생성' || (o.st !== 'done' && at !== op)) return null; const bad = o.qc.some(q => q.ok === -1); return { type: 'pqc', no: `PQ-${w.no.slice(3)}-${op}`, sn: w.sns[0], more: w.qty - 1, item: w.item, w, op, o, round: 1 + (o.again || 0), by: o.who || o.plan || '-', why: '', st: o.st === 'done' ? '승인' : bad ? '불합격' : o.qc.every(q => q.ok === 1) ? '합격' : o.st === 'wait' ? '작업 전' : '작성중', sect: [{ n: ROUTE.find(r => r[0] === op)[1], rows: o.qc }] }; })).filter(Boolean).sort((a, b) => (a.st === '승인') - (b.st === '승인')); }
  const inspOf = t => t === 'fqc' ? reports : t === 'pqc' ? pqc() : insp[t];

  /* 최종검사 성적서 */
  const SECT = [['외관 검사', [['커버 조립 상태'], ['표면 흠집'], ['명판과 라벨']]], ['기능 검사', [['전원 투입'], ['화면 표시와 터치'], ['비상정지']]], ['전기 안전', [['접지 저항', 'Ω', 0, .1, '0.04'], ['절연 저항', 'MΩ', 100, 999, '210'], ['누설 전류', 'mA', 0, .5, '0.12']]], ['성능 시험', [['반복 정밀도', 'mm', 0, .03, '0.018'], ['위치 정밀도', 'mm', 0, .05, '0.021'], ['온도 안정도', '℃', -.5, .5, '0.2']]]];
  let fiSeq = 28; const reports = [];
  function report(w, sn, { st = '작성중', full = false, blank = 0, round = 1, base } = {}) {
    const seen = w.ops[50].qc.filter(q => q.hi !== undefined).map(q => q.v); let k = 0; const r = { no: base ? base.no : `FI-${UI.YM}-${pad(++fiSeq, 3)}`, sn, wo: w.no, item: w.item, round, st, by: '최은영', at: new Date(), why: '', sect: SECT.map(([n, l]) => ({ n, rows: l.map(([t, u, lo, hi, v]) => { k++; const have = full || blank && k <= 12 - blank; return { n: t, u, lo, hi, v: k > 9 ? seen[k - 10] || v : v && (full || have) ? v : "", ok: full || (v && k > 9) || have ? 1 : 0, auto: v && k > 9 }; }) })) };
    reports.unshift(r); return r;
  }
  report(wos[0], wos[0].sns[0], { st: '승인', full: true }); report(wos[1], wos[1].sns[0], { st: '승인요청', full: true }); report(wos[1], wos[1].sns[1], { blank: 5 });
  let fg = 0; const toStock = r => { const loc = `F-R0${1 + (fg / 6 | 0)}-1-${1 + fg % 4}`; fg++; lots.push({ bc: r.sn, item: r.item, qty: 1, loc, age: 0 }); inspect('oqc', { sn: r.sn, item: r.item, wo: r.wo, stage: 1 }); return loc; }; toStock(reports[2]);
  { const free = [...RACK[1], ...RACK[2]].flatMap(r => [2, 3].flatMap(l => [1, 2, 3, 4].map(c => `${r}-${l}-${c}`))).filter(x => !lots.some(l => l.loc === x)); [['LG-0600', 4, 'PO-3047'], ['PS-2400', 6, 'PO-3049']].forEach(([item, qty, po], i) => { const l = { bc: barcode(), item, qty, loc: free[i * 9], age: 0 }; lots.push(l); arrive(l, po); }); inspect('pack', { sn: wos[0].sns[0], item: 'AX-300', wo: 'WO-3088' }); }

  /* 발주와 입고 예정 */
  const pos = [{ no: 'PO-3051', item: 'SM-0400', qty: 6, due: day(1), got: 0 }, { no: 'PO-3054', item: 'DR-0110', qty: 4, due: day(0), got: 0 }, { no: 'PO-3055', item: 'VT-0320', qty: 4, due: day(0), got: 0 }, { no: 'PO-3058', item: 'CT-0450', qty: 5, due: day(12), got: 0 }], prs = [];
  const onOrder = c => pos.filter(p => p.item === c).reduce((a, p) => a + p.qty - p.got, 0) + lots.filter(l => l.item === c && l.hold === 1).reduce((a, l) => a + l.qty, 0); // 수입검사 대기 수량도 들어올 자재로 본다
  /* 자재 소요: 남은 생산계획과 아직 키팅하지 않은 작업지시를 BOM으로 펼친다 */
  function mrp() {
    const need = {}, add = (item, qty, d, no) => flat(item).forEach(([c, q]) => { const n = need[c] || (need[c] = { q: 0, l: [] }); n.q += q * qty; n.l.push([d, q * qty, no]); });
    wos.filter(w => w.kit.st === '대기' || w.state === '생성').forEach(w => add(w.item, w.qty, w.from, w.no)); plans.forEach(p => { if (p.qty > p.out) add(p.item, p.qty - p.out, new Date(+p.due - 10 * 864e5), p.no); });
    return Object.entries(need).map(([c, n]) => { const have = stock(c), po = onOrder(c), pr = prs.filter(p => p.item === c).reduce((a, p) => a + p.qty, 0), short = Math.max(0, n.q + ITEM[c].safe - have - po - pr); let run = have + po + pr; n.l.sort((a, b) => a[0] - b[0]); const hit = n.l.find(x => (run -= x[1]) < 0); n.d = (hit || n.l[n.l.length - 1])[0]; // 재고가 처음 모자라는 날
      const by = new Date(+n.d - ITEM[c].lead * 864e5), left = diff(by); return { code: c, src: n.l, need: n.q, have, po, pr, short, d: n.d, by, st: !short ? (pr ? '요청됨' : '충분') : left < 0 ? '늦음' : left <= 5 ? '이번 주' : '여유' }; });
  }
  /* 출고 동선: 먼저 들어온 바코드로 자리를 정하고, 층마다 가운데 통로를 한 번만 지나는 순서로 세운다 */
  const floorOf = l => 'AB'.includes(l[0]) ? 1 : 2, rowOf = l => 'AC'.includes(l[0]) ? 0 : 1, colOf = l => +l.slice(3, 5), key = l => floorOf(l) * 1e4 + colOf(l) * 1e3 + rowOf(l) * 500 + +l[6] * 10 + +l[8];
  const inDay = l => day(-l.age);
  function route(w) {
    const used = {}, L = [], lack = []; w.kit.rows.forEach(r => { let q = r.need - r.got; if (q <= 0) return; const F = fifo(r.item); F.forEach((l, k) => { const n = Math.min(q, l.qty - (used[l.bc] || 0)); if (q <= 0 || n <= 0) return; used[l.bc] = (used[l.bc] || 0) + n; L.push({ loc: l.loc, item: r.item, bc: l.bc, qty: n, r, in: inDay(l), nth: k + 1, of: F.length }); q -= n; }); if (q > 0) lack.push([r.item, q]); });
    L.sort((a, b) => key(a.loc) - key(b.loc)); L.lack = lack; return L;
  }
  function take(w, l, r) { const n = Math.min(l.qty, r.need - r.got); r.got += n; l.qty -= n; w.issued.push({ item: r.item, bc: l.bc, qty: n, left: n, op: r.op }); if (!l.qty) lots.splice(lots.indexOf(l), 1); return n; }
  /* 위치등: 지금 출고 중인 키팅의 칸에 불을 켠다. 담으면 꺼진다 */
  const kitScan = code => { const c = (code || '').trim().toUpperCase(), w = wos.find(x => x.no === c || x.kit.no === c); return !c ? ['바코드를 스캔하거나 번호를 넣으세요.', 'warn'] : !w ? [`${UI.esc(c)} 번호를 찾을 수 없습니다.`, 'bad'] : w.state === '생성' ? ['지시확정 전이라 키팅 목록이 없습니다.', 'warn'] : w.kit.st !== '대기' ? [`${w.kit.no}은 이미 출고가 끝났습니다.`, 'warn'] : w; };
  const lit = { no: '' }, lights = () => { const w = lit.no && find(lit.no); return w && w.kit.st === '대기' ? route(w).map(s => s.loc) : null; };
  function plan(f, L, now) { // 층 평면도: 랙, 걷는 길, 순번
    const X = l => 57 + (colOf(l) - 1) * 70, stops = [...new Set(L.filter(s => floorOf(s.loc) === f).map(s => s.loc.slice(0, 5)))]; let d = 'M14 170V88', n = 0;
    stops.forEach(k => { d += `H${X(k)}V${rowOf(k) ? 100 : 76}V88`; });
    return `<svg class="fplan" viewBox="0 0 300 184" role="img" aria-label="${f}층 창고 평면도, 들를 랙 ${stops.length}곳">${RACK[f].map(k => { const on = stops.indexOf(k), x = X(k) - 29, y = rowOf(k) ? 102 : 26; return `<g class="${on < 0 ? '' : k === now ? 'on now' : 'on'}"><rect x="${x}" y="${y}" width="58" height="48" rx="4"/>${[0, 1, 2].map(i => `<path d="M${x} ${y + 12 + i * 12}h58"/>`).join('')}<rect class="tagbg" x="${x + 8}" y="${y + 15}" width="42" height="18" rx="3"/><text x="${x + 29}" y="${y + 28}">${k}</text></g>`; }).join('')}${stops.length ? `<path class="way" d="${d}" pathLength="100"/>` : ''}${stops.map(k => { n++; return `<g class="pin ${k === now ? 'now' : ''}"><circle cx="${X(k)}" cy="${rowOf(k) ? 100 : 76}" r="10"/><text x="${X(k)}" y="${(rowOf(k) ? 100 : 76) + 4.5}">${n}</text></g>`; }).join('')}<g class="gate"><rect x="4" y="158" width="78" height="22" rx="4"/><text x="43" y="173">키팅 구역</text></g></svg>`;
  }

  const flags = new Set(), log = []; const note = (sys, t, at) => { log.unshift({ t: at || UI.hm(), sys, x: t }); log.length = Math.min(log.length, 30); };
  const openOp = w => ROUTE.map(r => r[0]).find(op => w.ops[op].st !== 'done');
  return { ITEM, ROUTE, BOM, RACK, SECT, OLD, lots, plans, wos, pos, prs, reports, flags, log, note, barcode, stock, fifo, flat, create, release, report, toStock, mrp, onOrder, openOp, find, qcOf, me: ME, SKILL, load, advise, route, plan, take, floorOf, lit, lights, kitScan, inDay, inspect, arrive, inspOf, insp, order };
})();
