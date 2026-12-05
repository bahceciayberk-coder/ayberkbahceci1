/* x-LAB · Cebir Laboratuvarı · v2.0 — tek dosya derlemesi (kaynak: src/) */
(() => {
'use strict';

/* ===== 00-core.js ===== */
/* ==========================================================================
   x-LAB · Cebir Laboratuvarı — v2.0
   Bölümler: çekirdek · çizim · giriş · deney 01–06 · ifade çözümleyici ·
             terminal · keşifler · başlatma
   ========================================================================== */

/* ------------------------------------------------------------ yardımcılar */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const randInt = n => Math.floor(Math.random() * n);
const TAU = Math.PI * 2;
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const store = {
  get(k, d) { try { const v = localStorage.getItem('xlab.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('xlab.' + k, JSON.stringify(v)); } catch (e) { /* özel mod */ } }
};

/* ------------------------------------------------------------ durum */
let lang = store.get('lang', 'tr');
let mathUnlocked = !!store.get('mathlang', false);
if (!['tr', 'en', 'math'].includes(lang) || (lang === 'math' && !mathUnlocked)) lang = 'tr';
let theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

const hooks = { theme: [], lang: [] };
const onTheme = fn => hooks.theme.push(fn);
const onLang = fn => hooks.lang.push(fn);
const TRY = {};   // panel "▶ Dene" işlevleri (modüller doldurur)

/* ------------------------------------------------------------ Matematikçe */
const MATH_RULES = (() => {
  try {
    const word = (w, r) => [new RegExp(`(?<![\\p{L}\\p{N}])(?:${w})(?![\\p{L}])`, 'gu'), r];
    const stem = (w, r) => [new RegExp(`(?<![\\p{L}])(?:${w})`, 'gu'), r];
    return [
      word('veya|ya da', '∨'), word('ve', '∧'), word('değil(?:dir)?', '¬'),
      word('[Hh]er|[Tt]üm|[Bb]ütün', '∀'), word('vardır|var', '∃'), word('yoktur|yok', '∄'),
      word('eşittir', '='), word('ise', '⟹'), word('yaklaşık(?:ça)?', '≈'),
      word('sıfır', '0'), word('bir', '1'), word('iki', '2'), word('üç', '3'), word('dört', '4'),
      word('kez|katı', '×'), word('artı', '+'), word('eksi', '−'),
      stem('[Kk]ök', '√'), stem('[Tt]oplam', '∑'), stem('[Çç]arpım', '∏'), stem('[Ss]onsuz', '∞'),
      stem('[Dd]eney', '⚗'), stem('[Dd]enklem', '⩵'), stem('[Mm]atris', '▦'), stem('[Çç]ember', '◯'),
      stem('[Ff]onksiyon', 'ƒ'), stem('[Kk]aos', '∿'), stem('[Kk]are', '□'), stem('[Dd]önme', '↻'),
      stem('[Dd]öngü', '⟲'), stem('[İi]spat', '⊢'), stem('[Tt]eorem', '⊨'), stem('[Ss]ayı', '#')
    ];
  } catch (e) { return []; }
})();
const mathCache = new Map();
function mathify(s) {
  if (typeof s !== 'string') return s;
  if (mathCache.has(s)) return mathCache.get(s);
  const out = s.split(/(<[^>]*>)/).map(part => {
    if (part.charAt(0) === '<') return part;
    let p = part;
    for (const [re, rep] of MATH_RULES) p = p.replace(re, rep);
    return p;
  }).join('');
  mathCache.set(s, out);
  return out;
}

/* ------------------------------------------------------------ çeviri */
function t(key, vars) {
  let s;
  if (lang === 'en') s = I18N.en[key];
  if (s === undefined) s = I18N.tr[key];
  if (s === undefined) return key;
  if (lang === 'math') { const o = I18N.math && I18N.math[key]; s = o !== undefined ? o : mathify(s); }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}
function egg(id) {
  const src = (lang === 'en' ? I18N.en.eggs : I18N.tr.eggs)[id] || I18N.tr.eggs[id];
  return lang === 'math' ? { n: mathify(src.n), h: mathify(src.h), a: mathify(src.a) } : src;
}
const stripTags = s => String(s).replace(/<[^>]*>/g, '');

/* ------------------------------------------------------------ sayı biçimleri */
const SUPS = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const sup = n => String(n).split('').map(c => SUPS[c] || c).join('');
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = n => String(n).split('').map(c => (c >= '0' && c <= '9' ? SUBS[+c] : c)).join('');
const trimZeros = s => (s.indexOf('.') >= 0 && s.indexOf('e') < 0 ? s.replace(/\.?0+$/, '') : s);
const decComma = () => lang !== 'en';
function sciParts(v, digits) {
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = trimZeros((v / Math.pow(10, e)).toFixed(digits));
  if (Math.abs(parseFloat(m)) >= 10) { e += 1; m = trimZeros((v / Math.pow(10, e)).toFixed(digits)); }
  return [m, e];
}
/* metin içi: kırpılmış ondalık, Unicode eksi, TR'de virgül */
function fx(v, d = 3) {
  if (typeof v !== 'number' || Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (Math.abs(v) < 1e-12) v = 0;
  const a = Math.abs(v);
  let s;
  if (a !== 0 && (a >= 1e7 || a < Math.pow(10, -d) / 2)) { const [m, e] = sciParts(v, 3); s = `${m}·10${sup(e)}`; }
  else { s = trimZeros(v.toFixed(d)); if (s === '-0') s = '0'; }
  s = s.replace(/^-/, '−');
  return decComma() ? s.replace('.', ',') : s;
}
/* sabit ondalık (titremeyen ölçüm göstergeleri için) */
function ff(v, d = 3) {
  if (typeof v !== 'number' || Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (Math.abs(v) >= 1e7) return fx(v, d);
  let s = v.toFixed(d);
  if (/^-0\.?0*$/.test(s)) s = s.slice(1);
  s = s.replace(/^-/, '−');
  return decComma() ? s.replace('.', ',') : s;
}
/* KaTeX için */
function ftex(v, d = 3) {
  if (typeof v !== 'number' || Number.isNaN(v)) return '\\text{—}';
  if (!Number.isFinite(v)) return v > 0 ? '\\infty' : '-\\infty';
  if (Math.abs(v) < 1e-12) v = 0;
  const a = Math.abs(v);
  let s;
  if (a !== 0 && (a >= 1e7 || a < Math.pow(10, -d) / 2)) { const [m, e] = sciParts(v, 3); s = `${m}\\cdot 10^{${e}}`; }
  else { s = trimZeros(v.toFixed(d)); if (s === '-0') s = '0'; }
  return decComma() ? s.replace('.', '{,}') : s;
}
const isNiceNum = (v, d = 3) => Math.abs(v - parseFloat(v.toFixed(d))) < 1e-9;

/* ------------------------------------------------------------ renkler */
let cssCache = {};
const cssv = name => (name in cssCache ? cssCache[name] : (cssCache[name] = getComputedStyle(document.documentElement).getPropertyValue(name).trim()));
function hexRGB(hex) {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return Number.isNaN(n) ? [128, 128, 128] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const col = (name, a = 1) => { const [r, g, b] = hexRGB(cssv('--' + name)); return `rgba(${r},${g},${b},${a})`; };
function mixRGB(c1, c2, t) { return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))]; }
const palCache = new Map();
function palette(n, alpha) {
  const key = `${theme}|${document.documentElement.classList.contains('piday')}|${n}|${alpha}`;
  if (palCache.has(key)) return palCache.get(key);
  const stops = ['cyan', 'violet', 'magenta', 'amber'].map(c => hexRGB(cssv('--' + c)));
  const out = [];
  for (let k = 0; k < n; k++) {
    const u = (k / Math.max(1, n)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(u));
    const [r, g, b] = mixRGB(stops[i], stops[i + 1], u - i);
    out.push(`rgba(${r},${g},${b},${alpha})`);
  }
  palCache.set(key, out);
  return out;
}
function hueColor(h, s, l, a) { return `hsla(${Math.round(h * 360)},${s}%,${l}%,${a})`; }

/* ------------------------------------------------------------ tuval */
function setupCanvas(cv, onResize) {
  const ctx = cv.getContext('2d');
  const st = { cv, ctx, w: 0, h: 0, dpr: 1 };
  /* ilk ölçüm sessizdir: modül kendi değişkenlerini kurduktan sonra çizer */
  const resize = (silent) => {
    const r = cv.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (Math.abs(r.width - st.w) < 0.5 && Math.abs(r.height - st.h) < 0.5 && dpr === st.dpr) return;
    st.w = r.width; st.h = r.height; st.dpr = dpr;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (onResize && silent !== true) onResize(st);
  };
  if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(cv);
  else window.addEventListener('resize', () => resize());
  resize(true);
  st.resize = resize;
  return st;
}
function watchVisible(el, cb) {
  if (!('IntersectionObserver' in window)) { cb(true); return; }
  new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: '120px' }).observe(el);
}
const pointerPos = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
function arrow(ctx, x1, y1, x2, y2, color, w = 2.4, head = 11) {
  const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  const hh = Math.min(head, len * 0.45);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(ang) * hh * 0.7, y2 - Math.sin(ang) * hh * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hh * Math.cos(ang - 0.42), y2 - hh * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - hh * Math.cos(ang + 0.42), y2 - hh * Math.sin(ang + 0.42));
  ctx.closePath(); ctx.fill();
}
const monoFont = (px, w = 500) => `${w} ${px}px "JetBrains Mono", ui-monospace, monospace`;
const mathFont = (px) => `italic 600 ${px}px Georgia, "STIX Two Text", serif`;

/* ------------------------------------------------------------ KaTeX */
function texFallback(s) {
  let o = s;
  const rep = [
    [/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g, (m, b) => '[' + b.replace(/\\\\/g, '; ').replace(/&/g, ' ') + ']'],
    [/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)'], [/\\sqrt\{([^{}]*)\}/g, '√($1)'],
    [/\\text\{([^{}]*)\}/g, '$1'], [/\\mathrm\{([^{}]*)\}/g, '$1'], [/\\operatorname\{([^{}]*)\}/g, '$1'],
    [/\\hat\{\\imath\}/g, 'î'], [/\\hat\{\\jmath\}/g, 'ĵ'], [/\\overline\{([^{}]*)\}/g, '$1̄'],
    [/\^\{([^{}]*)\}/g, (m, a) => sup(a)], [/\^(\d)/g, (m, a) => sup(a)], [/_\{([^{}]*)\}/g, (m, a) => sub(a)], [/_(\d)/g, (m, a) => sub(a)],
    [/\\cdot/g, '·'], [/\\times/g, '×'], [/\\pm/g, '±'], [/\\mp/g, '∓'], [/\\lambda/g, 'λ'], [/\\Delta/g, 'Δ'], [/\\pi/g, 'π'],
    [/\\varphi|\\phi/g, 'φ'], [/\\theta/g, 'θ'], [/\\sum/g, 'Σ'], [/\\prod/g, '∏'], [/\\infty/g, '∞'], [/\\le(q)?/g, '≤'], [/\\ge(q)?/g, '≥'],
    [/\\neq?/g, '≠'], [/\\approx/g, '≈'], [/\\to/g, '→'], [/\\mapsto/g, '↦'], [/\\in/g, '∈'], [/\\equiv/g, '≡'], [/\\Rightarrow/g, '⇒'],
    [/\\triangleright/g, '▷'], [/\\cdots|\\dots|\\ldots/g, '…'], [/\\pmod\{([^{}]*)\}/g, '(mod $1)'], [/\\det/g, 'det'], [/\\checkmark/g, '✓'],
    [/\\left|\\right/g, ''], [/\\[,;:!]|\\quad|\\qquad/g, ' '], [/\{,\}/g, ','], [/\\prime/g, '′'], [/[{}]/g, ''], [/\\/g, '']
  ];
  for (const [re, r] of rep) o = o.replace(re, r);
  return o;
}
function tex(el, src, display) {
  if (!el) return;
  if (el._tex === src && el.childNodes.length) return;
  el._tex = src;
  if (window.katex) {
    try { window.katex.render(src, el, { throwOnError: false, displayMode: !!display, strict: 'ignore', output: 'html' }); return; }
    catch (e) { /* düş */ }
  }
  el.textContent = texFallback(src);
  el.classList.add('tex-fallback');
}
function renderTexIn(root) { $$('.tex[data-tex]', root).forEach(el => { el._tex = null; tex(el, el.getAttribute('data-tex'), el.classList.contains('display')); }); }

/* ------------------------------------------------------------ bildirim & pencere */
function toast(msg, ms = 3200) {
  if (!msg) return;
  const el = document.createElement('div');
  el.className = 'toast'; el.innerHTML = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
}
const modalEl = $('#modal');
let modalCleanup = null;
function openModal(html, onOpen, opts = {}) {
  closePanel(true);
  if (modalCleanup) { modalCleanup(); modalCleanup = null; }
  const box = $('.modal-box', modalEl);
  box.classList.toggle('wide', !!opts.wide);
  $('#modal-body').innerHTML = html;
  modalEl.hidden = false;
  renderTexIn($('#modal-body'));
  if (onOpen) modalCleanup = onOpen($('#modal-body')) || null;
}
function closeModal() {
  if (modalEl.hidden) return;
  modalEl.hidden = true;
  if (modalCleanup) { modalCleanup(); modalCleanup = null; }
  $('#modal-body').innerHTML = '';
}
modalEl.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });

/* ------------------------------------------------------------ keşifler */
const EGGS = ['konami', 'euler', 'ramanujan', 'divzero', 'pie', 'piday', 'notfound', 'console', 'lostx', 'mathlang', 'golden', 'period3', 'mandelbrot'];
let found = new Set((store.get('found', []) || []).filter(e => EGGS.includes(e)));
function markFound(id) {
  if (found.has(id)) return;
  found.add(id);
  store.set('found', [...found]);
  updateProgress();
  if (found.size === EGGS.length) toast(t('toastAll'), 5200);
  else toast(t('toastFound', { n: found.size, t: EGGS.length }));
}
function updateProgress() {
  $('#chip-n').textContent = `${found.size}/${EGGS.length}`;
  const pf = $('#prog-fill'); if (pf) pf.style.width = (100 * found.size / EGGS.length) + '%';
  const pt = $('#prog-text'); if (pt) pt.textContent = t('progress', { n: found.size, t: EGGS.length });
  $$('#egg-list .egg').forEach(li => {
    const f = found.has(li.dataset.id);
    li.classList.toggle('found', f);
    $('.egg-status', li).textContent = f ? t('foundL') : t('notFoundL');
  });
}

