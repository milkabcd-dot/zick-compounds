/* Scenes that are rendered to assets/img. Only used by tools/render.html, not by the game. */
(function () {
const T = THREE, Z = window.Z, { mat, newMat, glow, mesh, halo, label, glassMat } = Z, { rbox, cyl, sph } = Z.geo, PI = Math.PI;
const D = Z.DIORAMAS = [];
const add = (g, ...a) => (g.add(...a), g);
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 40), m);
const glass = () => glassMat('#e6fffb', .3);
const table = (c = '#d99a62') => at(mesh(rbox(9, .4, 5, .15), mat(c)), 0, -.2, 0);
function tube(liq, h = 1.6, fill = .5) {
  const g = new T.Group(); g.add(mesh(new T.CapsuleGeometry(.3, h, 8, 28), glass()));
  if (liq) { const l = mesh(new T.CapsuleGeometry(.24, h * fill, 8, 24), mat(liq, { roughness: .2 })); l.position.y = -h * (1 - fill) / 2; g.add(l); }
  const r = mesh(new T.TorusGeometry(.31, .04, 8, 28), mat('#ffffff'), 0, h / 2 + .24, 0); r.rotation.x = PI / 2; g.add(r); return g;
}
const bubbles = (g, n, w, y0, y1, c = '#ffffff') => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = w * Math.sqrt((i % 7) / 7); g.add(mesh(sph(.05 + (i * 37 % 10) * .012, 14, 10), mat(c, { roughness: .15 }), Math.cos(a) * r, y0 + (y1 - y0) * (i / n), Math.sin(a) * r)); } };

/* 0 vinegar + soda */
D.push({ bg: ['#ffd9a0', '#ff9a76'], make(g) {
  g.add(table());
  const cup = new T.Group(); cup.add(lathe([[0, 0], [.75, 0], [.95, 2]], glass()), mesh(cyl(.86, .74, 1.2), mat('#fff7dc', { transparent: true, opacity: .8 }), 0, .65, 0));
  bubbles(cup, 46, .85, .4, 2.6); at(cup, -.4, 0, .3); g.add(cup);
  const bottle = new T.Group(); bottle.add(lathe([[0, 0], [.5, 0], [.55, .2], [.55, 1.4], [.2, 1.9], [.2, 2.3]], mat('#b7e08a', { roughness: .15 })), mesh(cyl(.23, .23, .25), mat('#ff6b4a'), 0, 2.4, 0), at(mesh(rbox(.7, .6, .1, .04), mat('#fff3df')), 0, .8, .52));
  at(bottle, 2.1, 0, -.3); g.add(bottle);
  const box = at(mesh(rbox(1.1, 1.5, .6, .08), mat('#4f9dff')), -2.4, .75, -.4); box.rotation.y = .35; g.add(box);
  g.add(at(mesh(sph(.42), mat('#ffffff', { roughness: 1 })), -1.75, 0, 1)); } });
/* 1 electrolysis */
D.push({ bg: ['#a9f0e4', '#3fa9b8'], make(g) {
  g.add(table('#e9e2d2'));
  g.add(mesh(rbox(3.2, 1.2, 1.7, .15), mat('#6fd0ff', { transparent: true, opacity: .6 }), 0, .6, 0));
  [[-.7, .72, '#ff6b4a'], [.7, .36, '#3b4249']].forEach(([x, gas, c], k) => {
    const t = tube(null, 1.7); t.rotation.z = PI; at(t, x, 1.6, 0); g.add(t);
    const h = 1.9 * (1 - gas); g.add(mesh(cyl(.24, .24, h), mat('#4db8f5'), x, .7 + h / 2, 0), mesh(cyl(.07, .07, .7), mat('#8d979b', { metalness: .6 }), x, .5, .35));
    const w = new T.CatmullRomCurve3([[x, .2, .5], [x * 1.4, .1, 1.3], [x * 2.6, .1, 1.35], [2.6 + x * .2, .5, .9]].map(p => new T.Vector3(...p)));
    g.add(mesh(new T.TubeGeometry(w, 30, .045, 8), mat(c)));
    const b = new T.Group(); bubbles(b, k ? 7 : 14, .15, 1, 2.6 - gas); at(b, x, 0, .1); g.add(b);
  });
  g.add(at(mesh(rbox(1, 1.1, .8, .1), mat('#ffc23d')), 2.7, .55, .3)); const bolt = mesh(Z.boltGeo(), mat('#12343b')); bolt.scale.setScalar(.7); g.add(at(bolt, 2.7, .55, .72)); } });
