/* 공정형 공장 3D: 장비 한 대가 9개 공정을 지나며 완성된다.
   공정마다 부품이 날아와 붙고, 박자가 끝나면 다음 공정으로 함께 옮겨 간다. */
'use strict';

const ShopWorld = canvas => {
  const { T, scene, renderer, M, mat, put, box, cyl, ball, group, add, instances, picture, screen, FONT, person, lerp, ease, aim, resize, draw, project, gloss, tier, post } = Kit(canvas, '#dbe4ec');
  const B = Build, S = B.s, P = 8, at = i => i * P, FX = -17, FW = 101, FZ = -7.4, FD = 21;
  const clamp = v => Math.max(0, Math.min(1, v)), shade = [];
  M.steel = mat("#e3e9ef", .3, .55); M.mid = mat("#8a97a5", .5); M.dark = mat("#232b34", .45); const suit = mat("#4a78b5", .85), wall = mat("#f4f8fc", .7, 0, { emissive: "#c9d6e2", emissiveIntensity: .16 });
  Object.assign(M, { pale: mat('#dfe5ea', .42), sub: mat('#2f6fce', .4), teal: mat('#1aa58a', .4), cork: mat('#a77b4f', .9), violet: mat('#7a5bd0', .45), cable: mat('#2b2f33', .6) });
  const led = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });

  /* ── 장비: 자동 분석기. 앞이 +z ── */
  const both = [-1, 1], hose = (m, pts, r = .017) => put(m, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 26, r, 7), 0, 0, 0);
  // 공정별 부품: [출발 위치, 시작, 끝, 모양]
  const PARTS = [[],
    [ // 10 본체
      [[0, 0, 2.6], .05, .19, () => { box(M.dark, 0, .2, 0, 2.3, .1, 1.2, .02); for (const x of both) for (const z of both) { cyl(M.black, x, .09, z * .45, .09, .07, 'z', 18); cyl(M.steel, x, .09, z * .45, .04, .08, 'z', 12); box(M.steel, x, .15, z * .45, .15, .06, .13); } for (const z of both) box(M.steel, 0, .3, z * .54, 2.24, .07, .07); }],
      [[0, 2.1, 0], .19, .32, () => { for (const x of both) { box(M.steel, x * 1.09, .3, -.54, .09, 1.95, .09, .012); box(M.mid, x * 1.09, .34, -.49, .03, 1.85, .012); } }],
      [[0, 2.1, .2], .27, .4, () => { for (const x of both) { box(M.steel, x * 1.09, .3, .54, .09, 1.95, .09, .012); box(M.mid, x * 1.09, .34, .588, .03, 1.85, .012); } }],
      [[0, 1.7, 0], .4, .54, () => { for (const z of both) box(M.steel, 0, 2.2, z * .54, 2.27, .09, .09, .012); for (const x of both) box(M.steel, x * 1.09, 2.2, 0, .09, .09, 1, .012); }],
      [[0, 0, 2.3], .54, .68, () => { for (const z of both) box(M.steel, 0, .93, z * .5, 2.1, .06, .06); box(M.pale, 0, .99, 0, 2.12, .05, 1.08, .012); for (let i = 0; i < 14; i++) for (const z of [-.42, 0, .42]) cyl(M.mid, -.95 + i * .146, 1.036, z, .014, .008, 0, 8); }],
      [[0, .25, .7], .66, .76, () => { for (const x of both) for (const y of [.42, .86, 1.12, 2.08]) for (const z of both) { box(M.sub, x * 1.03, y, z * .545, .1, .1, .03, .006); cyl(M.gold, x * 1.03, y + .05, z * .565, .016, .012, 'z', 8); } }]],
    [ // 20 전장
      [[0, 0, 2.4], .06, .22, () => { box(M.white, 0, .33, -.12, 1.96, .6, .04, .01); for (const y of [.35, .6, .9]) box(M.pale, 0, y, -.075, 1.9, .04, .05); for (const x of [-.95, .1, .95]) box(M.pale, x, .35, -.075, .04, .57, .05); }],
      [[0, .35, 1.9], .24, .38, () => { for (let i = 0; i < 9; i++) { box([M.white, M.white, M.sub, M.white, M.teal][i % 5], -.86 + i * .1, .68, -.03, .088, .18, .12, .01); box(M.dark, -.86 + i * .1, .75, .034, .03, .05, .02); } for (let i = 0; i < 7; i++) box(i % 3 ? M.pale : M.orange, .2 + i * .1, .69, -.035, .085, .16, .1, .01); }],
      [[0, .1, 1.9], .38, .52, () => { box(M.steel, -.64, .39, -.01, .48, .18, .16, .01); for (let i = 0; i < 8; i++) box(M.dark, -.84 + i * .055, .42, .073, .022, .12, .004); box(M.dark, -.16, .39, -.01, .36, .19, .15, .01); box(M.green, -.16, .5, .068, .28, .04, .004); }],
      [[0, .2, 1.9], .5, .64, () => { box(M.pcb, .52, .39, -.065, .76, .19, .02); for (let i = 0; i < 10; i++) box(i % 3 ? M.black : M.steel, .2 + (i % 5) * .155, i > 4 ? .5 : .42, -.048, .075, .05, .024); for (let i = 0; i < 12; i++) box(M.gold, .18 + i * .06, .575, -.05, .035, .012, .02); }],
      [[0, 0, 1.6], .64, .77, () => { const c = [M.red, M.yellow, M.sub, M.green, M.orange, M.cable]; for (let i = 0; i < 12; i++) hose(c[i % 6], [[-.84 + i * .15, .69, .02], [-.84 + i * .15, .64, .06], [-.7 + i * .125, .6, .05], [-.72 + i * .125, .56, .01]], .01); }]],
    [ // 30 구동부
      [[0, 1.7, 0], .06, .22, () => { cyl(M.white, -.52, 1.04, .08, .45, .05, 0, 48); cyl(M.sub, -.52, 1.09, .08, .4, .02, 0, 48); cyl(M.steel, -.52, 1.09, .08, .09, .2, 0, 20); for (let r = 0; r < 2; r++) for (let i = 0; i < 20 - r * 6; i++) { const a = i / (20 - r * 6) * 6.283, q = .36 - r * .12, x = -.52 + Math.cos(a) * q, z = .08 + Math.sin(a) * q; cyl(M.pale, x, 1.1, z, .024, .16, 0, 8); cyl([M.red, M.violet, M.yellow, M.teal][(i + r) % 4], x, 1.25, z, .028, .045, 0, 8); } }],
      [[0, 1.5, 0], .24, .4, () => { for (const x of both) box(M.pale, x * .95, 1.04, -.4, .12, .8, .12, .012); box(M.steel, 0, 1.8, -.4, 2.02, .14, .14, .012); for (const y of [1.82, 1.9]) box(M.dark, 0, y, -.325, 1.9, .022, .02); }],
      [[1.9, .3, 0], .4, .54, () => { cyl(M.dark, .9, 1.68, -.4, .085, .24, 'x', 24); box(M.steel, .76, 1.6, -.4, .05, .18, .18, .01); box(M.yellow, .9, 1.76, -.4, .12, .01, .08); cyl(M.dark, -.88, 1.68, -.4, .07, .18, 'x', 20); }],
      [[-1.6, .4, 0], .66, .78, () => { for (let i = 0; i < 24; i++) box(M.black, -.85 + i * .07, 1.965, -.4, .06, .055, .12, .008); }]],
    [ // 40 총조립
      [[-.9, .3, 1.4], .06, .24, () => { const c = [M.red, M.yellow, M.sub, M.cable, M.teal, M.orange]; c.forEach((m, i) => hose(m, [[-.8 + i * .06, .9, -.02], [-.9 - i * .012, 1.02, -.3], [-1.02 + i * .012, 1.3, -.46], [-1.0 + i * .015, 1.7, -.47], [-.7 + i * .06, 1.95, -.46], [.2 + i * .08, 1.95, -.47], [.55 + i * .04, 1.6, -.46], [.45 + i * .07, 1.2, -.3]], .014)); }],
      [[0, 1.6, .4], .28, .44, () => { box(M.white, .6, 1.04, .06, .74, .09, .74, .02); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = .35 + i * .165, z = -.18 + k * .16; cyl([M.sub, M.teal, M.violet, M.orange][(i + k) % 4], x, 1.12, z, .056, .15, 0, 16); cyl(M.white, x, 1.27, z, .036, .05, 0, 14); } }],
      [[1.7, .5, .8], .5, .66, () => { box(M.steel, 1.2, 1.42, .5, .2, .05, .05); box(M.steel, 1.33, 1.42, .6, .05, .05, .26); box(M.dark, 1.42, 1.23, .75, .74, .48, .05, .02); box(M.mid, 1.42, 1.42, .7, .18, .12, .05); }]],
    [],
    [ // 60 커버
      [[-2.1, 0, 0], .05, .2, () => { box(M.white, -1.16, .3, 0, .05, 1.96, 1.16, .02); for (let i = 0; i < 6; i++) box(M.mid, -1.187, .5 + i * .06, .1, .006, .022, .5); box(M.sub, -1.187, 1.05, 0, .006, .05, 1.1); }],
      [[2.1, 0, 0], .13, .28, () => { box(M.white, 1.16, .3, 0, .05, 1.96, 1.16, .02); for (let i = 0; i < 6; i++) box(M.mid, 1.187, .5 + i * .06, -.1, .006, .022, .5); box(M.sub, 1.187, 1.05, 0, .006, .05, 1.1); }],
      [[0, 0, 2.2], .3, .45, () => { for (const x of both) { box(M.white, x * .57, .31, .61, 1.12, .66, .04, .018); box(M.steel, x * .1, .55, .64, .03, .24, .03, .008); } box(M.sub, 0, .99, .61, 2.27, .05, .045); }],
      [[0, 1.6, 0], .46, .6, () => { box(M.white, 0, 2.24, 0, 2.37, .14, 1.25, .05); box(M.white, 0, 2.02, -.6, 2.27, .24, .04, .012); box(M.white, 0, 1.0, -.6, 2.27, 1.04, .03, .012); }],
      [[0, 1.3, 1.1], .6, .74, () => { box(M.glass, 0, 1.06, .605, 2.2, 1.14, .02); for (const x of both) box(M.white, x * 1.1, 1.04, .61, .06, 1.2, .03, .01); box(M.white, 0, 2.16, .61, 2.26, .07, .03, .01); box(M.steel, 0, 1.1, .64, .5, .03, .03, .01); }]],
    [ // 70 명판과 봉인
      [[0, .2, 1.2], .5, .62, () => { box(M.steel, -.7, .78, .634, .42, .14, .008, .003); box(M.dark, -.7, .8, .64, .36, .05, .004); box(M.yellow, .92, .74, .634, .16, .16, .008, .003); }]],
    [ // 80 포장
      [[0, 0, -2.4], .05, .18, () => { box(M.wood, 0, 0, 0, 2.86, .13, 1.76); for (const x of [-1.2, 0, 1.2]) box(M.cork, x, -.02, .0, .16, .1, 1.78); box(M.carton, 0, .13, -.86, 2.8, 2.36, .04); }],
      [[-2, 0, 0], .2, .34, () => { box(M.carton, -1.4, .13, 0, .04, 2.36, 1.7); }],
      [[2, 0, 0], .27, .41, () => { box(M.carton, 1.46, .13, 0, .04, 2.36, 1.7); }],
      [[0, 0, 2.6], .44, .57, () => { box(M.carton, .03, .13, .86, 2.86, 2.36, .04); }],
      [[0, 1.8, 0], .57, .68, () => { box(M.carton, .03, 2.47, 0, 2.92, .05, 1.8); }],
      [[0, .6, .6], .69, .78, () => { for (const x of [-.8, .86]) { box(M.sub, x, .1, .885, .07, 2.44, .012); box(M.sub, x, 2.522, 0, .07, .012, 1.8); } box(M.white, .03, 1.2, .884, .8, .56, .012); for (let i = 0; i < 16; i++) box(M.black, -.26 + i * .038, 1.28, .892, i % 3 ? .012 : .024, .17, .004); box(M.black, -.1, 1.6, .892, .44, .035, .004); box(M.black, -.16, 1.52, .892, .32, .025, .004); }]]];
  const carriage = () => group(() => { box(M.sub, 0, 1.7, -.27, .22, .34, .1, .02); box(M.white, 0, 1.66, -.12, .16, .5, .22, .03); box(M.dark, 0, 1.9, -.005, .1, .1, .01); cyl(M.steel, 0, 1.46, -.02, .02, .22, 0, 10); cyl(M.gold, 0, 1.38, -.02, .009, .1, 0, 8); });
  const faceTex = picture(320, 208, (g, w, h) => { g.fillStyle = '#0d2742'; g.fillRect(0, 0, w, h); g.fillStyle = '#1aa58a'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = `700 20px ${FONT}`; g.fillText('AX-300', 12, 24); for (let i = 0; i < 12; i++) { g.fillStyle = ['#4fa8ff', '#35d08a', '#ffcf4a'][i % 3]; g.beginPath(); g.arc(40 + (i % 6) * 48, 74 + (i / 6 | 0) * 46, 15, 0, 7); g.fill(); } g.fillStyle = '#35d08a'; g.fillRect(20, 158, 210, 12); g.fillStyle = '#2a4664'; g.fillRect(230, 158, 70, 12); });

  // 공정 k에 서 있는 장비: 앞 공정까지 끝난 덩어리 + 지금 붙는 부품
  const units = B.STAGES.map((_, k) => {
    if (!k) return null; const g = new T.Group(), body = group(() => { for (let j = 0; j < k; j++) PARTS[j].forEach(p => p[3]()); }), live = PARTS[k].map(([from, a, b, f]) => { const m = group(f); g.add(m); return { m, from, a, b }; });
    g.add(body); let car = null, face = null; if (k >= 3) { car = carriage(); g.add(car); } if (k >= 4) { face = new T.Mesh(new T.PlaneGeometry(.68, .42), new T.MeshBasicMaterial({ map: faceTex, toneMapped: false })); face.position.set(1.42, 1.47, .778); g.add(face); }
    scene.add(g); return { g, body, live, car, face, k };
  });

  /* ── 건물 ── */
  add(group(() => {
    box(wall, FX + FW / 2, 0, FZ - .15, FW, 7, .3); for (let y = 1.6; y < 5; y += .85) box(M.pale, FX + FW / 2, y, FZ + .005, FW, .025, .02); box(M.navy, FX + FW / 2, 0, FZ + .02, FW, 1.1, .04); box(M.grey, FX + FW / 2, -.8, FZ + FD / 2 - .15, FW + .6, .78, FD + .9);
    for (let x = FX + 1; x < FX + FW - 3; x += 4) box(M.pale, x + 1.6, 5.3, FZ + .02, 3.2, 1.1, .05);
    for (let x = FX + 5; x <= FX + FW; x += 16) box(M.pale, x, 0, FZ + .15, .5, 7, .4, .03);
    // 천장 크레인 레일
    for (const z of [-3.4]) { box(M.yellow, at(1), 4.9, z, 9, .22, .2, .02); for (const x of [-4.3, 4.3]) box(M.yellow, at(1) + x, 0, z, .2, 4.9, .2, .02); }
  }));
  B.STAGES.forEach((c, i) => screen(picture(512, 128, (g, w, h) => { g.fillStyle = '#12294a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc01e'; g.fillRect(0, 0, 118, h); g.fillStyle = '#12294a'; g.font = `800 62px ${FONT}`; g.textAlign = 'center'; g.fillText(c.no, 59, 86); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 54px ${FONT}`; g.fillText(c.name, 146, 84); }), 3.6, .9, at(i), 4.35, FZ + .1));

  /* ── 뒤쪽 부품 선반 ── */
  const bins = instances(new T.BoxGeometry(1, 1, 1), mat("#fff", .5), 900), tags = instances(new T.BoxGeometry(.13, .06, .01), M.white, 900); let bk = 0;
  function shelf(x, z, w, rows = 4, h = 2.3) {
    shade.push([x, z, w, .9]); box(M.white, x, .08, z - .4, w, h, .03); for (const a of [-w / 2, w / 2]) box(M.mid, x + a, 0, z, .05, h + .1, .84);
    for (let l = 0; l < rows; l++) { const y = .16 + l * (h - .1) / rows; box(M.pale, x, y, z, w, .035, .8); for (let i = 0; i < Math.floor(w / .3); i++) { const n = (i * 31 + l * 17 + Math.round(x * 7)) % 13; if (n && bk < 900) tags.put(bk, x - w / 2 + .17 + i * .3, y + .12, z + .364), bins.put(bk++, x - w / 2 + .17 + i * .3, y + .035 + .1, z + .08, .26, .2 + (n % 3) * .04, .56, 0, ['#2f6fce', '#2f6fce', '#e8ecea', '#ffc01e', '#1aa58a'][n % 5]); } }
  }
  const bench = (x, z, w = 2.4) => { shade.push([x, z, w, .9]); box(M.cork, x, .86, z, w, .06, .85, .015); for (const a of [-1, 1]) for (const b of [-.34, .34]) box(M.mid, x + a * (w / 2 - .1), 0, z + b, .06, .86, .06); box(M.pale, x, .3, z, w - .2, .04, .7); };
  add(group(() => {
    for (const i of [1, 2, 3, 4, 6]) { shelf(at(i) - 1.7, -5.9, 2.7); shelf(at(i) + 1.5, -5.9, 2.7); }
    // 00 키팅: 앞이 열린 선반 두 줄
    for (const z of [-5.6, -2.4]) for (const x of [-12.6, -9.2, -5.8].map(v => v + 6.4)) shelf(x, z, 3, 5, 2.4);
    // 20 전장: 작업대와 전선 드럼
    bench(at(2) + 3.1, -1.8); const c = [M.red, M.yellow, M.sub, M.green, M.orange, M.cable]; for (let i = 0; i < 6; i++) { cyl(c[i], at(2) + 2.15 + i * .38, 2.0, -2.2, .16, .22, 'x', 22); cyl(M.white, at(2) + 2.15 + i * .38, 2.0, -2.2, .2, .02, 'x', 22); } box(M.steel, at(2) + 3.1, 1.98, -2.2, 2.6, .03, .03); for (const a of [-1.2, 1.2]) box(M.steel, at(2) + 3.1 + a, .9, -2.2, .04, 1.1, .04);
    box(M.white, at(2) + 2.8, .92, -1.75, 1.1, .03, .5); for (let i = 0; i < 8; i++) box(i % 3 ? M.white : M.sub, at(2) + 2.36 + i * .12, .95, -1.75, .1, .12, .18, .01); box(M.dark, at(2) + 3.85, .92, -1.8, .5, .34, .36, .03);
    // 40 총조립: 하네스 판과 공구판
    box(M.cork, at(4) + 3.3, .9, -2.6, 2.2, 1.5, .06, .02); for (const a of [-1, 1]) box(M.mid, at(4) + 3.3 + a, 0, -2.6, .07, .95, .07); for (let i = 0; i < 6; i++) hose(c[i], [[at(4) + 2.4, 1.2 + i * .16, -2.54], [at(4) + 3, 1.3 + i * .15, -2.53], [at(4) + 3.5, 1.22 + i * .1, -2.53], [at(4) + 4.2, 1.1 + i * .2, -2.54]], .02);
    for (const i of [1, 3, 4, 6]) { const x = at(i) - 2.9; box(M.mid, x, .1, -1.6, .8, .75, .5, .03); for (let d = 0; d < 4; d++) { box(M.red, x, .17 + d * .17, -1.34, .72, .14, .03, .01); box(M.steel, x, .23 + d * .17, -1.32, .4, .02, .02); } shade.push([x, -1.6, .8, .5]); }
    // 50 시험실
    for (const x of [-2.5, 2.5]) for (const z of [-1.7, 1.7]) box(M.white, at(5) + x, 0, z, .14, 3.1, .14, .02); for (const z of [-1.7, 1.7]) { box(M.white, at(5), 3.0, z, 5.14, .16, .16, .02); box(M.glass, at(5), .1, z, 4.86, 2.9, .03); } for (const x of [-2.5, 2.5]) box(M.white, at(5) + x, 3, 0, .14, .16, 3.4, .02); box(M.glass, at(5), 3.1, 0, 5, .02, 3.4); box(M.white, at(5), 2.94, 0, .3, .1, 3.2, .02);
    box(M.dark, at(5) + 4.1, 1.05, -1.4, 2.5, 1.7, .1, .03); for (const a of [-.8, .8]) box(M.mid, at(5) + 4.1 + a, 0, -1.42, .08, 1.1, .08); box(M.white, at(5) + 4.1, 0, -.55, 1.7, .8, .6, .03); box(M.dark, at(5) + 4.1, .82, -.5, 1.2, .03, .3, .01); shade.push([at(5) + 4.1, -.6, 1.8, .8], [at(5), 0, 5.2, 3.6]);
    // 60 외관 조명 터널
    for (const x of [-1.9, 1.9]) { for (const z of [-1.35, 1.35]) box(M.white, at(6) + x, 0, z, .12, 3.05, .12, .02); box(M.white, at(6) + x, 3.05, 0, .12, .12, 2.82, .02); box(M.glow, at(6) + x * .955, 3.02, 0, .03, .03, 2.6); for (const z of [-1.28, 1.28]) box(M.glow, at(6) + x * .955, .3, z, .03, 2.6, .03); }
    // 70 검사 책상
    bench(at(7) + 3.2, -1.2, 2); box(M.dark, at(7) + 3.2, 1.3, -1.5, 1.7, 1.06, .07, .02); box(M.mid, at(7) + 3.2, .92, -1.5, .2, .42, .06); box(M.steel, at(7) + 2.6, .92, -1.0, .36, .16, .28, .02); box(M.yellow, at(7) + 3.9, .92, -.98, .3, .1, .2, .02);
    // 80 자재: 접힌 상자, 완제품
    for (let i = 0; i < 5; i++) box(M.carton, at(8) - 2.6, .1 + i * .06, -3.6, 2.4, .05, 1.6); for (const x of [2.4, 5.4]) { box(M.wood, at(8) + x, 0, -4.6, 2.86, .13, 1.76); box(M.carton, at(8) + x, .13, -4.6, 2.8, 2.36, 1.7, .01); box(M.sub, at(8) + x - .8, .13, -3.745, .07, 2.38, .01); box(M.sub, at(8) + x + .8, .13, -3.745, .07, 2.38, .01); box(M.white, at(8) + x, 1.2, -3.745, .8, .5, .01); shade.push([at(8) + x, -4.6, 2.9, 1.8]); }
    // 트럭
    const tx = at(8) + 13.4; box(M.white, tx, 1.0, .1, 7.4, 2.95, 2.9, .05); box(M.dark, tx - 3.72, 1.1, .1, .03, 2.7, 2.6); box(M.navy, tx, 1.5, 1.56, 6.4, .5, .02); box(M.grey, tx, .75, .1, 7.4, .26, 2.6); for (const x of [-2.4, -1.3, 2.6]) for (const z of [-1.1, 1.3]) { cyl(M.black, tx + x, .48, z, .48, .3, 'z', 24); cyl(M.steel, tx + x, .48, z, .2, .32, 'z', 16); } shade.push([tx, .1, 7.6, 3]);
    // 공정 사이 이송 레일
    for (let i = 1; i < 8; i++) for (const z of [-.45, .45]) box(M.mid, at(i) + P / 2, .004, z, P - 2.6, .014, .05);
  }));

  /* ── 살아 있는 화면 ── */
  const T1 = (g, t, x, y, s, c = '#fff', b = 700, a = 'left') => { g.font = `${b} ${s}px ${FONT}`; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y); };
  const testTex = picture(960, 620, (g, w, h) => { // 시험 측정 곡선
    const bad = S.hold > 0, u = Math.min(1, S.u / .7); g.fillStyle = '#0a1a2e'; g.fillRect(0, 0, w, h); T1(g, `성능 시험  ${B.no(5)}`, 36, 62, 40); T1(g, bad ? '불합격' : S.u > .78 ? '합격' : '측정 중', w - 36, 62, 40, bad ? '#ff7a6c' : S.u > .78 ? '#5cf0ad' : '#ffcf4a', 800, 'right');
    const X = v => 60 + v * 850, Y = v => 330 - v * 170; g.fillStyle = '#12355a'; g.fillRect(60, Y(.5), 850, Y(-.5) - Y(.5)); g.strokeStyle = '#4f83b8'; g.setLineDash([10, 8]); g.lineWidth = 2; for (const v of [.5, -.5]) { g.beginPath(); g.moveTo(60, Y(v)); g.lineTo(910, Y(v)); g.stroke(); } g.setLineDash([]);
    T1(g, '상한 +0.050 mm', 70, Y(.5) - 12, 24, '#9fc2e6', 600); T1(g, '하한 −0.050 mm', 70, Y(-.5) + 32, 24, '#9fc2e6', 600);
    g.strokeStyle = bad ? '#ff7a6c' : '#4fd1ff'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 160 * u; i++) { const v = i / 160, y = Math.sin(v * 31 + S.base) * .17 + Math.sin(v * 73) * .09 + (bad && v > .7 ? (v - .7) * 3.2 : 0); i ? g.lineTo(X(v), Y(y)) : g.moveTo(X(v), Y(y)); } g.stroke();
    [['반복 정밀도', '0.018 mm', .3], ['온도 안정도', '±0.3 ℃', .5], ['위치 정밀도', bad ? '0.083 mm' : '0.021 mm', .66]].forEach((r, i) => { const x = 60 + i * 290; g.fillStyle = '#122c49'; g.fillRect(x, 482, 268, 108); T1(g, r[0], x + 18, 518, 26, '#b7cde4', 600); T1(g, S.u >= r[2] ? r[1] : '-', x + 18, 570, 40, bad && i === 2 ? '#ff7a6c' : '#fff', 800); });
  });
  screen(testTex, 2.36, 1.52, at(5) + 4.1, 1.9, -1.34);
  const reportTex = picture(800, 500, (g, w, h) => { g.fillStyle = '#f6f8fb'; g.fillRect(0, 0, w, h); T1(g, '최종검사 성적서', 34, 58, 40, '#12294a', 800); T1(g, B.no(7), w - 34, 58, 34, '#12294a', 700, 'right'); ['외관 검사', '기능 검사', '전기 안전', '성능 시험'].forEach((t, i) => { const y = 122 + i * 68, ok = S.u > .14 + i * .12; g.fillStyle = '#e4ebf3'; g.fillRect(34, y - 40, 500, 56); T1(g, t, 54, y, 30, '#12294a', 600); T1(g, ok ? '적합' : '검사 중', 512, y, 30, ok ? '#157a45' : '#6b788b', 800, 'right'); }); T1(g, '14항목 중 ' + Math.min(14, Math.floor(S.u / .5 * 14)) + '항목 완료', 34, 440, 30, '#41506a', 600); if (S.u > .8) { g.save(); g.translate(660, 230); g.rotate(-.2); g.strokeStyle = '#c62f22'; g.lineWidth = 9; g.strokeRect(-92, -52, 184, 104); T1(g, '승인', 0, 24, 68, '#c62f22', 800, 'center'); g.restore(); } });
  screen(reportTex, 1.6, 1, at(7) + 3.2, 1.83, -1.46);
  const kitTex = picture(640, 420, (g, w, h) => { g.fillStyle = '#0d2742'; g.fillRect(0, 0, w, h); T1(g, '키팅 WO-3095', 26, 54, 36); const n = Math.min(19, Math.floor(S.u / .8 * 20)); T1(g, `${n} / 19`, w - 26, 54, 36, '#ffcf4a', 800, 'right'); ['메인 프레임', '제어 보드', '전원 모듈', '서보 모터', '배선 하네스'].forEach((t, i) => { const ok = n > i * 3 + 1; T1(g, t, 26, 122 + i * 58, 30, ok ? '#8fb2d8' : '#fff', 600); T1(g, ok ? '완료' : ['A1-1-2', 'B2-3-1', 'B2-2-4', 'C1-1-3', 'D3-4-2'][i], w - 26, 122 + i * 58, 30, ok ? '#5cf0ad' : '#ffcf4a', 700, 'right'); }); });
  add(group(() => { box(M.dark, 2.95 - 6.4, 1.15, .1, 1.3, .9, .07, .02); box(M.mid, 2.95 - 6.4, 0, .06, .08, 1.2, .08); box(M.dark, 2.95 - 6.4, 0, .06, .6, .05, .5, .02); })); screen(kitTex, 1.2, .79, 2.95 - 6.4, 1.6, .145);
  const boardTex = picture(1500, 330, (g, w, h) => { g.fillStyle = '#081a2c'; g.fillRect(0, 0, w, h); T1(g, '공정 진행 현황', 32, 54, 36, '#fff', 800); T1(g, `이번 달 완성 ${S.done}대`, w - 32, 54, 34, '#ffcf4a', 700, 'right'); B.STAGES.forEach((c, i) => { const x = 28 + i * 162, st = B.text(i), bad = st === '재작업'; g.fillStyle = bad ? '#8c1f17' : st === '대기' ? '#4d3b08' : '#123250'; g.fillRect(x, 86, 150, 216); T1(g, c.no, x + 14, 128, 34, '#ffcf4a', 800); T1(g, c.name, x + 14, 168, 23, '#fff', 700); T1(g, B.no(i).slice(3), x + 14, 208, 27, '#c4d8ee', 700); g.fillStyle = '#28486a'; g.fillRect(x + 14, 228, 122, 12); g.fillStyle = bad ? '#ff7a6c' : '#35d08a'; g.fillRect(x + 14, 228, 122 * Math.min(1, S.u / B.MOVE), 12); T1(g, st, x + 14, 280, 25, bad ? '#ffd3ce' : '#8ff0c0', 700); }); });
  for (const x of [at(3) + 4, at(7) + 4]) { screen(boardTex, 7.2, 1.58, x, 2.72, FZ + .2); add(group(() => box(M.dark, x, 1.85, FZ + .1, 7.4, 1.76, .12, .03))); }

  /* ── 움직이는 설비 ── */
  const boothLed = new T.Mesh(new T.BoxGeometry(5.1, .07, .05), led('#4fa8ff')); boothLed.position.set(at(5), 3.08, 1.8); scene.add(boothLed);
  const ray = new T.Mesh(new T.ConeGeometry(.2, .55, 20, 1, true), M.beam.clone()); scene.add(ray);
  const hook = group(() => { box(M.yellow, 0, 4.5, 0, .5, .36, .4, .04); box(M.dark, 0, 4.86, 0, .7, .12, .3, .02); }), sling = group(() => { cyl(M.dark, 0, 0, 0, .015, 1, 0, 8); }), clawG = group(() => { box(M.steel, 0, 0, 0, .9, .06, .06, .01); for (const x of both) { cyl(M.cable, x * .42, -.32, 0, .012, .34, 0, 6); box(M.orange, x * .42, -.38, 0, .06, .08, .1, .01); } }); scene.add(hook, sling, clawG);
  // 협동 로봇: 어깨, 팔꿈치, 손목
  const bot = new T.Group(), arm1 = new T.Group(), arm2 = new T.Group(), hand = new T.Group();
  bot.add(group(() => { box(M.mid, 0, 0, 0, .7, .7, .7, .03); cyl(M.white, 0, .7, 0, .17, .24, 0, 28); cyl(M.sub, 0, .92, 0, .172, .03, 0, 28); }));
  arm1.add(group(() => { cyl(M.white, 0, 0, 0, .15, .34, 'z', 26); cyl(M.sub, 0, 0, .18, .1, .02, 'z', 22); cyl(M.white, 0, .06, 0, .09, .92, 0, 22); })); arm1.position.y = 1.05;
  arm2.add(group(() => { cyl(M.white, 0, 0, 0, .125, .3, 'z', 26); cyl(M.sub, 0, 0, .16, .08, .02, 'z', 22); cyl(M.white, 0, .05, 0, .07, .78, 0, 20); })); arm2.position.y = 1;
  hand.add(group(() => { cyl(M.white, 0, 0, 0, .085, .2, 'z', 22); cyl(M.dark, 0, .05, 0, .06, .1, 0, 18); for (const x of both) box(M.dark, x * .06, .14, 0, .03, .16, .06, .008); })); hand.position.y = .84; arm2.add(hand); arm1.add(arm2); bot.add(arm1); bot.position.set(at(3) + 2.35, 0, -.9); scene.add(bot); shade.push([at(3) + 2.35, -.9, .8, .8]);

  /* 키팅 대차: 작업지시 하나에 대차 하나 */
  const cart = new T.Group(), load = []; cart.add(group(() => { for (const x of both) for (const z of both) { box(M.steel, x * .8, .14, z * .42, .05, 1.5, .05); cyl(M.black, x * .8, .08, z * .42, .08, .05, 'z', 14); } for (const y of [.22, .72, 1.22]) box(M.pale, 0, y, 0, 1.64, .035, .9); box(M.white, 0, 1.66, .43, .7, .32, .012); box(M.black, -.05, 1.76, .438, .46, .1, .003); }));
  for (let i = 0; i < 12; i++) { const m = group(() => box([M.sub, M.yellow, M.pale, M.teal][i % 4], 0, 0, 0, .34, .26, .66, .025)); m.position.set(-.58 + (i % 4) * .385, .26 + (i / 4 | 0) * .5, 0); cart.add(m); load.push([m, m.position.y]); } scene.add(cart);
  const picks = instances(new T.BoxGeometry(.05, .05, .03), led('#ffffff'), 24);

  /* 통로 운반차 */
  const agvs = [0, 1].map(k => { const g = new T.Group(); g.add(group(() => { box(M.sub, 0, .08, 0, 1.5, .24, .9, .06); box(M.dark, 0, .32, 0, 1.3, .05, .8, .01); box(M.glow, .752, .16, 0, .01, .05, .6); if (k) { box(M.carton, -.3, .37, 0, .6, .5, .6, .01); box(M.carton, .34, .37, 0, .55, .36, .6, .01); } else { box(M.steel, 0, .37, 0, 1.1, .3, .6, .02); box(M.pcb, 0, .68, 0, .9, .03, .45); } })); scene.add(g); return g; });
  /* 지게차 */
  const lift = new T.Group(), forks = group(() => { for (const z of [-.35, .35]) box(M.dark, 1.35, .06, z, 1.3, .06, .14, .01); box(M.dark, .72, .06, 0, .08, .9, 1.1, .02); });
  lift.add(group(() => { box(M.yellow, -.5, .32, 0, 1.7, .62, 1.15, .08); box(M.dark, -1.15, .5, 0, .45, .6, 1.05, .08); box(M.dark, -.35, .94, 0, .6, .12, .6, .04); box(M.dark, -.65, 1.0, 0, .12, .5, .55, .04); for (const x of [-1.0, .25]) for (const z of both) box(M.dark, x, .9, z * .5, .06, 1.25, .06); box(M.yellow, -.38, 2.12, 0, 1.4, .06, 1.15, .02); for (const z of both) box(M.steel, .55, .1, z * .36, .1, 2.3, .1, .01); for (const x of [-1, .2]) for (const z of both) { cyl(M.black, x, .27, z * .52, .27, .22, 'z', 22); cyl(M.steel, x, .27, z * .52, .12, .24, 'z', 14); } }), forks); scene.add(lift);

  /* 사람: 공정마다 배치 */
  const crew = [[0, -1.7, 1.2, 2.6, M.orange], [1, -2.0, .9, 1.9, M.blue], [2, -.7, 1.55, 3.14, M.white], [2, 3.0, -.95, 3.14, M.white], [3, -2.0, .7, 1.9, M.blue], [4, -1.95, .8, 1.9, M.blue], [4, 1.0, 1.6, 3.4, M.blue], [5, 2.98, -.35, 2.6, M.white], [6, -.4, 1.7, 3.2, M.blue], [7, -1.9, 1.0, 2.0, M.white], [7, 3.2, -.25, 3.14, M.white], [8, -2.3, 1.1, 2.0, M.orange]].map(([i, x, z, r, c]) => { const p = person(c, c === M.white ? undefined : suit); p.position.set(at(i) + x, 0, z); p.rotation.y = r; return { p, i, x, z, r }; });
  const walker = person(M.yellow), driver = person(M.orange, suit); driver.scale.setScalar(.82);

  /* ── 바닥 ── */
  {
    const K = Math.min(42, Math.floor(renderer.capabilities.maxTextureSize / FW)), t = picture(FW * K, FD * K, (g, w, h) => {
      const X = x => (x - FX) * K, Z = z => (z - FZ) * K; g.fillStyle = '#aebac4'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f86ad'; g.fillRect(0, Z(-3.6), w, 7.2 * K); g.fillStyle = '#c9d1d8'; g.fillRect(0, Z(3.6), w, 3.2 * K);
      for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.03)'; g.fillRect((i * 7919) % w, (i * 6101) % h, 3 + i % 5, 2 + i % 3); }
      g.fillStyle = '#ffc01e'; for (const z of [-3.65, 3.55, 6.8]) g.fillRect(0, Z(z), w, .1 * K);
      B.STAGES.forEach((c, i) => { const x = at(i); g.fillStyle = '#6f96bd'; g.fillRect(X(x - 2.7), Z(-2), 5.4 * K, 4 * K); g.strokeStyle = '#ffc01e'; g.lineWidth = .08 * K; g.strokeRect(X(x - 2.7), Z(-2), 5.4 * K, 4 * K); g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `800 ${1.1 * K}px ${FONT}`; g.textAlign = 'left'; g.fillText(`${c.no} ${c.name}`, X(x - 2.6), Z(3.3)); });
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let x = -12; x < 80; x += 8) { g.beginPath(); g.moveTo(X(x + 1.2), Z(5.2)); g.lineTo(X(x + .5), Z(4.75)); g.lineTo(X(x + .5), Z(5.65)); g.fill(); g.fillRect(X(x - .8), Z(5.08), 1.35 * K, .24 * K); }
      g.shadowColor = 'rgba(6,18,34,.8)'; g.shadowBlur = .5 * K; g.fillStyle = 'rgba(6,18,34,.5)'; for (const [x, z, a, b] of shade) g.fillRect(X(x - a / 2), Z(z - b / 2), a * K, b * K); g.shadowBlur = 0;
    });
    const f = new T.Mesh(new T.PlaneGeometry(FW, FD), new T.MeshStandardMaterial({ map: t, roughness: .4 })); f.rotation.x = -Math.PI / 2; f.position.set(FX + FW / 2, 0, FZ + FD / 2); f.receiveShadow = true; scene.add(f);
    const ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: '#ced9e3', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.8; ground.receiveShadow = true; scene.add(ground); gloss(f, ground);
  }
  while (bk < 900) { tags.put(bk, 0, -9, 0); bins.put(bk++, 0, -9, 0, .01, .01, .01); }

  /* ── 매 순간 갱신 ── */
  let tick = -1;
  function update(dt) {
    const t = S.t, u = S.u, go = ease(clamp((u - B.MOVE) / (1 - B.MOVE))) * P, bad = S.hold > 0, moving = u > B.MOVE;
    for (const v of units) {
      if (!v) continue; v.g.position.x = at(v.k) + (v.k === 8 ? go * 1.25 : go); v.g.position.y = v.k === 8 && moving ? Math.min(.16, go * .2) : 0;
      for (const q of v.live) { const k = ease(clamp((u - q.a) / (q.b - q.a))); q.m.visible = u > q.a; q.m.position.set(q.from[0] * (1 - k), q.from[1] * (1 - k), q.from[2] * (1 - k)); }
      if (v.car) { const own = v.k === 3 ? ease(clamp((u - .54) / .13)) : 1, run = v.k === 5 && u < .78; v.car.visible = v.k !== 3 || u > .54; v.car.position.set(run ? Math.sin(t * (bad ? 9 : 1.9)) * (bad ? .06 : .62) - .02 : -.52, (1 - own) * 1.2, (1 - own) * .8); }
      if (v.face) v.face.position.copy(v.k === 4 ? { x: 1.42 + 1.7 * (1 - ease(clamp((u - .5) / .16))), y: 1.47 + .5 * (1 - ease(clamp((u - .5) / .16))), z: .778 + .8 * (1 - ease(clamp((u - .5) / .16))) } : v.face.position), v.face.visible = v.k !== 4 || u > .5;
      if (v.k === 8) { const shut = u > .57; v.body.visible = !shut; if (v.car) v.car.visible = !shut; if (v.face) v.face.visible = !shut; }
    }
    { const v = units[5], x = v.g.position.x + v.car.position.x; ray.visible = u < .7 || bad; ray.position.set(x, 1.12, -.02); ray.material.color.set(bad ? '#ff4436' : '#4fd1ff'); ray.material.opacity = .25 + Math.abs(Math.sin(t * 6)) * .35; boothLed.material.color.set(bad ? '#ff4436' : u > .78 ? '#2cf08e' : '#4fa8ff'); }
    { const k = clamp((u - .4) / .14), y = u < .4 ? 4.1 : u < .56 ? lerp(4.3, 2.75, ease(k)) : lerp(2.75, 4.1, ease(clamp((u - .56) / .12))); hook.position.set(at(1), 0, -.0); clawG.position.set(at(1), y, 0); sling.position.set(at(1), y, 0); sling.scale.y = 4.5 - y; }
    { const w = moving ? 0 : 1, a = t * .9; bot.rotation.y = Math.PI + .25 + Math.sin(a) * .75 * w; arm1.rotation.z = -.62 - Math.sin(a * 1.3) * .28 * w; arm2.rotation.z = -1.15 + Math.cos(a * 1.1) * .38 * w; hand.rotation.z = -1.1 - Math.sin(a) * .3 * w; }
    cart.position.set(0 + (moving ? go * .72 : 0), 0, .2 + (moving ? Math.sin(go / P * Math.PI) * 1.2 : 0)); load.forEach(([m, y], i) => { const k = ease(clamp((u - .06 - i * .058) / .09)); m.visible = k > 0; m.position.y = y + (1 - k) * .9; m.position.z = -(1 - k) * 1.7; });
    for (let i = 0; i < 24; i++) picks.put(i, -7.5 + (i % 12) * .84, .5 + (i * 7 % 5) * .45, (i < 12 ? -1.98 : -5.18), 1, 1, 1, 0, (Math.floor(t * .8) * 5) % 24 === i ? '#2cf08e' : '#38566e'); picks.instanceMatrix.needsUpdate = true; picks.instanceColor.needsUpdate = true;
    agvs.forEach((g, i) => { const span = 82, x = (t * 1.5 + i * 37) % span; g.position.set(i ? 66 - x : -12 + x, 0, i ? 6 : 4.4); g.rotation.y = i ? Math.PI : 0; });
    { const a = t * .16 % 2, f = a < 1 ? a : 2 - a, x = at(8) + 4.4 + f * 3.4; lift.position.set(x, 0, 4.2); lift.rotation.y = a < 1 ? 0 : Math.PI; forks.position.y = .15 + Math.sin(t * .5) * .12; driver.position.set(x - .4 * (a < 1 ? 1 : -1), .28, 4.2); driver.rotation.y = a < 1 ? 1.57 : -1.57; driver.pose(0, .2); }
    for (const c of crew) { const idle = moving || (bad && c.i !== 5); c.p.pose(0, idle ? undefined : Math.sin(t * 3.2 + c.i * 1.7)); if (c.i === 0) { const k = Math.sin(t * .55); c.p.position.set(-1.7 + k * 1.2, 0, 1.5 - Math.abs(k) * .4); } }
    { const a = t * .045 % 2, f = a < 1 ? a : 2 - a; walker.position.set(lerp(-6, 58, f), 0, 3.95); walker.rotation.y = a < 1 ? 1.57 : -1.57; walker.pose(t * 7); }
    const n = Math.floor(t * 5); if (n !== tick) { tick = n; testTex.redraw(); if (n % 5 === 0) { reportTex.redraw(); kitTex.redraw(); boardTex.redraw(); } }
  }
  bins.instanceMatrix.needsUpdate = tags.instanceMatrix.needsUpdate = true; if (bins.instanceColor) bins.instanceColor.needsUpdate = true; resize(); update(.016);
  return { update, aim, draw, resize, project, canvas, tier, post };
};
