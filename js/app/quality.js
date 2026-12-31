/* 사무실 프로그램의 품질관리: 검사 현황, 불량 현황, 부적합 통보서, 시장 클레임.
   검사는 현장 POP과 같은 성적서를 읽고, 라인과 공정 POP에서 올린 불량도 여기에 쌓인다 */
'use strict';

/* ── 예시 자료 ── */
{
  const { day, pad, hm } = UI, I = DB.ITEM, LM = String(day(-31).getFullYear()).slice(2) + pad(day(-31).getMonth() + 1, 2); // 지난달 문서 번호

  /* 불량: [불량명, 공정, 라인, 작업지시, 품목, {위치: 건수}] */
  const SMT = ['SMT 1라인', 'WO-2041', '제어보드 메인 (TOP)'], CELL = (l, w, i) => [l, w, I[i].n];
  DB.defects = [['솔더 브리지', 'AOI', SMT, { U3: 8, J2: 4, U5: 2 }], ['미삽', 'AOI', SMT, { C14: 5, R27: 3, D4: 1 }], ['틀어짐', 'AOI', SMT, { J2: 4, C14: 2 }],
    ['체결 불량', '전장 조립', CELL('전장', 'WO-3097', 'AX-200'), { '단자대 고정부': 3, '차단기 레일': 1 }], ['외관 흠집', '전장 조립', CELL('전장', 'WO-3097', 'AX-200'), { '전장판 앞면': 2, '프레임 모서리': 1 }]]
    .flatMap(([n, op, [line, wo, item], pos], k) => Object.entries(pos).flatMap(([p, c]) => Array.from({ length: c }, (_, i) => ({ n, op, line, wo, item, pos: p, qty: 1, k: k * 7 + i * 13 + p.length * 3 }))))
    .map(d => { const m = 482 + d.k * 37 % 460; return { ...d, t: `${pad(m / 60 | 0, 2)}:${pad(m % 60, 2)}`, area: d.op === 'AOI' ? 'smt' : 'cell', fix: d.k % 3 ? { 미삽: '부품 교체', 틀어짐: '부품 위치 수정', '솔더 브리지': '재납땜' }[d.n] || '재조립' : '' }; })
    .sort((a, b) => b.t.localeCompare(a.t));
  DB.addDefect = d => { const x = { t: hm(), pos: '-', fix: '', ...d }; DB.defects.unshift(x); return x; };

  /* 수입검사: 승인을 기다리는 건 하나, 이미 불합격으로 확정한 건 하나 */
  const used = new Set(DB.lots.map(l => l.loc)), free = [...DB.RACK[1], ...DB.RACK[2]].flatMap(r => [1, 2, 3, 4].map(c => `${r}-4-${c}`)).filter(l => !used.has(l));
  const past = (item, qty, po, hold, more) => { const lot = { bc: DB.barcode(), item, qty, loc: free.shift(), age: 1 }; DB.lots.push(lot); const r = DB.arrive(lot, po), L = DB.insp.iqc; lot.hold = hold; r.sect.forEach(s => s.rows.forEach(x => { x.ok = 1; x.v = x.ex || ''; })); L.splice(L.indexOf(r), 1); L.push(Object.assign(r, more)); return r; };
  past('FN-120', 20, 'PO-3046', 1, { no: `IQ-${UI.YM}-040`, st: '승인요청', by: '한지우' });
  const ng = past('CV-0102', 4, 'PO-3044', 2, { no: `IQ-${UI.YM}-038`, st: '승인', by: '한지우' }).sect[1].rows[1]; ng.ok = -1;

  /* 부적합 통보서: 심각도에 따라 회신 기한이 정해진다 */
  DB.SEV = { A: 5, B: 7, C: 14 }; const VENDOR = { 'CV-0102': '공급처 C', 'CV-0101': '공급처 C', 'DR-0110': '공급처 C', 'LG-0600': '공급처 A', 'BR-0725': '공급처 A', 'HN-0211': '공급처 B' }; DB.vendor = c => VENDOR[c] || '공급처 D';
  const reply = (look, cause, stop, leak, stock) => ({ look, cause, stop, leak, stock }), notice = (n, item, o) => ({ no: `NC-${UI.YM}-${pad(n, 3)}`, item, vendor: DB.vendor(item), sev: 'B', eff: 0, reply: null, ask: '', ...o });
  DB.notices = [
    notice(7, 'BR-0725', { ref: `IQ-${UI.YM}-031`, lot: 'L-040951', cls: '치수', what: '길이 편차 기준 -0.5 ~ 0.5 mm, 측정 0.82 mm', qty: 40, made: day(-4), due: day(3), st: '회신 접수', reply: reply('반송품 10개를 다시 재어 7개에서 같은 편차를 확인했습니다.', '절곡 금형의 고정 핀이 닳아 위치가 밀렸습니다.', '고정 핀을 교체하고 5,000회마다 점검합니다.', '첫 제품과 마지막 제품의 길이를 재어 기록합니다.', '업체 재고 120개를 전수 선별했습니다.') }),
    notice(6, 'HN-0211', { ref: `IQ-${UI.YM}-027`, lot: 'L-040933', cls: '전기 특성', what: '커넥터 3번과 4번 단자 배선이 바뀜', qty: 6, sev: 'A', made: day(-7), due: day(-2), st: '회신 대기' }),
    notice(5, 'DR-0110', { ref: `IQ-${UI.YM}-022`, lot: 'L-040902', cls: '외관', what: '유리 모서리 이 빠짐', qty: 2, made: day(-16), due: day(-9), st: '유효성 확인', eff: 1, reply: reply('포장 상자 안에서 유리끼리 부딪힌 자국을 확인했습니다.', '칸막이 두께가 얇아 운송 중에 눌렸습니다.', '칸막이를 5 mm 완충재로 바꿨습니다.', '출하 전 모서리 네 곳을 확인합니다.', '재고 8장을 새 상자로 다시 포장했습니다.') }),
    notice(3, 'LG-0600', { ref: `IQ-${UI.YM}-014`, lot: 'L-040871', cls: '포장과 서류', what: '공급처 성적서 누락', qty: 10, sev: 'C', made: day(-27), due: day(-13), st: '완료', eff: 3, reply: reply('출하 담당자가 바뀌면서 성적서를 넣지 않았습니다.', '출하 확인표에 성적서 항목이 없었습니다.', '확인표에 성적서 첨부를 추가했습니다.', '상자를 닫기 전 두 사람이 확인합니다.', '해당 재고 없음') })];
  let seq = 7; const bads = r => r.sect.flatMap(s => s.rows.filter(x => x.ok === -1).map(x => [s.n, x]));
  DB.fails = () => DB.insp.iqc.filter(r => r.st === '승인' && bads(r).length && !DB.notices.some(n => n.ref === r.no));
  DB.failText = r => bads(r).map(([, x]) => x.hi === undefined ? `${x.n} 부적합` : `${x.n} 기준 ${x.lo} ~ ${x.hi} ${x.u}, 측정 ${x.v} ${x.u}`).join(', ');
  DB.draft = r => { const n = notice(++seq, r.item, { ref: r.no, lot: r.sn, cls: bads(r)[0][0], what: DB.failText(r), qty: r.qty, made: null, due: day(7), st: '작성중' }); DB.notices.unshift(n); return n; };
  DB.replyFor = () => reply('반송품을 다시 검사해 같은 부적합을 확인했습니다.', '작업 조건을 바꾼 뒤 첫 제품을 확인하지 않았습니다.', '조건을 바꾸면 첫 제품을 승인한 뒤에 생산합니다.', '출하 전 검사에 해당 항목을 추가했습니다.', '업체 재고를 전수 선별하고 부적합품을 분리했습니다.');
  DB.VSTAT = { '공급처 A': [18, 0], '공급처 B': [9, 1], '공급처 C': [11, 2], '공급처 D': [6, 0] }; // 올해 앞서 발행한 통보서 [발행, 기한 초과]

  /* 이미 출하한 제품과 시장 클레임 */
  const old = DB.order('WO-3081', 'AX-300', 2, { state: '생성', done: 60, plan: `PP-${LM}-14`, from: -60, to: -50, cust: '고객사 D' }); Object.assign(old, { state: '완료', sns: [`SN-${UI.YY}-0091`, `SN-${UI.YY}-0092`], ship: day(-46) }); DB.wos.unshift(old);
  DB.claims = [
    { no: `CL-${UI.YM}-04`, at: day(-2), sn: `SN-${UI.YY}-0091`, kind: '결함성', sym: ['구동부', '서보 모터', '위치 벗어남'], text: '연속 운전 중에 회전판이 기준 위치에서 벗어나 멈춥니다.', act: '모터 커플링을 다시 체결하고 위치를 보정했습니다.', cause: '커플링 체결 부족', part: 'SM-0400', hist: [], nc: '' },
    { no: `CL-${UI.YM}-02`, at: day(-9), sn: `SN-${UI.YY}-0092`, kind: '비결함성', sym: ['화면', '설정', '언어 변경 요청'], text: '화면 언어를 영어로 바꾸는 방법을 문의했습니다.', act: '원격으로 설정 방법을 안내했습니다.', cause: '사용 문의', part: '', hist: [], nc: '' },
    { no: `CL-${LM}-11`, at: day(-31), sn: `SN-${UI.YY}-0092`, kind: '결함성', sym: ['외장', '유리 도어', '여닫힘 불량'], text: '도어가 끝까지 닫히지 않습니다.', act: '경첩을 교체했습니다.', cause: '경첩 조립 각도', part: 'DR-0110', hist: [], nc: '종결', ncno: `QN-${LM}-008`, done: '조립 순서 개정' }];
}

