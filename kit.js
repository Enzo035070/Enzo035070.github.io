// 3D drum kit for the hero, built from plain shapes
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function makeKit(canvas, onPick) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const key = new THREE.SpotLight(0xffdf9e, 120, 30, 0.6, 0.7);
  key.position.set(4, 9, 6);
  const rim = new THREE.PointLight(0xf0563a, 18, 20);
  rim.position.set(-5, 4, -4);
  scene.add(key, rim, key.target);

  const shell = new THREE.MeshPhysicalMaterial({ color: 0x12694f, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe6b04a, metalness: 1, roughness: 0.24 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe8e4, metalness: 1, roughness: 0.16 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.6 });
  const headMat = () => new THREE.MeshStandardMaterial({ color: 0xeef2ec, roughness: 0.7, emissive: 0xe6b04a, emissiveIntensity: 0 });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kit = new THREE.Group();
  scene.add(kit);
  const pieces = {};
  const pickable = [];

  function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function pole(x, z, h) {
    mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 12), chrome, kit, x, h / 2, z);
    for (let i = 0; i < 3; i++) {
      const leg = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 8), chrome, kit, x, 0.22, z);
      const a = (i / 3) * Math.PI * 2;
      leg.position.x += Math.cos(a) * 0.25;
      leg.position.z += Math.sin(a) * 0.25;
      leg.rotation.set(Math.sin(a) * -0.95, 0, Math.cos(a) * 0.95);
    }
  }
  function register(name, g, head, top, kind) {
    pieces[name] = { g, head, kind, v: 0, p: 0, base: g.rotation.clone(), top };
    g.traverse(o => { if (o.isMesh) { o.userData.name = name; pickable.push(o); } });
  }
  function drum(name, x, y, z, r, h, tiltX = 0, tiltZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(tiltX, 0, tiltZ);
    kit.add(g);
    mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), shell, g);
    const head = mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.02, 48), headMat(), g, 0, h / 2, 0);
    mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.02, 48), headMat(), g, 0, -h / 2, 0);
    for (const s of [1, -1]) {
      const hoop = mesh(new THREE.TorusGeometry(r, 0.035, 12, 56), chrome, g, 0, (s * h) / 2, 0);
      hoop.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(new THREE.CylinderGeometry(0.018, 0.018, h * 0.9, 6), brass, g, Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05);
    }
    register(name, g, head, new THREE.Vector3(x, y + h / 2, z), 'drum');
    return g;
  }
  function cymbal(name, x, y, z, r, tiltX, tiltZ) {
    pole(x, z, y);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(tiltX, 0, tiltZ);
    kit.add(g);
    const pts = [[0, 0.09], [0.1, 0.085], [0.16, 0.04], [r * 0.6, 0.012], [r, -0.03]].map(p => new THREE.Vector2(p[0], p[1]));
    const mat = brass.clone();
    mat.side = THREE.DoubleSide;
    mat.emissive = new THREE.Color(0xe6b04a);
    mat.emissiveIntensity = 0;
    const head = mesh(new THREE.LatheGeometry(pts, 64), mat, g);
    register(name, g, head, new THREE.Vector3(x, y, z), 'cymbal');
    return g;
  }

  // kick drum lies on its side with the name on the front head
  const kg = new THREE.Group();
  kg.position.set(0, 1.12, 0.1);
  kit.add(kg);
  const barrel = mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 64, 1, true), shell, kg);
  barrel.rotation.x = Math.PI / 2;
  const tc = document.createElement('canvas');
  tc.width = tc.height = 512;
  const tex = new THREE.CanvasTexture(tc);
  tex.colorSpace = THREE.SRGBColorSpace;
  function paintHead() {
    const c = tc.getContext('2d');
    c.fillStyle = '#eef2ec';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#0b3328';
    c.beginPath();
    c.arc(256, 256, 176, 0, 7);
    c.fill();
    c.fillStyle = '#e6b04a';
    c.font = '900 112px Anybody, Arial Black, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ENZO', 256, 264, 310);
    tex.needsUpdate = true;
  }
  paintHead();
  document.fonts?.load('900 112px Anybody').then(paintHead).catch(() => {});
  const front = mesh(new THREE.CircleGeometry(1.07, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0xe6b04a, emissiveIntensity: 0 }), kg, 0, 0, 0.5);
  mesh(new THREE.CircleGeometry(1.07, 64), headMat(), kg, 0, 0, -0.5).rotation.y = Math.PI;
  mesh(new THREE.TorusGeometry(1.1, 0.06, 14, 72), brass, kg, 0, 0, 0.5);
  mesh(new THREE.TorusGeometry(1.1, 0.06, 14, 72), brass, kg, 0, 0, -0.5);
  for (const s of [-1, 1]) {
    const spur = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), chrome, kg, s * 1.05, -0.7, 0.3);
    spur.rotation.z = s * 0.5;
  }
  register('kick', kg, front, new THREE.Vector3(0, 1.6, 0.6), 'kick');

  drum('tom1', -0.58, 2.62, 0.1, 0.48, 0.46, 0.22, -0.1);
  drum('tom2', 0.58, 2.62, 0.1, 0.52, 0.5, 0.22, 0.1);
  drum('snare', -1.5, 1.5, 0.35, 0.6, 0.32, 0.12, 0);
  pole(-1.5, 0.35, 1.35);
  drum('floor', 1.75, 1.0, 0.3, 0.66, 0.95, 0.06, 0);
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 8), chrome, kit, 1.75 + s * 0.7, 0.65, 0.3);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), chrome, kit, 0, 2.35, 0);
  cymbal('hat', -2.45, 2.1, 0.1, 0.56, 0.1, 0.05);
  cymbal('crash', -1.55, 3.45, -0.35, 0.8, 0.32, 0.14);
  cymbal('ride', 2.05, 3.05, -0.35, 0.92, 0.32, -0.2);

  const floor = new THREE.Group();
  scene.add(floor);
  const rug = mesh(new THREE.CircleGeometry(3.6, 80), new THREE.MeshStandardMaterial({ color: 0x0a2a20, roughness: 0.95 }), floor, 0, 0, 0);
  rug.rotation.x = -Math.PI / 2;
  const rings = [];
  for (let i = 0; i < 10; i++) {
    const r = mesh(new THREE.RingGeometry(0.97, 1, 96), new THREE.MeshBasicMaterial({ color: 0xe6b04a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), floor, 0, 0.02 + i * 0.002, 0);
    r.rotation.x = -Math.PI / 2;
    r.userData.t = 1;
    rings.push(r);
  }
  let ringAt = 0;

  // two sticks that travel to whatever was hit
  const sticks = [-1, 1].map(s => {
    const g = new THREE.Group();
    const m = mesh(new THREE.CylinderGeometry(0.02, 0.034, 1.25, 10), wood, g, 0, 0, -0.6);
    m.rotation.x = -Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.045, 12, 10), wood, g, 0, 0, 0.04);
    g.position.set(s * 0.9, 3.4, 0.2);
    g.rotation.y = s * -0.35;
    kit.add(g);
    return { g, to: g.position.clone(), swing: 0 };
  });


  // Everything else the stage turns into
  const ink = new THREE.MeshStandardMaterial({ color: 0x0a1512, roughness: 0.55, metalness: 0.3 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xf0563a, roughness: 0.3, metalness: 0.3, clearcoat: 1 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xeef2ec, roughness: 0.5 });
  const spin = { Cars: [], Motorbikes: [], GPUs: [] }, nodes = [];
  const box = (g, m, w, h, d, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, g, x, y, z);
  function bar(g, m, a, b, r = 0.04) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A);
    const o = mesh(new THREE.CylinderGeometry(r, r, D.length(), 10), m, g);
    o.position.copy(A).addScaledVector(D, 0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize());
    return o;
  }
  function wheel(g, x, y, z, r, w, list) {
    const k = new THREE.Group();
    k.position.set(x, y, z);
    g.add(k);
    mesh(new THREE.CylinderGeometry(r, r, w, 40), ink, k).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 1.04, 32), brass, k).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const s = box(k, ink, r * 0.95, 0.06, w * 1.08, 0, 0, 0);
      s.rotation.z = (i / 5) * Math.PI;
    }
    list.push(k);
  }
  function side(pts, depth, m, g, z = -depth / 2) {
    const s = new THREE.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
    return mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), m, g, 0, 0, z);
  }

  const carG = new THREE.Group();
  side([[-2.9, 0.42], [-1.2, 0.62], [-0.45, 0.95], [0.35, 1.0], [0.75, 1.5], [1.05, 1.45], [2.1, 0.75], [2.2, 0.35], [-2.8, 0.28]], 0.6, shell, carG);
  box(carG, shell, 1.9, 0.42, 1.5, 0.75, 0.5, 0);
  box(carG, ink, 4.4, 0.07, 1.5, -0.1, 0.24, 0);
  box(carG, red, 0.55, 0.06, 2.5, -2.95, 0.3, 0);
  box(carG, brass, 0.36, 0.05, 2.5, -2.75, 0.42, 0);
  for (const s of [-1, 1]) {
    box(carG, red, 0.62, 0.4, 0.05, -2.9, 0.42, s * 1.25);
    box(carG, red, 0.6, 0.75, 0.05, 2.45, 1.15, s * 0.95);
    wheel(carG, -1.75, 0.5, s * 1.1, 0.5, 0.42, spin.Cars);
    wheel(carG, 1.8, 0.56, s * 1.1, 0.56, 0.5, spin.Cars);
    bar(carG, chrome, [-1.75, 0.5, s * 0.2], [-1.75, 0.5, s * 1.05], 0.035);
    bar(carG, chrome, [1.8, 0.56, s * 0.2], [1.8, 0.56, s * 1.05], 0.035);
    bar(carG, ink, [-0.2, 1.0, s * 0.32], [0.6, 1.32, s * 0.3], 0.045);
  }
  box(carG, red, 0.5, 0.06, 1.9, 2.45, 1.5, 0);
  box(carG, brass, 0.35, 0.05, 1.9, 2.55, 1.25, 0);
  bar(carG, ink, [-0.6, 1.0, 0], [-0.2, 1.35, 0], 0.045);
  mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 30, Math.PI), ink, carG, -0.2, 1.33, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  mesh(new THREE.SphereGeometry(0.24, 24, 18), brass, carG, 0.15, 1.18, 0);

  const bikeG = new THREE.Group();
  for (const x of [-1.6, 1.6]) {
    const k = new THREE.Group();
    k.position.set(x, 0.85, 0);
    bikeG.add(k);
    mesh(new THREE.TorusGeometry(0.7, 0.16, 18, 56), ink, k);
    mesh(new THREE.TorusGeometry(0.53, 0.035, 10, 48), brass, k);
    mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 36), chrome, k, 0, 0, 0.14);
    for (let i = 0; i < 6; i++) box(k, brass, 1.06, 0.05, 0.05, 0, 0, 0).rotation.z = (i / 6) * Math.PI;
    spin.Motorbikes.push(k);
  }
  const tank = mesh(new THREE.SphereGeometry(0.6, 32, 24), shell, bikeG, -0.35, 1.95, 0);
  tank.scale.set(1.25, 0.62, 0.62);
  side([[0.2, 1.75], [1.0, 1.7], [1.75, 2.1], [1.7, 2.22], [0.95, 1.95], [0.2, 1.98]], 0.42, ink, bikeG);
  side([[1.05, 1.95], [1.8, 2.2], [1.95, 2.36], [1.4, 2.3]], 0.26, red, bikeG);
  side([[-1.35, 1.75], [-0.8, 2.3], [-0.55, 1.75], [-0.35, 1.05], [-0.95, 0.95]], 0.5, red, bikeG);
  box(bikeG, chrome, 0.85, 0.75, 0.55, 0.1, 1.15, 0);
  for (let i = 0; i < 5; i++) box(bikeG, ink, 0.9, 0.05, 0.62, 0.1, 0.9 + i * 0.13, 0);
  for (const s of [-1, 1]) {
    bar(bikeG, brass, [-1.6, 0.85, s * 0.24], [-0.95, 2.25, s * 0.24], 0.06);
    bar(bikeG, chrome, [1.6, 0.85, s * 0.22], [0.35, 1.15, s * 0.22], 0.07);
    bar(bikeG, ink, [-0.9, 2.3, s * 0.2], [-0.7, 2.4, s * 0.75], 0.055);
    bar(bikeG, brass, [-0.5, 1.75, s * 0.22], [0.9, 1.75, s * 0.2], 0.06);
  }
  bar(bikeG, chrome, [0.1, 0.75, 0.4], [1.9, 1.05, 0.42], 0.11);
  mesh(new THREE.SphereGeometry(0.2, 20, 16), ivory, bikeG, -1.25, 2.0, 0);

  const netG = new THREE.Group();
  const spots = [4, 6, 6, 5, 3].map((n, i) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2 + i * 0.4, r = n > 3 ? 1.25 : 0.7;
    return [(i - 2) * 1.35, 2 + Math.sin(a) * r, Math.cos(a) * r];
  }));
  spots.forEach((l, i) => {
    if (spots[i + 1]) l.forEach(a => spots[i + 1].forEach(b => bar(netG, shell, a, b, 0.014)));
    l.forEach(p => {
      const m = new THREE.MeshStandardMaterial({ color: [0xe6b04a, 0x9ad9c4, 0xeef2ec, 0x9ad9c4, 0xf0563a][i], roughness: 0.3, emissive: 0xe6b04a, emissiveIntensity: 0 });
      nodes.push(mesh(new THREE.SphereGeometry(0.17, 24, 18), m, netG, ...p));
    });
  });

  // graduation cap over the network
  const cap = new THREE.Group();
  cap.position.set(0, 3.95, 0);
  cap.rotation.set(0.2, 0.5, -0.08);
  netG.add(cap);
  mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.5, 40), ink, cap, 0, -0.28, 0);
  box(cap, ink, 2, 0.1, 2, 0, 0.02, 0).rotation.y = Math.PI / 4;
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), brass, cap, 0, 0.11, 0);
  bar(cap, brass, [0, 0.11, 0], [1.2, 0.1, 0.1], 0.025);
  bar(cap, brass, [1.2, 0.1, 0.1], [1.24, -0.5, 0.1], 0.025);
  mesh(new THREE.ConeGeometry(0.11, 0.34, 16), brass, cap, 1.24, -0.6, 0.1);

  const gpuG = new THREE.Group();
  box(gpuG, ink, 5, 2.1, 0.5, 0, 1.9, 0);
  box(gpuG, shell, 5.05, 0.16, 0.62, 0, 2.95, 0);
  box(gpuG, shell, 5.05, 0.16, 0.62, 0, 0.85, 0);
  box(gpuG, chrome, 0.1, 2.7, 0.7, -2.6, 1.8, 0);
  box(gpuG, brass, 2.4, 0.22, 0.1, -0.6, 0.66, 0);
  for (let i = 0; i < 26; i++) box(gpuG, chrome, 0.04, 1.9, 0.36, -2.4 + i * 0.192, 1.9, -0.2);
  for (const x of [-1.2, 1.2]) {
    mesh(new THREE.TorusGeometry(0.88, 0.06, 12, 56), brass, gpuG, x, 1.9, 0.28);
    const f = new THREE.Group();
    f.position.set(x, 1.9, 0.3);
    gpuG.add(f);
    mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 28), red, f).rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group();
      b.rotation.z = (i / 9) * Math.PI * 2;
      f.add(b);
      box(b, ivory, 0.2, 0.6, 0.03, 0, 0.52, 0).rotation.y = 0.5;
    }
    spin.GPUs.push(f);
  }

  const forms = { Drums: kit, Cars: carG, Motorbikes: bikeG, AI: netG, GPUs: gpuG };
  for (const n in forms) if (n !== 'Drums') {
    scene.add(forms[n]);
    forms[n].traverse(o => { if (o.isMesh) o.userData.name = 'kick'; });
  }
  forms.Cars.rotation.y = 0.45;
  forms.Motorbikes.rotation.y = 0.4;
  forms.GPUs.rotation.y = -0.35;
  forms.AI.rotation.y = 0.35;
  const base = { Cars: 0.84, Motorbikes: 1.1, AI: 0.8, GPUs: 0.95 };
  for (const n in base) forms[n].scale.setScalar(base[n]);
  forms.Cars.position.x = 0.35;
  forms.AI.position.x = 0.25;

  // Dots that carry one form into the next
  const N = 7000, cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 9), cloud = {};
  renderer.localClippingEnabled = true;
  scene.updateMatrixWorld(true);
  for (const n in forms) {
    const parts = [];
    let total = 0;
    forms[n].traverse(o => {
      if (!o.isMesh || !o.userData.name) return;
      o.geometry.computeBoundingSphere();
      total += Math.pow(o.geometry.boundingSphere.radius * o.getWorldScale(new THREE.Vector3()).x, 1.4);
      parts.push([o, total]);
    });
    const arr = new Float32Array(N * 3), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const want = ((i + 0.5) / N) * total;
      const o = parts.find(p => p[1] >= want)[0], pos = o.geometry.attributes.position, idx = o.geometry.index;
      const tri = Math.floor(Math.random() * ((idx ? idx.count : pos.count) / 3)) * 3;
      let a = Math.random(), b = Math.random();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      v.set(0, 0, 0);
      [1 - a - b, a, b].forEach((w, q) => {
        const k = idx ? idx.getX(tri + q) : tri + q;
        v.x += pos.getX(k) * w;
        v.y += pos.getY(k) * w;
        v.z += pos.getZ(k) * w;
      });
      o.localToWorld(v).toArray(arr, i * 3);
    }
    cloud[n] = arr;
    forms[n].traverse(o => { if (o.isMesh) o.material.clippingPlanes = [cut]; });
    forms[n].visible = n === 'AI';
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(cloud.AI.slice(), 3));
  const tint = new Float32Array(N * 3), hues = [0xe6b04a, 0x9ad9c4, 0xeef2ec, 0xf0563a].map(h => new THREE.Color(h));
  for (let i = 0; i < N; i++) hues[i % 10 === 0 ? 3 : i % 3].toArray(tint, i * 3);
  pg.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const dots = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  dots.frustumCulled = false;
  dots.visible = false;
  scene.add(dots);

  let form = 'AI', from = 'AI', morph = 1, beat = 0;
  function show(name) {
    if (!forms[name] || name === form || morph < 1) return false;
    from = form;
    form = name;
    morph = still ? 0.999 : 0;
    return true;
  }
  function runMorph(dt, t) {
    if (morph >= 1) return;
    morph = Math.min(1, morph + dt / 2.6);
    const out = Math.min(1, morph / 0.25), inn = Math.max(0, (morph - 0.75) / 0.25);
    cut.constant = morph < 0.5 ? 4.6 - out * 4.8 : -0.2 + inn * 4.8;
    forms[from].visible = morph < 0.5;
    forms[form].visible = morph >= 0.5;
    dots.visible = morph < 1;
    dots.material.opacity = Math.min(1, out * 1.5) * (1 - inn);
    const p = pg.attributes.position.array, A = cloud[from], B = cloud[form];
    for (let i = 0; i < N; i++) {
      const j = i * 3, lag = ((i * 0.618) % 1) * 0.18;
      let u = Math.min(1, Math.max(0, (morph - 0.16 - lag) / 0.46));
      u = u * u * (3 - 2 * u);
      const arc = Math.sin(u * Math.PI), ph = i * 2.4 + t * 1.4;
      p[j] = A[j] + (B[j] - A[j]) * u + Math.cos(ph) * arc * 0.55;
      p[j + 1] = A[j + 1] + (B[j + 1] - A[j + 1]) * u + arc * 0.5 + Math.sin(ph * 1.3) * arc * 0.3;
      p[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * u + Math.sin(ph) * arc * 0.55;
    }
    pg.attributes.position.needsUpdate = true;
    if (morph >= 1) { cut.constant = 9; dots.visible = false; }
  }

  function hit(name) {
    const p = pieces[name];
    if (!p) return;
    beat = 1;
    if (form === 'AI') for (let i = 0; i < 5; i++) nodes[Math.floor(Math.random() * nodes.length)].userData.v = 1;
    p.p = 1;
    p.v = p.kind === 'cymbal' ? 9 : 0;
    const r = rings[ringAt++ % rings.length];
    r.userData.t = 0;
    r.position.x = p.top.x;
    r.position.z = p.top.z;
    r.material.color.set(name === 'kick' ? 0xe6b04a : name === 'snare' ? 0xf0563a : 0x9ad9c4);
    if (p.kind !== 'kick') {
      const s = p.top.x < 0 ? sticks[0] : sticks[1];
      s.to.set(p.top.x, p.top.y + 0.14, p.top.z + (p.kind === 'cymbal' ? 0.4 : 0));
      s.swing = 1;
    }
  }

  let w = 0, h = 0, mx = 0, my = 0, sx = 0, sy = 0;
  function resize() {
    const b = canvas.getBoundingClientRect();
    w = b.width; h = b.height;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  addEventListener('pointermove', e => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  const ray = new THREE.Raycaster();
  const pt = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => {
    const b = canvas.getBoundingClientRect();
    pt.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(pt, cam);
    const got = (form === 'Drums' ? ray.intersectObjects(pickable, false) : ray.intersectObject(forms[form], true))[0];
    if (got) onPick(got.object.userData.name);
  });

  const clock = new THREE.Clock();
  let seen = true;
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(canvas);

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!seen || document.hidden) return;
    const wide = w > 820;
    sx += (mx - sx) * 0.05;
    sy += (my - sy) * 0.05;
    const scroll = Math.min(scrollY / Math.max(h, 1), 1);
    const ang = (still ? 0 : Math.sin(t * 0.25) * 0.16) + sx * 0.7 + scroll * 1.3;
    const dist = wide ? 12.4 : Math.max(13, 11.2 / cam.aspect);
    cam.position.set(Math.sin(ang) * dist, 4.1 - sy * 1.6 + scroll * 3, Math.cos(ang) * dist);
    cam.lookAt(0, 1.75, 0);
    // shift the kit right on wide screens and to the middle on phones
    if (wide) cam.setViewOffset(w, h, -w * 0.22, h * 0.09, w, h);
    else cam.setViewOffset(w, h, 0, -h * 0.065, w, h);

    runMorph(dt, t);
    beat *= Math.exp(-dt * 6);
    if (form !== 'Drums') {
      forms[form].scale.setScalar(base[form] * (1 + beat * 0.03));
      forms[form].position.y = form === 'AI' || form === 'GPUs' ? Math.sin(t * 1.4) * 0.07 + 0.1 : 0.1;
      for (const w of spin[form] || []) w.rotation.z += still ? 0 : dt * (form === 'GPUs' ? 7 + beat * 16 : 4 + beat * 14);
      for (const n of nodes) {
        n.userData.v = (n.userData.v || 0) * Math.exp(-dt * 4);
        n.material.emissiveIntensity = n.userData.v * 1.4;
        n.scale.setScalar(1 + n.userData.v * 0.5);
      }
    }
    for (const k in pieces) {
      const p = pieces[k];
      if (p.p < 0.001) continue;
      p.p *= Math.exp(-dt * (p.kind === 'cymbal' ? 2.2 : 7));
      p.head.material.emissiveIntensity = p.p * (p.kind === 'cymbal' ? 0.4 : p.kind === 'kick' ? 0.16 : 0.7);
      if (p.kind === 'cymbal') {
        p.g.rotation.x = p.base.x + Math.sin(t * 15) * p.p * 0.22;
        p.g.rotation.z = p.base.z + Math.cos(t * 13) * p.p * 0.14;
      } else p.g.scale.setScalar(1 + p.p * 0.045);
    }
    for (const r of rings) {
      if (r.userData.t >= 1) continue;
      r.userData.t = Math.min(1, r.userData.t + dt * 1.1);
      r.scale.setScalar(0.4 + r.userData.t * 4);
      r.material.opacity = (1 - r.userData.t) * 0.7;
    }
    for (const s of sticks) {
      s.g.position.lerp(s.to, 1 - Math.exp(-dt * 26));
      s.swing *= Math.exp(-dt * 9);
      s.g.rotation.x = -0.75 + s.swing * 0.8;
    }
    renderer.render(scene, cam);
  }
  frame();
  return { hit, show };
}
