/* 체험 화면 공용: 숫자, 날짜, 조사, 아이콘, 표 */
'use strict';

const UI = (() => {
  const num = n => Math.round(n).toLocaleString('ko-KR'), two = n => String(n).padStart(2, '0'), pad = (n, k) => String(n).padStart(k, '0');
  const day = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const wd = d => '일월화수목금토'[d.getDay()], md = d => `${two(d.getMonth() + 1)}-${two(d.getDate())}`, ymd = d => `${d.getFullYear()}-${md(d)}`, long = d => `${d.getMonth() + 1}월 ${d.getDate()}일 (${wd(d)})`;
  const hm = (d = new Date()) => `${two(d.getHours())}:${two(d.getMinutes())}`, hms = s => `${two(s / 3600 | 0)}:${two((s / 60 | 0) % 60)}:${two(s % 60 | 0)}`;
  const YY = String(day(0).getFullYear()).slice(2), YM = YY + two(day(0).getMonth() + 1); // 문서 번호에 쓰는 올해와 이번 달
  const work = (n, from = day(0)) => { const d = new Date(from); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; }; // 주말을 뺀 n일 뒤
  const diff = d => Math.round((d - day(0)) / 864e5);
  // 받침에 맞는 조사. 숫자와 영문은 읽는 소리로 판단한다
  const josa = (w, a, b) => { const c = w.trim().slice(-1), k = c.charCodeAt(0), has = k >= 0xAC00 && k <= 0xD7A3 ? (k - 0xAC00) % 28 > 0 : /[013678LMNRlmnr]/.test(c); return w + (has ? a : b); };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const PATH = {
    refresh: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', home: 'M4 11l8-7 8 7M6 10v10h12V10', moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', plus: 'M12 5v14M5 12h14', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
    bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4M12 3v2',
    trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', excel: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14', print: 'M7 9V4h10v5M5 9h14v8h-3M8 14h8v6H8zM5 17h3', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5L20 7', scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 8v8M10.5 8v8M13.5 8v8M17 8v8', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', chart: 'M5 20V10M12 20V4M19 20v-7', cart: 'M4 5h2l2 10h10l2-7H7M9 20h.01M17 20h.01', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2', warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
    back: 'M14 6l-6 6 6 6', next: 'M10 6l6 6-6 6', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', stop: 'M6 6h12v12H6z', user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 4-7 8-7s7 2 8 7', map: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z', trace: 'M6 6h.01M6 18h.01M18 12h.01M8 6h4a3 3 0 0 1 3 3v3M8 18h4a3 3 0 0 0 3-3v-3h2', truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19h.01M17 19h.01'
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[n]}"/></svg>`;
  const chip = (t, k = '') => `<span class="tag ${k}">${t}</span>`;
  const btn = (a, t, { v = '', k = '', i = '', off = false, ex = '' } = {}) => `<button type="button" class="${k}" data-a="${a}" ${v === '' ? '' : `data-v="${esc(v)}"`} ${off ? 'disabled' : ''} ${ex}>${i ? icon(i) : ''}${t}</button>`;
  // 표: 열 [제목, 정렬(r|c), 너비], 행 {id, on, cls, c:[칸]}
  const grid = (cols, rows, { a = '', empty = '조회된 자료가 없습니다.', cls = '' } = {}) => `<div class="gridbox ${cls}"><table class="grid"><thead><tr>${cols.map(c => `<th class="${c[1] || ''}" ${c[2] ? `style="width:${c[2]}"` : ''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr class="${a ? 'pick' : ''} ${r.on ? 'on' : ''} ${r.cls || ''}" ${a ? `data-a="${a}" data-v="${esc(r.id)}"` : ''}>${r.c.map((x, i) => `<td class="${(cols[i] || [])[1] || ''}">${a && !i ? `<button type="button" class="cell" data-a="${a}" data-v="${esc(r.id)}" ${r.on ? 'aria-current="true"' : ''}>${x}</button>` : x}</td>`).join('')}</tr>`).join('') : `<tr class="none"><td colspan="${cols.length}">${empty}</td></tr>`}</tbody></table></div>`;
  const bar = (v, k = '') => `<i class="meter ${k}"><u style="width:${Math.max(0, Math.min(100, v))}%"></u></i>`;
  const seg = (a, list, on) => `<div class="segs" role="group">${list.map(([v, t]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;
  const field = (name, val, ph = '', ex = '') => `<input data-in="${name}" value="${esc(val)}" placeholder="${ph}" autocomplete="off" ${ex}>`;
  /* Code 39: 스캐너로 실제로 읽히는 바코드 */
  const C39 = { 0: "000110100", 1: "100100001", 2: "001100001", 3: "101100000", 4: "000110001", 5: "100110000", 6: "001110000", 7: "000100101", 8: "100100100", 9: "001100100", A: "100001001", B: "001001001", C: "101001000", D: "000011001", E: "100011000", F: "001011000", G: "000001101", H: "100001100", I: "001001100", J: "000011100", K: "100000011", L: "001000011", M: "101000010", N: "000010011", O: "100010010", P: "001010010", Q: "000000111", R: "100000110", S: "001000110", T: "000010110", U: "110000001", V: "011000001", W: "111000000", X: "010010001", Y: "110010000", Z: "011010000", "-": "010000101", "*": "010010100" };
  const code39 = t => { let x = 10, d = ""; for (const c of `*${t}*`) { [...C39[c]].forEach((b, i) => { const w = b === "1" ? 5 : 2; if (i % 2 === 0) d += `M${x} 0h${w}v40h-${w}z`; x += w; }); x += 2; } return `<svg class="code39" viewBox="0 0 ${x + 8} 40" preserveAspectRatio="none" role="img" aria-label="바코드 ${t}"><path d="${d}"/></svg>`; };
  return { code39, num, two, pad, day, YY, YM, wd, md, ymd, long, hm, hms, work, diff, josa, esc, icon, chip, btn, grid, bar, seg, field };
})();
