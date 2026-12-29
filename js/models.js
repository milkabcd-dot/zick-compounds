/* Every 3D object in the game, built from code. Used by the game and by tools/render.html. */
(function () {
const Z = window.Z = window.Z || {}, T = THREE;
const PI = Math.PI;

Z.COL = { ink: '#12343b', cream: '#fff3df', gold: '#ffc23d', coral: '#ff6b4a', teal: '#2ee6c8', plum: '#5a1f86', magenta: '#f04bd8', red: '#ff3b3b', green: '#58d66a' };
const C = Z.COL;

const matCache = {};
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  return matCache[k] || (matCache[k] = newMat(color, o));
}
function newMat(color, o = {}) { return new T.MeshStandardMaterial({ color, roughness: .5, metalness: 0, ...o }); }
const glow = (color, i = 1) => mat(color, { emissive: color, emissiveIntensity: i, roughness: .4 });
const glassMat = (color = '#c9fff6', opacity = .24) => mat(color, { transparent: true, opacity, roughness: .05, metalness: .1, depthWrite: false });
Z.mat = mat; Z.newMat = newMat; Z.glow = glow; Z.glassMat = glassMat;

function mesh(geo, material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = shadow && !material.transparent;
  m.receiveShadow = shadow && !material.transparent;
  return m;
}
Z.mesh = mesh;
const rbox = (w, h, d, r) => new T.RoundedBoxGeometry(w, h, d, 5, r);
const cyl = (a, b, h, s = 28) => new T.CylinderGeometry(a, b, h, s);
const sph = (r, a = 28, b = 20) => new T.SphereGeometry(r, a, b);
Z.geo = { rbox, cyl, sph };

/* soft additive halo */
let haloTex;
function halo(color, size, opacity = .6) {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    haloTex = new T.CanvasTexture(c);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color, opacity, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}
Z.halo = halo;

/* text on a rounded plate */
function label(text, { bg = '#fff3df', ink = '#12343b', size = 120, pad = 46, h = 1 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = `800 ${size}px Rubik, "Segoe UI", Roboto, Arial, sans-serif`;
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + pad * 2, H = size + pad * 1.3;
  c.width = w; c.height = H;
  x.font = font; x.direction = 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, H - 8, H * .36); x.fill(); }
  x.fillStyle = ink; x.fillText(text, w / 2, H / 2 + size * .04);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(h * w / H, h, 1);
  return s;
}
Z.label = label;

