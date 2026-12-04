/* ============================================================
   x'i Bul — uygulama kodu
   Bölümler: yardımcılar · dil · keşifler · terazi · parabol ·
             sayı hilesi · formül satırı · efektler · panel
   ============================================================ */
(() => {
'use strict';

/* ---------------- yardımcılar ---------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const store = {
  get(k, d) {
    try { const v = localStorage.getItem('xibul.' + k); return v === null ? d : JSON.parse(v); }
    catch (e) { return d; }
  },
  set(k, v) { try { localStorage.setItem('xibul.' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------------- durum ---------------- */
let lang = store.get('lang', 'tr');
let roman = !!store.get('roman', false);
let mathUnlocked = !!store.get('mathlang', false);
if (!I18N[lang] || (lang === 'math' && !mathUnlocked)) lang = 'tr';

function t(key, vars) {
  let s = I18N[lang] && I18N[lang][key];
  if (s === undefined) s = I18N.tr[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}
function egg(id) {
  const L = (I18N[lang] && I18N[lang].eggs) || I18N.tr.eggs;
  return L[id] || I18N.tr.eggs[id];
}
const stripTags = s => s.replace(/<[^>]*>/g, '');

/* ---------------- sayı biçimi (Roma rakamı desteğiyle) ---------------- */
function toRoman(n) {
  if (n === 0) return 'N';
  const neg = n < 0; n = Math.abs(n);
  if (n > 3999) return (neg ? '−' : '') + n;
  const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let s = '';
  for (const [v, r] of map) while (n >= v) { s += r; n -= v; }
  return (neg ? '−' : '') + s;
}
function fmt(n, dec = 2) {
  if (typeof n !== 'number' || isNaN(n)) return '?';
  if (!isFinite(n)) return n > 0 ? '∞' : '−∞';
  if (Math.abs(n) < 1e-9) n = 0;
  const isInt = Math.abs(n - Math.round(n)) < 1e-9;
  if (roman && isInt) return toRoman(Math.round(n));
  let s = isInt ? String(Math.round(n)) : String(parseFloat(n.toFixed(dec)));
  if (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-6 && n !== 0)) s = n.toPrecision(6);
  s = s.replace('-', '−');
  if (lang === 'tr') s = s.replace('.', ',');
  return s;
}
const pt = (x, y) => (lang === 'tr' ? `(${fmt(x)}; ${fmt(y)})` : `(${fmt(x)}, ${fmt(y)})`);
function applyNums() { $$('.num').forEach(el => { el.textContent = fmt(Number(el.dataset.n)); }); }

/* ---------------- bildirim & modal ---------------- */
function toast(msg, ms = 3200) {
  if (!msg) return;
  const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
}
const modal = $('#modal');
let modalCleanup = null;
function openModal(html, onOpen) {
  closePanel(true);
  if (modalCleanup) { modalCleanup(); modalCleanup = null; }
  $('#modal-body').innerHTML = html;
  modal.hidden = false;
  if (onOpen) modalCleanup = onOpen($('#modal-body')) || null;
}
function closeModal() {
  modal.hidden = true;
  if (modalCleanup) { modalCleanup(); modalCleanup = null; }
}
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });

/* ============================================================
   KEŞİFLER (easter egg'ler)
   ============================================================ */
const EGGS = ['konami','euler','ramanujan','divzero','pie','piday','notfound','console','lostx','mathlang'];
let found = new Set((store.get('found', []) || []).filter(e => EGGS.includes(e)));

function markFound(id) {
  if (found.has(id)) return;
  found.add(id);
  store.set('found', [...found]);
  updateProgress();
  if (found.size === EGGS.length) toast(t('toastAll'), 5000);
  else toast(t('toastFound', { n: fmt(found.size), t: fmt(EGGS.length) }));
}
function updateProgress() {
  $('#chip-n').textContent = `${fmt(found.size)}/${fmt(EGGS.length)}`;
  $('#prog-fill').style.width = (100 * found.size / EGGS.length) + '%';
  $('#prog-text').textContent = t('progress', { n: fmt(found.size), t: fmt(EGGS.length) });
  $$('#egg-list .egg').forEach(li => {
    const f = found.has(li.dataset.id);
    li.classList.toggle('found', f);
    $('.egg-status', li).textContent = f ? t('foundL') : t('notFoundL');
  });
}

/* ============================================================
   DİL
   ============================================================ */
function applyI18n() {
  const html = document.documentElement;
  html.lang = lang === 'math' ? 'tr' : lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $$('[data-i18n-title]').forEach(el => { const s = t(el.dataset.i18nTitle); el.title = s; el.setAttribute('aria-label', s); });
  $$('.lang-btn').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  $('#lang-math').hidden = !mathUnlocked;
  $('#roman-btn').setAttribute('aria-pressed', String(roman));
  document.title = stripTags(t('title')) + ' — ' + stripTags(t('journal'));
  applyNums();
  balance.render(true);
  parab.update();
  magic.render();
  renderPanel();
}
function setLang(l) {
  if (!I18N[l]) return;
  lang = l; store.set('lang', l);
  applyI18n();
  if (l === 'ar') toast(t('harezmi'));
}
$$('.lang-btn').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
$('#roman-btn').addEventListener('click', () => { roman = !roman; store.set('roman', roman); applyI18n(); });

function unlockMath() {
  if (!mathUnlocked) {
    mathUnlocked = true; store.set('mathlang', true);
    toast(t('toastMath'));
    markFound('mathlang');
  }
  setLang('math');
}

