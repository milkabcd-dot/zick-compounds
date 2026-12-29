/* Game loop, camera, rules. Rules match the original game:
   2 sparks open a riddle, antimatter steals 2, a star gives +2 and 50 points, each riddle fills an equal part of the tank,
   and solving one on the first try adds 50 points. */
(async function () {
const Z = window.Z, T = THREE, $ = id => document.getElementById(id), PI = Math.PI, U = Z.ui, A = Z.audio, O = Z.onb, sfx = A.fx;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const angMix = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const V = (x, y, z) => new T.Vector3(x, y, z);

/* ---------- renderer ---------- */
let R;
try { R = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { return fatal(e.message); }
try { await Promise.race([Promise.all([document.fonts.load('800 40px Rubik', 'H2?'), document.fonts.load('800 40px Rubik', 'זיק')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
let ratio = Math.min(devicePixelRatio || 1, 2);
R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.08;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .3, 260);
scene.environment = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .38;
const W = Z.makeWorld(scene), F = Z.makeFX(scene, cam), zick = Z.makeZick(); scene.add(zick.root);
const B = Z.BOUND, START = { x: 0, z: 15.25 };

/* ---------- state ---------- */
let mode = 'onboard', items = [], bat = 0, sparks = 0, score = 0, safe = 0, chain = 0, chainT = 0, t = 0, moved = false, focus = null, firstHit = true, lockT = 0, run = 0;
const stats = { right: 0, asked: 0, by: {} };
const p = { x: -3.6, z: 13.4, vx: 0, vz: 0, face: .4, goal: null, sq: 0, sqv: 0, hop: 0, spin: 0, slump: 0, hide: false };
const kick = v => { p.sqv += v; };
const zAt = (y = 1) => V(p.x, y + p.hop, p.z);

function spawn(o, far) {
  for (let i = 0; i < 30; i++) { o.x = rnd(-8.8, 8.8); o.z = rnd(-16.5, 15); if (Math.hypot(o.x - p.x, o.z - p.z) > far && items.every(m => m.t !== 'm' || Math.hypot(o.x - m.x, o.z - m.z) > 1.7) && Math.hypot(o.x - Z.SHIP_AT.x, o.z - Z.SHIP_AT.z) > 2.2) break; }
  const s = { s: [.45, .85], h: [1.6, 2.8], e: [.35, .7] }[o.t], v = rnd(...s), a = rnd(0, 6.28); o.vx = Math.cos(a) * v; o.vz = Math.sin(a) * v; o.k = 0; o.pull = false;
}
function make(type, q, i) {
  const g = type === 's' ? Z.makeSpark() : type === 'h' ? Z.makeAnti() : type === 'e' ? Z.makeStar() : Z.makeCapsule(q);
  const o = { t: type, g, q, i, ph: rnd(0, 6.28), k: 0, x: 0, z: 0, vx: 0, vz: 0, delay: 0 }; scene.add(g); return o;
}
const SIZE = { s: .82, h: .95, e: .85, m: 1 };
function dispose(g) { scene.remove(g); g.traverse(n => { if (n.isSprite) { if (n.material.map && n.material.map.image && n.material.map.image.width !== 128) n.material.map.dispose(); n.material.dispose(); } }); }
function reset() {
  items.forEach(o => { dispose(o.g); if (o.model) dispose(o.model); }); items = [];
  bat = sparks = score = stats.right = stats.asked = 0; Z.TOPICS.forEach(k => stats.by[k] = { ok: 0, tot: 0 });
  p.vx = p.vz = 0; safe = 0; moved = false; firstHit = true; chain = 0; focus = null; p.hide = false; p.slump = p.hop = p.spin = 0; zick.root.visible = true; zick.level(0); zick.mood('happy');
  Z.QUESTIONS.forEach((q, i) => { const o = make('m', q, i); Object.assign(o, Z.toWorld(q.at)); items.push(o); });
  for (const [k, n, far] of [['s', 24, 3], ['h', 8, 7], ['e', 6, 5]]) for (let i = 0; i < n; i++) { const o = make(k); spawn(o, far); items.push(o); }
  [[-1.5, 11.9], [1.6, 11.2]].forEach(([x, z]) => { const o = make('s'); Object.assign(o, { x, z, vx: .15, vz: -.1 }); items.push(o); });
  items.forEach(o => { o.k = 0; o.g.scale.setScalar(.0001); o.g.visible = false; o.g.position.set(o.x, 0, o.z); });
  W.crashShip();
}

/* ---------- guide arrow and touch marker ---------- */
const arrow = new T.Group(); { const s = new T.Shape(); s.moveTo(0, .5); s.lineTo(.42, -.32); s.lineTo(0, -.1); s.lineTo(-.42, -.32); s.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }), new T.MeshStandardMaterial({ color: '#ff6b4a', emissive: '#ff6b4a', emissiveIntensity: .7 })); m.rotation.x = PI / 2; m.castShadow = true; arrow.add(m); arrow.mat = m.material; } arrow.visible = false; scene.add(arrow);
let arrowA = 0;
const marker = new T.Mesh(new T.RingGeometry(.3, .4, 36), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false })); marker.rotation.x = -PI / 2; marker.visible = false; scene.add(marker);

/* ---------- onboarding stage (props seen behind the pages) ---------- */
const stage = new T.Group(); scene.add(stage);
const dCap = Z.makeCapsule(Z.QUESTIONS[0]); dCap.position.set(4.6, 0, 9.6); const dS = [Z.makeSpark(), Z.makeSpark()], dAnti = Z.makeAnti(), dStar = Z.makeStar(); stage.add(dCap, ...dS, dAnti, dStar);
const PAGE = [
  { at: [-4.7, 1.6, 12.6], dir: [.34, .24, 1], h: 5.2, w: 5.6, z: [-3.5, 13.6], f: .45, m: 'off' },
  { at: [-.6, 3.3, 8], dir: [-.13, -.05, 1], h: 8.4, w: 6, z: [-2, 10.6], f: PI - .15, m: 'wow' },
  { at: [1.2, .7, 10.6], dir: [0, .85, 1], h: 6.4, w: 6.6, z: null, f: 0, m: 'happy' },
  { at: [3.7, 1.6, 10], dir: [-.12, .3, 1], h: 4.8, w: 5.6, z: [2.5, 10.7], f: .7, m: 'happy' },
  { at: [.2, 1.15, 9], dir: [0, .3, 1], h: 4, w: 6.4, z: [.2, 8.8], f: 0, m: 'wow' },
  { at: [0, 1.7, 14], dir: [.16, .3, 1], h: 5.2, w: 5, z: [START.x, START.z], f: PI, m: 'happy' }
];
let wake = 0, woke = false;
function stageUpdate(d) {
  const i = Math.round(O.pos), P = PAGE[clamp(i, 0, 5)]; wake += d;
  if (!woke && (wake > 1.7 || i > 0)) { woke = true; kick(7); F.burst({ at: zAt(1.9), n: 14, colors: ['#5dffe2', '#ffffff'], speed: 2.4, up: 3, size: .07 }); }
  zick.mood(i === 0 ? (woke ? 'sad' : 'off') : P.m);
  if (P.z) { p.goal = { x: P.z[0], z: P.z[1], f: i === 4 ? Math.sin(t * 1.7) * .7 : P.f }; }
  else { const a = t * 1.5; p.goal = { x: 1.2 + Math.cos(a) * 1.9, z: 10.8 + Math.sin(a * 2) * .9 + .1, run: true }; }
  const show = (g, on, k = 1) => { g.k = mix(g.k || 0, on ? k : 0, Math.min(1, d * 7)); g.visible = g.k > .01; g.scale.setScalar(Math.max(.001, g.k)); };
  /* capsule demo loop */
  const near3 = Math.abs(O.pos - 3) < .8, c = (t % 4) / 4, fly = clamp((c - .3) / .16, 0, 1), opened = c > .5 && c < .94;
  show(dCap, near3); dCap.charge(c > .47 && c < .94 ? 2 : c > .42 && c < .94 ? 1 : 0); dCap.top.position.y = mix(dCap.top.position.y, opened ? .55 : 0, Math.min(1, d * 9)); dCap.tag.position.y = 3.05 + dCap.top.position.y; dCap.tint(opened ? '#58d66a' : null); dCap.mark.material.rotation = Math.sin(t * 3) * .12;
  if (near3 && opened && !dCap.was) { F.ring({ x: 4.6, y: .2, z: 9.6 }, '#ffc23d', 3); F.burst({ at: V(4.6, 1.5, 9.6), n: 18, colors: ['#ffc23d', '#fff'], speed: 3, up: 4, size: .08 }); } dCap.was = opened;
  dS.forEach((s, k) => { const a = t * 1.6 + k * PI, e = Z.ease.io(clamp(fly * 1.15 - k * .15, 0, 1)); s.position.set(mix(p.x + Math.cos(a) * 1.05, 4.6 + (k ? .3 : -.3), e), mix(1.25 + Math.sin(a * 2) * .15, .35, e) + Math.sin(e * PI) * 1.1, mix(p.z + Math.sin(a) * .8, 10.6, e)); show(s, near3 && c < .47, .7 - e * .4); s.spin.rotation.y = t * 3; });
  const near4 = Math.abs(O.pos - 4) < .8; show(dAnti, near4, 1.1); show(dStar, near4, .9);
  dAnti.position.set(1.95, 1.15 + Math.sin(t * 3) * .1, 9.6); dStar.position.set(-1.6, 1.2 + Math.sin(t * 2.4 + 1) * .12, 9.6); spinItem('h', dAnti, t); spinItem('e', dStar, t);
  if (O.pos < .7 && Math.random() < d * 5) smoke();
}
const smoke = () => F.burst({ at: V(-7.3, 3.4, 11.2), n: 1, colors: ['#6b5a70', '#8a7584'], speed: .3, up: 1.6, size: .2, life: 2, grav: -.5, grow: 2.2 });
function spinItem(k, g, a) { if (k === 'h') { g.spikes.rotation.set(a * .9, a * 1.3, 0); g.spikes.scale.setScalar(1 + Math.sin(a * 6) * .07); } else { g.spin.rotation.y = Math.sin(a * (k === 'e' ? 1.8 : 2.6)) * .75; g.spin.rotation.x = -.3; } }

/* ---------- camera: a pose is a point to frame, a direction, and how much must fit ---------- */
const pose = { at: V(0, 0, 0), dir: V(0, 0, 1), h: 5, w: 5 }, cur = { pos: V(0, 5, 24), look: V(0, 1, 10), sx: 0, sy: 0 }; let rate = 5, override = null, snap = true;
function free() { /* part of the screen that panels leave visible */
  const w = innerWidth, h = innerHeight, side = w / h > 1.15; let el = null;
  if (O.open) el = $('card'); else if (U.sheetOpen) el = $('sheet');
  if (!el) return { x: 1, y: 1 };
  return side ? { x: 1 - el.offsetWidth / w, y: 1 } : { x: 1, y: Math.max(.2, 1 - (el.offsetHeight - 14) / h) };
}
function setPose(at, dir, h, w) { pose.at.set(...at); pose.dir.set(...dir).normalize(); pose.h = h; pose.w = w; }
function camera(dt) {
  if (mode === 'onboard') { const a = clamp(Math.floor(O.pos), 0, 4), k = Z.ease.io(clamp(O.pos - a, 0, 1)), P = PAGE[a], Q = PAGE[a + 1], m = n => P[n].map((v, i) => mix(v, Q[n][i], k)); setPose(m('at'), m('dir'), mix(P.h, Q.h, k), mix(P.w, Q.w, k)); }
  else if (override) override();
  else if (focus) setPose([focus.x, focus.hi ? 2.1 : 1.5, focus.z], [-.1, .32, 1], focus.hi ? 5.8 : 5, 5.6);
  else setPose([p.x * .86 + p.vx * .16, .8, p.z - (cam.aspect < 1 ? 4.4 : 2.4) + p.vz * .12], [0, 1.02, 1], 11.5, 9);
  const f = free(), tan = Math.tan(cam.fov * PI / 360), D = Math.max(pose.h / (2 * tan * f.y), pose.w / (2 * tan * cam.aspect * f.x));
  const want = pose.at.clone().addScaledVector(pose.dir, D); if (want.y < .6) want.y = .6;
  const k = snap ? 1 : 1 - Math.exp(-dt * rate); snap = false;
  cur.pos.lerp(want, k); cur.look.lerp(pose.at, k); const ks = 1 - Math.exp(-dt * Math.max(3, rate));
  cur.sx = mix(cur.sx, (1 - f.x) / 2, ks); cur.sy = mix(cur.sy, (1 - f.y) / 2, ks);
  const s = F.offset(t); cam.position.set(cur.pos.x + s.x, cur.pos.y + s.y, cur.pos.z); cam.lookAt(cur.look.x + s.x * .6, cur.look.y + s.y * .6, cur.look.z);
  cam.setViewOffset(innerWidth, innerHeight, cur.sx * innerWidth, cur.sy * innerHeight, innerWidth, innerHeight); W.sky.position.copy(cam.position);
}
function resize() { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight, false); }
addEventListener('resize', resize); resize();

/* ---------- input ---------- */
const keys = {}, ptr = { on: false, x: 0, y: 0 }, ray = new T.Raycaster(), floor = new T.Plane(V(0, 1, 0), 0), hitP = V(0, 0, 0), KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
const view = $('view');
view.addEventListener('pointerdown', e => { if (mode !== 'play') return; view.setPointerCapture(e.pointerId); ptr.on = true; ptr.x = e.clientX; ptr.y = e.clientY; });
view.addEventListener('pointermove', e => { if (ptr.on) { ptr.x = e.clientX; ptr.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => ptr.on = false);
addEventListener('keydown', e => { if (mode === 'play' && KEYS.includes(e.code)) { e.preventDefault(); keys[e.code] = 1; } });
addEventListener('keyup', e => delete keys[e.code]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; ptr.on = false; });
const stop = () => { for (const k in keys) delete keys[k]; ptr.on = false; p.goal = null; };

/* ---------- Zick ---------- */
function moveZick(d) {
  let dx = 0, dz = 0, sp = 5.5;
  if (mode === 'play') {
    dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); dz = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); marker.visible = false;
    if (ptr.on) { ray.setFromCamera({ x: ptr.x / innerWidth * 2 - 1, y: 1 - ptr.y / innerHeight * 2 }, cam); if (ray.ray.intersectPlane(floor, hitP)) { marker.visible = true; marker.position.set(hitP.x, .08, hitP.z); marker.scale.setScalar(1 + Math.sin(t * 9) * .12); dx = hitP.x - p.x; dz = hitP.z - p.z; if (Math.hypot(dx, dz) < .22) dx = dz = 0; } }
    if ((dx || dz) && !moved) { moved = true; $('coach').classList.remove('on'); }
  } else { marker.visible = false; if (p.goal) { dx = p.goal.x - p.x; dz = p.goal.z - p.z; const L = Math.hypot(dx, dz); sp = Math.min(p.goal.sp || 6, L * 5); if (L < .05) dx = dz = 0; } }
  const L = Math.hypot(dx, dz), tx = L ? dx / L * sp : 0, tz = L ? dz / L * sp : 0, k = 1 - Math.exp(-d * 11);
  p.vx = mix(p.vx, tx, k); p.vz = mix(p.vz, tz, k); p.x += p.vx * d; p.z += p.vz * d;
  if (mode === 'play') { p.x = clamp(p.x, -B.x, B.x); p.z = clamp(p.z, B.z0, B.z1); const S = Z.SHIP_AT, a = p.x - S.x, b = p.z - S.z, q = Math.hypot(a, b); if (q < 2 && q) { p.x = S.x + a / q * 2; p.z = S.z + b / q * 2; } }
  const v = Math.hypot(p.vx, p.vz);
  if (v > .6) p.face = angMix(p.face, Math.atan2(p.vx, p.vz), 1 - Math.exp(-d * 12)); else if (p.goal && p.goal.f !== undefined) p.face = angMix(p.face, p.goal.f, 1 - Math.exp(-d * 7));
  if (v > 2.5 && Math.random() < d * 22) F.burst({ at: V(p.x - p.vx * .06, .15, p.z - p.vz * .06), n: 1, colors: ['#9ff5e4', '#f3d9b0'], speed: .7, up: .9, size: .1, life: .5, grav: 1 });
  poseZick(d, v);
}
let blinkT = 2;
function poseZick(d, v) {
  p.sqv += (-p.sq * 260 - p.sqv * 13) * d; p.sq = clamp(p.sq + p.sqv * d, -.4, .4);
  const z = zick, off = z.now === 'off'; z.root.position.set(p.x, p.hop, p.z); z.root.rotation.y = p.face + p.spin;
  z.body.position.y = off ? -.22 : .16 + Math.sin(t * 4.2) * .06; z.body.scale.set(1 - p.sq * .6, 1 + p.sq, 1 - p.sq * .6); z.body.rotation.x = mix(z.body.rotation.x, clamp(v * .06, 0, .32) + p.slump * .25, Math.min(1, d * 9));
  z.head.rotation.x = p.slump * .4 + (off ? .35 : 0) - (mode === 'onboard' && Math.round(O.pos) === 1 ? .35 : 0); z.head.rotation.z = Math.sin(t * 2.1) * .04;
  const wave = mode === 'onboard' && O.pos > 4.6 || p.cheer > 0; if (p.cheer > 0) p.cheer -= d;
  z.arms[0].rotation.z = mix(z.arms[0].rotation.z, p.cheer > 0 ? -2.6 + Math.sin(t * 16) * .3 : -.25 - v * .06, Math.min(1, d * 10)); z.arms[1].rotation.z = mix(z.arms[1].rotation.z, wave ? 2.6 + Math.sin(t * 12) * .35 : .25 + v * .06, Math.min(1, d * 10));
  z.arms.forEach(a => a.rotation.x = mix(a.rotation.x, v * .1, Math.min(1, d * 8)));
  blinkT -= d; if (blinkT < 0) blinkT = rnd(1.8, 4.5); z.blink(blinkT < .12 ? .1 : 1);
  z.root.visible = !p.hide && !(mode === 'play' && safe > 0 && hurt && t * 14 % 2 < .8);
}
let hurt = false;