/* ---------- Zick ---------- */
Z.makeZick = function () {
  const root = new T.Group(), body = new T.Group(), head = new T.Group();
  root.add(body); body.add(head);
  const shell = mat('#fff6e8', { roughness: .32 }), accent = mat(C.coral, { roughness: .4 }), dark = mat('#0d2830', { roughness: .12, metalness: .2 }), steel = mat('#8fb0b5', { roughness: .35, metalness: .4 });

  head.position.y = 1.42;
  const skull = mesh(rbox(1.18, .88, .94, .4), shell);
  const visor = mesh(rbox(.9, .54, .3, .14), dark, 0, 0, .37);
  head.add(skull, visor);
  for (const s of [-1, 1]) {
    const ear = mesh(cyl(.19, .19, .16), accent, s * .62, 0, 0); ear.rotation.z = PI / 2; head.add(ear);
  }
  head.add(mesh(cyl(.03, .04, .3, 10), steel, 0, .56, 0));
  const bulbMat = newMat(C.teal, { emissive: C.teal, emissiveIntensity: 1 });
  const bulb = mesh(sph(.1), bulbMat, 0, .76, 0); head.add(bulb);
  const bulbHalo = halo(C.teal, .8, .5); bulbHalo.position.y = .76; head.add(bulbHalo);

  /* faces: one group per mood */
  const eyeMat = new T.MeshBasicMaterial({ color: '#5dffe2' }), sadMat = new T.MeshBasicMaterial({ color: '#8fd0ff' }), badMat = new T.MeshBasicMaterial({ color: '#ffb14a' });
  const faces = {}, eyes = new T.Group(); eyes.position.z = .535; head.add(eyes);
  const face = (name, make) => { const g = new T.Group(); for (const s of [-1, 1]) { const e = make(s); e.position.x = s * .2; g.add(e); } g.visible = false; faces[name] = g; eyes.add(g); };
  const arc = (m, flip, tilt) => s => { const e = new T.Mesh(new T.TorusGeometry(.1, .034, 8, 18, PI), m); e.rotation.z = (flip ? PI : 0) + tilt * s; e.position.y = flip ? .05 : -.04; return e; };
  face('happy', arc(eyeMat, false, 0));
  face('sad', arc(sadMat, false, -.55));
  face('wow', () => { const e = new T.Mesh(sph(.1, 16, 12), eyeMat); e.scale.z = .3; return e; });
  face('dizzy', () => { const g = new T.Group(); for (const r of [PI / 4, -PI / 4]) { const b = new T.Mesh(new T.BoxGeometry(.24, .055, .03), badMat); b.rotation.z = r; g.add(b); } return g; });
  face('off', () => new T.Mesh(new T.BoxGeometry(.18, .035, .02), new T.MeshBasicMaterial({ color: '#3d6f76' })));

  body.add(mesh(rbox(.76, .62, .62, .24), shell, 0, .72, 0));
  const chest = mesh(cyl(.13, .13, .08), glow(C.teal, .9), 0, .76, .3); chest.rotation.x = PI / 2; body.add(chest);
  body.add(mesh(cyl(.2, .3, .18), steel, 0, .36, 0));
  const jet = halo(C.teal, 1.2, .7); jet.position.y = .2; body.add(jet);
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new T.Group(); a.position.set(s * .47, .92, 0);
    a.add(mesh(new T.CapsuleGeometry(.09, .24, 6, 12), steel, 0, -.18, 0), mesh(sph(.12), accent, 0, -.38, 0));
    a.rotation.z = s * .25; body.add(a); arms.push(a);
  }
  /* energy tank on the back, always facing the gameplay camera */
  const tank = new T.Group(); tank.position.set(0, .8, -.46); body.add(tank);
  const liquid = mesh(cyl(.15, .15, .56, 20), glow(C.teal, .9), 0, 0, 0, false); liquid.geometry = liquid.geometry.clone().translate(0, .28, 0); liquid.position.y = -.28;
  tank.add(liquid, mesh(cyl(.2, .2, .6, 24), glassMat('#dffcff', .38)), mesh(cyl(.23, .23, .09), accent, 0, .32, 0), mesh(cyl(.23, .23, .09), accent, 0, -.32, 0));

  const api = {
    root, body, head, arms, tank, jet, bulb,
    mood(m) { for (const k in faces) faces[k].visible = k === m; api.now = m; const off = m === 'off'; bulbMat.color.set(off ? '#5b6d70' : m === 'dizzy' ? C.red : C.teal); bulbMat.emissive.copy(bulbMat.color); bulbHalo.visible = !off; jet.visible = !off; },
    level(v) { liquid.scale.y = Math.max(.001, v); liquid.visible = v > .005; },
    blink(v) { eyes.scale.y = v; }
  };
  api.mood('happy'); api.level(0);
  return api;
};