/* ------------------------------------------------------------ panel */
const panelEl = $('#panel');
function renderPanel() {
  $('#egg-list').innerHTML = EGGS.map((id, i) => {
    const e = egg(id);
    return `<li class="egg" data-id="${id}">
      <div class="egg-head"><span class="egg-no">${String(i + 1).padStart(2, '0')}</span><span class="egg-name">${e.n}</span><span class="egg-status"></span></div>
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
function openPanel() { closeModal(); panelEl.hidden = false; }
function closePanel(silent) {
  if (panelEl.hidden) return;
  panelEl.hidden = true;
  if (!silent && /^#(cevaplar|answers)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
}
panelEl.addEventListener('click', e => { if (e.target.closest('[data-close]')) closePanel(); });
$('#egg-list').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const li = b.closest('.egg'), id = li.dataset.id, act = b.dataset.act;
  if (act === 'try') {
    const stay = id === 'piday' || id === 'console' || (id === 'notfound' && location.protocol === 'file:');
    if (!stay) closePanel();
    setTimeout(() => { if (TRY[id]) TRY[id](); }, stay ? 0 : 260);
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

/* ------------------------------------------------------------ tema & dil */
function setTheme(th) {
  if (th !== 'dark' && th !== 'light') return;
  theme = th;
  document.documentElement.setAttribute('data-theme', th);
  store.set('theme', th);
  cssCache = {}; palCache.clear();
  hooks.theme.forEach(f => f());
}
function refreshColors() { cssCache = {}; palCache.clear(); hooks.theme.forEach(f => f()); }
function applyI18n() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'tr';
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = stripTags(t(el.getAttribute('data-i18n-ph'))); });
  $$('[data-i18n-title]').forEach(el => { const s = stripTags(t(el.getAttribute('data-i18n-title'))); el.title = s; el.setAttribute('aria-label', s); });
  $$('.seg-btn').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  $('#lang-math').hidden = !mathUnlocked;
  $('#stat-lang').textContent = mathUnlocked ? '3' : '2';
  document.title = 'x-LAB · ' + stripTags(t('brandSub'));
  renderTexIn(document);
  renderPanel();
  hooks.lang.forEach(f => f());
}
function setLang(l) {
  if (l === 'math' && !mathUnlocked) return;
  if (!['tr', 'en', 'math'].includes(l)) return;
  lang = l; store.set('lang', l);
  applyI18n();
}
function unlockMath() {
  if (!mathUnlocked) {
    mathUnlocked = true; store.set('mathlang', true);
    toast(t('toastMath'));
    markFound('mathlang');
  }
  setLang('math');
}

/* aralık kaydırıcılarının dolu kısmı */
function fillRange(el) {
  const min = parseFloat(el.min || 0), max = parseFloat(el.max || 100), v = parseFloat(el.value);
  el.style.setProperty('--fill', (100 * (v - min) / (max - min || 1)) + '%');
}
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[type=range]')) fillRange(e.target); });

/* ===== 05-draw.js ===== */
/* ------------------------------------------------------------ ortak çizimler */

/* Modüler çarpım çemberi: k ↦ m·k (mod n) */
function drawTimesTable(ctx, w, h, n, m, o = {}) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
  const R = Math.min(w, h) * (o.radius || 0.44), cx = w / 2, cy = h / 2;
  const glow = theme === 'dark';
  // ölçek halkası
  ctx.strokeStyle = col('cv-grid'); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, TAU); ctx.stroke();
  for (let k = 0; k < 60; k++) {
    const a = TAU * k / 60, r1 = R + 10, r2 = R + (k % 5 ? 14 : 19);
    ctx.beginPath(); ctx.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); ctx.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); ctx.stroke();
  }
  // kirişler
  const alpha = o.alpha || (glow ? 0.5 : 0.55);
  const colors = o.colors || palette(n, alpha);
  ctx.globalCompositeOperation = glow ? 'lighter' : 'source-over';
  ctx.lineWidth = o.lw || (n > 300 ? 0.8 : 1);
  const P = a => [cx + R * Math.cos(a), cy - R * Math.sin(a)];
  for (let k = 0; k < n; k++) {
    const a1 = Math.PI - TAU * k / n, a2 = Math.PI - TAU * (m * k) / n;
    const [x1, y1] = P(a1), [x2, y2] = P(a2);
    if (Math.abs(x1 - x2) + Math.abs(y1 - y2) < 0.5) continue;
    ctx.strokeStyle = colors[k];
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // çember ve noktalar
  ctx.strokeStyle = col('cyan', glow ? 0.55 : 0.6); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  if (n <= 160) {
    ctx.fillStyle = col('text', 0.85);
    for (let k = 0; k < n; k++) { const [x, y] = P(Math.PI - TAU * k / n); ctx.beginPath(); ctx.arc(x, y, n <= 60 ? 2.4 : 1.4, 0, TAU); ctx.fill(); }
  }
  if (o.labels && n <= 40) {
    ctx.fillStyle = col('cv-text'); ctx.font = monoFont(10); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let k = 0; k < n; k++) { const a = Math.PI - TAU * k / n; ctx.fillText(String(k), cx + (R + 28) * Math.cos(a), cy - (R + 28) * Math.sin(a)); }
  }
  // 0 noktası işareti
  const [x0, y0] = P(Math.PI);
  ctx.fillStyle = col('green'); ctx.beginPath(); ctx.arc(x0, y0, 3.5, 0, TAU); ctx.fill();
  ctx.restore();
}

/* Dizin kartlarındaki küçük çizimler */
function genIndexIcons() {
  const mod = $('[data-gen="mod"]');
  if (mod) {
    let d = ''; const n = 60, m = 2, R = 34, cx = 60, cy = 40;
    for (let k = 0; k < n; k++) {
      const a1 = Math.PI - TAU * k / n, a2 = Math.PI - TAU * m * k / n;
      d += `M${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy - R * Math.sin(a1)).toFixed(1)}L${(cx + R * Math.cos(a2)).toFixed(1)} ${(cy - R * Math.sin(a2)).toFixed(1)}`;
    }
    mod.setAttribute('d', d);
  }
  const bif = $('[data-gen="bif"]');
  if (bif) {
    let d = '';
    for (let i = 0; i < 110; i++) {
      const r = 2.7 + 1.3 * i / 109; let x = 0.5;
      for (let k = 0; k < 300; k++) x = r * x * (1 - x);
      const seen = new Set();
      for (let k = 0; k < 36; k++) {
        x = r * x * (1 - x);
        const y = Math.round((1 - x) * 64 + 6);
        if (seen.has(y)) continue; seen.add(y);
        d += `M${(5 + i).toFixed(1)} ${y}h0.4`;
      }
    }
    bif.setAttribute('d', d);
  }
}

/* ===== 10-hero.js ===== */
/* ------------------------------------------------------------ giriş osilatörü */
(() => {
  const cv = $('#hero-c'); if (!cv) return;
  let m = 2, running = !REDUCED, visible = true, raf = 0, last = 0;
  const out = $('#hero-m');
  const S = setupCanvas(cv, () => draw());
  function draw() {
    if (!S.w) return;
    drawTimesTable(S.ctx, S.w, S.h, 240, m, { radius: 0.42 });
    out.textContent = 'm = ' + (decComma() ? m.toFixed(3).replace('.', ',') : m.toFixed(3));
  }
  function loop(ts) {
    if (!running || !visible || document.hidden) { raf = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    m += dt * 0.11;
    if (m > 51) m = 2;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && running && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  watchVisible(cv, v => { visible = v; kick(); });
  document.addEventListener('visibilitychange', kick);
  cv.addEventListener('click', () => { running = !running; if (running) kick(); else draw(); });
  onTheme(draw); onLang(draw);
  draw(); kick();
})();

/* ===== 20-exp1.js ===== */
/* ------------------------------------------------------------ Deney 01 · Harezmi'nin karesi */
(() => {
  const svg = $('#e1-svg'); if (!svg) return;
  const VB = { w: 640, h: 440, ml: 74, mt: 64, mr: 44, mb: 84 };
  const N_STEPS = 5;
  let b = 10, c = 39, step = 0, playing = false, playTimer = 0;
  let cur = null, anim = null, raf = 0;

  svg.innerHTML = `
    <defs><pattern id="e1-gp" width="20" height="20" patternUnits="userSpaceOnUse"><path class="e1-grid" d="M20 0H0V20" fill="none"/></pattern></defs>
    <rect x="0" y="0" width="${VB.w}" height="${VB.h}" fill="url(#e1-gp)"/>
    <rect id="e1-B" class="e1-big"/>
    <rect id="e1-RW" class="e1-rect"/>
    <rect id="e1-R1" class="e1-rect"/>
    <rect id="e1-R2" class="e1-rect"/>
    <rect id="e1-C" class="e1-corner"/>
    <rect id="e1-S" class="e1-sq"/>
    <text id="e1-tSq" class="var">x²</text>
    <text id="e1-tXl" class="var">x</text>
    <text id="e1-tXt" class="var">x</text>
    <text id="e1-tRW" class="amb"></text>
    <text id="e1-tB" class="dim"></text>
    <text id="e1-tR1" class="amb"></text>
    <text id="e1-tR2" class="amb"></text>
    <text id="e1-tH1" class="dim"></text>
    <text id="e1-tH2" class="dim"></text>
    <text id="e1-tC" class="cor"></text>
    <text id="e1-tBig" class="big"></text>
    <text id="e1-tArea" class="cap" x="${VB.w / 2}" y="${VB.h - 22}"></text>`;
  const E = id => $('#e1-' + id, svg);
  const R = { S: E('S'), RW: E('RW'), R1: E('R1'), R2: E('R2'), C: E('C'), B: E('B') };
  const T = { sq: E('tSq'), xl: E('tXl'), xt: E('tXt'), rw: E('tRW'), b: E('tB'), r1: E('tR1'), r2: E('tR2'), h1: E('tH1'), h2: E('tH2'), c: E('tC'), big: E('tBig') };

  const geom = () => { const h = b / 2, S = c + h * h, r = Math.sqrt(S); return { h, S, r, x: r - h }; };

  function pose(st) {
    const { h, x } = geom();
    const aw = VB.w - VB.ml - VB.mr, ah = VB.h - VB.mt - VB.mb;
    const s = Math.min(aw / (x + b), ah / (x + h));
    const Wu = st === 0 ? x : st === 1 ? x + b : x + h;
    const Hu = st <= 1 ? x : x + h;
    const ox = VB.ml + (aw - Wu * s) / 2, oy = VB.mt + (ah - Hu * s) / 2;
    const Q = (X, Y, W, H, o) => ({ x: ox + X * s, y: oy + Y * s, w: W * s, h: H * s, o });
    return {
      S: Q(0, 0, x, x, 1),
      RW: st === 0 ? Q(x, 0, 0, x, 0) : Q(x, 0, b, x, st === 1 ? 1 : 0),
      R1: Q(x, 0, h, x, st >= 2 ? 1 : 0),
      R2: st >= 2 ? Q(0, x, x, h, 1) : Q(x + h, 0, h, x, 0),
      C: Q(x, x, h, h, st >= 3 ? 1 : 0),
      B: Q(0, 0, x + h, x + h, st >= 4 ? 1 : 0),
      L: { sq: 1, xl: 1, xt: 1, rw: st === 1 ? 1 : 0, b: st === 1 ? 1 : 0, r1: st >= 2 ? 1 : 0, r2: st >= 2 ? 1 : 0, h1: st >= 2 ? 1 : 0, h2: st >= 2 ? 1 : 0, c: st >= 3 ? 1 : 0, big: st >= 4 ? 1 : 0 }
    };
  }
  function mix(a, b2, k) {
    if (typeof a === 'number') return lerp(a, b2, k);
    const o = {};
    for (const key in a) o[key] = mix(a[key], b2[key], k);
    return o;
  }
  const setRect = (el, r) => {
    el.setAttribute('x', r.x.toFixed(2)); el.setAttribute('y', r.y.toFixed(2));
    el.setAttribute('width', Math.max(0, r.w).toFixed(2)); el.setAttribute('height', Math.max(0, r.h).toFixed(2));
    el.style.opacity = r.o.toFixed(3);
  };
  const setText = (el, x, y, o) => { el.setAttribute('x', x.toFixed(1)); el.setAttribute('y', y.toFixed(1)); el.style.opacity = o.toFixed(3); };
  const fits = (r, txt) => (r.w > Math.max(30, txt.length * 9) && r.h > 22 ? 1 : 0);

  function apply(p) {
    for (const k in R) setRect(R[k], p[k]);
    const { S, RW, R1, R2, C, B, L } = p;
    setText(T.sq, S.x + S.w / 2, S.y + S.h / 2, L.sq * (S.w > 34 ? 1 : 0));
    setText(T.xl, S.x - 16, S.y + S.h / 2, L.xl);
    setText(T.xt, S.x + S.w / 2, S.y - 16, L.xt);
    setText(T.rw, RW.x + RW.w / 2, RW.y + RW.h / 2, L.rw * fits(RW, T.rw.textContent));
    setText(T.b, RW.x + RW.w / 2, RW.y - 16, L.b);
    setText(T.r1, R1.x + R1.w / 2, R1.y + R1.h / 2, L.r1 * fits(R1, T.r1.textContent));
    setText(T.r2, R2.x + R2.w / 2, R2.y + R2.h / 2, L.r2 * fits(R2, T.r2.textContent));
    setText(T.h1, R1.x + R1.w / 2, R1.y - 16, L.h1);
    setText(T.h2, R2.x - 18, R2.y + R2.h / 2, L.h2);
    setText(T.c, C.x + C.w / 2, C.y + C.h / 2, L.c * fits(C, T.c.textContent));
    setText(T.big, B.x + B.w / 2, B.y + B.h + 24, L.big);
  }

  function labels() {
    const { h, S, r, x } = geom();
    T.rw.textContent = `${fx(b)}x`;
    T.b.textContent = `b = ${fx(b)}`;
    T.r1.textContent = T.r2.textContent = `${fx(h)}x`;
    T.h1.textContent = T.h2.textContent = fx(h);
    T.c.textContent = fx(h * h);
    T.big.textContent = `x + ${fx(h)} = ${fx(r, 4)}`;
    const area = t('e1area');
    const caps = [
      'x² = ?',
      `${area}: x² + ${fx(b)}x = ${fx(c)}`,
      `x² + 2 · ${fx(h)}x = ${fx(c)}`,
      `${area}: ${fx(c)} + ${fx(h * h)} = ${fx(S)}`,
      `x + ${fx(h)} = √${fx(S)} = ${fx(r, 4)}`,
      `x = ${fx(r, 4)} − ${fx(h)} = ${fx(x, 4)}`
    ];
    E('tArea').textContent = caps[step];
  }

  function derivation() {
    const { h, S, r, x } = geom();
    const B = ftex(b), C = ftex(c), H = ftex(h), H2 = ftex(h * h), SS = ftex(S, 4);
    const hp = Number.isInteger(h) ? H : `\\left(${H}\\right)`;
    const eqR = isNiceNum(r, 4) ? '=' : '\\approx', eqX = isNiceNum(x, 4) ? '=' : '\\approx';
    const L = [
      'x^2',
      `x^2 + ${B}x = ${C}`,
      `x^2 + 2\\cdot ${hp}\\,x = ${C}`,
      `x^2 + ${B}x + ${hp}^2 = ${C} + ${H2}`,
      `(x + ${H})^2 = ${SS} \\;\\Rightarrow\\; x + ${H} = \\sqrt{${SS}} ${eqR} ${ftex(r, 4)}`,
      `x = ${ftex(r, 4)} - ${H} ${eqX} ${ftex(x, 4)}`
    ];
    const ol = $('#e1-deriv');
    if (ol.children.length !== L.length) {
      ol.innerHTML = L.map((_, i) => `<li><span class="dn">(${i + 1})</span><span class="tx"></span><span class="dnote"></span></li>`).join('');
    }
    [...ol.children].forEach((li, i) => {
      tex($('.tx', li), L[i]);
      $('.dnote', li).innerHTML = t('e1n' + i) + (i === 5 ? ' <button class="qed" type="button" title="q.e.d." aria-label="q.e.d.">∎</button>' : '');
    });
    stepClasses();
  }
  function stepClasses() {
    [...$('#e1-deriv').children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'cur' : 'todo'; });
    $$('#e1-dots button').forEach((bt, i) => { bt.className = i === step ? 'on' : i < step ? 'past' : ''; });
    $('#e1-status').textContent = t('e1step', { k: step, n: N_STEPS });
    $('#e1-cap').innerHTML = `<b>${String(step).padStart(2, '0')}</b><span>${t('e1s' + step)}</span>`;
    $('#e1-prev').disabled = step === 0;
    $('#e1-next').disabled = step === N_STEPS;
  }
  function readouts() {
    const { h, S, r, x } = geom();
    const rows = [
      [t('e1x'), ff(x, 4), 'hl'],
      [t('e1h2'), ff(h * h, 4)],
      [t('e1S'), ff(S, 4)],
      [t('e1root'), ff(r, 4)],
      [t('e1check'), `x² + bx = ${ff(x * x + b * x, 3)} ✓`, 'ok'],
      [t('e1second'), `${ff(-r - h, 4)}`, 'bad'],
      ['', `<span class="dim">${t('e1neg')}</span>`]
    ];
    $('#e1-ro').innerHTML = rows.map(([k, v, cl]) => `<dt>${k}</dt><dd class="${cl || ''}">${v}</dd>`).join('');
  }

  function goTo(st) {
    st = clamp(st, 0, N_STEPS);
    if (st === step && !anim) return;
    const from = cur || pose(step);
    step = st;
    const to = pose(step);
    labels(); stepClasses();
    if (REDUCED) { cur = to; apply(cur); return; }
    anim = { from, to, t0: performance.now(), dur: 780 };
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (!anim) return;
    const k = clamp((now - anim.t0) / anim.dur, 0, 1);
    cur = mix(anim.from, anim.to, easeInOut(k));
    apply(cur);
    if (k < 1) raf = requestAnimationFrame(tick); else anim = null;
  }
  function snap() { anim = null; cur = pose(step); labels(); apply(cur); }
  function full() { snap(); derivation(); readouts(); }

  function setPlaying(p) {
    playing = p;
    clearTimeout(playTimer);
    $('#e1-play').textContent = playing ? t('pause') : t('play');
    if (!playing) return;
    if (step === N_STEPS) goTo(0);
    const adv = () => {
      if (!playing) return;
      if (step >= N_STEPS) { setPlaying(false); return; }
      goTo(step + 1);
      playTimer = setTimeout(adv, 1900);
    };
    playTimer = setTimeout(adv, step === 0 ? 700 : 1200);
  }

  // kontroller
  $('#e1-dots').innerHTML = Array.from({ length: N_STEPS + 1 }, (_, i) => `<button type="button" data-s="${i}" aria-label="${i}">${i}</button>`).join('');
  $('#e1-dots').addEventListener('click', e => { const bt = e.target.closest('[data-s]'); if (bt) { setPlaying(false); goTo(+bt.dataset.s); } });
  $('#e1-prev').addEventListener('click', () => { setPlaying(false); goTo(step - 1); });
  $('#e1-next').addEventListener('click', () => { setPlaying(false); goTo(step + 1); });
  $('#e1-play').addEventListener('click', () => setPlaying(!playing));
  const sb = $('#e1-b'), sc = $('#e1-c');
  const sync = () => { $('#e1-bo').textContent = fx(b); $('#e1-co').textContent = fx(c); fillRange(sb); fillRange(sc); };
  sb.addEventListener('input', () => { b = +sb.value; sync(); full(); });
  sc.addEventListener('input', () => { c = +sc.value; sync(); full(); });
  $('#e1-reset').addEventListener('click', () => { b = 10; c = 39; sb.value = 10; sc.value = 39; sync(); setPlaying(false); step = 0; full(); });
  $('#e1-deriv').addEventListener('click', e => { if (e.target.closest('.qed')) unlockMath(); });

  onLang(() => { sync(); full(); $('#e1-play').textContent = playing ? t('pause') : t('play'); });
  sync(); full();
  $('#e1-play').textContent = t('play');

  TRY.mathlang = () => {
    document.getElementById('exp1').scrollIntoView({ behavior: 'smooth' });
    setPlaying(false); goTo(N_STEPS);
    setTimeout(unlockMath, 900);
  };
})();

/* ===== 30-exp2.js ===== */
/* ------------------------------------------------------------ Deney 02 · Matris dönüşümleri */
(() => {
  const cv = $('#e2-c'); if (!cv) return;
  const C30 = Math.cos(Math.PI / 6), S30 = Math.sin(Math.PI / 6);
  const PRESETS = {
    I: [1, 0, 0, 1], r90: [0, -1, 1, 0], r30: [C30, -S30, S30, C30], ref: [-1, 0, 0, 1],
    shear: [1, 1, 0, 1], scale: [2, 0, 0, 0.5], sing: [1, 2, 0.5, 1]
  };
  let A = { a: 1.5, b: 0.5, c: 0.25, d: 1 };
  let shown = { ...A };
  let v = { x: 1, y: 1 };
  const opt = { snap: true, eig: true, circ: false, vec: true };
  let tween = null, drag = null, goldenShown = false;
  const S = setupCanvas(cv, () => draw());
  const IN = { a: $('#e2-a'), b: $('#e2-b'), c: $('#e2-c-in'), d: $('#e2-d') };

  const extent = () => (S.w < 520 ? 7.6 : 10.5);
  const geo = () => { const sc = Math.min(S.w, S.h) / extent(); return { sc, cx: S.w / 2, cy: S.h / 2 }; };
  const snapV = x => (opt.snap ? Math.round(x * 4) / 4 : Math.round(x * 100) / 100);

  function eigen(M) {
    const tr = M.a + M.d, det = M.a * M.d - M.b * M.c, disc = tr * tr - 4 * det;
    const scale = 1e-9 * Math.max(1, tr * tr, Math.abs(det));
    const vec = l => {
      const r1 = [M.a - l, M.b], r2 = [M.c, M.d - l];
      const n1 = Math.hypot(r1[0], r1[1]), n2 = Math.hypot(r2[0], r2[1]);
      if (Math.max(n1, n2) < 1e-9) return null;
      const r = n1 >= n2 ? r1 : r2, vv = [-r[1], r[0]], n = Math.hypot(vv[0], vv[1]);
      return [vv[0] / n, vv[1] / n];
    };
    if (disc >= -scale) {
      const s = Math.sqrt(Math.max(0, disc)), l1 = (tr + s) / 2, l2 = (tr - s) / 2;
      const all = Math.abs(M.b) < 1e-9 && Math.abs(M.c) < 1e-9 && Math.abs(M.a - M.d) < 1e-9;
      return { real: true, tr, det, disc, l1, l2, v1: vec(l1), v2: Math.abs(disc) <= scale ? null : vec(l2), all };
    }
    return { real: false, tr, det, disc, re: tr / 2, im: Math.sqrt(-disc) / 2 };
  }
  function classify(M, E) {
    const near = (x, y, e = 1e-6) => Math.abs(x - y) < e;
    if ([M.a, M.b, M.c, M.d].every(x => Math.abs(x) < 1e-9)) return ['clsZero'];
    if (Math.abs(E.det) < 1e-9) return ['clsSingular'];
    if (near(M.a, 1) && near(M.d, 1) && near(M.b, 0) && near(M.c, 0)) return ['clsIdentity'];
    const orth = near(M.a * M.a + M.c * M.c, 1) && near(M.b * M.b + M.d * M.d, 1) && near(M.a * M.b + M.c * M.d, 0);
    if (orth) return E.det > 0 ? ['clsRotation', { a: fx(Math.atan2(M.c, M.a) * 180 / Math.PI, 1) }] : ['clsReflection'];
    if (!E.real) return ['clsSpiral'];
    if (E.all) return ['clsScalar'];
    if (Math.abs(E.disc) <= 1e-9 * Math.max(1, E.tr * E.tr)) return ['clsShear'];
    return E.det < 0 ? ['clsFlip'] : ['clsStretch'];
  }

  function draw() {
    const { ctx, w, h } = S; if (!w) return;
    const M = shown, { sc, cx, cy } = geo(), dark = theme === 'dark';
    const P = (x, y) => [cx + (M.a * x + M.b * y) * sc, cy - (M.c * x + M.d * y) * sc];
    const W = (x, y) => [cx + x * sc, cy - y * sc];
    ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
    // sabit ızgara
    ctx.lineWidth = 1; ctx.strokeStyle = col('cv-grid');
    ctx.beginPath();
    const nx = Math.ceil(w / 2 / sc) + 1, ny = Math.ceil(h / 2 / sc) + 1;
    for (let k = -nx; k <= nx; k++) { const X = Math.round(cx + k * sc) + 0.5; ctx.moveTo(X, 0); ctx.lineTo(X, h); }
    for (let k = -ny; k <= ny; k++) { const Y = Math.round(cy + k * sc) + 0.5; ctx.moveTo(0, Y); ctx.lineTo(w, Y); }
    ctx.stroke();
    ctx.strokeStyle = col('cv-axis'); ctx.beginPath(); ctx.moveTo(0, cy + 0.5); ctx.lineTo(w, cy + 0.5); ctx.moveTo(cx + 0.5, 0); ctx.lineTo(cx + 0.5, h); ctx.stroke();
    // dönüşmüş ızgara
    const K = 16, L = 60;
    ctx.lineWidth = 1; ctx.strokeStyle = col('cyan', dark ? 0.22 : 0.3);
    ctx.beginPath();
    for (let k = -K; k <= K; k++) {
      if (!k) continue;
      let p = P(k, -L), q = P(k, L); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      p = P(-L, k); q = P(L, k); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
    ctx.lineWidth = 1.8; ctx.strokeStyle = col('cyan', dark ? 0.6 : 0.7);
    ctx.beginPath();
    let p = P(-L, 0), q = P(L, 0); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    p = P(0, -L); q = P(0, L); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    ctx.stroke();
    // birim kare
    const det = M.a * M.d - M.b * M.c;
    const fc = Math.abs(det) < 1e-9 ? 'red' : det > 0 ? 'cyan' : 'amber';
    const sq = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    ctx.beginPath(); sq.forEach((pt, i) => (i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]))); ctx.closePath();
    ctx.fillStyle = col(fc, dark ? 0.2 : 0.16); ctx.fill();
    ctx.strokeStyle = col(fc, 0.95); ctx.lineWidth = Math.abs(det) < 1e-9 ? 3 : 1.6; ctx.stroke();
    const mc = P(0.5, 0.5);
    ctx.font = monoFont(12, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col(fc, 1);
    ctx.fillText(`det ${fx(det, 2)}`, mc[0], mc[1]);
    // birim çember → elips
    if (opt.circ) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = col('cv-text', 0.6); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, sc, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col('violet', 0.95); ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 128; i++) { const a = TAU * i / 128, pt = P(Math.cos(a), Math.sin(a)); i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]); }
      ctx.stroke();
    }
    // özvektörler
    if (opt.eig) {
      const E = eigen(M);
      if (E.real && !E.all) {
        [[E.v1, E.l1], [E.v2, E.l2]].forEach(([ev, l], i) => {
          if (!ev) return;
          ctx.setLineDash([7, 6]); ctx.strokeStyle = col('green', 0.75); ctx.lineWidth = 1.5;
          const a1 = W(-ev[0] * 30, -ev[1] * 30), a2 = W(ev[0] * 30, ev[1] * 30);
          ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke(); ctx.setLineDash([]);
          const L2 = extent() / 2 - 0.9, lp = W(ev[0] * L2 * (i ? -1 : 1), ev[1] * L2 * (i ? -1 : 1));
          ctx.fillStyle = col('cv-bg', 0.85); ctx.fillRect(lp[0] - 38, lp[1] - 10, 76, 20);
          ctx.fillStyle = col('green'); ctx.font = monoFont(12, 600); ctx.fillText(`λ${sub(i + 1)} = ${fx(l, 2)}`, lp[0], lp[1]);
        });
      }
    }
    // test vektörü
    if (opt.vec) {
      const v0 = W(v.x, v.y), v1 = P(v.x, v.y);
      ctx.setLineDash([4, 4]); arrow(ctx, cx, cy, v0[0], v0[1], col('amber', 0.55), 1.6, 9); ctx.setLineDash([]);
      arrow(ctx, cx, cy, v1[0], v1[1], col('amber'), 2.6, 12);
      ctx.fillStyle = col('amber'); ctx.font = mathFont(15); ctx.textAlign = 'left';
      ctx.fillText('v', v0[0] + 8, v0[1] - 8); ctx.fillText('Av', v1[0] + 8, v1[1] - 8);
      ctx.beginPath(); ctx.arc(v0[0], v0[1], 6, 0, TAU); ctx.fillStyle = col('amber', 0.9); ctx.fill();
    }
    // taban vektörleri
    const ti = P(1, 0), tj = P(0, 1);
    arrow(ctx, cx, cy, ti[0], ti[1], col('green'), 3, 13);
    arrow(ctx, cx, cy, tj[0], tj[1], col('magenta'), 3, 13);
    ctx.font = mathFont(17); ctx.textAlign = 'left';
    ctx.fillStyle = col('green'); ctx.fillText('î', ti[0] + 9, ti[1] + 16);
    ctx.fillStyle = col('magenta'); ctx.fillText('ĵ', tj[0] + 9, tj[1] - 8);
    [[ti, 'green'], [tj, 'magenta']].forEach(([pt, c0]) => {
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 7, 0, TAU); ctx.fillStyle = col('cv-bg'); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = col(c0); ctx.stroke();
    });
  }

  const pm = M => `\\begin{pmatrix} ${ftex(M.a, 3)} & ${ftex(M.b, 3)} \\\\ ${ftex(M.c, 3)} & ${ftex(M.d, 3)} \\end{pmatrix}`;
  function polyTex(cs, vname) {
    const n = cs.length - 1; let s = '';
    cs.forEach((c0, i) => {
      const c = Math.abs(c0) < 1e-12 ? 0 : c0, p = n - i;
      if (c === 0) return;
      const neg = c < 0, a = Math.abs(c);
      const coef = Math.abs(a - 1) < 1e-12 && p > 0 ? '' : ftex(a, 3);
      const vv = p === 0 ? '' : p === 1 ? vname : `${vname}^{${p}}`;
      s += s ? (neg ? ' - ' : ' + ') : (neg ? '-' : '');
      s += coef + vv;
    });
    return s || '0';
  }
  let roBuilt = false;
  function readouts() {
    const M = shown, E = eigen(M), ro = $('#e2-ro');
    if (!roBuilt) {
      ro.innerHTML = ['A', 'det', 'tr', 'char', 'eig', 'inv', 'area', 'or', 'v'].map(k => `<dt data-k="${k}"></dt><dd data-v="${k}"></dd>`).join('');
      roBuilt = true;
    }
    const L = k => $(`[data-k="${k}"]`, ro), V = k => $(`[data-v="${k}"]`, ro);
    L('A').textContent = 'A'; tex(V('A'), `A = ${pm(M)}`);
    L('det').textContent = t('e2det'); tex(V('det'), `\\det A = ad - bc = ${ftex(E.det, 3)}`);
    L('tr').textContent = t('e2tr'); tex(V('tr'), `\\operatorname{tr} A = a + d = ${ftex(E.tr, 3)}`);
    L('char').textContent = t('e2char'); tex(V('char'), `${polyTex([1, -E.tr, E.det], '\\lambda')} = 0`);
    L('eig').textContent = t('e2eigv');
    if (E.real) tex(V('eig'), Math.abs(E.l1 - E.l2) < 1e-9 ? `\\lambda_{1,2} = ${ftex(E.l1, 3)}` : `\\lambda_1 = ${ftex(E.l1, 3)},\\;\\; \\lambda_2 = ${ftex(E.l2, 3)}`);
    else {
      const imT = Math.abs(E.im - 1) < 1e-12 ? 'i' : `${ftex(E.im, 3)}\\,i`;
      const lam = Math.abs(E.re) < 1e-12 ? `\\pm ${imT}` : `${ftex(E.re, 3)} \\pm ${imT}`;
      tex(V('eig'), `\\lambda = ${lam} \\quad (|\\lambda| = ${ftex(Math.hypot(E.re, E.im), 3)},\\ \\theta = ${ftex(Math.atan2(E.im, E.re) * 180 / Math.PI, 1)}^{\\circ})`);
    }
    L('inv').textContent = t('e2invL');
    if (Math.abs(E.det) < 1e-9) { V('inv')._tex = null; V('inv').innerHTML = `<span class="bad">${t('e2undef')}</span>`; }
    else { const k = 1 / E.det; tex(V('inv'), `A^{-1} = ${pm({ a: M.d * k, b: -M.b * k, c: -M.c * k, d: M.a * k })}`); }
    L('area').textContent = t('e2area'); V('area').innerHTML = `|det A| = ${fx(Math.abs(E.det), 3)} ×`;
    L('or').textContent = t('e2orient');
    V('or').innerHTML = Math.abs(E.det) < 1e-9 ? `<span class="bad">${t('e2orZero')}</span>` : E.det > 0 ? `<span class="ok">${t('e2orPos')}</span>` : `<span class="hl">${t('e2orNeg')}</span>`;
    L('v').textContent = 'v ↦ Av';
    const Av = { x: M.a * v.x + M.b * v.y, y: M.c * v.x + M.d * v.y };
    tex(V('v'), `\\begin{pmatrix} ${ftex(v.x, 2)} \\\\ ${ftex(v.y, 2)} \\end{pmatrix} \\mapsto \\begin{pmatrix} ${ftex(Av.x, 2)} \\\\ ${ftex(Av.y, 2)} \\end{pmatrix}`);
    const [key, vars] = classify(M, E);
    const msg = $('#e2-msg');
    if (!msg.dataset.lock) { msg.className = 'msg' + (key === 'clsSingular' || key === 'clsZero' ? ' warn' : ''); msg.innerHTML = t(key, vars); }
    $('#e2-badge').textContent = `det = ${fx(E.det, 3)}`;
  }
  function syncInputs() {
    for (const k in IN) if (document.activeElement !== IN[k]) IN[k].value = +A[k].toFixed(4);
  }
  function changed(light) {
    if (!tween) shown = { ...A };
    draw(); readouts();
    if (!light) syncInputs();
  }
  function checkGolden() {
    const near = (x, y) => Math.abs(x - y) < 1e-6;
    if (near(A.a, 1) && near(A.b, 1) && near(A.c, 1) && near(A.d, 0)) {
      markFound('golden');
      if (!goldenShown) { goldenShown = true; setTimeout(goldenModal, 450); }
    }
  }
  function tweenTo(target, dur, from) {
    const f = from ? { ...from } : { ...shown };
    A = { ...target };
    syncInputs();
    if (REDUCED) { shown = { ...A }; changed(); checkGolden(); return; }
    tween = { f, to: { ...target }, t0: performance.now(), dur };
    requestAnimationFrame(step);
  }
  function step(now) {
    if (!tween) return;
    const k = clamp((now - tween.t0) / tween.dur, 0, 1), e = easeInOut(k);
    shown = { a: lerp(tween.f.a, tween.to.a, e), b: lerp(tween.f.b, tween.to.b, e), c: lerp(tween.f.c, tween.to.c, e), d: lerp(tween.f.d, tween.to.d, e) };
    draw(); readouts();
    if (k < 1) requestAnimationFrame(step);
    else { tween = null; shown = { ...A }; changed(); checkGolden(); }
  }
  const finishTween = () => { if (tween) { tween = null; shown = { ...A }; } };

  // sürükleme
  cv.addEventListener('pointerdown', e => {
    finishTween();
    const [px, py] = pointerPos(cv, e), { sc, cx, cy } = geo();
    const hits = [['i', cx + A.a * sc, cy - A.c * sc], ['j', cx + A.b * sc, cy - A.d * sc]];
    if (opt.vec) hits.push(['v', cx + v.x * sc, cy - v.y * sc]);
    let best = null, bd = 20;
    hits.forEach(([k, hx, hy]) => { const d = Math.hypot(px - hx, py - hy); if (d < bd) { bd = d; best = k; } });
    if (!best) return;
    drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault();
    delete $('#e2-msg').dataset.lock;
  });
  cv.addEventListener('pointermove', e => {
    const [px, py] = pointerPos(cv, e), { sc, cx, cy } = geo();
    if (!drag) {
      const near = [[cx + A.a * sc, cy - A.c * sc], [cx + A.b * sc, cy - A.d * sc]].concat(opt.vec ? [[cx + v.x * sc, cy - v.y * sc]] : [])
        .some(([hx, hy]) => Math.hypot(px - hx, py - hy) < 20);
      cv.style.cursor = near ? 'grab' : 'default';
      return;
    }
    cv.style.cursor = 'grabbing';
    const wx = clamp(snapV((px - cx) / sc), -6, 6), wy = clamp(snapV((cy - py) / sc), -6, 6);
    if (drag === 'i') { A.a = wx; A.c = wy; } else if (drag === 'j') { A.b = wx; A.d = wy; } else { v = { x: wx, y: wy }; }
    changed();
  });
  const endDrag = () => { if (drag) { drag = null; cv.style.cursor = 'default'; checkGolden(); } };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  // girişler
  Object.entries(IN).forEach(([k, el]) => {
    el.addEventListener('input', () => { const x = parseFloat(el.value); if (Number.isFinite(x)) { finishTween(); A[k] = clamp(x, -50, 50); changed(true); } });
    el.addEventListener('change', () => { syncInputs(); checkGolden(); });
  });
  $('#e2-presets').addEventListener('click', e => {
    const bt = e.target.closest('[data-preset]'); if (!bt) return;
    const [a, b, c, d] = PRESETS[bt.dataset.preset];
    tweenTo({ a, b, c, d }, 520);
  });
  [['snap', '#e2-snap'], ['eig', '#e2-eig'], ['circ', '#e2-circ'], ['vec', '#e2-vec']].forEach(([k, sel]) => {
    const el = $(sel); opt[k] = el.checked;
    el.addEventListener('change', () => { opt[k] = el.checked; draw(); });
  });
  $('#e2-anim').addEventListener('click', () => { const target = { ...A }; tweenTo(target, 1700, { a: 1, b: 0, c: 0, d: 1 }); });
  $('#e2-inv').addEventListener('click', () => {
    finishTween();
    const det = A.a * A.d - A.b * A.c;
    const msg = $('#e2-msg');
    if (Math.abs(det) < 1e-9) {
      msg.className = 'msg warn'; msg.innerHTML = t('e2noInv'); msg.dataset.lock = '1';
      setTimeout(() => { delete msg.dataset.lock; }, 4000);
      $('#e2-inv').classList.remove('flash'); void $('#e2-inv').offsetWidth; $('#e2-inv').classList.add('flash');
      crack();
      return;
    }
    const k = 1 / det;
    tweenTo({ a: A.d * k, b: -A.b * k, c: -A.c * k, d: A.a * k }, 700);
  });

  // altın oran penceresi
  function goldenModal() {
    const phi = (1 + Math.sqrt(5)) / 2;
    const F = [0, 1]; for (let i = 2; i <= 16; i++) F.push(F[i - 1] + F[i - 2]);
    let rows = '';
    for (let n = 1; n <= 12; n++) {
      const r = F[n + 1] / F[n];
      rows += `<tr><td>${n}</td><td>${F[n + 1]}</td><td>${F[n]}</td><td>${ff(r, 10)}</td><td>${fx(Math.abs(r - phi), 3)}</td></tr>`;
    }
    openModal(`
      <div class="kick">φ · Fibonacci</div>
      <h3>${t('goldenTitle')}</h3>
      <p>${t('goldenText')}</p>
      <div class="eq-card"><span class="tex" data-tex="\\begin{pmatrix}1&1\\\\1&0\\end{pmatrix}^{n}=\\begin{pmatrix}F_{n+1}&F_{n}\\\\F_{n}&F_{n-1}\\end{pmatrix},\\qquad \\lambda_{1}=\\varphi=\\frac{1+\\sqrt5}{2}\\approx ${ftex(phi, 10)}"></span></div>
      <table class="ftab"><thead><tr><th>n</th><th>Fₙ₊₁</th><th>Fₙ</th><th>${t('goldenRatio')}</th><th>${t('goldenErr')}</th></tr></thead><tbody>${rows}</tbody></table>`);
  }

  onTheme(draw);
  onLang(() => { roBuilt = false; readouts(); draw(); });
  syncInputs(); draw(); readouts();

  TRY.golden = () => {
    document.getElementById('exp2').scrollIntoView({ behavior: 'smooth' });
    goldenShown = false;
    setTimeout(() => tweenTo({ a: 1, b: 1, c: 1, d: 0 }, 900), 500);
  };
  TRY.divzero = () => {
    document.getElementById('exp2').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => { tweenTo({ a: 1, b: 2, c: 0.5, d: 1 }, 500); setTimeout(() => $('#e2-inv').click(), 900); }, 500);
  };
})();

/* ===== 40-exp3.js ===== */
/* ------------------------------------------------------------ Deney 03 · Karmaşık kök gözlemevi */
(() => {
  const cv = $('#e3-c'); if (!cv) return;
  const MAXD = 8;
  let realMode = true;
  let units = [{ k: 'real', re: 1.2, im: 0 }, { k: 'pair', re: -0.6, im: 1.1 }];
  let Rv = 2.5, rings = true, contour = false, CR = 1.5;
  let drag = null, lowRes = false, pending = false;
  const S = setupCanvas(cv, () => render());
  const G = setupCanvas($('#e3-g'), () => drawGraph());
  const off = document.createElement('canvas'), octx = off.getContext('2d');
  let img = null;

  /* ---- kökler ve katsayılar ---- */
  function roots() {
    const out = [];
    units.forEach((u, i) => {
      if (u.k === 'pair') { out.push({ re: u.re, im: u.im, u: i, s: 1 }); out.push({ re: u.re, im: -u.im, u: i, s: -1 }); }
      else out.push({ re: u.re, im: u.k === 'real' ? 0 : u.im, u: i, s: 1 });
    });
    return out;
  }
  const degree = () => units.reduce((n, u) => n + (u.k === 'pair' ? 2 : 1), 0);
  function coeffs(rs) {
    let p = [{ re: 1, im: 0 }];
    for (const r of rs) {
      const q = Array.from({ length: p.length + 1 }, () => ({ re: 0, im: 0 }));
      for (let i = 0; i < p.length; i++) {
        q[i + 1].re += p[i].re; q[i + 1].im += p[i].im;
        q[i].re -= r.re * p[i].re - r.im * p[i].im;
        q[i].im -= r.re * p[i].im + r.im * p[i].re;
      }
      p = q;
    }
    return p; // p[i] = z^i katsayısı
  }
  function evalP(rs, zr, zi) {
    let pr = 1, pi = 0;
    for (const r of rs) { const ar = zr - r.re, ai = zi - r.im, t0 = pr * ar - pi * ai; pi = pr * ai + pi * ar; pr = t0; }
    return [pr, pi];
  }

  /* ---- faz portresi ---- */
  const baseN = () => clamp(Math.round(S.w * Math.min(2, S.dpr) * 0.72), 180, 600);
  function renderField(N) {
    if (off.width !== N) { off.width = N; off.height = N; img = octx.createImageData(N, N); }
    if (!img) img = octx.createImageData(N, N);
    const data = img.data, rs = roots(), n = rs.length;
    const rr = new Float64Array(n), ri = new Float64Array(n);
    rs.forEach((r, k) => { rr[k] = r.re; ri[k] = r.im; });
    const st = 2 * Rv / N, dark = theme === 'dark';
    const sat = dark ? 0.86 : 0.72, vmax = dark ? 0.96 : 1;
    let idx = 0;
    for (let j = 0; j < N; j++) {
      const zi = Rv - (j + 0.5) * st;
      for (let i = 0; i < N; i++) {
        const zr = -Rv + (i + 0.5) * st;
        let pr = 1, pi = 0;
        for (let k = 0; k < n; k++) { const ar = zr - rr[k], ai = zi - ri[k], t0 = pr * ar - pi * ai; pi = pr * ai + pi * ar; pr = t0; }
        let hue = Math.atan2(pi, pr) / TAU; if (hue < 0) hue += 1;
        const m2 = pr * pr + pi * pi;
        let v = vmax;
        if (rings) { const lg = 0.5 * Math.log2(m2 + 1e-300); v *= 0.66 + 0.34 * (lg - Math.floor(lg)); }
        v *= 0.22 + 0.78 * (1 - Math.exp(-3.2 * Math.sqrt(m2)));
        const hh = hue * 12, fd = hh - Math.floor(hh);
        if (fd < 0.03 || fd > 0.97) v *= 0.84;
        const h6 = hue * 6, sct = Math.floor(h6), f = h6 - sct;
        const P = v * (1 - sat), Q = v * (1 - sat * f), T = v * (1 - sat * (1 - f));
        let r, g, bb;
        switch (sct % 6) {
          case 0: r = v; g = T; bb = P; break;
          case 1: r = Q; g = v; bb = P; break;
          case 2: r = P; g = v; bb = T; break;
          case 3: r = P; g = Q; bb = v; break;
          case 4: r = T; g = P; bb = v; break;
          default: r = v; g = P; bb = Q;
        }
        data[idx++] = r * 255; data[idx++] = g * 255; data[idx++] = bb * 255; data[idx++] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
  }
  const toPx = (x, y) => { const sc = S.w / (2 * Rv); return [(x + Rv) * sc, (Rv - y) * sc]; };
  const toW = (px, py) => { const sc = S.w / (2 * Rv); return [px / sc - Rv, Rv - py / sc]; };

  function winding() {
    const rs = roots(), M = 1440;
    let prev = null, total = 0, minM = Infinity;
    for (let k = 0; k <= M; k++) {
      const a = TAU * k / M, [pr, pi] = evalP(rs, CR * Math.cos(a), CR * Math.sin(a));
      minM = Math.min(minM, Math.hypot(pr, pi));
      const ang = Math.atan2(pi, pr);
      if (prev !== null) { let d = ang - prev; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; total += d; }
      prev = ang;
    }
    const onC = rs.some(r => Math.abs(Math.hypot(r.re, r.im) - CR) < 0.012);
    return { w: Math.round(total / TAU), onC, inside: rs.filter(r => Math.hypot(r.re, r.im) < CR).length };
  }

  function render() {
    const { ctx, w, h } = S; if (!w) return;
    const N = lowRes ? Math.round(baseN() / 2.2) : baseN();
    renderField(N);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, w, h);
    const sc = w / (2 * Rv), dark = theme === 'dark';
    const ink = dark ? 'rgba(255,255,255,' : 'rgba(10,18,32,';
    // eksenler
    ctx.strokeStyle = ink + '0.45)'; ctx.lineWidth = 1;
    const [ox, oy] = toPx(0, 0);
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();
    ctx.font = monoFont(10.5); ctx.fillStyle = ink + '0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let k = Math.ceil(-Rv); k <= Math.floor(Rv); k++) {
      if (!k) continue;
      const [x] = toPx(k, 0), [, y] = toPx(0, k);
      ctx.beginPath(); ctx.moveTo(x, oy - 4); ctx.lineTo(x, oy + 4); ctx.moveTo(ox - 4, y); ctx.lineTo(ox + 4, y); ctx.stroke();
      ctx.fillText(String(k).replace('-', '−'), x, oy + 6);
      ctx.textAlign = 'left'; ctx.fillText((k > 0 ? k : '−' + (-k)) + 'i', ox + 7, y - 6); ctx.textAlign = 'center';
    }
    ctx.font = mathFont(14); ctx.textAlign = 'right'; ctx.fillText('Re', w - 8, oy + 6); ctx.textAlign = 'left'; ctx.fillText('Im', ox + 8, 6);
    // birim çember
    ctx.setLineDash([3, 5]); ctx.strokeStyle = ink + '0.35)';
    ctx.beginPath(); ctx.arc(ox, oy, sc, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    // kontur
    if (contour) {
      ctx.lineWidth = 2.5; ctx.strokeStyle = ink + '0.95)'; ctx.shadowColor = dark ? '#000' : '#fff'; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(ox, oy, CR * sc, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
      // yön oku
      const a = -Math.PI / 4, ax = ox + CR * sc * Math.cos(a), ay = oy + CR * sc * Math.sin(a);
      arrow(ctx, ax + 8, ay + 8, ax - 2, ay - 3, ink + '0.95)', 2.5, 9);
    }
    // kökler
    roots().forEach((r, i) => {
      const [x, y] = toPx(r.re, r.im);
      ctx.beginPath(); ctx.arc(x, y, 7.5, 0, TAU);
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#0b1220'; ctx.stroke();
      if (units[r.u] && units[r.u].k === 'pair' && r.s < 0) { ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fillStyle = '#0b1220'; ctx.fill(); }
      ctx.font = monoFont(11, 600); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText('z' + sub(i + 1), x + 11, y - 10);
      ctx.fillStyle = '#fff'; ctx.fillText('z' + sub(i + 1), x + 11, y - 10);
    });
  }

  /* ---- gerçek grafik ---- */
  function drawGraph() {
    const { ctx, w, h } = G; if (!w) return;
    ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
    if (!realMode) {
      ctx.fillStyle = col('cv-text'); ctx.font = monoFont(11.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const words = stripTags(t('e3complexCoef')).split(' '); let line = '', lines = [];
      words.forEach(wd => { if ((line + ' ' + wd).length > Math.max(20, w / 7.5)) { lines.push(line); line = wd; } else line = line ? line + ' ' + wd : wd; });
      lines.push(line);
      lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 16));
      return;
    }
    const rs = roots(), N = 400, xs = [], ys = [];
    for (let i = 0; i <= N; i++) { const x = -Rv + 2 * Rv * i / N; xs.push(x); ys.push(evalP(rs, x, 0)[0]); }
    const sorted = ys.map(Math.abs).sort((a, b) => a - b);
    const Y = Math.max(0.6, sorted[Math.floor(sorted.length * 0.8)]) * 1.25;
    const X = x => (x + Rv) / (2 * Rv) * w, Yp = y => h / 2 - y / Y * (h / 2 - 8);
    ctx.strokeStyle = col('cv-grid'); ctx.lineWidth = 1; ctx.beginPath();
    for (let k = Math.ceil(-Rv); k <= Rv; k++) { ctx.moveTo(X(k), 0); ctx.lineTo(X(k), h); }
    ctx.stroke();
    ctx.strokeStyle = col('cv-axis'); ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), h); ctx.stroke();
    ctx.strokeStyle = col('cyan'); ctx.lineWidth = 2; ctx.beginPath();
    xs.forEach((x, i) => { const yy = clamp(Yp(ys[i]), -50, h + 50); i ? ctx.lineTo(X(x), yy) : ctx.moveTo(X(x), yy); });
    ctx.stroke();
    rs.forEach(r => {
      if (Math.abs(r.im) < 1e-6) { ctx.beginPath(); ctx.arc(X(r.re), h / 2, 4.5, 0, TAU); ctx.fillStyle = col('green'); ctx.fill(); }
      else if (r.im > 0) { ctx.setLineDash([2, 3]); ctx.strokeStyle = col('magenta', 0.7); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(r.re), h / 2 - 7); ctx.lineTo(X(r.re), h / 2 + 7); ctx.stroke(); ctx.setLineDash([]); }
    });
  }

  /* ---- ölçümler ---- */
  function ctexC(re, im, d = 2) {
    re = Math.abs(re) < 5e-13 ? 0 : re; im = Math.abs(im) < 5e-13 ? 0 : im;
    if (!im) return ftex(re, d);
    const ip = Math.abs(Math.abs(im) - 1) < 1e-12 ? '' : ftex(Math.abs(im), d);
    if (!re) return (im < 0 ? '-' : '') + ip + 'i';
    return `${ftex(re, d)} ${im < 0 ? '-' : '+'} ${ip}i`;
  }
  function polyTexC(p) {
    const n = p.length - 1; let s = '';
    for (let k = n; k >= 0; k--) {
      const re = Math.abs(p[k].re) < 5e-13 ? 0 : p[k].re, im = Math.abs(p[k].im) < 5e-13 ? 0 : p[k].im;
      if (!re && !im) continue;
      const vv = k === 0 ? '' : k === 1 ? 'z' : `z^{${k}}`;
      if (!im) {
        const neg = re < 0, a = Math.abs(re), coef = Math.abs(a - 1) < 1e-12 && k > 0 ? '' : ftex(a, 2);
        s += s ? (neg ? ' - ' : ' + ') : (neg ? '-' : '');
        s += coef + vv;
      } else s += (s ? ' + ' : '') + `(${ctexC(re, im)})${vv}`;
    }
    return s || '0';
  }
  function measure() {
    const rs = roots(), n = rs.length, p = coeffs(rs);
    tex($('#e3-poly'), `p(z) = ${polyTexC(p)}`);
    let sr = 0, si = 0, pr = 1, pi = 0;
    rs.forEach(r => { sr += r.re; si += r.im; const t0 = pr * r.re - pi * r.im; pi = pr * r.im + pi * r.re; pr = t0; });
    const sg = n % 2 ? -1 : 1;
    const k = rs.filter(r => Math.abs(r.im) < 1e-6).length;
    const ro = $('#e3-ro');
    if (!ro.children.length) ro.innerHTML = ['deg', 'sum', 'prod', 'real', 'wind'].map(x => `<dt data-k="${x}"></dt><dd data-v="${x}"></dd>`).join('');
    const L = x => $(`[data-k="${x}"]`, ro), V = x => $(`[data-v="${x}"]`, ro);
    L('deg').textContent = t('e3deg'); V('deg').textContent = n;
    L('sum').textContent = t('e3sum'); tex(V('sum'), `${ctexC(sr, si)} = -a_{${n - 1}} \\;\\checkmark`);
    L('prod').textContent = t('e3prod'); tex(V('prod'), `${ctexC(pr, pi)} = ${sg < 0 ? '-' : ''}a_0 \\;\\checkmark`);
    L('real').textContent = t('e3realCount'); V('real').innerHTML = `<span class="hl">${k}</span> / ${n}`;
    const msg = $('#e3-msg');
    if (contour) {
      const W = winding();
      L('wind').textContent = t('e3wind'); V('wind').textContent = W.onC ? '—' : W.w;
      msg.className = 'msg ' + (W.onC ? 'warn' : 'ok');
      msg.innerHTML = W.onC ? t('e3onContour') : t('e3windMsg', { w: W.w, c: W.inside });
    } else {
      L('wind').textContent = ''; V('wind').textContent = '';
      msg.className = 'msg';
      msg.innerHTML = !realMode ? t('e3complexCoef') : k === n ? t('e3allReal', { n }) : t('e3hidden', { k, h: n - k });
    }
    $('#e3-badge').textContent = `n = ${n}`;
  }
  function update() { render(); drawGraph(); measure(); syncButtons(); }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; render(); drawGraph(); measure(); });
  }
  function syncButtons() {
    $('#e3-add-real').hidden = !realMode; $('#e3-add-pair').hidden = !realMode; $('#e3-add-root').hidden = realMode;
    const d = degree();
    $('#e3-add-real').disabled = d + 1 > MAXD; $('#e3-add-pair').disabled = d + 2 > MAXD; $('#e3-add-root').disabled = d + 1 > MAXD;
    $('#e3-rem').disabled = d <= 1;
    $('#e3-Ro').textContent = fx(CR, 2);
  }

  /* ---- kip dönüşümleri ---- */
  function toReal() {
    const out = []; let d = 0;
    for (const u of units) {
      if (Math.abs(u.im) < 0.25) { if (d + 1 <= MAXD) { out.push({ k: 'real', re: u.re, im: 0 }); d++; } }
      else if (d + 2 <= MAXD) { out.push({ k: 'pair', re: u.re, im: Math.abs(u.im) }); d += 2; }
    }
    units = out.length ? out : [{ k: 'real', re: 0, im: 0 }];
  }
  function toComplex() {
    const out = [];
    for (const u of units) {
      if (u.k === 'pair') out.push({ k: 'free', re: u.re, im: u.im }, { k: 'free', re: u.re, im: -u.im });
      else out.push({ k: 'free', re: u.re, im: u.k === 'real' ? 0 : u.im });
    }
    units = out;
  }
  function setFromRoots(rs) {
    if (realMode) {
      units = [];
      rs.forEach(r => { if (Math.abs(r.im) < 1e-9) units.push({ k: 'real', re: r.re, im: 0 }); else if (r.im > 0) units.push({ k: 'pair', re: r.re, im: r.im }); });
    } else units = rs.map(r => ({ k: 'free', re: r.re, im: r.im }));
  }
  const rnd = (a) => (Math.random() * 2 - 1) * a;

  /* ---- olaylar ---- */
  cv.addEventListener('pointerdown', e => {
    const [px, py] = pointerPos(cv, e);
    let best = null, bd = 18;
    roots().forEach(r => { const [x, y] = toPx(r.re, r.im), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = r; } });
    if (!best) return;
    drag = { u: best.u, s: best.s };
    cv.setPointerCapture(e.pointerId); e.preventDefault();
    lowRes = true;
  });
  cv.addEventListener('pointermove', e => {
    const [px, py] = pointerPos(cv, e);
    if (!drag) {
      const near = roots().some(r => { const [x, y] = toPx(r.re, r.im); return Math.hypot(px - x, py - y) < 18; });
      cv.style.cursor = near ? 'grab' : 'default';
      return;
    }
    cv.style.cursor = 'grabbing';
    let [x, y] = toW(px, py);
    x = clamp(Math.round(x * 100) / 100, -Rv, Rv); y = clamp(Math.round(y * 100) / 100, -Rv, Rv);
    const u = units[drag.u];
    if (u.k === 'real') u.re = x;
    else if (u.k === 'pair') { u.re = x; let ny = drag.s * y; if (ny < 0) { ny = -ny; drag.s = -drag.s; } u.im = ny; }
    else { u.re = x; u.im = y; }
    schedule();
  });
  const end = () => { if (drag) { drag = null; lowRes = false; cv.style.cursor = 'default'; update(); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  $('#e3-real').addEventListener('change', e => { realMode = e.target.checked; realMode ? toReal() : toComplex(); update(); });
  $('#e3-add-real').addEventListener('click', () => { if (degree() < MAXD) { units.push({ k: 'real', re: +rnd(1.8).toFixed(2), im: 0 }); update(); } });
  $('#e3-add-pair').addEventListener('click', () => { if (degree() + 2 <= MAXD) { units.push({ k: 'pair', re: +rnd(1.5).toFixed(2), im: +(0.4 + Math.random() * 1.3).toFixed(2) }); update(); } });
  $('#e3-add-root').addEventListener('click', () => { if (degree() < MAXD) { units.push({ k: 'free', re: +rnd(1.8).toFixed(2), im: +rnd(1.8).toFixed(2) }); update(); } });
  $('#e3-rem').addEventListener('click', () => { if (degree() > 1) { units.pop(); if (!units.length) units.push({ k: realMode ? 'real' : 'free', re: 0, im: 0 }); update(); } });
  $$('[data-e3preset]').forEach(bt => bt.addEventListener('click', () => {
    const kind = bt.dataset.e3preset;
    if (kind === 'unity') {
      const n = clamp(degree() >= 3 ? degree() : 5, 3, MAXD), rs = [];
      for (let k = 0; k < n; k++) rs.push({ re: Math.cos(TAU * k / n), im: Math.sin(TAU * k / n) });
      setFromRoots(rs);
    } else if (kind === 'i') setFromRoots([{ re: 0, im: 1 }, { re: 0, im: -1 }]);
    else {
      if (realMode) {
        units = [{ k: 'real', re: +rnd(1.8).toFixed(2), im: 0 }];
        const pairs = 1 + randInt(2);
        for (let i = 0; i < pairs; i++) units.push({ k: 'pair', re: +rnd(1.6).toFixed(2), im: +(0.3 + Math.random() * 1.4).toFixed(2) });
      } else units = Array.from({ length: 3 + randInt(3) }, () => ({ k: 'free', re: +rnd(1.8).toFixed(2), im: +rnd(1.8).toFixed(2) }));
    }
    update();
  }));
  $('#e3-rings').addEventListener('change', e => { rings = e.target.checked; render(); });
  $('#e3-contour').addEventListener('change', e => { contour = e.target.checked; render(); measure(); });
  $('#e3-R').addEventListener('input', e => { CR = +e.target.value; $('#e3-Ro').textContent = fx(CR, 2); if (!contour) { contour = true; $('#e3-contour').checked = true; } schedule(); });
  $('#e3-view').addEventListener('change', e => { Rv = +e.target.value; $('#e3-R').max = (Rv * 1.38).toFixed(2); update(); });

  onTheme(() => { render(); drawGraph(); });
  onLang(() => { measure(); drawGraph(); });
  fillRange($('#e3-R'));
  update();
})();

/* ===== 50-expr.js ===== */
/* ------------------------------------------------------------ ifade çözümleyici (gerçek + karmaşık) */
const XE = (code, v) => { const e = new Error(code); e.code = code; e.v = v; return e; };
const FUNC_NAMES = ['sqrt', 'cbrt', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot',
  'exp', 'ln', 'log10', 'log2', 'log', 'abs', 'sign', 'floor', 'ceil', 'round', 'min', 'max', 'gamma', 're', 'im', 'arg', 'conj'];
const CONST_VALS = { pi: Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2, tau: 2 * Math.PI };
const NAMES = FUNC_NAMES.concat(['pi', 'phi', 'tau', 'ans']).sort((a, b) => b.length - a.length);
const FUNC_SET = new Set(FUNC_NAMES);

function tokenize(src) {
  const s = String(src).replace(/[−–—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/φ/g, 'phi').replace(/τ/g, 'tau').replace(/√/g, 'sqrt');
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9]/.test(s[j])) j++;
      if (s[j] === '.') { j++; while (j < s.length && /[0-9]/.test(s[j])) j++; }
      const str = s.slice(i, j);
      if (str === '.') throw XE('syntax');
      out.push({ t: 'num', v: parseFloat(str) }); i = j; continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let nm = null;
      for (const n of NAMES) if (s.startsWith(n, i)) { nm = n; break; }
      if (!nm) nm = ch;
      out.push({ t: 'id', v: nm }); i += nm.length; continue;
    }
    if ('+-*/^(),!'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; continue; }
    throw XE('char', ch);
  }
  return out;
}

function parseExpr(src) {
  const toks = tokenize(src);
  if (!toks.length) throw XE('end');
  let p = 0;
  const peek = () => toks[p], next = () => toks[p++];
  const isOp = (tk, v) => tk && tk.t === 'op' && tk.v === v;
  const startsPrimary = tk => tk && (tk.t === 'num' || tk.t === 'id' || isOp(tk, '('));
  function expr() {
    let n = term();
    while (isOp(peek(), '+') || isOp(peek(), '-')) { const op = next().v; n = { k: 'bin', op, a: n, b: term() }; }
    return n;
  }
  function term() {
    let n = unary();
    for (;;) {
      const tk = peek();
      if (isOp(tk, '*') || isOp(tk, '/')) { next(); n = { k: 'bin', op: tk.v, a: n, b: unary() }; }
      else if (startsPrimary(tk)) n = { k: 'bin', op: '*', a: n, b: power() };
      else return n;
    }
  }
  function unary() {
    if (isOp(peek(), '-')) { next(); return { k: 'neg', a: unary() }; }
    if (isOp(peek(), '+')) { next(); return unary(); }
    return power();
  }
  function power() {
    const base = postfix();
    if (isOp(peek(), '^')) { next(); return { k: 'bin', op: '^', a: base, b: unary() }; }
    return base;
  }
  function postfix() {
    let n = primary();
    while (isOp(peek(), '!')) { next(); n = { k: 'call', fn: 'fact', args: [n] }; }
    return n;
  }
  function primary() {
    const tk = next();
    if (!tk) throw XE('end');
    if (tk.t === 'num') return { k: 'num', v: tk.v };
    if (isOp(tk, '(')) {
      const n = expr();
      if (!isOp(next(), ')')) throw XE('paren');
      return n;
    }
    if (tk.t === 'id') {
      const nm = tk.v;
      if (FUNC_SET.has(nm)) {
        if (isOp(peek(), '(')) {
          next();
          const args = [expr()];
          while (isOp(peek(), ',')) { next(); args.push(expr()); }
          if (!isOp(next(), ')')) throw XE('paren');
          return { k: 'call', fn: nm, args };
        }
        if (!peek()) throw XE('end');
        return { k: 'call', fn: nm, args: [power()] };
      }
      if (nm in CONST_VALS) return { k: 'const', name: nm };
      return { k: 'var', name: nm };
    }
    if (isOp(tk, ')')) throw XE('paren');
    throw XE('syntax');
  }
  const ast = expr();
  if (p < toks.length) throw XE(isOp(toks[p], ')') ? 'paren' : 'syntax');
  return ast;
}
function exprVars(ast, set = new Set()) {
  if (!ast) return set;
  if (ast.k === 'var') set.add(ast.name);
  if (ast.a) exprVars(ast.a, set);
  if (ast.b) exprVars(ast.b, set);
  if (ast.args) ast.args.forEach(a => exprVars(a, set));
  return set;
}
function exprErrMsg(e) {
  const map = { syntax: 'e4errSyntax', end: 'e4errEnd', paren: 'e4errParen', char: 'e4errChar', unknown: 'e4errUnknown', arity: 'e4errArity' };
  return t(map[e.code] || 'e4errSyntax', { v: e.v || '' });
}

/* ---- gerçek sayılar: derleme ---- */
function gammaFn(x) {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaFn(1 - x));
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  x -= 1;
  let a = c[0];
  const tt = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(tt, x + 0.5) * Math.exp(-tt) * a;
}
function powReal(a, b) {
  if (a >= 0 || Number.isInteger(b)) return Math.pow(a, b);
  for (let q = 3; q <= 15; q += 2) { const pq = b * q; if (Math.abs(pq - Math.round(pq)) < 1e-9) { const pn = Math.round(pq); return (pn % 2 ? -1 : 1) * Math.pow(-a, b); } }
  return NaN;
}
const RF = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x),
  exp: Math.exp, ln: Math.log, log10: Math.log10, log2: Math.log2, log: Math.log10, abs: Math.abs, sign: Math.sign,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, gamma: gammaFn, fact: x => (x < 0 && Number.isInteger(x) ? NaN : gammaFn(x + 1)),
  re: x => x, im: () => 0, arg: x => (x < 0 ? Math.PI : 0), conj: x => x
};
function compileReal(ast) {
  function comp(n) {
    switch (n.k) {
      case 'num': { const v = n.v; return () => v; }
      case 'const': { const v = CONST_VALS[n.name]; return () => v; }
      case 'var': { if (n.name === 'x') return x => x; const nm = n.name; return (x, P) => (P[nm] !== undefined ? P[nm] : 1); }
      case 'neg': { const a = comp(n.a); return (x, P) => -a(x, P); }
      case 'bin': {
        const a = comp(n.a), b = comp(n.b);
        switch (n.op) {
          case '+': return (x, P) => a(x, P) + b(x, P);
          case '-': return (x, P) => a(x, P) - b(x, P);
          case '*': return (x, P) => a(x, P) * b(x, P);
          case '/': return (x, P) => a(x, P) / b(x, P);
          default: return (x, P) => powReal(a(x, P), b(x, P));
        }
      }
      case 'call': {
        const args = n.args.map(comp);
        if (n.fn === 'min' || n.fn === 'max') {
          if (args.length < 2) throw XE('arity', n.fn);
          const f = Math[n.fn];
          return (x, P) => f(...args.map(g => g(x, P)));
        }
        if (args.length !== 1) throw XE('arity', n.fn);
        const f = RF[n.fn], a = args[0];
        return (x, P) => f(a(x, P));
      }
    }
    throw XE('syntax');
  }
  return comp(ast);
}

/* ---- karmaşık sayılar ---- */
const C = (re, im = 0) => ({ re, im });
const cadd = (a, b) => C(a.re + b.re, a.im + b.im);
const csub = (a, b) => C(a.re - b.re, a.im - b.im);
const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
function cdiv(a, b) {
  if (b.re === 0 && b.im === 0) { const e = XE('div0'); e.divzero = true; throw e; }
  const d = b.re * b.re + b.im * b.im;
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}
const cabs = a => Math.hypot(a.re, a.im);
const carg = a => Math.atan2(a.im, a.re);
const cexp = a => { const m = Math.exp(a.re); return C(m * Math.cos(a.im), m * Math.sin(a.im)); };
const clog = a => C(Math.log(cabs(a)), carg(a));
function csqrt(a) {
  if (a.im === 0) return a.re >= 0 ? C(Math.sqrt(a.re)) : C(0, Math.sqrt(-a.re));
  const m = cabs(a), r = Math.sqrt((m + a.re) / 2), i = Math.sign(a.im) * Math.sqrt((m - a.re) / 2);
  return C(r, i);
}
function cpow(a, b) {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 4096) {
    let n = Math.abs(b.re), base = a, res = C(1);
    while (n) { if (n & 1) res = cmul(res, base); base = cmul(base, base); n >>= 1; }
    return b.re < 0 ? cdiv(C(1), res) : res;
  }
  if (a.im === 0 && b.im === 0 && a.re >= 0) return C(Math.pow(a.re, b.re));
  if (a.re === 0 && a.im === 0) { if (b.re > 0) return C(0); const e = XE('div0'); e.divzero = true; throw e; }
  return cexp(cmul(b, clog(a)));
}
const csin = a => C(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
const ccos = a => C(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
const csinh = a => C(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im));
const ccosh = a => C(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im));
const I_ = C(0, 1);
function casin(z) { if (z.im === 0 && Math.abs(z.re) <= 1) return C(Math.asin(z.re)); return cmul(C(0, -1), clog(cadd(cmul(I_, z), csqrt(csub(C(1), cmul(z, z)))))); }
function cacos(z) { if (z.im === 0 && Math.abs(z.re) <= 1) return C(Math.acos(z.re)); return csub(C(Math.PI / 2), casin(z)); }
function catan(z) { if (z.im === 0) return C(Math.atan(z.re)); return cmul(C(0, 0.5), clog(cdiv(cadd(I_, z), csub(I_, z)))); }
const realOnly = (z, f) => { if (Math.abs(z.im) > 1e-12) throw XE('syntax'); return C(f(z.re)); };
const CF = {
  sqrt: csqrt, cbrt: z => (z.im === 0 ? C(Math.cbrt(z.re)) : cpow(z, C(1 / 3))),
  exp: cexp, ln: clog, log: z => cdiv(clog(z), C(Math.LN10)), log10: z => cdiv(clog(z), C(Math.LN10)), log2: z => cdiv(clog(z), C(Math.LN2)),
  sin: csin, cos: ccos, tan: z => cdiv(csin(z), ccos(z)), sec: z => cdiv(C(1), ccos(z)), csc: z => cdiv(C(1), csin(z)), cot: z => cdiv(ccos(z), csin(z)),
  sinh: csinh, cosh: ccosh, tanh: z => cdiv(csinh(z), ccosh(z)),
  asin: casin, acos: cacos, atan: catan,
  abs: z => C(cabs(z)), arg: z => C(carg(z)), re: z => C(z.re), im: z => C(z.im), conj: z => C(z.re, -z.im),
  sign: z => realOnly(z, Math.sign), floor: z => realOnly(z, Math.floor), ceil: z => realOnly(z, Math.ceil), round: z => realOnly(z, Math.round),
  gamma: z => realOnly(z, gammaFn),
  fact: z => realOnly(z, x => { if (x < 0 || !Number.isInteger(x)) throw XE('syntax'); let r = 1; for (let k = 2; k <= x; k++) r *= k; return r; })
};
function evalC(ast, env) {
  switch (ast.k) {
    case 'num': return C(ast.v);
    case 'const': return C(CONST_VALS[ast.name]);
    case 'var': {
      if (ast.name === 'i' && !(env && 'i' in env)) return C(0, 1);
      if (env && env[ast.name]) return env[ast.name];
      throw XE(ast.name === 'x' ? 'xunknown' : 'unknownvar', ast.name);
    }
    case 'neg': { const a = evalC(ast.a, env); return C(-a.re, -a.im); }
    case 'bin': {
      const a = evalC(ast.a, env), b = evalC(ast.b, env);
      switch (ast.op) {
        case '+': return cadd(a, b);
        case '-': return csub(a, b);
        case '*': return cmul(a, b);
        case '/': return cdiv(a, b);
        default: return cpow(a, b);
      }
    }
    case 'call': {
      const args = ast.args.map(a => evalC(a, env));
      if (ast.fn === 'min' || ast.fn === 'max') {
        if (args.length < 2) throw XE('arity', ast.fn);
        if (args.some(z => Math.abs(z.im) > 1e-12)) throw XE('syntax');
        return C(Math[ast.fn](...args.map(z => z.re)));
      }
      if (args.length !== 1) throw XE('arity', ast.fn);
      return CF[ast.fn](args[0]);
    }
  }
  throw XE('syntax');
}

/* ===== 60-exp4.js ===== */
/* ------------------------------------------------------------ Deney 04 · Fonksiyon osiloskobu */
(() => {
  const cv = $('#e4-c'); if (!cv) return;
  const CH_COLORS = ['cyan', 'magenta', 'amber'];
  const CH_NAMES = ['f', 'g', 'h'];
  const DEF_P = { a: 3, b: 1, c: 0, d: 1, k: 1, m: 1, n: 2, p: 1, q: 1, r: 1, s: 1, t: 0, w: 1 };
  const EXAMPLES = [
    { ch: ['x^3 - a*x + b', 'cos(x)', ''], p: { a: 3, b: 1 } },
    { ch: ['a*sin(b*x + c)', '', ''], p: { a: 2, b: 1, c: 0 } },
    { ch: ['x^3 - 2x + 2', '', ''], p: {}, newton: 0 },
    { ch: ['exp(-x^2/a)', '', ''], p: { a: 1 } },
    { ch: ['1/(x^2 - a)', '', ''], p: { a: 1 } },
    { ch: ['cos(x)', 'x', ''], p: {} }
  ];
  const chans = [0, 1, 2].map(i => ({ src: '', on: true, fn: null, err: null, vars: new Set() }));
  const params = new Map();
  let PV = {};
  const view = { cx: 0, cy: 0, unit: 0 };
  let cursor = null, dragging = null, armed = false;
  let newtonMode = false, newton = null, newtonTimer = 0;
  let res = { roots: [], ext: [], cross: [] }, dirty = true;
  const show = { roots: true, ext: true, cross: true };
  let sweepRaf = 0, sweepLast = 0;
  const S = setupCanvas(cv, () => { if (!view.unit) home(); draw(); });

  /* ---- görünüm ---- */
  function home() { view.cx = 0; view.cy = 0; view.unit = S.w / 12; dirty = true; }
  const X = x => S.w / 2 + (x - view.cx) * view.unit;
  const Y = y => S.h / 2 - (y - view.cy) * view.unit;
  const WX = px => view.cx + (px - S.w / 2) / view.unit;
  const WY = py => view.cy - (py - S.h / 2) / view.unit;
  const range = () => ({ x0: WX(0), x1: WX(S.w), y0: WY(S.h), y1: WY(0) });

  /* ---- kanallar ---- */
  function compileCh(i) {
    const c = chans[i], raw = c.src.trim().replace(/^\s*(?:[a-zA-Z]\s*\(\s*x\s*\)|y)\s*=\s*/, '');
    c.fn = null; c.err = null; c.vars = new Set();
    if (!raw) return;
    try {
      const ast = parseExpr(raw);
      c.vars = exprVars(ast);
      c.vars.delete('x');
      c.fn = compileReal(ast);
    } catch (e) { c.err = exprErrMsg(e); }
  }
  function refreshParams() {
    const need = new Set();
    chans.forEach(c => c.on && c.fn && c.vars.forEach(v => need.add(v)));
    let changed = false;
    need.forEach(nm => { if (!params.has(nm)) { params.set(nm, { v: DEF_P[nm] !== undefined ? DEF_P[nm] : 1, min: -5, max: 5, play: false, dir: 1 }); changed = true; } });
    [...params.keys()].forEach(nm => { if (!need.has(nm)) { params.delete(nm); changed = true; } });
    if (changed || !$('#e4-params').children.length) buildParamUI();
    PV = {}; params.forEach((p, nm) => { PV[nm] = p.v; });
  }
  function buildParamUI() {
    const box = $('#e4-params');
    if (!params.size) { box.innerHTML = `<div class="none">${t('e4noParams')}</div>`; return; }
    box.innerHTML = [...params.keys()].sort().map(nm => `
      <div class="prm" data-p="${nm}">
        <span class="pn">${nm}</span>
        <input type="range" min="-5" max="5" step="0.01" value="${params.get(nm).v}" aria-label="${nm}">
        <input type="number" class="num-in pv" step="0.1" value="${params.get(nm).v}" aria-label="${nm}">
        <button class="btn xs ghost pp" type="button" aria-pressed="${params.get(nm).play}" title="sweep">${params.get(nm).play ? '⏸' : '▶'}</button>
      </div>`).join('');
    $$('.prm input[type=range]', box).forEach(fillRange);
  }
  function errLine() {
    const msgs = chans.map((c, i) => (c.err ? `${CH_NAMES[i]}: ${c.err}` : '')).filter(Boolean);
    $('#e4-err').textContent = msgs.join('   ·   ');
    $$('.chan').forEach((el, i) => el.classList.toggle('err', !!chans[i].err));
  }
  function setChannels(arr) {
    arr.forEach((src, i) => { chans[i].src = src; $(`.chan-in[data-ch="${i}"]`).value = src; compileCh(i); });
    refreshParams(); errLine(); dirty = true;
  }

  /* ---- analiz ---- */
  function bisect(f, a, b, fa) {
    for (let k = 0; k < 64; k++) {
      const m = (a + b) / 2, fm = f(m);
      if (fm === 0 || b - a < 1e-14 * Math.max(1, Math.abs(m))) return m;
      if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  }
  function golden(f, a, b, max) {
    const g = (Math.sqrt(5) - 1) / 2, s = max ? -1 : 1;
    let c = b - g * (b - a), d = a + g * (b - a), fc = s * f(c), fd = s * f(d);
    for (let k = 0; k < 60; k++) {
      if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = s * f(c); }
      else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = s * f(d); }
    }
    return (a + b) / 2;
  }
  function analyze() {
    dirty = false;
    res = { roots: [], ext: [], cross: [] };
    if (!S.w) return;
    const { x0, x1 } = range(), N = 700, dx = (x1 - x0) / N;
    const fns = chans.map((c, i) => (c.on && c.fn ? (x => c.fn(x, PV)) : null));
    const samples = fns.map(f => {
      if (!f) return null;
      const ys = new Float64Array(N + 1);
      for (let i = 0; i <= N; i++) ys[i] = f(x0 + i * dx);
      return ys;
    });
    const push = (arr, item) => { if (!arr.some(o => o.ch === item.ch && Math.abs(o.x - item.x) < dx * 0.6)) arr.push(item); };
    fns.forEach((f, ci) => {
      if (!f) return;
      const ys = samples[ci];
      for (let i = 0; i < N; i++) {
        const a = ys[i], b = ys[i + 1];
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        if (a === 0) { push(res.roots, { ch: ci, x: x0 + i * dx, y: 0 }); continue; }
        if (a * b < 0) {
          const r = bisect(f, x0 + i * dx, x0 + (i + 1) * dx, a), fr = f(r);
          if (Number.isFinite(fr) && Math.abs(fr) < 1e-6 * (1 + Math.abs(a) + Math.abs(b))) push(res.roots, { ch: ci, x: r, y: 0 });
        }
      }
      for (let i = 1; i < N; i++) {
        const a = ys[i - 1], b = ys[i], c = ys[i + 1];
        if (![a, b, c].every(Number.isFinite)) continue;
        const d1 = b - a, d2 = c - b;
        if (d1 * d2 < 0 && Math.abs(d1) > 1e-13 && Math.abs(d2) > 1e-13) {
          const isMax = d1 > 0, xm = golden(f, x0 + (i - 1) * dx, x0 + (i + 1) * dx, isMax), ym = f(xm);
          if (Number.isFinite(ym)) push(res.ext, { ch: ci, x: xm, y: ym, max: isMax });
        }
      }
    });
    for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) {
      if (!fns[p] || !fns[q]) continue;
      const fp = fns[p], fq = fns[q], d = x => fp(x) - fq(x), A = samples[p], B = samples[q];
      for (let i = 0; i < N; i++) {
        const a = A[i] - B[i], b = A[i + 1] - B[i + 1];
        if (!Number.isFinite(a) || !Number.isFinite(b) || a * b >= 0) continue;
        const r = bisect(d, x0 + i * dx, x0 + (i + 1) * dx, a), y = fp(r);
        if (Number.isFinite(y) && Math.abs(d(r)) < 1e-6 * (1 + Math.abs(y))) push(res.cross, { ch: p, ch2: q, x: r, y });
      }
    }
  }

  /* ---- çizim ---- */
  function draw() {
    const { ctx, w, h } = S; if (!w) return;
    if (!view.unit) home();
    if (dirty) { analyze(); measTable(); }
    const dark = theme === 'dark';
    ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
    const { x0, x1, y0, y1 } = range();
    const step = niceStep(80 / view.unit), minor = step / 5;
    ctx.lineWidth = 1;
    ctx.strokeStyle = col('cv-grid', 0.5); ctx.beginPath();
    for (let x = Math.ceil(x0 / minor) * minor; x <= x1; x += minor) { const px = Math.round(X(x)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
    for (let y = Math.ceil(y0 / minor) * minor; y <= y1; y += minor) { const py = Math.round(Y(y)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
    ctx.stroke();
    ctx.strokeStyle = col('cv-grid'); ctx.beginPath();
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const px = Math.round(X(x)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const py = Math.round(Y(y)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
    ctx.stroke();
    const ax = clamp(Y(0), 0, h), ay = clamp(X(0), 0, w);
    ctx.strokeStyle = col('cv-axis'); ctx.lineWidth = 1.3; ctx.beginPath();
    ctx.moveTo(0, ax); ctx.lineTo(w, ax); ctx.moveTo(ay, 0); ctx.lineTo(ay, h); ctx.stroke();
    ctx.fillStyle = col('cv-text'); ctx.font = monoFont(10.5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { if (Math.abs(x) < step / 2) continue; ctx.fillText(fx(x, dec), X(x), clamp(ax + 5, 2, h - 14)); }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { if (Math.abs(y) < step / 2) continue; ctx.fillText(fx(y, dec), clamp(ay - 6, 30, w - 4), Y(y)); }
    // eğriler
    chans.forEach((c, ci) => {
      if (!c.on || !c.fn) return;
      const color = CH_COLORS[ci];
      const path = () => {
        ctx.beginPath();
        let pen = false, prevY = 0;
        for (let px = 0; px <= w; px += 1) {
          const y = c.fn(WX(px), PV);
          if (!Number.isFinite(y)) { pen = false; continue; }
          const py = Y(y);
          if (pen && Math.abs(py - prevY) > h * 1.5) pen = false;
          const cy = clamp(py, -2 * h, 3 * h);
          if (pen) ctx.lineTo(px, cy); else ctx.moveTo(px, cy);
          pen = true; prevY = py;
        }
      };
      path();
      if (dark) { ctx.strokeStyle = col(color, 0.18); ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke(); }
      ctx.strokeStyle = col(color); ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
    });
    // işaretler
    const mark = (x, y, kind, color) => {
      const px = X(x), py = Y(y);
      if (px < -10 || px > w + 10 || py < -10 || py > h + 10) return;
      ctx.lineWidth = 2;
      if (kind === 'root') { ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU); ctx.fillStyle = col('cv-bg'); ctx.fill(); ctx.strokeStyle = col(color); ctx.stroke(); }
      else if (kind === 'ext') { ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px + 6, py); ctx.lineTo(px, py + 6); ctx.lineTo(px - 6, py); ctx.closePath(); ctx.fillStyle = col(color); ctx.fill(); }
      else { ctx.strokeStyle = col('text'); ctx.beginPath(); ctx.moveTo(px - 5, py - 5); ctx.lineTo(px + 5, py + 5); ctx.moveTo(px + 5, py - 5); ctx.lineTo(px - 5, py + 5); ctx.stroke(); }
    };
    if (show.roots) res.roots.forEach(r => mark(r.x, 0, 'root', CH_COLORS[r.ch]));
    if (show.ext) res.ext.forEach(r => mark(r.x, r.y, 'ext', CH_COLORS[r.ch]));
    if (show.cross) res.cross.forEach(r => mark(r.x, r.y, 'cross'));
    // Newton
    if (newton) drawNewton(ctx, w, h);
    // imleç
    if (cursor !== null && !dragging) {
      const xw = WX(cursor);
      ctx.setLineDash([3, 4]); ctx.strokeStyle = col('cv-text', 0.7); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cursor + 0.5, 0); ctx.lineTo(cursor + 0.5, h); ctx.stroke(); ctx.setLineDash([]);
      const items = [{ tx: `x = ${fx(xw, 4)}`, c: col('cv-text') }];
      chans.forEach((c, ci) => {
        if (!c.on || !c.fn) return;
        const y = c.fn(xw, PV);
        if (Number.isFinite(y)) { ctx.beginPath(); ctx.arc(cursor, Y(y), 4, 0, TAU); ctx.fillStyle = col(CH_COLORS[ci]); ctx.fill(); }
        items.push({ tx: `${CH_NAMES[ci]} = ${fx(y, 4)}`, c: col(CH_COLORS[ci]) });
      });
      ctx.font = monoFont(11.5);
      const bw = Math.max(...items.map(l => ctx.measureText(l.tx).width)) + 18, bh = items.length * 17 + 10;
      const bx = cursor + 14 + bw > w ? cursor - bw - 14 : cursor + 14, by = 12;
      ctx.fillStyle = col('cv-bg', 0.88); ctx.strokeStyle = col('cv-axis'); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      items.forEach((l, i) => { ctx.fillStyle = l.c; ctx.fillText(l.tx, bx + 9, by + 7 + i * 17); });
      const lines = items.map(l => l.tx);
      $('#e4-cursor').textContent = lines.join('  ');
    }
  }

  /* ---- ölçüm tablosu ---- */
  function measTable() {
    const rows = [];
    if (show.roots) res.roots.forEach(r => rows.push({ k: t('e4root'), ch: r.ch, x: r.x, y: 0 }));
    if (show.ext) res.ext.forEach(r => rows.push({ k: r.max ? t('e4max') : t('e4min'), ch: r.ch, x: r.x, y: r.y }));
    if (show.cross) res.cross.forEach(r => rows.push({ k: t('e4cross'), ch: r.ch, ch2: r.ch2, x: r.x, y: r.y }));
    rows.sort((a, b) => a.x - b.x);
    const tb = $('#e4-meas');
    if (!rows.length) { tb.innerHTML = `<tbody><tr><td class="muted">${t('e4none')}</td></tr></tbody>`; return; }
    const MAX = 40;
    tb.innerHTML = `<thead><tr><th>${t('e4type')}</th><th>${t('e4ch')}</th><th class="r">x</th><th class="r">y</th></tr></thead><tbody>` +
      rows.slice(0, MAX).map(r => `<tr><td>${r.k}</td><td><span class="sw-c" style="background:${col(CH_COLORS[r.ch])}"></span>${CH_NAMES[r.ch]}${r.ch2 !== undefined ? ' = ' + CH_NAMES[r.ch2] : ''}</td><td class="r">${ff(r.x, 5)}</td><td class="r">${ff(r.y, 5)}</td></tr>`).join('') +
      (rows.length > MAX ? `<tr><td colspan="4" class="muted">${t('e4more', { n: rows.length - MAX })}</td></tr>` : '') + '</tbody>';
  }

  /* ---- Newton–Raphson ---- */
  function runNewton(x0) {
    const ci = chans.findIndex(c => c.on && c.fn);
    $('#e4-newton-box').hidden = false;
    if (ci < 0) { newton = null; $('#e4-ntab').innerHTML = ''; $('#e4-nmsg').className = 'msg warn'; $('#e4-nmsg').textContent = t('e4nNoCh'); return; }
    const f = x => chans[ci].fn(x, PV);
    const it = [{ x: x0, y: f(x0) }];
    let status = 'max', cyc = 0;
    for (let n = 0; n < 40; n++) {
      const cur = it[it.length - 1];
      if (!Number.isFinite(cur.y)) { status = 'div'; break; }
      if (Math.abs(cur.y) < 1e-14) { status = 'conv'; break; }
      const hh = 1e-6 * Math.max(1, Math.abs(cur.x)), d = (f(cur.x + hh) - f(cur.x - hh)) / (2 * hh);
      if (!Number.isFinite(d) || Math.abs(d) < 1e-12) { status = 'flat'; break; }
      cur.d = d;
      const xn = cur.x - cur.y / d;
      if (!Number.isFinite(xn) || Math.abs(xn) > 1e9) { status = 'div'; break; }
      it.push({ x: xn, y: f(xn) });
      if (Math.abs(xn - cur.x) <= 4e-16 * Math.max(1, Math.abs(xn))) { status = 'conv'; break; }
      if (it.length > 6) {
        for (let p = 2; p <= 4; p++) {
          const L = it.length - 1, a = it[L], b = it[L - p];
          if (b && Math.abs(a.x - b.x) < 1e-9 * Math.max(1, Math.abs(a.x)) && Math.abs(a.x - it[L - 1].x) > 1e-6) { cyc = p; break; }
        }
        if (cyc && it.length > 10) { status = 'cycle'; break; }
      }
    }
    const root = status === 'conv' ? it[it.length - 1].x : null;
    it.forEach(s => { s.dig = root === null ? null : (s.x === root ? 16 : clamp(-Math.log10(Math.abs(s.x - root) / Math.max(1, Math.abs(root))), 0, 16)); });
    newton = { ci, it, status, cyc, root, shown: 1 };
    clearTimeout(newtonTimer);
    const adv = () => {
      if (!newton) return;
      newton.shown = Math.min(newton.it.length, newton.shown + 1);
      newtonTable(); draw();
      if (newton.shown < newton.it.length) newtonTimer = setTimeout(adv, REDUCED ? 0 : 520);
    };
    newtonTable(); draw();
    newtonTimer = setTimeout(adv, 520);
  }
  function newtonTable() {
    if (!newton) return;
    const { it, shown, status, root, cyc } = newton;
    const sci = v => (Number.isFinite(v) ? (v === 0 ? '0' : Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6 ? fx(v, 3) : ff(v, 6)) : '—');
    $('#e4-ntab').innerHTML = `<thead><tr><th>n</th><th class="r">xₙ</th><th class="r">f(xₙ)</th><th class="r">${t('e4digits')}</th></tr></thead><tbody>` +
      it.slice(0, shown).map((s, n) => `<tr><td>${n}</td><td class="r">${ff(s.x, 12)}</td><td class="r">${sci(s.y)}</td><td class="r ${s.dig !== null && s.dig >= 12 ? 'good' : ''}">${s.dig === null ? '—' : Math.floor(s.dig)}</td></tr>`).join('') + '</tbody>';
    const wrap = $('#e4-ntab').parentElement; wrap.scrollTop = wrap.scrollHeight;
    const msg = $('#e4-nmsg');
    if (shown < it.length) { msg.className = 'msg'; msg.textContent = '…'; return; }
    const map = { conv: ['ok', t('e4nConv', { n: it.length - 1, x: ff(root, 12) })], flat: ['warn', t('e4nFlat')], div: ['warn', t('e4nDiv')], cycle: ['warn', t('e4nCycle', { p: cyc })], max: ['', t('e4nMax')] };
    const [cl, tx] = map[status];
    msg.className = 'msg ' + cl; msg.textContent = tx;
  }
  function drawNewton(ctx, w, h) {
    const { it, shown, ci } = newton, color = col('amber');
    ctx.save();
    for (let n = 0; n < Math.min(shown, it.length); n++) {
      const s = it[n], px = X(s.x), py = Y(s.y), x0p = Y(0);
      ctx.setLineDash([3, 4]); ctx.strokeStyle = col('amber', 0.7); ctx.lineWidth = 1.2;
      if (Number.isFinite(py)) { ctx.beginPath(); ctx.moveTo(px, x0p); ctx.lineTo(px, clamp(py, -h, 2 * h)); ctx.stroke(); }
      ctx.setLineDash([]);
      const nx = it[n + 1];
      if (nx && n + 1 < shown && Number.isFinite(py)) { ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px, clamp(py, -h, 2 * h)); ctx.lineTo(X(nx.x), x0p); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(px, x0p, n === shown - 1 ? 5 : 3.2, 0, TAU); ctx.fillStyle = color; ctx.fill();
      if (n < 5) { ctx.font = monoFont(11, 600); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('x' + sub(n), px, x0p + 8 + (n % 2) * 13); }
    }
    ctx.restore();
    void ci;
  }
  function csvNewton() {
    if (!newton) return;
    const rows = ['n,x_n,f(x_n)'].concat(newton.it.map((s, n) => `${n},${s.x},${s.y}`));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'newton-raphson.csv';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---- parametre taraması ---- */
  function sweepLoop(ts) {
    const playing = [...params.values()].some(p => p.play);
    if (!playing) { sweepRaf = 0; return; }
    const dt = sweepLast ? Math.min(0.05, (ts - sweepLast) / 1000) : 0; sweepLast = ts;
    params.forEach((p, nm) => {
      if (!p.play) return;
      p.v += p.dir * dt * (p.max - p.min) / 7;
      if (p.v > p.max) { p.v = p.max; p.dir = -1; } else if (p.v < p.min) { p.v = p.min; p.dir = 1; }
      PV[nm] = p.v;
      const row = $(`.prm[data-p="${nm}"]`);
      if (row) { const r = $('input[type=range]', row); r.value = p.v; fillRange(r); $('.pv', row).value = p.v.toFixed(2); }
    });
    dirty = true; draw();
    sweepRaf = requestAnimationFrame(sweepLoop);
  }

  /* ---- olaylar ---- */
  $$('.chan-in').forEach(inp => inp.addEventListener('input', () => {
    const i = +inp.dataset.ch; chans[i].src = inp.value; compileCh(i); refreshParams(); errLine(); dirty = true; draw();
  }));
  $$('.chan-on').forEach(cb => cb.addEventListener('change', () => { chans[+cb.dataset.ch].on = cb.checked; refreshParams(); dirty = true; draw(); }));
  $('#e4-params').addEventListener('input', e => {
    const row = e.target.closest('.prm'); if (!row) return;
    const nm = row.dataset.p, p = params.get(nm), v = parseFloat(e.target.value);
    if (!Number.isFinite(v)) return;
    p.v = v; PV[nm] = v;
    if (e.target.type === 'range') $('.pv', row).value = v;
    else { const r = $('input[type=range]', row); r.value = clamp(v, -5, 5); fillRange(r); }
    dirty = true; draw();
    if (newton) runNewton(newton.it[0].x);
  });
  $('#e4-params').addEventListener('click', e => {
    const bt = e.target.closest('.pp'); if (!bt) return;
    const nm = bt.closest('.prm').dataset.p, p = params.get(nm);
    p.play = !p.play; bt.setAttribute('aria-pressed', p.play); bt.textContent = p.play ? '⏸' : '▶';
    if (p.play && !sweepRaf) { sweepLast = 0; sweepRaf = requestAnimationFrame(sweepLoop); }
  });
  let down = null;
  cv.addEventListener('pointerdown', e => {
    armed = true;
    const [px, py] = pointerPos(cv, e);
    down = { px, py, cx: view.cx, cy: view.cy, moved: false };
    dragging = true; cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    const [px, py] = pointerPos(cv, e);
    if (dragging && down) {
      if (Math.hypot(px - down.px, py - down.py) > 3) down.moved = true;
      if (down.moved) { view.cx = down.cx - (px - down.px) / view.unit; view.cy = down.cy + (py - down.py) / view.unit; dirty = true; draw(); }
      return;
    }
    cursor = px; draw();
  });
  cv.addEventListener('pointerup', e => {
    const [px] = pointerPos(cv, e);
    if (down && !down.moved && newtonMode) runNewton(WX(px));
    dragging = false; down = null; cursor = px; draw();
  });
  cv.addEventListener('pointercancel', () => { dragging = false; down = null; });
  cv.addEventListener('pointerleave', () => { if (!dragging) { cursor = null; armed = false; $('#e4-cursor').textContent = ''; draw(); } });
  cv.addEventListener('wheel', e => {
    if (!armed && !e.ctrlKey) return;
    e.preventDefault();
    const [px, py] = pointerPos(cv, e);
    zoomAt(px, py, Math.exp(-e.deltaY * 0.0016));
  }, { passive: false });
  function zoomAt(px, py, f) {
    const wx = WX(px), wy = WY(py);
    view.unit = clamp(view.unit * f, 2, 200000);
    view.cx = wx - (px - S.w / 2) / view.unit; view.cy = wy + (py - S.h / 2) / view.unit;
    dirty = true; draw();
  }
  $('#e4-zin').addEventListener('click', () => zoomAt(S.w / 2, S.h / 2, 1.5));
  $('#e4-zout').addEventListener('click', () => zoomAt(S.w / 2, S.h / 2, 1 / 1.5));
  $('#e4-home').addEventListener('click', () => { home(); draw(); });
  $('#e4-newton').addEventListener('click', e => {
    newtonMode = !newtonMode; e.currentTarget.setAttribute('aria-pressed', newtonMode);
    hint();
    if (!newtonMode) { newton = null; clearTimeout(newtonTimer); $('#e4-newton-box').hidden = true; draw(); }
  });
  $('#e4-csv').addEventListener('click', csvNewton);
  [['roots', '#e4-sroots'], ['ext', '#e4-sext'], ['cross', '#e4-sint']].forEach(([k, sel]) => $(sel).addEventListener('change', e => { show[k] = e.target.checked; dirty = true; draw(); }));
  const exSel = $('#e4-ex');
  function fillExamples() { const v = exSel.value; exSel.innerHTML = EXAMPLES.map((_, i) => `<option value="${i}">${stripTags(t('e4ex' + i))}</option>`).join(''); exSel.value = v || '0'; }
  exSel.addEventListener('change', () => loadExample(+exSel.value));
  function loadExample(i) {
    const ex = EXAMPLES[i];
    params.clear();
    setChannels(ex.ch);
    Object.entries(ex.p).forEach(([k, v]) => { if (params.has(k)) { params.get(k).v = v; PV[k] = v; } });
    buildParamUI();
    home();
    newton = null; clearTimeout(newtonTimer); $('#e4-newton-box').hidden = true;
    if (ex.newton !== undefined) {
      newtonMode = true; $('#e4-newton').setAttribute('aria-pressed', 'true'); hint();
      draw(); runNewton(ex.newton);
    } else draw();
  }
  function hint() { $('#e4-hint').textContent = stripTags(newtonMode ? t('e4newtonHint') : t('e4panHint')); }

  onTheme(() => { draw(); measTable(); });
  onLang(() => { fillExamples(); hint(); buildParamUI(); errLine(); chans.forEach((c, i) => compileCh(i)); errLine(); measTable(); newtonTable(); draw(); });
  fillExamples(); hint();
  loadExample(0);

  TRY._scopeNewton = () => loadExample(2);
})();

/* ===== 70-exp5.js ===== */
/* ------------------------------------------------------------ Deney 05 · Modüler çarpım çemberi */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
function factorize(n) {
  const f = []; let m = n;
  for (let p = 2; p * p <= m; p += (p === 2 ? 1 : 2)) { let e = 0; while (m % p === 0) { m /= p; e++; } if (e) f.push([p, e]); }
  if (m > 1) f.push([m, 1]);
  return f;
}
const totient = n => factorize(n).reduce((acc, [p, e]) => acc * (p - 1) * Math.pow(p, e - 1), 1);
function modPow(b, e, m) { let r = 1 % m; b %= m; while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e = Math.floor(e / 2); } return r; }

(() => {
  const cv = $('#e5-c'); if (!cv) return;
  let n = 200, m = 2, playing = false, speed = 0.25, cycles = false, visible = true, raf = 0, last = 0;
  const S = setupCanvas(cv, () => draw());
  const sn = $('#e5-n'), sm = $('#e5-m'), mi = $('#e5-mi');
  const isInt = () => Math.abs(m - Math.round(m)) < 1e-9;
  let cycCache = { key: '', colors: null }, roT = 0;

  function cycleColors(mm) {
    const key = `${n}|${mm}|${theme}`;
    if (cycCache.key === key) return cycCache.colors;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    for (let k = 0; k < n; k++) { const a = find(k), b = find((mm * k) % n); if (a !== b) parent[a] = b; }
    const ids = new Map(); const comp = new Array(n);
    for (let k = 0; k < n; k++) { const r = find(k); if (!ids.has(r)) ids.set(r, ids.size); comp[k] = ids.get(r); }
    const total = ids.size, dark = theme === 'dark';
    const colors = comp.map(c => hueColor(((c * 0.618034) % 1), dark ? 90 : 75, dark ? 62 : 42, dark ? 0.75 : 0.8));
    cycCache = { key, colors };
    return colors;
  }
  function analysis() {
    const mm = ((Math.round(m) % n) + n) % n;
    const g = gcd(mm, n), unit = g === 1, ph = totient(n);
    let ord = null;
    if (unit) { let x = mm % n, k = 1; while (x !== 1 % n && k <= n) { x = (x * mm) % n; k++; } ord = k; }
    const state = new Uint8Array(n), lens = new Map(); let cycNodes = 0;
    for (let s = 0; s < n; s++) {
      if (state[s]) continue;
      const path = []; let k = s;
      while (!state[k]) { state[k] = 1; path.push(k); k = (mm * k) % n; }
      if (state[k] === 1) { const L = path.length - path.indexOf(k); lens.set(L, (lens.get(L) || 0) + 1); cycNodes += L; }
      path.forEach(q => { state[q] = 2; });
    }
    return { mm, g, unit, ph, ord, lens, cycNodes, image: n / g, euler: unit ? modPow(mm, ph, n) === 1 % n : null };
  }
  function curveName(mr) {
    if (mr === 0) return t('e5c0');
    if (mr === 1) return t('e5c1');
    if (mr === 2) return t('e5c2');
    if (mr === 3) return t('e5c3');
    return t('e5cN', { c: mr - 1 });
  }
  function readouts() {
    const ro = $('#e5-ro'), msg = $('#e5-msg');
    const rows = [['m', fx(m, 2)], ['n', String(n)]];
    if (!isInt()) {
      rows.push([t('e5curve'), `<span class="dim">${t('e5mid')}</span>`]);
      msg.className = 'msg'; msg.innerHTML = t('e5nonInt');
    } else {
      const A = analysis(), mr = Math.round(m);
      const lens = [...A.lens.entries()].sort((a, b) => a[0] - b[0]);
      const cycTxt = lens.slice(0, 6).map(([L, c]) => `${L}×${c}`).join(' · ') + (lens.length > 6 ? ' …' : '');
      rows.push(
        [t('e5gcd'), `${A.g}`],
        [t('e5unit'), A.unit ? `<span class="ok">${t('yes')}</span>` : `<span class="bad">${t('no')}</span>`],
        [t('e5phi'), `${A.ph}`],
        [t('e5ord'), A.unit ? `${A.ord}` : '—'],
        [t('e5image'), `${A.image} / ${n}`],
        [t('e5cyc'), cycTxt],
        [t('e5curve'), curveName(mr)],
        [t('e5euler'), A.unit ? `<span class="ok">${A.mm}<sup>${A.ph}</sup> ≡ 1 (mod ${n}) ✓</span>` : '—']
      );
      msg.className = 'msg';
      msg.innerHTML = A.unit ? `${A.mm} ∈ Z<sub>${n}</sub><sup>×</sup> · |Z<sub>${n}</sub><sup>×</sup>| = φ(${n}) = ${A.ph}` : `${A.mm}·Z<sub>${n}</sub> = ${A.g}·Z<sub>${n}</sub>`;
    }
    ro.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#e5-badge').textContent = `n = ${n} · m = ${fx(m, 2)}`;
  }
  function draw() {
    if (!S.w) return;
    const colors = cycles && isInt() ? cycleColors(((Math.round(m) % n) + n) % n) : null;
    drawTimesTable(S.ctx, S.w, S.h, n, m, { colors, labels: true });
  }
  function sync(fromPlay) {
    sm.value = m; fillRange(sm);
    if (document.activeElement !== mi) mi.value = +m.toFixed(2);
    $('#e5-no').textContent = n;
    draw();
    const now = performance.now();
    if (!fromPlay || now - roT > 160) { roT = now; readouts(); }
  }
  function loop(ts) {
    if (!playing || !visible || document.hidden) { raf = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    m += dt * speed; if (m > 100) m -= 100;
    sync(true);
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && playing && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function setPlay(p) { playing = p; $('#e5-play').textContent = playing ? t('pause') : t('play'); if (playing) kick(); else readouts(); }

  sn.addEventListener('input', () => { n = +sn.value; cycCache.key = ''; sync(); });
  sm.addEventListener('input', () => { m = +sm.value; sync(); });
  mi.addEventListener('input', () => { const v = parseFloat(mi.value); if (Number.isFinite(v)) { m = clamp(v, 0, 100); sync(); } });
  $('#e5-speed').addEventListener('input', e => { speed = +e.target.value; });
  $('#e5-play').addEventListener('click', () => setPlay(!playing));
  $('#e5-round').addEventListener('click', () => { m = Math.round(m); setPlay(false); sync(); });
  $('#e5-cyc').addEventListener('change', e => { cycles = e.target.checked; if (cycles && !isInt()) { m = Math.round(m); } setPlay(false); sync(); });
  $$('[data-m]').forEach(bt => bt.addEventListener('click', () => { const v = +bt.dataset.m; m = v < 0 ? n - 1 : v; setPlay(false); sync(); }));
  watchVisible(cv, v => { visible = v; kick(); });
  document.addEventListener('visibilitychange', kick);
  onTheme(() => { cycCache.key = ''; draw(); });
  onLang(() => { $('#e5-play').textContent = playing ? t('pause') : t('play'); readouts(); });
  fillRange(sn); fillRange($('#e5-speed'));
  $('#e5-play').textContent = t('play');
  sync();
})();

/* ===== 80-exp6.js ===== */
/* ------------------------------------------------------------ Deney 06 · Kaos laboratuvarı (lojistik harita) */
(() => {
  const cvB = $('#e6-bif'); if (!cvB) return;
  const WINDOWS = { full: [2.5, 4, null], double: [2.9, 3.6, null], w3: [3.82, 3.86, 3.825] };
  const MARKS = [[3, 'r₁'], [1 + Math.sqrt(6), 'r₂'], [3.544090, 'r₃'], [3.564407, 'r₄'], [3.569946, 'r∞'], [1 + Math.sqrt(8), '3']];
  let view = { r0: 2.5, r1: 4 }, r = 3.2, x0 = 0.2, steps = 60;
  let hover = null, armed = false, dragging = false, bifDirty = true, p3Shown = false;
  let shown = null, animTimer = 0, renderRaf = 0;
  const offB = document.createElement('canvas'), ob = offB.getContext('2d');
  const B = setupCanvas(cvB, () => { bifDirty = true; drawBif(); });
  const CB = setupCanvas($('#e6-cob'), () => drawCob());
  const SR = setupCanvas($('#e6-ser'), () => drawSer());
  const sr = $('#e6-r'), ri = $('#e6-ri'), sx = $('#e6-x0'), sn = $('#e6-n');

  const f = (rr, x) => rr * x * (1 - x);
  function orbit(n) { const a = [x0]; for (let k = 0; k < n; k++) a.push(f(r, a[k])); return a; }
  function analyzeR(rr) {
    let x = 0.2345;
    for (let k = 0; k < 6000; k++) x = f(rr, x);
    const orb = []; for (let k = 0; k < 260; k++) { x = f(rr, x); orb.push(x); }
    let period = 0;
    for (let p = 1; p <= 64 && !period; p++) {
      let ok = true;
      for (let k = 0; k < 128; k++) if (Math.abs(orb[k + p] - orb[k]) > 1e-7) { ok = false; break; }
      if (ok) period = p;
    }
    let y = 0.2345, sum = 0;
    for (let k = 0; k < 1000; k++) y = f(rr, y);
    const N = 8000;
    for (let k = 0; k < N; k++) { y = f(rr, y); sum += Math.log(Math.max(1e-12, Math.abs(rr * (1 - 2 * y)))); }
    return { period, lyap: sum / N };
  }

  /* ---- çatallanma diyagramı ---- */
  function renderBif() {
    const W = Math.max(60, Math.round(B.w * Math.min(B.dpr, 1.5))), H = Math.max(40, Math.round(B.h * Math.min(B.dpr, 1.5)));
    offB.width = W; offB.height = H;
    const im = ob.createImageData(W, H), cnt = new Uint16Array(W * H), span = view.r1 - view.r0;
    for (let i = 0; i < W; i++) {
      const rr = view.r0 + (i + 0.5) / W * span;
      let x = 0.5;
      for (let k = 0; k < 700; k++) x = rr * x * (1 - x);
      for (let k = 0; k < 900; k++) {
        x = rr * x * (1 - x);
        const row = Math.round((1 - x) * (H - 1));
        if (row >= 0 && row < H) cnt[row * W + i]++;
      }
    }
    const bg = hexRGB(cssv('--cv-bg')), fg = hexRGB(cssv(theme === 'dark' ? '--cyan' : '--text')), fg2 = hexRGB(cssv('--violet'));
    const d = im.data;
    for (let p = 0; p < W * H; p++) {
      const c = cnt[p], o = p * 4;
      const a = c ? Math.min(1, 0.28 + 0.72 * (1 - Math.exp(-c * 0.12))) : 0;
      const tint = c ? mixRGB(fg2, fg, Math.min(1, c / 30)) : bg;
      d[o] = bg[0] + (tint[0] - bg[0]) * a; d[o + 1] = bg[1] + (tint[1] - bg[1]) * a; d[o + 2] = bg[2] + (tint[2] - bg[2]) * a; d[o + 3] = 255;
    }
    ob.putImageData(im, 0, 0);
    bifDirty = false;
  }
  const rToPx = v => (v - view.r0) / (view.r1 - view.r0) * B.w;
  const pxToR = px => view.r0 + px / B.w * (view.r1 - view.r0);
  function drawBif() {
    const { ctx, w, h } = B; if (!w) return;
    if (bifDirty) renderBif();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offB, 0, 0, w, h);
    const span = view.r1 - view.r0, step = niceStep(span / 7), dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    ctx.font = monoFont(10.5); ctx.fillStyle = col('cv-text'); ctx.strokeStyle = col('cv-axis', 0.7); ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (let v = Math.ceil(view.r0 / step - 1e-9) * step; v <= view.r1 + 1e-12; v += step) {
      const px = rToPx(v);
      ctx.beginPath(); ctx.moveTo(px, h); ctx.lineTo(px, h - 6); ctx.stroke();
      if (px > 20 && px < w - 20) ctx.fillText(fx(v, dec), px, h - 8);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    [[1, 10], [0.5, h / 2], [0, h - 24]].forEach(([v, y]) => ctx.fillText(`x=${fx(v, 1)}`, 6, y));
    // önemli noktalar
    let lastPx = -99;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = monoFont(10, 600);
    MARKS.forEach(([v, lb]) => {
      if (v < view.r0 || v > view.r1) return;
      const px = rToPx(v);
      ctx.strokeStyle = col('amber', 0.8); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 7); ctx.stroke();
      if (px - lastPx > 22) { ctx.fillStyle = col('amber'); ctx.fillText(lb, px, 9); lastPx = px; }
    });
    if (hover !== null && !dragging) { ctx.strokeStyle = col('cv-text', 0.35); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(hover + 0.5, 0); ctx.lineTo(hover + 0.5, h); ctx.stroke(); ctx.setLineDash([]); }
    if (r >= view.r0 && r <= view.r1) {
      const px = rToPx(r);
      ctx.strokeStyle = col('magenta'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
      const lb = `r = ${ff(r, 4)}`; ctx.font = monoFont(11.5, 600);
      const tw = ctx.measureText(lb).width + 14, bx = px + 8 + tw > w ? px - 8 - tw : px + 8;
      ctx.fillStyle = col('cv-bg', 0.9); ctx.fillRect(bx, 24, tw, 22);
      ctx.fillStyle = col('magenta'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lb, bx + 7, 35);
    }
  }
  function scheduleBif() {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => { renderRaf = 0; drawBif(); });
  }

  /* ---- örümcek ağı ---- */
  function drawCob() {
    const { ctx, w, h } = CB; if (!w) return;
    const pad = 28, S2 = Math.min(w, h) - pad * 1.6, ox = (w - S2) / 2 + 6, oy = (h - S2) / 2 - 4;
    const X = x => ox + x * S2, Y = y => oy + (1 - y) * S2;
    ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col('cv-grid'); ctx.lineWidth = 1; ctx.beginPath();
    for (let k = 0; k <= 4; k++) { const v = k / 4; ctx.moveTo(X(v), Y(0)); ctx.lineTo(X(v), Y(1)); ctx.moveTo(X(0), Y(v)); ctx.lineTo(X(1), Y(v)); }
    ctx.stroke();
    ctx.strokeStyle = col('cv-axis'); ctx.strokeRect(X(0), Y(1), S2, S2);
    ctx.fillStyle = col('cv-text'); ctx.font = monoFont(10); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    [0, 0.5, 1].forEach(v => ctx.fillText(fx(v, 1), X(v), Y(0) + 4));
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0.5, 1].forEach(v => ctx.fillText(fx(v, 1), X(0) - 4, Y(v)));
    ctx.setLineDash([4, 4]); ctx.strokeStyle = col('cv-text', 0.6); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = col('cyan'); ctx.lineWidth = 2.2; ctx.beginPath();
    for (let i = 0; i <= 200; i++) { const x = i / 200; i ? ctx.lineTo(X(x), Y(f(r, x))) : ctx.moveTo(X(x), Y(f(r, x))); }
    ctx.stroke();
    if (r > 1) { const xs = 1 - 1 / r; ctx.beginPath(); ctx.arc(X(xs), Y(xs), 4, 0, TAU); ctx.fillStyle = col('green'); ctx.fill(); }
    const total = steps, lim = shown === null ? total : Math.min(shown, total);
    const o = orbit(total);
    ctx.lineWidth = 1.3;
    let px = X(o[0]), py = Y(0);
    for (let k = 0; k < lim; k++) {
      const a = 0.18 + 0.82 * ((k + 1) / lim);
      ctx.strokeStyle = col('magenta', a);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(X(o[k]), Y(o[k + 1])); ctx.lineTo(X(o[k + 1]), Y(o[k + 1])); ctx.stroke();
      px = X(o[k + 1]); py = Y(o[k + 1]);
    }
    ctx.beginPath(); ctx.arc(X(o[0]), Y(0), 4, 0, TAU); ctx.fillStyle = col('amber'); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fillStyle = col('magenta'); ctx.fill();
    ctx.font = mathFont(13); ctx.fillStyle = col('cv-text'); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('y = x', X(0.78), Y(0.86));
    ctx.fillStyle = col('cyan'); ctx.fillText('f(x)', X(0.5) + 6, Math.max(4, Y(f(r, 0.5)) - 20));
  }

  /* ---- zaman serisi ---- */
  function drawSer() {
    const { ctx, w, h } = SR; if (!w) return;
    const pl = 34, pr = 10, pt = 10, pb = 22, W2 = w - pl - pr, H2 = h - pt - pb;
    const N = steps, o = orbit(N), lim = shown === null ? N : Math.min(shown, N);
    const X = n => pl + n / N * W2, Y = y => pt + (1 - y) * H2;
    ctx.fillStyle = col('cv-bg'); ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col('cv-grid'); ctx.lineWidth = 1; ctx.beginPath();
    for (let k = 0; k <= 4; k++) { ctx.moveTo(pl, Y(k / 4)); ctx.lineTo(w - pr, Y(k / 4)); }
    ctx.stroke();
    ctx.fillStyle = col('cv-text'); ctx.font = monoFont(10); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0, 0.5, 1].forEach(v => ctx.fillText(fx(v, 1), pl - 6, Y(v)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stp = niceStep(N / 5);
    for (let n = 0; n <= N; n += stp) ctx.fillText(String(n), X(n), h - pb + 5);
    ctx.strokeStyle = col('violet', 0.8); ctx.lineWidth = 1.3; ctx.beginPath();
    for (let n = 0; n <= lim; n++) n ? ctx.lineTo(X(n), Y(o[n])) : ctx.moveTo(X(n), Y(o[n]));
    ctx.stroke();
    if (N <= 120) { ctx.fillStyle = col('magenta'); for (let n = 0; n <= lim; n++) { ctx.beginPath(); ctx.arc(X(n), Y(o[n]), 2.2, 0, TAU); ctx.fill(); } }
  }

  /* ---- ölçümler ---- */
  function measure() {
    const A = analyzeR(r);
    const xs = r > 1 ? 1 - 1 / r : 0, st = r > 1 ? Math.abs(2 - r) : r;
    let state;
    if (r <= 1) state = t('e6sZero');
    else if (A.period === 1) state = t('e6sConv');
    else if (A.period > 1) state = t('e6sPer', { p: A.period });
    else state = A.lyap > 0.005 ? t('e6sChaos') : t('e6sEdge');
    const rows = [
      ['r', ff(r, 5), 'hl'],
      [t('e6c'), ff(r * (2 - r) / 4, 5)],
      [t('e6fixed'), ff(xs, 5)],
      [t('e6stab'), `${ff(st, 3)} · ${st < 1 ? `<span class="ok">${t('e6stable')}</span>` : `<span class="bad">${t('e6unstable')}</span>`}`],
      [t('e6period'), A.period ? `<span class="hl">${A.period}</span>` : `<span class="dim">${t('e6none')}</span>`],
      [t('e6lyap'), `<span class="${A.lyap > 0.005 ? 'bad' : 'ok'}">${ff(A.lyap, 4)}</span>`],
      [t('e6state'), state]
    ];
    $('#e6-ro').innerHTML = rows.map(([k, v, c]) => `<dt>${k}</dt><dd class="${c || ''}">${v}</dd>`).join('');
    $('#e6-badge').textContent = `r ∈ [${ff(view.r0, 3)}, ${ff(view.r1, 3)}]`;
    if (A.period === 3) {
      markFound('period3');
      if (!p3Shown) { p3Shown = true; setTimeout(() => period3Modal(r), 350); }
    }
  }
  function period3Modal(rr) {
    openModal(`
      <div class="kick">Li–Yorke · Sharkovskii</div>
      <h3>${t('p3Title')}</h3>
      <p>${t('p3Text', { r: ff(rr, 4) })}</p>
      <div class="eq-card"><span class="tex" data-tex="3 \\triangleright 5 \\triangleright 7 \\triangleright \\cdots \\triangleright 2\\cdot 3 \\triangleright 2\\cdot 5 \\triangleright \\cdots \\triangleright 2^{2} \\triangleright 2 \\triangleright 1"></span></div>
      <p>${t('p3Mandel')}</p>`);
  }
  function setR(v, from) {
    r = clamp(v, 0, 4);
    if (from !== 'slider') { sr.value = r; }
    fillRange(sr);
    if (from !== 'input' && document.activeElement !== ri) ri.value = r.toFixed(4);
    shown = null; clearTimeout(animTimer);
    measure(); drawBif(); drawCob(); drawSer();
  }

  /* ---- olaylar ---- */
  cvB.addEventListener('pointerdown', e => { armed = true; dragging = true; cvB.setPointerCapture(e.pointerId); $('#e6-hint').classList.add('used'); setR(pxToR(pointerPos(cvB, e)[0])); });
  cvB.addEventListener('pointermove', e => {
    const [px] = pointerPos(cvB, e);
    if (dragging) { setR(pxToR(px)); return; }
    hover = px; drawBif();
  });
  const up = () => { dragging = false; };
  cvB.addEventListener('pointerup', up); cvB.addEventListener('pointercancel', up);
  cvB.addEventListener('pointerleave', () => { hover = null; if (!dragging) armed = false; drawBif(); });
  cvB.addEventListener('wheel', e => {
    if (!armed && !e.ctrlKey) return;
    e.preventDefault();
    const [px] = pointerPos(cvB, e), rc = pxToR(px), span = view.r1 - view.r0;
    const ns = clamp(span * Math.exp(e.deltaY * 0.0016), 2e-4, 4);
    let r0 = rc - px / B.w * ns, r1 = r0 + ns;
    if (r0 < 0) { r0 = 0; r1 = ns; } if (r1 > 4) { r1 = 4; r0 = 4 - ns; }
    view = { r0, r1 }; bifDirty = true; measure(); scheduleBif();
  }, { passive: false });
  $$('[data-win]').forEach(bt => bt.addEventListener('click', () => {
    const [a, b2, rr] = WINDOWS[bt.dataset.win];
    view = { r0: a, r1: b2 }; bifDirty = true;
    setR(rr !== null ? rr : (r >= a && r <= b2 ? r : (a + b2) / 2));
  }));
  sr.addEventListener('input', () => setR(+sr.value, 'slider'));
  ri.addEventListener('input', () => { const v = parseFloat(ri.value); if (Number.isFinite(v)) setR(v, 'input'); });
  sx.addEventListener('input', () => { x0 = +sx.value; $('#e6-x0o').textContent = fx(x0, 2); shown = null; drawCob(); drawSer(); });
  sn.addEventListener('input', () => { steps = +sn.value; $('#e6-no').textContent = steps; shown = null; drawCob(); drawSer(); });
  $('#e6-play').addEventListener('click', () => {
    clearTimeout(animTimer); shown = 0;
    const adv = () => { shown++; drawCob(); drawSer(); if (shown < steps) animTimer = setTimeout(adv, REDUCED ? 0 : Math.max(18, 1600 / steps)); else shown = null; };
    adv();
  });
  $('#e6-csv').addEventListener('click', () => {
    const o = orbit(steps), rows = ['n,x_n'].concat(o.map((x, n) => `${n},${x}`));
    const blob = new Blob([`# logistic map r=${r} x0=${x0}\n` + rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `lojistik-r${r.toFixed(4)}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });

  onTheme(() => { bifDirty = true; drawBif(); drawCob(); drawSer(); });
  onLang(() => { measure(); drawBif(); drawCob(); drawSer(); });
  $('#e6-x0o').textContent = fx(x0, 2); $('#e6-no').textContent = steps;
  fillRange(sx); fillRange(sn);
  setR(r);

  TRY.period3 = () => {
    document.getElementById('exp6').scrollIntoView({ behavior: 'smooth' });
    p3Shown = false;
    setTimeout(() => { view = { r0: 3.82, r1: 3.86 }; bifDirty = true; setR(3.8318); }, 600);
  };
})();