/* ============================================================
   §2 DENKLEM TERAZİSİ
   ============================================================ */
const balance = (() => {
  const svg = $('#bal-svg'), logEl = $('#bal-log'), stEl = $('#bal-status'), eqEl = $('#bal-eq');
  const MAX_ONES = 18, MAX_X = 8;
  let S, xv, hist, lines, status = { key: 'stBalanced', cls: '' };
  let curAng = 0, raf = 0, viewTop = null;

  const clone = s => ({ L: { ...s.L }, R: { ...s.R } });
  const weight = side => side.x * xv + side.n;
  const isBalanced = () => weight(S.L) === weight(S.R);
  const isSolved = () => isBalanced() && (
    (S.L.x === 1 && S.L.n === 0 && S.R.x === 0) || (S.R.x === 1 && S.R.n === 0 && S.L.x === 0));

  function newEq() {
    let a, b, c, d;
    do {
      xv = 1 + rand(5);
      a = 2 + rand(3);
      c = rand(a);
      b = rand(7);
      d = (a - c) * xv + b;
    } while (d > MAX_ONES || (a - c === 1 && Math.random() < .6));
    S = { L: { x: a, n: b }, R: { x: c, n: d } };
    if (Math.random() < .5) S = { L: S.R, R: S.L };
    hist = []; lines = [{ s: clone(S), op: null }]; viewTop = null;
    setStatus('stBalanced');
    render();
  }
  function setStatus(key, cls = '', vars) { status = { key, cls, vars }; }
  function push(op) { hist.push({ S: clone(S), lines: lines.slice(), status }); return op; }
  function log(op) { lines.push({ s: clone(S), op }); }

  function after() {
    if (!isBalanced()) setStatus('stTilted', 'warn');
    else if (isSolved()) setStatus('stSolved', 'ok', { v: fmt(xv) });
    else setStatus('stBalanced');
    render();
  }

  function both(kind, n) {
    if (!isBalanced()) { $('#bal-undo').classList.remove('flash'); void $('#bal-undo').offsetWidth; $('#bal-undo').classList.add('flash'); return; }
    const L = S.L, R = S.R;
    if (kind === 'subx') {
      if (L.x < 1 || R.x < 1) { setStatus('stNoX', 'warn'); return render(); }
      push(); L.x--; R.x--; log({ k: 'subx' });
    } else if (kind === 'sub1') {
      if (L.n < 1 || R.n < 1) { setStatus('stNoOne', 'warn'); return render(); }
      push(); L.n--; R.n--; log({ k: 'sub1' });
    } else if (kind === 'add1') {
      if (L.n >= MAX_ONES || R.n >= MAX_ONES) { setStatus('stFull', 'warn'); return render(); }
      push(); L.n++; R.n++; log({ k: 'add1' });
    } else if (kind === 'div') {
      if (n === 0) { setStatus('stZero', 'warn'); render(); crack(); return; }
      if (!Number.isInteger(n) || n < 1) { setStatus('stBadDiv', 'warn'); return render(); }
      if (n === 1) return;
      if ([L.x, L.n, R.x, R.n].some(v => v % n !== 0)) { setStatus('stNotDiv', 'warn', { n: fmt(n) }); return render(); }
      push(); L.x /= n; L.n /= n; R.x /= n; R.n /= n; log({ k: 'div', n });
    }
    after();
  }
  function takeOne(side, type) {
    if (S[side][type] < 1) return;
    push(); S[side][type]--; log({ k: 'one', side, type });
    after();
  }
  function undo() {
    const h = hist.pop(); if (!h) return;
    S = h.S; lines = h.lines; status = h.status;
    after();
  }

  /* ---- metin biçimleri ---- */
  function sideStr(sd) {
    const parts = [];
    if (sd.x) parts.push((sd.x === 1 ? '' : fmt(sd.x)) + '<i>x</i>');
    if (sd.n || !sd.x) parts.push(fmt(sd.n));
    return parts.join(' + ');
  }
  function opStr(op) {
    if (!op) return '';
    switch (op.k) {
      case 'subx': return '| − x';
      case 'sub1': return '| − ' + fmt(1);
      case 'add1': return '| + ' + fmt(1);
      case 'div':  return '| ÷ ' + fmt(op.n);
      case 'one':  return '⚠ − ' + (op.type === 'x' ? 'x' : fmt(1)) + ' (' + t(op.side === 'L' ? 'left' : 'right') + ')';
    }
    return '';
  }

  /* ---- SVG çizimi ---- */
  function draw(ang) {
    const rad = ang * Math.PI / 180;
    const px = 300, py = 286, arm = 196;
    const ends = {
      L: { x: px - arm * Math.cos(rad), y: py - arm * Math.sin(rad) },
      R: { x: px + arm * Math.cos(rad), y: py + arm * Math.sin(rad) }
    };
    let h = '';
    // taban ve gövde
    h += `<rect class="base" x="220" y="342" width="160" height="10" rx="3"/>`;
    h += `<path class="stand" d="M262 342 L300 ${py} L338 342"/>`;
    // ölçek yayı ve ibre
    for (let a = -10; a <= 10; a += 5) {
      const r1 = 40, r2 = a === 0 ? 50 : 46, ar = (a - 90) * Math.PI / 180;
      h += `<line class="scale-mark" x1="${px + r1 * Math.cos(ar)}" y1="${py + 14 + r1 * Math.sin(ar)}" x2="${px + r2 * Math.cos(ar)}" y2="${py + 14 + r2 * Math.sin(ar)}"/>`;
    }
    const nr = (ang - 90) * Math.PI / 180;
    h += `<line class="needle" x1="${px}" y1="${py}" x2="${px + 44 * Math.cos(nr)}" y2="${py + 44 * Math.sin(nr)}"/>`;
    // kol
    h += `<g transform="rotate(${ang} ${px} ${py})"><rect class="beam" x="${px - arm - 8}" y="${py - 4}" width="${2 * arm + 16}" height="8" rx="4"/></g>`;
    // kefeler + nesneler
    for (const side of ['L', 'R']) {
      const e = ends[side];
      const plateY = e.y - 30;
      h += `<rect class="post" x="${e.x - 3}" y="${plateY}" width="6" height="${30}"/>`;
      h += `<rect class="plate" x="${e.x - 104}" y="${plateY - 7}" width="208" height="9" rx="4"/>`;
      h += `<text class="side-lbl" x="${e.x}" y="${plateY + 26}" text-anchor="middle">${side === 'L' ? 'L' : 'R'}</text>`;
      let y = plateY - 8;
      // x kutuları (5'li sıralar)
      const nx = S[side].x;
      for (let i = 0; i < nx; i++) {
        const row = Math.floor(i / 5), col = i % 5, inRow = Math.min(5, nx - row * 5);
        const bx = e.x - (inRow * 36) / 2 + col * 36 + 3, by = y - (row + 1) * 36 + 3;
        h += `<g class="item xbox" data-side="${side}" data-type="x"><rect x="${bx}" y="${by}" width="31" height="31" rx="3"/><text x="${bx + 15.5}" y="${by + 22}" text-anchor="middle">x</text></g>`;
      }
      y -= Math.ceil(nx / 5) * 36;
      // birim ağırlıklar (7'li sıralar)
      const no = S[side].n;
      for (let i = 0; i < no; i++) {
        const row = Math.floor(i / 7), col = i % 7, inRow = Math.min(7, no - row * 7);
        const cx = e.x - (inRow * 26) / 2 + col * 26 + 13, cy = y - row * 25 - 13;
        h += `<g class="item one" data-side="${side}" data-type="n"><circle cx="${cx}" cy="${cy}" r="11.5"/><text x="${cx}" y="${cy + 4}" text-anchor="middle">${roman ? 'I' : '1'}</text></g>`;
      }
    }
    h += `<circle class="pivot" cx="${px}" cy="${py}" r="7"/>`;
    svg.innerHTML = h;
    // boş üst alanı kırp (yığın yüksekliğine göre)
    const stack = sd => Math.ceil(sd.x / 5) * 36 + Math.ceil(sd.n / 7) * 25;
    const need = Math.max(0, Math.min(170, 214 - Math.max(stack(S.L), stack(S.R)) - 24));
    if (viewTop === null || need < viewTop) viewTop = need;
    svg.setAttribute('viewBox', `0 ${viewTop} 600 ${360 - viewTop}`);
  }

  function render(instant) {
    if (!S) return;
    const diff = weight(S.R) - weight(S.L);
    const target = clamp(diff * 2.2, -10, 10);
    cancelAnimationFrame(raf);
    if (instant) { curAng = target; draw(curAng); }
    else {
      const step = () => {
        curAng += (target - curAng) * 0.18;
        if (Math.abs(target - curAng) < 0.05) curAng = target;
        draw(curAng);
        if (curAng !== target) raf = requestAnimationFrame(step);
      };
      step();
    }
    // denklem
    const bal = isBalanced();
    eqEl.innerHTML = `${sideStr(S.L)} <span class="${bal ? '' : 'neq'}">${bal ? '=' : '≠'}</span> ${sideStr(S.R)}`;
    eqEl.classList.toggle('solved', isSolved());
    // kayıt
    logEl.innerHTML = lines.map((ln, i) => {
      const okRow = ln.s.L.x * xv + ln.s.L.n === ln.s.R.x * xv + ln.s.R.n;
      return `<tr class="${okRow ? '' : 'bad'}"><td class="ln">(${fmt(i + 1)})</td><td class="eq">${sideStr(ln.s.L)} ${okRow ? '=' : '≠'} ${sideStr(ln.s.R)}</td><td class="op">${opStr(ln.op)}</td></tr>`;
    }).join('');
    const box = logEl.parentElement; box.scrollTop = box.scrollHeight;
    // durum
    stEl.className = 'status ' + status.cls;
    const vars = status.key === 'stSolved' ? { v: fmt(xv) } : status.vars;
    stEl.innerHTML = t(status.key, vars);
    $$('[data-op]').forEach(b => { b.disabled = !bal; });
    $('#bal-undo').disabled = hist.length === 0;
  }

  // olaylar
  $$('[data-op]').forEach(b => b.addEventListener('click', () => {
    const op = b.dataset.op;
    if (op === 'div') {
      const raw = $('#div-n').value.trim();
      both('div', raw === '' ? NaN : Number(raw));
    } else both(op);
  }));
  $('#div-n').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-op="div"]').click(); } });
  $('#bal-undo').addEventListener('click', undo);
  $('#bal-new').addEventListener('click', newEq);
  svg.addEventListener('click', e => {
    const g = e.target.closest('.item'); if (!g) return;
    takeOne(g.dataset.side, g.dataset.type);
  });

  newEq();
  return { render };
})();

