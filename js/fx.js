/* Juice: tweens, particles, shockwaves, camera shake, slow motion, floating text. */
(function () {
const Z = window.Z, T = THREE;
const ease = Z.ease = {
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * 2.094) + 1, lin: t => t
};
Z.calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

Z.makeFX = function (scene, camera) {
  const F = { trauma: 0, slow: 1 }, tweens = [], N = 420;
  F.tween = (dur, fn, e = ease.out, delay = 0) => new Promise(res => tweens.push({ t: -delay, dur, fn, e, res }));
  F.wait = s => F.tween(s, () => {});

  const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true, emissive: '#ffffff', emissiveIntensity: .06 }), N);
  im.frustumCulled = false; scene.add(im);
  const parts = Array.from({ length: N }, () => ({ l: 0 })), o = new T.Object3D(), col = new T.Color(); let head = 0;
  o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < N; i++) { im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set('#ffffff')); }

  /* burst({at, n, colors, speed, up, size, life, grav, spread, dir}) */
  F.burst = q => {
    const n = Z.calm ? Math.ceil(q.n / 3) : q.n;
    for (let i = 0; i < n; i++) {
      const p = parts[head], a = Math.random() * 6.283, s = (q.speed || 4) * (.4 + Math.random() * .8), r = q.spread ?? 1, k = Math.sqrt(Math.random());
      p.x = q.at.x + Math.cos(a) * (q.r || 0) * k; p.y = q.at.y + (Math.random() - .5) * (q.r || 0) * .6; p.z = q.at.z + Math.sin(a) * (q.r || 0) * k;
      p.vx = Math.cos(a) * s * r + (q.dir ? q.dir.x : 0); p.vy = (q.up ?? 3) * (.3 + Math.random()) + (q.dir ? q.dir.y || 0 : 0); p.vz = Math.sin(a) * s * r + (q.dir ? q.dir.z : 0);
      p.l = p.L = (q.life || .8) * (.6 + Math.random() * .7); p.s = (q.size || .1) * (.5 + Math.random()); p.g = q.grav ?? 9; p.sp = Math.random() * 12; p.grow = q.grow || 0; p.drag = q.drag ?? 1.2;
      im.setColorAt(head, col.set(q.colors[i % q.colors.length])); head = (head + 1) % N;
    }
    im.instanceColor.needsUpdate = true;
  };
  F.confetti = at => { const colors = ['#ffc23d', '#ff6b4a', '#2ee6c8', '#ffffff', '#f04bd8', '#58d66a']; F.burst({ at, n: 90, colors, speed: 4.6, up: 9, size: .13, life: 1.7, grav: 10 }); };

  const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.l = 0; scene.add(m); return m; }); let rh = 0;
  F.ring = (at, color, size = 3, life = .55) => { const m = rings[rh = (rh + 1) % rings.length]; m.position.set(at.x, Math.max(.12, at.y || 0), at.z); m.material.color.set(color); m.visible = true; Object.assign(m.userData, { l: life, L: life, size }); };

  F.shake = v => { if (!Z.calm) F.trauma = Math.min(1, F.trauma + v); };
  F.hitstop = (s = .07, k = .05) => { F.slow = k; F.stop = s; };

  const v = new T.Vector3(), layer = document.getElementById('floaters');
  F.project = at => { v.set(at.x, at.y, at.z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
  F.text = (at, html, cls = '') => { const s = F.project(at), e = document.createElement('div'); e.className = 'floater ' + cls; e.innerHTML = html; e.style.left = Math.max(70, Math.min(innerWidth - 70, s.x)) + 'px'; e.style.top = s.y + 'px'; layer.append(e); setTimeout(() => e.remove(), 1200); };
  /* sends an icon from the 3D world into the HUD */
  F.toHud = (at, img, el, done) => {
    const s = F.project(at), r = el.getBoundingClientRect(), e = document.createElement('img'); e.src = img; e.className = 'fly'; e.alt = ''; layer.append(e);
    const X = r.left + r.width / 2, Y = r.top + r.height / 2;
    F.tween(.5, k => { const b = Math.sin(k * Math.PI) * -60; e.style.transform = `translate(${s.x + (X - s.x) * k - 20 + b}px,${s.y + (Y - s.y) * k - 20}px) scale(${1.1 - k * .4}) rotate(${k * 200}deg)`; }, ease.io).then(() => { e.remove(); done && done(); });
  };

  /* returns game time step */
  F.update = dt => {
    if (F.stop > 0) { F.stop -= dt; if (F.stop <= 0) F.slow = 1; }
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k), k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); } }
    const d = dt * F.slow;
    for (let i = 0; i < N; i++) {
      const p = parts[i]; if (p.l <= 0) continue; p.l -= d;
      if (p.l <= 0) { o.scale.setScalar(0); } else {
        const f = Math.exp(-p.drag * d); p.vx *= f; p.vz *= f; p.vy -= p.g * d; p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d;
        if (p.y < .06 && p.vy < 0 && p.g > 0) { p.y = .06; p.vy *= -.4; p.vx *= .6; p.vz *= .6; }
        const k = p.l / p.L; o.position.set(p.x, p.y, p.z); o.rotation.set(p.sp + p.l * 6, p.l * p.sp, 0); o.scale.setScalar(p.s * (p.grow ? 1 + (1 - k) * p.grow : 1) * Math.min(1, k * 2.5));
      }
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    for (const m of rings) if (m.visible) { const u = m.userData; u.l -= d; if (u.l <= 0) { m.visible = false; continue; } const k = 1 - u.l / u.L; m.scale.setScalar(.2 + ease.out(k) * u.size); m.material.opacity = (1 - k) * .9; }
    F.trauma = Math.max(0, F.trauma - dt * 1.7);
    return d;
  };
  F.offset = t => { const k = F.trauma * F.trauma * .55; return { x: (Math.sin(t * 61) + Math.sin(t * 37)) * k, y: (Math.sin(t * 53 + 1) + Math.sin(t * 41)) * k * .7 }; };
  return F;
};
})();
