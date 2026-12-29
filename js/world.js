/* The planet: ground, sky, plants, lights. Map is x -10..10, z -18..18 (start is at +z). */
(function () {
const Z = window.Z, T = THREE, { mat, newMat, mesh, halo } = Z, PI = Math.PI;
Z.toWorld = ([px, py]) => ({ x: (px - 400) / 40, z: py / 40 - 18 });
Z.BOUND = { x: 9.3, z0: -17.3, z1: 17.2 };
const SHIP = Z.SHIP_AT = { x: -6.3, z: 11.6 };

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
function height(x, z) {
  const e = Math.max(0, Math.abs(x) - 11, -z - 19.5, (z - 19) * .5) / 11, k = Math.min(1, e);
  const south = z > 10 ? Math.max(.12, 1 - (z - 10) / 12) : 1;
  return smooth(k) * (2.2 + noise(x * .22, z * .22) * 6.5) * south + noise(x * .5, z * .5) * .7 * Math.min(1, e * 4) * south;
}
/* soft path that links the start to every capsule */
const PATH = [[400, 1330], ...Z.QUESTIONS.map(q => q.at).sort((a, b) => b[1] - a[1])].map(Z.toWorld);
function pathDist(x, z) {
  let d = 99;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], vx = b.x - a.x, vz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz)));
    d = Math.min(d, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
  }
  return d;
}