/* ---------- pickups and hazards ---------- */
const extr = { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 4, curveSegments: 8 };
let boltGeo, starGeo;
Z.boltGeo = function () {
  if (boltGeo) return boltGeo;
  const s = new T.Shape();
  [[.1, .5], [-.26, -.04], [-.04, -.04], [-.12, -.5], [.26, .1], [.04, .1]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  return boltGeo = new T.ExtrudeGeometry(s, extr).center();
};
Z.makeSpark = function () {
  const g = new T.Group(), spin = new T.Group();
  spin.add(mesh(Z.boltGeo(), glow('#ffae00', .5)));
  g.add(spin, halo('#ffcf5a', 1.7, .45)); g.spin = spin;
  return g;
};
Z.makeStar = function () {
  if (!starGeo) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? .3 : .62; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    s.closePath(); starGeo = new T.ExtrudeGeometry(s, { ...extr, depth: .2, bevelSize: .1, bevelThickness: .1 }).center();
  }
  const g = new T.Group(), spin = new T.Group();
  spin.add(mesh(starGeo, glow('#ffcf1f', .5)));
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; spin.add(mesh(sph(.09, 12, 8), glow('#ffffff', .8), Math.cos(a) * .98, 0, Math.sin(a) * .98, false)); }
  g.add(spin, halo('#ffe9a8', 2.8, .5)); g.spin = spin;
  return g;
};
let spikeGeo;
Z.makeAnti = function () {
  const g = new T.Group(), spin = new T.Group();
  if (!spikeGeo) {
    const parts = [], up = new T.Vector3(0, 1, 0), ico = new T.IcosahedronGeometry(1, 0).getAttribute('position'), seen = new Set();
    for (let i = 0; i < ico.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(ico, i).normalize(), k = v.toArray().map(n => n.toFixed(2)).join();
      if (seen.has(k)) continue; seen.add(k);
      const c = new T.ConeGeometry(.15, .42, 10); c.translate(0, .58, 0);
      c.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, v)); parts.push(c);
    }
    spikeGeo = T.mergeGeometries(parts);
  }
  const spikes = mesh(spikeGeo, glow(C.magenta, .45));
  spin.add(mesh(sph(.47), mat('#2c0f4a', { roughness: .25 })), spikes);
  const eyes = new T.Group();
  for (const s of [-1, 1]) {
    const e = mesh(sph(.12, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff' }), s * .17, .06, .42, false); e.scale.set(1, .8, .5);
    const p = mesh(sph(.055, 10, 8), new T.MeshBasicMaterial({ color: '#2c0f4a' }), s * .15, .05, .485, false);
    const b = mesh(rbox(.24, .06, .06, .02), mat(C.magenta), s * .18, .19, .43, false); b.rotation.z = s * .45;
    eyes.add(e, p, b);
  }
  g.add(spin, eyes, halo('#e14bff', 2.6, .5)); g.spin = spin; g.eyes = eyes; g.spikes = spikes;
  return g;
};

/* ---------- riddle capsule ---------- */
Z.TOPIC_COL = { 'יסוד מול תרכובת': '#ff7d5c', 'תערובות ותרכובות': '#4f9dff', 'נוסחאות ואטומים': '#a6e04a', 'שימור מסה': '#ff9ed2' };
Z.makeCapsule = function (q) {
  const g = new T.Group(), top = new T.Group(), col = Z.TOPIC_COL[q ? q.topic : 'יסוד מול תרכובת'];
  const base = mat('#fff0d9', { roughness: .4 }), dark = mat('#1b4a52', { roughness: .4 });
  g.add(mesh(cyl(1.05, 1.2, .24, 40), dark, 0, .12, 0), mesh(cyl(.86, .98, .3, 40), base, 0, .38, 0));
  const ringMat = newMat(col, { emissive: col, emissiveIntensity: .5 });
  const ring = mesh(new T.TorusGeometry(.93, .07, 10, 48), ringMat, 0, .5, 0); ring.rotation.x = PI / 2; g.add(ring);
  const sockets = [];
  for (const s of [-1, 1]) {
    const m = newMat('#0f3037', { roughness: .4 });
    const b = mesh(Z.boltGeo(), m, s * .3, .32, .99); b.scale.setScalar(.36); b.rotation.x = -.2; g.add(b); sockets.push(m);
  }
  const domeG = new T.CapsuleGeometry(.72, .5, 10, 32);
  const domeMat = newMat('#c4fff4', { transparent: true, opacity: .26, roughness: .05, depthWrite: false });
  top.add(mesh(domeG, domeMat, 0, 1.42, 0), mesh(cyl(.3, .4, .14, 28), base, 0, 2.42, 0));
  const fog = mesh(sph(.52), newMat('#163f47', { transparent: true, opacity: .72, roughness: 1, depthWrite: false }), 0, 1.4, 0); top.add(fog);
  const mark = label('?', { bg: null, ink: '#ffc23d', size: 200, pad: 10, h: 1.0 }); mark.position.set(0, 1.42, .6); top.add(mark);
  g.add(top);
  const glowS = halo(col, 4.2, .25); glowS.position.y = 1.4; g.add(glowS);
  let tag = null;
  if (q) { tag = label(q.f, { h: .82 }); tag.position.y = 3.05; g.add(tag); }
  Object.assign(g, {
    top, mark, tag, ring, ringMat, domeMat, glowS, baseCol: col,
    charge(n) { sockets.forEach((m, i) => { const on = i < n; m.color.set(on ? C.gold : '#0f3037'); m.emissive.set(on ? C.gold : '#000000'); m.emissiveIntensity = on ? .9 : 0; }); },
    tint(c) { ringMat.color.set(c || col); ringMat.emissive.set(c || col); glowS.material.color.set(c || col); domeMat.color.set(c || '#c4fff4'); }
  });
  return g;
};

/* ---------- rocket (y up, feet at 0) ---------- */
Z.makeShip = function () {
  const g = new T.Group(), white = mat('#fff3df', { roughness: .35 }), red = mat(C.coral, { roughness: .4 }), dark = mat('#1b4a52', { roughness: .4 });
  const prof = [[.55, .5], [.95, .9], [1.15, 1.7], [1.1, 2.6], [.86, 3.4]].map(p => new T.Vector2(...p));
  g.add(mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(24), 40), white));
  const nose = [[.86, 3.4], [.6, 3.95], [.28, 4.35], [0, 4.5]].map(p => new T.Vector2(...p));
  g.add(mesh(new T.LatheGeometry(new T.SplineCurve(nose).getPoints(14), 40), red));
  const band = mesh(new T.TorusGeometry(1.14, .07, 10, 40), red, 0, 1.6, 0); band.rotation.x = PI / 2; g.add(band);
  g.add(mesh(cyl(.42, .62, .4), dark, 0, .4, 0));
  const win = mesh(cyl(.42, .42, .12), dark, 0, 2.6, 1.06); win.rotation.x = PI / 2 - .12; g.add(win);
  const gl = mesh(cyl(.31, .31, .14), glow('#7ff0e0', .5), 0, 2.6, 1.08); gl.rotation.x = PI / 2 - .12; g.add(gl);
  const fs = new T.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(.95, -.2, .95, -1.1); fs.quadraticCurveTo(.5, -.7, 0, -.7); fs.closePath();
  const fg = new T.ExtrudeGeometry(fs, { depth: .12, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }); fg.translate(0, 0, -.06);
  for (let i = 0; i < 3; i++) { const p = new T.Group(); p.rotation.y = i / 3 * PI * 2 + PI / 6; p.add(mesh(fg, red, .92, 1.45, 0)); g.add(p); }
  const flame = new T.Group(); flame.visible = false;
  const f1 = mesh(new T.ConeGeometry(.42, 1.8, 18), new T.MeshBasicMaterial({ color: '#ff9b3d' }), 0, -.6, 0, false), f2 = mesh(new T.ConeGeometry(.24, 1.1, 18), new T.MeshBasicMaterial({ color: '#fff2b8' }), 0, -.3, 0, false);
  f1.rotation.x = f2.rotation.x = PI; const fh = halo('#ffb14a', 5, .8); fh.position.y = -.4; flame.add(f1, f2, fh); g.add(flame); g.flame = flame;
  return g;
};

