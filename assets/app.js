/* Opening, page turning, command menu, theme, project pages and the assistant.
   Content lives in data.js and the charts in viz.js. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tgt = e => e.target instanceof Element ? e.target : document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const swift = 'cubic-bezier(.7,0,.2,1)';
const canAnimate = !reduce && typeof Element.prototype.animate === 'function';
$('#yr').textContent = new Date().getFullYear();
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
if (isMac) $$('.mod').forEach(k => { k.textContent = '\u2318'; });

/* Theme: dark by default, light on request, remembered between visits */
const themeBtn = $('#theme'), themeMeta = document.querySelector('meta[name="theme-color"]');
const theme = () => root.dataset.theme === 'light' ? 'light' : 'dark';
function paintTheme() {
  const t = theme();
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  if (themeMeta) themeMeta.content = t === 'light' ? '#ece8e0' : '#0a0b0f';
}
function setTheme(t, from) {
  const apply = () => {
    if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ }
    paintTheme();
    if (typeof INK !== 'undefined' && INK) INK.colors();
    if (typeof PX !== 'undefined' && PX) PX.colors();
  };
  if (document.startViewTransition && !reduce) {
    const r = (from || themeBtn).getBoundingClientRect();
    root.style.setProperty('--tx', (r.left + r.width / 2) + 'px');
    root.style.setProperty('--ty', (r.top + r.height / 2) + 'px');
    document.startViewTransition(apply);
  } else apply();
}
const toggleTheme = from => setTheme(theme() === 'light' ? 'dark' : 'light', from);
themeBtn.addEventListener('click', () => toggleTheme(themeBtn));
paintTheme();

/* Landscape: load the drawing inline so it takes the theme's colors */
const art = $('#art');
if (window.fetch) fetch(art.querySelector('img').getAttribute('src'))
  .then(r => r.ok ? r.text() : Promise.reject(r.status))
  .then(t => { if (/^\s*<svg[\s>]/.test(t)) art.innerHTML = t; })
  .catch(() => { /* the image stays as it is */ });
if (!reduce && matchMedia('(pointer: fine)').matches) {
  let tx = 0, ty = 0, queued = false;
  addEventListener('pointermove', e => {
    tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1;
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; root.style.setProperty('--mx', tx.toFixed(3)); root.style.setProperty('--my', ty.toFixed(3)); });
  }, {passive: true});
}

/* Spotlight that follows the pointer across cards */
document.addEventListener('pointermove', e => {
  const c = e.target instanceof Element && e.target.closest('.spot');
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--sx', (e.clientX - r.left) + 'px');
  c.style.setProperty('--sy', (e.clientY - r.top) + 'px');
}, {passive: true});

/* Toast and copy */
const toastEl = $('#toast'); let toastT;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
}
function copy(text, msg) {
  const done = () => toast(msg || 'Copied');
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => fallback());
  else fallback();
  function fallback() {
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast(text); }
    t.remove();
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]');
  if (b) copy(b.dataset.copy, 'Email address copied');
});


/* Home hero: a live ink field drawn by a fragment shader. Domain warped
   noise gives the flowing ink, its level lines read like a loss landscape,
   and the cursor stirs it. Falls back to the still landscape without WebGL. */