/* ============================================================
   §3 PARABOL
   ============================================================ */
const parab = (() => {
  const cv = $('#par-c'), ctx = cv.getContext('2d');
  const sa = $('#sa'), sb = $('#sb'), sc = $('#sc');
  const XMIN = -8, XMAX = 8;
  let W = 0, H = 0, unit = 1, target = null, won = false;

  const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
  const coef = () => ({ a: +(+sa.value).toFixed(2), b: +(+sb.value).toFixed(2), c: +(+sc.value).toFixed(2) });
  const X = x => (x - XMIN) * unit;
  const Y = y => H / 2 - y * unit;

  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    unit = W / (XMAX - XMIN);
    draw();
  }

  function draw() {
    if (!W) return;
    const { a, b, c } = coef();
    const f = x => a * x * x + b * x + c;
    const ink = css('--ink'), muted = css('--muted'), rule = css('--rule-soft'), acc = css('--accent'), xred = css('--xred'), ok = css('--ok'), card = css('--card');
    ctx.fillStyle = card; ctx.fillRect(0, 0, W, H);
    const yMax = H / 2 / unit;
    // ızgara
    ctx.lineWidth = 1; ctx.strokeStyle = rule;
    ctx.beginPath();
    for (let x = Math.ceil(XMIN); x <= XMAX; x++) { ctx.moveTo(X(x) + .5, 0); ctx.lineTo(X(x) + .5, H); }
    for (let y = -Math.floor(yMax); y <= yMax; y++) { ctx.moveTo(0, Y(y) + .5); ctx.lineTo(W, Y(y) + .5); }
    ctx.stroke();
    // eksenler
    ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), H); ctx.stroke();
    // etiketler
    ctx.fillStyle = muted; ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let x = -6; x <= 6; x += 2) if (x) ctx.fillText(fmt(x), X(x), Y(0) + 4);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let y = -4; y <= 4; y += 2) if (y && Math.abs(y) < yMax) ctx.fillText(fmt(y), X(0) - 5, Y(y));
    ctx.font = 'italic 15px "STIX Two Text", serif'; ctx.fillStyle = ink;
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('x', W - 6, Y(0) - 3);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('y', X(0) + 6, 4);

    // simetri ekseni
    if (Math.abs(a) > 1e-9) {
      const h = -b / (2 * a);
      ctx.setLineDash([5, 5]); ctx.strokeStyle = muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(h), 0); ctx.lineTo(X(h), H); ctx.stroke(); ctx.setLineDash([]);
    }
    // eğri
    ctx.strokeStyle = acc; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let px = 0; px <= W; px += 1) {
      const y = clamp(f(XMIN + px / unit), -1e4, 1e4);
      px === 0 ? ctx.moveTo(px, Y(y)) : ctx.lineTo(px, Y(y));
    }
    ctx.stroke();
    // kökler
    roots(a, b, c).forEach(r => {
      ctx.beginPath(); ctx.arc(X(r), Y(0), 5, 0, 7); ctx.fillStyle = card; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke();
    });
    // tepe
    if (Math.abs(a) > 1e-9) {
      const h = -b / (2 * a), k = f(h);
      ctx.fillStyle = xred; ctx.beginPath();
      ctx.moveTo(X(h), Y(k) - 6); ctx.lineTo(X(h) + 6, Y(k)); ctx.lineTo(X(h), Y(k) + 6); ctx.lineTo(X(h) - 6, Y(k)); ctx.closePath(); ctx.fill();
    }
    // hedef noktalar
    if (target) target.forEach(p => {
      const hit = Math.abs(f(p.x) - p.y) < 0.2;
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 8, 0, 7);
      ctx.fillStyle = hit ? ok : 'transparent'; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = hit ? ok : xred; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(p.x) - 12, Y(p.y)); ctx.lineTo(X(p.x) + 12, Y(p.y)); ctx.moveTo(X(p.x), Y(p.y) - 12); ctx.lineTo(X(p.x), Y(p.y) + 12);
      ctx.lineWidth = 1; ctx.stroke();
    });
  }

  function roots(a, b, c) {
    if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? [] : [-c / b];
    const D = b * b - 4 * a * c;
    if (D < -1e-9) return [];
    if (Math.abs(D) < 1e-9) return [-b / (2 * a)];
    const s = Math.sqrt(D);
    return [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((p, q) => p - q);
  }

  function polyStr(a, b, c) {
    const term = (k, v, first) => {
      if (Math.abs(k) < 1e-9) return '';
      const sign = k < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ');
      const abs = Math.abs(k);
      const num = (abs === 1 && v) ? '' : fmt(abs);
      return sign + num + v;
    };
    let s = '';
    s += term(a, '<i>x</i>²', true);
    s += term(b, '<i>x</i>', !s);
    s += term(c, '', !s);
    return `<i>f</i>(<i>x</i>) = ${s || fmt(0)}`;
  }

  function update() {
    const { a, b, c } = coef();
    $('#oa').textContent = fmt(a, 1); $('#ob').textContent = fmt(b, 1); $('#oc').textContent = fmt(c, 1);
    $('#f-expr').innerHTML = polyStr(a, b, c);
    const D = b * b - 4 * a * c;
    const dEl = $('#r-d');
    if (Math.abs(a) < 1e-9) { dEl.textContent = '—'; dEl.className = 'm'; }
    else { dEl.textContent = `Δ = ${fmt(D)}`; dEl.className = 'm ' + (D > 1e-9 ? 'pos' : D < -1e-9 ? 'neg' : ''); }
    const rs = roots(a, b, c);
    let rt;
    if (Math.abs(a) < 1e-9) rt = t('aZero') + (rs.length ? ` x = ${fmt(rs[0])}` : '');
    else if (!rs.length) rt = t('noReal');
    else if (rs.length === 1) rt = `x = ${fmt(rs[0])} (${t('doubleRoot')})`;
    else rt = `x₁ = ${fmt(rs[0])}, &nbsp;x₂ = ${fmt(rs[1])}`;
    $('#r-r').innerHTML = rt;
    $('#r-v').innerHTML = Math.abs(a) < 1e-9 ? '—' : pt(-b / (2 * a), c - b * b / (4 * a));
    // hedef
    $('#tg-btn').innerHTML = target ? t('targetOff') : t('targetBtn');
    $('#tg-new').hidden = !target;
    const st = $('#tg-status');
    if (target) {
      const f = x => a * x * x + b * x + c;
      won = target.every(p => Math.abs(f(p.x) - p.y) < 0.2);
      st.className = 'status ' + (won ? 'ok' : '');
      st.innerHTML = won ? t('targetWin') : t('targetInfo');
    } else { st.textContent = ''; st.className = 'status'; }
    draw();
  }

  function newTarget() {
    for (let tries = 0; tries < 200; tries++) {
      const a = [-1, -0.5, 0.5, 1][rand(4)];
      const h = rand(7) - 3, k = rand(7) - 3;
      const b = -2 * a * h, c = a * h * h + k;
      if (Math.abs(b) > 6 || Math.abs(c) > 6) continue;
      const xs = [[-2, 0, 2], [-1, 1, 3], [-3, -1, 1], [-2, 1, 2]][rand(4)].map(d => h + d);
      const pts = xs.map(x => ({ x, y: a * x * x + b * x + c }));
      if (pts.every(p => Math.abs(p.x) <= 7 && Math.abs(p.y) <= 4.4)) { target = pts; return update(); }
    }
  }
  $('#tg-btn').addEventListener('click', () => { if (target) { target = null; update(); } else newTarget(); });
  $('#tg-new').addEventListener('click', newTarget);
  [sa, sb, sc].forEach(s => s.addEventListener('input', update));
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv);
  else window.addEventListener('resize', resize);
  requestAnimationFrame(resize);
  return { update, draw };
})();