/* ---------- Earth ---------- */
Z.makeEarth = function (r = 1) {
  const geo = new T.IcosahedronGeometry(1, 24), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color(), v = new T.Vector3();
  const blobs = [[.3, .5, .8, .52], [.65, .1, .75, .4], [-.55, .35, .75, .5], [-.4, -.45, .8, .42], [.2, -.75, .6, .3], [.8, .5, -.3, .6], [-.8, .1, -.6, .6], [0, -.3, -1, .5]].map(b => [new T.Vector3(b[0], b[1], b[2]).normalize(), b[3]]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const wob = Math.sin(v.x * 9 + v.y * 5) * .06 + Math.sin(v.y * 13 - v.z * 7) * .05;
    const land = blobs.some(b => v.distanceTo(b[0]) + wob < b[1]);
    c.set(Math.abs(v.y) + wob > .93 ? '#ffffff' : land ? '#5fcf6a' : '#2f8fe6'); col.set([c.r, c.g, c.b], i * 3);
    if (land) { v.multiplyScalar(1.025); p.setXYZ(i, v.x, v.y, v.z); }
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const g = new T.Group(), m = mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: '#1c4c7a', emissiveIntensity: .35, fog: false }), 0, 0, 0, false);
  g.add(m); const h = halo('#8fd8ff', 3.1, .55); h.material.fog = false; g.add(h);
  g.ball = m; g.scale.setScalar(r);
  return g;
};

