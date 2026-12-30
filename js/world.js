/* 3D 공장. 단위는 미터, x=라인 방향, y=위, z=앞쪽.
   고정된 물체는 재질별로 한 덩어리로 합쳐 그려서 노트북에서도 가볍게 돈다. */
'use strict';

const World = canvas => {
  const S = Plant.s, { T, scene, renderer, M, mat, put, box, cyl, ball, group, add, o, tint, instances, picture, screen, FONT, person, lerp, ease, aim, resize, draw, project, gloss, tier, post } = Kit(canvas);

  /* ── 건물: 잘라 낸 모형처럼 바닥판과 뒷벽만 둔다 ── */
  const FX = -37, FZ = -21, FW = 88, FD = 50;
  const shade = []; // 바닥에 구울 접지 그림자
  const lines = [0, -7, -14];
  const cellX = x => 1 + x * .86, FA = 23, MI = 11.5;

  const HALF = 1; // 설비 깊이의 절반
  function machine(x0, w, h, accent) {
    const x = x0 + w / 2; shade.push([x, 0, w, 2.1]);
    box(M.dark, x, 0, 0, w - .16, .12, 1.8);
    box(M.white, x, .1, 0, w - .05, .74, 2, .035);
    const n = Math.max(1, Math.round(w / 1.4)), pw = (w - .3) / n;
    for (let i = 0; i < n; i++) { const px = x0 + .15 + pw * (i + .5); box(M.grey, px, .2, 1, pw - .1, .46, .03, .01); box(M.dark, px + pw * .32, .4, 1.02, .05, .1, .03); }
    box(accent, x, .76, 1, w - .05, .05, .03);
    box(M.dark, x, .82, 0, w - .12, .06, 1.8);
    box(M.white, x, .82, -.9, w - .05, h - .82, .2, .035);
    box(M.white, x, h - .26, -.5, w - .05, .26, .98, .05);
    box(M.white, x, h - .13, .93, w - .05, .13, .12, .03);
    for (const e of [x0 + .07, x0 + w - .07]) { box(M.white, e, .82, .93, .1, h - .9, .1, .02); box(M.white, e, h - .13, .4, .1, .13, 1, .02); box(M.glass, e, 1.3, .05, .02, h - 1.45, 1.7); }
    box(M.glass, x, .92, .97, w - .24, h - 1.05, .015); box(M.glass, x, h - .06, .45, w - .24, .015, .9);
    box(M.steel, x, 1.22, 1.0, Math.min(1, w * .35), .03, .03);
    box(M.glow, x, h - .3, -.35, w - .5, .03, .12);
    box(M.grey, x, 1.3, -.79, w - .5, .5, .03, .01);
  }
  function conveyor(x0, x1) {
    const w = x1 - x0, x = (x0 + x1) / 2; if (w < .1) return; shade.push([x, 0, w, 1.3]);
    for (const z of [-.6, .6]) { box(M.steel, x, .84, z, w, .12, .05); box(M.belt, x, .93, z * .92, w, .02, .05); }
    box(M.grey, x, .7, 0, w - .06, .12, 1.1, .02);
    for (const lx of [x0 + .15, x1 - .15]) for (const z of [-.5, .5]) box(M.mid, lx, 0, z, .06, .72, .06);
  }
  const LIST = [['print', 3, 3, 2.05, 'orange'], ['spi', 7, 2, 1.95, 'blue'], ['m1', 10, 4, 2.15, 'green'], ['m2', 14.5, 4, 2.15, 'green'], ['oven', 19.5, 8, 1.6, 'orange'], ['aoi', 28.5, 2.5, 1.95, 'blue']];
  function smtLine() {
    let x = 2;
    for (const [key, mx, w, h, c] of LIST) {
      conveyor(x, mx);
      if (key === 'oven') {
        const cx = mx + w / 2; shade.push([cx, 0, w, 2.1]);
        box(M.dark, cx, 0, 0, w - .2, .12, 1.8); box(M.white, cx, .1, 0, w, .72, 2, .04); box(M.dark, cx, .8, 0, w - .06, .1, 1.94); box(M.white, cx, .9, 0, w, .72, 2, .1);
        for (let i = 0; i < 4; i++) { box(M.grey, mx + 1 + i * 2, .2, 1, 1.8, .46, .03, .01); box(M.steel, mx + 1 + i * 2, 1.0, 1.02, .5, .03, .04); }
        for (const e of [mx, mx + w]) box(M.black, e, .88, 0, .03, .3, 1.25);
        for (const dx of [1.3, 6.4]) { cyl(M.steel, mx + dx, 1.6, -.4, .24, 2.1); cyl(M.steel, mx + dx, 1.6, -.4, .34, .12); }
        box(M.orange, cx, .76, 1, w, .05, .03);
      } else machine(mx, w, h, M[c]);
      if (key === 'm1' || key === 'm2') { // 피더 뱅크
        box(M.dark, mx + w / 2, .1, 1.35, w - .7, .5, .6, .03); box(M.steel, mx + w / 2, .86, 1.12, w - .7, .05, .3); shade.push([mx + w / 2, 1.4, w - .5, .8]);
        for (let i = 0; i < 15; i++) { const fx = mx + .55 + i * (w - 1.1) / 14; box(M.steel, fx, .78, 1.2, .1, .13, .62, .01); box(i % 4 ? M.dark : M.blue, fx, .91, 1.42, .1, .05, .16); }
        for (const e of [mx + .5, mx + w - .5]) { cyl(M.black, e, .09, 1.5, .09, .06, 'x'); box(M.steel, e, .6, 1.72, .04, .5, .04); }
        box(M.steel, mx + w / 2, 1.08, 1.72, w - .96, .04, .04);
      }
      if (key === 'print') { for (const z of [-.72, .72]) box(M.steel, mx + 1.5, 1.14, z, 2.3, .05, .06); for (const e of [.36, 2.64]) box(M.steel, mx + e, 1.14, 0, .06, .05, 1.44); }
      if (key === 'm1' || key === 'm2') for (const z of [-.72, .72]) box(M.steel, mx + w / 2, 1.62, z, w - .3, .08, .07);
      x = mx + w;
    }
    conveyor(x, 32.4);
    for (const mx of [1, 33.3]) { // 매거진 로더
      shade.push([mx, 0, 1.9, 1.7]); box(M.white, mx, .1, 0, 1.7, .7, 1.5, .04); box(M.dark, mx, 0, 0, 1.5, .12, 1.3);
      for (const a of [-.75, .75]) for (const z of [-.62, .62]) box(M.steel, mx + a, .8, z, .05, 1.1, .05);
      box(M.steel, mx, 1.88, 0, 1.56, .04, 1.3); for (let i = 0; i < 9; i++) box(M.pcb, mx, 1.1 + i * .085, 0, 1.35, .02, 1.02);
    }
  }
  const lineMesh = group(smtLine), lineShade = shade.splice(0);
  lines.forEach((z, i) => { const g = i ? lineMesh.clone() : lineMesh; add(g, 0, 0, z); for (const q of lineShade) shade.push([q[0], q[1] + z, q[2], q[3]]); });

  /* 릴: 세 라인 피더에 걸린 것 */
  const reelGeo = new T.CylinderGeometry(.27, .27, .1, 24).rotateZ(Math.PI / 2), hubGeo = new T.CylinderGeometry(.09, .09, .115, 14).rotateZ(Math.PI / 2);
  const reels = instances(reelGeo, mat('#ffffff', .4), 90), hubs = instances(hubGeo, M.white, 90); let rk = 0;
  for (const z of lines) for (const mx of [10, 14.5]) for (let i = 0; i < 15; i++) {
    const x = mx + .55 + i * 2.9 / 14, c = ['#20252a', '#20252a', '#1f5fc2', '#e8ecea', '#20252a'][(i * 3 + rk) % 5];
    reels.put(rk, x, .5, z + 1.68, 1, 1, 1, 0, c); hubs.put(rk++, x, .5, z + 1.68);
  }

  /* 설비 화면과 경광등 */
  const uiTex = [0, 1, 2].map(k => picture(256, 192, (g, w, h) => {
    g.fillStyle = '#0e2036'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fc2'; g.fillRect(0, 0, w, 30); g.fillStyle = '#fff'; g.font = `700 17px ${FONT}`; g.fillText(['PRINT', 'MOUNT', 'INSPECT'][k], 12, 21);
    g.fillStyle = '#17395f'; g.fillRect(12, 42, 140, 138); g.fillStyle = '#35d08a';
    for (let i = 0; i < 30; i++) g.fillRect(20 + (i % 6) * 21, 50 + (i / 6 | 0) * 25, 13, 15);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#8fb2dd'; g.fillRect(166, 48 + i * 34, 76, 7); g.fillStyle = '#fff'; g.fillRect(166, 60 + i * 34, 40 + i * 9, 11); }
  }));
  const warnBox = new T.Mesh(new T.BoxGeometry(.34, .5, .5), new T.MeshBasicMaterial({ color: "#ffae00", transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); warnBox.position.set(11, .92, 1.35); warnBox.renderOrder = 3; scene.add(warnBox);
  const lampGeo = new T.CylinderGeometry(.075, .075, .13, 16), lamps = [];
  const LAMP = { run: ['#0d3b28', '#2cf08e'], wait: ['#4d3b08', '#ffcf33'], down: ['#4a120e', '#ff4436'] };
  const poles = group(() => { for (const z of lines) for (const [, mx, w, h] of LIST) { cyl(M.steel, mx + w - .3, h, z - .8, .025, .34); cyl(M.dark, mx + w - .3, h + .75, z - .8, .078, .03); } }); add(poles);
  lines.forEach((z, li) => { for (const [key, mx, w, h] of LIST) {
    ['run', 'wait', 'down'].forEach((state, i) => { const m = new T.Mesh(lampGeo, new T.MeshStandardMaterial({ color: LAMP[state][0], emissive: LAMP[state][1], emissiveIntensity: 0, roughness: .3 })); m.position.set(mx + w - .3, h + .41 + i * .135, z - .8); scene.add(m); lamps.push({ m, key, state, li }); });
    if (key !== 'oven') { const k = key === 'print' ? 0 : key[0] === 'm' ? 1 : 2; screen(uiTex[k], .5, .38, mx + w - .42, 1.62, z + 1.075); }
  } });
  add(group(() => { for (const z of lines) for (const [key, mx, w] of LIST) if (key !== 'oven') { box(M.dark, mx + w - .42, 1.4, z + 1.03, .56, .44, .05, .015); } }));
  const heatMats = ['#ffcf4a', '#ffb52e', '#ff9a1f', '#ff7d1c', '#ff5a1f', '#ff3d22', '#6fa2ff', '#a9cbff'].map(c => new T.MeshStandardMaterial({ color: '#141a18', emissive: c, emissiveIntensity: .5, roughness: .2 }));
  const heat = []; lines.forEach((z, li) => heatMats.forEach((m0, i) => { const m = li ? m0 : m0.clone(), q = new T.Mesh(new T.PlaneGeometry(.62, .26), m); q.position.set(20.1 + i * .97, 1.34, z + 1.006); scene.add(q); if (!li) heat.push(m); }));

  /* ── 보드 ── */
  const pcbTex = picture(512, 336, (g, w, h) => {
    g.fillStyle = '#0a6b46'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c8a5f'; g.lineWidth = 3;
    for (let i = 0; i < 46; i++) { const x = (i * 97) % w, y = (i * 53) % h, l = 30 + (i * 31) % 90; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.lineTo(x + l + 22, y + 22 * (i % 2 ? 1 : -1)); g.lineTo(x + l + 60, y + 22 * (i % 2 ? 1 : -1)); g.stroke(); }
    g.fillStyle = '#e8c56b'; for (const [x, y] of [[18, 18], [494, 18], [18, 318], [494, 318]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    g.fillStyle = '#e9f3ee'; g.font = '700 15px monospace'; g.fillText('MAIN CTRL V2', 200, 326); g.fillRect(30, 296, 64, 20);
  });
  const BW = 1.6, BD = 1.05, BY = .96;
  // [u, v, 너비, 깊이, 높이, 색] — 앞쪽은 마운터 1, 뒤쪽은 마운터 2가 놓는다
  const CHIP = [], LARGE = [[.38, .42, .36, .36, .06, '#15191b'], [.66, .3, .22, .22, .05, '#15191b'], [.86, .5, .16, .5, .16, '#e8ebe9'], [.62, .74, .3, .13, .09, '#2a2f31'], [.16, .5, .13, .13, .17, '#c8ced1'], [.16, .72, .13, .13, .17, '#c8ced1'], [.42, .9, .42, .1, .12, '#e8ebe9']];
  for (let i = 0; i < 26; i++) CHIP.push(i < 9 ? [.08 + i * .1, .09, .055, .035, .03, i % 3 ? '#cbb489' : '#1b1e20'] : i < 17 ? [.24 + (i % 2) * .3, .22 + ((i - 9) >> 1) * .13, .035, .055, .03, i % 3 ? '#cbb489' : '#1b1e20'] : [.5 + ((i - 17) % 5) * .065, .5 + ((i - 17) / 5 | 0) * .09, .05, .035, .03, '#cbb489']);
  const N = CHIP.length + LARGE.length, partGeo = new T.BoxGeometry(1, 1, 1), partMat = mat('#fff', .45);
  const topMat = new T.MeshStandardMaterial({ map: pcbTex, roughness: .35 }), pasteMat = mat('#b7bec2', .5, .4), solderMat = mat('#e3e8ea', .2, .9);
  const boards = Array.from({ length: 18 }, () => {
    const g = new T.Group(), body = new T.Mesh(new T.BoxGeometry(BW, .03, BD), [M.pcb, M.pcb, topMat, M.pcb, M.pcb, M.pcb]); body.castShadow = body.receiveShadow = true; g.add(body);
    const pads = new T.InstancedMesh(partGeo, pasteMat, N), parts = new T.InstancedMesh(partGeo, partMat, N); parts.castShadow = true; g.add(pads, parts);
    [...CHIP, ...LARGE].forEach((p, i) => {
      const x = (p[0] - .5) * BW, z = (p[1] - .5) * BD;
      o.rotation.set(0, 0, 0); o.position.set(x, .017, z); o.scale.set(p[2] + .03, .006, p[3] + .012); o.updateMatrix(); pads.setMatrixAt(i, o.matrix);
      o.position.set(x, .018 + p[4] / 2, z); o.scale.set(p[2], p[4], p[3]); o.updateMatrix(); parts.setMatrixAt(i, o.matrix); parts.setColorAt(i, tint.set(p[5]));
    });
    const mark = new T.Mesh(new T.RingGeometry(.3, .36, 40), new T.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false })); mark.rotation.x = -Math.PI / 2; mark.position.y = .32; mark.renderOrder = 4; g.add(mark);
    pads.frustumCulled = parts.frustumCulled = false; g.visible = false; scene.add(g); return { g, pads, parts, mark };
  });
  const flatGeo = new T.BoxGeometry(BW, .05, BD), others = instances(flatGeo, [M.pcb, M.pcb, topMat, M.pcb, M.pcb, M.pcb], 40);

  /* 움직이는 헤드 */
  const head = () => { const beam = group(() => { box(M.yellow, 0, 1.7, 0, .24, .16, 1.62, .03); box(M.dark, .13, 1.74, 0, .03, .06, 1.5); }), tool = group(() => { box(M.white, 0, 1.42, 0, .34, .44, .3, .03); box(M.dark, 0, 1.36, 0, .3, .08, .26); for (let i = 0; i < 4; i++) cyl(M.steel, -.1 + i * .066, 1.2, 0, .015, .18); }); scene.add(beam, tool); return { beam, tool }; };
  const heads = [{ key: 'm1', x: 10, ...head() }, { key: 'm2', x: 14.5, ...head() }];
  for (const z of [-7, -14]) for (const x of [11.4, 16.6]) { const h = head(); h.beam.position.set(x, 0, z); h.tool.position.set(x, 0, z + .2); }
  const squeegee = group(() => { box(M.red, 0, 1.17, 0, .08, .2, 1.15, .01); box(M.steel, 0, 1.36, 0, .2, .1, 1.3, .02); }); scene.add(squeegee);
  add(group(() => box(M.glass, 4.5, 1.15, 0, 2.2, .01, 1.36)));
  const scans = [8, 29.75].map((x, i) => { const cam = group(() => { box(M.dark, 0, 1.5, 0, .36, .3, .36, .03); cyl(M.steel, 0, 1.4, 0, .15, .1); }), ray = new T.Mesh(new T.ConeGeometry(.42, .5, 4, 1, true), M.beam); ray.rotation.y = Math.PI / 4; ray.position.y = 1.2; cam.add(ray); scene.add(cam); return { key: i ? 'aoi' : 'spi', x, cam, ray }; });

  const people = { tech: person(M.yellow), print: person(), side: person(), dock: person(M.orange), rack: person(M.orange), kit: person(M.orange), mi: [], fa: [] };

  /* ── 창고 랙 ── */
  const ROWS = [-31, -26, -21, -16, -11], BAYS = 9, BAY = 2.4, RZ = -18.5, LEVEL = 1.32;
  add(group(() => {
    for (const x of ROWS) {
      shade.push([x, RZ + BAYS * BAY / 2, 1.5, BAYS * BAY + .3]);
      for (let b = 0; b <= BAYS; b++) for (const dx of [-.62, .62]) { box(M.blue, x + dx, 0, RZ + b * BAY, .09, 5, .09); }
      for (let b = 0; b <= BAYS; b++) for (let l = 0; l < 4; l++) box(M.blue, x, .5 + l * LEVEL, RZ + b * BAY, 1.2, .04, .04);
      for (let l = 0; l < 4; l++) { for (const dx of [-.62, .62]) box(M.orange, x + dx, .16 + l * LEVEL, RZ + BAYS * BAY / 2, .06, .12, BAYS * BAY); box(M.grey, x, .27 + l * LEVEL, RZ + BAYS * BAY / 2, 1.2, .02, BAYS * BAY); }
      box(M.yellow, x, 0, RZ + BAYS * BAY + .3, 1.5, .35, .1, .02);
    }
  }));
  const stored = instances(new T.BoxGeometry(1, 1, 1), mat('#fff', .8), ROWS.length * BAYS * 4 * 6), tags = instances(new T.BoxGeometry(1, 1, 1), M.white, stored.count); let bk = 0;
  ROWS.forEach((x, r) => { for (let b = 0; b < BAYS; b++) for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) {
    const n = (r * 131 + b * 37 + l * 17 + i * 53) % 101, z = RZ + b * BAY + .46 + (i >> 1) * .74, side = i % 2 ? .3 : -.3, y = .29 + l * LEVEL;
    if (n < 11) { stored.put(bk, 0, -9, 0, .01, .01, .01); tags.put(bk++, 0, -9, 0, .01, .01, .01); continue; }
    const h = n < 34 ? .42 : .5 + (n % 5) * .1, w = .54, d = .56 + (n % 3) * .05, c = n < 34 ? ['#1f5fc2', '#2b6fd6'][n % 2] : n < 42 ? '#e6e9e6' : ['#c99a63', '#bf8f58', '#d3a670', '#c4945e'][n % 4];
    stored.put(bk, x + side, y + h / 2, z, w, h, d, 0, c); tags.put(bk++, x + side + (i % 2 ? .275 : -.275), y + h * .55, z, .006, .13, .2);
  } });
  ROWS.forEach((x, r) => screen(picture(128, 128, g => { g.fillStyle = '#0c5f46'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = `800 88px ${FONT}`; g.textAlign = 'center'; g.fillText('ABCDE'[r], 64, 95); }), .9, .9, x, 4.45, RZ + BAYS * BAY + .06));

  /* 위치등: 담을 칸에 초록 불, 지금 갈 칸에 노란 불. 창고 앞 모니터에도 같은 내용이 뜬다 */
  const glowMat = o => new T.MeshBasicMaterial({ color: '#fff', transparent: o < 1, opacity: o, depthWrite: o === 1, toneMapped: false });
  const barsL = instances(new T.BoxGeometry(1, 1, 1), glowMat(1), 40), panes = instances(new T.BoxGeometry(1, 1, 1), glowMat(.46), 40); panes.castShadow = barsL.castShadow = false; panes.renderOrder = 4;
  const spotOf = l => { const r = 'ABCD'.indexOf(l[0]), s = r % 2 ? -1 : 1; return [ROWS[r] + s * .67, .16 + (+l[6] - 1) * LEVEL, RZ + BAYS * BAY - 1.3 - ((+l.slice(3, 5) - 1) * 4 + +l[8] - 1 + .5) * 1.2]; };
  const SHOWN = ['C-R01-2-2', 'D-R01-1-3', 'C-R01-3-4', 'D-R02-3-1', 'C-R02-2-3', 'D-R03-2-4', 'C-R03-1-2', 'C-R04-3-1'];
  let lampList = [], lampKey = '';
  const guideTex = picture(640, 360, (g, w, h) => {
    g.fillStyle = '#0f1c2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc01e'; g.fillRect(0, 0, w, 118); g.fillStyle = '#1d1500'; g.font = `700 24px ${FONT}`; g.fillText('지금 갈 위치', 24, 36); g.font = `800 66px ${FONT}`; g.fillText(lampList[0] || '스캔 대기', 24, 100);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const f = lampList[0] && 'AB'.includes(lampList[0][0]) ? 'AB' : 'CD', k = `${f[r]}-R0${c + 1}`, on = lampList.some(l => l.startsWith(k)), now = lampList[0] && lampList[0].startsWith(k); g.fillStyle = now ? '#ffc01e' : on ? '#17a45c' : '#2a4262'; g.fillRect(24 + c * 108, 140 + r * 108, 96, 88); g.fillStyle = now ? '#1d1500' : '#fff'; g.font = `700 22px ${FONT}`; g.fillText(k, 36 + c * 108, 192 + r * 108); }
    lampList.slice(0, 5).forEach((l, i) => { g.fillStyle = i ? '#fff' : '#ffc01e'; g.font = `700 24px ${FONT}`; g.fillText(`${i + 1}  ${l}`, 470, 166 + i * 42); });
  });
  { const x = -15.4, z = 3.9; shade.push([x, z, 2.6, 1]); add(group(() => { for (const e of [-1.05, 1.05]) { box(M.dark, x + e, 0, z, .1, 1.5, .1); box(M.dark, x + e, 0, z, .12, .06, .9); } box(M.black, x, 1.35, z, 3.1, 1.78, .1, .03); box(M.white, x, .82, z + .32, 1.5, .05, .55); box(M.steel, x, .1, z + .3, 1.3, .72, .06); box(M.dark, x - .2, .87, z + .34, .5, .02, .18); box(M.yellow, x + .45, .87, z + .36, .1, .16, .08); })); screen(guideTex, 2.94, 1.65, x, 2.24, z + .06); }
  function lightUp(t) {
    const real = Plant.light, k = Math.floor(t / 2.4) % (SHOWN.length + 1), list = real || SHOWN.slice(0, SHOWN.length - k), key = list.join(); if (key !== lampKey) { lampKey = key; lampList = list; guideTex.redraw(); }
    const on = Math.sin(t * 8) > -.35; for (let i = 0; i < 40; i++) { const l = list[i]; if (!l || (!i && !on)) { barsL.put(i, 0, -9, 0, .01, .01, .01); panes.put(i, 0, -9, 0, .01, .01, .01); continue; } const [x, y, z] = spotOf(l), c = i ? '#1fe07f' : '#ffb400'; barsL.put(i, x, y + .06, z, .26, .2, 1.04, 0, c); panes.put(i, x, y + .66, z, .16, .98, 1.06, 0, c); }
    for (const m of [barsL, panes]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  /* ── 하차장: 트럭, 롤러 컨베이어, 라벨 발행 ── */
  const DZ = 11.5;
  add(group(() => {
    shade.push([-31.6, DZ, 8, 2.8], [-20, DZ, 13, 1.1], [-19, DZ - 1.7, 1.8, .9]);
    box(M.white, -31, .95, DZ, 6.4, 2.7, 2.5, .05); box(M.grey, -31, .75, DZ, 6.6, .2, 2.4); box(M.dark, -27.78, 1.05, DZ, .03, 2.45, 2.2); box(M.green, -31, 1.5, DZ + 1.26, 5.6, .5, .02);
    box(M.green, -35.3, .6, DZ, 1.7, 2.1, 2.3, .16); box(M.dark, -35.75, 1.6, DZ, .9, .75, 2.33, .05);
    for (const wx of [-35.2, -30, -28.8]) for (const wz of [-1.05, 1.05]) { cyl(M.black, wx, .45, DZ + wz, .45, .3, 'z', 24); cyl(M.steel, wx, .45, DZ + wz, .2, .32, 'z'); }
    for (const z of [-.42, .42]) box(M.steel, -20.3, .68, DZ + z, 13.4, .12, .05);
    for (let x = -26.8; x < -13.7; x += .28) cyl(M.grey, x, .74, DZ, .055, .8, 'z', 10);
    for (let x = -26.6; x < -13; x += 2.6) for (const z of [-.4, .4]) box(M.mid, x, 0, DZ + z, .07, .68, .07);
    box(M.white, -19, .78, DZ - 1.7, 1.7, .05, .8, .02); for (const a of [-.75, .75]) for (const b of [-.3, .3]) box(M.mid, -19 + a, 0, DZ - 1.7 + b, .05, .78, .05);
    box(M.dark, -19.4, .83, DZ - 1.7, .4, .28, .36, .03); box(M.white, -19.4, .95, DZ - 1.5, .26, .01, .12);
    for (const z of [-.62, .62]) box(M.yellow, -19, 0, DZ + z, .14, 1.9, .14, .02); box(M.yellow, -19, 1.8, DZ, .2, .16, 1.4, .02); box(M.dark, -19, 1.6, DZ, .3, .2, .4, .03);
  }));
  const parcels = instances(new T.BoxGeometry(1, 1, 1), M.carton, 7), papers = instances(new T.BoxGeometry(1, 1, 1), M.white, 7);

  /* ── Kitting: 흐름 랙과 3단 대차 ── */
  const cartMesh = () => group(() => {
    for (const x of [-.6, .6]) for (const z of [-.33, .33]) { box(M.steel, x, .12, z, .04, 1.25, .04); cyl(M.black, x, .07, z, .07, .05, 'z', 14); }
    for (let l = 0; l < 3; l++) { box(M.steel, 0, .25 + l * .42, 0, 1.24, .03, .7); for (let i = 0; i < 4; i++) box(M.blue, -.45 + i * .3, .28 + l * .42, 0, .26, .17, .56, .015); }
    for (let i = 0; i < 4; i++) { cyl(i % 2 ? M.dark : M.white, -.45 + i * .3, 1.31, 0, .15, .05, 0, 20); }
  });
  add(group(() => {
    for (const z of [5.2, 8.4]) {
      shade.push([-4, z, 4.4, 1]);
      for (const x of [-6, -4, -2]) for (const d of [-.4, .4]) box(M.steel, x, 0, z + d, .05, 2, .05);
      for (let l = 0; l < 4; l++) { box(M.steel, -4, .4 + l * .5, z, 4.05, .03, .85); for (let i = 0; i < 9; i++) box([M.blue, M.yellow, M.blue, M.white][(i + l) % 4], -5.75 + i * .44, .43 + l * .5, z, .38, .24, .7, .02); }
    }
  }));
  const spare = cartMesh(); add(spare, -7.6, 0, 6.6, 1.57); shade.push([-7.6, 6.6, .9, 1.4]);
  const tug = new T.Group(); { const c = cartMesh(), t = group(() => { box(M.yellow, 1.35, .12, 0, .95, .26, .68, .06); box(M.dark, 1.35, .38, 0, .8, .06, .55, .02); box(M.glow, 1.835, .22, 0, .01, .04, .5); box(M.steel, .78, .2, 0, .3, .05, .08); }); tug.add(c, t); scene.add(tug); }

  /* ── Gate와 이동 대차 ── */
  const GX = 38, GZ = 5.2;
  add(group(() => { for (const a of [-1.3, 1.3]) { box(M.white, GX + a, 0, GZ, .3, 2.5, .5, .05); box(M.green, GX + a * .88, .4, GZ, .02, 1.7, .36); shade.push([GX + a, GZ, .5, .7]); } box(M.white, GX, 2.42, GZ, 2.9, .3, .5, .05); }));
  screen(picture(384, 72, g => { g.fillStyle = '#0c5f46'; g.fillRect(0, 0, 384, 72); g.fillStyle = '#fff'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.fillText('GATE', 192, 51); }), 1.5, .28, GX, 2.57, GZ + .26);
  const gateLamp = new T.Mesh(new T.BoxGeometry(2.3, .05, .06), new T.MeshBasicMaterial({ color: '#2cf08e', toneMapped: false })); gateLamp.position.set(GX, 2.36, GZ + .24); scene.add(gateLamp);
  const mover = group(() => { box(M.steel, 0, .16, 0, 1.2, .05, .9); for (const x of [-.55, .55]) for (const z of [-.4, .4]) { cyl(M.black, x, .08, z, .08, .05, 'x', 14); box(M.steel, x, .2, z, .04, 1.2, .04); } for (let i = 0; i < 10; i++) box(M.pcb, 0, .3 + i * .1, 0, 1.05, .025, .8); box(M.white, .0, 1.4, 0, .3, .01, .42); box(M.steel, 0, 1.38, 0, 1.2, .02, .9); }); scene.add(mover);

  /* ── MI 라인: 오른쪽에서 왼쪽으로 흐른다 ── */
  add(group(() => {
    shade.push([17.5, MI, 27, 2.6]);
    box(M.belt, 17.5, .84, MI, 26, .05, 1.2); for (const z of [-.65, .65]) box(M.steel, 17.5, .78, MI + z, 26, .14, .06, .01);
    for (let x = 5; x < 31; x += 2.5) for (const z of [-.6, .6]) box(M.mid, x, 0, MI + z, .07, .78, .07);
    for (let i = 0; i < 6; i++) { // 작업대와 부품통, 작업등
      const x = 28.5 - i * 2.9; box(M.white, x, .8, MI - .98, 1.7, .05, .5, .015); for (let k = 0; k < 5; k++) box([M.blue, M.yellow, M.red][k % 3], x - .62 + k * .31, .85, MI - 1.02, .27, .14, .3, .015);
      for (const a of [-.85, .85]) box(M.steel, x + a, .8, MI + .72, .04, 1.45, .04); box(M.steel, x, 2.2, MI + .72, 1.74, .04, .04); box(M.steel, x, 2.2, MI + .3, .04, .04, .86); box(M.white, x, 2.12, MI, 1.3, .07, .2, .02); box(M.glow, x, 2.105, MI, 1.2, .015, .14);
    }
    for (let i = 0; i < 3; i++) { // FCT 검사기
      const x = 11 - i * 2.5; box(M.white, x, .05, MI - 1.25, 1.7, 1.9, 1, .05); box(M.dark, x, 1.28, MI - .74, 1.2, .55, .02); box(M.green, x, .98, MI - .74, 1.7, .05, .02); box(M.white, x, 1.35, MI, 1.3, .5, 1.1, .05); box(M.steel, x, 1.1, MI, 1, .26, .85, .02); for (const a of [-.6, .6]) box(M.steel, x + a, .85, MI + .5, .06, .55, .06);
    }
  }));
  const fctTex = [0, 1, 2].map(k => picture(256, 128, (g, w, h) => { const ok = (S.t * .45 + k * .31) % 1 > .45; g.fillStyle = ok ? '#0c7a50' : '#12294a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${ok ? 58 : 34}px ${FONT}`; g.fillText(ok ? 'PASS' : 'TESTING', w / 2, ok ? 82 : 60); if (!ok) { g.fillStyle = '#4f9bff'; g.fillRect(28, 84, 200 * ((S.t * .45 + k * .31) % 1 / .45), 14); } }));
  fctTex.forEach((t, i) => screen(t, 1.12, .5, 11 - i * 2.5, 1.555, MI - .72));
  const miBoards = instances(flatGeo, [M.pcb, M.pcb, topMat, M.pcb, M.pcb, M.pcb], 11), miParts = instances(partGeo, partMat, 11 * LARGE.length);
  for (let i = 0; i < 6; i++) { const p = person([M.blue, M.white, M.blue][i % 3]); p.position.set(28.5 - i * 2.9, 0, MI - 1.55); people.mi.push(p); }

  /* ── 장비 조립 셀 ── */
  add(group(() => { for (let i = 0; i < 7; i++) {
    const x = cellX(Shop.at(i)); shade.push([x, FA - 2.2, 3.5, 1]);
    if (i === 6) { for (const [a, b, h] of [[-1.1, 0, .9], [0, 0, 1.3], [1.1, 0, .8]]) box(M.carton, x + a, .14, FA - 2.2 + b, .95, h, .95, .015); box(M.wood, x, 0, FA - 2.2, 3.4, .13, 1); continue; }
    box(M.white, x, .82, FA - 2.2, 3.4, .06, .9, .02); for (const a of [-1.6, 1.6]) { box(M.mid, x + a, 0, FA - 1.85, .06, .82, .06); box(M.mid, x + a, 0, FA - 2.58, .06, 2.1, .06); }
    box(M.grey, x, 1.05, FA - 2.6, 3.2, .95, .03); box(M.steel, x, 2.1, FA - 2.3, 3.3, .05, .5); box(M.glow, x, 2.08, FA - 2.2, 3, .02, .16);
    for (let k = 0; k < 6; k++) box([M.blue, M.yellow, M.blue, M.red][(k + i) % 4], x - 1.35 + k * .4, .88, FA - 2.4, .34, .2, .34, .02);
    box(M.dark, x + 1.2, 1.2, FA - 2.45, .72, .5, .05, .015);
    if (i === 3) { for (const a of [-1.8, 1.8]) box(M.glass, x + a, 0, FA - .4, .03, 2.3, 3.4); box(M.steel, x, 2.3, FA - .4, 3.66, .06, 3.46); }
  } }));
  const cellTex = Shop.CELLS.map((c, i) => picture(288, 192, (g, w, h) => {
    const st = Shop.status(i); g.fillStyle = st.state === 'down' ? '#8c1f17' : '#12294a'; g.fillRect(0, 0, w, h); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 32px ${FONT}`; g.fillText(c.name, 16, 44); g.font = `600 22px ${FONT}`; g.fillStyle = '#bcd3f2'; g.fillText(st.no, 16, 82); g.fillStyle = '#fff'; g.fillText(st.text.slice(0, 13), 16, 120);
    g.fillStyle = '#2d4a74'; g.fillRect(16, 146, 256, 20); g.fillStyle = '#2cf08e'; g.fillRect(16, 146, 256 * Math.min(1, st.p), 20);
  }));
  cellTex.forEach((t, i) => i < 6 && screen(t, .66, .44, cellX(Shop.at(i)) + 1.2, 1.45, FA - 2.42));
  const units = Array.from({ length: 9 }, () => {
    const g = new T.Group(), P = [
      group(() => { box(M.yellow, 0, .1, 0, 1.5, .1, 1.1, .03); for (const x of [-.6, .6]) for (const z of [-.42, .42]) cyl(M.black, x, .08, z, .08, .06, 'z', 14); box(M.steel, 0, .2, 0, 1.2, .22, .8, .03); }),
      group(() => { box(M.steel, -.35, .42, 0, .36, 1.5, .4, .03); for (const y of [.7, 1.1, 1.5]) box(M.mid, -.35, y, .21, .26, .2, .02); }),
      group(() => { box(M.green, -.35, .72, .215, .24, .26, .03); box(M.blue, -.35, 1.12, .215, .24, .16, .05); for (let i = 0; i < 4; i++) cyl(i % 2 ? M.red : M.yellow, -.43 + i * .055, .6, .25, .012, 1.05, 0, 8); }),
      group(() => { box(M.steel, .1, 1.78, 0, 1.1, .16, .2, .03); cyl(M.dark, .6, 1.25, 0, .16, .55); cyl(M.steel, .6, 1.15, 0, .19, .12); cyl(M.steel, -.35, 1.9, .1, .025, .28); box(M.dark, -.35, 2.05, .16, .62, .4, .05, .02); }),
      group(() => { box(M.white, 0, .18, 0, 1.28, .3, .88, .09); box(M.white, -.35, .44, 0, .46, 1.58, .52, .09); box(M.blue, -.35, .6, .262, .26, 1.1, .01); box(M.white, .1, 1.74, 0, 1.2, .24, .3, .08); cyl(M.white, .6, 1.24, 0, .2, .56, 0, 26); cyl(M.blue, .6, 1.2, 0, .205, .06, 0, 26); }),
      group(() => { box(M.wood, 0, .1, 0, 1.5, .12, 1.15); box(M.carton, 0, .22, 0, 1.4, 2.1, 1.05, .02); box(M.white, .25, 1.35, .53, .5, .36, .01); box(M.blue, 0, .9, 0, 1.41, .05, 1.06); })];
    P.forEach(p => g.add(p)); const face = new T.Mesh(new T.PlaneGeometry(.56, .34), new T.MeshBasicMaterial({ color: '#4fa8ff', toneMapped: false })); face.position.set(-.35, 2.25, .19); g.add(face);
    const ray = new T.Mesh(new T.ConeGeometry(.42, .72, 28, 1, true), M.beam.clone()); ray.position.set(.6, .8, 0); g.add(ray); scene.add(g); return { g, P, face, ray };
  });
  for (let i = 0; i < 7; i++) people.fa.push(person(i % 2 ? M.white : M.blue, i === 5 ? M.white : M.smock));

  /* ── 완제품 팔레트 ── */
  add(group(() => { for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const x = 43 + c * 2.4, z = -9 + r * 2.6; shade.push([x, z, 1.6, 1.5]); box(M.wood, x, 0, z, 1.4, .14, 1.3); } }));
  const goods = instances(new T.BoxGeometry(.64, .5, .6), M.carton, 72);
  let gk = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) for (let l = 0; l < 3; l++) for (let i = 0; i < 4; i++) goods.put(gk++, 43 + c * 2.4 + (i % 2 ? .34 : -.34), .4 + l * .51, -9 + r * 2.6 + (i > 1 ? .31 : -.31));

  /* ── 뒷벽과 라인 현황판 ── */
  add(group(() => {
    box(M.white, FX + FW / 2, 0, FZ - .15, FW, 7.2, .3); box(M.green, FX + FW / 2, 0, FZ + .02, FW, 1, .04);
    for (let x = FX + 2; x < FX + FW - 2; x += 5.5) if (x < 3 || x > 26) { box(M.grey, x + 2, 4.3, FZ + .02, 4.4, 1.7, .04); box(M.glass, x + 2, 4.4, FZ + .06, 4.2, 1.5, .02); }
    box(M.dark, 16, 2.75, FZ + .12, 15.3, 4.2, .2, .05);
    box(M.grey, FX + FW / 2, -.8, FZ + FD / 2 - .15, FW + .6, .78, FD + .9);
  }));
  const wallTex = picture(1600, 420, (g, w, h) => {
    const num = n => Math.round(n).toLocaleString('ko-KR'), T1 = (t, x, y, s, c = '#fff', b = 700, a = 'left') => { g.font = `${b} ${s}px ${FONT}`; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y); };
    g.fillStyle = '#081a14'; g.fillRect(0, 0, w, h); T1('라인 모니터링', 40, 62, 40, '#fff', 800); T1(Plant.clock(S.t), w - 40, 62, 40, '#ffcf33', 700, 'right');
    ['라인', '작업지시', '목표', '양품', '불량률', '달성률', '상태'].forEach((t, i) => T1(t, [40, 230, 470, 640, 820, 1000, 1390][i], 122, 25, '#8fb8a6', 600));
    const rate = S.defect / Math.max(1, S.good + S.defect) * 100;
    [['SMT 1', 'WO-2041', S.order, S.good, rate, S.down ? '비가동' : '가동'], ['SMT 2', 'WO-2043', 2400, 1510 + S.t % 700 / 4, .7, '가동'], ['SMT 3', 'WO-2038', 900, 612 + S.t % 700 / 6, 1.1, '가동'], ['MI 1', 'WO-2036', 1000, 541 + S.t % 700 / 5, .9, '가동']].forEach((r, i) => {
      const y = 182 + i * 62, bad = r[5] === '비가동'; if (bad) { g.fillStyle = '#7d1d15'; g.fillRect(20, y - 42, w - 40, 58); }
      T1(r[0], 40, y, 36, '#fff', 800); T1(r[1], 230, y, 32, '#d5e6de', 600); T1(num(r[2]), 470, y, 34); T1(num(r[3]), 640, y, 34, '#5cf0ad'); T1(r[4].toFixed(1) + '%', 820, y, 34);
      g.fillStyle = '#1c3b30'; g.fillRect(1000, y - 26, 330, 26); g.fillStyle = bad ? '#ff6a5c' : '#2cc98a'; g.fillRect(1000, y - 26, 330 * Math.min(1, r[3] / r[2]), 26); T1(r[5], 1390, y, 34, bad ? '#ffd9d5' : '#5cf0ad', 800);
    });
  });
  screen(wallTex, 14.9, 3.9, 16, 4.85, FZ + .24);

  /* ── 바닥: 에폭시, 통로선, 구역 글자, 접지 그림자를 한 장에 굽는다 ── */
  {
    const K = Math.min(46, Math.floor(renderer.capabilities.maxTextureSize / FW));
    const t = picture(FW * K, FD * K, (g, w, h) => {
      const X = x => (x - FX) * K, Z = z => (z - FZ) * K;
      g.fillStyle = '#a9b4ae'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b8365'; g.fillRect(X(-1), 0, X(41) - X(-1), Z(8.2)); g.fillStyle = '#c6cfca'; g.fillRect(X(-1), Z(8.2), X(41) - X(-1), Z(15.6) - Z(8.2)); g.fillStyle = '#6f93b5'; g.fillRect(X(-1), Z(18.4), X(35), Z(27.4) - Z(18.4));
      for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.03)'; const a = (i * 7919) % w, b = (i * 6101) % h; g.fillRect(a, b, 3 + i % 5, 2 + i % 3); }
      g.fillStyle = '#ffc01e'; const line = (x, z, a, b) => g.fillRect(X(x), Z(z), a * K, b * K);
      for (const z of [-17.2, -10.4, -3.6, 3.1]) line(-1, z, 42, .1);
      line(-1, FZ, .1, 29.2); line(-1, 8.2, 42, .1); line(-1, 15.6, 42, .1); line(-1, 18.4, 35, .1); line(-1, 27.4, 35, .1); line(34, 18.4, .1, 9.1); line(41, FZ, .1, 36.7); line(FX, 4.4, 28.5, .1); line(FX, 15.4, 28.5, .1);
      g.save(); g.fillStyle = 'rgba(255,255,255,.88)'; g.font = `800 ${1.25 * K}px ${FONT}`; g.textAlign = 'left';
      const say = (t, x, z) => g.fillText(t, X(x), Z(z)); say('SMT 1', 0, 5.3); say('SMT 2', 36, -5.4); say('SMT 3', 36, -12.4); say('KITTING', -6.6, 11.6); say('자재 창고', -34.5, 6.6); say('입고', -13, 14.4); say('MI · FCT', 0, 14.9); say('장비 조립', 0, 27.0); say('완제품', 42.4, -1);
      g.fillStyle = 'rgba(255,255,255,.7)'; for (const x of [-8, 6, 20, 32]) { g.beginPath(); g.moveTo(X(x), Z(6.4)); g.lineTo(X(x + 1), Z(6.9)); g.lineTo(X(x), Z(7.4)); g.fill(); g.fillRect(X(x - 1), Z(6.75), K, .3 * K); }
      g.restore(); g.shadowColor = 'rgba(0,18,12,.8)'; g.shadowBlur = .55 * K; g.fillStyle = 'rgba(0,18,12,.55)';
      for (const [x, z, a, b] of shade) g.fillRect(X(x - a / 2), Z(z - b / 2), a * K, b * K); g.shadowBlur = 0;
    });
    const f = new T.Mesh(new T.PlaneGeometry(FW, FD), new T.MeshStandardMaterial({ map: t, roughness: .42, metalness: 0 })); f.rotation.x = -Math.PI / 2; f.position.set(FX + FW / 2, 0, FZ + FD / 2); f.receiveShadow = true; scene.add(f);
    const ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: '#d5dedA', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.8; ground.receiveShadow = true; scene.add(ground); gloss(f, ground);
  }

  /* ── 매 순간 갱신 ── */
  const busy = key => S.boards.find(b => b.busy && Plant.STOPS[b.next].key === key);
  function route(path, p) { // 꺾은선 위의 위치와 방향
    let sum = 0; const len = path.slice(1).map((q, i) => { const l = Math.hypot(q[0] - path[i][0], q[1] - path[i][1]); sum += l; return l; }); let d = p * sum, i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const u = Math.min(1, d / len[i]); return [lerp(path[i][0], path[i + 1][0], u), lerp(path[i][1], path[i + 1][1], u), Math.atan2(-(path[i + 1][1] - path[i][1]), path[i + 1][0] - path[i][0])];
  }
  let sec = -1, turn = 0;
  function update(dt) {
    const t = S.t;
    boards.forEach((v, i) => {
      const b = S.boards[i]; v.g.visible = !!b && !(b.x > 20.3 && b.x < 26.7); if (!b) return;
      v.g.position.set(b.x, BY, 0); v.pads.count = Math.floor(N * b.paste); v.pads.material = b.baked ? solderMat : pasteMat;
      // 마운터 1이 작은 칩, 마운터 2가 큰 부품을 순서대로 놓는다
      v.parts.count = Math.floor(CHIP.length * b.m1 + .001) + (b.m1 >= 1 ? Math.floor(LARGE.length * b.m2 + .001) : 0); v.mark.visible = b.judged; if (b.judged) v.mark.material.color.set(b.bad ? '#ff4436' : '#2cf08e');
    });
    for (const h of heads) {
      const b = busy(h.key), list = h.key === 'm1' ? CHIP : LARGE; let x = h.x + 2, z = .6, y = 0;
      if (b) { const f = Math.min(.999, b.hold) * list.length, i = Math.floor(f), u = f - i, p = list[i], q = ease(Math.min(1, u / .7)), tx = b.x + (p[0] - .5) * BW, tz = (p[1] - .5) * BD; x = lerp(h.x + .8 + (i % 7) * .4, tx, q); z = lerp(.72, tz, q); y = u > .7 ? -.18 * Math.sin((u - .7) / .3 * Math.PI) : 0; }
      const f = Math.min(1, dt * 22); h.beam.position.x += (x - h.beam.position.x) * f; h.tool.position.x = h.beam.position.x; h.tool.position.z += (z - h.tool.position.z) * f; h.tool.position.y = y;
    }
    { const b = busy('print'); squeegee.position.x = 4.5 + (b ? Math.min(1, b.hold / .9) - .5 : -.5) * 1.7; squeegee.position.y = b ? 0 : .12; }
    for (const s of scans) { const b = busy(s.key), u = b ? b.hold : .5; s.cam.position.set(s.x - .55 + (u * 4 % 1 < 1 ? u : 1) * 1.1, 0, Math.sin(u * 12) * .28); s.ray.visible = !!b; }
    lightUp(t);
    warnBox.visible = Plant.s.reel <= 7 && !Plant.s.down; warnBox.material.opacity = .28 + Math.sin(t * 9) * .22;
    for (const l of lamps) { const low = !l.li && l.key === "m1" && !Plant.s.down && Plant.s.reel <= 7; const st = low ? (l.state === "run" ? "" : Math.sin(t * 10) > 0 ? "wait" : "") : l.li ? (Math.sin(t * .5 + l.li * 2 + l.m.position.x) > -.6 ? 'run' : 'wait') : Plant.stateOf(l.key); l.m.material.emissiveIntensity = st === l.state ? (st === 'down' ? 2 + Math.sin(t * 9) * 1.4 : 2.2) : 0; }
    heat.forEach((m, i) => { m.emissiveIntensity = S.boards.some(b => Math.abs(b.x - 20.1 - i * .97) < 1) ? 1.7 : .5; });
    let k = 0; for (const li of [1, 2]) for (let i = 0; i < 16; i++) { const x = (t * .55 + i * 2.05 + li) % 32.8 + .4; others.put(k++, x, x > 20.3 && x < 26.7 ? -9 : BY, lines[li]); } while (k < 40) others.put(k++, 0, -9, 0); others.instanceMatrix.needsUpdate = true;

    const [ax, az, ar] = route([[-1.5, 6.9], [12, 6.9], [12, 3.5]], S.agv.p); tug.position.set(ax, 0, az); const goal = S.agv.dir < 0 ? ar + Math.PI : ar, dr = Math.atan2(Math.sin(goal - tug.rotation.y), Math.cos(goal - tug.rotation.y)); tug.rotation.y += dr * Math.min(1, dt * 5);
    const [mx, mz] = route([[35.6, .8], [38, 1.6], [38, 9.5], [33, MI]], S.out.p); mover.position.set(mx, 0, mz); gateLamp.material.color.set(Math.abs(mz - GZ) < 1.4 && S.out.dir ? '#ffffff' : '#2cf08e');

    for (let i = 0; i < 7; i++) { const x = -27.4 + ((t * .62 + i * 1.95) % 13.65), h = .42 + (i % 3) * .07; parcels.put(i, x, .8 + h / 2, DZ, .62, h, .56); x > -19 ? papers.put(i, x, .803 + h, DZ + .08, .3, .006, .2) : papers.put(i, 0, -9, 0); } parcels.instanceMatrix.needsUpdate = papers.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 11; i++) { const x = 30 - ((t * .5 + i * 2.35) % 25.8); miBoards.put(i, x, .915, MI, .92, 1, .92); LARGE.forEach((p, n) => { const on = x < 28.8 - n * 2.4; miParts.put(i * LARGE.length + n, x + (p[0] - .5) * BW * .92, on ? .94 + p[4] : -9, MI + (p[1] - .5) * BD * .92, p[2], p[4] * 2, p[3], 0, p[5]); }); } miBoards.instanceMatrix.needsUpdate = miParts.instanceMatrix.needsUpdate = true;

    units.forEach((v, i) => {
      const u = Shop.s.units[i]; v.g.visible = !!u; if (!u) return; const c = u.cell, has = n => c > n || (c === n && u.p > .4), crate = c > 6 || (c === 6 && u.p > .55), cover = has(4);
      v.g.position.set(cellX(u.x), 0, FA); [true, has(0), has(1) && !cover, has(2), cover, false].forEach((on, n) => { v.P[n].visible = on && !crate; }); v.P[5].visible = crate; v.face.visible = has(2) && !crate; v.face.material.color.set(u.again ? '#ff4436' : c >= 4 ? '#2cc98a' : '#4fa8ff');
      v.ray.visible = c === 3 && u.p < 1 && u.x >= Shop.at(3); if (v.ray.visible) { v.ray.material.opacity = .2 + Math.abs(Math.sin(t * 5)) * .3; v.ray.material.color.set(u.again ? '#ff4436' : '#4fa8ff'); }
    });
    const P = people, walk = t * 7, stand = (p, x, z, ry, move) => { p.position.set(x, 0, z); p.rotation.y = ry; p.pose(walk, move ? undefined : Math.sin(t * 3 + x)); };
    const wx = S.worker, near = S.down && Math.abs(wx - 12) < .1; stand(P.tech, near ? 12 : wx, 2.5, near ? Math.PI : S.down ? -1.57 : (Math.cos(t / 9) > 0 ? 1.57 : -1.57), !near);
    stand(P.print, 4.3, 1.75, Math.PI, false); stand(P.side, 32.6, 1.7, Math.PI, false); stand(P.dock, -18.6, DZ - 2.35, 0, false); stand(P.kit, -4.6 + Math.sin(t * .5) * 1.1, 6.6, Math.sin(t * .25) > 0 ? 0 : Math.PI, false);
    { const a = t * .12 % 2, u = a < 1 ? a : 2 - a; stand(P.rack, -18.5, lerp(-14, 3, u), a < 1 ? 0 : Math.PI, true); }
    P.mi.forEach((p, i) => p.pose(0, Math.sin(t * 3 + i * 1.7))); P.fa.forEach((p, i) => { const st = Shop.status(i); stand(p, cellX(Shop.at(i)) + (st.state === 'wait' ? 1.5 : 1.05), FA + .95, st.state === 'wait' ? -.6 : -2.5, false); });
    if ((t | 0) !== sec) { sec = t | 0; wallTex.redraw(); fctTex.forEach(x => x.redraw()); const n = turn++ % 7; cellTex[n].redraw(); cellTex[3].redraw(); }
  }

  reels.instanceMatrix.needsUpdate = true; resize(); update(.016);
  return { update, aim, draw, resize, project, canvas, tier, post };
};
