/* Small charts and diagrams for each project, drawn as inline SVG.
   Every number comes from the project's own results. Diagrams marked
   "schematic" show how a system is put together, not measured data. */
'use strict';

const VW = 480, VH = 270;
const svg = (body, label) =>
  `<svg class="vz" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${label}">${body}</svg>`;
const txt = (x, y, s, cls = '', anchor = 'start') =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${s}</text>`;
const d = i => `style="transition-delay:${(i * 0.12).toFixed(2)}s"`;

/* horizontal bar with its label above and value at the end */
function hbar(y, label, frac, value, cls, i, x0 = 20, len = 360) {
  const w = Math.max(3, frac * len);
  return txt(x0, y - 7, label) +
    `<rect class="grow ${cls}" x="${x0}" y="${y}" width="${w.toFixed(1)}" height="16" rx="2" ${d(i)}/>` +
    `<text x="${(x0 + w + 8).toFixed(1)}" y="${y + 12.5}" class="val fade" ${d(i + 2)}>${value}</text>`;
}

/* a labelled box for flow diagrams */
const box = (x, y, w, h, label, cls = '', i = 0) =>
  `<g class="fade" ${d(i)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" class="nd ${cls}"/>` +
  label.split('\n').map((l, k, a) => txt(x + w / 2, y + h / 2 + 4 + (k - (a.length - 1) / 2) * 13, l, 'nl', 'middle')).join('') + '</g>';
const arrow = (x1, y1, x2, y2, i = 0, cls = '') =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" pathLength="1" class="draw ar ${cls}" marker-end="url(#ah)" ${d(i)}/>`;
const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
  `<path d="M1 1 L9 5 L1 9" fill="none" stroke="currentColor" stroke-width="1.6"/></marker></defs>`;

/* isometric box for the packing illustration */
function iso(x, y, z, w, dp, h, fill, i) {
  const s = 26, cx = 150, cy = 120, c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
  const P = (a, b, e) => [(cx + (a - b) * c * s).toFixed(1), (cy + (a + b) * sn * s - e * s).toFixed(1)].join(' ');
  const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + dp, z + h), P(x, y + dp, z + h)];
  const left = [P(x, y + dp, z), P(x + w, y + dp, z), P(x + w, y + dp, z + h), P(x, y + dp, z + h)];
  const right = [P(x + w, y, z), P(x + w, y + dp, z), P(x + w, y + dp, z + h), P(x + w, y, z + h)];
  const poly = (pts, o) => `<path d="M${pts.join(' L')} Z" fill="${fill}" fill-opacity="${o}" stroke="#2b2623" stroke-opacity=".55" stroke-width=".8"/>`;
  return `<g class="drop" ${d(i)}>${poly(left, .78)}${poly(right, .62)}${poly(top, 1)}</g>`;
}

