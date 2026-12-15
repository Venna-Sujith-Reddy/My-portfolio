/* The molecule behind the site.
   Anthraquinone is one of the organic molecules studied as a battery cathode:
   its two carbonyl oxygens each take up a lithium ion on discharge and give it
   back on charge. Here two Li+ ions do exactly that, on a slow loop, while
   electrolyte molecules drift around it.
   Every page of the site is an atom of the molecule. Turning a page flies the
   camera to that atom and messages pass along the bonds toward it, hop by
   hop, the way a graph neural network gathers what a node's neighbours know. */
import * as THREE from './vendor/three.module.min.js';

const root = document.documentElement;
const canvas = document.getElementById('mol');
const tagLayer = document.getElementById('molTags');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance'});
  } catch (e) { root.classList.add('no3d'); return; }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 20, 60);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  /* ---------- geometry of anthraquinone, C14H8O2, in angstroms ---------- */
  const RING = 1.40, CO = 1.23, CH = 1.08, D = RING * Math.sqrt(3);
  const atoms = [], bonds = [];
  const where = new Map();
  const add = (el, x, y, z = 0) => { atoms.push({el, p: new THREE.Vector3(x, y, z)}); return atoms.length - 1; };
  const ringAtom = (x, y) => {
    const k = Math.round(x * 100) + ',' + Math.round(y * 100);
    if (!where.has(k)) where.set(k, add('C', x, y));
    return where.get(k);
  };
  const bonded = new Set();
  const bond = (a, b, order = 1) => {
    const k = Math.min(a, b) + '-' + Math.max(a, b);
    if (bonded.has(k)) return; bonded.add(k); bonds.push([a, b, order]);
  };
  const rings = [-D, 0, D].map(cx => {
    const ids = [];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ids.push(ringAtom(cx + RING * Math.cos(a), RING * Math.sin(a))); }
    ids.forEach((id, k) => bond(id, ids[(k + 1) % 6]));
    return {cx, ids};
  });
  const oTop = add('O', 0, RING + CO), oBot = add('O', 0, -RING - CO);
  bond(rings[1].ids[1], oTop, 2); bond(rings[1].ids[4], oBot, 2);
  const hydrogen = (ring, k) => {
    const a = Math.PI / 6 + k * Math.PI / 3, r = RING + CH;
    bond(ring.ids[k], add('H', ring.cx + r * Math.cos(a), r * Math.sin(a)));
  };
  [1, 2, 3, 4].forEach(k => hydrogen(rings[0], k));
  [0, 1, 4, 5].forEach(k => hydrogen(rings[2], k));
  const center = new THREE.Vector3();

  /* which atom stands for which page. On a page the camera looks at that atom
     from outside the molecule, a little above or below its plane, so nothing
     else of the molecule sits between the camera and the atom. */
  const PAGES = {home: {atom: -1, r: 17}};
  const view = (atom, side, r) => {
    const out = new THREE.Vector3(atoms[atom].p.x, atoms[atom].p.y, 0).normalize();
    return {atom, r, dir: new THREE.Vector3(out.x * 0.55, out.y * 0.55 + 0.1, side * 0.85).normalize()};
  };
  PAGES.results = view(oTop, 1, 10.5);
  PAGES.experience = view(rings[0].ids[2], 1, 10);
  PAGES.projects = view(rings[2].ids[0], -1, 10);
  PAGES.skills = view(rings[0].ids[4], -1, 10.5);
  PAGES.education = view(rings[2].ids[4], 1, 10);
  PAGES.contact = view(oBot, 1, 13);
  const HUBS = ['results', 'experience', 'projects', 'skills', 'education', 'contact'];

  /* neighbours, for passing messages along the bonds */
  const adj = atoms.map(() => []);
  bonds.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const hops = from => {
    const d = atoms.map(() => Infinity); d[from] = 0; const q = [from];
    while (q.length) { const u = q.shift(); adj[u].forEach(v => { if (d[v] > d[u] + 1) { d[v] = d[u] + 1; q.push(v); } }); }
    return d;
  };

  /* ---------- the electrolyte: ethylene carbonate molecules ---------- */
  const EC = (() => {
    const a = [], b = [], R = 1.19;
    for (let k = 0; k < 5; k++) { const t = k * 2 * Math.PI / 5 + Math.PI / 2; a.push({el: k === 1 || k === 4 ? 'O' : 'C', p: new THREE.Vector3(R * Math.cos(t), R * Math.sin(t), 0)}); }
    for (let k = 0; k < 5; k++) b.push([k, (k + 1) % 5, 1]);
    a.push({el: 'O', p: new THREE.Vector3(0, R + 1.2, 0)}); b.push([0, 5, 2]);
    [2, 3].forEach(k => {
      const o = a[k].p.clone().normalize();
      [-1, 1].forEach(s => {
        const h = o.clone().multiplyScalar(0.62).add(new THREE.Vector3(0, 0, s * 0.88)).normalize().multiplyScalar(1.09).add(a[k].p);
        a.push({el: 'H', p: h}); b.push([k, a.length - 1, 1]);
      });
    });
    return {a, b};
  })();
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const drift = [];
  for (let i = 0; i < (coarse ? 10 : 16); i++) {
    const dir = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
    drift.push({
      home: dir.multiplyScalar(11 + rnd() * 15),
      axis: new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(),
      spin: 0.08 + rnd() * 0.16, phase: rnd() * 6.28, bob: 0.5 + rnd() * 0.9,
      q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), rnd() * 6.28)
    });
  }

  /* ---------- meshes ---------- */
  const RAD = {C: 0.34, O: 0.38, H: 0.22, Li: 0.3};
  const nMain = atoms.length, nEC = drift.length * EC.a.length;
  const nAtoms = nMain + 2 + nEC;
  const halfBonds = (bonds.reduce((s, b) => s + b[2], 0) + drift.length * EC.b.reduce((s, b) => s + b[2], 0)) * 2;

  const mat = new THREE.MeshStandardMaterial({roughness: 0.3, metalness: 0.08});
  const ballGeo = new THREE.SphereGeometry(1, coarse ? 20 : 32, coarse ? 14 : 22);
  const stickGeo = new THREE.CylinderGeometry(1, 1, 1, coarse ? 10 : 16, 1, true);
  const balls = new THREE.InstancedMesh(ballGeo, mat, nAtoms);
  const sticks = new THREE.InstancedMesh(stickGeo, mat, halfBonds);
  balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sticks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balls.frustumCulled = sticks.frustumCulled = false;
  scene.add(balls, sticks);

  const pulseMat = new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending});
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), pulseMat, bonds.length);
  pulses.frustumCulled = false; pulses.count = 0;
  scene.add(pulses);

  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const glow = color => new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
  const hubGlow = glow(0xffffff), liGlow = [glow(0xffffff), glow(0xffffff)];
  scene.add(hubGlow, ...liGlow);

  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1c22, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(6, 10, 9);
  const rim = new THREE.DirectionalLight(0xffffff, 1.3); rim.position.set(-9, -5, -7);
  scene.add(key, rim);

  /* ---------- colours follow the site's theme ---------- */
  const COL = {};
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  function paint() {
    const light = root.dataset.theme === 'light';
    const c = s => new THREE.Color(s);
    COL.C = c(light ? '#3a3f49' : '#59606e');
    COL.O = c(css('--acc') || '#ff5a47');
    COL.H = c(light ? '#fbfbf9' : '#e6eaf0');
    COL.Li = c(css('--ion') || '#3fd0c9');
    COL.hub = c(css('--acc') || '#ff5a47');
    scene.fog.color.set(css('--bg') || '#0b0d10');
    pulseMat.color.copy(COL.Li).multiplyScalar(light ? 0.9 : 1.6);
    hubGlow.material.color.copy(COL.hub).multiplyScalar(light ? 0.55 : 0.9);
    liGlow.forEach(s => s.material.color.copy(COL.Li).multiplyScalar(light ? 0.5 : 0.9));
    rim.color.copy(COL.Li); rim.intensity = light ? 0.6 : 1.3;
    key.intensity = light ? 2.0 : 2.4;
    renderer.toneMappingExposure = light ? 1.0 : 1.05;
    colorize();
  }
  const ecColor = el => COL[el].clone().lerp(scene.fog.color, 0.35);
  function colorize() {
    let i = 0;
    atoms.forEach(a => balls.setColorAt(i++, COL[a.el]));
    balls.setColorAt(i++, COL.Li); balls.setColorAt(i++, COL.Li);
    drift.forEach(() => EC.a.forEach(a => balls.setColorAt(i++, ecColor(a.el))));
    let j = 0;
    const half = (ea, eb, order, dim) => { for (let o = 0; o < order; o++) { sticks.setColorAt(j++, dim ? ecColor(ea) : COL[ea]); sticks.setColorAt(j++, dim ? ecColor(eb) : COL[eb]); } };
    bonds.forEach(([a, b, o]) => half(atoms[a].el, atoms[b].el, o));
    drift.forEach(() => EC.b.forEach(([a, b, o]) => half(EC.a[a].el, EC.a[b].el, o, true)));
    balls.instanceColor.needsUpdate = true; sticks.instanceColor.needsUpdate = true;
  }

  /* ---------- state ---------- */
  const spin = {yaw: 0, pitch: 0, roll: 0, vy: 0, vp: 0, drag: false, lx: 0, ly: 0, free: 0};
  const molQ = new THREE.Quaternion();
  const world = atoms.map(a => a.p.clone());
  const scatter = atoms.map(() => new THREE.Vector3((rnd() - .5) * 40, (rnd() - .5) * 30, (rnd() - .5) * 30));
  let built = reduce ? 1e9 : 0;          /* seconds since the molecule started assembling */
  const cam = {dir: new THREE.Vector3(0.3, 0.25, 1).normalize(), r: 28, t: new THREE.Vector3(), off: 0};
  const HOME_DIR = new THREE.Vector3(0.32, 0.22, 1).normalize();
  const dq = new THREE.Quaternion(), want = new THREE.Vector3();
  let page = root.dataset.page || 'home', hubT = 0, pulseHub = -1, pulseDist = null, homeHub = 0;
  let mx = 0, my = 0;

  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), s3 = new THREE.Vector3();
  const qq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);

  function setBall(i, p, r) { m4.compose(p, qq.identity(), s3.setScalar(r)); balls.setMatrixAt(i, m4); }
  let stick = 0;
  function setStick(a, b, r) {
    w.subVectors(b, a); const len = w.length();
    if (len < 1e-4) { m4.makeScale(0, 0, 0); sticks.setMatrixAt(stick++, m4); return; }
    qq.setFromUnitVectors(UP, w.divideScalar(len));
    v.addVectors(a, b).multiplyScalar(0.5);
    m4.compose(v, qq, s3.set(r, len, r)); sticks.setMatrixAt(stick++, m4);
  }
  const mid = new THREE.Vector3(), side = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  function bondTo(A, B, order, r, normal) {
    mid.addVectors(A, B).multiplyScalar(0.5);
    if (order === 1) { setStick(A, mid, r); setStick(mid, B, r); return; }
    side.subVectors(B, A).cross(normal).normalize().multiplyScalar(0.13);
    for (const s of [-1, 1]) {
      pa.copy(A).addScaledVector(side, s); pb.copy(B).addScaledVector(side, s);
      mid.addVectors(pa, pb).multiplyScalar(0.5);
      setStick(pa, mid, r * 0.72); setStick(mid, pb, r * 0.72);
    }
  }

  const tags = HUBS.map(id => {
    const b = document.createElement('a');
    const label = (document.getElementById(id) || {}).dataset ? document.getElementById(id).dataset.label : id;
    b.href = '#' + id; b.tabIndex = -1; b.className = 'mtag'; b.dataset.go = id; b.dataset.hub = id;
    b.innerHTML = `<i aria-hidden="true"></i><span>${label}</span>`;
    b.addEventListener('pointerenter', () => { homeHub = HUBS.indexOf(id); hubT = 0; });
    tagLayer.appendChild(b);
    return b;
  });

  /* ---------- input: drag to turn the molecule on the home page ---------- */
  canvas.addEventListener('pointerdown', e => {
    if (page !== 'home') return;
    spin.drag = true; spin.lx = e.clientX; spin.ly = e.clientY; spin.vy = spin.vp = 0; spin.free = 6;
    canvas.setPointerCapture(e.pointerId); root.classList.add('mol-drag');
  });
  canvas.addEventListener('pointermove', e => {
    if (!spin.drag) return;
    const dx = e.clientX - spin.lx, dy = e.clientY - spin.ly; spin.lx = e.clientX; spin.ly = e.clientY;
    spin.vy = dx * 0.006; spin.vp = dy * 0.004;
    spin.yaw += spin.vy; spin.pitch = Math.max(-1.3, Math.min(1.3, spin.pitch + spin.vp));
    wake();
  });
  const endDrag = () => { spin.drag = false; root.classList.remove('mol-drag'); };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  if (!coarse) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, {passive: true});

  /* ---------- size ---------- */
  let W = 1, H = 1;
  function size() {
    W = innerWidth; H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    if (reduce) snap = true;
    wake();
  }
  addEventListener('resize', size);

  /* ---------- one frame ---------- */
  const LI = [{o: oTop, dir: new THREE.Vector3(0.35, 1, 0.45).normalize()}, {o: oBot, dir: new THREE.Vector3(-0.35, -1, -0.45).normalize()}];
  const liPos = [new THREE.Vector3(), new THREE.Vector3()];
  const tgt = new THREE.Vector3(), camPos = new THREE.Vector3(), normal = new THREE.Vector3();
  let last = performance.now(), clock = 0, snap = true;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) clock += dt;
    built += dt;
    const next = root.dataset.page || 'home';
    if (next !== page) { page = next; hubT = 0; if (reduce) snap = true; }
    const home = page === 'home';

    /* The molecule sways and turns in its own plane, so it always faces the
       viewer. A drag can turn it any way; after a few seconds it settles back. */
    if (!spin.drag && !reduce) {
      spin.roll += 0.045 * dt;
      spin.yaw += spin.vy * dt * 30; spin.pitch = Math.max(-1.3, Math.min(1.3, spin.pitch + spin.vp * dt * 30));
      spin.vy *= Math.pow(0.02, dt); spin.vp *= Math.pow(0.02, dt);
      spin.free = Math.max(0, spin.free - dt);
      if (!spin.free) {
        const k = 1 - Math.pow(0.5, dt);
        spin.yaw += (0.42 * Math.sin(clock * 0.11) - spin.yaw) * k;
        spin.pitch += (0.16 * Math.sin(clock * 0.07 + 1) - spin.pitch) * k;
      }
    }
    molQ.setFromEuler(new THREE.Euler(spin.pitch, spin.yaw, 0, 'YXZ')).multiply(dq.setFromAxisAngle(Z, spin.roll));
    normal.copy(Z).applyQuaternion(molQ);

    /* atoms of the molecule, flying in from all sides the first time */
    for (let i = 0; i < nMain; i++) {
      const k = ease((built - 0.15 - i * 0.035) / 1.3);
      world[i].copy(atoms[i].p).sub(center).applyQuaternion(molQ);
      v.lerpVectors(scatter[i], world[i], k);
      setBall(i, v, RAD[atoms[i].el] * (0.4 + 0.6 * k));
      world[i].copy(v);
    }
    /* lithium ions: bound to the oxygens for part of each 14 s cycle */
    const cyc = reduce ? 0.5 : (clock / 14) % 1;
    const bind = Math.min(ease(cyc / 0.28), 1 - ease((cyc - 0.62) / 0.28));
    LI.forEach((l, k) => {
      const far = 2 + 5.5 * (1 - bind);
      v.copy(l.dir).applyQuaternion(molQ).multiplyScalar(far).add(world[l.o]);
      v.y += Math.sin(clock * 0.7 + k * 2) * 0.35 * (1 - bind);
      const ready = ease((built - 1.6 - k * 0.2) / 0.8) * Math.min(1, Math.max(0, (v.distanceTo(camera.position) - 3) / 3));
      liPos[k].copy(v);
      setBall(nMain + k, v, RAD.Li * ready);
      liGlow[k].position.copy(v); liGlow[k].scale.setScalar(1.7 * ready * (0.85 + 0.15 * Math.sin(clock * 3 + k)));
    });
    /* electrolyte drifting further out */
    let i = nMain + 2;
    drift.forEach((d, n) => {
      const t = clock * d.spin + d.phase;
      d.q2 = (d.q2 || new THREE.Quaternion()).setFromAxisAngle(d.axis, t).multiply(d.q);
      tgt.copy(d.home).applyAxisAngle(UP, clock * 0.02);
      tgt.y += Math.sin(t * 0.7) * d.bob;
      /* fade out anything that drifts too near the camera */
      d.k = ease((built - 0.6 - n * 0.05) / 1.6) * Math.min(1, Math.max(0, (tgt.distanceTo(camera.position) - 8) / 6));
      d.pos = (d.pos || []);
      EC.a.forEach((a, j) => {
        d.pos[j] = (d.pos[j] || new THREE.Vector3()).copy(a.p).applyQuaternion(d.q2).add(tgt);
        setBall(i++, d.pos[j], RAD[a.el] * 0.9 * d.k);
      });
    });

    /* bonds */
    stick = 0;
    const kb = ease((built - 1.2) / 0.8);
    bonds.forEach(([a, b, o]) => bondTo(world[a], world[b], o, 0.11 * kb, normal));
    drift.forEach(d => {
      w.copy(Z).applyQuaternion(d.q2);
      const nz = w.clone();
      EC.b.forEach(([a, b, o]) => bondTo(d.pos[a], d.pos[b], o, 0.1 * d.k * kb, nz));
    });
    balls.instanceMatrix.needsUpdate = true; sticks.instanceMatrix.needsUpdate = true;

    /* camera: fly to the page's atom; on the home page the whole molecule sits to the right */
    const P = PAGES[page] || PAGES.home;
    const wide = W >= 1061;
    if (P.atom < 0) { tgt.set(0, 0, 0); want.copy(HOME_DIR); }
    else { tgt.copy(world[P.atom]); want.copy(P.dir).applyQuaternion(molQ); }
    want.x += mx * 0.06; want.y -= my * 0.04; want.normalize();
    const r = home ? (wide ? P.r : P.r * 1.4) : P.r;
    const k = snap ? 1 : 1 - Math.pow(0.15, dt);
    cam.t.lerp(tgt, k);
    cam.dir.lerp(want, k).normalize();
    cam.r += (r - cam.r) * k;
    cam.off += ((home && wide ? -0.21 : 0) - cam.off) * k;
    snap = false;
    camPos.copy(cam.dir).multiplyScalar(cam.r).add(cam.t);
    camera.position.copy(camPos); camera.lookAt(cam.t);
    camera.setViewOffset(W, H, cam.off * W, 0, W, H);
    scene.fog.near = cam.r * 0.9; scene.fog.far = cam.r + 26;

    /* the hub glows, and messages flow toward it hop by hop */
    hubT += dt;
    let hub;
    if (home) {
      if (hubT > 3.2) { homeHub = (homeHub + 1) % HUBS.length; hubT = 0; }
      hub = PAGES[HUBS[homeHub]].atom;
    } else hub = P.atom;
    if (hub !== pulseHub) { pulseHub = hub; pulseDist = hub >= 0 ? hops(hub) : null; }
    if (hub >= 0 && built > 2) {
      hubGlow.visible = true; hubGlow.position.copy(world[hub]);
      hubGlow.scale.setScalar((home ? 1.9 : 2.4) * (0.9 + 0.12 * Math.sin(clock * 2.4)));
    } else hubGlow.visible = false;
    let n = 0;
    if (pulseDist && !reduce && built > 2) {
      const T = 2.4, step = 0.62, ph = (hubT % T) / T * T;
      bonds.forEach(([a, b]) => {
        let from = a, to = b;
        if (pulseDist[a] < pulseDist[b]) { from = b; to = a; }
        const hop = pulseDist[from];
        if (hop > 3 || pulseDist[to] !== hop - 1) return;
        const t0 = (3 - hop) * step, u = (ph - t0) / step;
        if (u < 0 || u > 1) return;
        v.lerpVectors(world[from], world[to], ease(u));
        m4.compose(v, qq.identity(), s3.setScalar(0.085 + 0.05 * Math.sin(u * Math.PI)));
        pulses.setMatrixAt(n++, m4);
      });
      pulses.instanceMatrix.needsUpdate = true;
    }
    pulses.count = n;

    renderer.render(scene, camera);

    /* labels that lead from the home page's atoms to the other pages */
    if (home && wide && built > 2.2) {
      tagLayer.classList.add('on');
      tags.forEach((el, j) => {
        v.copy(world[PAGES[HUBS[j]].atom]).project(camera);
        const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
        el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        el.classList.toggle('hot', j === homeHub);
      });
    } else tagLayer.classList.remove('on');

    if (!root.classList.contains('has3d')) root.classList.add('has3d');
  }

  /* ---------- loop: runs while the tab is visible; a still frame under reduced motion ---------- */
  let raf = 0;
  const loop = now => { raf = 0; frame(now); if (!reduce && !document.hidden) raf = requestAnimationFrame(loop); };
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); wake(); } });
  new MutationObserver(() => { paint(); wake(); }).observe(root, {attributes: true, attributeFilter: ['data-theme', 'data-page']});
  addEventListener('mol:assemble', () => { if (!reduce) built = 0; wake(); });

  paint();
  size();
  /* the canvas only claims the screen once a frame is drawn without errors */
  try { frame(performance.now()); } catch (e) { root.classList.add('no3d'); renderer.dispose(); return; }
  wake();
}

if (canvas && tagLayer) {
  try { start(); } catch (e) { root.classList.add('no3d'); }
}
