/* Page turning, project pages, the falling petals and the assistant.
   Content lives in data.js and the charts in viz.js. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tgt = e => e.target instanceof Element ? e.target : document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
$('#yr').textContent = new Date().getFullYear();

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

function go(i, how = 'user') {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  const was = cur; cur = i;
  pages.forEach((p, j) => {
    p.classList.toggle('on', j === i);
    p.classList.toggle('before', j < i);
    p.classList.toggle('after', j > i);
    p.inert = j !== i;
  });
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
  }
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
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { if (dock.classList.contains('open')) closeDock(); closeMenu(); return; }
  const t = tgt(e);
  if (t.closest('input, textarea, select, [role="tablist"], .dock')) return;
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
  if (e.ctrlKey || tgt(e).closest('.dock, .nav.open')) return;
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
function countUp() {
  $$('.fig b').forEach((b, k) => {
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
}

/* Experience */
const XP = [
  {title: 'Research Intern', meta: 'Aug 2026 to now', org: 'Machine Learning and Quantum Materials, George Mason University', when: 'Aug 2026 to Present',
   ctx: "NSF-funded project in Prof. Andre Clayborne's group building ML that cuts how many expensive simulation runs a study needs.",
   pts: ['Built an active learning loop that reached baseline target recall with <b>45% fewer</b> expensive simulation runs (1,090 vs 1,990), across 48 paired experiments on a 3,000-sample pool.',
     'Built the data pipeline that filters <b>2,409,270</b> raw records down to <b>8,657</b> validated rows (99.6% removed), with validation checks at every stage.',
     'Traced corrupted labels to an output-parsing bug, fixed it and reran all 48 experiments as SLURM jobs.',
     'Automated the cluster job workflow, writing the spec and tests first. Wrote the first-author ChemRxiv preprint.']},
  {title: 'Software Development Engineer Intern', meta: 'Aug 2025 to May 2026', org: 'George Mason University, Mason Capital', when: 'Aug 2025 to May 2026',
   ctx: "GMU's capital planning office, which tracks building and spending decisions across four campuses.",
   pts: ['Led development of a <b>four-campus spending analytics application</b> in React and TypeScript, backed by Python and Java services over SQL.',
     'Deployed and ran the services on <b>AWS EC2</b> and owned the change-review workflow with peer code review.',
     'Worked in short iterations with non-technical departments, turning their requests into features they used.']},
  {title: 'Web Development and Applied ML', meta: '2022 to 2024', org: 'Looma AI', when: '2022 to 2024',
   ctx: 'Built web applications and ML features for client businesses.',
   pts: ['Built client web applications in Python, Java, JavaScript/TypeScript and SQL, with model predictions wired into their workflows.',
     'Debugged integration defects between user inputs and model outputs.']}
];
tabList($('#xpTabs'), $('#xpLeaf'), XP, x =>
  `<article class="xp"><h3>${esc(x.title)}</h3><p class="org">${esc(x.org)}</p><p class="when">${esc(x.when)}</p>` +
  `<p class="ctx">${esc(x.ctx)}</p><ul class="pts">${x.pts.map(p => `<li>${p}</li>`).join('')}</ul></article>`, 'xp');

