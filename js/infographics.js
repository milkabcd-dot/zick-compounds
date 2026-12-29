/* Drawn explanations, returned as HTML strings. */
(function () {
const Z = window.Z, E = Z.ELEMENTS, G = Z.info = {};
const img = (n, cls = '') => `<img class="${cls}" src="assets/img/${n}.webp" alt="">`;
G.img = img;
const atom = (e, s = 34, extra = '') => `<i class="atom ${extra}" style="--c:${E[e].c};--k:${E[e].ink};--s:${s}px">${e}</i>`;
G.atom = atom;
G.formula = f => `<bdi dir="ltr">${f}</bdi>`;

const dot = (x, y, c, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const pair = (x, y, a, b) => `<path d="M${x - 6} ${y}h12" stroke="#12343b" stroke-width="3"/>` + dot(x - 7, y, a) + dot(x + 7, y, b);
const A = '#e8463c', B = '#3f6fe0', C = '#e9a800';
const jar = (title, sub, inner) => `<figure><svg viewBox="0 0 100 92"><path d="M18 14h64v62a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10z" fill="#fff" stroke="#12343b" stroke-width="3"/><rect x="13" y="7" width="74" height="9" rx="4" fill="#12343b"/>${inner}</svg><figcaption><b>${title}</b>${sub}</figcaption></figure>`;

G.viz = {
  kinds: () => `<div class="viz kinds">${jar('יסוד', 'סוג אטום אחד', [[34, 32], [62, 30], [44, 52], [68, 54], [32, 72], [58, 74]].map(p => dot(p[0], p[1], A)).join(''))}${jar('תרכובת', 'סוגים שונים, קשורים', pair(38, 32, A, B) + pair(64, 48, A, B) + pair(38, 60, A, B) + pair(62, 74, A, B))}${jar('תערובת', 'חומרים מעורבבים, לא קשורים', pair(38, 32, A, B) + dot(66, 34, C) + dot(34, 54, C) + pair(62, 56, A, B) + dot(42, 74, C) + dot(66, 75, C))}</div>`,
  change: () => {
    const s = i => `<svg viewBox="0 0 70 54">${i}</svg>`, ar = '<span class="ar">←</span>';
    return `<div class="viz change"><div><b>שינוי פיזיקלי</b><span class="flow">${s(pair(22, 16, A, B) + pair(46, 16, A, B) + pair(22, 34, A, B) + pair(46, 34, A, B))}${ar}${s(pair(14, 10, A, B) + pair(54, 14, A, B) + pair(18, 42, A, B) + pair(52, 44, A, B))}</span><small>אותו חומר, רק מסודר אחרת</small></div><div><b>שינוי כימי</b><span class="flow">${s(pair(22, 16, A, B) + pair(46, 16, A, B) + pair(22, 38, C, C) + pair(46, 38, C, C))}${ar}${s(pair(22, 16, A, C) + pair(46, 16, B, C) + pair(22, 38, B, C) + pair(46, 38, A, C))}</span><small>האטומים מתחברים אחרת, ונוצר חומר חדש</small></div></div>`;
  },
  countNH3: () => { const m = `<span class="mol">${atom('N')}${atom('H', 26)}${atom('H', 26)}${atom('H', 26)}</span>`; return `<div class="viz count"><div class="flow" dir="ltr">${m}<em>+</em>${m}<em>=</em><strong>?</strong></div><small>המספר 2 לפני הנוסחה: שתי מולקולות שלמות</small></div>`; },
  countGLU: () => `<div class="viz count"><div class="flow" dir="ltr">${['C', 'H', 'O'].map(e => `<span class="mol tall">${atom(e, 40)}<small dir="ltr">× ${{ C: 6, H: 12, O: 6 }[e]}</small></span>`).join('')}</div><small>כל צבע הוא סוג אחר של אטום</small></div>`,
  countCaOH: () => { const m = `<span class="mol">${atom('O')}${atom('H', 26)}</span>`; return `<div class="viz count"><div class="flow" dir="ltr">${atom('Ca', 42)}<em>+</em>${m}<em>+</em>${m}</div><small>${G.formula('(OH)₂')} פירושו: הקבוצה ${G.formula('OH')} פעמיים</small></div>`; },
  compareCO: () => { const m = (f, ...e) => `<span class="mol tall"><span class="mol">${e.map(x => atom(x)).join('')}</span><small>${G.formula(f)}</small></span>`; return `<div class="viz count"><div class="flow" dir="ltr">${m('CO', 'C', 'O')}<em>≠</em>${m('CO₂', 'O', 'C', 'O')}</div><small>אותם שני יסודות. כמה אטומים מכל סוג יש בכל מולקולה?</small></div>`; },
  mass: () => `<div class="viz count"><div class="flow"><span class="mol tall">${atom('Mg', 42)}<small>הסרט</small></span><em>+</em><span class="mol tall"><i class="atom q" style="--s:42px">?</i><small>מהאוויר</small></span><em>=</em><span class="mol tall">${atom('Mg', 42)}<i class="atom q lap" style="--s:42px">?</i><small>האפר, כבד יותר</small></span></div></div>`
};

/* who is in the formula, shown after a correct answer */
G.legend = q => `<div class="legend">${Object.entries(q.atoms).map(([e, n]) => `<span>${atom(e, 32)}<b dir="ltr">× ${n}</b>${E[e].n}</span>`).join('')}</div>`;

/* onboarding + help visuals */
G.home = () => `<div class="ig home">${img('zick')}<div class="mini">${'<i></i>'.repeat(Z.QUESTIONS.length)}</div>${img('earth')}</div>`;
G.move = () => `<div class="ig move"><div class="phone"><span class="trail"></span>${img('zick')}<svg class="hand" viewBox="0 0 64 64"><path d="M26 34V14a5 5 0 0 1 10 0v14l11 3c4 1 6 4 5 8l-3 13c-1 4-4 6-8 6H32c-3 0-5-1-7-4L14 40c-2-3 2-7 6-5z"/></svg></div><div class="keys" dir="ltr"><kbd>↑</kbd><br><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><small dir="rtl">או מקשי החצים במחשב</small></div></div>`;
G.open = () => `<div class="ig open">${img('spark')}<em>+</em>${img('spark')}<em class="ar">←</em><span class="swap">${img('capsule-locked')}${img('capsule-open')}</span></div>`;
G.danger = () => `<div class="ig danger"><div class="bad">${img('anti')}<b dir="ltr">−2</b><span>אנטי־חומר גונב ניצוצות. עוקפים אותו.</span></div><div class="good">${img('star')}<b dir="ltr">+2</b><span>כוכב בונוס נותן ניצוצות ו־50 נקודות.</span></div></div>`;
G.loop = () => `<div class="ig loop"><span>${img('spark')}אוספים</span><em>←</em><span>${img('capsule-locked')}פותחים</span><em>←</em><span>${img('capsule-open')}פותרים</span></div>`;
})();