/* ============================================================
   §4 AKIL OKUYAN SAYI
   ============================================================ */
const magic = (() => {
  let step = 0, m = 0, proofOpen = false;
  const go = $('#m-go'), how = $('#m-how'), proofBox = $('#m-proof');

  function render() {
    const keys = ['mIdle', 'mS1', 'mS2', 'mS3', 'mS4', 'mRes'];
    const txt = $('#m-text');
    txt.innerHTML = '<span>' + t(keys[step], { k: fmt(2 * m), m: fmt(m) }) + '</span>';
    txt.style.animation = 'none'; void txt.offsetWidth; txt.style.animation = '';
    go.innerHTML = step === 0 ? t('mStart') : step === 5 ? t('mAgain') : t('mNext');
    how.hidden = step !== 5;
    $('#m-dots').innerHTML = [1, 2, 3, 4].map(i => `<span class="${step >= i ? 'on' : ''}"></span>`).join('');
    proofBox.hidden = !proofOpen;
    $('#m-prop').innerHTML = t('prop', { m: fmt(m) });
    $('#m-proof-text').innerHTML = t('proof');
  }
  go.addEventListener('click', () => {
    if (step === 0 || step === 5) { m = 3 + rand(17); step = 1; proofOpen = false; }
    else step++;
    render();
  });
  how.addEventListener('click', () => { proofOpen = true; render(); proofBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  $('#qed').addEventListener('click', unlockMath);
  return { render };
})();

/* ============================================================
   EK A — FORMÜL SATIRI (küçük ve güvenli bir ifade çözümleyici)
   ============================================================ */
function evaluate(src) {
  const s = src.replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/,/g, '.');
  const toks = [];
  const re = /\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-zA-Z]+|[-+*/^()])/y;
  let mt, pos = 0;
  while (pos < s.length) {
    re.lastIndex = pos;
    mt = re.exec(s);
    if (!mt) { if (/^\s*$/.test(s.slice(pos))) break; throw new Error('syntax'); }
    toks.push(mt[1]); pos = re.lastIndex;
  }
  let i = 0;
  const peek = () => toks[i];
  const eat = v => { if (toks[i] !== v) throw new Error('syntax'); i++; };
  const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, abs: Math.abs };
  const CONST = { pi: Math.PI, e: Math.E };
  const startsPrimary = tk => tk !== undefined && (/^[\d.]/.test(tk) || /^[a-zA-Z]/.test(tk) || tk === '(');

  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const o = toks[i++]; const r = term(); v = o === '+' ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      const tk = peek();
      if (tk === '*') { i++; v *= unary(); }
      else if (tk === '/') { i++; const r = unary(); if (r === 0) { const e = new Error('div0'); e.divzero = true; throw e; } v /= r; }
      else if (startsPrimary(tk)) v *= unary();
      else return v;
    }
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (peek() === '^') { i++; return Math.pow(base, unary()); }
    return base;
  }
  function primary() {
    const tk = toks[i++];
    if (tk === undefined) throw new Error('syntax');
    if (tk === '(') { const v = expr(); eat(')'); return v; }
    if (/^[\d.]/.test(tk)) return parseFloat(tk);
    const name = tk.toLowerCase();
    if (FN[name]) { eat('('); const v = expr(); eat(')'); return FN[name](v); }
    if (name in CONST) return CONST[name];
    throw new Error('syntax');
  }
  const v = expr();
  if (i !== toks.length) throw new Error('syntax');
  return v;
}

