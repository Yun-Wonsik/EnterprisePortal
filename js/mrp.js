/* 본문의 MRP 계산기. 체험 화면과 같은 BOM, 재고, 조달 기간으로 그 자리에서 계산한다 */
'use strict';
const Mrp = (() => {
  const $ = id => document.getElementById(id), { num, md } = UI, DAY = 864e5, BUILD = 10, S = { n: 4, d: 45 }; let sel = '';
  const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  function calc() {
    const ship = new Date(+day0() + S.d * DAY), need = new Date(+ship - BUILD * DAY);
    return { ship, need, L: DB.flat('AX-300').map(([c, q]) => { const it = DB.ITEM[c], use = q * S.n, have = DB.stock(c), po = DB.onOrder(c), all = use + it.safe, a = Math.min(all, have), b = Math.min(all - a, po), short = all - a - b, by = new Date(+need - it.lead * DAY), left = Math.round((by - day0()) / DAY); return { c, it, use, have, po, all, a, b, short, by, left }; }).sort((x, y) => (y.short > 0) - (x.short > 0) || x.left - y.left) };
  }
  function draw() {
    const { ship, need, L } = calc(), short = L.filter(x => x.short), late = short.filter(x => x.left < 0), top = L.slice(0, 7), x = L.find(q => q.c === sel) || top[0], span = Math.max(S.d, 45) + 4, P = d => (d + 14) / (span + 14) * 100;
    $('mrpN').textContent = S.n; document.querySelectorAll('[data-mrpd]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mrpd === S.d));
    $('mrpSum').innerHTML = short.length ? `<b>${S.n}대</b>를 만들려면 <b>${short.length}종</b>을 더 사야 합니다. ${late.length ? `<mark>${late.length}종은 오늘 주문해도 늦습니다.</mark> 납기를 다시 정하거나 조달을 앞당겨야 합니다.` : `가장 급한 ${short[0].it.n}의 발주기한은 <b>${md(short[0].by)}</b>입니다.`}` : `<b>${S.n}대</b>를 만들 자재가 모두 있습니다. 지금 작업지시를 내려도 됩니다.`;
    $('mrpFlow').innerHTML = [['수주', `${S.n}대`], ['BOM 전개', `${L.length}품목`], ['재고와 입고 예정', `${L.filter(q => q.a + q.b > 0).length}품목 차감`], ['부족', `${short.length}종`], ['발주기한', short.length ? md(short[0].by) : '-']].map((t, i) => `<li class="${i > 2 && short.length ? 'hot' : ''}"><span>${t[0]}</span><b>${t[1]}</b></li>`).join('');
    const old = {}; $('mrpList').querySelectorAll('[data-c]').forEach(e => { old[e.dataset.c] = [...e.querySelectorAll('u')].map(u => u.style.width); });
    $('mrpList').innerHTML = `<div class="mr-h"><span>자재</span><span class="keys"><i class="s1"></i>현재고<i class="s2"></i>입고 예정<i class="s3"></i>부족</span><span>오늘<em>필요일 ${md(need)}</em></span></div>` + top.map(q => { const w = [q.a, q.b, q.short].map(v => `${v / q.all * 100}%`), s = q.short; return `<button type="button" data-c="${q.c}" aria-pressed="${q === x}"><span><b>${q.it.n}</b><small>${s ? `${num(s)} ${q.it.u} 부족` : '충분'}</small></span><span class="mr-bar" title="필요 ${num(q.all)}"><u class="s1" data-w="${w[0]}" style="width:${(old[q.c] || ['0%'])[0]}"></u><u class="s2" data-w="${w[1]}" style="width:${(old[q.c] || [0, '0%'])[1]}"></u><u class="s3" data-w="${w[2]}" style="width:${(old[q.c] || [0, 0, '0%'])[2]}"></u></span><span class="mr-time"><i class="now" style="left:${P(0)}%"></i>${s ? `<u class="${q.left < 0 ? 'late' : ''}" style="left:${Math.max(0, P(q.left))}%;right:${100 - P(S.d - BUILD)}%"></u><em class="${q.left < 0 ? 'late' : ''}">${q.left < 0 ? `${-q.left}일 늦음` : `${md(q.by)}까지 발주`}</em>` : ''}</span></button>`; }).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => $('mrpList').querySelectorAll('u[data-w]').forEach(u => { u.style.width = u.dataset.w; })));
    const V = (t, v, k = '') => `<div class="${k}"><span>${t}</span><b>${v}</b></div>`;
    $('mrpEq').innerHTML = `<h3>${x.it.n}</h3><div class="eq">${V(`대당 ${num(x.use / S.n)} × ${S.n}대`, num(x.use))}<i>+</i>${V('안전재고', num(x.it.safe))}<i>−</i>${V('현재고', num(x.have))}<i>−</i>${V('입고 예정', num(x.po))}<i>=</i>${V('부족', num(x.short), x.short ? 'r' : 'g')}</div><p>필요일 ${md(need)}에서 조달 기간 ${x.it.lead}일을 빼면 발주기한은 <b>${md(x.by)}</b>입니다.</p>`;
  }
  function start() {
    $('mrp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.step) S.n = Math.max(1, Math.min(20, S.n + +b.dataset.step)); else if (b.dataset.mrpd) S.d = +b.dataset.mrpd; else if (b.dataset.c) sel = b.dataset.c; else return; const k = b.dataset.c; draw(); if (k) $('mrpList').querySelector(`[data-c="${k}"]`).focus({ preventScroll: true }); });
    draw(); new IntersectionObserver(l => { if (l[0].isIntersecting) draw(); }, { threshold: .2 }).observe($('mrp'));
  }
  return { start };
})();