/* ── 화면 ── */
const Quality = (app, O, tool) => {
  const { num, md, ymd, diff, day, esc, icon, chip, btn, grid, bar, seg, josa } = UI, I = DB.ITEM, { kpi, trace } = tool, close = (k = 'b') => btn('close', '닫기', { k });
  Object.assign(O, { qk: 'iqc', qr: '', ba: 'all', bt: '', bx: null, nt: 'list', nx: null, cx: null });

  /* 검사 현황: 검사 5종을 한 화면에서 보고 승인한다. 승인과 반려는 현장 POP과 같은 처리를 쓴다 */
  const P = { it: 'iqc', ir: null, is: 0 }, Q = Insp(app, P, () => { }, '사무실'), KIND = { iqc: '수입검사', pqc: '공정검사', fqc: '최종검사', oqc: '출하검사', pack: '포장검사' };
  const CH = { 작성중: 'warn', '2차 확인': 'warn', 승인요청: 'info', 승인: 'good', 반려: 'bad', 불합격: 'bad', 합격: 'good' }, key = r => `${r.no}/${r.round}`, open = r => !['승인', '반려'].includes(r.st);
  const judge = r => { const L = r.sect.flatMap(s => s.rows); return L.some(x => x.ok === -1 || x.ok2 === -1) ? ['불합격', 'bad'] : L.some(x => !x.ok) ? ['미판정', ''] : ['합격', 'good']; };
  const picked = () => { const L = DB.inspOf(O.qk); return L.find(r => key(r) === O.qr) || L.find(r => r.st === '승인요청') || L[0]; };
  function qc() {
    const L = DB.inspOf(O.qk), r = picked(), all = Object.keys(KIND).flatMap(k => DB.inspOf(k)), wait = all.filter(x => x.st === '승인요청').length;
    return `<div class="stats">${Object.entries(KIND).map(([k, t]) => { const l = DB.inspOf(k), a = l.filter(x => x.st === '승인요청').length; return `<button type="button" data-a="insp" data-v="${k}" aria-pressed="${O.qk === k}"><span>${t}<small>${a ? `승인 대기 ${a}건` : `전체 ${l.length}건`}</small></span><b>${l.filter(open).length}</b></button>`; }).join('')}</div>
      <div class="o-q"><section class="box"><h5>${KIND[O.qk]} 목록 <small>승인 대기 전체 ${wait}건</small></h5>${grid([['검사번호'], ['검사 대상'], ['품목'], ['차수', 'c'], ['판정'], ['상태']], L.map(x => ({ id: key(x), on: x.no === r.no && x.round === r.round, c: [x.no, x.sn + (x.more ? ` 외 ${x.more}대` : ''), I[x.item].n, x.round, chip(...judge(x)), chip(x.st, CH[x.st])] })), { a: 'qrow', cls: 'long', empty: { oqc: '최종검사를 승인하면 출하검사가 만들어집니다.', pack: '출하검사를 승인하면 포장검사가 만들어집니다.' }[O.qk] || '검사 자료가 없습니다.' })}<p class="foot-note">위 숫자는 아직 끝나지 않은 검사입니다. 현장 POP에서 승인을 요청하면 이 목록에 바로 나타납니다.</p></section>
      <section class="box">${r ? `<h5>${r.no} <span>${r.st === '승인요청' ? btn('irej', '반려', { k: 'b sm line-r' }) + btn('iok', judge(r)[1] === 'bad' ? '불합격 승인' : '승인', { k: `b sm ${judge(r)[1] === 'bad' ? 'red' : 'green'}`, i: 'check' }) : open(r) ? btn('jump', '현장에서 검사하기', { v: `pop:${O.qk}`, k: 'b sm' }) : O.qk === 'iqc' && judge(r)[1] === 'bad' ? btn('nclink', '부적합 통보서', { v: r.no, k: 'b sm main' }) : ''}</span></h5>${r.why ? `<p class="notice bad">반려 사유: ${esc(r.why)}</p>` : ''}${Q.paper({ ...r, type: O.qk })}` : '<p class="none">선택한 검사가 없습니다.</p>'}</section></div>`;
  }
  const via = name => v => { P.it = O.qk; P.ir = picked(); P.ir.type = O.qk; Q.ACT[name](v); O.qr = key(P.ir); };

  /* 불량 현황: 유형, 위치, 건별 수리까지 차례로 좁혀 간다 */
  const FIX = { smt: ['재납땜', '부품 교체', '부품 위치 수정', '재검사 정상'], cell: ['재조립', '부품 교체', '재검사 정상'] }, sum = l => l.reduce((a, d) => a + d.qty, 0);
  const tally = (l, k) => Object.entries(l.reduce((a, d) => { a[d[k]] = (a[d[k]] || 0) + d.qty; return a; }, {})).sort((a, b) => b[1] - a[1]);
  function bad() {
    const all = DB.defects.filter(d => O.ba === 'all' || d.area === O.ba), T = tally(all, 'n'), tot = sum(all), t = T.find(x => x[0] === O.bt) || T[0] || ['-', 0], L = all.filter(d => d.n === t[0]), W = tally(L, 'pos'), wait = sum(all.filter(d => !d.fix)); let acc = 0;
    if (!L.includes(O.bx)) O.bx = L.find(d => !d.fix) || L[0]; const x = O.bx;
    return `<div class="filters"><span>구분</span>${seg('barea', [['all', '전체'], ['smt', 'SMT 라인'], ['cell', '장비 조립']], O.ba)}<small>라인 POP과 공정 POP에서 올린 불량이 바로 집계됩니다</small></div>
      ${kpi([['오늘 불량', `${num(tot)}건`], ['수리 대기', `${num(wait)}건`, '', wait ? 'r' : ''], ['가장 많은 불량', t[1] ? T[0][0] : '-', tot ? `전체의 ${num(T[0][1] / tot * 100)}%` : ''], ['수리 완료율', tot ? `${num((tot - wait) / tot * 100)}%` : '-']])}
      <div class="o-q"><section class="box"><h5>불량 유형 <small>유형을 누르면 발생 위치와 내역이 바뀝니다</small></h5>${grid([['불량명'], ['건수', 'r'], ['', '', '34%'], ['비율', 'r'], ['누적', 'r']], T.map(([n, c]) => { acc += c; return { id: n, on: n === t[0], c: [n, num(c), bar(c / T[0][1] * 100), `${(c / tot * 100).toFixed(1)}%`, `${(acc / tot * 100).toFixed(1)}%`] }; }), { a: 'btype' })}</section>
      <section class="box"><h5>${t[0]} 발생 위치 <small>${t[1]}건</small></h5><div class="hbars wide">${W.slice(0, 6).map(([p, c]) => `<div><span>${esc(p)}</span><i><u style="width:${c / W[0][1] * 100}%"></u></i><b>${c}</b></div>`).join('')}</div>${W.length > 1 && W[0][1] / t[1] >= .5 ? `<p class="notice q-tip">${t[1]}건 가운데 ${W[0][1]}건이 <b>${esc(W[0][0])}</b>에서 나왔습니다. 이 위치의 조건부터 확인하세요.</p>` : ''}</section></div>
      <section class="box"><h5>${t[0]} 내역 <span>${x ? btn('bfix', x.fix ? '수리 완료' : `${esc(x.pos)} 수리 등록`, { k: 'b sm main', off: !!x.fix }) : ''}</span></h5>${grid([['시각'], ['공정'], ['라인, 작업장'], ['작업지시'], ['품목'], ['위치'], ['수량', 'r'], ['수리 내용'], ['상태']], L.map(d => ({ id: DB.defects.indexOf(d), on: d === x, c: [d.t, d.op, d.line, d.wo, d.item, esc(d.pos), d.qty, d.fix || '-', chip(d.fix ? '수리 완료' : '수리 대기', d.fix ? 'good' : 'warn')] })), { a: 'brow', cls: 'tall' })}</section>`;
  }

  /* 부적합 통보서: 발행, 업체 회신, 대책 검토, 유효성 확인, 완료 */
  const STEP = ['발행', '업체 회신', '대책 검토', '유효성 확인', '완료'], AT = { 작성중: 0, '회신 대기': 1, '보완 요청': 1, '회신 접수': 2, '유효성 확인': 3, 완료: 5 }, NC = { 작성중: 'warn', '회신 대기': 'info', '보완 요청': 'warn', '회신 접수': 'info', '유효성 확인': 'info', 완료: 'good' };
  const waiting = n => ['회신 대기', '보완 요청'].includes(n.st), late = n => waiting(n) && diff(n.due) < 0, dueText = n => n.st === '작성중' ? '-' : late(n) ? `<b class="bd">${-diff(n.due)}일 지남</b>` : waiting(n) ? `${diff(n.due)}일 남음` : '회신함';
  const REPLY = [['조사 내용', 'look'], ['원인 분석', 'cause'], ['발생 방지 대책', 'stop'], ['유출 방지 대책', 'leak'], ['재고 처리', 'stock']];
  function ledger() {
    const G = [[94, 'S', 'good'], [85, 'A', 'info'], [76, 'B', 'warn'], [0, 'C', 'bad']];
    return grid([['공급처'], ['발행', 'r'], ['회신 대기', 'r'], ['기한 초과', 'r'], ['회신율', '', '28%'], ['', 'r'], ['등급', 'c']], Object.entries(DB.VSTAT).map(([v, [n0, l0]]) => { const m = DB.notices.filter(n => n.vendor === v && n.st !== '작성중'), n = n0 + m.length, l = l0 + m.filter(late).length, k = (n - l) / n * 100, g = G.find(x => k >= x[0]); return { c: [v, n, m.filter(waiting).length, l ? `<b class="bd">${l}</b>` : 0, bar(k), `${k.toFixed(1)}%`, chip(g[1], g[2])] }; })) + '<p class="foot-note">회신율 = (발행 − 기한 초과) ÷ 발행. S는 94% 이상, A는 85% 이상, B는 76% 이상입니다.</p>';
  }
  function ncr() {
    const n = O.nx = DB.notices.includes(O.nx) ? O.nx : DB.notices[0], f = DB.fails().length, at = AT[n.st], ed = n.st === '작성중';
    const next = { 작성중: ['내용과 심각도를 확인하고 발행하세요. 발행한 뒤에는 고칠 수 없습니다.', btn('ncsend', '업체에 발행', { k: 'b main' })], '회신 대기': [`회신 요청일은 ${md(n.due)}입니다.`, btn('ncgot', '회신 접수 (예시 회신)', { k: 'b main' })], '보완 요청': [`보완 요청: ${esc(n.ask)}`, btn('ncgot', '보완 회신 접수 (예시 회신)', { k: 'b main' })], '회신 접수': ['업체가 보낸 원인과 대책을 검토하세요.', btn('ncmore', '보완 요청', { k: 'b line-r' }) + btn('ncok', '대책 수용', { k: 'b green', i: 'check' })], '유효성 확인': ['대책을 적용한 뒤 들어온 3개 LOT에서 같은 불량이 없는지 확인합니다.', n.eff < 3 ? btn('nclot', `${n.eff + 1}번째 LOT 이상 없음`, { k: 'b main' }) : btn('ncend', '통보서 완료', { k: 'b green', i: 'check' })], 완료: ['유효성까지 확인하고 끝낸 통보서입니다.', ''] }[n.st];
    return `<section class="box"><div class="subtabs">${[['list', `통보서 ${DB.notices.length}`], ['book', '공급처별 회신율']].map(([k, t]) => `<button type="button" data-a="nt" data-v="${k}" aria-pressed="${O.nt === k}">${t}</button>`).join('')}<span class="right">${btn('ncnew', `불합격 불러오기 ${f || ''}`, { k: 'b sm main', i: 'plus' })}</span></div>
      ${O.nt === 'book' ? ledger() : grid([['문서번호'], ['공급처'], ['품목'], ['부적합 내용'], ['수량', 'r'], ['심각도', 'c'], ['회신 기한'], ['상태']], DB.notices.map(x => ({ id: x.no, on: x === n, c: [x.no, x.vendor, I[x.item].n, `<span class="cut">${esc(x.what)}</span>`, num(x.qty), x.sev, dueText(x), chip(x.st, NC[x.st])] })), { a: 'nrow', cls: 'mid2' })}</section>
      ${O.nt === 'book' ? '' : `<section class="box"><h5>${n.no} <small>${n.vendor}, ${I[n.item].n}</small><span>${btn('ncdoc', '통보서 보기', { k: 'b sm', i: 'doc' })}</span></h5><ol class="q-step">${STEP.map((s, i) => `<li class="${i < at ? 'ok' : i === at ? 'on' : ''}"><i>${i < at ? icon('check') : i + 1}</i><b>${s}</b>${i === 3 && at >= 3 ? `<small>${n.eff} / 3 LOT</small>` : ''}</li>`).join('')}</ol><div class="q-next"><p>${next[0]}</p>${next[1]}</div>
      <div class="o-q even"><dl class="q-dl"><div><dt>부적합 내용</dt><dd>${esc(n.what)}</dd></div><div><dt>분류</dt><dd>${n.cls}</dd></div><div><dt>수량, LOT</dt><dd>${num(n.qty)} ${I[n.item].u}, ${n.lot}</dd></div><div><dt>근거 검사</dt><dd>${n.ref}</dd></div><div><dt>심각도</dt><dd>${ed ? seg('ncsev', Object.entries(DB.SEV).map(([k, d]) => [k, `${k} (${d}일)`]), n.sev) : `${n.sev}, 회신 ${DB.SEV[n.sev]}일`}</dd></div><div><dt>회신 요청일</dt><dd>${ymd(n.due)}${ed ? ' 예정' : ''}</dd></div></dl>
      ${n.reply ? `<dl class="q-dl">${REPLY.map(([t, k]) => `<div><dt>${t}</dt><dd>${esc(n.reply[k])}</dd></div>`).join('')}</dl>` : `<p class="none">${ed ? '발행하면 업체 회신을 받을 수 있습니다.' : '업체 회신을 기다리고 있습니다.'}</p>`}</div></section>`}`;
  }
  const doc = n => `<div class="paper"><header><h6>부적합 통보서</h6><table><tr><th>작성</th><th>승인</th></tr><tr><td>${DB.me}</td><td>${n.st === '작성중' ? '' : '<i>발행</i>'}</td></tr></table></header><dl><div><dt>문서번호</dt><dd>${n.no}</dd></div><div><dt>수신</dt><dd>${n.vendor}</dd></div><div><dt>품목</dt><dd>${I[n.item].n}</dd></div><div><dt>LOT</dt><dd>${n.lot}</dd></div><div><dt>부적합 수량</dt><dd>${num(n.qty)} ${I[n.item].u}</dd></div><div><dt>회신 요청일</dt><dd>${ymd(n.due)}</dd></div></dl><table class="body q-doc"><tr><th>부적합 내용</th><td>${esc(n.what)}</td></tr><tr><th>요청 사항</th><td>위 부적합의 원인을 조사하고 발생 방지 대책, 유출 방지 대책, 재고 처리 결과를 회신해 주시기 바랍니다.</td></tr>${REPLY.map(([t, k]) => `<tr><th>${t}</th><td>${n.reply ? esc(n.reply[k]) : ''}</td></tr>`).join('')}</table></div>`;

  /* 시장 클레임: 출하한 제품의 문제를 제조 이력과 잇는다 */
  function claim() {
    const c = O.cx = O.cx || DB.claims[0], w = DB.wos.find(x => x.sns.includes(c.sn)), N = k => DB.claims.filter(k).length;
    return `${kpi([['접수', `${DB.claims.length}건`, '최근 3개월'], ['결함성', `${N(x => x.kind === '결함성')}건`], ['비결함성', `${N(x => x.kind !== '결함성')}건`], ['조치 중인 부적합', `${N(x => x.nc === '조치 중')}건`]])}
      <section class="box"><h5>클레임 목록</h5>${grid([['접수번호'], ['접수일'], ['제조번호'], ['고객'], ['불량 증상'], ['구분'], ['부적합']], DB.claims.map(x => ({ id: x.no, on: x === c, c: [x.no, md(x.at), x.sn, DB.wos.find(o => o.sns.includes(x.sn)).cust, x.sym.join(' / '), chip(x.kind, x.kind === '결함성' ? 'bad' : ''), x.nc ? chip(x.nc, x.nc === '종결' ? 'good' : 'warn') : '-'] })), { a: 'crow' })}</section>
      <section class="box"><h5>${c.no} <small>${c.sn}, ${w.cust}</small><span>${btn('cltrace', '제조 이력 보기', { v: c.sn, k: 'b sm main', i: 'trace' })}</span></h5><div class="o-q even"><dl class="q-dl"><div><dt>접수 내용</dt><dd>${c.text}</dd></div><div><dt>조치 사항</dt><dd>${c.act}</dd></div><div><dt>원인 구분</dt><dd>${c.cause}</dd></div><div><dt>교체, 점검 부품</dt><dd>${c.part ? I[c.part].n : '없음'}</dd></div><div><dt>출하일</dt><dd>${ymd(w.ship)}</dd></div></dl>
      <div><h5>결함성 검토 ${seg('clkind', [['결함성', '결함성'], ['비결함성', '비결함성']], c.kind)}</h5>${c.hist.length ? grid([['검토일시'], ['바꾸기 전'], ['바꾼 뒤'], ['사유']], c.hist.map(h => ({ c: h }))) : '<p class="foot-note">구분을 바꾸면 검토자와 사유가 이력으로 남습니다.</p>'}
      <h5 class="mt">부적합 ${c.ncno ? `<small>${c.ncno}${c.done ? `, 조치: ${esc(c.done)}` : ''}</small>` : ''}</h5>${c.nc === '종결' ? '<p class="foot-note">조치를 마치고 종결했습니다.</p>' : c.nc ? btn('clend', '조치 내용을 적고 종결', { k: 'b sm green' }) : btn('clnc', `${w.no}의 부적합으로 등록`, { k: 'b sm', off: c.kind !== '결함성' })}</div></div></section>`;
  }

  const N = () => O.nx, say = (t, k = 'good') => app.toast(t, k), pickOne = (a, l) => `<div class="kinds">${l.map(t => btn(a, t, { v: t, k: 'b' })).join('')}</div>`;
  const ACT = {
    insp(v) { app.modal = null; O.qk = v; O.qr = ''; }, qrow(v) { O.qr = v; }, ipaper: via('ipaper'), irej: via('irej'), irej2(v) { via('irej2')(v); DB.flags.add('sign'); }, iok() { via('iok')(); DB.flags.add('sign'); },
    nclink(v) { app.modal = null; const n = DB.notices.find(x => x.ref === v); tool.open('ncr'); O.nt = 'list'; if (n) O.nx = n; else ACT.ncpick(v); },
    barea(v) { O.ba = v; O.bt = ''; }, btype(v) { O.bt = v; DB.flags.add('pareto'); }, brow(v) { O.bx = DB.defects[v]; },
    bfix() { const d = O.bx; app.ask(`${d.n} 수리 등록`, `<p>${d.item}의 <b>${esc(d.pos)}</b> 위치입니다. 수리한 내용을 고르세요.</p>${pickOne('bfix2', FIX[d.area])}`, close()); }, bfix2(v) { const d = O.bx; d.fix = v; app.modal = null; DB.note('사무실', `${d.wo} ${d.n} 수리, ${v}`); say('수리 내용을 등록했습니다. 불량 이력은 지워지지 않고 함께 남습니다.'); },
    nt(v) { O.nt = v; }, nrow(v) { O.nx = DB.notices.find(n => n.no === v); }, ncdoc() { app.ask('부적합 통보서', doc(N()), close('b main'), 'wide'); },
    ncnew() { const L = DB.fails(); app.ask('통보서를 만들 불합격 고르기', L.length ? grid([['검사번호'], ['품목'], ['공급처'], ['부적합 내용']], L.map(r => ({ id: r.no, c: [r.no, I[r.item].n, DB.vendor(r.item), esc(DB.failText(r))] })), { a: 'ncpick' }) : '<p>통보서를 만들지 않은 불합격이 없습니다. 공정 POP의 수입검사에서 기준을 벗어난 값을 넣고 불합격으로 승인하면 여기에 나타납니다.</p>', close() + (L.length ? '' : btn('jump', '수입검사 열기', { v: 'pop:iqc', k: 'b main' }))); },
    ncpick(v) { app.modal = null; O.nt = 'list'; O.nx = DB.draft(DB.fails().find(r => r.no === v)); say('검사 결과로 통보서를 채웠습니다. 심각도를 정하고 발행하세요.'); },
    ncsev(v) { N().sev = v; N().due = day(DB.SEV[v]); },
    ncsend() { const n = N(); n.st = '회신 대기'; n.made = day(0); DB.flags.add('ncr'); DB.note('사무실', `${n.no} 발행, ${n.vendor}`); say(`${n.vendor}에 발행했습니다. 회신 요청일은 ${md(n.due)}입니다.`); },
    ncgot() { const n = N(); n.reply = { ...(n.reply || DB.replyFor()) }; if (n.ask) n.reply.stop += ` (보완: ${n.ask} 반영)`; n.st = '회신 접수'; n.ask = ''; DB.note('사무실', `${n.no} 업체 회신 접수`); say('업체 회신을 접수했습니다. 원인과 대책을 검토하세요.'); },
    ncmore() { app.ask('보완 요청', `<p>부족한 내용을 고르면 회신 요청일을 3일 뒤로 다시 정합니다.</p>${pickOne('ncmore2', ['원인 분석 근거', '유출 방지 대책', '재고 선별 결과'])}`, close()); }, ncmore2(v) { const n = N(); app.modal = null; n.ask = v; n.st = '보완 요청'; n.due = day(3); DB.note('사무실', `${n.no} 보완 요청, ${v}`); say('업체에 보완을 요청했습니다.', 'warn'); },
    ncok() { const n = N(); n.st = '유효성 확인'; DB.note('사무실', `${n.no} 대책 수용`); say('대책을 수용했습니다. 이어서 들어오는 3개 LOT을 확인합니다.'); }, nclot() { N().eff++; say(`${N().eff}번째 LOT에서 같은 불량이 없음을 기록했습니다.`); }, ncend() { const n = N(); n.st = '완료'; DB.note('사무실', `${n.no} 완료`); say('유효성을 확인하고 통보서를 완료했습니다.'); },
    crow(v) { O.cx = DB.claims.find(c => c.no === v); }, cltrace(v) { DB.flags.add('claim'); trace(v); },
    clkind(v) { const c = O.cx; if (v === c.kind) return; if (c.nc) return say('부적합으로 등록한 클레임은 구분을 바꿀 수 없습니다.', 'warn'); app.ask(`${josa(v, '으로', '로')} 바꾸는 사유`, pickOne('clkind2', v === '결함성' ? ['같은 증상 반복', '제조 원인 확인'] : ['사용 방법 문의', '설치 환경 문제', '소모품 교체']), close()); O.ck = v; },
    clkind2(v) { const c = O.cx; app.modal = null; c.hist.unshift([`${md(day(0))} ${UI.hm()}`, c.kind, O.ck, v]); c.kind = O.ck; DB.note('사무실', `${c.no} ${c.kind}, ${v}`); say('구분과 사유를 저장했습니다.'); },
    clnc() { const c = O.cx; c.nc = '조치 중'; c.ncno = `QN-${UI.YM}-${UI.pad(10 + DB.claims.indexOf(c), 3)}`; DB.note('사무실', `${c.no} 부적합 등록 ${c.ncno}`); say(`${josa(c.ncno, '으로', '로')} 등록했습니다. 조치가 끝나면 종결하세요.`); },
    clend() { app.ask('조치 내용', pickOne('clend2', ['체결 순서 개정', '공정검사 항목 추가', '작업자 재교육']), close()); }, clend2(v) { const c = O.cx; app.modal = null; c.nc = '종결'; c.done = v; DB.note('사무실', `${c.ncno} 종결, ${v}`); say('조치 내용을 남기고 부적합을 종결했습니다.'); }
  };
  return { VIEW: { qc, bad, ncr, claim }, ACT, late: () => DB.notices.filter(late), tally };
};