(() => {
  const form = $('#fx-form'), inp = $('#fx-in'), out = $('#fx-out');
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function print(src, res, cls = 'res') {
    out.insertAdjacentHTML('beforeend', `<p class="fx-line in">› ${esc(src)}</p><p class="fx-line ${cls}">${res}</p>`);
    while (out.children.length > 16) out.firstElementChild.remove();
    out.scrollTop = out.scrollHeight;
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const raw = inp.value.trim(); if (!raw) return;
    inp.value = '';
    const norm = raw.toLowerCase().replace(/\s+/g, '').replace(/π/g, 'pi').replace(/[*·×]/g, '').replace(/−/g, '-');
    if (/^e\^\(?(ipi|pii)\)?\+1(=0)?$/.test(norm) || /^1\+e\^\(?(ipi|pii)\)?(=0)?$/.test(norm)) {
      print(raw, '= 0 ✦'); fireworks(); return;
    }
    if (/^e\^\(?(ipi|pii)\)?$/.test(norm)) { print(raw, t('fxAlmost')); return; }
    try {
      const v = evaluate(raw);
      if (!isFinite(v)) { print(raw, t('fxUndef'), 'err'); return; }
      print(raw, '= ' + fmt(v, 10));
      if (Math.abs(v - 1729) < 1e-9) setTimeout(ramanujan, 350);
    } catch (err) {
      if (err && err.divzero) { print(raw, t('fxUndef'), 'err'); crack(); }
      else print(raw, t('fxErr'), 'err');
    }
  });
})();