const VIZ = {
  'bin packing': () => {
    const B = [[0, 0, 0, 2, 1.5, 1.1, '#e9b7c3'], [2, 0, 0, 2, 1.5, 0.8, '#c9d2df'], [0, 1.5, 0, 1.6, 1.5, 1.4, '#d8c9a8'],
      [1.6, 1.5, 0, 2.4, 1.5, 0.9, '#b9c8bb'], [2, 0, 0.8, 2, 1.5, 0.9, '#f2d3da'], [0, 0, 1.1, 2, 1.5, 0.8, '#aebbd0']];
    const order = B.map((b, k) => [b[0] + b[1] + b[2], k]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
    const carton = (() => {
      const s = 26, cx = 150, cy = 120, c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
      const P = (a, b, e) => `${(cx + (a - b) * c * s).toFixed(1)} ${(cy + (a + b) * sn * s - e * s).toFixed(1)}`;
      return `<path d="M${P(0, 0, 0)} L${P(4, 0, 0)} L${P(4, 3, 0)} L${P(0, 3, 0)} Z M${P(0, 0, 0)} L${P(0, 0, 2.4)} M${P(4, 0, 0)} L${P(4, 0, 2.4)} ` +
        `M${P(4, 3, 0)} L${P(4, 3, 2.4)} M${P(0, 3, 0)} L${P(0, 3, 2.4)} M${P(0, 0, 2.4)} L${P(4, 0, 2.4)} L${P(4, 3, 2.4)} L${P(0, 3, 2.4)} Z" class="wire"/>`;
    })();
    const body = carton + order.map((k, i) => iso(...B[k], i)).join('') +
      txt(300, 60, '123 of 135', 'big fade') + txt(300, 78, 'small orders where the heuristic', 'fade') + txt(300, 92, 'matched the CP-SAT optimum', 'fade') +
      txt(300, 138, '&lt; 0.1 s', 'big fade') + txt(300, 156, 'to pack a 100 item order', 'fade') +
      txt(300, 202, '24 of 180', 'big fade') + txt(300, 220, 'large orders saved a carton', 'fade') + txt(300, 234, 'with the CP-SAT merge step', 'fade') +
      txt(20, 258, 'illustration of a packed carton', 'cap');
    return svg(body, 'Isometric illustration of boxes packed into a carton, with the optimizer results');
  },

  'pick and place': () => {
    const path = 'M95 196 C95 110 150 70 240 70 C330 70 380 120 380 196';
    const body = defs +
      `<path d="M20 206 H460" class="ax"/>` +
      `<g class="fade" ${d(0)}><rect x="70" y="186" width="18" height="20" class="obj"/><rect x="98" y="192" width="16" height="14" class="obj o2"/><path d="M124 206 v-20 h10 v10 h10 v10 Z" class="obj o3"/></g>` +
      `<rect x="232" y="120" width="16" height="86" class="wall"/>` + txt(240, 112, 'wall', 'cap', 'middle') +
      `<path d="M335 176 v30 h90 v-30" class="tray"/>` + txt(380, 228, 'tray', 'cap', 'middle') +
      `<g class="fade" ${d(1)}><rect x="86" y="22" width="26" height="14" rx="2" class="cam"/><path d="M92 36 L62 180 M106 36 L150 180" class="cone"/></g>` +
      txt(120, 32, 'depth camera', 'cap') +
      `<path d="${path}" pathLength="1" class="draw route" ${d(2)}/>` +
      `<circle r="5" class="tool"><animateMotion dur="3.2s" repeatCount="indefinite" path="${path}" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear"/></circle>` +
      txt(240, 56, 'RRT-Connect path over the wall', 'nl', 'middle') +
      txt(20, 250, '180 / 180 placed', 'big2 fade') + txt(185, 250, '0.47 mm', 'big2 fade') + txt(300, 250, '0.08 s', 'big2 fade') +
      txt(20, 264, 'zero collisions, 60 scenes', 'cap') + txt(185, 264, 'median position error', 'cap') + txt(300, 264, 'median planning time', 'cap');
    return svg(body, 'Diagram of the robot moving objects over a wall into a tray, with results: 180 of 180 placed');
  },

  'grasp detection': () => {
    const body = hbar(46, 'first grasp correct on L shaped parts: learned CNN', .95, '95%', 'b-hi', 0) +
      hbar(92, 'PCA baseline', .55, '55%', 'b-base', 1) +
      hbar(160, 'placed in the full robot loop, tight packing: learned CNN', 1, '120 / 120', 'b-hi', 2) +
      hbar(206, 'PCA baseline', 115 / 120, '115 / 120', 'b-base', 3) +
      txt(20, 252, '183K parameters, about 10 ms per depth image on a CPU', 'cap');
    return `<img class="shot" src="projects/grasp-detection/example.png" alt="Grasp predictions drawn on a simulated depth image" loading="lazy" width="1320" height="462">` +
      svg(body, 'Bar chart: learned CNN 95 percent versus PCA baseline 55 percent, and 120 versus 115 of 120 placed');
  },

  'active learning': () => {
    const body = txt(20, 24, 'expensive runs needed to reach baseline target recall', 'nl') +
      hbar(50, 'baseline selection', 1, '1,990', 'b-base', 0, 20, 330) +
      hbar(96, 'my active learning loop', 1090 / 1990, '1,090', 'b-hi', 1, 20, 330) +
      `<text x="420" y="110" class="big fade" text-anchor="end" ${d(3)}>45% fewer</text>` +
      txt(20, 150, 'data pipeline, every stage validated', 'nl') +
      `<path d="M20 162 H460 L330 206 H150 Z" class="fun fade" ${d(4)}/>` +
      txt(240, 186, '2,409,270 raw records', 'nl', 'middle') +
      `<path d="M150 210 H330 L280 244 H200 Z" class="fun2 fade" ${d(5)}/>` +
      txt(240, 231, '8,657 kept', 'nl light', 'middle') +
      txt(20, 264, '48 paired experiments on a 3,000 sample pool', 'cap');
    return svg(body, 'Bar chart: 1,090 runs with active learning versus 1,990 for the baseline, and the data pipeline funnel');
  },

  'job queue': () => {
    const lg = v => (Math.log10(v) - 2) / 4;
    const ticks = [100, 1e3, 1e4, 1e5, 1e6].map((v, k) => `<path d="M${20 + k * 90} 104 v6" class="ax"/>` +
      txt(20 + k * 90, 122, ['100', '1k', '10k', '100k', '1M'][k], 'cap', 'middle')).join('');
    const frames = Array.from({ length: 6 }, (_, k) => {
      const x = 20 + k * 74;
      return `<g class="fade" ${d(k + 2)}><rect x="${x}" y="178" width="68" height="26" class="frame"/>` +
        `<path d="M${x + 14} 178 v26 M${x + 30} 178 v26" class="ax"/>` + txt(x + 7, 195, 'L', 'tiny', 'middle') + txt(x + 22, 195, 'C', 'tiny', 'middle') +
        txt(x + 49, 195, 'job', 'tiny', 'middle') + '</g>';
    }).join('');
    const body = txt(20, 22, 'throughput, jobs per second (log scale)', 'nl') +
      hbar(44, 'fsync after every job', lg(290), 'about 290', 'b-base', 0, 20, 360) +
      hbar(84, 'batch of 1,000 jobs per fsync', lg(182000), 'about 182,000', 'b-hi', 1, 20, 360) +
      `<path d="M20 104 H380" class="ax"/>` + ticks +
      txt(20, 166, 'write ahead log: length, CRC, payload per record', 'nl') + frames +
      txt(20, 232, '100,000 jobs replayed in 185 ms after kill -9', 'big2 fade') +
      txt(20, 252, '28 tests pass under ThreadSanitizer and AddressSanitizer', 'cap');
    return svg(body, 'Log scale bar chart: about 290 jobs per second with an fsync per job, about 182,000 when batching');
  },

  'ranking': () => {
    const sc = v => (v - 0.6) / 0.2;
    const body = defs +
      box(20, 18, 74, 36, 'query', '', 0) + arrow(96, 36, 118, 36, 1) +
      box(120, 18, 100, 36, 'BM25 +\ndense', '', 1) + arrow(222, 36, 244, 36, 2) +
      box(246, 18, 110, 36, 'learned ranker', 'hi', 2) + arrow(358, 36, 380, 36, 3) +
      box(382, 18, 78, 36, 'top 10', '', 3) +
      txt(20, 96, 'nDCG@10 on BEIR SciFact (axis starts at 0.60)', 'nl') +
      hbar(120, 'BM25 baseline', sc(0.689), '0.689', 'b-base', 3, 20, 380) +
      hbar(166, 'hybrid retrieval + learned ranker', sc(0.750), '0.750', 'b-hi', 4, 20, 380) +
      txt(20, 222, 'paired bootstrap CI excludes zero, Wilcoxon p &lt; 0.001', 'cap') +
      txt(20, 240, 'a 1.5B LLM reranker added no significant gain at 37x the latency', 'cap');
    return svg(body, 'Retrieval pipeline diagram and bar chart: nDCG at 10 rises from 0.689 to 0.750');
  },

  'inference service': () => {
    const x = 20 + 0.34 / 0.5 * 360, t = 20 + 0.25 / 0.5 * 360;
    const body = defs +
      box(20, 20, 80, 38, 'request', '', 0) + arrow(102, 39, 126, 39, 1) +
      box(128, 20, 110, 38, 'FastAPI\nvalidation', '', 1) + arrow(240, 39, 264, 39, 2) +
      box(266, 20, 80, 38, 'model', 'hi', 2) + arrow(348, 39, 372, 39, 3) +
      box(374, 20, 86, 38, 'prediction\nlog', '', 3) +
      arrow(306, 60, 306, 84, 4) + box(230, 86, 152, 32, 'Prometheus metrics', '', 4) +
      arrow(406, 60, 406, 130, 5) + box(330, 132, 130, 32, 'drift monitor', 'hi', 5) +
      txt(20, 186, 'simulated input shift: PSI', 'nl') +
      `<path d="M20 208 H380" class="ax"/>` +
      `<rect x="20" y="200" width="360" height="16" class="track"/>` +
      `<rect class="grow b-hi" x="20" y="200" width="${(x - 20).toFixed(1)}" height="16" ${d(5)}/>` +
      `<path d="M${t} 194 v28" class="thr"/>` + txt(t, 236, 'alert at 0.25', 'cap', 'middle') +
      `<text x="${x + 6}" y="213" class="val fade" ${d(7)}>0.34 caught</text>` +
      txt(20, 262, '2.6 ms p50 latency · 100 row batches give 60x the predictions per second', 'cap');
    return svg(body, 'Architecture of the inference service and a drift gauge: PSI 0.34 against a 0.25 alert threshold');
  },

  'a/b test': () => {
    const X = v => 40 + (v + 1.5) / 2 * 400;
    const body = txt(20, 24, 'day 7 retention change, percentage points (95% CI)', 'nl') +
      [-1.5, -1, -0.5, 0, 0.5].map(v => `<path d="M${X(v)} 112 v6" class="ax"/>` + txt(X(v), 134, v.toFixed(1), 'cap', 'middle')).join('') +
      `<path d="M40 112 H440" class="ax"/>` +
      `<path d="M${X(0)} 44 V112" class="zero"/>` + txt(X(0) + 6, 54, 'no effect', 'cap') +
      `<path d="M${X(-1.33)} 80 H${X(-0.31)}" pathLength="1" class="draw ci" ${d(1)}/>` +
      `<path d="M${X(-1.33)} 72 v16 M${X(-0.31)} 72 v16" class="ci fade" ${d(2)}/>` +
      `<circle cx="${X(-0.82)}" cy="80" r="6" class="pt fade" ${d(3)}/>` +
      `<text x="${X(-0.82)}" y="64" class="val fade" text-anchor="middle" ${d(3)}>-0.82</text>` +
      txt(20, 172, '90,189 players', 'big2 fade') + txt(200, 172, '24,660 per arm', 'big2 fade') +
      txt(20, 188, 'sample ratio check first', 'cap') + txt(200, 188, 'needed to detect a 1 pp effect', 'cap') +
      txt(20, 222, 'z test, confirmed by permutation, bootstrap and Bayesian checks', 'cap') +
      txt(20, 246, 'decision memo: keep the original design', 'nl');
    return svg(body, 'Confidence interval plot: day 7 retention change of minus 0.82 points, interval minus 1.33 to minus 0.31');
  },

  'gnn': () => {
    const N = [[240, 34, 'func'], [140, 84, 'decl'], [240, 84, 'if'], [340, 84, 'call'], [90, 140, 'buf'], [190, 140, 'cond'],
      [290, 140, 'memcpy'], [390, 140, 'ret']];
    const E = [[0, 1, 'ast'], [0, 2, 'ast'], [0, 3, 'ast'], [1, 4, 'ast'], [2, 5, 'ast'], [2, 6, 'ast'], [3, 7, 'ast'],
      [1, 2, 'cfg'], [2, 3, 'cfg'], [5, 6, 'cfg'], [6, 7, 'cfg'], [4, 6, 'dfg'], [1, 5, 'dfg']];
    const body = E.map(([a, b, k], i) => `<path d="M${N[a][0]} ${N[a][1]} L${N[b][0]} ${N[b][1]}" pathLength="1" class="draw e-${k}" ${d(i * 0.4)}/>`).join('') +
      N.map(([x, y, l], i) => `<g class="fade" ${d(i * 0.5)}><circle cx="${x}" cy="${y}" r="17" class="gn ${l === 'memcpy' ? 'flag' : ''}"/>` + txt(x, y + 4, l, 'tiny', 'middle') + '</g>').join('') +
      `<circle cx="290" cy="140" r="24" class="ring fade" ${d(5)}/>` +
      txt(318, 176, 'line flagged by the attention mask', 'cap') +
      `<path d="M20 206 h24" class="e-ast"/>` + txt(50, 210, 'syntax tree', 'cap') +
      `<path d="M140 206 h24" class="e-cfg"/>` + txt(170, 210, 'control flow', 'cap') +
      `<path d="M270 206 h24" class="e-dfg"/>` + txt(300, 210, 'data flow', 'cap') +
      txt(20, 240, '13 edge types · ResRGCN with Jumping Knowledge', 'nl') +
      txt(20, 258, 'schematic of a code property graph, built with Joern on PrimeVul', 'cap');
    return svg(body, 'Schematic of a code property graph with syntax, control flow and data flow edges, one line flagged');
  },

  'key value store': () => {
    const L = [240, 70], F = [[100, 150], [190, 196], [290, 196], [380, 150]];
    const links = F.map(([x, y], i) => `<path id="rl${i}" d="M${L[0]} ${L[1]} L${x} ${y}" pathLength="1" class="draw link" ${d(i)}/>`).join('');
    const beats = F.map((_, i) => `<circle r="3.5" class="beat"><animateMotion dur="1.8s" begin="${(i * 0.2).toFixed(1)}s" repeatCount="indefinite"><mpath href="#rl${i}"/></animateMotion></circle>`).join('');
    const logs = (x, y, n, i) => Array.from({ length: 5 }, (_, k) => `<rect x="${x - 25 + k * 10}" y="${y + 26}" width="8" height="8" class="${k < n ? 'entry' : 'empty'} fade" ${d(i + k * 0.3)}/>`).join('');
    const body = links + beats +
      `<circle cx="${L[0]}" cy="${L[1]}" r="22" class="leader"/>` + txt(L[0], L[1] + 4, 'leader', 'tiny light', 'middle') + logs(L[0], L[1], 5, 0) +
      F.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="18" class="follower"/>` + txt(x, y + 4, 'node', 'tiny', 'middle') + logs(x, y, i === 3 ? 3 : 5, i + 1)).join('') +
      txt(20, 254, 'leader election · replicated log · snapshots · failover tests', 'nl') +
      txt(20, 24, 'schematic: heartbeats and log entries flow from the leader', 'cap');
    return svg(body, 'Schematic of a Raft cluster: a leader sends heartbeats and log entries to follower nodes');
  },

  'scilens': () => {
    const body = defs +
      box(20, 100, 80, 40, 'question', '', 0) + arrow(102, 120, 128, 120, 1) +
      `<g class="fade" ${d(1)}>${[0, 1, 2].map(k => `<circle cx="${150 + k * 24}" cy="${112 + (k % 2) * 16}" r="11" class="agent"/>`).join('')}</g>` +
      txt(174, 160, 'agents', 'cap', 'middle') + arrow(212, 120, 240, 120, 2) +
      `<g class="fade" ${d(2)}><ellipse cx="282" cy="98" rx="38" ry="9" class="db"/><path d="M244 98 v44 a38 9 0 0 0 76 0 v-44" class="db"/></g>` +
      txt(282, 126, 'pgvector', 'nl', 'middle') + arrow(322, 120, 350, 120, 3) +
      `<g class="fade" ${d(3)}><path d="M352 82 h76 l16 16 v64 h-92 Z" class="doc"/>` +
      [0, 1, 2, 3].map(k => `<path d="M364 ${108 + k * 12} h${k === 3 ? 40 : 64}" class="ax"/>`).join('') +
      txt(436, 152, '[1][2]', 'tiny hi', 'end') + '</g>' +
      txt(398, 186, 'cited brief', 'cap', 'middle') +
      txt(20, 236, 'every claim in the brief points to a retrieved source', 'nl') +
      txt(20, 254, 'LangGraph · pgvector · FastAPI', 'cap');
    return svg(body, 'Flow diagram: a question goes to agents, which retrieve sources from pgvector and write a cited brief');
  }
};