/* ---------- rules ---------- */
const pct = n => Math.round(n * 100 / Z.QUESTIONS.length);
const riddles = () => items.filter(o => o.t === 'm' && !o.done);
const goalText = () => sparks < 2 ? (sparks ? 'עוד ניצוץ אחד לפתיחת חידה' : 'אוספים 2 ניצוצות') : 'עוקבים אחרי החץ אל החידה';
const refreshCaps = () => items.forEach(o => o.t === 'm' && !o.done && o.g.charge(Math.min(2, sparks)));
function gain(o) {
  const at = V(o.x, 1.1, o.z), star = o.t === 'e'; chain = chainT > 0 ? chain + 1 : 0; chainT = 1.6;
  if (star) { sparks += 2; score += 50; sfx.star(); F.burst({ at, n: 34, colors: ['#ffcf1f', '#ffffff', '#ff9ed2'], speed: 4.5, up: 6, size: .12, life: 1 }); F.ring(at, '#ffe27a', 4); F.text(at, '+2', 'gold big'); F.shake(.22); A.buzz(25); p.cheer = .7; kick(9); }
  else { sparks++; score += 10; sfx.spark(chain); F.burst({ at, n: 12, colors: ['#ffc23d', '#fff2b8'], speed: 3, up: 4, size: .08, life: .6 }); F.ring({ x: o.x, y: .15, z: o.z }, '#ffc23d', 1.7, .4); F.text(at, chain > 0 ? '×' + (chain + 1) : '+1', 'gold'); A.buzz(10); kick(5); }
  F.toHud(at, 'assets/img/spark.webp', $('sparks')); 
  if (sparks >= 2 && sparks - (star ? 2 : 1) < 2) riddles().forEach(m => { m.pulse = 1; });
  refreshCaps(); spawn(o, 4); o.delay = .8;
}
function hit(o) {
  const lost = Math.min(2, sparks); sparks -= lost; safe = 1.6; hurt = true; chain = 0; const a = Math.atan2(p.x - o.x, p.z - o.z); p.vx = Math.sin(a) * 11; p.vz = Math.cos(a) * 11;
  sfx.hit(); A.buzz([40, 30, 60]); F.shake(.75); F.hitstop(.11); U.flash('#c22bd0'); kick(-12); zick.mood('dizzy'); F.wait(1.3).then(() => { if (mode === 'play') zick.mood('happy'); });
  F.burst({ at: zAt(), n: 22, colors: ['#f04bd8', '#5a1f86'], speed: 5, up: 4, size: .12 }); if (lost) { F.burst({ at: zAt(1.4), n: lost * 7, colors: ['#ffc23d'], speed: 5.5, up: 7, size: .14, life: 1.1 }); F.text(zAt(2.4), '−' + lost, 'bad big'); }
  o.grin = 1; o.vx = -Math.sin(a) * 2.2; o.vz = -Math.cos(a) * 2.2;
  U.toast(lost ? `אנטי־חומר גנב ${lost === 2 ? '2 ניצוצות' : 'ניצוץ אחד'}.${firstHit ? ' עוקפים את הסגולים מרחוק.' : ''}` : 'זה אנטי־חומר. עוקפים את הסגולים מרחוק.', 'bad', firstHit ? 3.6 : 2.2); firstHit = false; refreshCaps();
}
function locked(o) {
  if (t < lockT) return; lockT = t + 1.6; sfx.locked(); o.wob = 1; F.shake(.18); A.buzz(20); const n = 2 - sparks; o.g.tint('#ff3b3b'); F.wait(.45).then(() => !o.done && o.g.tint(null));
  F.text(V(o.x, 2.9, o.z), sparks + '/2', 'bad'); U.toast(n === 1 ? 'חסר ניצוץ אחד. החץ מראה איפה הוא.' : 'חסרים 2 ניצוצות. החץ מראה איפה הקרוב ביותר.');
  const s = nearest('s'); if (s) for (let i = 0; i < 3; i++) F.wait(i * .3 + .01).then(() => F.ring({ x: s.x, y: .15, z: s.z }, '#ffc23d', 2.6));
}
function nearest(k) { let b = null, m = 1e9; for (const o of items) if (o.t === k && !o.done && o.g.visible) { const q = Math.hypot(o.x - p.x, o.z - p.z); if (q < m) { m = q; b = o; } } return b; }

