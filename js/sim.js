/* 공장 시뮬레이션: SMT 라인(Plant)과 장비 조립 공정(Shop). 화면과 3D가 같은 값을 본다. */
'use strict';

const Plant = (() => {
  // 보드가 멈춰 작업하는 자리
  const STOPS = [
    { key: 'print', name: '스크린 프린터', x: 4.5, time: 2.2 },
    { key: 'spi', name: 'SPI', x: 8, time: 1.4 },
    { key: 'm1', name: '마운터 1', x: 12, time: 2.8 },
    { key: 'm2', name: '마운터 2', x: 16.5, time: 2.6 },
    { key: 'aoi', name: 'AOI', x: 29.75, time: 1.6 }
  ];
  const OVEN = [19.5, 27.5], GAP = 1.95, REEL_BOARDS = 18, PARTS_PER_BOARD = 24, REORDER = 7;

  const s = {
    t: 0, boards: [], seq: 742, order: 1200, good: 733, defect: 9,
    down: false, downSec: 0, reel: 14, reelNo: 412, stock: 26, pallet: 5, finished: [],
    log: [], agv: { p: 0, dir: 0, wait: 0, load: false }, out: { p: 0, dir: 0, wait: 0, load: false }, worker: 21, outCount: 0
  };
  const startedAt = Date.now();
  let skew = 0;
  const pad = n => String(n).padStart(2, '0');
  const clock = t => { const d = new Date(startedAt + (t - skew) * 1000); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };

  function log(sys, text, bad) {
    s.log.unshift({ t: s.t, sys, text, bad: !!bad });
    if (s.log.length > 7) s.log.pop();
  }

  function addBoard() {
    s.seq++;
    s.boards.push({ no: `SB-${String(s.seq).padStart(5, '0')}`, x: .9, next: 0, hold: 0, busy: false,
      paste: 0, m1: 0, m2: 0, baked: false, bad: s.seq % 23 === 7, judged: false, hist: [] });
  }

  function finishStop(b, stop) {
    b.busy = false; b.hold = 0; b.next++;
    b.hist.push({ t: s.t, name: stop.name, key: stop.key });
    if (stop.key === 'print') b.paste = 1;
    if (stop.key === 'm1') {
      b.m1 = 1; b.reel = `R-${String(s.reelNo).padStart(4, '0')}`; s.reel--;
      if (s.reel === REORDER) { s.agv.dir = 1; s.agv.load = true; s.stock--; log('WMS', `마운터 1 릴 보충 불출 R-${String(s.reelNo + 1).padStart(4, '0')}`); }
    }
    if (stop.key === 'm2') b.m2 = 1;
    if (stop.key === 'aoi') {
      b.judged = true;
      if (b.bad) { s.defect++; log('MES', `${b.no} 불량: 솔더 브리지, 수리 대기`, true); }
      else { s.good++; log('MES', `${b.no} 양품 실적 등록`); }
    }
  }

  function move(v, dt, len) { // 무인운반차: 갔다가 잠시 서고 돌아온다
    if (v.wait > 0) { v.wait -= dt; return v.wait <= 0 ? 'left' : ''; }
    if (!v.dir) return '';
    v.p += v.dir * dt * 2.2 / len;
    if (v.p >= 1 && v.dir > 0) { v.p = 1; v.dir = -1; v.wait = 1.4; return 'arrived'; }
    if (v.p <= 0 && v.dir < 0) { v.p = 0; v.dir = 0; }
    return '';
  }

  function step(dt) {
    s.t += dt;
    if (s.down) s.downSec += dt;
    let ahead = Infinity;
    for (const b of s.boards) {
      const stop = STOPS[b.next];
      if (b.busy) {
        const blocked = stop.key === 'm1' && (s.down || s.reel <= 0);
        if (!blocked) b.hold += dt / stop.time;
        if (stop.key === 'print') b.paste = Math.min(1, b.hold);
        if (stop.key === 'm1') b.m1 = Math.min(1, b.hold);
        if (stop.key === 'm2') b.m2 = Math.min(1, b.hold);
        if (b.hold >= 1) finishStop(b, stop);
      } else {
        const inOven = b.x > OVEN[0] && b.x < OVEN[1];
        let x = Math.min(b.x + dt * (inOven ? 1.15 : 1.9), ahead - GAP);
        x = Math.max(x, b.x);
        if (stop && x >= stop.x) { x = stop.x; b.busy = true; }
        b.x = x;
        if (!b.baked && b.x > 24) { b.baked = true; b.hist.push({ t: s.t, name: '리플로우', key: 'oven' }); }
      }
      ahead = b.x;
    }
    if (s.boards.length && s.boards[0].x > 33) {
      const b = s.boards.shift();
      s.finished.unshift(b);
      if (s.finished.length > 60) s.finished.pop();
      if (!b.bad && ++s.outCount % 5 === 0 && !s.out.dir) { s.out.dir = 1; s.out.load = true; }
      if (s.good >= s.order) { s.good = 0; s.defect = 0; log('ERP', '작업지시 완료, 다음 지시 시작'); }
    }
    if (!s.boards.length || s.boards[s.boards.length - 1].x > 3) addBoard();

    if (move(s.agv, dt, 6) === 'arrived') {
      s.agv.load = false; s.reel += REEL_BOARDS - 4; s.reelNo++;
      log('MES', `마운터 1 릴 교체 확인 R-${String(s.reelNo).padStart(4, '0')}`);
      if (s.stock < 20) { s.stock = 27; log('ERP', '부족 자재 발주분 입고 완료'); }
    }
    if (move(s.out, dt, 5) === 'arrived') {
      s.out.load = false; s.pallet++;
      log('WMS', '완제품 이동표 스캔, 창고 입고');
      if (s.pallet > 11) { s.pallet = 3; log('ERP', '출하 지시분 상차 완료'); }
    }
    const goal = s.down ? 12 : 21 + Math.sin(s.t / 9) * 3;
    s.worker += Math.max(-dt * 2.6, Math.min(dt * 2.6, goal - s.worker));
  }

  function setDown(on) {
    if (s.down === on) return;
    s.down = on;
    if (on) { s.downSec = 0; log('MES', '마운터 1 비가동 시작: 노즐 막힘', true); }
    else log('MES', `비가동 종료, ${Math.max(1, Math.round(s.downSec))}초 기록`);
  }
  const stateOf = key => {
    if (s.down && key === 'm1') return 'down';
    if (key === 'oven') return s.boards.some(b => b.x > OVEN[0] && b.x < OVEN[1]) ? 'run' : 'wait';
    return s.boards.some(b => b.busy && STOPS[b.next].key === key) ? 'run' : 'wait';
  };

  for (let i = 0; i < 5200; i++) step(.05); // 처음 열 때부터 라인이 차 있도록 미리 돌린다
  skew = s.t;
  return { s, step, setDown, stateOf, clock, STOPS, OVEN, PARTS_PER_BOARD };
})();