/* 2 salt plate on the beach */
D.push({ bg: ['#ffe39a', '#58c9e0'], make(g) {
  g.add(mesh(rbox(12, .4, 6, .2), mat('#f3d19a', { roughness: 1 }), 0, -.2, 0), mesh(rbox(12, .3, 5, .2), mat('#37a9d6', { roughness: .15 }), 0, -.1, -4.6));
  const plate = lathe([[0, .1], [1.3, .1], [1.95, .42], [2, .36], [1.4, 0], [0, 0]], mat('#ff7d5c', { roughness: .3, side: T.DoubleSide })); g.add(at(plate, 0, 0, .4));
  for (let i = 0; i < 55; i++) { const a = i * 2.4, r = 1.25 * Math.sqrt(i / 55), s = .13 + (i * 31 % 10) * .02, c = mesh(rbox(s, s, s, .02), mat('#ffffff', { roughness: .15 })); c.rotation.set(i, i * 2, 0); g.add(at(c, Math.cos(a) * r, .16 + (1 - i / 55) * .22, .4 + Math.sin(a) * r)); }
  g.add(at(mesh(sph(.75), glow('#ffcf4a', .8)), 2.9, 3, -3), at(halo('#ffd76a', 4.5, .7), 2.9, 3, -3.2));
  const sh = mesh(new T.ConeGeometry(.35, .6, 7), mat('#ff9ed2')); sh.rotation.z = 1.3; g.add(at(sh, -2.6, .25, 1)); } });
/* 3 burnt sugar */
D.push({ bg: ['#4a2f63', '#ff8a5c'], make(g) {
  g.add(table('#7a5240'));
  g.add(mesh(cyl(.5, .6, .9), mat('#ff6b4a'), -.2, .45, 0), mesh(cyl(.12, .12, .3), mat('#e8dcc8'), -.2, 1, 0));
  const f = mesh(sph(.28), new T.MeshBasicMaterial({ color: '#ffb03d' }), -.2, 1.4, 0); f.scale.y = 1.6; g.add(f, at(halo('#ff9a3d', 3, .8), -.2, 1.5, 0));
  const t = tube(null, 2.3), coal = mesh(new T.IcosahedronGeometry(.27, 1), mat('#17191c', { roughness: .8, flatShading: true }), 0, -1.12, 0); t.add(coal, mesh(new T.IcosahedronGeometry(.2, 0), mat('#23262a', { flatShading: true }), .02, -.8, 0));
  for (let i = 0; i < 16; i++) { const a = i * 2.4; const d = mesh(sph(.06, 14, 10), mat('#8fe0ff', { roughness: .05 }), Math.cos(a) * .29, .2 + (i % 8) * .15, Math.sin(a) * .29); d.scale.y = 1.4; t.add(d); }
  t.rotation.z = -.62; g.add(at(t, .65, 2.55, .1));
  const cl = mesh(cyl(.07, .07, 3.4), mat('#8d979b', { metalness: .6 }), 2.5, 1.7, -.2); g.add(cl);
  const bowl = lathe([[0, .05], [.4, .08], [.75, .5]], mat('#4f9dff', { side: T.DoubleSide })); g.add(at(bowl, -2.4, 0, .5)); const sug = mesh(sph(.62), mat('#ffffff', { roughness: 1 })); sug.scale.y = .5; g.add(at(sug, -2.4, .42, .5)); } });