/* ---------- opening a riddle ---------- */
async function unlock(o) {
  mode = 'unlock'; stop(); $('coach').classList.remove('on'); $('hud').classList.add('off'); arrow.visible = false; const id = run;
  const side = p.x >= o.x ? 1 : -1; p.goal = { x: o.x + side * 1.75, z: o.z + 1.1, f: -side * .75, sp: 5 }; focus = { o, x: o.x + side * .55, z: o.z }; rate = 4;
  o.g.charge(0); await F.wait(.35);
  await Promise.all([0, 1].map(async i => {
    const s = Z.makeSpark(); s.scale.setScalar(.7); scene.add(s); const a = zAt(1.7), b = V(o.x + (i ? .3 : -.3), .35, o.z + 1); await F.wait(i * .22 + .01);
    await F.tween(.42, k => { s.position.lerpVectors(a, b, k); s.position.y += Math.sin(k * PI) * 1.5; s.spin.rotation.y = k * 14; s.scale.setScalar(.7 - k * .4); }, Z.ease.io);
    scene.remove(s); sfx.key(i); o.g.charge(i + 1); F.burst({ at: b, n: 10, colors: ['#ffc23d', '#fff'], speed: 2.5, up: 3, size: .07 }); F.shake(.14); o.wob = .6;
  }));
  if (id !== run) return; sparks -= 2; sfx.open(); F.ring({ x: o.x, y: .2, z: o.z }, '#ffc23d', 4); await F.wait(.3); mode = 'mission'; zick.mood('wow');
  U.question(o.q, o.i, stats, { wrong: () => wrong(o), retry: () => { o.g.tint(null); zick.mood('wow'); p.slump = 0; }, right: () => right(o), next: () => next(o) });
}
function wrong(o) {
  o.missed = true;
  sfx.wrong(); A.buzz([30, 40, 30]); F.shake(.5); F.hitstop(.08); U.flash('#d5303a'); o.wob = 1.5; o.g.tint('#ff3b3b'); zick.mood('sad'); kick(-10); F.tween(.5, k => p.slump = k);
  F.burst({ at: V(o.x, 2.4, o.z), n: 16, colors: ['#5b4a63', '#8a7584', '#ff6b6b'], speed: 1.5, up: 2, size: .1, life: 1.1, grav: -.4, grow: 1 });
}
function right(o) {
  const bonus = o.missed ? 0 : 50; o.done = true; score += 100 + bonus; const last = riddles().length === 0, solved = Z.QUESTIONS.length - riddles().length, gain = pct(solved) - pct(solved - 1); focus.hi = true; sfx.right(); A.buzz([20, 30, 20, 30, 60]); U.flash('#58d66a'); F.hitstop(.09, .15); F.shake(.35);
  const c = V(o.x, 1.7, o.z); zick.mood('happy'); p.slump = 0; p.cheer = 2.4; kick(10);
  F.tween(.75, (k, r) => { p.hop = Math.sin(r * PI) * 1.5; p.spin = k * PI * 2; }, Z.ease.io).then(() => { p.hop = p.spin = 0; kick(-9); F.ring({ x: p.x, y: .15, z: p.z }, '#9ff5e4', 2); });
  F.confetti(c); F.ring({ x: o.x, y: .2, z: o.z }, '#58d66a', 6, .8); F.ring({ x: o.x, y: 1.6, z: o.z }, '#ffffff', 3.4, .5);
  const top = o.g.top; F.tween(.55, k => { top.position.y = k * 3; top.scale.setScalar(Math.max(.001, 1 - k)); top.rotation.y = k * 5; }, Z.ease.in).then(() => top.visible = false);
  o.g.tint('#58d66a'); F.tween(.4, k => o.g.tag.position.y = 3.05 + k * .45);
  const m = o.model = Z.makeModel(o.q.model, 1.15); m.position.set(o.x, 1.75, o.z); m.scale.setScalar(.001); scene.add(m); F.tween(1.1, k => m.scale.setScalar(Math.max(.001, k)), Z.ease.elastic, .3);
  charge(o, pct(solved - 1), pct(solved));
  return { last, gain, bonus };
}
async function charge(o, from, to) {
  const id = run; await F.wait(.8); if (id !== run) return; sfx.charge();
  for (let i = 0; i < 9; i++) { const b = Z.mesh(Z.geo.sph(.1, 10, 8), Z.glow('#2ee6c8', 1), 0, 0, 0, false), a = V(o.x + rnd(-.5, .5), 1.7 + rnd(-.4, .4), o.z), s = rnd(-1, 1); b.visible = false; scene.add(b); F.tween(.55, k => { b.visible = true; b.position.lerpVectors(a, zAt(1.1), k); b.position.y += Math.sin(k * PI) * (1 + s * .5); }, Z.ease.in, i * .06).then(() => { scene.remove(b); kick(1.6); }); }
  await F.tween(.6, k => zick.level((from + (to - from) * k) / 100), Z.ease.out, .5); if (id !== run) return;
  bat = Math.max(bat, to); F.text(zAt(2.6), '+' + (to - from) + '%', 'big'); F.ring(zAt(.2), '#2ee6c8', 2.6);
}
async function next(o) {
  const id = run; U.closeSheet(); if (o.model) F.tween(.6, k => { o.model.scale.setScalar(1 - k * .3); }); o.g.charge(0); refreshCaps();
  if (!riddles().length) { while (bat < 100 && id === run) await F.wait(.1); return win(); }
  focus = null; p.goal = null; rate = 3.2; $('hud').classList.remove('off'); mode = 'play'; safe = 1.6; hurt = false; await F.wait(.8); rate = 6;
}