const Shop = (() => {
  const CELLS = [
    { name: '본체 조립', time: 7, work: ['프레임 스캔', '본체 체결', '체결 검사'] },
    { name: 'SUB 조립', time: 8, work: ['전장 부품 스캔', '배선 연결', '배선 검사'] },
    { name: '총조립', time: 8, work: ['반제품 스캔', '암과 모니터 장착', '공정검사'] },
    { name: '성능 시험', time: 7, work: ['시험 준비', '동작 시험', '측정값 기록'] },
    { name: '커버 체결', time: 6, work: ['커버 스캔', '커버 체결', '외관 검사'] },
    { name: '최종검사', time: 7, work: ['성적서 작성', '판정', '승인'] },
    { name: '포장', time: 6, work: ['포장재 불출', '체크리스트 확인', '박스 라벨 부착'] }
  ];
  const at = i => 3 + i * 5.4;
  const s = { t: 0, units: [], seq: 117, done: 0, rework: 0, failNext: false, message: '' };
  const serial = n => `SN-${String(new Date().getFullYear()).slice(2)}-${String(n).padStart(4, '0')}`;

  function add(cell, p) { s.seq++; s.units.push({ no: serial(s.seq), cell, x: cell < 0 ? -3 : at(cell), p, again: 0 }); }
  for (let i = 6; i >= 0; i--) if (i !== 4) add(i, (i * .37) % 1); // 한 칸을 비워 두어 흐름이 보이게 한다

  function step(dt) {
    s.t += dt;
    for (const u of s.units) {
      const goal = u.cell > 6 ? 46 : at(u.cell);
      if (u.x < goal) { u.x = Math.min(goal, u.x + dt * 3); continue; }
      if (u.p < 1) {
        u.p += dt / CELLS[u.cell].time;
        if (u.cell === 3 && u.p >= .95 && s.failNext) { // 불합격이면 다음 공정으로 넘기지 않는다
          s.failNext = false; s.rework++; u.again = 1; u.p = 0;
          s.message = `${u.no} 불합격. 재작업 후 다시 시험해야 커버 체결로 넘어갑니다.`;
        }
        continue;
      }
      if (u.cell === 6) { u.cell = 7; s.done++; }
      else if (!s.units.some(o => o.cell === u.cell + 1)) {
        if (u.cell === 3 && u.again) { u.again = 0; s.message = `${u.no} 재시험 합격. 불합격 기록과 재작업 기록이 함께 남았습니다.`; }
        u.cell++; u.p = 0;
      }
    }
    s.units = s.units.filter(u => u.x < 45);
    if (!s.units.some(u => u.cell === 0)) add(-1, 0), s.units[s.units.length - 1].cell = 0;
  }
  const unitIn = i => s.units.find(u => u.cell === i);
  function status(i) {
    const u = unitIn(i);
    if (!u) return { no: '비어 있음', text: '앞 공정 대기', p: 0, state: 'wait' };
    if (u.x < at(i)) return { no: u.no, text: '이동 중', p: 0, state: 'wait' };
    if (u.p >= 1) return { no: u.no, text: '다음 공정 대기', p: 1, state: 'wait' };
    return { no: u.no, text: (u.again ? '재작업: ' : '') + CELLS[i].work[Math.min(2, Math.floor(u.p * 3))], p: u.p, state: u.again ? 'down' : 'run' };
  }
  return { s, CELLS, at, step, status };
})();