/* ---------- substance models ---------- */
function atomsFor(key) {
  const a = [], b = [];
  const add = (e, x, y, z) => a.push({ e, p: new T.Vector3(x, y, z) }) - 1;
  if (key === 'CO2') { add('C', 0, 0, 0); add('O', -1, 0, 0); add('O', 1, 0, 0); b.push([0, 1, 2], [0, 2, 2]); }
  if (key === 'CO') { add('C', -.55, 0, 0); add('O', .55, 0, 0); b.push([0, 1, 3]); }
  if (key === 'H2O') { const t = 104.5 / 2 * PI / 180; add('O', 0, .25, 0); add('H', -Math.sin(t) * .85, .25 - Math.cos(t) * .85, 0); add('H', Math.sin(t) * .85, .25 - Math.cos(t) * .85, 0); b.push([0, 1], [0, 2]); }
  if (key === 'O3') { const t = 117 / 2 * PI / 180; add('O', 0, .3, 0); add('O', -Math.sin(t), .3 - Math.cos(t), 0); add('O', Math.sin(t), .3 - Math.cos(t), 0); b.push([0, 1], [0, 2]); }
  if (key === 'NH3') { add('N', 0, .2, 0); for (let i = 0; i < 3; i++) { const q = i / 3 * PI * 2; add('H', Math.cos(q) * .8, -.12, Math.sin(q) * .8); b.push([0, i + 1]); } }
  if (key === 'CaOH2') { add('Ca', 0, 0, 0); for (const s of [-1, 1]) { const o = add('O', s * 1.1, 0, 0), h = add('H', s * 1.6, .42, 0); b.push([o, h]); } }
  if (key === 'NaCl' || key === 'MgO') {
    const [m, n] = key === 'NaCl' ? ['Na', 'Cl'] : ['Mg', 'O'], ix = {};
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
      ix[x + '' + y + z] = add((x + y + z) % 2 ? m : n, (x - 1) * .92, (y - 1) * .92, (z - 1) * .92);
      if (x) b.push([ix[(x - 1) + '' + y + z], ix[x + '' + y + z]]);
      if (y) b.push([ix[x + '' + (y - 1) + z], ix[x + '' + y + z]]);
      if (z) b.push([ix[x + '' + y + (z - 1)], ix[x + '' + y + z]]);
    }
  }
  if (key === 'FeS') { /* layered hexagonal packing, as in iron sulfide */
    const A = 1.15, H = .62;
    for (let l = 0; l < 4; l++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if (i + j < 1 || i + j > 3) continue;
      const s = l % 2, off = s ? (l === 1 ? 1 / 3 : 2 / 3) : 0, u = i + off, w = j + off;
      add(s ? 'S' : 'Fe', (u + w * .5 - 1.65) * A, (l - 1.5) * H, (w * .866 - .95) * A);
    }
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i].e !== a[j].e && a[i].p.distanceTo(a[j].p) < 1.0) b.push([i, j]);
  }
  if (key === 'GLU') { /* ring form: 5 C + 1 O in the ring, one CH2OH arm. 24 atoms */
    const ring = [];
    for (let i = 0; i < 6; i++) { const q = i / 6 * PI * 2, up = i % 2 ? 1 : -1; ring.push(add(i === 5 ? 'O' : 'C', Math.cos(q) * .92, up * .17, Math.sin(q) * .92)); }
    ring.forEach((r, i) => b.push([r, ring[(i + 1) % 6]]));
    for (let i = 0; i < 5; i++) {
      const q = i / 6 * PI * 2, up = i % 2 ? 1 : -1, c = Math.cos(q), s = Math.sin(q);
      b.push([ring[i], add('H', c * .95, up * .82, s * .95)]);
      const e = i === 4 ? 'C' : 'O', o = add(e, c * 1.75, -up * .1, s * 1.75); b.push([ring[i], o]);
      if (e === 'O') b.push([o, add('H', c * 2.05 - s * .3, -up * .42, s * 2.05 + c * .3)]);
      else {
        b.push([o, add('H', c * 1.95 + s * .42, -up * .5, s * 1.95 - c * .42)], [o, add('H', c * 1.75 - s * .55, -up * .45, s * 1.75 + c * .55)]);
        const o6 = add('O', c * 2.35, up * .5, s * 2.35); b.push([o, o6], [o6, add('H', c * 2.8, up * .3, s * 2.8)]);
      }
    }
  }
  return { a, b };
}
Z.atomsFor = atomsFor;
Z.makeModel = function (key, radius = 1) {
  const { a, b } = atomsFor(key), g = new T.Group(), inner = new T.Group(); g.add(inner);
  const box = new T.Box3().setFromPoints(a.map(o => o.p)), mid = box.getCenter(new T.Vector3());
  let R = 0;
  const balls = a.map(o => {
    const E = Z.ELEMENTS[o.e]; o.p.sub(mid); R = Math.max(R, o.p.length() + E.r);
    const m = mesh(sph(E.r, 24, 18), mat(E.c, { roughness: .28 })); m.position.copy(o.p); inner.add(m); return m;
  });
  const up = new T.Vector3(0, 1, 0), stick = mat('#e9dfcd', { roughness: .5 });
  for (const [i, j, order = 1] of b) {
    const d = a[j].p.clone().sub(a[i].p), len = d.length();
    for (let k = 0; k < order; k++) {
      const s = mesh(cyl(.07, .07, len, 10), stick); s.position.copy(a[i].p).addScaledVector(d, .5);
      if (order > 1) s.position.y += (k - (order - 1) / 2) * .22;
      s.quaternion.setFromUnitVectors(up, d.clone().normalize()); inner.add(s);
    }
  }
  inner.scale.setScalar(radius / R); g.inner = inner; g.balls = balls;
  return g;
};
})();