/* ===== 90-terminal.js ===== */
/* ------------------------------------------------------------ Lab terminali */
function fmtReal(v) {
  if (Number.isNaN(v)) return 'NaN';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e15 || a < 1e-6) { const [m, e] = sciParts(v, 6); return `${m.replace('-', '−')}·10${sup(e)}`; }
  if (Number.isInteger(v)) return String(v).replace('-', '−');
  return trimZeros(v.toPrecision(12)).replace('-', '−');
}
function fmtC(z, tol = true) {
  const tiny = tol ? 1e-12 * Math.max(1, Math.abs(z.re), Math.abs(z.im)) : 0;
  const re0 = Math.abs(z.re) <= tiny, im0 = Math.abs(z.im) <= tiny;
  const imS = v => (Math.abs(Math.abs(v) - 1) < 1e-15 ? '' : fmtReal(Math.abs(v))) + 'i';
  if (im0) return fmtReal(re0 ? 0 : z.re);
  if (re0) return (z.im < 0 ? '−' : '') + imS(z.im);
  return `${fmtReal(z.re)} ${z.im < 0 ? '−' : '+'} ${imS(z.im)}`;
}

let runTerminal = () => {};
(() => {
  const out = $('#term-out'), form = $('#term-form'), inp = $('#term-in');
  if (!out) return;
  const env = {};
  const hist = []; let hi = 0;
  function print(text, cls = 'res', html = false) {
    const p = document.createElement('p');
    p.className = 'tl ' + cls;
    if (html) p.innerHTML = text; else p.textContent = text;
    out.appendChild(p);
    while (out.children.length > 400) out.firstElementChild.remove();
    out.scrollTop = out.scrollHeight;
  }
  const gap = () => print('', 'gap');
  function evalStr(src) { return evalC(parseExpr(src), env); }
  function errOut(e) {
    if (e && e.divzero) { print(t('termUndef'), 'err'); crack(); return; }
    if (e && e.code === 'xunknown') { print(t('termX'), 'hl'); return; }
    if (e && e.code === 'unknownvar') { print(t('termUnknownVar', { v: e.v }), 'err'); return; }
    print(t('termErr', { m: exprErrMsg(e || {}) }), 'err');
  }
  const norm = s => s.toLowerCase().replace(/\s+/g, '').replace(/π/g, 'pi').replace(/[*·×]/g, '').replace(/[−–]/g, '-');
  const isEuler = s => /e\^\(?(ipi|pii)\)?/.test(norm(s));
  const toInt = s => { const v = evalStr(s); if (Math.abs(v.im) > 1e-9 || !Number.isInteger(Math.round(v.re)) || Math.abs(v.re - Math.round(v.re)) > 1e-9) throw XE('int'); return Math.round(v.re); };

  /* ---- sayısal araçlar ---- */
  function solveReal(src) {
    let s = src;
    if (s.includes('=')) { const k = s.indexOf('='); s = `(${s.slice(0, k)})-(${s.slice(k + 1)})`; }
    const ast = parseExpr(s);
    const f = x => { try { const v = evalC(ast, Object.assign({}, env, { x: C(x) })); return Math.abs(v.im) < 1e-9 * (1 + Math.abs(v.re)) ? v.re : NaN; } catch (e) { if (e.code === 'unknownvar') throw e; return NaN; } };
    const A = -50, Bn = 50, N = 20000, roots = [];
    const add = r => { if (!roots.some(q => Math.abs(q - r) < 1e-7 * Math.max(1, Math.abs(r)))) roots.push(r); };
    let xa = A, ya = f(A), prev2 = NaN;
    for (let i = 1; i <= N; i++) {
      const xb = A + (Bn - A) * i / N, yb = f(xb);
      if (Number.isFinite(ya) && Number.isFinite(yb)) {
        if (ya === 0) add(xa);
        else if (ya * yb < 0) {
          let a = xa, b = xb, fa = ya;
          for (let k = 0; k < 90; k++) { const m = (a + b) / 2, fm = f(m); if (!Number.isFinite(fm)) break; if (fm === 0) { a = b = m; break; } if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; }
          const r = (a + b) / 2, fr = f(r);
          if (Number.isFinite(fr) && Math.abs(fr) < 1e-6 * (1 + Math.abs(ya) + Math.abs(yb))) add(r);
        } else if (Number.isFinite(prev2) && Math.abs(ya) < 1e-9 && Math.abs(ya) <= Math.abs(prev2) && Math.abs(ya) <= Math.abs(yb)) add(xa);
      }
      prev2 = ya; xa = xb; ya = yb;
    }
    return roots.sort((p, q) => p - q);
  }
  function durandKerner(coefs) {
    while (coefs.length && cabs(coefs[0]) < 1e-14) coefs.shift();
    const n = coefs.length - 1;
    if (n < 1) throw XE('deg');
    const c = coefs.map(z => cdiv(z, coefs[0]));
    let z = Array.from({ length: n }, (_, k) => cpow(C(0.4, 0.9), C(k)));
    for (let it = 0; it < 2000; it++) {
      let maxd = 0;
      for (let i = 0; i < n; i++) {
        let p = C(1);
        for (let k = 1; k <= n; k++) p = cadd(cmul(p, z[i]), c[k]);
        let q = C(1);
        for (let j = 0; j < n; j++) if (j !== i) { let d = csub(z[i], z[j]); if (cabs(d) < 1e-300) d = C(1e-12, 1e-12); q = cmul(q, d); }
        const step = cdiv(p, q);
        z[i] = csub(z[i], step);
        maxd = Math.max(maxd, cabs(step));
      }
      if (maxd < 1e-15) break;
    }
    return z.map(r => C(Math.abs(r.re) < 1e-11 ? 0 : r.re, Math.abs(r.im) < 1e-11 ? 0 : r.im))
      .sort((a, b) => (Math.abs(a.re - b.re) > 1e-9 ? a.re - b.re : a.im - b.im));
  }
  const nice = v => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v);

  /* ---- komutlar ---- */
  const CMD = {};
  const def = (names, fn) => names.forEach(n => { CMD[n] = fn; });
  def(['yardım', 'yardim', 'help', '?'], () => print(t('termHelp'), 'dim'));
  def(['temizle', 'clear', 'cls'], () => { out.innerHTML = ''; });
  def(['çöz', 'coz', 'solve'], arg => {
    if (!arg) return print(t('termSolveUsage'), 'dim');
    const rs = solveReal(arg);
    if (!rs.length) return print(t('termNoRoot'), 'hl');
    rs.slice(0, 12).forEach((r, i) => { const v = nice(r); print(`x${sub(i + 1)} ${v === r && !Number.isInteger(v) ? '≈' : '='} ${fmtReal(v)}`, 'res'); });
    if (rs.length > 12) print(`… +${rs.length - 12}`, 'dim');
  });
  def(['kökler', 'kokler', 'roots'], arg => {
    const parts = arg.split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 2) return print(t('termRootsUsage'), 'dim');
    let rs;
    try { rs = durandKerner(parts.map(evalStr)); } catch (e) { if (e.code === 'deg') return print(t('termDeg'), 'err'); throw e; }
    print(t('termRootsFound', { n: rs.length }), 'dim');
    rs.forEach((r, i) => print(`z${sub(i + 1)} = ${fmtC(C(nice(r.re), nice(r.im)))}`, 'res'));
  });
  def(['çarpanla', 'carpanla', 'factor'], arg => {
    let n;
    try { n = toInt(arg); } catch (e) { return print(arg ? t('termTooBig') : t('termFactorUsage'), arg ? 'err' : 'dim'); }
    if (n < 2 || n > 1e12) return print(t('termFactorUsage'), 'dim');
    const f = factorize(n);
    const s = f.map(([p, e]) => (e > 1 ? `${p}${sup(e)}` : `${p}`)).join(' · ');
    print(`${n} = ${s}${f.length === 1 && f[0][1] === 1 ? `   (${t('termPrime')})` : ''}`, 'res');
    if (n === 4294967297) print('F₅ = 2^(2⁵) + 1 · Euler (1732)', 'dim');
    if (n === 1729) setTimeout(ramanujan, 400);
  });
  def(['ebob', 'gcd', 'obeb'], arg => {
    const ps = arg.split(/[\s,;]+/).filter(Boolean);
    if (ps.length !== 2) return print(t('termGcdUsage'), 'dim');
    let a, b;
    try { a = Math.abs(toInt(ps[0])); b = Math.abs(toInt(ps[1])); } catch (e) { return print(t('termTooBig'), 'err'); }
    if (!a && !b) return print(t('termGcdUsage'), 'dim');
    const a0 = a, b0 = b;
    if (a < b) [a, b] = [b, a];
    let steps = 0;
    while (b && steps < 60) { const q = Math.floor(a / b), r = a % b; print(`${a} = ${q}·${b} + ${r}`, 'dim'); [a, b] = [b, r]; steps++; }
    const g = a;
    print(`${t('e5gcd').startsWith('ebob') ? 'ebob' : 'gcd'}(${a0}, ${b0}) = ${g}   ·   ${t('termLcm')} = ${a0 && b0 ? (a0 / g) * b0 : 0}`, 'ok');
  });
  def(['tema', 'theme'], arg => {
    const a = arg.toLowerCase();
    const th = /^(koyu|dark|karanlık|karanlik)$/.test(a) ? 'dark' : /^(aydınlık|aydinlik|açık|acik|light)$/.test(a) ? 'light' : null;
    if (!th) return print(t('termThemeUsage'), 'dim');
    setTheme(th); print(t('termThemeSet', { v: a }), 'ok');
  });
  def(['dil', 'lang'], arg => {
    const a = arg.toLowerCase().trim();
    const l = a === 'tr' || a === 'türkçe' ? 'tr' : a === 'en' || a === 'english' ? 'en' : (a === 'math' || a === '∑' || a === 'matematikçe') && mathUnlocked ? 'math' : null;
    if (!l) return print(t('termLangUsage'), 'dim');
    setLang(l); print(t('termLangSet', { v: l }), 'ok');
  });
  def(['cevaplar', 'answers', 'cevap'], () => { print(t('termOpening', { v: stripTags(t('panelTitle')) }), 'dim'); openPanel(); });
  def(['mandelbrot'], () => { print(t('termOpening', { v: 'Mandelbrot' }), 'dim'); setTimeout(mandelbrotModal, 250); });
  def(['tarih', 'date'], () => {
    const d = new Date();
    print(d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), 'res');
    if (d.getMonth() === 2 && d.getDate() === 14) print(t('termPiDay'), 'hl');
  });
  def(['whoami', 'kimim'], () => print(t('termWhoami'), 'res'));
  def(['sudo'], () => print(t('termSudo'), 'err'));
  def(['find', 'bul'], () => print(t('termFind'), 'hl'));
  def(['ls', 'dir'], () => print(t('termLs'), 'res'));
  def(['exit', 'çıkış', 'cikis', 'quit'], () => print(t('termExit'), 'hl'));

  function run(raw) {
    const line = raw.trim();
    print(`<span class="ps">x-lab:~$</span> ${esc(line)}`, 'in', true);
    if (!line) return;
    hist.push(line); hi = hist.length;
    const w0 = line.split(/\s+/)[0], cmd = w0.toLowerCase(), arg = line.slice(w0.length).trim();
    try {
      if (CMD[cmd]) { CMD[cmd](arg, line); return; }
      const nl = norm(line);
      if (/^z(\^2|²)\+c$/.test(nl)) { CMD.mandelbrot(); return; }
      if (/^(x'?i?bul|findx)$/.test(nl)) { CMD.bul(); return; }
      const asg = line.match(/^\s*([a-zA-Z])\s*=(?!=)\s*(.+)$/);
      if (asg && !['e', 'i'].includes(asg[1])) {
        if (asg[1] === 'x') { print(t('termNoAssignX'), 'err'); return; }
        const val = evalStr(asg[2]); env[asg[1]] = val; env.ans = val;
        print(`${asg[1]} = ${fmtC(val)}`, 'ok'); return;
      }
      if (line.includes('=')) {
        const k = line.indexOf('='), L = line.slice(0, k), R = line.slice(k + 1).replace(/^=/, '');
        const a = evalStr(L), b = evalStr(R), d = csub(a, b);
        const ok = cabs(d) < 1e-9 * Math.max(1, cabs(a), cabs(b));
        print(ok ? t('termTrue') : t('termFalse', { d: fmtC(d) }), ok ? 'ok' : 'err');
        if (ok && isEuler(L + '+' + R)) { print(t('termFloat'), 'dim'); fireworks(); }
        return;
      }
      const val = evalStr(line);
      env.ans = val;
      if (isEuler(line) && cabs(val) < 1e-9) {
        print(`= ${fmtC(val, false)}  ≈ 0`, 'res'); print(t('termFloat'), 'dim'); fireworks(); return;
      }
      if (/^e\^\(?(ipi|pii)\)?$/.test(nl)) { print(`= ${fmtC(val, false)}  ≈ −1`, 'res'); print(t('termAlmost'), 'dim'); return; }
      print('= ' + fmtC(val), 'res');
      if (Math.abs(val.im) < 1e-12 && Math.abs(val.re - 1729) < 1e-9) setTimeout(ramanujan, 400);
    } catch (e) { errOut(e); }
  }
  runTerminal = (cmd, scroll = true) => {
    if (scroll) document.getElementById('terminal').scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => run(cmd), scroll ? 500 : 0);
  };

  form.addEventListener('submit', e => { e.preventDefault(); const v = inp.value; inp.value = ''; run(v); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); inp.value = hist[hi] || ''; }
    else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
  });
  $('#term-chips').addEventListener('click', e => { const b = e.target.closest('.tchip'); if (b) { run(b.textContent); inp.focus({ preventScroll: true }); } });
  out.addEventListener('click', () => inp.focus({ preventScroll: true }));
  print(t('termWelcome'), 'ok');
  print(t('termWelcome2'), 'dim');
  gap();

  TRY.euler = () => runTerminal('e^(iπ)+1');
  TRY.ramanujan = () => runTerminal('1729');
  TRY.mandelbrot = () => runTerminal('mandelbrot');
})();