/* ============================================================
   EFEKTLER
   ============================================================ */
function fxLayer(caption, hint) {
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.innerHTML = `<canvas></canvas>${caption ? `<div class="fx-cap">${caption}</div>` : ''}<div class="fx-hint">${hint || ''}</div>`;
  document.body.appendChild(layer);
  const cv = $('canvas', layer), ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  let alive = true, raf = 0;
  const close = () => {
    if (!alive) return; alive = false;
    layer.classList.add('fade');
    setTimeout(() => { cancelAnimationFrame(raf); layer.remove(); }, 600);
    window.removeEventListener('resize', size);
  };
  window.addEventListener('resize', size);
  layer.addEventListener('click', close);
  return { layer, ctx, close, isAlive: () => alive, setRaf: r => { raf = r; } };
}

/* Konami: formül yağmuru */
let rainOn = false;
function formulaRain() {
  if (rainOn) return; rainOn = true;
  markFound('konami');
  const fx = fxLayer('', t('rainHint'));
  const { ctx } = fx;
  const glyphs = [...'∑∫∂√π∞≈≠±×÷∆∇λθφΩαβγxy=+−()²³∈∀∃⟹ℝℕ0123456789ei'];
  const words = ['e^iπ+1=0', 'a²+b²=c²', 'Δ=b²−4ac', 'x=−b/2a', 'el-cebr', 'الجبر', '1729', '∑1/n²=π²/6'];
  const fs = 20;
  let W = innerWidth, H = innerHeight;
  let cols = Math.ceil(W / fs);
  const drops = Array.from({ length: cols }, () => Math.random() * -40);
  ctx.fillStyle = '#080e1e'; ctx.fillRect(0, 0, W, H);
  let frame = 0;
  const start = performance.now();
  const loop = now => {
    if (!fx.isAlive()) { rainOn = false; return; }
    W = innerWidth; H = innerHeight;
    if (frame++ % 2 === 0) {
      ctx.fillStyle = 'rgba(8,14,30,0.16)'; ctx.fillRect(0, 0, W, H);
      ctx.font = `${fs}px "STIX Two Text", serif`;
      for (let i = 0; i < drops.length; i++) {
        const y = drops[i] * fs;
        const r = Math.random();
        ctx.fillStyle = r < 0.04 ? '#ffe39a' : r < 0.5 ? '#9fc0ff' : '#5f84d6';
        ctx.fillText(glyphs[rand(glyphs.length)], i * fs, y);
        if (y > H && Math.random() > 0.97) drops[i] = 0;
        drops[i]++;
      }
      if (Math.random() < 0.04) {
        ctx.font = `italic ${16 + rand(14)}px "STIX Two Text", serif`;
        ctx.fillStyle = '#ffe39a';
        ctx.fillText(words[rand(words.length)], rand(W - 120), rand(H));
      }
    }
    if (now - start > 9000) { fx.close(); rainOn = false; return; }
    fx.setRaf(requestAnimationFrame(loop));
  };
  fx.setRaf(requestAnimationFrame(loop));
}