/* ---------- onboarding -> game: one continuous camera move ---------- */
async function begin(first) {
  const id = ++run; mode = 'intro'; A.music(); reset(); refreshCaps(); p.goal = { x: START.x, z: START.z, f: PI }; rate = 1; [dCap, ...dS, dAnti, dStar].forEach(g => g.visible = false);
  if (!first) { p.x = -2; p.z = 13; }
  p.cheer = .9; kick(9); F.ring(zAt(.15), '#9ff5e4', 3.4); F.tween(2, k => rate = 1 + k * 3, Z.ease.in);
  let n = 0; items.slice().sort((a, b) => b.z - a.z).forEach(o => { const w = .35 + (15 - o.z) * .055 + (o.t === 'h' ? .5 : 0); F.wait(Math.max(.05, w)).then(() => { if (id !== run) return; o.g.visible = true; o.on = true; if (o.t === 'm') { o.wob = .5; if (n++ < 6) sfx.drop(); F.ring({ x: o.x, y: .15, z: o.z }, o.g.baseCol, 3); F.burst({ at: V(o.x, .3, o.z), n: 8, colors: ['#e9bf8e', '#fff3df'], speed: 2.6, up: 2.5, size: .1, life: .6 }); } }); });
  await F.wait(1.5); if (id !== run) return; $('hud').classList.remove('off'); await F.wait(.7); if (id !== run) return;
  mode = 'play'; p.goal = null; safe = 2.5; hurt = false; if (first) $('coach').classList.add('on'); F.wait(1).then(() => rate = 6);
}