const INK = (() => {
  const cv = $('#ink');
  if (reduce || !cv) return null;
  let gl = null;
  try { gl = cv.getContext('webgl', {premultipliedAlpha: true, antialias: false, alpha: true}); } catch (e) { gl = null; }
  if (!gl) return null;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision mediump float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float E;uniform float O;
uniform vec3 A;uniform vec3 B;uniform vec3 C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;
 vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
 vec2 m=(M-.5*R)/R.y;
 vec2 dm=p-m;float d=length(dm);
 float sw=exp(-d*d*5.)*(.45+E*1.6);
 float s=sin(sw),c=cos(sw);
 p=m+mat2(c,-s,s,c)*dm;
 float t=T*.045;
 vec2 q=vec2(fbm(p*1.35+vec2(0.,t)),fbm(p*1.35+vec2(5.2,1.3)-t));
 vec2 r=vec2(fbm(p*1.35+3.4*q+vec2(1.7,9.2)+.8*t),fbm(p*1.35+3.4*q+vec2(8.3,2.8)-.6*t));
 float f=fbm(p*1.35+3.*r);
 float ink=smoothstep(.32,.95,f);
 float band=smoothstep(.34,.72,f);
 float ln=(1.-smoothstep(0.,.06,abs(fract(f*15.)-.5)))*band;
 vec3 col=mix(A,B,ink*.32);
 col=mix(col,B,ln*.42);
 float g=clamp(smoothstep(.56,.86,r.x)*exp(-d*1.7)*(.3+E*1.2),0.,1.);
 col=mix(col,C,g*.85);
 float a=.16+.52*ink+ln*.3+g*.55;
 a*=smoothstep(.0,.42,uv.y)*O;
 gl_FragColor=vec4(col*a,a);
}`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['R', 'T', 'M', 'E', 'O', 'A', 'B', 'C'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
  let k = .5, raf = 0, on = false, t0 = performance.now(), mx = innerWidth * .7, my = innerHeight * .4, sx = mx, sy = my, energy = 0;
  const hex = v => { v = v.trim().replace('#', ''); if (v.length === 3) v = [...v].map(c => c + c).join(''); const n = parseInt(v, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  function colors() {
    const cs = getComputedStyle(root);
    gl.uniform3fv(U.A, hex(cs.getPropertyValue('--s2') || '#232E4A'));
    gl.uniform3fv(U.B, hex(cs.getPropertyValue('--ink') || '#EDE9E1'));
    gl.uniform3fv(U.C, hex(cs.getPropertyValue('--shu') || '#E5533C'));
    gl.uniform1f(U.O, theme() === 'light' ? .5 : 1);
  }
  function size() {
    k = Math.min(devicePixelRatio || 1, 2) * (innerWidth > 1400 ? .42 : .5);
    cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k);
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height);
  }
  function frame(now) {
    sx += (mx - sx) * .08; sy += (my - sy) * .08; energy *= .96;
    gl.uniform1f(U.T, (now - t0) / 1000);
    gl.uniform2f(U.M, sx * k, (innerHeight - sy) * k);
    gl.uniform1f(U.E, Math.min(energy, 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = on && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  addEventListener('pointermove', e => {
    const dx = e.clientX - mx, dy = e.clientY - my;
    energy = Math.min(1.4, energy + Math.hypot(dx, dy) / 900);
    mx = e.clientX; my = e.clientY;
  }, {passive: true});
  addEventListener('resize', () => { size(); if (!raf) frame(performance.now()); });
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  size(); colors(); cv.classList.add('live');
  return {
    start() { if (on) return; on = true; raf = requestAnimationFrame(frame); },
    stop() { on = false; },
    colors() { colors(); if (!on) frame(performance.now()); }
  };
})();

/* The name as particles: sampled from the real heading's glyphs, they fly in,
   settle into the letters and part around the cursor. The heading stays in
   the page for screen readers and search; only its paint is handed over. */
const PX = (() => {
  const cv = $('#px'), h1 = $('#h-home');
  const fail = () => { root.classList.remove('px-wait'); return null; };
  if (reduce || !cv || !cv.getContext) return fail();
  const cx = cv.getContext('2d');
  if (!cx) return fail();
  let W = 0, H = 0, dpr = 1, ps = [], raf = 0, base = null, ready = false, step = 3, sz = 2.6;
  let mx = -1e4, my = -1e4, calm = 0, pal = [];
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function palette() {
    const cs = getComputedStyle(root);
    pal = [cs.getPropertyValue('--ink').trim() || '#EDE9E1', cs.getPropertyValue('--shu').trim() || '#E5533C'];
  }
  function sample() {
    const r = h1.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cs = getComputedStyle(h1), fsz = parseFloat(cs.fontSize);
    step = Math.max(2, Math.round(fsz / 26)); sz = step * .86;
    const oc = document.createElement('canvas');
    oc.width = Math.ceil(r.width); oc.height = Math.ceil(r.height);
    const o = oc.getContext('2d');
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    o.textBaseline = 'alphabetic';
    const lines = [...h1.querySelectorAll('.ln')];
    const pts = [];
    lines.forEach((l, li) => {
      const lr = l.getBoundingClientRect(), txt = l.textContent;
      const m = o.measureText(txt);
      const asc = m.fontBoundingBoxAscent || fsz * .88, desc = m.fontBoundingBoxDescent || fsz * .25;
      const y = lr.top - r.top + (lr.height - (asc + desc)) / 2 + asc;
      o.clearRect(0, 0, oc.width, oc.height);
      o.fillStyle = '#000'; o.fillText(txt, lr.left - r.left, y);
      const d = o.getImageData(0, 0, oc.width, oc.height).data;
      const y0 = Math.max(0, Math.floor(lr.top - r.top - fsz * .1)), y1 = Math.min(oc.height, Math.ceil(lr.bottom - r.top + fsz * .25));
      for (let yy = y0; yy < y1; yy += step) for (let xx = 0; xx < oc.width; xx += step) {
        if (d[(yy * oc.width + xx) * 4 + 3] > 120) pts.push([r.left + xx, r.top + yy, li]);
      }
    });
    if (!pts.length) return false;
    base = {x: r.left, y: r.top, w: r.width};
    const old = ps;
    ps = pts.map((q, i) => {
      const p = old[i] || {x: q[0], y: q[1], vx: 0, vy: 0, t: 0};
      p.hx = q[0]; p.hy = q[1]; p.li = q[2]; return p;
    });
    return true;
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    for (let c = 0; c < pal.length; c++) {
      cx.fillStyle = pal[c];
      for (let i = 0; i < ps.length; i++) { const p = ps[i]; if (p.li === c) cx.fillRect(p.x, p.y, sz, sz); }
    }
  }
  function frame(now) {
    const r = h1.getBoundingClientRect();
    const ox = r.left - base.x, oy = r.top - base.y;
    const R = Math.max(70, base.w * .12), R2 = R * R;
    let moving = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (now < p.t) continue;
      const tx = p.hx + ox, ty = p.hy + oy;
      p.vx += (tx - p.x) * .075; p.vy += (ty - p.y) * .075;
      const ex = p.x - mx, ey = p.y - my, d2 = ex * ex + ey * ey;
      if (d2 < R2) { const dd = Math.sqrt(d2) || 1, f = (1 - d2 / R2) * 4.2; p.vx += ex / dd * f; p.vy += ey / dd * f; }
      p.vx *= .8; p.vy *= .8; p.x += p.vx; p.y += p.vy;
      if (Math.abs(p.vx) + Math.abs(p.vy) > .05 || Math.abs(tx - p.x) + Math.abs(ty - p.y) > .5) moving++;
    }
    draw();
    calm = moving ? 0 : calm + 1;
    raf = calm < 20 && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { calm = 0; if (!raf && ready) raf = requestAnimationFrame(frame); };
  function assemble(from) {
    if (!ready) return;
    const now = performance.now(), cxm = innerWidth / 2, cym = innerHeight / 2;
    ps.forEach(p => {
      if (from === 'burst') { const a = Math.random() * 6.283, rr = Math.random() * 60; p.x = cxm + Math.cos(a) * rr; p.y = cym + Math.sin(a) * rr; }
      else { p.x = Math.random() * innerWidth; p.y = Math.random() * innerHeight; }
      p.vx = p.vy = 0;
      p.t = now + ((p.hx - base.x) / base.w) * 520 + Math.random() * 260;
    });
    draw(); wake();
  }
  function scatter() {
    if (!ready) return;
    ps.forEach(p => { const a = Math.random() * 6.283, v = 8 + Math.random() * 16; p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v - 4; });
    wake();
  }
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (!ready || !base) return;
    const r = h1.getBoundingClientRect();
    if (mx > r.left - 140 && mx < r.right + 140 && my > r.top - 140 && my < r.bottom + 140) wake();
  }, {passive: true});
  addEventListener('mouseout', e => { if (!e.relatedTarget) { mx = my = -1e4; wake(); } });
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (sample()) { ps.forEach(p => { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; p.t = 0; }); draw(); } }, 160); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  size(); palette();
  const go1 = () => {
    if (ready) return;
    if (!sample()) { fail(); return; }
    ready = true; h1.classList.add('px-on'); root.classList.remove('px-wait'); cv.classList.add('live');
    ps.forEach(p => { p.x = p.hx; p.y = p.hy; });
    if (PX_q) { assemble(PX_q); PX_q = null; } else draw();
  };
  let PX_q = null;
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))]).then(() => requestAnimationFrame(go1));
  return {
    assemble(from) { if (ready) assemble(from); else PX_q = from; },
    scatter,
    colors() { palette(); if (ready) draw(); },
    refresh() { if (ready && sample()) { ps.forEach(p => { p.x = p.hx; p.y = p.hy; }); draw(); } }
  };
})();

/* Buttons that lean toward the pointer */
if (!reduce && matchMedia('(pointer: fine)').matches) $$('.mag').forEach(b => {
  const inner = b.querySelector('span');
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    b.style.transform = `translate(${x * .22}px,${y * .3}px)`;
    if (inner) inner.style.transform = `translate(${x * .1}px,${y * .12}px)`;
  });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; if (inner) inner.style.transform = ''; });
});

function heroIn(from) {
  if (INK) INK.start();
  if (PX) PX.assemble(from || 'scatter');
  countIn($$('.proof b'));
  if (!reduce) $$('#home .roles .sc').forEach((el, k) => setTimeout(() => scramble(el), 350 + k * 160));
}
function heroOut() {
  if (INK) setTimeout(() => { if (!pages[cur] || pages[cur].id !== 'home') INK.stop(); }, 900);
  if (PX) PX.scatter();
}

/* Pages */
const pages = $$('.page');
const N = pages.length;
let cur = -1;

pages.forEach(p => {
  const k = document.createElement('span');
  k.className = 'kanji'; k.setAttribute('aria-hidden', 'true');
  k.innerHTML = `<b>${p.dataset.kanji}</b><i>${p.dataset.label}</i>`;
  p.querySelector('.sheet').prepend(k);
});

const dots = $('#dots');
dots.innerHTML = pages.map((p, i) =>
  `<button data-i="${i}" aria-label="Go to ${esc(p.dataset.label)}"></button>`).join('');

const prev = $('#prev'), next = $('#next');
const label = i => pages[i] ? pages[i].dataset.label : '';
const pad = n => String(n).padStart(2, '0');
const entered = new Set();
const wipe = $('#wipe');
let running = [];

/* blocks that rise in one after another when a page opens */
const RISE = '.ph, .lede, .fig, .split, .skills, .sk, .ed, .pub, .sub-h, .aside, .who, .roles, .proof, .term, .cta, .mini, .hint, .chat-home, .contact > *';
pages.forEach(p => p.querySelectorAll(RISE).forEach((el, k) => { el.classList.add('rise'); el.style.setProperty('--i', k); }));
function riseIn(page) {
  if (reduce) return;
  page.querySelectorAll('.sk, .repo').forEach((el, k) => el.style.setProperty('--i', k + 2));
  page.classList.remove('in'); void page.offsetWidth; page.classList.add('in');
  clearTimeout(page._rise); page._rise = setTimeout(() => page.classList.remove('in'), 2400);
}

/* headings settle out of a scramble of half width katakana */
const GLYPHS = '\uFF71\uFF72\uFF73\uFF74\uFF75\uFF76\uFF77\uFF78\uFF79\uFF7A\uFF7B\uFF7C\uFF7D\uFF7E\uFF7F01<>/#';
function scramble(el) {
  if (!el || reduce) return;
  const text = el.dataset.text || (el.dataset.text = el.textContent);
  el.setAttribute('aria-label', text);
  const t0 = performance.now(), dur = 620;
  cancelAnimationFrame(el._raf);
  const step = t => {
    const k = Math.min((t - t0) / dur, 1), fixed = Math.floor(k * text.length);
    let out = '';
    for (let j = 0; j < text.length; j++) {
      const c = text[j];
      out += j < fixed || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (k < 1) el._raf = requestAnimationFrame(step); else el.textContent = text;
  };
  el._raf = requestAnimationFrame(step);
}

function turn(from, to, dir) {
  running.forEach(a => { try { a.finish(); } catch (e) { /* already done */ } });
  running = [];
  if (!canAnimate || !from) return;
  from.classList.add('leaving');
  const out = from.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: `translateX(${-dir * 3}%) scale(.985)`}],
    {duration: 520, easing: swift});
  out.onfinish = out.oncancel = () => from.classList.remove('leaving');
  const reveal = to.animate([{clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0 0 0)'}],
    {duration: 760, easing: swift});
  const W = innerWidth, a = dir > 0 ? W : 0, b = dir > 0 ? 0 : W;
  const line = wipe.animate([
    {transform: `translateX(${a}px)`, opacity: 1},
    {transform: `translateX(${a + (b - a) * .85}px)`, opacity: 1, offset: .85},
    {transform: `translateX(${b}px)`, opacity: 0}], {duration: 760, easing: swift});
  running = [out, reveal, line];
}

function go(i, how = 'user') {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  const was = cur; cur = i;
  pages.forEach((p, j) => {
    p.classList.toggle('on', j === i);
    p.inert = j !== i;
  });
  if (how !== 'load') turn(pages[was], pages[i], i > was ? 1 : -1);
  const id = pages[i].id;
  $$('#nav a').forEach(a => a.dataset.go === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $$('#dots button').forEach((b, j) => j === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  prev.disabled = i === 0; next.disabled = i === N - 1;
  $('#prevL').textContent = label(i - 1); $('#nextL').textContent = label(i + 1);
  prev.setAttribute('aria-label', i ? 'Previous page: ' + label(i - 1) : 'Previous page');
  next.setAttribute('aria-label', i < N - 1 ? 'Next page: ' + label(i + 1) : 'Next page');
  $('#count').textContent = `${pad(i + 1)} / ${pad(N)}  ${label(i)}`;
  root.style.setProperty('--p', (i / (N - 1)).toFixed(4));
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
  if (how !== 'load') {
    const h = pages[i].querySelector('h1, h2');
    if (h) h.focus({preventScroll: true});
    riseIn(pages[i]);
    scramble(pages[i].querySelector('h2'));
  }
  root.classList.toggle('at-home', id === 'home');
  if (was >= 0 && pages[was].id === 'home' && id !== 'home') heroOut();
  if (id === 'home' && how !== 'load') heroIn('scatter');
  onEnter(id, was);
  placeChat();
}

function onEnter(id) {
  if (id === 'results' && !entered.has(id)) countUp();
  if (id === 'projects') playViz();
  entered.add(id);
}

const byId = id => pages.findIndex(p => p.id === id);
const fromHash = () => { const k = byId(location.hash.slice(1)); return k < 0 ? 0 : k; };

document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]');
  if (!a) return;
  const k = byId(a.dataset.go);
  if (k < 0) return;
  e.preventDefault();
  closeMenu();
  go(k);
});
dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
prev.addEventListener('click', () => go(cur - 1));
next.addEventListener('click', () => go(cur + 1));
addEventListener('hashchange', () => go(fromHash()));

const nav = $('#nav'), menu = $('#menu');
const closeMenu = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); };
menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });

/* keys: arrows and page keys turn pages unless you are typing or inside a list */
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); cmdkOpen() ? cmdkClose() : cmdkShow(); return; }
  if (cmdkOpen()) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { if (dock.classList.contains('open')) closeDock(); closeMenu(); return; }
  const t = tgt(e);
  if (t.closest('input, textarea, select, .dock')) return;
  if (e.key === '/' || e.key === '?') { e.preventDefault(); cmdkShow(); return; }
  if (/^[1-7]$/.test(e.key) && +e.key <= N) { e.preventDefault(); go(+e.key - 1); return; }
  if (e.key === 't' || e.key === 'T') { e.preventDefault(); toggleTheme(); return; }
  if (t.closest('[role="tablist"]')) return;
  const fwd = ['ArrowRight', 'PageDown'], back = ['ArrowLeft', 'PageUp'];
  if (fwd.includes(e.key)) { e.preventDefault(); go(cur + 1); }
  else if (back.includes(e.key)) { e.preventDefault(); go(cur - 1); }
  else if (e.key === 'Home' && !t.closest('.sheet')) { e.preventDefault(); go(0); }
  else if (e.key === 'End' && !t.closest('.sheet')) { e.preventDefault(); go(N - 1); }
});

/* can this element (or one of its parents) still scroll in that direction? */
function scrollsFurther(el, dx, dy) {
  for (; el && el !== document.body; el = el.parentElement) {
    const s = getComputedStyle(el);
    if (dy && /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    if (dx && /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) {
      if (dx > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0) return true;
    }
  }
  return false;
}

/* wheel: once the sheet has nothing left to scroll, a firm flick turns the page */
let acc = 0, lockUntil = 0, quiet;
addEventListener('wheel', e => {
  if (e.ctrlKey || cmdkOpen() || tgt(e).closest('.dock, .nav.open, .cmdk')) return;
  const dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0;
  const dx = dy ? 0 : e.deltaX;
  if (scrollsFurther(tgt(e), dx, dy)) { acc = 0; return; }
  const now = performance.now();
  clearTimeout(quiet); quiet = setTimeout(() => { acc = 0; }, 180);
  if (now < lockUntil) return;
  acc += dy || dx;
  if (Math.abs(acc) > 70) { go(cur + (acc > 0 ? 1 : -1), 'wheel'); acc = 0; lockUntil = now + 900; }
}, {passive: true});

/* swipe left and right on touch screens */
let sx = 0, sy = 0, st = 0, sOk = false;
addEventListener('touchstart', e => {
  const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now();
  sOk = e.touches.length === 1 && !tgt(e).closest('[data-noswipe], .dock, input, .vz');
}, {passive: true});
addEventListener('touchend', e => {
  if (!sOk) return;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (performance.now() - st > 700 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
  if (scrollsFurther(tgt(e), -dx, 0)) return;
  go(cur + (dx < 0 ? 1 : -1), 'swipe');
}, {passive: true});

/* Results */
const fmt = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
function countUp() { countIn($$('.fig b')); }
function countIn(list) {
  list.forEach((b, k) => {
    const end = +b.dataset.n, d = +(b.dataset.d || 0), s = b.dataset.s || '';
    if (reduce) { b.textContent = fmt(end, d) + s; return; }
    const t0 = performance.now() + k * 120;
    const step = t => {
      const p = Math.max(0, Math.min((t - t0) / 1300, 1)), v = end * (1 - Math.pow(1 - p, 3));
      b.textContent = fmt(v, d) + s;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* Tab lists */
function tabList(list, leaf, items, render, prefix) {
  let sel = 0;
  list.innerHTML = items.map((it, i) =>
    `<button class="tab" role="tab" id="${prefix}t${i}" aria-controls="${leaf.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">` +
    `<b>${esc(it.title)}</b><small>${esc(it.meta)}</small></button>`).join('');
  const tabs = [...list.children];
  const pick = (i, focus) => {
    sel = (i + tabs.length) % tabs.length;
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === sel); t.tabIndex = j === sel ? 0 : -1; });
    leaf.setAttribute('aria-labelledby', tabs[sel].id);
    leaf.innerHTML = render(items[sel]);
    leaf.style.animation = 'none'; void leaf.offsetWidth; leaf.style.animation = '';
    if (focus) tabs[sel].focus();
    tabs[sel].scrollIntoView({block: 'nearest', inline: 'nearest'});
    if (leaf.id === 'pjLeaf') playViz();
  };
  list.onclick = e => { const t = e.target.closest('.tab'); if (t) pick(tabs.indexOf(t)); };
  list.onkeydown = e => {
    const m = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key];
    if (m) { e.preventDefault(); pick(sel + m, true); }
    else if (e.key === 'Home') { e.preventDefault(); pick(0, true); }
    else if (e.key === 'End') { e.preventDefault(); pick(tabs.length - 1, true); }
  };
  pick(0);
  return pick;
}

/* Experience */
const XP = [
  {title: "Research Intern", meta: "Aug 2026 to now", org: "Machine Learning and Quantum Materials, George Mason University", when: "Aug 2026 to Present",
   ctx: "Prof. Andre Clayborne's group, using ML in place of costly DFT quantum calculations to discover battery organic molecules.",
   pts: ["<b>Published my own research idea</b> on using ML to replace costly DFT quantum calculations run in Gaussian on HPC, for discovering battery organic molecules.",
     "Tested machine learning and deep learning models, including GNNs, to find complex patterns in encoded molecules.",
     "Designed an uncertainty and diversity based active learning loop that picks which molecules need a DFT run, cutting <b>DFT runs by 45%</b> across 48 paired experiments on a 3,000 molecule pool.",
     "Automated the full HPC workflow on Linux and SLURM, covering job runs, result extraction, visualization, pattern recognition and anomaly detection across the molecule pool.",
     "Screened <b>2,409,270 molecules</b> collected from up to date chemistry sources worldwide down to <b>8,657 promising candidates</b>, which were tested in experiments.",
     "Built visualizations of top candidates and anomaly molecules, which have been tested and are now used across different discoveries.",
     "The approach is being used to build a device that detects zinc and other metals, and I am currently writing the software for this device."]},
  {title: "Data Scientist Intern", meta: "Aug 2024 to May 2025", org: "George Mason University", when: "Aug 2024 to May 2025",
   ctx: "Capital spending and funding data across George Mason's four campuses.",
   pts: ["Turned capital spending data across all four campuses into expenditure and funding insights in SQL and Python, and my insights now guide the university's building and planning decisions.",
     "Led development of my <b>four-campus spending analytics application</b> with a React and TypeScript front end and Python and Java services over SQL, used by departments to review expenditure anomalies.",
     "Deployed and ran my services on <b>AWS EC2</b> and owned the change-review workflow, with validation checks and peer code review on every proposed update.",
     "Built an application that connects all university departments in one place, and a data collection system that gathers data across departments and from students.",
     "Managed the university's websites and led Canvas and Handshake administration, turning the needs of non-technical departments into features in short iterations."]},
  {title: "Robotics Engineer Intern", meta: "Aug 2024 to May 2025", org: "George Mason University", when: "Aug 2024 to May 2025",
   ctx: "The autonomous delivery robot fleet on the Fairfax campus.",
   pts: ["Kept the autonomous delivery robot fleet running across the Fairfax campus, and traveled to other campuses to set up and support robots on site.",
     "Tuned camera, lidar and radar perception so the robots reliably detect people, curbs and obstacles.",
     "Built campus maps and planned delivery routes, handling crosswalks and high traffic paths.",
     "Wrote and tested robot software in <b>C++ and Python on ROS</b>, and owned the software checks so every update was validated by me before it reached the fleet.",
     "Monitored robots live, recovered stuck units and stepped in remotely when needed.",
     "Diagnosed and repaired motors, batteries, sensors and wheels to keep the fleet on the road.",
     "Analyzed delivery logs to find failure spots, and my fixes improved delivery success rates and times."]},
  {title: "Software Engineer and Applied Machine Learning Engineer", meta: "2022 to 2024", org: "Looma AI", when: "2022 to 2024",
   ctx: "Looma AI builds websites, mobile apps, cloud setups and data and AI tools for businesses, healthcare groups and government agencies.",
   pts: ["Built the company's website and its <b>subscription software platform</b>, used by clients across the US, Europe, Australia, Japan, Singapore and India to run and grow their businesses.",
     "Shipped production machine learning and deep learning models end to end inside the platform, customizing models for each client's systems.",
     "Built full stack web applications and REST APIs in Python, Java, JavaScript/TypeScript and SQL, improving them for small and mid-size businesses.",
     "Built recommendation systems and customer behavior models that turned user data into business insights for clients.",
     "Built data pipelines tailored to each client type, capturing clickstream and app events for e-commerce, form and appointment data for healthcare groups, and transaction and service records for government agencies, then moved them through REST APIs and ETL jobs into SQL for model training and analytics.",
     "In 2024, integrated transformer models and fine-tuned private LLMs into the platform for clients.",
     "Set up model monitoring and data quality checks so client ML features stayed accurate in production.",
     "Met with international clients every week to understand their business problems, then brought those needs to our weekly team meetings and shipped software changes to solve them."]}
];
tabList($('#xpTabs'), $('#xpLeaf'), XP, x =>
  `<article class="xp"><h3>${esc(x.title)}</h3><p class="org">${esc(x.org)}</p><p class="when">${esc(x.when)}</p>` +
  `<p class="ctx">${esc(x.ctx)}</p><ul class="pts">${x.pts.map(p => `<li>${p}</li>`).join('')}</ul></article>`, 'xp');

/* Projects */
const pjTabs = $('#pjTabs'), pjLeaf = $('#pjLeaf');
let pjPick = null, pjList = [];
const isExt = u => /^https?:/.test(u);
function projectHtml(p) {
  const v = typeof VIZ !== 'undefined' && VIZ[p.ask] ? VIZ[p.ask]() : '';
  const link = p.link ? `<a class="btn pri" href="${p.link[0]}"${isExt(p.link[0]) ? ' target="_blank" rel="noopener"' : ''}>${esc(p.link[1])}</a>` : '';
  return `<article class="pj"><div><h3>${esc(p.t)}</h3><p class="when">${esc(p.y)}</p>` +
    `<div class="metric"><b>${esc(p.m[0])}</b><span>${esc(p.m[1])}</span></div>` +
    `<p>${esc(p.d)}</p><ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` +
    `<div class="acts">${link}<button class="askb" data-ask="${esc(p.ask)}"><span class="hanko" aria-hidden="true">問</span>Ask my AI about this</button></div></div>` +
    (v ? `<figure class="viz spot">${v}<figcaption>Drawn from the project's own results</figcaption></figure>` : '') + '</article>';
}
function reposHtml() {
  return `<p class="lede">Earlier builds and from-scratch implementations.</p><div class="repos">` +
    M.map(([t, d, r]) => r
      ? `<a class="repo spot" href="${GH + r}" target="_blank" rel="noopener"><b>${esc(t)}</b><span>${esc(d)}</span><small>View repo</small></a>`
      : `<div class="repo spot"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('') + '</div>';
}
function showProjects(f) {
  if (f === 'more') {
    pjTabs.hidden = true; pjTabs.parentElement.style.gridTemplateColumns = 'minmax(0,1fr)';
    pjLeaf.removeAttribute('aria-labelledby'); pjLeaf.setAttribute('aria-label', 'Earlier builds');
    pjLeaf.innerHTML = reposHtml();
    return;
  }
  pjTabs.hidden = false; pjTabs.parentElement.style.gridTemplateColumns = '';
  pjLeaf.removeAttribute('aria-label');
  pjList = P.filter(p => f === 'all' || p.f.split(' ').includes(f))
    .map(p => Object.assign({title: p.t, meta: `${p.y} · ${p.m[0]}`}, p));
  pjPick = tabList(pjTabs, pjLeaf, pjList, projectHtml, 'pj');
}
function openProject(title) {
  const all = $('#filters [data-f="all"]');
  if (all.getAttribute('aria-pressed') !== 'true' || !pjList.some(p => p.t === title)) all.click();
  go(byId('projects'));
  const k = pjList.findIndex(p => p.t === title);
  if (k >= 0 && pjPick) pjPick(k, true);
}
$('#filters').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
  showProjects(b.dataset.f);
});

/* start a chart's drawing once its page is showing */
function playViz() {
  const page = $('#projects');
  if (!page.classList.contains('on')) return;
  const svgs = pjLeaf.querySelectorAll('.vz:not(.play)');
  if (reduce) {
    pjLeaf.querySelectorAll('animateMotion').forEach(a => a.parentElement.remove());
    svgs.forEach(s => s.classList.add('play'));
    return;
  }
  requestAnimationFrame(() => requestAnimationFrame(() => svgs.forEach(s => s.classList.add('play'))));
}
showProjects('all');

/* Skills */
$('#sk').innerHTML = S.map(([h, xs], i) =>
  `<section class="sk spot"><h3><span>${pad(i + 1)}</span>${esc(h)}</h3><ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');

/* Assistant */
const STOP = new Set('a an the is are was were be been am i you your yours me my we our us he she they them his her their it its of to in on at for with and or but if so do does did done have has had can could would should will shall may might what whats which who whom whose how when where there here this that these those tell show give about any some much many more most very please hey just also really like know please pls get got on into from by as than then out up does sujiths sujith venna reddy'.split(' '));
const SYN = {cplusplus:'cpp',golang:'go',ml:'machine',ai:'ai',ms:'masters',mscs:'masters',grad:'graduate',uni:'university',repo:'project',repos:'project',app:'application',k8s:'kubernetes',js:'javascript',ts:'typescript',stats:'statistics',ds:'data',swe:'software',sde:'software',job:'job',internships:'internship',cv:'resume',llms:'llm',gnns:'gnn'};
const norm = s => s.toLowerCase().replace(/c\+\+/g,' cpp ').replace(/\ba\s*\/\s*b\b|\ba\s+b\s+test|\bab\s+test/g,' abtest ').replace(/[^a-z0-9.%\s]/g,' ').replace(/\.(?!\d)/g,' ');
const stem = w => w.length>4 ? w.replace(/(ings|ing|ed|es|s)$/,'') : w;
const toks = s => norm(s).split(/\s+/).filter(Boolean).map(w=>SYN[w]||w).filter(w=>!STOP.has(w));
const idx = KB.map(e => new Set(toks(e.k).map(stem)));
const DF = {}; idx.forEach(set => set.forEach(w => DF[w]=(DF[w]||0)+1));
const WEAK = new Set(['experience','work','worked','project','skill','know','good','use','used','built','build','make','example','detail','details']);
const idf = w => Math.log(1 + KB.length/(DF[w]||KB.length)) * (WEAK.has(w) ? .35 : 1);

const BLOCK = /\b(salary|salaries|pay|paid|compensation|ctc|visa|visas|sponsor|sponsorship|h1b|h-1b|opt|cpt|green card|citizen|citizenship|work authori[sz]ation|authori[sz]ed to work|how old|age|married|religion|religious|gender|race|caste|home address|where (do|does) .*live|where .*(based|located)|location|relocat\w*|notice period|start date|when can .*start|ssn|social security|politic\w*)\b/;
const INTRO = /\b(who is|who's|whos|about (him|sujith|yourself)|introduce|summary|overview)\b/;
const BOT = /\b(your name|are you (a |an )?(bot|ai|human|real|robot|gpt|chatgpt|llm)|who are you|what are you|how do you work|how does this (work|chat|bot|assistant))\b/;
const HELLO = /^(hi|hello|hey|yo|good (morning|afternoon|evening)|hola|namaste)\b/;
const THANKS = /^(thanks|thank you|thx|ty|cool|great|awesome|nice|ok|okay|got it)\b/;

function answer(qRaw){
  const q = qRaw.trim().toLowerCase();
  if (HELLO.test(q) && q.split(/\s+/).length<6) return {a:`<p>Hi! I can tell you about Sujith's experience, projects, skills and publications. What would you like to know?</p>`, s:'', f:['intro','projects','roles']};
  if (THANKS.test(q) && q.split(/\s+/).length<5) return {a:`<p>Happy to help. Anything else about Sujith's work?</p>`, s:'', f:['projects','contact']};
  if (BOT.test(q)) { const e = KB.find(x=>x.id==='bot'); return {a:e.a, s:e.s, f:e.f}; }
  if (BLOCK.test(q)) return {a:`<p>That isn't something I have in the facts I answer from, so I won't guess. Sujith can answer it directly at <a href="mailto:vennasujithreddy4@gmail.com">vennasujithreddy4@gmail.com</a>.</p>`, s:'Not in the resume', f:['roles','contact']};
  const qt = toks(qRaw).map(stem);
  const intro = () => { const e = KB[0]; return {a:e.a, s:e.s, f:e.f}; };
  if (!qt.length) { if (HELLO.test(q)) return answer('hi'); return /\b(he|him|sujith|you)\b/.test(q) ? intro() : null; }
  if (INTRO.test(q) && qt.length < 2) return intro();
  const sc = KB.map((e,i) => {let v=0; qt.forEach(w => {if (idx[i].has(w)) v+=idf(w);}); return [v,i];}).sort((a,b)=>b[0]-a[0]);
  if (sc[0][0] < 1.15) return null;
  const e = KB[sc[0][1]];
  const f = [...e.f]; if (sc[1][0] > sc[0][0]*0.7 && !f.includes(KB[sc[1][1]].id)) f.unshift(KB[sc[1][1]].id);
  return {a:e.a, s:e.s, f:f.slice(0,3)};
}
const LABEL = {intro:'30-second summary',roles:'Which roles?',research:'Current role',active:'Biggest result',pipeline:'Data pipeline',debug:'A hard bug',mason:'George Mason internships',looma:'Looma AI',xp:'Work history',projects:'What has Sujith built?',binpack:'3D bin packing',pickplace:'Robot pick and place',grasp:'Grasp detection',queue:'The C++ job queue',kv:'Raft key-value store',infer:'Inference service',ranking:'Ranking system',abtest:'A/B test analysis',gnn:'GNN project',scilens:'SciLens',genai:'LLM experience',pubs:'Publications',education:'Education',skills:'Tech stack',languages:'Languages',cloud:'Cloud and DevOps',ds:'Data science work',dsa:'LeetCode',team:'Teamwork',testing:'Testing',fit:'Why hire Sujith?',contact:'How to reach Sujith',bot:'How do you work?'};
const QFOR = {intro:'Give me the 30-second summary',projects:'What has Sujith built?',fit:'Why hire Sujith?'};
const MISS = {a:`<p>I don't have that in the facts I answer from, and I'd rather not guess. Try asking about Sujith's projects, experience, skills or education, or email <a href="mailto:vennasujithreddy4@gmail.com">vennasujithreddy4@gmail.com</a>.</p>`, s:'Not in the resume', f:['intro','projects','skills']};

/* Chat window */
const chat = $('#chat'), home = $('#chatHome'), dock = $('#dock'), fab = $('#fab');
const log = $('#log'), chips = $('#chips'), form = $('#ask'), input = $('#q');
let busy = false;
const scroll = () => { log.scrollTop = log.scrollHeight; };
function add(cls, html) { const el = document.createElement('div'); el.className = 'msg ' + cls; el.innerHTML = html; log.appendChild(el); scroll(); return el; }
function setChips(ids) { chips.innerHTML = ids.map(id => `<button class="chip" data-id="${id}">${esc(LABEL[id] || id)}</button>`).join(''); }
function stream(el, html, done) {
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const words = tmp.textContent.replace(/\s+/g, ' ').trim().split(' ');
  if (reduce) { el.innerHTML = html; done(); return; }
  let i = 0; const line = document.createElement('p'); el.innerHTML = ''; el.appendChild(line);
  const tick = () => {
    i = Math.min(words.length, i + 3); line.textContent = words.slice(0, i).join(' '); scroll();
    if (i < words.length) setTimeout(tick, 28); else { el.innerHTML = html; done(); }
  };
  tick();
}
function ask(text, id) {
  if (busy || !text.trim()) return; busy = true;
  add('me', esc(text.trim()));
  const r = id ? KB.find(e => e.id === id) : (answer(text) || MISS);
  const bot = add('bot', '<span class="typing" aria-label="typing"><i></i><i></i><i></i></span>');
  setTimeout(() => stream(bot, r.a + (r.s ? `<span class="src">Source: ${esc(r.s)}</span>` : ''), () => { busy = false; scroll(); setChips(r.f || []); }), reduce ? 0 : 520);
}
form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const id = b.dataset.id; ask(QFOR[id] || LABEL[id] || id, id); });
add('bot', `<p>Hi, I'm Sujith's AI. Ask me anything about Sujith's experience, projects or skills. I answer only from the resume.</p>`);
setChips(['intro', 'projects', 'fit', 'active', 'queue', 'contact']);

/* On wide screens the chat sits on the home page. Everywhere else it
   waits behind the seal button in the corner. */
const wide = matchMedia('(min-width: 1061px)');
const inHome = () => home.contains(chat);
function placeChat() {
  if (dock.classList.contains('open')) { fab.classList.remove('show'); return; }
  if (wide.matches && pages[cur] && pages[cur].id === 'home') { if (!inHome()) home.appendChild(chat); fab.classList.remove('show'); }
  else { if (!dock.contains(chat)) dock.appendChild(chat); fab.classList.add('show'); }
  chat.classList.add('placed');
}
function openDock(q) {
  if (!dock.contains(chat)) dock.appendChild(chat);
  dock.classList.add('open'); fab.classList.remove('show'); fab.setAttribute('aria-expanded', 'true');
  if (q) ask(q);
  setTimeout(() => input.focus({preventScroll: true}), 60);
}
function closeDock() {
  dock.classList.remove('open'); fab.setAttribute('aria-expanded', 'false');
  placeChat();
  if (fab.classList.contains('show')) fab.focus();
}
fab.addEventListener('click', () => openDock());
$('#close').addEventListener('click', closeDock);
(wide.addEventListener ? wide.addEventListener('change', placeChat) : wide.addListener(placeChat));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ask]'); if (!b) return;
  const q = 'Tell me about the ' + b.dataset.ask;
  if (inHome() && pages[cur].id === 'home') ask(q); else openDock(q);
});