/* Euler: havai fişek */
function fireworks() {
  markFound('euler');
  const fx = fxLayer(`<span class="m">e<sup><i>iπ</i></sup> + 1 = 0</span><small>${t('eulerSub')}</small>`, t('rainHint'));
  const { ctx } = fx;
  const P = [];
  const colors = ['#ffd36b', '#ff7a6b', '#8fd3ff', '#b7f28b', '#f5a3ff', '#ffffff'];
  let last = 0;
  const start = performance.now();
  const burst = () => {
    const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.12 + Math.random() * 0.45);
    const col = colors[rand(colors.length)], n = 70 + rand(40);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4.5;
      P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 60 + rand(40), max: 100, col });
    }
  };
  const loop = now => {
    if (!fx.isAlive()) return;
    ctx.fillStyle = 'rgba(8,14,30,0.22)'; ctx.fillRect(0, 0, innerWidth, innerHeight);
    if (now - last > 380 && now - start < 6500) { burst(); last = now; }
    for (let k = P.length - 1; k >= 0; k--) {
      const p = P[k];
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05; p.x += p.vx; p.y += p.vy; p.life--;
      if (p.life <= 0) { P.splice(k, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    if (now - start > 8000) { fx.close(); return; }
    fx.setRaf(requestAnimationFrame(loop));
  };
  fx.setRaf(requestAnimationFrame(loop));
}

/* Sıfıra bölme: ekran çatlar */
let cracking = false;
function crack() {
  if (cracking) return; cracking = true;
  markFound('divzero');
  const W = innerWidth, H = innerHeight, cx = W / 2 + (Math.random() - .5) * 80, cy = H / 2 + (Math.random() - .5) * 60;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'crack-layer');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  const paths = [];
  const ray = (x, y, ang, len, depth) => {
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let s = 0; s < len; s++) {
      ang += (Math.random() - .5) * .7;
      const step = 22 + Math.random() * 48;
      x += Math.cos(ang) * step; y += Math.sin(ang) * step;
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (depth < 2 && Math.random() < .22) ray(x, y, ang + (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .6), 2 + rand(4), depth + 1);
      if (x < -50 || y < -50 || x > W + 50 || y > H + 50) break;
    }
    paths.push(d);
  };
  const n = 9 + rand(4);
  for (let k = 0; k < n; k++) ray(cx, cy, (k / n) * Math.PI * 2 + Math.random() * .4, 30, 0);
  // merkezdeki kırık halka
  let ring = '';
  for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 2, r = 16 + Math.random() * 10; ring += (k ? ' L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); }
  paths.push(ring);
  svg.innerHTML = paths.map(d => `<path pathLength="1" class="c-light" d="${d}" transform="translate(1.2 1.2)"/><path pathLength="1" class="c-dark" d="${d}"/>`).join('');
  document.body.appendChild(svg);
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 520);
  setTimeout(() => { toast(t('toastCrack'), 3600); svg.classList.add('heal'); }, 1700);
  setTimeout(() => { svg.remove(); cracking = false; }, 3200);
}

/* 1729 */
function ramanujan() {
  markFound('ramanujan');
  openModal(`
    <div class="kicker">${t('ramaTitle')}</div>
    <div class="big-num m">${fmt(1729)}</div>
    <p>${t('ramaText')}</p>
    <div class="eq-card m">1729 = 1³ + 12³ = 9³ + 10³</div>
    <div class="cite">G. H. Hardy, <i>Ramanujan</i> (1940)</div>`);
}

/* π Pastası (Monte Carlo) */
function pieGame() {
  markFound('pie');
  openModal(`
    <h3>${t('pieTitle')}</h3>
    <p>${t('pieText')}</p>
    <canvas id="pie-c"></canvas>
    <div class="pie-stats">
      <div>${t('pieN')}<b id="pn">0</b></div>
      <div>${t('pieIn')}<b id="pi-in">0</b></div>
      <div>${t('pieEst')}<b id="pe">—</b></div>
      <div>${t('pieErr')}<b id="perr">—</b></div>
    </div>
    <div class="controls center">
      <button class="btn" data-k="1">+1 🍒</button>
      <button class="btn" data-k="100">+100</button>
      <button class="btn primary" data-k="1000">+1000</button>
      <button class="btn ghost" data-k="0">${t('pieReset')}</button>
    </div>`, body => {
    const cv = $('#pie-c', body), ctx = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1), S = 280;
    cv.width = S * dpr; cv.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let N = 0, IN = 0;
    const base = () => {
      ctx.fillStyle = '#f6efe2'; ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = '#c9b89a'; ctx.lineWidth = 1; ctx.strokeRect(.5, .5, S - 1, S - 1);
      ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, 7);
      ctx.fillStyle = '#e8b670'; ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = '#c88a3c'; ctx.stroke();
      ctx.strokeStyle = 'rgba(160,100,40,.35)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(S / 2, S / 2); ctx.lineTo(S / 2 + Math.cos(a) * (S / 2 - 4), S / 2 + Math.sin(a) * (S / 2 - 4)); ctx.stroke(); }
    };
    const stats = () => {
      $('#pn', body).textContent = fmt(N);
      $('#pi-in', body).textContent = fmt(IN);
      if (N) {
        const est = 4 * IN / N;
        $('#pe', body).textContent = fmt(est, 4);
        $('#perr', body).textContent = fmt(Math.abs(est - Math.PI), 4);
      } else { $('#pe', body).textContent = '—'; $('#perr', body).textContent = '—'; }
    };
    const throwK = k => {
      for (let j = 0; j < k; j++) {
        const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, inside = x * x + y * y <= 1;
        N++; if (inside) IN++;
        ctx.beginPath(); ctx.arc((x + 1) * S / 2, (y + 1) * S / 2, k === 1 ? 4 : 1.6, 0, 7);
        ctx.fillStyle = inside ? '#b0182b' : '#7b7466'; ctx.fill();
      }
      stats();
    };
    base(); stats();
    $$('[data-k]', body).forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.k;
      if (!k) { N = 0; IN = 0; base(); stats(); } else throwK(k);
    }));
  });
}