/* ===== 95-eggs.js ===== */
/* ------------------------------------------------------------ keşifler (easter egg'ler) */
function fxLayer(captionHTML, hint) {
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.innerHTML = `<canvas></canvas>${captionHTML ? `<div class="fx-cap">${captionHTML}</div>` : ''}<div class="fx-hint">${hint || ''}</div>`;
  document.body.appendChild(layer);
  const cv = $('canvas', layer), ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  let alive = true, raf = 0;
  const close = () => {
    if (!alive) return; alive = false;
    layer.classList.add('fade');
    window.removeEventListener('resize', size);
    setTimeout(() => { cancelAnimationFrame(raf); layer.remove(); }, 600);
  };
  window.addEventListener('resize', size);
  layer.addEventListener('click', close);
  return { ctx, close, alive: () => alive, raf: r => { raf = r; } };
}

/* 1 · Konami: formül yağmuru */
let rainOn = false;
function formulaRain() {
  if (rainOn) return; rainOn = true;
  markFound('konami');
  const fx2 = fxLayer('', t('rainHint')), ctx = fx2.ctx;
  const glyphs = [...'∑∫∂√π∞≈≠±×÷∆∇λθφΩαβγxyz=+−()²³∈∀∃⟹ℝℕℤℂ0123456789ei'];
  const words = ['e^{iπ}+1=0', 'x²+10x=39', 'Δ=b²−4ac', 'det A=ad−bc', 'x_{n+1}=rx_n(1−x_n)', 'el-cebr', '1729', 'φ=(1+√5)/2', 'z↦z²+c', 'ζ(2)=π²/6'];
  const fs = 20;
  const drops = Array.from({ length: Math.ceil(innerWidth / fs) + 1 }, () => Math.random() * -50);
  ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, innerWidth, innerHeight);
  let frame = 0; const t0 = performance.now();
  const loop = now => {
    if (!fx2.alive()) { rainOn = false; return; }
    if (frame++ % 2 === 0) {
      ctx.fillStyle = 'rgba(4,7,13,0.17)'; ctx.fillRect(0, 0, innerWidth, innerHeight);
      ctx.font = `${fs}px "JetBrains Mono", monospace`;
      for (let i = 0; i < drops.length; i++) {
        const y = drops[i] * fs, r = Math.random();
        ctx.fillStyle = r < 0.035 ? '#ffffff' : r < 0.5 ? '#3ee6ff' : '#2a9fd6';
        ctx.fillText(glyphs[randInt(glyphs.length)], i * fs, y);
        if (y > innerHeight && Math.random() > 0.972) drops[i] = 0;
        drops[i]++;
      }
      if (Math.random() < 0.05) {
        ctx.font = `italic ${16 + randInt(16)}px Georgia, serif`;
        ctx.fillStyle = Math.random() < 0.5 ? '#ffc24b' : '#ff4fd8';
        ctx.fillText(words[randInt(words.length)], randInt(Math.max(1, innerWidth - 200)), randInt(innerHeight));
      }
    }
    if (now - t0 > 9500) { fx2.close(); rainOn = false; return; }
    fx2.raf(requestAnimationFrame(loop));
  };
  fx2.raf(requestAnimationFrame(loop));
}

