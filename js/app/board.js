/* 창고 앞 큰 모니터: KittingList를 스캔하면 위치와 순서를 띄우고 렉의 위치등을 켠다 */
'use strict';

const Board = app => {
  const { num, md, icon, btn, field, code39, bar } = UI, B = { code: '', auto: 0, tick: 0, last: '' };
  const wo = () => { const w = DB.lit.no && DB.find(DB.lit.no); return w && w.kit.st === '대기' ? w : null; }, waits = () => DB.wos.filter(w => w.kit.st === '대기');
  const slip = w => `<button type="button" class="slip" data-a="sheet" data-v="${w.kit.no}"><small>${DB.ITEM[w.item].n} ${w.qty}대, ${w.kit.rows.length}품목</small>${code39(w.kit.no)}<b>${w.kit.no}</b></button>`;
  const scan = `<div class="scan">${'%'}</div>`, eye = '<div class="bd-eye" data-live="wh"><span>창고 위치등</span></div>';
  function rack(k, L, now) { // 렉을 앞에서 본 모습. 불이 켜진 칸을 누르면 담는다
    return `<div class="bd-rack"><h5>${k} 렉 정면 <small>불이 켜진 칸을 누르면 담습니다</small></h5><div class="cells">${[4, 3, 2, 1].map(l => `<i>${l}단</i>` + [1, 2, 3, 4].map(c => { const loc = `${k}-${l}-${c}`, s = L.filter(x => x.loc === loc), have = DB.lots.some(x => x.loc === loc && x.qty > 0); return `<button type="button" data-a="cell" data-v="${loc}" class="${s.length ? 'lit' : ''} ${loc === now ? 'now' : ''}" aria-label="${loc}${s.length ? ', 불 켜짐' : ''}"><u></u>${s.length ? `<b>${num(s.reduce((a, x) => a + x.qty, 0))}</b><small>${DB.ITEM[s[0].item].n}</small>` : have ? '<em></em>' : ''}</button>`; }).join('')).join('')}<i></i>${[1, 2, 3, 4].map(c => `<i>${c}열</i>`).join('')}</div></div>`;
  }
  function html() {
    const w = wo(), box = scan.replace('%', field('code', B.code, '작업지시 또는 KittingList 바코드', 'data-enter="scan"') + btn('scan', '스캔', { k: 'b main', i: 'scan' }));
    if (!w) return `<div class="bd-idle"><section><h4>KittingList를 스캔하세요</h4><p>자재 위치와 이동 순서가 이 화면에 나오고, 창고에서는 해당하는 칸에 불이 켜집니다.</p>${box}<div class="bd-slips">${waits().map(slip).join('') || '<p class="none">출고할 키팅이 없습니다. 사무실에서 작업지시를 확정하면 여기에 나타납니다.</p>'}</div></section>${eye}</div>`;
    const L = DB.route(w), s = L[0], all = w.kit.rows.length, done = w.kit.rows.filter(r => r.got >= r.need).length, it = s && DB.ITEM[s.item], now = s ? s.loc.slice(0, 5) : '';
    const head = `<header class="bd-head"><div><b>${w.kit.no}</b><span>${w.no}, ${DB.ITEM[w.item].n} ${w.qty}대</span></div><div class="bd-prog"><span>담은 품목 <b>${done} / ${all}</b></span>${bar(done / all * 100)}</div><div class="tools">${s ? btn('auto', B.auto ? '멈추기' : '이어서 담아 보기', { k: 'b' }) : ''}${btn('other', '다른 키팅', { k: 'b' })}</div></header>`;
    if (!s) return head + `<div class="bd-end">${icon('check')}<h4>${L.lack.length ? '남은 품목의 재고가 부족합니다' : '모두 담았습니다. 위치등을 껐습니다'}</h4><p>${L.lack.length ? L.lack.map(x => `${DB.ITEM[x[0]].n} ${x[1]}개`).join(', ') : '현장 인수자가 PDA에서 확인하면 출고가 끝납니다.'}</p>${L.lack.length ? btn('jump', 'PDA에서 입고 처리', { v: 'pda:recv', k: 'b main big' }) : btn('jump', 'PDA에서 인수 확인', { v: 'pda:hand', k: 'b main big' })}</div>`;
    return head + `<div class="bd-next"><div><span>지금 갈 위치</span><b>${s.loc}</b></div><div><span>${s.item}</span><b>${it.n}</b></div><div><span>담을 수량</span><b>${num(s.qty)} ${it.u}</b></div><div><span>${s.bc}</span><b>${md(s.in)} 입고</b><em>${s.of > 1 ? `재고 ${s.of}건 중 ${s.nth}번째로 들어옴` : '이 품목의 유일한 재고'}</em></div></div>
      <div class="bd-main"><div>${eye}<div class="bd-plans">${[1, 2].map(f => `<figure class="${DB.floorOf(s.loc) === f ? 'on' : ''}">${DB.plan(f, L, now)}<figcaption>자재 ${f}층</figcaption></figure>`).join('')}</div></div>
      <div>${rack(now, L, s.loc)}<div class="bd-list"><h5>담을 순서 <small>같은 품목은 먼저 입고된 바코드부터</small></h5><ol data-scroll="bd">${L.map((x, i) => `<li class="${i ? '' : 'now'}"><i>${i + 1}</i><b>${x.loc}</b><span>${DB.ITEM[x.item].n}</span><small>${md(x.in)} 입고</small><strong>${num(x.qty)}</strong></li>`).join('')}</ol></div></div></div>`;
  }
  function take(loc) { const w = wo(); if (!w) return; const s = DB.route(w).filter(x => x.loc === loc); if (!s.length) { Sound.warn(); DB.flags.add('dark'); return app.toast(`${loc} 위치는 담을 칸이 아닙니다. 불이 켜진 칸을 확인하세요.`, 'bad'); }
    s.forEach(x => { const l = DB.lots.find(q => q.bc === x.bc); l && DB.take(w, l, x.r); }); Sound.scan(); DB.flags.add('light'); const left = DB.route(w); app.toast(left.length ? `${loc} 칸을 담아 불을 껐습니다. 다음은 ${left[0].loc}입니다.` : '마지막 품목까지 담았습니다.', 'good'); if (!left.length) { B.auto = 0; DB.note('창고 현황판', `${w.kit.no} 전 품목 피킹`); } }
  const ACT = {
    scan() { const w = DB.kitScan(B.code); if (Array.isArray(w)) { Sound.warn(); return app.toast(...w); } Sound.scan(); DB.lit.no = w.no; B.code = ''; B.auto = 0; DB.flags.add('board'); DB.note('창고 현황판', `${w.kit.no} 스캔, 위치등 켜기`); app.toast(`${DB.route(w).length}개 칸에 불을 켰습니다.`, 'good'); },
    sheet(v) { B.code = v; ACT.scan(); }, other() { DB.lit.no = ''; B.auto = 0; }, cell: take, auto() { B.auto = B.auto ? 0 : 1; B.tick = .3; }
  };
  return { id: 'board', name: '창고 현황판', sys: 'WMS', where: '창고 앞에 거는 큰 모니터', device: 'screen', brand: '창고 현황판', html, act: (a, v) => ACT[a] && ACT[a](v), go(v) { if (v === 'scan') ACT.other(); else if (!wo() && waits()[0]) ACT.sheet(waits()[0].kit.no); }, input(k, v) { B[k] = v; }, tools: { home: () => ACT.other() }, B,
    step(dt) { if (!B.auto || app.modal || !app.shown('board')) return; B.tick -= dt; if (B.tick > 0) return; B.tick = 1.3; const w = wo(), s = w && DB.route(w)[0]; if (!s) { B.auto = 0; return; } take(s.loc); app.render(); } };
};