/* Kayıp x */
function lostX() {
  markFound('lostx');
  openModal(`<div class="lost-big">x</div><h3>${t('lostTitle')}</h3><p>${t('lostText')}</p>`);
}
$('#lost-x').addEventListener('click', lostX);

/* Pi Günü */
function setPiDay(on) {
  document.body.classList.toggle('piday', on);
  $('#piday-banner').hidden = !on;
  parab.draw(); balance.render(true);
  if (on) markFound('piday');
}
(() => { const d = new Date(); if (d.getMonth() === 2 && d.getDate() === 14) setPiDay(true); })();

/* π amblemi: 3 tık, duraklama, 14 tık */
(() => {
  const em = $('#emblem');
  let burst = 0, prev = 0, last = 0;
  em.addEventListener('click', () => {
    const now = performance.now();
    if (now - last > 700) { prev = burst; burst = 0; }
    burst++; last = now;
    em.classList.remove('tick'); void em.offsetWidth; em.classList.add('tick');
    if (prev === 3 && burst === 14) { burst = 0; prev = 0; pieGame(); }
  });
})();

/* Konami kodu */
(() => {
  const K = ['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'];
  let buf = [];
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closePanel(); return; }
    if (!e.key || e.key.length > 12) return;
    buf.push(e.key.toLowerCase()); buf = buf.slice(-K.length);
    if (buf.join() === K.join()) { buf = []; formulaRain(); }
  });
})();

/* Konsol bulmacası */
function consolePuzzle() {
  console.log('%cx\'i Bul · Konsol Bulmacası / Console Puzzle', 'font:600 16px Georgia,serif;color:#1f3b73');
  console.log('%c  3x − 7 = 20', 'font:italic 20px Georgia,serif;color:#a3262a');
  console.log('Cevabı bulduysan konsola şunu yaz:  x(cevap)\nFound it? Type:  x(answer)');
}
window.x = function (v) {
  if (Number(v) === 9) {
    markFound('console');
    console.log('%c✓ x = 9. Doğru! / Correct! ∎', 'font:600 15px Georgia,serif;color:#2e6b3a');
    return '∎';
  }
  console.log('%c✗ Tekrar dene / Try again: 3x − 7 = 20', 'color:#a3262a');
  return '…';
};
consolePuzzle();

/* 404 için ana adresi sakla */
store.set('base', location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, ''));

/* ============================================================
   KEŞİFLER PANELİ
   ============================================================ */
const panel = $('#panel');
const TRY = {
  konami: formulaRain,
  euler: fireworks,
  ramanujan,
  divzero: () => crack(),
  pie: pieGame,
  piday: () => setPiDay(!document.body.classList.contains('piday')),
  notfound: () => {
    if (location.protocol === 'file:') { toast(t('toast404'), 4200); return; }
    location.href = store.get('base', './') + 'olmayan-sayfa-' + Date.now().toString(36);
  },
  console: () => { consolePuzzle(); toast(t('toastConsole'), 4200); },
  lostx: () => {
    const b = $('#lost-x');
    b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    setTimeout(() => b.classList.remove('pulse'), 3200);
  },
  mathlang: unlockMath
};

function renderPanel() {
  const list = $('#egg-list');
  list.innerHTML = EGGS.map((id, i) => {
    const e = egg(id);
    return `<li class="egg" data-id="${id}">
      <div class="egg-head"><span class="egg-no">${fmt(i + 1)}.</span><span class="egg-name">${e.n}</span><span class="egg-status"></span></div>
      <div class="egg-actions">
        <button class="btn ghost" type="button" data-act="hint" aria-expanded="false">${t('hint')}</button>
        <button class="btn ghost" type="button" data-act="ans" aria-expanded="false">${t('answer')}</button>
        <button class="btn ghost" type="button" data-act="try">${t('tryIt')}</button>
      </div>
      <div class="egg-hint" hidden>${e.h}</div>
      <div class="egg-ans" hidden>${e.a}</div>
    </li>`;
  }).join('');
  updateProgress();
}
$('#egg-list').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const li = b.closest('.egg'), id = li.dataset.id, act = b.dataset.act;
  if (act === 'try') {
    const keepOpen = id === 'piday' || id === 'console' || (id === 'notfound' && location.protocol === 'file:');
    if (!keepOpen) closePanel();
    setTimeout(TRY[id], keepOpen ? 0 : 250);
    return;
  }
  const box = $(act === 'hint' ? '.egg-hint' : '.egg-ans', li);
  box.hidden = !box.hidden;
  b.setAttribute('aria-expanded', String(!box.hidden));
});

let resetArmed = false;
$('#reset-btn').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!resetArmed) { resetArmed = true; b.textContent = t('resetSure'); setTimeout(() => { resetArmed = false; b.textContent = t('reset'); }, 3000); return; }
  resetArmed = false; found = new Set(); store.set('found', []); b.textContent = t('reset'); updateProgress();
});

function openPanel() { closeModal(); panel.hidden = false; }
function closePanel(silent) {
  if (panel.hidden) return;
  panel.hidden = true;
  if (!silent && /^#(cevaplar|answers)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
}
panel.addEventListener('click', e => { if (e.target.closest('[data-close]')) closePanel(); });
$('#chip').addEventListener('click', openPanel);
$('#key-link').addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', '#cevaplar'); openPanel(); });
const checkHash = () => { if (/^#(cevaplar|answers)$/.test(location.hash)) openPanel(); };
window.addEventListener('hashchange', checkHash);

/* ---------------- başlat ---------------- */
applyI18n();
checkHash();
})();