/* 2 · Euler: havai fişek */
function fireworks() {
  markFound('euler');
  const fx2 = fxLayer(`<div class="big">e<sup>iπ</sup> + 1 = 0</div><small>${t('eulerSub')}</small>`, t('rainHint')), ctx = fx2.ctx;
  const P = [], colors = ['#3ee6ff', '#ff4fd8', '#ffc24b', '#3df58f', '#9d8cff', '#ffffff'];
  let last = 0; const t0 = performance.now();
  const burst = () => {
    const x = innerWidth * (0.12 + Math.random() * 0.76), y = innerHeight * (0.1 + Math.random() * 0.45), c = colors[randInt(colors.length)], n = 80 + randInt(50);
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = 1.4 + Math.random() * 4.8; P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 60 + randInt(45), c }); }
  };
  const loop = now => {
    if (!fx2.alive()) return;
    ctx.fillStyle = 'rgba(4,7,13,0.24)'; ctx.fillRect(0, 0, innerWidth, innerHeight);
    if (now - last > 360 && now - t0 < 6500) { burst(); last = now; }
    ctx.globalCompositeOperation = 'lighter';
    for (let k = P.length - 1; k >= 0; k--) {
      const p = P[k];
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.05; p.x += p.vx; p.y += p.vy; p.life--;
      if (p.life <= 0) { P.splice(k, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life / 40); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (now - t0 > 8200) { fx2.close(); return; }
    fx2.raf(requestAnimationFrame(loop));
  };
  fx2.raf(requestAnimationFrame(loop));
}

/* 4 · Sıfıra bölme: ekran çatlar */
let cracking = false;
function crack() {
  if (cracking) return; cracking = true;
  markFound('divzero');
  const W = innerWidth, H = innerHeight, cx = W / 2 + (Math.random() - 0.5) * 90, cy = H / 2 + (Math.random() - 0.5) * 70;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'crack-layer'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
  const paths = [];
  const ray = (x, y, ang, len, depth) => {
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let s = 0; s < len; s++) {
      ang += (Math.random() - 0.5) * 0.7;
      const st = 22 + Math.random() * 48; x += Math.cos(ang) * st; y += Math.sin(ang) * st;
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (depth < 2 && Math.random() < 0.22) ray(x, y, ang + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), 2 + randInt(4), depth + 1);
      if (x < -50 || y < -50 || x > W + 50 || y > H + 50) break;
    }
    paths.push(d);
  };
  const n = 9 + randInt(4);
  for (let k = 0; k < n; k++) ray(cx, cy, (k / n) * TAU + Math.random() * 0.4, 30, 0);
  let ring = '';
  for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU, rr = 16 + Math.random() * 10; ring += (k ? ' L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
  paths.push(ring);
  svg.innerHTML = paths.map(d => `<path pathLength="1" class="c-light" d="${d}" transform="translate(1.3 1.3)"/><path pathLength="1" class="c-dark" d="${d}"/>`).join('');
  document.body.appendChild(svg);
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 520);
  setTimeout(() => { toast(t('toastCrack'), 3600); svg.classList.add('heal'); }, 1700);
  setTimeout(() => { svg.remove(); cracking = false; }, 3200);
}