/* ---------- ending ---------- */
async function win() {
  const id = run; mode = 'win'; focus = null; const s = W.ship, S = Z.SHIP_AT; rate = 2; let look = [S.x, 2.4, S.z]; override = () => setPose(look, [.25, .16, 1], 8, 6);
  p.x = S.x + 6; p.z = S.z + 3; p.goal = { x: S.x + 2, z: S.z + 1.6, f: -1.2, sp: 4 }; const q0 = s.rotation.clone(), y0 = s.position.y;
  await F.wait(1.1); F.tween(1.2, k => { s.rotation.set(q0.x * (1 - k), q0.y * (1 - k), q0.z * (1 - k)); s.position.y = y0 * (1 - k); }, Z.ease.back).then(() => { F.shake(.3); F.burst({ at: V(S.x, .2, S.z), n: 20, colors: ['#e9bf8e'], speed: 4, up: 2, size: .16 }); });
  await F.wait(1.7); if (id !== run) return; p.goal = null; const a = { x: p.x, z: p.z }; sfx.spark(4);
  await F.tween(.8, k => { p.x = mix(a.x, S.x, k); p.z = mix(a.z, S.z + .8, k); p.hop = Math.sin(k * PI * .75) * 3.2; zick.root.scale.setScalar(1 - k * .75); }, Z.ease.io); p.hide = true; zick.root.scale.setScalar(1); sfx.key(1);
  await F.wait(.4); s.flame.visible = true; sfx.launch(); A.buzz([200, 50, 300]); const puff = () => F.burst({ at: V(s.position.x, Math.max(.3, s.position.y - .4), s.position.z), n: 4, colors: ['#ffb14a', '#fff2b8', '#d8c3b8'], speed: 3.4, up: s.position.y > 4 ? -4 : 1, size: .15, life: 1, grav: 0, grow: 1.5 });
  await F.tween(1, k => { F.trauma = Z.calm ? 0 : .35 + k * .2; s.position.x = S.x + Math.sin(k * 70) * .04; puff(); }, Z.ease.lin);
  rate = 4; await F.tween(2.4, k => { s.position.y = k * 34; look = [S.x, 2.4 + k * 34, S.z]; F.trauma = Z.calm ? 0 : .4 * (1 - k); puff(); }, Z.ease.in); if (id !== run) return;
  const from = s.position.clone(), E = W.earth.position, dir = E.clone().sub(from).normalize(), qa = s.quaternion.clone(), qb = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
  rate = 2.2; override = () => { setPose([E.x, E.y, E.z], [0, .02, 1], 24, 20); };
  await F.tween(3.4, (k, r) => { s.position.lerpVectors(from, E, k); s.quaternion.slerpQuaternions(qa, qb, Math.min(1, r * 2.5)); s.scale.setScalar(1 + Math.sin(k * Math.PI) * 1.2 - k * .7); }, Z.ease.io); if (id !== run) return;
  s.visible = false; sfx.right(); for (let i = 0; i < 3; i++) F.burst({ at: V(E.x, E.y, E.z + 8), n: 60, colors: ['#ffc23d', '#ff6b4a', '#2ee6c8', '#ffffff'], speed: 14, up: 16, size: .42, life: 2.4, grav: 7 }); U.flash('#7dffe8');
  U.win(stats, score, () => { U.closeSheet(); override = null; begin(false); }, () => U.modal(U.report(stats, score), 'חזרה', null));
}