Z.makeWorld = function (scene) {
  const W = {};
  scene.fog = new T.Fog('#e39a86', 30, 78);

  /* light */
  scene.add(new T.HemisphereLight('#ffe3cf', '#2c6f80', 1.15));
  const sun = W.sun = new T.DirectionalLight('#ffe2b8', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 4; sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(sun, sun.target);
  W.follow = (x, z) => { const s = 28 / 1536, X = Math.round(x / s) * s, Zz = Math.round(z / s) * s; sun.target.position.set(X, 0, Zz - 2); sun.position.set(X - 11, 18, Zz + 5); };

  /* ground */
  const g = new T.PlaneGeometry(90, 100, 180, 200); g.rotateX(-PI / 2); g.translate(0, 0, -10);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color(), c2 = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (hash(i, 1) - .5) * .25, z = p.getZ(i) + (hash(i, 2) - .5) * .25, h = height(x, z);
    p.setXYZ(i, x, h, z);
    c.set('#2b8f8c').lerp(c2.set('#1c6b78'), noise(x * .35, z * .35)).lerp(c2.set('#46b59c'), noise(x * .9 + 9, z * .9) * .35);
    const d = pathDist(x, z) + noise(x * 1.3, z * 1.3) * .7;
    if (d < 1.7) c.lerp(c2.set('#e9bf8e'), .62 * smooth(Math.min(1, (1.7 - d) / .8)));
    if (h > .05) c.lerp(c2.set('#c25f56').lerp(new T.Color('#f0a070'), Math.min(1, h / 8)), Math.min(1, h / 1.6));
    c.offsetHSL(0, 0, (hash(i, 7) - .5) * .025);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const ground = W.ground = new T.Mesh(flat, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })); ground.receiveShadow = true; scene.add(ground);

  /* sky */
  const sky = new T.Mesh(new T.SphereGeometry(180, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;void main(){float h=v.y;vec3 a=vec3(.89,.60,.52),b=vec3(.62,.36,.56),c=vec3(.17,.19,.42),d=vec3(.05,.08,.22);
      vec3 k=mix(a,b,smoothstep(-.02,.16,h));k=mix(k,c,smoothstep(.12,.42,h));k=mix(k,d,smoothstep(.4,.95,h));gl_FragColor=vec4(k,1.);}`
  })); scene.add(sky); W.sky = sky;
  const sp = [], N = 700; for (let i = 0; i < N; i++) { const a = hash(i, 3) * PI * 2, y = .1 + hash(i, 4) * .9, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 170, y * 170, Math.sin(a) * r * 170); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  sky.add(new T.Points(sg, new T.PointsMaterial({ color: '#fff6e0', size: 2.4, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })));
  const planet = new T.Group(), pm = new T.MeshStandardMaterial({ color: '#ff9e7a', roughness: .9, fog: false, emissive: '#7a3550', emissiveIntensity: .5 });
  planet.add(new T.Mesh(new T.SphereGeometry(9, 40, 28), pm)); const ring = new T.Mesh(new T.RingGeometry(12, 17, 64), new T.MeshBasicMaterial({ color: '#ffd9ae', side: T.DoubleSide, transparent: true, opacity: .6, fog: false })); ring.rotation.set(1.25, .25, 0); planet.add(ring);
  planet.position.set(-46, 38, -108); scene.add(planet);
  const earth = W.earth = Z.makeEarth(6.5); earth.position.set(13, 27, -92); scene.add(earth);

  /* scatter helper */
  const free = (x, z, r) => PATH.every(q => Math.hypot(q.x - x, q.z - z) > r) && Math.hypot(SHIP.x - x, SHIP.z - z) > 2.6;
  const o = new T.Object3D();
  function scatter(geo, material, n, place, colors) {
    const m = new T.InstancedMesh(geo, material, n); let k = 0;
    for (let i = 0; i < n * 8 && k < n; i++) { const q = place(i); if (!q) continue; o.position.set(q.x, height(q.x, q.z) + (q.y || 0), q.z); o.rotation.set(q.rx || 0, hash(i, 21) * 6.28, q.rz || 0); o.scale.set(q.s, q.sy || q.s, q.s); o.updateMatrix(); m.setMatrixAt(k, o.matrix); if (colors) m.setColorAt(k, c.set(colors[i % colors.length])); k++; }
    m.count = k; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  }
  const inMap = (i, s) => ({ x: (hash(i, s) - .5) * 21, z: (hash(i, s + 1) - .5) * 37 });
  const outMap = (i, s) => { const a = hash(i, s), b = hash(i, s + 1); return i % 3 ? { x: (a < .5 ? -1 : 1) * (10.6 + b * 9), z: hash(i, s + 2) * 48 - 32 } : { x: (a - .5) * 44, z: -19 - b * 14 }; };

  const rock = new T.IcosahedronGeometry(1, 1), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = .78 + noise(x * 2 + 5, y * 2 + z * 3 + 9) * .5; rp.setXYZ(i, x * k, y * k * .75, z * k); }
  rock.computeVertexNormals();
  const rockM = new T.MeshStandardMaterial({ roughness: .9, flatShading: true });
  scatter(rock, rockM, 60, i => { const q = outMap(i, 31); q.s = .6 + hash(i, 35) * 1.7; return q; }, ['#b9574f', '#d5735a', '#8f4a5c']);
  scatter(rock, rockM, 26, i => { const q = inMap(i, 41); if (!free(q.x, q.z, 2.3)) return; q.s = .14 + hash(i, 44) * .24; return q; }, ['#d5735a', '#e9bf8e', '#7a5a80']);

  /* crystals */
  const cr = []; [[0, 0, 0, 1], [.32, .1, .45, .62], [-.3, .15, -.42, .7], [.05, -.3, .3, .5]].forEach(([x, z, r, s]) => { const q = new T.CylinderGeometry(.0, .24, .5, 6); q.translate(0, 1.35, 0); const w = new T.CylinderGeometry(.24, .17, 1.1, 6); w.translate(0, .55, 0); for (const e of [q, w]) { e.scale(s, s, s); e.rotateZ(-r); e.translate(x, -.05, z); cr.push(e); } });
  const crystal = T.mergeGeometries(cr);
  scatter(crystal, new T.MeshStandardMaterial({ roughness: .15, flatShading: true, emissive: '#ff5a7a', emissiveIntensity: .22 }), 40, i => { const q = outMap(i, 51); q.s = .9 + hash(i, 54) * 2; return q; }, ['#ff7a8a', '#ffb07a', '#8ff0df']);
  scatter(crystal, new T.MeshStandardMaterial({ roughness: .15, flatShading: true, emissive: '#2ee6c8', emissiveIntensity: .25 }), 14, i => { const q = inMap(i, 61); if (!free(q.x, q.z, 2.6)) return; q.s = .4 + hash(i, 64) * .4; return q; }, ['#8ff0df', '#b7fff2']);

  /* puffy trees */
  const trunk = new T.CylinderGeometry(.09, .17, 1.8, 10); trunk.translate(0, .9, 0);
  const puff = T.mergeGeometries([[0, 2.2, 0, .8], [.55, 1.85, .1, .5], [-.5, 1.9, .2, .52], [.05, 2.7, -.1, .5]].map(([x, y, z, r]) => { const q = new T.SphereGeometry(r, 18, 14); q.translate(x, y, z); return q; }));
  const treeAt = i => { const q = outMap(i, 71); q.s = .8 + hash(i, 75) * 1.1; if (q.z > 13 && Math.abs(q.x) < 14) return; return q; };
  scatter(trunk, mat('#7d4a5c'), 34, treeAt); scatter(puff, new T.MeshStandardMaterial({ roughness: .85 }), 34, treeAt, ['#ff8a6b', '#ffb35c', '#f0709a']);

  /* grass tufts: they duck when Zick flies over */
  const blade = T.mergeGeometries([-.5, 0, .5].map((r, i) => { const q = new T.ConeGeometry(.055, .42 + (i === 1 ? .14 : 0), 5); q.translate(0, .2, 0); q.rotateZ(r); return q; }));
  const tufts = []; for (let i = 0; tufts.length < 230 && i < 900; i++) { const q = inMap(i, 81); if (pathDist(q.x, q.z) < 1.1) continue; tufts.push({ ...q, s: .7 + hash(i, 84) * .9, r: hash(i, 85) * 6.28, b: 0 }); }
  const tm = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ roughness: .8 }), tufts.length); tm.receiveShadow = true; tm.frustumCulled = false; scene.add(tm);
  const setT = (t, i) => { o.position.set(t.x, height(t.x, t.z), t.z); o.rotation.set(t.b * .9, t.r, 0); o.scale.set(t.s * (1 + t.b * .4), t.s * (1 - t.b * .6), t.s * (1 + t.b * .4)); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); };
  tufts.forEach((t, i) => { setT(t, i); tm.setColorAt(i, c.set(['#6fdcb0', '#4cc7a4', '#a5e88f'][i % 3])); });

  /* craters */
  const cg = new T.LatheGeometry([[.55, .02], [.8, .16], [1, .2], [1.25, .06], [1.4, -.02]].map(q => new T.Vector2(...q)), 28);
  scatter(cg, new T.MeshStandardMaterial({ color: '#2a8385', roughness: 1, flatShading: true, side: T.DoubleSide }), 7, i => { const q = inMap(i, 91); if (!free(q.x, q.z, 3) || pathDist(q.x, q.z) < 2) return; q.s = .6 + hash(i, 94) * .6; return q; });

  /* rocket */
  const ship = W.ship = Z.makeShip(); scene.add(ship);
  W.crashShip = () => { ship.visible = true; ship.position.set(SHIP.x, -.55, SHIP.z); ship.rotation.set(-.18, .5, .42); ship.scale.setScalar(1); ship.flame.visible = false; };
  W.crashShip();
  const dent = new T.Mesh(cg, mat('#8a5560', { side: T.DoubleSide, flatShading: true })); dent.position.set(SHIP.x + .2, 0, SHIP.z); dent.scale.setScalar(1.55); dent.receiveShadow = true; scene.add(dent);

  W.update = (t, dt, px, pz) => {
    earth.ball.rotation.y = t * .06; planet.rotation.y = t * .02;
    let dirty = false;
    for (let i = 0; i < tufts.length; i++) { const q = tufts[i], d = Math.hypot(q.x - px, q.z - pz), b = d < 1 ? 1 - d : 0; if (b || q.b > .01) { q.b += (b - q.b) * Math.min(1, dt * (b > q.b ? 18 : 5)); setT(q, i); dirty = true; } }
    if (dirty) tm.instanceMatrix.needsUpdate = true;
  };
  W.height = height;
  return W;
};
})();
