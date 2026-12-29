/* Question sheet, result, report and end screens. Knows nothing about 3D: it calls the hooks it is given. */
(function () {
const Z = window.Z, $ = id => document.getElementById(id), G = Z.info, A = Z.audio, U = Z.ui = {};
const sheet = $('sheet'), inn = $('sheetIn'), modal = $('modal'), min = $('modalIn');
U.sheetOpen = false;
function put(html, cls = '') { inn.className = cls; inn.innerHTML = html; sheet.scrollTop = 0; sheet.classList.remove('off'); sheet.inert = false; U.sheetOpen = true; const h = inn.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
U.closeSheet = () => { sheet.classList.add('off'); sheet.inert = true; U.sheetOpen = false; };
sheet.inert = modal.inert = true;

/* hooks: wrong(), retry(), right() -> { last, gain, bonus }, next() */
U.question = (q, idx, stats, hooks) => {
  const opts = [{ t: q.right, ok: true }, ...q.wrong].sort(() => Math.random() - .5); let sel = null; const out = new Set();
  const ask = () => {
    sel = null;
    put(`<div class="pic">${G.img('q' + idx)}<span class="tag">${q.topic} · ${q.place}</span></div>
      <h2>${q.title} <bdi dir="ltr" class="f">${q.f}</bdi></h2><p class="story">${q.story}</p><h3>${q.q}</h3>
      <div class="opts ${opts.every(o => o.t.length < 8) ? 'grid' : ''}">${opts.map((o, i) => `<button type="button" class="opt" data-i="${i}" ${out.has(o) ? 'disabled' : ''} aria-pressed="false"><b>${'אבגד'[i]}</b><span>${o.t}</span></button>`).join('')}</div>
      <div class="foot"><button type="button" class="go" id="check" disabled>בדיקת התשובה</button></div>`, 'ask');
    const els = [...inn.querySelectorAll('.opt')];
    els.forEach(e => e.onclick = () => { A.fx.tap(); sel = opts[e.dataset.i]; els.forEach(k => { k.classList.toggle('sel', k === e); k.setAttribute('aria-pressed', k === e); }); $('check').disabled = false; });
    $('check').onclick = check;
  };
  const check = () => {
    stats.asked++; const s = stats.by[q.topic]; s.tot++;
    if (sel.ok) {
      stats.right++; s.ok++; const { last, gain, bonus } = hooks.right();
      put(`<span class="tag ok">נכון!</span><h2>${q.name} <bdi dir="ltr" class="f">${q.f}</bdi></h2><p>${q.explain}</p>${G.legend(q)}
        <div class="gain"><span>המכל של זיק</span><b dir="ltr">+${gain}%</b></div>${bonus ? `<div class="gain first"><span>הצלחה בניסיון הראשון</span><b dir="ltr">+${bonus}</b></div>` : ''}
        <div class="foot"><button type="button" class="go" id="on">${last ? 'להמראה!' : 'ממשיכים'}</button></div>`, 'res');
      $('on').onclick = () => { $('on').disabled = true; A.fx.tap(); hooks.next(); };
    } else {
      out.add(sel); hooks.wrong();
      put(`<h2 class="no">עוד לא. בואו נבין למה</h2><div class="opt wrong"><b>✕</b><span>${sel.t}</span></div><p class="why">${sel.why}</p>${G.viz[q.viz]()}
        <div class="foot"><button type="button" class="go" id="again">מנסים שוב</button></div>`, 'miss');
      $('again').onclick = () => { A.fx.tap(); hooks.retry(); ask(); };
    }
  };
  ask();
};

U.modal = (html, btn, fn, cls = '') => {
  const back = document.activeElement; min.className = cls;
  min.innerHTML = html + `<div class="foot"><button type="button" class="go" id="mGo">${btn}</button></div>`; modal.classList.remove('off'); modal.inert = false; modal.scrollTop = 0;
  const close = () => { modal.classList.add('off'); modal.inert = true; removeEventListener('keydown', esc); if (back && back.focus) back.focus({ preventScroll: true }); fn && fn(); };
  const esc = e => { if (e.code === 'Escape') close(); };
  addEventListener('keydown', esc); $('mGo').onclick = () => { A.fx.tap(); close(); }; $('mGo').focus({ preventScroll: true });
};
U.report = (stats, score) => {
  const rows = Z.TOPICS.map(t => { const s = stats.by[t], p = s.tot ? Math.round(s.ok / s.tot * 100) : 0; return `<li><span>${t}</span><em class="${s.tot ? p >= 70 ? 'hi' : 'lo' : ''}">${s.tot ? `<bdi dir="ltr">${s.ok}/${s.tot}</bdi>` : 'עוד לא תורגל'}</em><i><u style="width:${p}%"></u></i></li>`; }).join('');
  return `<h2>התשובות שלכם</h2><div class="nums"><div><b>${stats.asked ? Math.round(stats.right / stats.asked * 100) + '%' : '–'}</b>דיוק</div><div><b dir="ltr">${stats.asked ? stats.right + '/' + stats.asked : '–'}</b>תשובות נכונות</div><div><b>${score}</b>נקודות</div></div><ul class="rep">${rows}</ul>`;
};
U.win = (stats, score, again, report) => {
  put(`<span class="tag ok">המשימה הושלמה</span><h2>זיק חזר הביתה</h2><p>פתרתם את כל ${Z.QUESTIONS.length} החידות ומילאתם את המכל. כל הכבוד!</p>
    <div class="nums"><div><b>${score}</b>נקודות</div><div><b>${Math.round(stats.right / Math.max(1, stats.asked) * 100)}%</b>דיוק</div></div>
    <div class="foot two"><button type="button" class="go" id="again">משחק חדש</button><button type="button" class="sec" id="rep">דוח תשובות</button></div><small class="credit">עריכה: מילכה ברקו גרש</small>`, 'res');
  $('again').onclick = again; $('rep').onclick = report;
};

/* HUD */
$('cells').innerHTML = '<i></i>'.repeat(Z.QUESTIONS.length);
const cells = [...$('cells').children]; let lastB = -1, lastS = -1, lastG = '';
U.hud = (bat, sparks, goal) => {
  if (bat !== lastB) { cells.forEach((c, i) => { const on = i < Math.round(bat * cells.length / 100); if (on && !c.classList.contains('on')) c.classList.add('new'); c.classList.toggle('on', on); if (!on) c.classList.remove('new'); }); $('pct').textContent = bat + '%'; document.querySelector('.tank').setAttribute('aria-valuenow', bat); if (bat > lastB && lastB >= 0) U.pop(document.querySelector('.tank')); lastB = bat; }
  if (sparks !== lastS) { $('sparkN').textContent = sparks; $('sparks').classList.toggle('ready', sparks >= 2); if (lastS >= 0) U.pop($('sparks'), sparks < lastS ? 'loss' : 'pop'); lastS = sparks; }
  if (goal !== lastG) { $('goal').textContent = goal; U.pop($('goal')); lastG = goal; }
};
U.pop = (el, cls = 'pop') => { el.classList.remove('pop', 'loss'); void el.offsetWidth; el.classList.add(cls); };
let tt; U.toast = (t, cls = '', s = 2.8) => { const e = $('toast'); e.innerHTML = t; e.className = 'show ' + cls; clearTimeout(tt); tt = setTimeout(() => e.className = cls, s * 1000); };
U.flash = c => { const f = $('flash'); f.style.setProperty('--f', c); f.classList.remove('fl'); void f.offsetWidth; f.classList.add('fl'); };
const m = $('map'), x = m.getContext('2d');
U.map = (items, p, t) => {
  x.clearRect(0, 0, 128, 224); const X = v => 10 + (v + 10) / 20 * 108, Y = v => 10 + (v + 18) / 36 * 204, c = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  let left = 0; for (const o of items) if (o.t === 'm') { if (o.done) c(X(o.x), Y(o.z), 5, '#58d66a'); else { left++; c(X(o.x), Y(o.z), 8, '#ffc23d'); } }
  c(X(p.x), Y(p.z), 13 + Math.sin(t * 5) * 2, 'rgba(46,230,200,.35)'); c(X(p.x), Y(p.z), 8, '#ffffff'); c(X(p.x), Y(p.z), 5, '#ff6b4a');
  const s = left === 1 ? 'נותרה 1' : 'נותרו ' + left; if ($('left').textContent !== s) $('left').textContent = s;
};
})();