/* Command menu */
const cmdk = $('#cmdk'), cq = $('#cmdkQ'), clist = $('#cmdkList');
const cmdkOpen = () => !cmdk.hidden;
let lastFocus = null, shown = [], sel = 0;
const ACTIONS = [
  {g: 'Actions', t: 'Switch theme', ic: 'T', sub: 'light or dark', run: () => toggleTheme()},
  {g: 'Actions', t: 'Ask my AI a question', ic: '\u554F', sub: 'resume answers', run: () => openDock()},
  {g: 'Actions', t: 'Copy email address', ic: '@', sub: 'vennasujithreddy4@gmail.com', run: () => copy('vennasujithreddy4@gmail.com', 'Email address copied')},
  {g: 'Actions', t: 'Write me an email', ic: '\u2709', run: () => { location.href = 'mailto:vennasujithreddy4@gmail.com'; }},
  {g: 'Actions', t: 'Open GitHub', ic: 'GH', sub: 'Venna-Sujith-Reddy', run: () => open('https://github.com/Venna-Sujith-Reddy', '_blank', 'noopener')},
  {g: 'Actions', t: 'Open LinkedIn', ic: 'in', run: () => open('https://linkedin.com/in/vennasujithreddy', '_blank', 'noopener')},
  {g: 'Actions', t: 'Read the ChemRxiv preprint', ic: 'doi', run: () => open('https://doi.org/10.26434/chemrxiv.15012588/v1', '_blank', 'noopener')},
  {g: 'Actions', t: 'Replay the opening', ic: '\u9053', run: () => playIntro(true)}
];
const ITEMS = [
  ...pages.map((p, i) => ({g: 'Pages', t: p.dataset.label, ic: p.dataset.kanji.charAt(0), sub: 'press ' + (i + 1), run: () => go(i)})),
  ...P.map(p => ({g: 'Projects', t: p.t, ic: '\u4F5C', sub: p.m[0], k: p.tags.join(' ') + ' ' + p.ask, run: () => openProject(p.t)})),
  ...ACTIONS
];
function match(q, text) {
  const l = text.toLowerCase(), i = l.indexOf(q);
  if (i >= 0) return {s: 300 - i - (l.length - q.length) * .1, at: Array.from({length: q.length}, (_, k) => k + i)};
  const at = []; let j = 0;
  for (let k = 0; k < l.length && j < q.length; k++) if (l[k] === q[j]) { at.push(k); j++; }
  return j === q.length ? {s: 150 - (at[at.length - 1] - at[0]), at} : null;
}
function hl(text, at) {
  const set = new Set(at || []);
  return [...text].map((c, k) => set.has(k) ? `<mark>${esc(c)}</mark>` : esc(c)).join('');
}
function cmdkRender() {
  const q = cq.value.trim().toLowerCase();
  shown = q ? ITEMS.map(it => {
    const m = match(q, it.t) || (it.k && match(q, it.k) && {s: 40, at: []});
    return m ? Object.assign({m}, it) : null;
  }).filter(Boolean).sort((a, b) => b.m.s - a.m.s) : ITEMS.map(it => Object.assign({m: null}, it));
  sel = 0;
  if (!shown.length) { clist.innerHTML = '<li class="none" role="presentation">Nothing matches. Try a page, a project or "theme".</li>'; cq.removeAttribute('aria-activedescendant'); return; }
  let g = '', html = '';
  shown.forEach((it, n) => {
    if (!q && it.g !== g) { g = it.g; html += `<li class="grp" role="presentation">${esc(g)}</li>`; }
    const mono = !/[\u3000-\u9fff]/.test(it.ic);
    html += `<li class="it" role="option" id="ck${n}" data-n="${n}" aria-selected="${n === 0}">` +
      `<span class="ic${mono ? ' m' : ''}" aria-hidden="true">${esc(it.ic)}</span><span>${hl(it.t, it.m && it.m.at)}</span>` +
      (it.sub ? `<span class="sub">${esc(it.sub)}</span>` : '') + '</li>';
  });
  clist.innerHTML = html;
  cq.setAttribute('aria-activedescendant', 'ck0');
}
function cmdkSel(n) {
  if (!shown.length) return;
  sel = (n + shown.length) % shown.length;
  clist.querySelectorAll('.it').forEach(li => li.setAttribute('aria-selected', +li.dataset.n === sel));
  const li = $('#ck' + sel); cq.setAttribute('aria-activedescendant', 'ck' + sel);
  if (li) li.scrollIntoView({block: 'nearest'});
}
function cmdkRun(n) {
  const it = shown[n]; if (!it) return;
  cmdkClose(true); it.run();
}
function cmdkShow() {
  if (cmdkOpen()) return;
  lastFocus = document.activeElement; closeMenu();
  cmdk.hidden = false; cq.value = ''; cmdkRender();
  setTimeout(() => cq.focus(), 0);
}
function cmdkClose(quiet) {
  if (!cmdkOpen()) return;
  cmdk.hidden = true;
  if (!quiet && lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true});
}
cq.addEventListener('input', cmdkRender);
cq.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cmdkSel(sel + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkSel(sel - 1); }
  else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); cmdkSel(0); }
  else if (e.key === 'Enter') { e.preventDefault(); cmdkRun(sel); }
  else if (e.key === 'Escape') { e.preventDefault(); cmdkClose(); }
  else if (e.key === 'Tab') e.preventDefault();
});
clist.addEventListener('click', e => { const li = e.target.closest('.it'); if (li) cmdkRun(+li.dataset.n); });
clist.addEventListener('mousemove', e => { const li = e.target.closest('.it'); if (li && +li.dataset.n !== sel) cmdkSel(+li.dataset.n); });
cmdk.addEventListener('click', e => { if (e.target === cmdk) cmdkClose(); });
$('#kbtn').addEventListener('click', cmdkShow);