/* ---------- items ---------- */
function updateItems(d) {
  const play = mode === 'play', want = sparks >= 2;
  for (const o of items) {
    if (!o.on) continue; if (o.delay > 0) { o.delay -= d; o.g.visible = o.delay <= 0; continue; }
    o.k = Math.min(1, o.k + d * 1.5); o.hide = mix(o.hide || 0, focus && o !== focus.o && o.z > focus.z + .3 ? 1 : 0, Math.min(1, d * 7)); const g = o.g, e = Z.ease.elastic(o.k) * SIZE[o.t] * (1 - o.hide), q = Math.hypot(o.x - p.x, o.z - p.z);
    if (o.t === 'm') {
      o.wob = Math.max(0, (o.wob || 0) - d * 1.8); o.pulse = Math.max(0, (o.pulse || 0) - d);
      g.position.set(o.x + Math.sin(t * 46) * o.wob * .14, 0, o.z); g.scale.setScalar(Math.max(.001, e * (1 + (want && play && !o.done ? Math.sin(t * 5 + o.ph) * .025 + .02 : 0) + Math.sin(o.pulse * PI) * .16)));
      if (!o.done) { g.mark.position.y = 1.42 + Math.sin(t * 2.4 + o.ph) * .08; g.glowS.material.opacity = want ? .42 + Math.sin(t * 5) * .1 : .18; g.top.position.y = play && want && q < 3 ? Math.abs(Math.sin(t * 7)) * .1 : 0; }
      if (o.model) { o.model.visible = o.hide < .5; o.model.inner.rotation.y += d * .7; o.model.inner.rotation.x = Math.sin(t * .8) * .25; o.model.position.y = 1.75 + Math.sin(t * 2) * .08; }
    } else {
      if (play || mode === 'intro') { o.x += o.vx * d; o.z += o.vz * d; if (Math.abs(o.x) > 9) { o.vx = -Math.sign(o.x) * Math.abs(o.vx); o.x = clamp(o.x, -9, 9); } if (o.z < -17) o.vz = Math.abs(o.vz); if (o.z > 16) o.vz = -Math.abs(o.vz); }
      if (play && o.t !== 'h' && q < 1.9 && q > .01) { const v = (1.9 - q) * 6 * d; o.x += (p.x - o.x) / q * v; o.z += (p.z - o.z) / q * v; }
      g.position.set(o.x, (o.t === 'h' ? .85 : .95) + Math.sin(t * 3 + o.ph) * .13, o.z); o.grin = Math.max(0, (o.grin || 0) - d * 2); const near = o.t === 'h' && q < 2.6 ? .12 : 0; g.scale.setScalar(Math.max(.001, e * (1 + near + Math.sin((o.grin || 0) * PI) * .4))); spinItem(o.t, g, t + o.ph);
      if (o.t === 'h') g.eyes.rotation.y = clamp(Math.atan2(p.x - o.x, Math.abs(p.z - o.z) + 1), -.7, .7);
    }
    if (!play || o.done || q > (o.t === 'm' ? 1.75 : o.t === 'h' ? .98 : .85)) continue;
    if (o.t === 's' || o.t === 'e') gain(o); else if (o.t === 'h') { if (safe <= 0) hit(o); } else if (sparks >= 2) { if (safe <= 0 || !hurt) { unlock(o); break; } } else locked(o);
  }
  /* capsules are solid */
  if (play) for (const o of items) if (o.t === 'm') { const a = p.x - o.x, b = p.z - o.z, q = Math.hypot(a, b); if (q < 1.45 && q) { p.x = o.x + a / q * 1.45; p.z = o.z + b / q * 1.45; } }
  const T0 = play && nearest(want ? 'm' : 's'); arrow.visible = !!T0;
  if (T0) { const a = Math.atan2(T0.x - p.x, T0.z - p.z); arrowA = angMix(arrowA, a, 1 - Math.exp(-d * 9)); const r = 1.55 + Math.sin(t * 7) * .12; arrow.position.set(p.x + Math.sin(arrowA) * r, .3, p.z + Math.cos(arrowA) * r); arrow.rotation.y = arrowA; const c = want ? '#ff6b4a' : '#ffb300'; arrow.mat.color.set(c); arrow.mat.emissive.set(c); }
}