/* 4 greenhouse */
D.push({ bg: ['#d4f5b0', '#4fb58a'], make(g) {
  g.add(mesh(rbox(12, .4, 5, .15), mat('#8a5a3c'), 0, -.2, 0));
  g.add(at(mesh(rbox(3.7, 2.1, .2, .1), mat('#d99a62')), .1, 1.9, -.9), at(mesh(rbox(3.4, 1.8, .2, .06), mat('#1f5b50')), .1, 1.9, -.84)); g.add(at(label('2NH₃', { bg: null, ink: '#ffffff', h: 1.35 }), .1, 1.9, -.6));
  for (const [x, c] of [[-3, '#ff6b4a'], [-1.9, '#ffc23d'], [2.4, '#ff9ed2'], [3.5, '#ff6b4a']]) { const p = new T.Group(); p.add(lathe([[0, 0], [.32, 0], [.45, .6]], mat('#c8643f')), mesh(cyl(.42, .42, .06), mat('#4a2f22'), 0, .56, 0), mesh(cyl(.04, .05, .9), mat('#3f9b4a'), 0, 1, 0), mesh(sph(.2), mat('#ffe27a'), 0, 1.5, .1));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const l = mesh(sph(.18, 14, 10), mat(c)); l.scale.z = .5; p.add(at(l, Math.cos(a) * .3, 1.5 + Math.sin(a) * .3, 0)); }
    for (const s of [-1, 1]) { const l = mesh(sph(.22, 14, 10), mat('#58c468')); l.scale.set(1.3, .3, .6); l.rotation.z = s * .5; p.add(at(l, s * .25, .85, 0)); } g.add(at(p, x, 0, .5)); }
  const bag = mesh(rbox(1, 1.1, .6, .22), mat('#fff3df')); g.add(at(bag, .3, .5, .9)); } });
/* 5 ozone on the roof */
D.push({ bg: ['#5a7bf0', '#a9e4ff'], make(g) {
  g.add(mesh(rbox(12, .5, 5, .1), mat('#c8643f'), 0, -.4, 0)); for (let i = 0; i < 9; i++) g.add(mesh(rbox(1.2, .3, 1, .12), mat(i % 2 ? '#e07a4c' : '#d06a40'), -5 + i * 1.25, 0, 1.6));
  const m = Z.makeModel('O3', 1.55); m.rotation.y = -.35; g.add(at(m, 0, 2, 0), at(halo('#ffffff', 6, .35), 0, 2, -1));
  for (const [x, y, s] of [[-3.4, 2.6, .6], [3.5, 3, .7], [3, 1, .45]]) for (let i = 0; i < 4; i++) g.add(mesh(sph(s * (1 - i % 2 * .3)), mat('#ffffff', { roughness: 1 }), x + (i - 1.5) * s * .9, y + (i % 2) * .15, -1.6));
  g.add(mesh(cyl(.05, .05, 2), mat('#8d979b'), -2.6, .8, .5), mesh(cyl(.05, .05, 1.1), mat('#8d979b'), -2.6, 1.6, .5)); g.children.at(-1).rotation.z = PI / 2; } });
/* 6 magnet */
D.push({ bg: ['#ffc9a8', '#7a5cc0'], make(g) {
  g.add(table('#4a6b74'));
  const mg = new T.Group(); mg.add(mesh(new T.TorusGeometry(.75, .27, 18, 40, PI), mat('#ff4d4d', { roughness: .25 }), 0, .6, 0)); for (const s of [-1, 1]) mg.add(mesh(cyl(.27, .27, .7), mat('#ff4d4d', { roughness: .25 }), s * .75, .25, 0), mesh(cyl(.275, .275, .35), mat('#eef2f3', { metalness: .4 }), s * .75, -.25, 0));
  mg.rotation.z = .12; g.add(at(mg, .9, 2.5, .2));
  const lump = mesh(new T.IcosahedronGeometry(.85, 1), mat('#24272c', { flatShading: true, roughness: .6 })); lump.scale.y = .7; g.add(at(lump, .9, .5, .3));
  for (const [x, z, c] of [[-2.6, .2, '#f5cf3a'], [-1.4, 1, '#8d979b']]) { const p = mesh(new T.ConeGeometry(.7, .7, 24), mat(c, { roughness: 1 })); g.add(at(p, x, .35, z)); for (let i = 0; i < 16; i++) g.add(mesh(sph(.05, 8, 6), mat(c), x + Math.cos(i * 2.4) * (.7 + i % 4 * .1), .04, z + Math.sin(i * 2.4) * .8)); }
  g.add(at(label('?', { bg: null, ink: '#fff3df', h: 1 }), 2.5, 2.1, .4)); } });