/* Opening: an ink circle, the name, then the screen parts */
const intro = $('#intro'), ioName = $('#ioName');
let introOn = false, introT = [];
function demo() {
  if (!reduce) setTimeout(() => {
    if (log.children.length === 1 && inHome() && pages[cur].id === 'home') ask(QFOR.intro, 'intro');
  }, 1800);
}
function endIntro() {
  if (!introOn) return;
  introOn = false; introT.forEach(clearTimeout);
  intro.classList.add('out');
  try { sessionStorage.setItem('intro', '1'); } catch (e) { /* private mode */ }
  setTimeout(() => { intro.hidden = true; intro.classList.remove('out'); root.classList.remove('intro-pending'); }, 1050);
  riseIn(pages[cur]);
  if (pages[cur].id === 'home') heroIn('burst');
  scramble(pages[cur].querySelector('h2'));
}
function playIntro(force) {
  if (reduce && !force) return false;
  if (force) ioName.innerHTML = ioName.innerHTML; /* restarts the letter animation on a replay */
  intro.classList.remove('out'); intro.hidden = false; introOn = true;
  introT = [setTimeout(endIntro, 2700)];
  return true;
}
['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, e => {
  if (!introOn) return;
  if (ev === 'keydown' && (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta')) return;
  if (ev === 'keydown' || ev === 'wheel') { e.stopImmediatePropagation(); if (ev === 'keydown') e.preventDefault(); }
  endIntro();
}, {capture: true, passive: ev !== 'keydown'}));

/* Start on the page named in the address, or the home page */
go(fromHash(), 'load');
let seen = '1';
try { seen = sessionStorage.getItem('intro'); } catch (e) { /* private mode */ }
if (!seen && cur === 0 && playIntro(false)) setTimeout(demo, 2700);
else { root.classList.remove('intro-pending'); riseIn(pages[cur]); if (pages[cur].id === 'home') heroIn('scatter'); demo(); }
})();