/* ---------- loop ---------- */
let last = 0, slowF = 0, frames = 0;
function frame(dt) {
  const d = F.update(dt); t += d; safe -= d; chainT -= d;
  if (O.open || mode === 'onboard') O.update(dt);
  if (mode === 'onboard') stageUpdate(d);
  const paused = !$('modal').classList.contains('off') && mode === 'play';
  if (!paused) { moveZick(d); updateItems(d); }
  W.update(t, d, p.x, p.z); W.follow(clamp(p.x * .6, -5, 5), mode === 'win' ? Z.SHIP_AT.z : p.z); camera(dt);
  if (mode !== 'onboard') { U.hud(bat, sparks, goalText()); U.map(items, p, t); }
  R.render(scene, cam);
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return; if (!Z.manual) frame(dt);
  /* weaker devices: drop resolution, then shadows */
  if (raw < .5) { frames++; if (raw > .03) slowF++; if (frames > 90) { if (slowF > 55) { if (ratio > 1) { ratio = Math.max(1, ratio - .5); R.setPixelRatio(ratio); resize(); } else if (W.sun.castShadow) W.sun.castShadow = false; } frames = slowF = 0; } }
}
$('muteBtn').onclick = () => { A.mute = !A.mute; $('muteBtn').setAttribute('aria-pressed', A.mute); };
$('repBtn').onclick = () => { stop(); U.modal(U.report(stats, score), 'חזרה למשחק'); };
$('helpBtn').onclick = () => { stop(); U.modal(O.help(), 'חזרה למשחק'); };

O.init(() => begin(true)); reset();
Z.game = { get s() { return { mode, bat, sparks, score, x: p.x, z: p.z, safe, stats, items, run, calls: R.info.render.calls, tris: R.info.render.triangles }; }, p, frame, set sparks(v) { sparks = v; refreshCaps(); }, R };
p.x = PAGE[0].z[0]; p.z = PAGE[0].z[1];
requestAnimationFrame(n => { last = n; frame(.016); snap = true; loop(n); document.body.classList.remove('booting'); $('cover').classList.add('gone'); });
})().catch(e => fatal(e.message));
