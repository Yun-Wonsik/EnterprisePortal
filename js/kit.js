/* 3D 공용 도구: 렌더러, 조명, 재질, 모양 합치기, 사람, 카메라. 단위는 미터. */
'use strict';

const Kit = (canvas, SKY = '#dfe7e3') => {
  const T = THREE, renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .3, 260);
  scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 75, 210);

  /* ── 조명: 천장 조명이 있는 방을 환경맵으로 구워 금속과 바닥에 비치게 한다 ── */
  {
    const room = new T.Scene(), wall = new T.Mesh(new T.BoxGeometry(40, 16, 40), new T.MeshBasicMaterial({ color: '#5d6964', side: T.BackSide }));
    room.add(wall);
    for (let i = 0; i < 5; i++) {
      const lamp = new T.Mesh(new T.BoxGeometry(30, .2, 2.4), new T.MeshBasicMaterial()); lamp.material.color.setScalar(3.4);
      lamp.position.set(0, 7.6, -14 + i * 7); room.add(lamp);
    }
    for (const z of [-19.6, 19.6]) for (let i = 0; i < 4; i++) { const w = new T.Mesh(new T.BoxGeometry(5, 5, .2), new T.MeshBasicMaterial()); w.material.color.set("#dcecff").multiplyScalar(2.1); w.position.set(-13.5 + i * 9, 2.6, z); room.add(w); }
    const low = new T.Mesh(new T.BoxGeometry(40, .2, 40), new T.MeshBasicMaterial({ color: '#2f3d37' })); low.position.y = -7.8; room.add(low);
    const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(room, .03).texture; p.dispose();
  }
  const sun = new T.DirectionalLight('#fff3df', 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  /* ── 재질 ── */
  const mat = (color, roughness = .5, metalness = 0, more) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const M = {
    white: mat('#eef1ef', .38), grey: mat('#b9c2bd', .5), mid: mat('#7f8c86', .55), dark: mat('#1d2623', .45), black: mat('#0d1211', .6),
    steel: mat('#c9d0cd', .28, .85), blue: mat('#1f5fc2', .45), navy: mat('#1a2f57', .6), yellow: mat('#ffc01e', .45), orange: mat('#ee6a1c', .5), red: mat('#d8352a', .45),
    green: mat('#0f7a58', .45), belt: mat('#26302c', .8), carton: mat('#c99a63', .85), wood: mat('#b98d5c', .9), skin: mat('#e2b08c', .7), smock: mat('#dfeaf5', .8), hair: mat('#2a2320', .9), pants: mat('#25344f', .85),
    pcb: mat('#0b6a45', .4), gold: mat('#d9b45a', .3, .7), glow: new T.MeshBasicMaterial({ color: '#f7fffb' }),
    glass: new T.MeshStandardMaterial({ color: '#bfe0d6', roughness: .04, metalness: .1, transparent: true, opacity: .17, depthWrite: false }),
    beam: new T.MeshBasicMaterial({ color: '#4fa8ff', transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide })
  };

  /* ── 모양 모으기 ── */
  let bag = null;
  function put(m, geo, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
    g.translate(x, y, z); (bag.get(m) || bag.set(m, []).get(m)).push(g);
  }
  function box(m, x, y, z, w, h, d, r = 0) { // x,z는 가운데, y는 바닥
    if (!r) return put(m, new T.BoxGeometry(w, h, d), x, y + h / 2, z);
    const a = w / 2 - r, b = h / 2 - r, s = new T.Shape();
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, steps: 1 });
    g.translate(0, 0, r - d / 2); put(m, g, x, y + h / 2, z);
  }
  const cyl = (m, x, y, z, r, h, axis, n = 18, r2 = r) => put(m, new T.CylinderGeometry(r2, r, h, n), x, axis ? y : y + h / 2, z, 0, axis === 'z' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0);
  const ball = (m, x, y, z, r, n = 18) => put(m, new T.SphereGeometry(r, n, n >> 1), x, y, z);
  function group(build) {
    const before = bag, g = new T.Group(); bag = new Map(); build();
    for (const [m, list] of bag) {
      let n = 0; for (const q of list) n += q.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let at = 0;
      for (const q of list) { pos.set(q.attributes.position.array, at); nor.set(q.attributes.normal.array, at); at += q.attributes.position.array.length; q.dispose(); }
      const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      const mesh = new T.Mesh(out, m), solid = m !== M.glass && m !== M.glow && m !== M.beam; mesh.castShadow = solid; mesh.receiveShadow = solid; if (!solid) mesh.renderOrder = 2; g.add(mesh);
    }
    bag = before; return g;
  }
  const add = (g, x = 0, y = 0, z = 0, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
  const o = new T.Object3D(), tint = new T.Color();
  function instances(geo, m, n) {
    const i = new T.InstancedMesh(geo, m, n); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; scene.add(i);
    i.put = (k, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, c) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); i.setMatrixAt(k, o.matrix); if (c) i.setColorAt(k, tint.set(c)); };
    return i;
  }
  function picture(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.redraw = () => { draw(g, w, h); t.needsUpdate = true; }; return t;
  }
  const FONT = 'Pretendard, "Malgun Gothic", sans-serif';
  function screen(tex, w, h, x, y, z, ry = 0, rx = 0) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); scene.add(m); return m;
  }
  /* ── 사람 ── */
  function person(cap = M.blue, coat = M.smock) { // 팔꿈치와 무릎이 굽는다. 발바닥이 y=0
    const g = new T.Group(), tube = (m, r1, r2, h, x, y, z) => put(m, new T.CapsuleGeometry(r1, h, 4, 12).scale(1, 1, r2 / r1), x, y, z), pants = coat === M.smock ? M.navy : M.pants;
    const limb = (hip, knee, up, low) => { const a = group(up), b = group(low); b.position.y = knee; a.add(b); a.position.set(...hip); a.low = b; return a; };
    const leg = s => limb([s * .098, .86, 0], -.4, () => { put(pants, new T.CylinderGeometry(.098, .076, .42, 14), 0, -.19, 0); ball(pants, 0, -.4, 0, .076, 12); }, () => { put(pants, new T.CylinderGeometry(.075, .062, .36, 14), 0, -.18, 0); box(M.black, 0, -.46, .045, .112, .1, .275, .04); });
    const arm = s => limb([s * .225, 1.395, 0], -.27, () => { ball(coat, 0, 0, 0, .072, 14); put(coat, new T.CylinderGeometry(.068, .054, .27, 12), 0, -.135, 0); ball(coat, 0, -.27, 0, .054, 10); }, () => { put(coat, new T.CylinderGeometry(.053, .043, .21, 12), 0, -.105, 0); cyl(M.white, 0, -.225, 0, .04, .025, 0, 12); tube(M.skin, .036, .024, .06, 0, -.275, .006); put(M.skin, new T.CapsuleGeometry(.013, .035, 3, 6), -s * .036, -.255, .018, 0, 0, s * .4); });
    const line = [[0, .8], [.15, .81], [.163, .9], [.15, 1.03], [.172, 1.18], [.196, 1.32], [.188, 1.4], [.13, 1.455], [.062, 1.475], [0, 1.476]].map(p => new T.Vector2(...p));
    const body = group(() => {
      put(coat, new T.LatheGeometry(line, 28).scale(1, 1, .66), 0, 0, 0); put(pants, new T.SphereGeometry(.158, 20, 12).scale(1, .62, .68), 0, .83, 0); put(M.dark, new T.CylinderGeometry(.16, .164, .035, 28).scale(1, 1, .68), 0, .915, 0); box(M.gold, 0, .9, .108, .035, .03, .01);
      put(M.white, new T.TorusGeometry(.064, .014, 8, 20), 0, 1.472, 0, 0, Math.PI / 2); box(M.white, .085, 1.27, .118, .075, .05, .006, .002); cyl(M.skin, 0, 1.45, 0, .05, .12, 0, 14);
      put(M.skin, new T.SphereGeometry(.108, 22, 16).scale(.92, 1.16, 1), 0, 1.655, .008); for (const s of [-1, 1]) { ball(M.skin, s * .1, 1.645, 0, .021, 8); ball(M.black, s * .037, 1.665, .107, .0105, 8); box(M.hair, s * .037, 1.688, .106, .034, .007, .008); } put(M.skin, new T.SphereGeometry(.017, 8, 6).scale(.8, 1.2, 1), 0, 1.64, .116);
      put(M.hair, new T.SphereGeometry(.112, 20, 10, Math.PI, Math.PI, .9, 1.05).scale(.95, 1.1, 1), 0, 1.66, -.004); put(cap, new T.SphereGeometry(.122, 24, 10, 0, 6.2832, 0, 1.5), 0, 1.7, 0); put(cap, new T.CylinderGeometry(.123, .125, .024, 24), 0, 1.703, 0); put(cap, new T.CylinderGeometry(.105, .108, .014, 20, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, .95), 0, 1.7, .085);
    });
    const l = leg(-1), r = leg(1), a = arm(-1), b = arm(1); g.add(body, l, r, a, b); scene.add(g);
    g.pose = (walk, reach) => {
      const s = Math.sin(walk), c = Math.cos(walk), go = walk ? 1 : 0; l.rotation.x = -s * .5 * go; r.rotation.x = s * .5 * go; l.low.rotation.x = go * Math.max(0, c) * .75; r.low.rotation.x = go * Math.max(0, -c) * .75; body.position.y = go * Math.abs(c) * .018;
      if (reach === undefined) { a.rotation.set(s * .45 * go, 0, -.07); b.rotation.set(-s * .45 * go, 0, .07); a.low.rotation.x = b.low.rotation.x = -.22 - go * .3; body.rotation.x = 0; }
      else { a.rotation.set(-.5 - reach * .16, 0, .1); b.rotation.set(-.5 + reach * .16, 0, -.1); a.low.rotation.x = -1.0 - reach * .28; b.low.rotation.x = -1.0 + reach * .28; body.rotation.x = .05; }
    };
    g.pose(0); return g;
  }
  const post = Post(renderer, scene, camera), lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);

  /* ── 카메라 ── */
  const eye = new T.Vector3(), look = new T.Vector3(), v3 = new T.Vector3(); let W = 1, H = 1, shift = [0, 0], dpr = Math.min(1.75, devicePixelRatio || 1), tier = innerWidth < 860 ? 2 : 3, frames = 0, spent = 0, count = 0, was = null, fixed = false;
  function aim(p, q, fov, sx, sy) {
    eye.set(...p); look.set(...q); camera.position.copy(eye); camera.fov = fov; camera.lookAt(look); shift = [sx, sy]; camera.setViewOffset(W, H, -sx * W, -sy * H, W, H); camera.updateProjectionMatrix();
    const far = eye.distanceTo(look), size = Math.max(9, Math.min(52, far * .62)), c = sun.shadow.camera; sun.target.position.copy(look); sun.position.set(look.x - 22, 46, look.z + 24);
    if (Math.abs(c.right - size) > .5) { c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 130; c.updateProjectionMatrix(); }
  }
  function resize() { const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); camera.aspect = W / H; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); post.size(W * dpr, H * dpr); }
  function draw(ms) {
    renderer.shadowMap.needsUpdate = frames++ % 2 === 0; post.draw(tier, look);
    if (!fixed && ms < 200 && frames > 30) { spent += ms; if (++count === 45) { const avg = spent / 45; spent = count = 0; const back = was && avg > was[1] * .88; if (back) { dpr = was[0]; fixed = true; resize(); } else if (avg > 27 && tier > 1) tier--; else if (avg > 27 && dpr > .75) { was = [dpr, avg]; dpr = Math.max(.75, dpr * .8); resize(); } else was = null; } } // 느린 PC에서는 해상도를 낮추고, 낮춰도 빨라지지 않으면 되돌린다
  }
  function project(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; }
  return { T, scene, renderer, M, mat, put, box, cyl, ball, group, add, o, tint, instances, picture, screen, FONT, person, lerp, ease, aim, resize, draw, project, gloss: post.gloss, canvas, post, tier: v => v === undefined ? tier : (tier = v, fixed = true) };
};