/* Projects */
const pjTabs = $('#pjTabs'), pjLeaf = $('#pjLeaf');
const isExt = u => /^https?:/.test(u);
function projectHtml(p) {
  const v = typeof VIZ !== 'undefined' && VIZ[p.ask] ? VIZ[p.ask]() : '';
  const link = p.link ? `<a class="btn pri" href="${p.link[0]}"${isExt(p.link[0]) ? ' target="_blank" rel="noopener"' : ''}>${esc(p.link[1])}</a>` : '';
  return `<article class="pj"><div><h3>${esc(p.t)}</h3><p class="when">${esc(p.y)}</p>` +
    `<div class="metric"><b>${esc(p.m[0])}</b><span>${esc(p.m[1])}</span></div>` +
    `<p>${esc(p.d)}</p><ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` +
    `<div class="acts">${link}<button class="askb" data-ask="${esc(p.ask)}"><span class="hanko" aria-hidden="true">問</span>Ask my AI about this</button></div></div>` +
    (v ? `<figure class="viz">${v}<figcaption>Drawn from the project's own results</figcaption></figure>` : '') + '</article>';
}
function reposHtml() {
  return `<p class="lede">Earlier builds and from-scratch implementations.</p><div class="repos">` +
    M.map(([t, d, r]) => r
      ? `<a class="repo" href="${GH + r}" target="_blank" rel="noopener"><b>${esc(t)}</b><span>${esc(d)}</span><small>View repo</small></a>`
      : `<div class="repo"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('') + '</div>';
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
  const list = P.filter(p => f === 'all' || p.f.split(' ').includes(f))
    .map(p => Object.assign({title: p.t, meta: `${p.y} · ${p.m[0]}`}, p));
  tabList(pjTabs, pjLeaf, list, projectHtml, 'pj');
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
  `<section class="sk"><h3><span>${pad(i + 1)}</span>${esc(h)}</h3><ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');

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
const LABEL = {intro:'30-second summary',roles:'Which roles?',research:'Current role',active:'Biggest result',pipeline:'Data pipeline',debug:'A hard bug',mason:'Mason Capital internship',looma:'Looma AI',xp:'Work history',projects:'What has Sujith built?',binpack:'3D bin packing',pickplace:'Robot pick and place',grasp:'Grasp detection',queue:'The C++ job queue',kv:'Raft key-value store',infer:'Inference service',ranking:'Ranking system',abtest:'A/B test analysis',gnn:'GNN project',scilens:'SciLens',genai:'LLM experience',pubs:'Publications',education:'Education',skills:'Tech stack',languages:'Languages',cloud:'Cloud and DevOps',ds:'Data science work',dsa:'LeetCode',team:'Teamwork',testing:'Testing',fit:'Why hire Sujith?',contact:'How to reach Sujith',bot:'How do you work?'};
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

/* Falling petals, kept few and slow */
const cv = $('#petals'), cx = cv.getContext && cv.getContext('2d');
if (cx && !reduce) {
  let W = 0, H = 0, dpr = 1, raf = 0;
  const count = () => innerWidth < 640 ? 7 : 13;
  const make = (top) => ({x: Math.random() * W, y: top ? -20 - Math.random() * H * .3 : Math.random() * H,
    s: 5 + Math.random() * 6, vy: .25 + Math.random() * .45, vx: .15 + Math.random() * .35,
    a: Math.random() * 6.28, va: (Math.random() - .5) * .02, ph: Math.random() * 6.28, f: Math.random() * .3 + .55});
  let ps = [];
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ps = Array.from({length: count()}, () => make(false));
  };
  const petal = p => {
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(1, .55 + .45 * Math.abs(Math.sin(p.ph)));
    cx.beginPath(); cx.moveTo(0, -p.s);
    cx.bezierCurveTo(p.s * .9, -p.s * .6, p.s * .7, p.s * .7, 0, p.s);
    cx.bezierCurveTo(-p.s * .7, p.s * .7, -p.s * .9, -p.s * .6, -p.s * .15, -p.s * .8);
    cx.lineTo(0, -p.s * .55); cx.closePath();
    cx.fillStyle = `rgba(236,168,186,${p.f})`; cx.fill(); cx.restore();
  };
  const frame = () => {
    cx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.ph += .02; p.y += p.vy; p.x += p.vx + Math.sin(p.ph) * .35; p.a += p.va;
      if (p.y > H + 20 || p.x > W + 20) Object.assign(p, make(true), {x: Math.random() * W * .8 - W * .1});
      petal(p);
    }
    raf = requestAnimationFrame(frame);
  };
  size(); frame();
  addEventListener('resize', () => { cancelAnimationFrame(raf); size(); frame(); });
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) frame(); });
}

/* Start on the page named in the address, or the home page */
go(fromHash(), 'load');
if (!reduce) setTimeout(() => {
  if (log.children.length === 1 && inHome() && pages[cur].id === 'home') ask(QFOR.intro, 'intro');
}, 1800);
})();