/* 7 energy drink */
D.push({ bg: ['#ffe39a', '#ff8fb8'], make(g) {
  g.add(table('#6a4fb0'));
  const can = new T.Group(); can.add(mesh(cyl(.78, .78, 2.3, 48), mat('#1fb7a6', { roughness: .2, metalness: .3 }), 0, 1.35, 0), mesh(cyl(.65, .78, .18, 48), mat('#dfe8ea', { metalness: .5, roughness: .25 }), 0, 2.58, 0), mesh(cyl(.78, .65, .18, 48), mat('#dfe8ea', { metalness: .5, roughness: .25 }), 0, .1, 0));
  const b = mesh(Z.boltGeo(), glow('#ffc23d', .4)); b.scale.setScalar(1.05); can.add(at(b, 0, 1.75, .8)); can.add(at(label('C₆H₁₂O₆', { h: .44 }), 0, .75, 1.0)); can.rotation.z = -.06; g.add(at(can, -.3, 0, .2));
  const gl = new T.Group(); gl.add(lathe([[0, 0], [.5, 0], [.62, 1.6]], glass()), mesh(cyl(.55, .48, 1.1), mat('#ffb03d', { transparent: true, opacity: .85 }), 0, .6, 0)); bubbles(gl, 14, .4, .3, 1.5); const st = mesh(cyl(.05, .05, 2.2), mat('#ff6b4a'), .15, 1.3, 0); st.rotation.z = -.2; gl.add(st); g.add(at(gl, 1.8, 0, .3));
  for (let i = 0; i < 3; i++) { const c = mesh(rbox(.5, .5, .5, .06), mat('#ffffff')); c.rotation.y = i; g.add(at(c, -2.4 + (i % 2) * .62 + (i === 2 ? .3 : 0), i === 2 ? .75 : .25, .5)); } } });
/* 8 burning magnesium on an open scale */
D.push({ bg: ['#2a4a78', '#8fd0ff'], make(g) {
  g.add(table('#33535c'));
  g.add(mesh(rbox(3, .7, 2, .16), mat('#fff3df'), 0, .4, 0), at(mesh(rbox(1.5, .42, .1, .04), mat('#12343b')), 0, .4, 1.0), mesh(cyl(.2, .2, .3), mat('#8d979b'), 0, .85, 0));
  const up = mesh(new T.ConeGeometry(.17, .28, 3), glow('#58d66a', .7)); g.add(at(up, 0, .4, 1.1));
  g.add(at(lathe([[0, .05], [1.2, .05], [1.4, .25], [1.42, .2], [1.2, 0], [0, 0]], mat('#c9d4d6', { metalness: .3, side: T.DoubleSide })), 0, 1, 0));
  const cv = new T.CatmullRomCurve3([[-.7, 1.2, 0], [-.3, 1.6, .2], [.1, 1.3, 0], [.5, 1.8, -.1]].map(p => new T.Vector3(...p))); const r = mesh(new T.TubeGeometry(cv, 40, .08, 6), mat('#dfe8ea', { metalness: .5 })); g.add(r);
  g.add(at(halo('#ffffff', 4.8, 1), .5, 1.9, 0), at(halo('#bfe6ff', 7, .6), .5, 1.9, 0), mesh(sph(.24), new T.MeshBasicMaterial({ color: '#ffffff' }), .5, 1.9, 0));
  for (let i = 0; i < 22; i++) { const a = i * 2.4, d = .8 + (i % 5) * .22; const s = mesh(rbox(.07, .07, .07, .02), new T.MeshBasicMaterial({ color: i % 2 ? '#fff2b8' : '#ffffff' })); g.add(at(s, .5 + Math.cos(a) * d, 1.9 + Math.sin(a) * d * .8, .3)); }
  for (const [x, y] of [[-2.7, 2.6], [-2.5, 1.3], [2.8, 1.2]]) for (const s of [-1, 1]) g.add(mesh(sph(.24), mat('#e8463c', { roughness: .25 }), x + s * .2, y + s * .06, .2)); } });