/* 3 · 1729 */
function ramanujan() {
  markFound('ramanujan');
  openModal(`
    <div class="kick">${t('ramaKick')}</div>
    <div class="big-num">1729</div>
    <p>${t('ramaText')}</p>
    <div class="eq-card"><span class="tex" data-tex="1729 = 1^3 + 12^3 = 9^3 + 10^3 = 7\\cdot 13\\cdot 19"></span></div>
    <div class="m-cite">G. H. Hardy, Ramanujan (1940)</div>`);
}

/* 5 · π pastası (Monte Carlo) */
function pieGame() {
  markFound('pie');
  openModal(`
    <div class="kick">Monte Carlo · π</div>
    <h3>${t('pieTitle')}</h3>
    <p>${t('pieText')}</p>
    <canvas id="pie-c" class="modal-cv"></canvas>
    <div class="m-stats">
      <div>${t('pieN')}<b id="pn">0</b></div>
      <div>${t('pieIn')}<b id="pin">0</b></div>
      <div>${t('pieEst')}<b id="pe">—</b></div>
      <div>${t('pieErr')}<b id="pse">—</b></div>
    </div>
    <div class="ctl-row" style="justify-content:center">
      <button class="btn sm" type="button" data-k="1">+1 🍒</button>
      <button class="btn sm" type="button" data-k="100">+100</button>
      <button class="btn sm primary" type="button" data-k="1000">+1000</button>
      <button class="btn sm" type="button" data-k="10000">+10⁴</button>
      <button class="btn sm ghost" type="button" data-k="0">${t('pieReset')}</button>
    </div>
    <canvas id="pie-h" class="modal-cv"></canvas>
    <div class="m-cite" style="text-align:center;margin-top:4px">${t('pieHist')}</div>`, body => {
    const cv = $('#pie-c', body), hcv = $('#pie-h', body), ctx = cv.getContext('2d'), hctx = hcv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const SZ = cv.getBoundingClientRect().width || 300;
    cv.width = SZ * dpr; cv.height = SZ * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const HW = hcv.getBoundingClientRect().width || 460, HH = HW / 3.4;
    hcv.width = HW * dpr; hcv.height = HH * dpr; hctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let N = 0, IN = 0, hist = [];
    const base = () => {
      ctx.fillStyle = theme === 'dark' ? '#0b1220' : '#f7f3ea'; ctx.fillRect(0, 0, SZ, SZ);
      ctx.beginPath(); ctx.arc(SZ / 2, SZ / 2, SZ / 2 - 3, 0, TAU);
      ctx.fillStyle = '#e8b06a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#c4823a'; ctx.stroke();
      ctx.strokeStyle = 'rgba(150,90,30,.35)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(SZ / 2, SZ / 2); ctx.lineTo(SZ / 2 + Math.cos(a) * (SZ / 2 - 5), SZ / 2 + Math.sin(a) * (SZ / 2 - 5)); ctx.stroke(); }
      ctx.strokeStyle = col('cyan', 0.6); ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, SZ - 1, SZ - 1);
    };
    const drawHist = () => {
      hctx.fillStyle = col('cv-bg'); hctx.fillRect(0, 0, HW, HH);
      const yMin = 2.6, yMax = 3.7, Y = v => HH - 8 - (clamp(v, yMin, yMax) - yMin) / (yMax - yMin) * (HH - 16);
      const X = n => 8 + Math.log10(n) / 6 * (HW - 16);
      hctx.strokeStyle = col('green'); hctx.setLineDash([4, 4]); hctx.beginPath(); hctx.moveTo(0, Y(Math.PI)); hctx.lineTo(HW, Y(Math.PI)); hctx.stroke(); hctx.setLineDash([]);
      hctx.fillStyle = col('green'); hctx.font = monoFont(10); hctx.fillText('π', HW - 14, Y(Math.PI) - 4);
      if (hist.length > 1) {
        hctx.fillStyle = col('cyan', 0.15); hctx.beginPath();
        hist.forEach(([n, e, s], i) => (i ? hctx.lineTo(X(n), Y(e + s)) : hctx.moveTo(X(n), Y(e + s))));
        for (let i = hist.length - 1; i >= 0; i--) hctx.lineTo(X(hist[i][0]), Y(hist[i][1] - hist[i][2]));
        hctx.closePath(); hctx.fill();
        hctx.strokeStyle = col('cyan'); hctx.lineWidth = 1.6; hctx.beginPath();
        hist.forEach(([n, e], i) => (i ? hctx.lineTo(X(n), Y(e)) : hctx.moveTo(X(n), Y(e))));
        hctx.stroke();
      }
    };
    let nextCk = 10;
    const stats = () => {
      $('#pn', body).textContent = N; $('#pin', body).textContent = IN;
      if (N) {
        const p = IN / N, est = 4 * p, se = 4 * Math.sqrt(p * (1 - p) / N);
        $('#pe', body).textContent = ff(est, 4); $('#pse', body).textContent = '±' + ff(se, 4);
      } else { $('#pe', body).textContent = '—'; $('#pse', body).textContent = '—'; }
      drawHist();
    };
    const throwK = k => {
      const big = k > 2000;
      for (let j = 0; j < k; j++) {
        const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, inside = x * x + y * y <= 1;
        N++; if (inside) IN++;
        if (N >= nextCk) { const p = IN / N; hist.push([N, 4 * p, 4 * Math.sqrt(p * (1 - p) / N)]); nextCk = Math.ceil(nextCk * 1.18); }
        if (!big || j % 3 === 0) { ctx.beginPath(); ctx.arc((x + 1) * SZ / 2, (y + 1) * SZ / 2, k === 1 ? 4 : 1.3, 0, TAU); ctx.fillStyle = inside ? '#b0182b' : (theme === 'dark' ? '#8fa0bd' : '#7b7466'); ctx.fill(); }
      }
      stats();
    };
    base(); stats();
    $$('[data-k]', body).forEach(b => b.addEventListener('click', () => { const k = +b.dataset.k; if (!k) { N = 0; IN = 0; hist = []; nextCk = 10; base(); stats(); } else throwK(k); }));
  });
}

