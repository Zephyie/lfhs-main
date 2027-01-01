/* LFHS Hall Runner: first-person 3D view. Draws the same game state; 2D is untouched. */
(() => {
  const URL3 = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  const $ = id => document.getElementById(id), U = 1.95, K = U / TILE, touch = matchMedia('(pointer:coarse)').matches;
  let T, R, scene, cam, sun, hemi, mats, on = false, yaw = -Math.PI / 2, pitch = 0, eye = 1.6, lean = 0, leanTo = 0, sense = false, dive = 1, frameN = 0, stepT = 0, beacon, fans = [];
  const people = new Map(), pref = (k, d) => { try { return +localStorage.getItem(k) || d; } catch (e) { return d; } };
  let fov = pref('lfhs_fov', 72), sens = pref('lfhs_sens', 1);

  /* ---------- textures drawn in code ---------- */
  const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(7);
  function tex(draw, w = 512, h = 512, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); }
    return t;
  }
  const fill = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const grain = (x, w, h, n, cols, s = 3) => { for (let i = 0; i < n; i++) fill(x, cols[i % cols.length], rnd() * w, rnd() * h, 1 + rnd() * s, 1 + rnd() * s); };
  const soft = ['rgba(255,255,255,.07)', 'rgba(0,0,0,.09)'];
  const M = (map, rough = 0.9, extra) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: rough, ...extra });
  const C = (color, rough = 0.8, extra) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const ground = (base, grout, n, cols) => tex((x, w, h) => { fill(x, base, 0, 0, w, h); grain(x, w, h, n * 4, cols, 5); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, cols[i % cols.length]); g.addColorStop(1, 'transparent'); x.save(); x.translate(rnd() * w, rnd() * h); x.fillStyle = g; x.globalAlpha = 0.35; x.fillRect(-60, -60, 120, 120); x.restore(); } if (grout) { fill(x, grout, 0, 0, w, 3); fill(x, grout, 0, 0, 3, h); } });
  const plaster = win => tex((x) => { const w = 256, h = 256; x.scale(2, 2);
    fill(x, '#e9dfc4', 0, 0, w, h); grain(x, w, h, 2600, soft); fill(x, '#1d6373', 0, h * 0.68, w, h * 0.32); fill(x, '#f2b33d', 0, h * 0.66, w, 6);
    for (let i = 0; i < 60; i++) fill(x, 'rgba(90,60,30,.12)', rnd() * w, h - rnd() * 22, 2, 22);
    if (!win) return;
    fill(x, '#4a2c18', 50, 45, 156, 120); fill(x, '#8ec9ee', 62, 56, 132, 98);
    for (let i = 0; i < 6; i++) fill(x, '#2b2b2b', 74 + i * 22, 56, 4, 98);
    fill(x, '#2f6b4f', 26, 45, 24, 120); fill(x, '#2f6b4f', 206, 45, 24, 120); fill(x, '#d9cfb4', 44, 165, 168, 9);
  });
  const wood = c => tex((x, w, h) => { x.strokeStyle = 'rgba(40,20,5,.25)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 90, 2 + rnd() * 8, 0, 0, 7); x.stroke(); } fill(x, c, 0, 0, w, h); for (let i = 0; i < 90; i++) fill(x, soft[i % 2], 0, rnd() * h, w, 1 + rnd() * 3); });
  function board() {
    return tex((x, w, h) => {
      fill(x, '#6b4226', 0, 0, w, h); fill(x, '#173d2c', 14, 14, w - 28, h - 28); grain(x, w, h, 500, ['rgba(255,255,255,.08)']);
      x.fillStyle = '#eef2e6'; x.font = '34px sans-serif'; x.fillText('ഇന്നത്തെ പാഠം', 34, 66); x.font = '24px sans-serif'; x.fillText('a² + b² = c²', 40, 118); x.fillText('ശാന്തത പാലിക്കുക', 250, 150);
    }, 512, 192);
  }

  /* ---------- world from the 2D tile map ---------- */
  const dummy = () => new T.Object3D();
  function inst(geo, mat, list, shadow = true) {
    if (!list.length) return;
    const m = new T.InstancedMesh(geo, mat, list.length), d = dummy();
    list.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.rotation.set(p[3] || 0, p[4] || 0, p[5] || 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  function build() {
    const L = {}, add = (k, ...p) => (L[k] ||= []).push(p), at = (r, c) => mapData[r]?.[c] ?? 1;
    for (let r = 0; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) {
      const t = mapData[r][c], x = (c + 0.5) * U, z = (r + 0.5) * U;
      if (t === 1) {
        const open = [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => at(r + a, c + b) !== 1);
        add(open && (r * 7 + c) % 4 === 0 ? 'win' : 'wall', x, 1.6, z); add('cap', x, 3.29, z); continue;
      }
      const inside = t === 2 || ((t === 6 || t === 7) && [at(r - 1, c), at(r + 1, c), at(r, c - 1), at(r, c + 1)].includes(2));
      add(inside ? 'cls' : t === 3 || t === 9 || t === 10 ? 'grass' : t === 4 ? 'sand' : t === 11 ? 'brick' : 'oxide', x, 0, z);
      if (inside) { add('ceil', x, 3.2, z, Math.PI / 2); if (c % 3 === 0) add('beam', x, 3.08, z); if (r % 3 === 1 && c % 3 === 1) fan(x, z); }
      if (t === 2 && at(r - 1, c) === 1 && at(r - 1, c - 1) === 1 && at(r - 1, c + 1) === 1 && at(r, c - 1) === 2 && at(r, c + 1) === 2 && c % 4 === 1) add('board', x, 1.75, r * U + 0.02);
      if (t === 8) add('lintel', x, 2.8, z);
      if (t === 6) { add('top', x, 0.78, z - 0.15); add('seat', x, 0.45, z + 0.45); add('leg', x - 0.55, 0.39, z - 0.15); add('leg', x + 0.55, 0.39, z - 0.15); add('book', x - 0.2, 0.84, z - 0.15, 0, c); }
      if (t === 7) { add('almirah', x, 1.2, z); add('handle', x + 0.05, 1.25, z + 0.47); add('handle', x - 0.05, 1.25, z + 0.47); }
      if (t === 5) { add('steel', x, 0.6, z); add('tank', x, 1.5, z); }
      if (t === 9) { add('trunk', x, 2.1, z); for (let i = 0; i < 7; i++) { const a = i * 0.9; add('leaf', x + Math.cos(a) * 0.8, 4.1, z + Math.sin(a) * 0.8, 0, -a, -1.8); } add('nut', x, 4, z + 0.2); }
      if (t === 12) { add('plinth', x, 0.3, z); add('pole', x, 2.8, z); add('flag', x + 0.45, 4.9, z); }
      if (t === 10) add('post', x, 1.1, z);
      if (t === 3) for (let i = 0; i < 8; i++) add('tuft', x + (rnd() - 0.5) * U, 0.09, z + (rnd() - 0.5) * U);
    }
    const flat = new T.PlaneGeometry(U, U).rotateX(-Math.PI / 2), wm = M(plaster(false));
    const floors = {
      oxide: M(ground('#8d3b2b', '#6e2c20', 1800, soft), 0.32), cls: M(ground('#c9bd9f', '#9d937c', 1400, soft), 0.55),
      grass: M(ground('#47793a', 0, 3000, ['#5b9145', '#376430', '#6c9c4c']), 1), sand: M(ground('#c2a878', 0, 3000, soft), 1),
      brick: M(tex((x) => { const w = 256, h = 256; x.scale(2, 2); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) fill(x, j % 4 < 2 ? '#99493a' : '#77756f', i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); grain(x, w, h, 900, soft); }), 0.85)
    };
    for (const k in floors) inst(flat, floors[k], L[k] || [], false);
    inst(box(U, 3.2, U), wm, L.wall || []); inst(box(U, 3.2, U), M(plaster(true)), L.win || []);
    inst(box(U + 0.14, 0.18, U + 0.14), M(tex((x) => { const w = 256, h = 256; x.scale(2, 2); fill(x, '#8a3d29', 0, 0, w, h); for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#b5573c' : '#a44c33'; x.beginPath(); x.ellipse(i * 32 + 16 + (j % 2) * 16, j * 44 + 22, 15, 24, 0, 0, 7); x.fill(); } })), L.cap || []);
    inst(new T.PlaneGeometry(U, U), C('#ece6d6', 1, { emissive: '#3a372f' }), L.ceil || [], false);
    const dark = M(wood('#5a3920'), 0.6), desk = M(wood('#96622f'), 0.45), steel = C('#aeb6bd', 0.25, { metalness: 0.8 });
    inst(box(0.14, 0.2, U), dark, L.beam || [], false); inst(box(U, 0.8, U), dark, L.lintel || []);
    inst(box(1.25, 0.08, 0.6), desk, L.top || []); inst(box(1.25, 0.07, 0.34), desk, L.seat || []); inst(box(0.07, 0.78, 0.5), dark, L.leg || []);
    inst(box(0.28, 0.05, 0.36), C('#2f5d9b'), L.book || []);
    inst(box(1.3, 2.4, 0.9), M(wood('#6d4a2c'), 0.5), L.almirah || []); inst(box(0.03, 0.3, 0.03), steel, L.handle || []);
    inst(box(0.8, 1.2, 0.55), steel, L.steel || []); inst(new T.CylinderGeometry(0.28, 0.28, 0.6, 16), C('#2b86c9', 0.2), L.tank || []);
    inst(new T.CylinderGeometry(0.12, 0.2, 4.2, 8), M(wood('#8b7355')), L.trunk || []); inst(new T.ConeGeometry(0.28, 2, 4).scale(1, 1, 0.2), C('#2f7d32', 0.7), L.leaf || []); inst(new T.SphereGeometry(0.2, 8, 6), C('#6b7f2a'), L.nut || []);
    inst(box(1, 0.6, 1), wm, L.plinth || []); inst(new T.CylinderGeometry(0.04, 0.06, 5, 8), steel, L.pole || []); inst(box(0.9, 0.55, 0.03), C('#f2b33d'), L.flag || []);
    inst(box(0.1, 2.2, 0.1), C('#eeeeee'), L.post || []); inst(new T.ConeGeometry(0.05, 0.22, 4), C('#5f9a48'), L.tuft || [], false);
    inst(new T.PlaneGeometry(3.6, 1.35), M(board(), 0.7), L.board || [], false);
    details(at);
    const land = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), C('#5d7a46', 1)); land.position.y = -0.03; scene.add(land);
    beacon = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 9, 20, 1, true), new T.MeshBasicMaterial({ color: '#ffd447', transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide })); scene.add(beacon);
  }
  /* ---------- architecture and small details ---------- */
  function details(at) {
    const L = {}, add = (k, ...p) => (L[k] ||= []).push(p), dirs = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]];
    const open = t => t === 3 || t === 4 || t === 11;
    for (let r = 0; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) {
      const t = mapData[r][c], x = (c + 0.5) * U, z = (r + 0.5) * U; if (t === 1) continue;
      dirs.forEach(([dc, dr, ry]) => {
        const n = at(r + dr, c + dc), ex = x + dc * U / 2, ez = z + dr * U / 2;
        if (n === 1) { add('ao', ex - dc * 0.3, 0.012, ez - dr * 0.3, 0, ry); add('skirt', ex - dc * 0.03, 0.09, ez - dr * 0.03, 0, ry); add('cornice', ex - dc * 0.05, 3.1, ez - dr * 0.05, 0, ry); if (t === 0) add('eave', ex - dc * 0.45, 3.02, ez - dr * 0.45, 0, ry); }
        if (t === 0 && open(n)) { add('step', ex, 0.04, ez, 0, ry); if ((r + c) % 3 === 0) { add('pillar', ex, 1.6, ez); add('foot', ex, 0.15, ez); add('capital', ex, 3.15, ez); } add('lintelR', ex, 3.3, ez, 0, ry); }
      });
      if (t === 8) { const ry = at(r, c - 1) === 1 ? 0 : Math.PI / 2, ox = ry ? 0 : U / 2 - 0.07, oz = ry ? U / 2 - 0.07 : 0; [-1, 1].forEach(k => add('jamb', x + ox * k, 1.2, z + oz * k)); add('leaf', x - ox * 0.92 + (ry ? 0.45 : 0), 1.2, z - oz * 0.92 + (ry ? 0 : 0.45), 0, ry + Math.PI / 2); }
    }
    const teak = C('#5a3218', 0.55), lime = C('#efe6cf', 0.9), stone = C('#8f8578', 0.95);
    const g = document.createElement('canvas'); g.width = 4; g.height = 64; const x2 = g.getContext('2d'), gr = x2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 4, 64);
    inst(new T.PlaneGeometry(U, 0.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(g), transparent: true, depthWrite: false }), L.ao || [], false);
    inst(box(U, 0.18, 0.06), teak, L.skirt || [], false); inst(box(U, 0.16, 0.1), lime, L.cornice || [], false);
    const tiles = tex(x => { for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { x.fillStyle = ['#a8472f', '#b95a3c', '#96402b'][(i * 7 + j) % 3]; x.beginPath(); x.ellipse(i * 64 + (j % 2) * 32, j * 64 + 30, 30, 42, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; x.stroke(); } });
    inst(box(U, 0.07, 0.95).rotateX(0.38), M(tiles, 0.8), L.eave || []);
    inst(box(U, 0.08, 0.3), stone, L.step || [], false); inst(new T.CylinderGeometry(0.13, 0.16, 3.1, 14), lime, L.pillar || []); inst(box(0.42, 0.3, 0.42), C('#1d6373'), L.foot || []); inst(box(0.45, 0.14, 0.45), lime, L.capital || []); inst(box(U, 0.22, 0.24), teak, L.lintelR || []);
    inst(box(0.14, 2.4, 0.2), teak, L.jamb || []); inst(box(0.9, 2.35, 0.06), M(wood('#2f6b4f'), 0.5), L.leaf || []);
    const sign = (text, x, y, z, w = 2.2, bg = '#1f3d34') => { const t = tex(q => { q.fillStyle = bg; q.fillRect(0, 0, 512, 96); q.strokeStyle = '#f2b33d'; q.lineWidth = 8; q.strokeRect(4, 4, 504, 88); q.fillStyle = '#f6f0dc'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 44px sans-serif'; q.fillText(text, 256, 50, 480); }, 512, 96); const m = new T.Mesh(box(w, w * 0.19, 0.06), [teak, teak, teak, teak, M(t, 0.6), M(t, 0.6)]); m.position.set(x, y, z); scene.add(m); return m; };
    const P = (px, py) => [px / TILE * U, py / TILE * U];
    [['CLASS 10A', 4.5, 1.9], ['HM OFFICE', 11, 1.9], ['MAIN FOYER', 17.5, 1.9], ['STAFF ROOM', 24, 1.9], ['CLASS 10B', 31, 1.9], ['WATER PURIFIER', 12.5, 6.7], ['BRASS BELL', 22.5, 6.7], ['CLASS 9A', 4, 9.9], ['CLASS 8A', 4, 14.9], ['CANTEEN', 4, 19.9], ['PICTOBLOX IT LAB', 32, 9.9], ['SCERT LIBRARY', 32, 14.9], ['CLASS 9B', 32, 19.9], ['CLASS 8B', 32, 24.7], ['MAIN GATE', 21, 27.6]].forEach(([n, a, b]) => sign(n, a * U, 2.65, b * U));
    sign('LITTLE FLOWER HIGH SCHOOL • PANAYIKULAM', 17.5 * U, 3.5, 6.9 * U, 7, '#9c4a32');
    // basketball court and hoops
    const line = new T.MeshBasicMaterial({ color: '#f6f0dc' }), mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m; };
    const [cx, cz] = [18 * U, 17 * U];
    mesh(new T.RingGeometry(1.5, 1.6, 40).rotateX(-Math.PI / 2), line, cx, 0.02, cz);
    [-4.5, 4.5].forEach(d => { mesh(box(0.08, 0.01, 6), line, cx + d, 0.02, cz); mesh(box(0.12, 3, 0.12), teak, cx + d * 1.15, 1.5, cz); mesh(box(0.08, 0.7, 1.1), lime, cx + d * 1.1, 3.1, cz); mesh(new T.TorusGeometry(0.23, 0.025, 8, 24).rotateX(Math.PI / 2), C('#e4572e'), cx + d * 1.04, 2.9, cz); });
    [-3, 3].forEach(d => mesh(box(9, 0.01, 0.08), line, cx, 0.02, cz + d));
    // sky dome, sunbeams from windows, floating dust
    const dome = mesh(new T.SphereGeometry(150, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, transparent: true, depthWrite: false, map: tex(q => { const s = q.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, 'rgba(40,110,200,.75)'); s.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = s; q.fillRect(0, 0, 512, 512); q.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 90; i++) { q.beginPath(); q.ellipse(rnd() * 512, 130 + rnd() * 90, 8 + rnd() * 30, 3 + rnd() * 8, 0, 0, 7); q.fill(); } }) }), MAP_COLS * U / 2, 0, MAP_ROWS * U / 2);
    dome.castShadow = false;
    const beam = new T.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), bl = [];
    for (let r = 1; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) if (mapData[r - 1][c] === 1 && mapData[r][c] === 2 && c % 3 === 1) bl.push([(c + 0.5) * U, 1.4, r * U + 0.8, -0.55]);
    inst(new T.PlaneGeometry(0.9, 2.9), beam, bl, false);
    const pts = new Float32Array(900); for (let i = 0; i < 900; i += 3) { pts[i] = rnd() * 14 - 7; pts[i + 1] = rnd() * 3; pts[i + 2] = rnd() * 14 - 7; }
    motes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pts, 3)), new T.PointsMaterial({ color: '#fff0c8', size: 0.018, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(motes);
    hands();
  }

  /* ---------- first-person hands, props and effects ---------- */
  let motes, rig, arm = [], props = {}, act = '', actT = 0, shake = 0, walkT = 0, speed = 0, bits = [], veil;
  const play = (name, secs) => { act = name; actT = secs; };
  function hands() {
    rig = new T.Group(); cam.add(rig); scene.add(cam);
    const skin = C('#b47a55', 0.7), sleeve = C('#f1f5f9', 0.85), cuff = C('#2563eb');
    arm = [-1, 1].map(k => { const a = new T.Group(), add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); a.add(o); return o; };
      add(new T.CapsuleGeometry(0.045, 0.24, 4, 10).rotateX(Math.PI / 2), sleeve, 0, 0, 0.17); add(new T.CylinderGeometry(0.048, 0.048, 0.035, 12).rotateX(Math.PI / 2), cuff, 0, 0, 0.02);
      add(box(0.075, 0.035, 0.1), skin, 0, 0, -0.05); for (let i = 0; i < 4; i++) add(new T.CapsuleGeometry(0.009, 0.045, 3, 6).rotateX(Math.PI / 2), skin, -0.027 + i * 0.018, 0, -0.125); add(new T.CapsuleGeometry(0.011, 0.035, 3, 6).rotateX(1.2), skin, -k * 0.047, 0, -0.06);
      rig.add(a); return a; });
    const prop = (key, geo, color) => { const m = new T.Mesh(geo, C(color, 0.5)); m.visible = false; arm[1].add(m); m.position.set(0, 0.05, -0.1); props[key] = m; };
    prop('purifier', new T.CylinderGeometry(0.035, 0.035, 0.17, 12), '#38bdf8'); prop('snack', new T.TorusGeometry(0.035, 0.022, 8, 16), '#a5611f'); prop('whisper', box(0.09, 0.008, 0.06), '#fdfbf0'); prop('library', box(0.12, 0.16, 0.035), '#8b1e3f'); prop('rope', new T.CylinderGeometry(0.012, 0.012, 0.8, 8), '#c9a86a'); prop('cloth', box(0.12, 0.02, 0.1), '#e8e2cf'); prop('swipe', box(0.055, 0.008, 0.09), '#f2b33d'); prop('balance', box(0.28, 0.015, 0.18), '#aeb6bd'); prop('chalk', new T.CylinderGeometry(0.01, 0.01, 0.08, 8), '#ffffff');
    veil = document.createElement('div'); veil.id = 'veil3d'; document.body.appendChild(veil);
  }
  function burst(colors, n = 26) {
    const d = new T.Vector3(); cam.getWorldDirection(d);
    for (let i = 0; i < n; i++) { const m = new T.Mesh(box(0.035, 0.035, 0.008), new T.MeshBasicMaterial({ color: colors[i % colors.length] })); m.position.copy(cam.position).addScaledVector(d, 1.1); m.position.y -= 0.2; scene.add(m); bits.push({ m, t: 1.1, v: [rnd() * 2 - 1, rnd() * 2, rnd() * 2 - 1] }); }
  }
  const PROP = { rhythm: 'rope', flag: 'rope', chalk_sweep: 'cloth', code: 'swipe', stash: 'library', throw: 'chalk' };
  function animate(g, dt) {
    const p = g.player, now = performance.now() / 1000, step = g.getActiveStep();
    actT -= dt; if (actT <= 0) act = '';
    const task = g.mini?.type || (g.taskProgress > 0 ? step?.mode : ''), mode = act || task || (p.isHidden ? 'hide' : p.forcedSitTimer > 0 ? 'sit' : speed > 3.4 ? 'sprint' : speed > 0.3 ? (p.isSneaking ? 'sneak' : 'walk') : p.isSneaking ? 'sneak' : 'idle');
    walkT += dt * speed * 3.2;
    const w = Math.sin(walkT), f = Math.sin(now * 9), slow = Math.sin(now * 2), u = 1 - Math.max(0, actT);
    arm.forEach((a, i) => {
      const k = i ? 1 : -1;
      let x = k * 0.27, y = -0.29 + slow * 0.006, z = -0.55, rx = 0.15, ry = k * 0.12, rz = 0;
      if (mode === 'walk') { y += Math.abs(w) * 0.025; z += w * k * 0.07; }
      else if (mode === 'sprint') { y += w * k * 0.1; z += w * k * 0.14; rx = 0.7; }
      else if (mode === 'sneak') { x = k * 0.33; y = -0.22 + w * k * 0.012; rx = -0.15; rz = k * 0.6; }
      else if (mode === 'hide') { x = k * 0.16; y = -0.3; z = -0.5; rx = 0.5; }
      else if (mode === 'sit') { x = k * 0.17; y = -0.3; rx = -0.1; if (i) x += Math.sin(now * 7) * 0.025; }
      else if (mode === 'purifier') { x = k * 0.09; y = -0.2; if (i) { rz = -0.9 - slow * 0.08; y += 0.04; } }
      else if (mode === 'snack') { if (i) { z = -0.55 + Math.abs(f) * 0.12; y = -0.2; x = 0.08; } }
      else if (mode === 'whisper') { if (i) { x = 0.1 - Math.max(0, f) * 0.1; z = -0.5 - Math.max(0, f) * 0.15; ry = 0.5 * f; y = -0.2; } else { x = -0.1; y = -0.1; rz = -1.2; } }
      else if (mode === 'library' || mode === 'stash') { x = k * 0.12; y = -0.18 + (i ? f * 0.04 : 0); if (!i) x += slow * 0.08; rx = 0.4; }
      else if (mode === 'cycle' || mode === 'mash') { y = -0.24 + Math.sin(now * 12 + i * Math.PI) * 0.07; z += Math.cos(now * 12 + i * Math.PI) * 0.07; }
      else if (mode === 'rhythm' || mode === 'flag') { x = k * 0.05; y = -0.08 + Math.sin(now * 5 + i * Math.PI) * 0.16; rx = 0.8; }
      else if (mode === 'chalk_sweep') { if (i) { x = Math.sin(now * 7) * 0.2; y = -0.14 + Math.cos(now * 14) * 0.03; rx = 0.5; } }
      else if (mode === 'code' || mode === 'swipe') { if (i) { x = 0.07 + Math.sin(now * 4) * 0.09; y = -0.17; z = -0.55; } }
      else if (mode === 'balance' || mode === 'desk_return') { x = k * 0.14; y = -0.24; rz = Math.sin(now * 3) * 0.2; }
      else if (mode === 'throw') { if (i) { z = u < 0.75 ? -0.2 : -0.7; y = u < 0.75 ? 0.02 : -0.2; rx = u < 0.75 ? 1 : -0.4; } }
      else if (mode === 'excuse') { if (i) { x = 0.22; y = 0.04 + f * 0.01; rx = 1.4; } }
      else if (mode === 'caught') { x = k * 0.24; y = -0.02 + f * 0.012; rx = 1.35; }
      else if (mode === 'done') { if (i) { x = 0.15; y = -0.12 + Math.sin(u * 20) * 0.02; rx = 1.2; rz = -0.4; } }
      else if (task) { x = k * 0.12; y = -0.2 + f * 0.02 * k; }
      const e = Math.min(1, dt * 14);
      a.position.x += (x - a.position.x) * e; a.position.y += (y - a.position.y) * e; a.position.z += (z - a.position.z) * e;
      a.rotation.set(rx, ry, rz);
    });
    for (const key in props) props[key].visible = key === (PROP[mode] || mode);
    veil.className = on ? (act === 'caught' ? 'red' : '') : '';
    motes.position.set(cam.position.x, 0, cam.position.z); motes.rotation.y = now * 0.02;
    bits = bits.filter(b => { if (b.ring) { b.t -= dt; b.m.scale.multiplyScalar(1 + dt * 7); b.m.material.opacity = Math.max(0, b.t * 1.6); if (b.t > 0) return true; scene.remove(b.m); b.m.geometry?.dispose?.(); b.m.material?.dispose?.(); return false; } b.t -= dt; b.v[1] -= 3 * dt; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += b.v[2] * dt; b.m.rotation.x += dt * 7; if (b.t > 0) return true; scene.remove(b.m); b.m.geometry?.dispose?.(); b.m.material?.dispose?.(); return false; });
  }

  function fan(x, z) {
    const g = new T.Group(), m = C('#e8e4da', 0.4);
    for (let i = 0; i < 3; i++) { const b = new T.Mesh(box(0.75, 0.02, 0.16), m), a = i * 2.094; b.position.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45); b.rotation.y = a; g.add(b); }
    g.add(new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.12, 12), m)); g.position.set(x, 2.85, z); scene.add(g); fans.push(g);
  }

  /* ---------- people ---------- */
  function label(text, color = '#fff', bg = 'rgba(10,20,30,.65)') {
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '600 34px sans-serif';
    c.width = Math.min(760, x.measureText(text).width + 30); c.height = 50; x.font = '600 34px sans-serif'; x.fillStyle = bg; x.fillRect(0, 0, c.width, 50); x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 15, 27);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true })); s.scale.set(c.width / 260, 50 / 260, 1); return s;
  }
  function face(skin, hair, glasses, man) {
    return tex(x => { x.fillStyle = skin; x.fillRect(0, 0, 512, 256); const c = 128, dot = (a, b, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); };
      for (const k of [-1, 1]) { dot(c + k * 25, 122, 13, 8, '#fff'); dot(c + k * 24, 123, 6, 7, '#2a150a'); dot(c + k * 22, 120, 2, 2, '#fff'); x.strokeStyle = hair; x.lineWidth = 5; x.beginPath(); x.arc(c + k * 25, 122, 18, 4.1, 5.3); x.stroke(); dot(c + k * 38, 145, 11, 7, 'rgba(190,70,60,.22)'); if (glasses) { x.strokeStyle = '#222'; x.lineWidth = 3; x.strokeRect(c + k * 25 - 18, 110, 36, 25); } }
      dot(c, 141, 6, 4, 'rgba(90,40,20,.35)'); x.strokeStyle = '#8a3b35'; x.lineWidth = 6; x.beginPath(); x.arc(c, 148, 17, 0.6, 2.5); x.stroke(); if (man) { x.strokeStyle = hair; x.lineWidth = 7; x.beginPath(); x.arc(c, 170, 19, 4.1, 5.3); x.stroke(); } }, 512, 256);
  }
  function person(e, teacher) {
    const g = new T.Group(), man = teacher && / sir/i.test(e.name), woman = teacher && !man, n = [...(e.name || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0), girl = !teacher && /a$|i$/i.test(e.name || '');
    const tone = ['#b9825a', '#a86f4a', '#c48f68'][n % 3], hairC = e.hairColor || '#17100c', col = e.shirtColor || '#eef2f7', accent = e.trimColor || '#2563eb';
    const cloth = c => M(tex((x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { x.fillStyle = i % 8 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; x.fillRect(i, 0, 1, h); x.fillRect(0, i, w, 1); } }, 128, 128), 0.85);
    const skin = C(tone, 0.6), hair = C(hairC, 0.45), shirt = cloth(col), pants = cloth('#27344f'), shoe = C('#14100e', 0.3), trim = cloth(accent), gold = C('#d8a93a', 0.3, { metalness: 0.8 });
    const add = (geo, mat, x, y, z, p = g) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
    const joint = (p, x, y, z = 0) => { const j = new T.Group(); j.position.set(x, y, z); p.add(j); return j; };
    const bone = (p, r1, r2, len, mat) => add(new T.CylinderGeometry(r1, r2, len, 14), mat, 0, -len / 2, 0, p), ball = (p, r, mat, x = 0, y = 0, z = 0) => add(new T.SphereGeometry(r, 16, 12), mat, x, y, z, p);
    const lathe = (pts, mat, p, y = 0) => { const m = add(new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])), 24), mat, 0, y, 0, p); m.scale.z = 0.68; return m; };
    const hips = joint(g, 0, 0.86), spine = joint(hips, 0, 0), knees = [], elbows = [];
    const legs = [-1, 1].map(k => { const h = joint(hips, k * 0.095, 0); bone(h, 0.082, 0.06, 0.42, pants); const kn = joint(h, 0, -0.42); ball(kn, 0.06, pants); bone(kn, 0.058, 0.045, 0.4, pants); add(new T.CapsuleGeometry(0.052, 0.12, 4, 10).rotateX(Math.PI / 2), shoe, 0, -0.41, 0.05, kn); knees.push(kn); return h; });
    lathe([[0.01, -0.03], [0.17, 0], [0.145, 0.16], [0.185, 0.38], [0.2, 0.47], [0.1, 0.55], [0.055, 0.58]], shirt, spine);
    if (woman) { lathe([[0.29, -0.8], [0.24, -0.5], [0.19, -0.1], [0.17, 0.08]], trim, hips); lathe([[0.295, -0.8], [0.29, -0.73]], gold, hips);
      const pallu = add(box(0.15, 0.72, 0.035), trim, 0, 0.27, 0.14, spine); pallu.rotation.z = -0.62; add(box(0.02, 0.72, 0.04), gold, 0.07, 0.25, 0.142, spine).rotation.z = -0.62; add(box(0.2, 0.55, 0.035), trim, -0.14, 0.2, -0.14, spine);
      add(new T.TorusGeometry(0.07, 0.008, 6, 24).rotateX(1.25), gold, 0, 0.55, 0.01, spine); }
    else { add(new T.TorusGeometry(0.152, 0.022, 8, 24).rotateX(Math.PI / 2), shoe, 0, 0.02, 0, spine).scale.z = 0.68; for (const k of [-1, 1]) add(box(0.075, 0.035, 0.02), shirt, k * 0.05, 0.53, 0.085, spine).rotation.z = k * 0.5;
      if (girl) lathe([[0.25, -0.34], [0.165, 0.04]], trim, hips); else add(box(0.045, 0.3, 0.012), trim, 0, 0.32, 0.133, spine); add(box(0.07, 0.09, 0.012), C('#f8fafc'), 0.09, 0.3, 0.13, spine); }
    if (!teacher) { add(new T.CapsuleGeometry(0.12, 0.14, 4, 12), cloth(['#b3362c', '#1f5f8b', '#2f6b4f', '#4b3a72'][n % 4]), 0, 0.29, -0.2, spine).scale.z = 0.7; for (const k of [-1, 1]) add(box(0.035, 0.36, 0.02), shoe, k * 0.11, 0.33, 0.13, spine); }
    const arms = [-1, 1].map(k => { const sh = joint(spine, k * 0.215, 0.46); ball(sh, 0.062, shirt); bone(sh, 0.055, 0.042, 0.27, shirt); const el = joint(sh, 0, -0.27); ball(el, 0.04, skin); bone(el, 0.038, 0.027, 0.24, skin); add(box(0.05, 0.085, 0.028), skin, 0, -0.28, 0, el); add(new T.CapsuleGeometry(0.011, 0.03, 3, 6), skin, -k * 0.03, -0.265, 0.015, el); if (woman) add(new T.TorusGeometry(0.031, 0.006, 6, 16).rotateX(Math.PI / 2), gold, 0, -0.22, 0, el); elbows.push(el); return sh; });
    add(new T.CylinderGeometry(0.048, 0.055, 0.1, 12), skin, 0, 0.6, 0, spine);
    const head = joint(spine, 0, 0.74);
    add(new T.SphereGeometry(0.145, 32, 24), M(face(tone, hairC, teacher && n % 3 === 0, man), 0.6, { bumpScale: 0 }), 0, 0, 0, head).scale.set(0.95, 1.08, 0.98);
    for (const k of [-1, 1]) ball(head, 0.028, skin, k * 0.138, -0.01, 0);
    add(new T.SphereGeometry(0.158, 28, 16, 0, 6.3, 0, 1.45), hair, 0, 0.022, -0.012, head).rotation.x = -0.42; add(new T.SphereGeometry(0.152, 24, 14, Math.PI, Math.PI, 0.6, 1.6), hair, 0, 0.005, -0.008, head);
    if (woman) { ball(head, 0.085, hair, 0, -0.04, -0.17); for (let i = 0; i < 7; i++) ball(head, 0.018, C('#fff8e7'), Math.cos(i) * 0.07, -0.04 + Math.sin(i) * 0.07, -0.23); ball(head, 0.012, C('#b3121f'), 0, 0.055, 0.14); }
    if (girl) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) ball(head, 0.045 - i * 0.005, hair, k * 0.13, -0.08 - i * 0.065, -0.05);
    g.scale.setScalar(teacher ? 1.06 : 0.87);
    add(new T.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false }), 0, 0.015, 0).castShadow = false;
    const o = { g, hips, spine, legs, knees, arms, elbows, head, phase: n, px: e.x, py: e.y };
    if (teacher) {
      const name = label(e.name); name.position.y = 2.02; g.add(name);
      o.mark = label('!', '#111', '#ffd447'); o.mark.position.y = 2.3; o.mark.material.depthTest = false; g.add(o.mark);
      o.ring = new T.Mesh(new T.CapsuleGeometry(0.3, 1.2, 4, 10), new T.MeshBasicMaterial({ color: '#ff5a4d', transparent: true, opacity: 0.45, depthTest: false })); o.ring.position.y = 0.95; o.ring.renderOrder = 9; g.add(o.ring);
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(20 * 9), 3));
      o.cone = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, opacity: 0.17, depthWrite: false, side: T.DoubleSide })); o.cone.frustumCulled = false; scene.add(o.cone);
    }
    scene.add(g); return o;
  }
  // every joint eases toward a target pose, so changes blend instead of snapping
  function pose(o, e, teacher, walking, sit, say, moved, dt) {
    const now = performance.now() / 1000 + o.px * 0.01, ph = o.phase, run = e.state === 'CHASE', amp = walking ? (run ? 0.95 : 0.55) : 0;
    const J = { hy: sit ? 0.56 : 0.86 + (walking ? Math.abs(Math.cos(ph)) * (run ? 0.07 : 0.035) - 0.02 : Math.sin(now * 1.7) * 0.005), lean: run ? 0.28 : walking ? 0.06 : 0, tw: walking ? Math.sin(ph) * 0.09 : Math.sin(now * 0.5) * 0.04, hx: 0, hh: 0, l: [], k: [], a: [], e: [], z: [-0.07, 0.07] };
    for (const i of [0, 1]) { const s = Math.sin(ph + i * Math.PI); J.l[i] = sit ? -1.5 : -s * amp; J.k[i] = sit ? 1.5 : walking ? Math.max(0, Math.cos(ph + i * Math.PI)) * amp * 1.7 : 0.04; J.a[i] = s * amp * 0.8; J.e[i] = walking ? -(run ? 1.5 : 0.35 + Math.max(0, -s) * 0.4) : -0.15; }
    if (run) { J.a[1] = -1.55; J.e[1] = -0.05; }
    else if (e.state === 'SEARCH') { J.hh = Math.sin(now * 2.2) * 1.1; J.tw = Math.sin(now * 2.2) * 0.35; J.a[1] = -0.9; J.e[1] = -2; }
    else if (say) { J.a[1] = -0.5 + Math.sin(now * 5) * 0.25; J.e[1] = -1.3 + Math.sin(now * 7) * 0.35; J.hx = Math.sin(now * 8) * 0.05; J.z[1] = 0.25; }
    else if (sit) { J.lean = 0.18; J.a[0] = -0.65; J.e[0] = -1.1; J.a[1] = -0.75; J.e[1] = -1.05 + Math.sin(now * 11) * 0.09; J.hx = Math.sin(now * 0.7) > 0.85 ? -0.1 : 0.3; if (Math.sin(now * 0.29) > 0.96) { J.a[0] = -2.9; J.e[0] = -0.1; J.hx = -0.1; } }
    else if (!walking && teacher) { if (Math.sin(e.angle || 0) < -0.8) { J.a[1] = -1.9 + Math.sin(now * 7) * 0.15; J.e[1] = -0.5 + Math.cos(now * 9) * 0.2; J.z[1] = Math.sin(now * 2) * 0.3; } else if (Math.sin(now * 0.4) > 0.3) { J.a = [0.45, 0.45]; J.e = [-0.9, -0.9]; J.z = [0.25, -0.25]; } else J.hh = Math.sin(now * 0.9) * 0.5; }
    const q = Math.min(1, dt * (walking ? 18 : 8)), go = (obj, key, v) => obj[key] += (v - obj[key]) * q;
    go(o.hips.position, 'y', J.hy); go(o.spine.rotation, 'x', J.lean); go(o.spine.rotation, 'y', J.tw); go(o.head.rotation, 'x', J.hx - J.lean * 0.5);
    if (J.hh) go(o.head.rotation, 'y', J.hh);
    for (const i of [0, 1]) { go(o.legs[i].rotation, 'x', J.l[i]); go(o.knees[i].rotation, 'x', J.k[i]); go(o.arms[i].rotation, 'x', J.a[i]); go(o.arms[i].rotation, 'z', J.z[i]); go(o.elbows[i].rotation, 'x', J.e[i]); }
  }
  function cone(t, o) {
    const p = o.cone.geometry.attributes.position, fovA = t.viewAngle || 1.2, ends = [];
    for (let i = 0; i <= 20; i++) { const a = t.angle - fovA / 2 + fovA * i / 20; let d = 16; while (d < t.viewDist && !isWall(Math.floor((t.x + Math.cos(a) * d) / TILE), Math.floor((t.y + Math.sin(a) * d) / TILE))) d += 16; ends.push([(t.x + Math.cos(a) * d) * K, (t.y + Math.sin(a) * d) * K]); }
    for (let i = 0; i < 20; i++) p.array.set([t.x * K, 0.04, t.y * K, ...[ends[i][0], 0.04, ends[i][1]], ends[i + 1][0], 0.04, ends[i + 1][1]], i * 9);
    p.needsUpdate = true;
    o.cone.material.color.set(t.state === 'CHASE' ? '#ff3b30' : t.state === 'PATROL' ? '#5ee6a8' : '#ffb020');
  }
  function actor(e, teacher, g, dt) {
    let o = people.get(e); if (!o) people.set(e, o = person(e, teacher));
    const moved = Math.hypot(e.x - o.px, e.y - o.py); o.px = e.x; o.py = e.y;
    const walking = moved > 0.15 && moved < 40, sit = e.state === 'SEATED';
    o.phase += walking ? moved * 0.085 : 0;
    const now = performance.now() / 1000 + e.x, k = moved > 40 || !o.seen ? 1 : Math.min(1, dt * 18); o.seen = true;
    o.g.position.x += (e.x * K - o.g.position.x) * k; o.g.position.z += (e.y * K - o.g.position.z) * k; o.g.position.y = sit ? -0.05 : 0;
    let turn = Math.PI / 2 - (e.angle || 0) - o.g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    o.g.rotation.y += turn * Math.min(1, dt * 9); o.head.rotation.y += (Math.max(-0.9, Math.min(0.9, turn)) - o.head.rotation.y) * Math.min(1, dt * 14);
    const say = e.dialogueTimer > 0 ? e.dialogue : '';
    pose(o, e, teacher, walking, sit, say, moved, dt);
    if (say !== o.said) { if (o.bubble) { o.g.remove(o.bubble); o.bubble.material?.map?.dispose?.(); o.bubble.material?.dispose?.(); } o.said = say; o.bubble = null; if (say) { o.bubble = label(say, '#111', '#fff'); o.bubble.position.y = teacher ? 2.55 : 2.15; o.g.add(o.bubble); } }
    if (!teacher) return;
    o.mark.visible = e.suspicion > 4 || e.state === 'SEARCH'; o.ring.visible = sense;
    const near = Math.hypot(e.x - g.player.x, e.y - g.player.y) < TILE * 11;
    o.cone.visible = near; if (near && frameN % 4 === 0) cone(e, o);
  }

  /* ---------- sound ---------- */
  const out = (node, vol, dur) => { const a = sfx.ctx, g = a.createGain(); g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur); node.connect(g).connect(a.destination); node.start(); node.stop(a.currentTime + dur); };
  const later = (ms, f) => setTimeout(f, ms), ok = () => sfx.ctx && sfx.enabled;
  function noise(dur, freq, vol, type = 'bandpass') { if (!ok()) return; const a = sfx.ctx, b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = a.createBufferSource(), f = a.createBiquadFilter(); n.buffer = b; f.type = type; f.frequency.value = freq; const g = a.createGain(); n.connect(f); g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur); f.connect(g).connect(a.destination); n.start(); }
  function tone3(a0, a1, dur, vol, type = 'sine') { if (!ok()) return; const a = sfx.ctx, o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(a0, a.currentTime); o.frequency.exponentialRampToValueAtTime(a1, a.currentTime + dur); out(o, vol, dur); }
  const SND = { Locker: () => { tone3(210, 90, 0.45, 0.07, 'sawtooth'); later(480, () => { noise(0.18, 2400, 0.35); tone3(190, 120, 0.2, 0.15, 'square'); }); },
    Bush: () => [0, 130, 300].forEach(t => later(t, () => noise(0.22, 3800, 0.22, 'highpass'))), Bench: () => { noise(0.3, 480, 0.3); later(280, () => tone3(120, 70, 0.14, 0.2)); },
    throw: () => noise(0.28, 1500, 0.2), hit: () => { noise(0.12, 4200, 0.5); tone3(1300, 500, 0.09, 0.15, 'square'); later(70, () => noise(0.2, 2600, 0.15)); },
    seen: () => { tone3(520, 540, 0.16, 0.12, 'square'); later(120, () => tone3(780, 800, 0.3, 0.12, 'square')); }, done: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 80, () => tone3(f, f, 0.35, 0.1, 'triangle'))) };

  /* ---------- hiding places and chalk ---------- */
  let hide = null, hk = 0, shots = [], doors = [], leaves, lamp;
  function setupHide() {
    const teal = M(wood('#2f6b4f'), 0.45), dark = C('#24170e', 1);
    doors = [-1, 1].map(k => { const hinge = new T.Group(), leaf = new T.Group(); leaf.position.x = -k * 0.32; for (let i = 0; i < 17; i++) { const slat = new T.Mesh(box(0.62, i % 16 ? 0.085 : 0.16, 0.04), teal); slat.position.y = 0.1 + i * 0.137; leaf.add(slat); } const knob = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), C('#d8a93a', 0.3, { metalness: 0.8 })); knob.position.set(-k * 0.26, 1.15, 0.05); leaf.add(knob); hinge.add(leaf); hinge.userData.k = k; return hinge; });
    const cab = new T.Group(); doors.forEach(d => { d.position.set(d.userData.k * 0.64, 0, 0.5); cab.add(d); }); [-0.66, 0.66].forEach(x => { const side = new T.Mesh(box(0.04, 2.4, 1), dark); side.position.set(x, 1.2, 0); cab.add(side); }); cab.visible = false; scene.add(cab); doors.cab = cab;
    leaves = new T.InstancedMesh(new T.CircleGeometry(0.085, 6).scale(1, 0.55, 1), C('#ffffff', 0.7, { side: T.DoubleSide }), 650);
    const d = dummy(), col = new T.Color();
    for (let i = 0; i < 650; i++) { const a = rnd() * 6.3, r = 0.3 + rnd() * 0.45, y = rnd() * 1.35; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix); leaves.setColorAt(i, col.set(i % 41 === 0 ? '#d7263d' : ['#2f6b2c', '#418a37', '#5aa043', '#24551f'][i % 4])); }
    leaves.castShadow = true; scene.add(leaves); leaves.visible = false;
    const tiles = []; for (let r = 0; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) if (mapData[r][c] === 9) tiles.push([(c + 0.5) * U, (r + 0.5) * U]);
    tiles.forEach(([x, z]) => { const b = leaves.clone(); b.position.set(x, 0, z); b.visible = true; scene.add(b); });
  }
  function hideStep(g, dt, pos) {
    const p = g.player; const now = performance.now(), real = Math.min(0.25, (now - (g.hideAt || now)) / 1000); g.hideAt = now; // real time, so slow phones still finish the move
    if (hide) hk = Math.max(0, Math.min(1, hk + real * (p.isHidden ? 1.25 : -1.6)));
    rig.visible = !hide || hk < 0.4 || hide.type === 'Bench';
    if (!hide) return 0;
    const k = hk * hk * (3 - 2 * hk), hx = (hide.c + 0.5) * U, hz = (hide.r + 0.5) * U, from = p.preHidePos || p, out = hide.type === 'Bench' ? -Math.PI / 2 : Math.atan2(from.y * K - hz, from.x * K - hx);
    if (hk < 1 && p.isHidden) { const d = out - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, real * 9); pitch *= 1 - Math.min(1, real * 9); }
    pos.x = from.x * K + (hx - from.x * K) * k; pos.z = from.y * K + (hz - from.y * K) * k;
    const inside = { Locker: 1.5, Bush: 0.95, Bench: 1.12 }[hide.type];
    pos.y = eye + (inside - eye) * k - (hide.type === 'Locker' ? 0 : Math.sin(k * Math.PI) * 0.35) + Math.sin(k * 14) * 0.02 * Math.sin(k * Math.PI);
    doors.cab.visible = hide.type === 'Locker'; if (doors.cab.visible) { doors.cab.position.set(hx, 0, hz); doors.cab.rotation.y = Math.PI / 2 - out; doors.forEach(d => d.rotation.y = d.userData.k * Math.sin(hk * Math.PI) * 1.9); }
    leaves.visible = hide.type === 'Bush'; if (leaves.visible) { leaves.position.set(hx, 0, hz); leaves.rotation.y = Math.sin(performance.now() / 60) * 0.12 * Math.sin(k * Math.PI); }
    if (!p.isHidden && hk === 0) { hide = null; doors.cab.visible = leaves.visible = false; }
    return 1;
  }
  function toss(p) {
    const list = p.chalkProjectiles, c = list?.[list.length - 1]; if (!c) return;
    const m = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.14, 10), C('#ffffff', 0.9, { emissive: '#777777' })); scene.add(m);
    shots.push({ m, t: 0, a: cam.position.clone().add(new T.Vector3(Math.cos(yaw) * 0.5, -0.2, Math.sin(yaw) * 0.5)), b: new T.Vector3(c.tx * K, 0.05, c.ty * K) }); SND.throw();
  }
  function puff(at, color, n, up = 1) { for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.SphereGeometry(0.02 + rnd() * 0.035, 6, 4), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 })); m.position.copy(at); scene.add(m); bits.push({ m, t: 0.5 + rnd() * 0.4, v: [rnd() * 1.6 - 0.8, rnd() * up, rnd() * 1.6 - 0.8] }); } }
  function fx(g, dt) {
    shots = shots.filter(s => { s.t += dt * 1.8; const t = Math.min(1, s.t); s.m.position.lerpVectors(s.a, s.b, t); s.m.position.y += Math.sin(t * Math.PI) * 0.9; s.m.rotation.x += dt * 22; s.m.rotation.z += dt * 9; if (frameN % 2 === 0) puff(s.m.position, '#ffffff', 1, 0.1); if (t < 1) return true; scene.remove(s.m); s.m.geometry?.dispose?.(); s.m.material?.dispose?.(); puff(s.b, '#f4f2e9', 34, 2.2); SND.hit(); const ring = new T.Mesh(new T.RingGeometry(0.2, 0.27, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true })); ring.position.copy(s.b); scene.add(ring); bits.push({ m: ring, t: 0.6, v: [0, 3, 0], ring: true }); return false; });
    const alert = g.teachers.some(t => t.suspicion > 4); if (alert && !g.wasSeen) SND.seen(); g.wasSeen = alert;
    const stride = Math.floor(walkT / Math.PI); if (stride !== g.stride && speed > 0.5) { g.stride = stride; const tile = mapData[Math.floor(g.player.y / TILE)]?.[Math.floor(g.player.x / TILE)], grass = tile === 3; noise(0.09, grass ? 3000 : 320, (g.player.isSneaking ? 0.05 : speed > 3.4 ? 0.3 : 0.16), grass ? 'highpass' : 'lowpass'); if (speed > 3.4) puff(new T.Vector3(cam.position.x + Math.cos(yaw) * 0.7, 0.08, cam.position.z + Math.sin(yaw) * 0.7), grass ? '#6c9c4c' : '#c9a58a', 6, 0.6); }
    if (!g.isPaused && Math.random() < dt * 0.25) [0, 110, 210].forEach(t => later(t, () => tone3(2400 + Math.random() * 900, 3400, 0.08, 0.025)));
    const indoor = mapData[Math.floor(g.player.y / TILE)]?.[Math.floor(g.player.x / TILE)] === 2; lamp.intensity += ((indoor ? 5 : 0) - lamp.intensity) * Math.min(1, dt * 3); lamp.position.set(cam.position.x, 2.7, cam.position.z);
  }

  /* ---------- HUD for 3D ---------- */
  const css = document.createElement('style');
  css.textContent = `#c3d{position:fixed;inset:0;width:100%;height:100%;display:none;touch-action:none}
  body.mode3d #c3d{display:block}body.mode3d #hrSky,body.mode3d .hr-warn,body.mode3d #compass,body.mode3d .minimap-wrapper,body.mode3d .never{display:none!important}
  .v3{position:fixed;z-index:25;font:800 13px 'Baloo Chettan 2',sans-serif;color:#1d2b53;background:#f6f0dc;border:2px solid #1d2b53;border-radius:99px;padding:6px 14px;cursor:pointer}
  #btn3d{right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:10001}#map3d,#aw3d,#sense3d,#opt3d{display:none}
  body.mode3d #map3d{display:block;position:fixed;z-index:24;right:10px;top:calc(132px + env(safe-area-inset-top,0px));width:104px;height:104px;border-radius:50%;border:3px solid #8a5a34;pointer-events:none}
  body.mode3d #sense3d{display:block;right:122px;top:calc(132px + env(safe-area-inset-top,0px));touch-action:none}
  #aw3d{position:fixed;z-index:23;left:50%;top:50%;width:150px;height:150px;margin:-75px;border-radius:50%;pointer-events:none;border:5px solid transparent;border-top-color:#ff3b30;filter:drop-shadow(0 0 5px #000)}
  body.mode3d #opt3d.show{display:block;position:fixed;z-index:10000;left:50%;bottom:54px;transform:translateX(-50%);background:#f6f0dc;color:#1d2b53;padding:8px 14px;border-radius:12px;font:700 12px sans-serif;white-space:nowrap}`;
  css.textContent += `@media (orientation:portrait){body.mode3d #map3d{top:calc(188px + env(safe-area-inset-top,0px))}body.mode3d #sense3d{top:calc(188px + env(safe-area-inset-top,0px))}}`;
  document.head.appendChild(css);
  const mk = (tag, id, cls, html) => { const e = document.createElement(tag); e.id = id; if (cls) e.className = cls; e.innerHTML = html || ''; document.body.appendChild(e); return e; };
  const btn = mk('button', 'btn3d', 'v3', '3D view'), mini = mk('canvas', 'map3d'), aw = mk('div', 'aw3d'), sb = mk('button', 'sense3d', 'v3', 'Sense');
  const arr = mk('div', 'arr3d'), opt = document.createElement('div'); opt.id = 'opt3d'; opt.innerHTML = `3D view width <input id="fov3d" type="range" min="55" max="95" value="${fov}"><br>3D look speed <input id="sen3d" type="range" min="0.4" max="2.2" step="0.1" value="${sens}">`;
  const panel = document.querySelector('#settingsModal .modal-box'); panel.insertBefore(opt, [...panel.querySelectorAll('button')].find(b => /done/i.test(b.textContent))?.closest('.modal-box > *') || null);
  mini.width = mini.height = 208;
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  opt.oninput = () => { fov = +$('fov3d').value; sens = +$('sen3d').value; save('lfhs_fov', fov); save('lfhs_sens', sens); };
  sb.onpointerdown = () => sense = true; sb.onpointerup = sb.onpointercancel = sb.onpointerleave = () => sense = false;

  function drawMini(g) {
    const x = mini.getContext('2d'), p = g.player, big = document.body.classList.contains('map-open'), k = big ? 208 / (MAP_COLS * TILE) : 0.38;
    x.save(); x.fillStyle = '#16291fdd'; x.fillRect(0, 0, 208, 208); x.translate(104, 104); if (!big) x.rotate(-yaw - Math.PI / 2); x.scale(k, k); x.translate(big ? -MAP_COLS * TILE / 2 : -p.x, big ? -MAP_ROWS * TILE / 2 : -p.y);
    x.fillStyle = '#d9cfb4'; for (let r = 0; r < MAP_ROWS; r++) for (let c = 0; c < MAP_COLS; c++) if (isWall(c, r)) x.fillRect(c * TILE, r * TILE, TILE, TILE);
    const dot = (a, b, col, s) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); };
    g.teachers.forEach(t => dot(t.x, t.y, t.suspicion > 4 ? '#ff3b30' : '#ff9d8a', 17));
    const tg = g.getActiveStep()?.targetTile; if (tg) dot(tg.x * TILE + 24, tg.y * TILE + 24, '#ffd447', 22);
    if (big) dot(p.x, p.y, '#38bdf8', 34);
    x.restore(); if (big) return; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(104, 90); x.lineTo(113, 115); x.lineTo(95, 115); x.fill();
  }

  /* ---------- frame ---------- */
  function frame(g, dt) {
    const p = g.player; dt = Math.min(dt || 0.016, 0.05); frameN++;
    const low = p.isHidden ? 0.95 : p.isSneaking || p.forcedSitTimer > 0 ? 1.1 : 1.6;
    eye += (low - eye) * Math.min(1, dt * 10); lean += (leanTo - lean) * Math.min(1, dt * 10); dive = Math.min(1, dive + dt * 1.6);
    const e = dive * dive * (3 - 2 * dive), rx = -Math.sin(yaw), rz = Math.cos(yaw);
    let lx = p.x + rx * lean * 26, ly = p.y + rz * lean * 26; if (isWall(Math.floor(lx / TILE), Math.floor(ly / TILE))) { lx = p.x; ly = p.y; }
    const tx = lx * K, tz = ly * K, jump = Math.hypot(tx - cam.position.x, tz - cam.position.z), f = jump > 3 || dive < 1 ? 1 : Math.min(1, dt * 16);
    const bx = cam.position.x, bz = cam.position.z; cam.position.set(bx + (tx - bx) * f, eye + (1 - e) * 16, bz + (tz - bz) * f);
    const hp = cam.position.clone(); if (hideStep(g, dt, hp)) cam.position.copy(hp);
    speed += ((jump > 3 || g.isPaused ? 0 : Math.hypot(cam.position.x - bx, cam.position.z - bz) / Math.max(dt, 0.001)) - speed) * Math.min(1, dt * 8);
    shake = Math.max(0, shake - dt); cam.position.x += Math.sin(frameN * 1.9) * shake * 0.08;
    cam.rotation.set(pitch * e - 1.5 * (1 - e), -yaw - Math.PI / 2, -lean * 0.12, 'YXZ');
    const want = fov + (speed > 3.4 ? 7 : 0); if (Math.abs(cam.fov - want) > 0.05) { cam.fov += (want - cam.fov) * Math.min(1, dt * 7); cam.updateProjectionMatrix(); }
    for (const [ent, o] of people) if (!g.teachers.includes(ent) && !g.npcs.includes(ent)) { scene.remove(o.g); if (o.cone) scene.remove(o.cone); people.delete(ent); }
    g.teachers.forEach(t => actor(t, true, g, dt)); g.npcs.forEach(n => actor(n, false, g, dt));
    fans.forEach(f => f.rotation.y += dt * 7);
    const per = g.day?.period || 0, sky = ['#a9d4f5', '#c4e0f7', '#9fd0ff', '#d8e6e0', '#f1c58c', '#c97c62'][per];
    scene.background.set(sky); scene.fog.color.set(sky);
    sun.color.set(per > 3 ? '#ffc38a' : '#fff1d6'); sun.position.set(p.x * K + 9 - per * 3, 18 - per * 1.6, p.y * K + 7); sun.target.position.set(p.x * K, 0, p.y * K); sun.target.updateMatrixWorld();
    const tg = g.getActiveStep()?.targetTile; beacon.visible = !!tg;
    if (tg) { beacon.position.set((tg.x + 0.5) * U, 4.5, (tg.y + 0.5) * U); beacon.material.opacity = 0.18 + Math.sin(performance.now() / 250) * 0.08; }
    let watch = null, nearest = null, nd = TILE * 7;
    for (const t of g.teachers) { if (t.suspicion > 4 && t.lostT === 0 && (!watch || t.suspicion > watch.suspicion)) watch = t; const d = Math.hypot(t.x - p.x, t.y - p.y), o = people.get(t); if (d < nd && o && Math.abs(Math.sin(o.phase)) > 0.05) { nd = d; nearest = t; } }
    aw.style.display = watch ? 'block' : 'none';
    if (watch) aw.style.transform = `rotate(${Math.atan2(watch.y - p.y, watch.x - p.x) - yaw}rad)`;
    stepT -= dt;
    if (nearest && stepT <= 0 && !g.isPaused && sfx.ctx && sfx.enabled) {
      stepT = 0.48; const a = sfx.ctx, os = a.createOscillator(), gn = a.createGain(), pan = a.createStereoPanner();
      pan.pan.value = Math.sin(Math.atan2(nearest.y - p.y, nearest.x - p.x) - yaw); os.frequency.value = 75; gn.gain.setValueAtTime(0.3 * (1 - nd / (TILE * 7)), a.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.1);
      os.connect(gn).connect(pan).connect(a.destination); os.start(); os.stop(a.currentTime + 0.1);
    }
    if (frameN % 3 === 0) drawMini(g);
    const tgt = g.getActiveStep()?.targetTile, far = tgt ? Math.hypot((tgt.x + 0.5) * TILE - p.x, (tgt.y + 0.5) * TILE - p.y) : 0;
    arr.style.display = far > TILE * 1.5 && !g.isPaused ? 'block' : 'none';
    if (far) arr.style.transform = `rotate(${Math.atan2((tgt.y + 0.5) * TILE - p.y, (tgt.x + 0.5) * TILE - p.x) - yaw}rad) translateY(-64px)`;
    animate(g, dt); fx(g, dt);
    R.render(scene, cam);
  }

  function resize() { if (!R) return; const q = SET.quality; R.setPixelRatio(q === 'low' ? 1 : Math.min(devicePixelRatio, q === 'high' ? 2 : 1.5)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize);
  async function init() {
    T = await import(URL3);
    const cv = document.createElement('canvas'); cv.id = 'c3d';
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = SET.quality !== 'low'; R.shadowMap.type = T.PCFSoftShadowMap;
    document.querySelector('canvas:not(#map3d)').after(cv);
    scene = new T.Scene(); scene.background = new T.Color('#c4e0f7'); scene.fog = new T.Fog('#c4e0f7', 16, 60);
    cam = new T.PerspectiveCamera(fov, 1, 0.08, 200);
    hemi = new T.HemisphereLight('#cfe6ff', '#8a5a40', 1.0); sun = new T.DirectionalLight('#ffe9c4', 3);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0005; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 60 });
    scene.add(hemi, sun, sun.target); lamp = new T.PointLight('#ffd9a0', 0, 9, 1.6); scene.add(lamp);
    const sky = new T.Scene(); sky.add(new T.Mesh(new T.SphereGeometry(10, 16, 8), new T.MeshBasicMaterial({ side: T.BackSide, map: tex(x => { const s = x.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#8fbef0'); s.addColorStop(0.5, '#fff4dc'); s.addColorStop(1, '#5a3b2c'); x.fillStyle = s; x.fillRect(0, 0, 512, 512); }) })));
    scene.environment = new T.PMREMGenerator(R).fromScene(sky).texture; scene.environmentIntensity = 0.45;
    build(); setupHide(); resize();
  }
  // 3D plays full screen in landscape; 2D goes back to how it was.
  let fsOurs = false, fsPending = false;
  function immersive(want) {
    const d = document, root = d.documentElement;
    const tell = locked => { if (parent !== window) parent.postMessage({ lfhs: 'immersive', on: want, locked }, location.origin); };
    if (!want) {
      fsPending = false;
      try { screen.orientation.unlock(); } catch (_) {}
      if (fsOurs && d.fullscreenElement) d.exitFullscreen().catch(() => {});
      fsOurs = false; return tell(false);
    }
    const lock = () => { try { screen.orientation.lock('landscape').then(() => tell(true), () => tell(false)); } catch (_) { tell(false); } };
    if (d.fullscreenElement || !root.requestFullscreen) return lock();
    // a restored 3D view has no tap yet, so the browser refuses: try again on the first one
    root.requestFullscreen({ navigationUI: 'hide' }).then(() => { fsOurs = true; fsPending = false; lock(); }, () => { if (!fsPending) { fsPending = true; addEventListener('pointerup', () => { fsPending = false; if (on) immersive(true); }, { once: true, capture: true }); } lock(); });
  }
  async function toggle(want = !on) {
    const g = window.game;
    immersive(want);
    if (want && !R) {
      btn.textContent = 'Loading…';
      try { await init(); } catch (err) { console.warn(err); R = null; btn.textContent = '3D view'; g.showToast('3D could not load on this device or connection.'); immersive(false); return; }
    }
    on = want; document.body.classList.toggle('mode3d', on); btn.textContent = on ? '2D view' : '3D view'; save('lfhs_view', on ? 3 : 2);
    if (on) { yaw = g.player.angle || yaw; pitch = 0; dive = 0; } else if (document.pointerLockElement) document.exitPointerLock();
  }
  btn.onclick = e => { e.stopPropagation(); btn.blur(); toggle(); };

  /* ---------- hooks: same game, different view and steering ---------- */
  const E = GameEngine.prototype, draw2d = E.render;
  E.render = function (dt) { return on ? frame(this, dt) : draw2d.call(this, dt); };
  const move = Player.prototype.update, WASD = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  Player.prototype.update = function (keys, joy, dt) {
    if (!on) return move.call(this, keys, joy, dt);
    const h = (a, b) => keys[a] || keys[b] ? 1 : 0;
    let dx = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), dy = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp');
    if (joy && (joy.x || joy.y)) { dx = joy.x; dy = joy.y; }
    const k = { ...keys }; WASD.forEach(n => k[n] = false);
    const l = Math.hypot(dx, dy); if (l) { const q = Math.min(1, (dt || 0.016) * 11); this.vx = (this.vx || dx) + (dx - (this.vx || dx)) * q; this.vy = (this.vy || dy) + (dy - (this.vy || dy)) * q; const n = l / (Math.hypot(this.vx, this.vy) || 1); dx = this.vx * n; dy = this.vy * n; } else this.vx = this.vy = 0;
    move.call(this, k, { x: -Math.cos(yaw) * dy - Math.sin(yaw) * dx, y: -Math.sin(yaw) * dy + Math.cos(yaw) * dx }, dt);
    this.angle = yaw;
  };
  const turn = (dx, dy, s) => { yaw += dx * s * sens; pitch = Math.max(-0.8, Math.min(0.7, pitch - dy * s * sens)); };
  const lookSide = (x, el) => on && !window.game.isPaused && !el.closest('button,#mini,.mission-card,.modal-box,.game-modal,input') && (document.body.classList.contains('lefty') ? x < innerWidth * 0.55 : x > innerWidth * 0.45);
  const looks = new Map();
  addEventListener('touchstart', e => { let used = false; for (const t of e.changedTouches) if (lookSide(t.clientX, e.target)) { looks.set(t.identifier, [t.clientX, t.clientY]); used = true; } if (used) e.stopPropagation(); }, { capture: true, passive: true });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { const l = looks.get(t.identifier); if (l) { turn(t.clientX - l[0], t.clientY - l[1], 0.0065); looks.set(t.identifier, [t.clientX, t.clientY]); } } }, { capture: true, passive: true });
  ['touchend', 'touchcancel'].forEach(n => addEventListener(n, e => { for (const t of e.changedTouches) looks.delete(t.identifier); }, true));
  addEventListener('mousedown', e => { if (!touch && on && !window.game.isPaused && !e.target.closest('button,#mini,.mission-card,.modal-box,.game-modal,input')) $('c3d').requestPointerLock?.()?.catch?.(() => {}); });
  addEventListener('mousemove', e => { if (on && !touch && (document.pointerLockElement || e.buttons === 1) && !window.game.isPaused) turn(e.movementX, e.movementY, 0.0024); });
  addEventListener('keydown', e => { if (e.code === 'KeyM' && on) document.body.classList.toggle('map-open'); if (e.code === 'KeyV' && !e.repeat) toggle(); if (e.code === 'KeyG') sense = true; if (e.code === 'KeyZ') leanTo = -1; if (e.code === 'KeyX') leanTo = 1; });
  addEventListener('keyup', e => { if (e.code === 'KeyG') sense = false; if (e.code === 'KeyZ' || e.code === 'KeyX') leanTo = 0; });
  // the switch and 3D options show only on the start and pause screens, so 2D play looks as before
  setInterval(() => {
    if (document.hidden) return;
    const menu = [...document.querySelectorAll('.game-modal')].some(m => m.checkVisibility ? m.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : m.offsetParent !== null);
    btn.style.display = menu ? '' : 'none';
    if (on && menu) frame(window.game, 0.016);
  }, 250);
  const hook = (proto, name, fn) => { const o = proto[name]; proto[name] = function (...a) { const r = o.apply(this, a); if (on) fn.call(this, ...a); return r; }; };
  const th = Player.prototype.throwChalk; Player.prototype.throwChalk = function () { const n = this.chalkCount; th.call(this); if (on && this.chalkCount < n) { play('throw', 0.55); toss(this); } };
  const hd = E.toggleHide; E.toggleHide = function () { const was = this.player.isHidden, spot = was ? null : this.findNearbyHideSpotInfo(); hd.call(this); if (!on) return; if (!was && this.player.isHidden) { hide = spot; hk = 0; SND[spot.type](); } else if (was && !this.player.isHidden && hide) SND[hide.type](); };
  void (() => { });
  hook(E, 'askTeacherExcuse', () => play('excuse', 1.4));
  hook(E, 'onTaskComplete', () => { play('done', 1.2); SND.done(); burst(['#f2b33d', '#5ee6a8', '#38bdf8', '#ff7a90']); });
  hook(E, 'onCaught', w => { if (w.name !== 'The Bell Monitor') { play('caught', 1.3); shake = 0.6; } });
  css.textContent += `#veil3d{position:fixed;inset:0;pointer-events:none;z-index:2;display:none}body.mode3d #veil3d{display:block}
  #veil3d.slats{background:repeating-linear-gradient(#0d0703f5 0 9vh,transparent 9vh 12vh)}#veil3d.red{box-shadow:inset 0 0 18vmin #e0261acc}
  body.mode3d::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:1;box-shadow:inset 0 0 22vmin #0007}`;
  css.textContent += `#opt3d{display:block;font:700 13px sans-serif;margin:10px 0;line-height:2}#opt3d input{width:100%;touch-action:pan-x}
  .game-modal .modal-box{max-height:92vh;max-height:92dvh;overflow-y:auto!important;touch-action:pan-y;overscroll-behavior:contain}.game-modal .modal-box *{touch-action:pan-y}.game-modal #opt3d input{touch-action:none}
  #arr3d{display:none;position:fixed;left:50%;top:50%;margin:-7px -7px;width:14px;height:14px;background:#ffd21f;clip-path:polygon(50% 0,100% 100%,50% 75%,0 100%);pointer-events:none;z-index:23}body:not(.mode3d) #arr3d{display:none!important}
  body.mode3d.map-open #map3d{left:50%;right:auto;top:50%;transform:translate(-50%,-50%);width:min(86vw,70vh);height:min(86vw,70vh);border-radius:12px;z-index:40}`;
  window.LFHS3D = { toggle, look: turn, get on() { return on; }, get yaw() { return yaw; }, get info() { return R?.info.render; } };
  addEventListener('load', () => setTimeout(() => { if (pref('lfhs_view', 2) === 3) toggle(true); }, 150));
})();