/* 10 car park: CO next to CO2 (kept last in the list below) */
const garage = { bg: ['#ffb27a', '#5b5f94'], make(g) {
  g.add(at(mesh(rbox(12, .4, 6, .1), mat('#6b7280', { roughness: 1 })), 0, -.2, 0)); for (const x of [-4.2, -.3, 3.6]) g.add(mesh(rbox(.12, .02, 3, .01), mat('#fff3df'), x, .02, .6));
  const car = new T.Group(); car.add(mesh(rbox(3, .75, 1.5, .25), mat('#ff6b4a', { roughness: .25 }), 0, .7, 0), mesh(rbox(1.75, .75, 1.3, .28), mat('#bff3ff', { roughness: .1 }), -.1, 1.3, 0), mesh(rbox(1.5, .14, 1.2, .06), mat('#ff6b4a', { roughness: .25 }), -.1, 1.68, 0));
  for (const x of [-.95, .95]) for (const z of [-.7, .7]) { const w = mesh(cyl(.36, .36, .26, 28), mat('#1f2a33'), x, .36, z), h = mesh(cyl(.17, .17, .28, 20), mat('#dfe8ea', { metalness: .4 }), x, .36, z); w.rotation.x = h.rotation.x = PI / 2; car.add(w, h); }
  car.add(mesh(sph(.14), glow('#ffe27a', .8), -1.46, .78, .45)); const ex = mesh(cyl(.08, .08, .4), mat('#8d979b', { metalness: .6 }), 1.6, .4, .4); ex.rotation.z = PI / 2; car.add(ex); g.add(at(car, -2.1, 0, .2));
  [[0, .55, .2], [.4, .75, .27], [.9, 1, .34]].forEach(([x, y, s]) => g.add(mesh(sph(s), mat('#c9ced6', { roughness: 1 }), x, y, .5)));
  const a = Z.makeModel('CO', .62), b = Z.makeModel('CO2', .95); g.add(at(a, 1.75, 2.5, .4), at(b, 3.3, 1.35, .6)); } };
/* 9 lab bottle */
D.push({ bg: ['#e4d4ff', '#5fb8c8'], make(g) {
  g.add(table('#e9e2d2'));
  const b = new T.Group(); b.add(lathe([[0, 0], [.98, 0], [1.05, .15], [1.05, 1.5], [.45, 2.1], [.45, 2.5]], mat('#c97a3a', { transparent: true, opacity: .72, roughness: .1 })), mesh(cyl(.92, .92, 1), mat('#ffffff', { roughness: 1 }), 0, .6, 0), mesh(cyl(.52, .52, .4), mat('#12343b'), 0, 2.6, 0)); b.add(at(label('Ca(OH)₂', { h: .72 }), 0, .95, 1.15)); g.add(at(b, 0, 0, .2));
  [['#ff7d5c', -2.5], ['#ffc23d', -1.8], ['#4f9dff', 2.3], ['#58d66a', 3]].forEach(([c, x]) => { const t = tube(c, 1.2, .5); g.add(at(t, x, .9, -.3)); });
  for (const x of [-2.15, 2.65]) g.add(mesh(rbox(1.6, .16, .9, .06), mat('#d99a62'), x, .75, -.3), mesh(rbox(1.6, .2, .9, .06), mat('#d99a62'), x, .1, -.3)); } });
D.push(garage);
})();