/* 9 · Kayıp x */
function lostX() {
  markFound('lostx');
  openModal(`<div class="lost-big">x</div><div class="kick" style="text-align:center">x-LAB / signal</div><h3 style="text-align:center;padding:0">${t('lostTitle')}</h3><p>${t('lostText')}</p>`);
}
$('#lost-x').addEventListener('click', lostX);

/* 6 · Pi Günü */
function setPiDay(on) {
  document.documentElement.classList.toggle('piday', on);
  $('#piday-banner').hidden = !on;
  refreshColors();
  if (on) markFound('piday');
}

/* 13 · Mandelbrot gezgini */
function mandelbrotModal() {
  markFound('mandelbrot');
  openModal(`
    <div class="kick">z ↦ z² + c</div>
    <h3>${t('mbTitle')}</h3>
    <p>${t('mbText')}</p>
    <canvas id="mb-c" class="modal-cv"></canvas>
    <div class="m-stats">
      <div>${t('mbCenter')}<b id="mb-cn">—</b></div>
      <div>${t('mbZoom')}<b id="mb-z">1×</b></div>
      <div>${t('mbIter')}<b id="mb-it">—</b></div>
      <div>c = −1,75<b id="mb-p3">r = 1+√8</b></div>
    </div>
    <div class="ctl-row" style="justify-content:center">
      <button class="btn sm" type="button" id="mb-out">${t('mbOut')}</button>
      <button class="btn sm ghost" type="button" id="mb-reset">${t('mbReset')}</button>
      <button class="btn sm ghost" type="button" id="mb-p3go">c = −1,75</button>
    </div>`, body => {
    const cv = $('#mb-c', body), ctx = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const SZ = cv.getBoundingClientRect().width || 600;
    const R = Math.round(Math.min(720, SZ * dpr));
    cv.width = R; cv.height = R;
    let view = { x: -0.6, y: 0, span: 3.2 }, job = 0, raf = 0;
    const stops = ['cyan', 'violet', 'magenta', 'amber'].map(c => hexRGB(cssv('--' + c)));
    const bgc = hexRGB(cssv('--cv-bg'));
    const pal = (nu) => {
      const u = ((nu * 0.045) % 1 + 1) % 1 * stops.length, i = Math.floor(u) % stops.length, j = (i + 1) % stops.length;
      const c = mixRGB(stops[i], stops[j], u - Math.floor(u));
      const glow = Math.pow(clamp(nu / 38, 0, 1), 0.75);
      return mixRGB(bgc, c, glow);
    };
    function render() {
      const my = ++job;
      const zoom = 3.2 / view.span, maxIt = Math.round(120 + 70 * Math.log2(1 + zoom));
      $('#mb-cn', body).textContent = `${view.x.toFixed(4)}${view.y < 0 ? '−' : '+'}${Math.abs(view.y).toFixed(4)}i`;
      $('#mb-z', body).textContent = (zoom < 1000 ? zoom.toFixed(zoom < 10 ? 1 : 0) : zoom.toExponential(1)) + '×';
      $('#mb-it', body).textContent = maxIt;
      const img = ctx.createImageData(R, 1), inside = theme === 'dark' ? [2, 4, 9] : [12, 22, 40];
      let row = 0;
      const chunk = () => {
        if (my !== job) return;
        const tEnd = performance.now() + 14;
        while (row < R && performance.now() < tEnd) {
          const ci = view.y + (0.5 - row / R) * view.span;
          for (let i = 0; i < R; i++) {
            const cr = view.x + (i / R - 0.5) * view.span;
            let zr = 0, zi = 0, k = 0, zr2 = 0, zi2 = 0;
            const q = (cr - 0.25) * (cr - 0.25) + ci * ci;
            if (q * (q + (cr - 0.25)) <= 0.25 * ci * ci || (cr + 1) * (cr + 1) + ci * ci <= 0.0625) k = maxIt;
            else while (k < maxIt && zr2 + zi2 <= 256) { zi = 2 * zr * zi + ci; zr = zr2 - zi2 + cr; zr2 = zr * zr; zi2 = zi * zi; k++; }
            const o = i * 4;
            if (k >= maxIt) { img.data[o] = inside[0]; img.data[o + 1] = inside[1]; img.data[o + 2] = inside[2]; }
            else { const nu = k + 1 - Math.log2(Math.log2(zr2 + zi2) / 2); const [r2, g2, b2] = pal(nu); img.data[o] = r2; img.data[o + 1] = g2; img.data[o + 2] = b2; }
            img.data[o + 3] = 255;
          }
          ctx.putImageData(img, 0, row); row++;
        }
        if (row < R) raf = requestAnimationFrame(chunk);
      };
      chunk();
    }
    cv.addEventListener('click', e => {
      const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      view = { x: view.x + (u - 0.5) * view.span, y: view.y + (0.5 - v) * view.span, span: view.span / 3 };
      render();
    });
    $('#mb-out', body).addEventListener('click', () => { view.span = Math.min(4, view.span * 3); render(); });
    $('#mb-reset', body).addEventListener('click', () => { view = { x: -0.6, y: 0, span: 3.2 }; render(); });
    $('#mb-p3go', body).addEventListener('click', () => { view = { x: -1.754, y: 0, span: 0.06 }; render(); });
    render();
    return () => { job++; cancelAnimationFrame(raf); };
  }, { wide: true });
}

