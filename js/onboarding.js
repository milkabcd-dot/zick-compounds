/* Swipeable intro. The 3D world behind it follows O.pos, a float page index, so dragging moves the camera too. */
(function () {
const Z = window.Z, $ = id => document.getElementById(id), G = Z.info;
const PAGES = [
  { t: 'זיק התרסק', p: 'זיק הוא רובוט מחקר. החללית שלו נפלה על כוכב רחוק, והמכל שלו ריק.', ig: () => `<div class="ig empty">${G.img('zick-sad')}<div class="mini low">${'<i></i>'.repeat(Z.QUESTIONS.length)}</div><b>0%</b></div>` },
  { t: Z.QUESTIONS.length + ' חידות עד הבית', p: 'כל חידה שתפתרו ממלאת עוד חלק במכל. מכל מלא מחזיר את זיק לכדור הארץ.', ig: G.home },
  { t: 'גוררים, וזיק זז', p: 'גררו אצבע על המסך לכיוון שאליו רוצים להגיע.', ig: G.move },
  { t: 'שני ניצוצות פותחים חידה', p: 'אספו שני ניצוצות וגעו בקפסולה. בפנים מחכה סיפור עם שאלה.', ig: G.open },
  { t: 'ממי בורחים, ומה תופסים', p: '', ig: G.danger },
  { t: 'זיק מוכן. ואתם?', p: 'החץ שליד זיק תמיד מראה לאן להמשיך.', ig: G.loop }
];
const O = Z.onb = { pos: 0, i: 0, n: PAGES.length, open: false };

O.init = onDone => {
  const root = $('onb'), pager = $('pager'), dots = $('dots');
  pager.innerHTML = PAGES.map((p, i) => `<article aria-label="${i + 1} מתוך ${PAGES.length}"><h1>${p.t}</h1>${p.p ? `<p>${p.p}</p>` : ''}${p.ig()}${i ? '' : '<small class="credit">עריכה: מילכה ברקו גרש</small>'}</article>`).join('');
  dots.innerHTML = PAGES.map((p, i) => `<button type="button" aria-label="מסך ${i + 1}"><i></i></button>`).join('');
  const arts = [...pager.children], ds = [...dots.children];
  let target = 0, drag = null, finished = false;

  const go = i => {
    i = Math.max(0, Math.min(PAGES.length - 1, i)); if (i !== O.i) Z.audio.fx.swipe();
    O.i = target = i; mark();
  };
  function mark() {
    arts.forEach((a, k) => { a.inert = k !== O.i; a.classList.toggle('on', k === O.i); });
    ds.forEach((d, k) => { d.classList.toggle('on', k === O.i); d.setAttribute('aria-current', k === O.i); });
    const last = O.i === PAGES.length - 1;
    $('next').textContent = last ? 'יוצאים לדרך' : 'הבא'; $('next').classList.toggle('big', last);
    $('prev').style.visibility = O.i ? 'visible' : 'hidden'; $('skip').classList.toggle('gone', last);
  }
  const done = () => { if (finished) return; finished = true; O.open = false; root.classList.add('out'); setTimeout(() => root.hidden = true, 700); onDone(); };
  O.go = go;
  $('next').onclick = () => { Z.audio.unlock(); O.i === PAGES.length - 1 ? done() : go(O.i + 1); };
  $('prev').onclick = () => go(O.i - 1);
  $('skip').onclick = () => { Z.audio.unlock(); go(PAGES.length - 1); };
  ds.forEach((d, k) => d.onclick = () => go(k));

  /* RTL: the next page sits on the left, so a finger moving right brings it in */
  root.addEventListener('pointerdown', e => { if (e.target.closest('button') || !e.isPrimary) return; drag = { x: e.clientX, t: performance.now(), p: O.pos }; root.setPointerCapture(e.pointerId); root.classList.add('drag'); });
  root.addEventListener('pointermove', e => { if (!drag) return; const w = pager.clientWidth; let v = drag.p + (e.clientX - drag.x) / w; const m = PAGES.length - 1; if (v < 0) v *= .25; if (v > m) v = m + (v - m) * .25; target = v; });
  const up = e => {
    if (!drag) return; const dx = e.clientX - drag.x, quick = performance.now() - drag.t < 350, from = Math.round(drag.p), w = pager.clientWidth; drag = null; root.classList.remove('drag');
    go(Math.abs(dx) > (quick ? 28 : w * .28) ? from + Math.sign(dx) : from);
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', () => { drag = null; root.classList.remove('drag'); target = O.i; });
  let wheel = 0; root.addEventListener('wheel', e => { const n = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? -e.deltaX : e.deltaY; if (n - wheel < 550 || Math.abs(d) < 12) return; wheel = n; go(O.i + Math.sign(d)); }, { passive: true });
  addEventListener('keydown', e => { if (!O.open) return; if (e.code === 'ArrowLeft') go(O.i + 1); else if (e.code === 'ArrowRight') go(O.i - 1); });

  O.update = dt => {
    O.pos += (target - O.pos) * Math.min(1, dt * (drag ? 30 : 9));
    if (Math.abs(target - O.pos) < .0005) O.pos = target;
    arts.forEach((a, k) => { const d = O.pos - k; a.style.transform = `translate3d(${d * 104}%,0,0) scale(${1 - Math.min(.12, Math.abs(d) * .12)})`; a.style.visibility = Math.abs(d) < 1.02 ? 'visible' : 'hidden'; });
  };
  O.open = true; mark(); O.update(1);
};
O.help = () => `<h2>איך משחקים</h2><div class="help">${G.move()}${G.open()}${G.danger()}</div>`;
})();