/* 공정형 공장: 한 대가 제조번호를 달고 공정을 차례로 밟는다. 모든 공정이 같은 박자로 움직인다. */
const Build = (() => {
  // ev: [진행률, 기록, 값]
  const STAGES = [
    { no: '00', name: '키팅', ev: [[.1, '작업지시 바코드 스캔', '19품목'], [.3, '메인 프레임 FR-1200', 'A1-1-2'], [.48, '서보 모터 SM-0400', '3 EA'], [.66, '먼저 들어온 LOT 확인', '적합'], [.8, '현장 인수 서명', '완료']] },
    { no: '10', name: '본체 조립', ev: [[.06, '메인 프레임 투입', 'FR-1200'], [.32, '기둥 체결', '4곳'], [.55, '작업대 장착', 'PL-0310'], [.74, '체결 토크', '12.1 N·m'], [.82, '공정검사', '합격']] },
    { no: '20', name: '전장 조립', ev: [[.08, '제어 보드 투입', 'CT-0450'], [.38, '전원 모듈 투입', 'PS-2400'], [.6, '배선 순서 확인', '24선'], [.76, '절연 저항', '210 MΩ'], [.82, '공정검사', '합격']] },
    { no: '30', name: '구동부 조립', ev: [[.08, '시료 회전판 투입', 'TR-0048'], [.36, '리니어 가이드', '2 EA'], [.52, '서보 모터 투입', 'S/N 3건'], [.74, '직진도', '0.012 mm'], [.82, '공정검사', '합격']] },
    { no: '40', name: '총조립', ev: [[.08, '배선 하네스 투입', 'HN-0211'], [.36, '밸브 유닛 투입', 'VT-0320'], [.58, '모니터 투입', 'MN-0150'], [.76, '빠진 자재', '0건'], [.82, '공정검사', '합격']] },
    { no: '50', name: '성능 시험', ev: [[.08, '시험 프로그램 시작', 'v2.4'], [.3, '반복 정밀도', '0.018 mm'], [.5, '온도 안정도', '±0.3 ℃'], [.66, '위치 정밀도', '0.021 mm'], [.8, '시험 판정', '합격']] },
    { no: '60', name: '커버와 외관', ev: [[.08, '옆 커버 체결', '2 EA'], [.36, '앞 커버 체결', '2 EA'], [.56, '유리 도어 투입', 'DR-0110'], [.76, '표면 흠집', '없음'], [.82, '공정검사', '합격']] },
    { no: '70', name: '최종검사', ev: [[.1, '성적서 자동 작성', '14항목'], [.3, '전기 안전', '적합'], [.48, '성능 측정값', '적합'], [.64, '승인요청', '품질'], [.8, '승인', '완료']] },
    { no: '80', name: '포장과 출하', ev: [[.08, '승인된 제조번호 확인', '적합'], [.34, '포장 체크리스트', '6 / 6'], [.6, '박스 라벨 부착', '1장'], [.76, '이력 저장', '완료'], [.84, '출하 확정', '상차']] }];
  const TEST = 5, TAKT = 14, MOVE = .87, s = { t: 0, u: .3, base: 131, hold: 0, failNext: false, again: false, rework: 0, done: 24 };
  function step(dt) {
    s.t += dt;
    if (s.hold > 0) { s.hold -= dt; if (s.hold <= 0) { s.hold = 0; s.again = true; } return; }
    const from = s.u; s.u += dt / TAKT * (s.failNext ? 4 : 1); // 불합격을 누르면 시험까지 빨리 감는다
    if (s.failNext && from < .7 && s.u >= .7) { s.u = .7; s.failNext = false; s.hold = 7; s.rework++; } // 불합격이면 전체 박자가 멈춘다
    if (s.u >= 1) { s.u -= 1; s.base++; s.done++; s.again = false; }
  }
  const no = i => `SN-${String(new Date().getFullYear()).slice(2)}-${String(s.base - i).padStart(4, '0')}`;
  function records(i) {
    const list = STAGES[i].ev.filter(e => e[0] <= s.u).map(e => [e[1], e[2], '']);
    if (i === TEST && s.hold) list[3] = ['위치 정밀도 (기준 0.050)', '0.083 mm', 'bad'], list.push(['재작업', '진행 중', 'bad']);
    if (i === TEST && s.again && s.u >= .7) list.splice(3, 1, ['1차 불합격 기록 보존', '0.083 mm', 'bad'], ['재작업 후 재시험', '0.021 mm', '']);
    return list.slice(-4);
  }
  const text = i => i === TEST && s.hold ? '재작업' : i > TEST - 5 && s.hold ? '대기' : s.u > MOVE ? '이동' : '진행';
  return { s, STAGES, TEST, MOVE, step, no, records, text };
})();