/* 8 · Konsol bulmacası */
function consolePuzzle() {
  try {
    console.log('%cx-LAB · Konsol bulmacası / Console puzzle', 'font:700 15px "Space Grotesk",sans-serif;color:#3ee6ff;background:#05090f;padding:6px 10px;border-radius:6px');
    console.log('%c  3x − 7 = 20', 'font:italic 20px Georgia,serif;color:#ff4fd8');
    console.log('Çözdüysen yaz / Solved it? Type:   x(cevap)   →  örn./e.g. x(4)');
  } catch (e) { /* konsol yok */ }
}
window.x = function (v) {
  if (Number(v) === 9) {
    markFound('console');
    console.log('%c✓ x = 9 · doğru / correct ∎', 'font:600 14px monospace;color:#3df58f');
    return '∎';
  }
  console.log('%c✗ tekrar dene / try again: 3x − 7 = 20', 'color:#ff5d6c');
  return '…';
};

/* π amblemi: 3 tık, duraklama, 14 tık */
(() => {
  const em = $('#emblem');
  let burst = 0, prev = 0, lastT = 0;
  em.addEventListener('click', () => {
    const now = performance.now();
    if (now - lastT > 650) { prev = burst; burst = 0; }
    burst++; lastT = now;
    em.classList.remove('tick'); void em.offsetWidth; em.classList.add('tick');
    if (prev === 3 && burst === 14) { burst = 0; prev = 0; pieGame(); }
  });
})();

/* Konami kodu + Esc */
(() => {
  const K = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let buf = [];
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closePanel(); return; }
    if (!e.key || e.key.length > 12) return;
    buf.push(e.key.toLowerCase()); buf = buf.slice(-K.length);
    if (buf.join() === K.join()) { buf = []; formulaRain(); }
  });
})();

/* panel ▶ Dene işlevleri */
Object.assign(TRY, {
  konami: formulaRain,
  pie: pieGame,
  piday: () => setPiDay(!document.documentElement.classList.contains('piday')),
  notfound: () => {
    if (location.protocol === 'file:') { toast(t('toast404'), 4200); return; }
    location.href = store.get('base', './') + 'olmayan-sayfa-' + Date.now().toString(36);
  },
  console: () => { consolePuzzle(); toast(t('toastConsole'), 4500); },
  lostx: () => {
    const b = $('#lost-x');
    b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    setTimeout(() => b.classList.remove('pulse'), 3300);
  }
});
if (!TRY.divzero) TRY.divzero = () => runTerminal('1/0');

/* ===== 99-init.js ===== */
/* ------------------------------------------------------------ başlatma */
(() => {
  // tema ve dil düğmeleri
  $('#theme-btn').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
  $$('.seg-btn').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  // keşif paneli
  $('#chip').addEventListener('click', openPanel);
  $('#key-link').addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', '#cevaplar'); openPanel(); });
  const checkHash = () => { if (/^#(cevaplar|answers)$/.test(location.hash)) openPanel(); };
  window.addEventListener('hashchange', checkHash);

  // kaydırma ilerlemesi ve etkin bölüm
  const bar = $('#scroll-bar');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window) {
    const links = new Map($$('#nav a').map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); const a = links.get(e.target.id); if (a) a.classList.add('on'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  genIndexIcons();
  $$('input[type=range]').forEach(fillRange);
  applyI18n();
  updateProgress();
  checkHash();

  // Pi Günü
  const d = new Date();
  if (d.getMonth() === 2 && d.getDate() === 14) setPiDay(true);

  // konsol bulmacası ve 404 için ana adres
  consolePuzzle();
  store.set('base', location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, ''));

  // yazı tipleri yüklenince tuvalleri yeniden çiz
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { refreshColors(); });
  // KaTeX geç yüklenirse formülleri yenile
  if (!window.katex) {
    let tries = 0;
    const iv = setInterval(() => { tries++; if (window.katex) { clearInterval(iv); applyI18n(); } else if (tries > 20) clearInterval(iv); }, 500);
  }
})();
})();
