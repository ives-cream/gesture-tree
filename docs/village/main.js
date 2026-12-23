import * as THREE from 'three';

const canvas = document.getElementById('village-canvas');
const btnWhole = document.getElementById('btn-whole');
const btnWalk = document.getElementById('btn-walk');
const btnSleigh = document.getElementById('btn-sleigh');
const btnDayNight = document.getElementById('btn-daynight');
const dayNightIcon = document.getElementById('daynight-icon');
const dayNightLabel = document.getElementById('daynight-label');
const btnReplay = document.getElementById('btn-replay');
const btnAudio = document.getElementById('btn-audio');
const walkPad = document.getElementById('mobile-walk-pad');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== Renderer / Scene / Camera =====
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const nightSky = new THREE.Color('#0c1b42');
const daySky = new THREE.Color('#dceeff');
scene.background = nightSky.clone();
scene.fog = new THREE.FogExp2('#0e214f', 0.0155);

const camera = new THREE.PerspectiveCamera(46, 1, 0.2, 220);

function resize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

// ===== Lights =====
const hemiLight = new THREE.HemisphereLight('#8cb6ff', '#1e2c4f', 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight('#dceaff', 0.9);
dirLight.position.set(18, 28, 16);
scene.add(dirLight);

const treeGlowLight = new THREE.PointLight('#ffd57a', 4.5, 22, 1.4);
treeGlowLight.position.set(0, 5.2, 0);
scene.add(treeGlowLight);

// Track materials that glow warmly at night
const windowMats = [];
const bulbMats = [];
const buildables = [];

function registerBuildable(obj, orderDelay) {
  obj.userData.buildDelay = orderDelay;
  obj.userData.baseScaleY = obj.scale.y || 1;
  buildables.push(obj);
}

// ===== Shared textures =====
function makeSignTexture(text, bg, fg = '#fff9eb') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fbbc05';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlazaTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1f5fb';
  ctx.fillRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  [235, 190, 145].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#c93a32' : '#d89b32';
    ctx.lineWidth = idx === 0 ? 12 : 8;
    ctx.setLineDash(idx === 1 ? [14, 10] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ===== Ground & Snowy Hills =====
const groundGeo = new THREE.PlaneGeometry(180, 180, 24, 24);
groundGeo.rotateX(-Math.PI / 2);
const groundMat = new THREE.MeshStandardMaterial({
  color: '#eef4ff',
  roughness: 0.92,
  metalness: 0.02,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
scene.add(ground);

// Distant snowy mountain hills around the valley
const hillMat = new THREE.MeshStandardMaterial({
  color: '#e5effd',
  roughness: 0.95,
});
const hillSpecs = [
  [-32, -34, 28, 12],
  [0, -40, 36, 15],
  [34, -33, 28, 13],
  [-42, -6, 24, 10],
  [42, -8, 26, 11],
  [-34, 30, 22, 8],
  [34, 30, 22, 8],
];
for (const [hx, hz, hr, hh] of hillSpecs) {
  const hMesh = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 16), hillMat);
  hMesh.position.set(hx, hh * 0.35 - 1.2, hz);
  hMesh.scale.set(1.25, 1, 0.9);
  scene.add(hMesh);
}

// Market street warm cobblestone strip leading south from plaza
const streetMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.88 });
const street = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 17), streetMat);
street.position.set(0, 0.02, 13.5);
scene.add(street);

// Central plaza circle
const plaza = new THREE.Mesh(
  new THREE.CylinderGeometry(5.8, 5.9, 0.08, 40),
  new THREE.MeshStandardMaterial({ map: makePlazaTexture(), roughness: 0.88 })
);
plaza.position.set(0, 0.04, 0);
scene.add(plaza);

// Railway track loop
const trackGroup = new THREE.Group();
const trackR = 22;
const railMat = new THREE.MeshStandardMaterial({ color: '#3b4a62', roughness: 0.5, metalness: 0.5 });
const tieMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 });
for (const dr of [-0.36, 0.36]) {
  const rail = new THREE.Mesh(new THREE.TorusGeometry(trackR + dr, 0.055, 6, 96), railMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.09;
  trackGroup.add(rail);
}
for (let i = 0; i < 84; i++) {
  const a = (i / 84) * Math.PI * 2;
  const tie = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.2), tieMat);
  tie.position.set(Math.cos(a) * trackR, 0.06, Math.sin(a) * trackR);
  tie.rotation.y = -a + Math.PI / 2;
  trackGroup.add(tie);
}
scene.add(trackGroup);

// ===== Giant Central Christmas Tree =====
const treeGroup = new THREE.Group();
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.56, 1.4, 10),
  new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.95 })
);
trunk.position.y = 0.7;
treeGroup.add(trunk);

const pineMatDark = new THREE.MeshStandardMaterial({ color: '#1b6d3c', roughness: 0.8 });
const pineMatMid = new THREE.MeshStandardMaterial({ color: '#248248', roughness: 0.78 });
const tierSpecs = [
  [3.4, 3.2, 2.2],
  [2.8, 3.0, 3.8],
  [2.2, 2.8, 5.2],
  [1.6, 2.5, 6.5],
  [1.0, 2.1, 7.6],
];
tierSpecs.forEach(([r, h, y], i) => {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(r, h, 14),
    i % 2 === 0 ? pineMatDark : pineMatMid
  );
  cone.position.y = y;
  treeGroup.add(cone);
});

//Glowing star on top
const starMat = new THREE.MeshStandardMaterial({
  color: '#ffe066',
  emissive: '#fbbc05',
  emissiveIntensity: 2.0,
  roughness: 0.2,
});
const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), starMat);
topStar.position.y = 9.05;
treeGroup.add(topStar);

// Spiral lights & ornaments on giant tree
const palette = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
for (let i = 0; i < 64; i++) {
  const t = i / 64;
  const a = t * Math.PI * 10;
  const y = 1.4 + t * 6.9;
  const r = 3.25 * (1 - t * 0.82) + 0.14;
  const color = palette[i % palette.length];
  const bMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  bulbMats.push({ mat: bMat, phase: i * 0.35 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(i % 4 === 0 ? 0.17 : 0.11, 8, 8), bMat);
  bulb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  treeGroup.add(bulb);
}

// Gifts around giant tree
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 + 0.2;
  const r = 2.6 + (i % 3) * 0.55;
  const s = 0.5 + (i % 3) * 0.18;
  const gift = new THREE.Mesh(
    new THREE.BoxGeometry(s, s * 0.85, s),
    new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.45 })
  );
  gift.position.set(Math.cos(a) * r, s * 0.42 + 0.08, Math.sin(a) * r);
  gift.rotation.y = a;
  treeGroup.add(gift);
}
scene.add(treeGroup);
registerBuildable(treeGroup, 0.08);

// ===== Spinning Red-and-White Carousel =====
const carouselGroup = new THREE.Group();
carouselGroup.position.set(-10.5, 0, -2.5);
const cBase = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.4, 0.45, 24),
  new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.55 })
);
cBase.position.y = 0.22;
carouselGroup.add(cBase);

const cPole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.26, 3.4, 12),
  new THREE.MeshStandardMaterial({ color: '#f4b400', metalness: 0.6, roughness: 0.3 })
);
cPole.position.y = 1.9;
carouselGroup.add(cPole);

const carouselSpinner = new THREE.Group();
for (let i = 0; i < 12; i++) {
  const seg = new THREE.Mesh(
    new THREE.ConeGeometry(3.35, 1.55, 2, 1, false, (i / 12) * Math.PI * 2, Math.PI / 6 + 0.02),
    new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#d93025' : '#fffdf8', roughness: 0.55 })
  );
  seg.position.y = 3.8;
  carouselSpinner.add(seg);
}
const cRim = new THREE.Mesh(
  new THREE.TorusGeometry(3.3, 0.14, 8, 28),
  new THREE.MeshStandardMaterial({ color: '#fbbc05', emissive: '#fbbc05', emissiveIntensity: 0.8 })
);
cRim.rotation.x = Math.PI / 2;
cRim.position.y = 3.05;
carouselSpinner.add(cRim);

const horses = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  const hPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6),
    new THREE.MeshStandardMaterial({ color: '#fbbc05', metalness: 0.5 })
  );
  hPole.position.set(Math.cos(a) * 2.15, 1.7, Math.sin(a) * 2.15);
  carouselSpinner.add(hPole);

  const horse = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.36, 0.8),
    new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#fff5eb' : '#d2a679', roughness: 0.6 })
  );
  horse.position.set(Math.cos(a) * 2.15, 1.25, Math.sin(a) * 2.15);
  horse.rotation.y = -a;
  horse.userData.phase = i * 1.1;
  horses.push(horse);
  carouselSpinner.add(horse);
}
carouselGroup.add(carouselSpinner);
scene.add(carouselGroup);
registerBuildable(carouselGroup, 0.25);

// ===== Helper: Cottage Builder =====
function createCottage({ color = '#c94338', w = 2.6, d = 2.4, h = 2.1, signText = null, signBg = '#1e5b3a' }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
  );
  body.position.y = h / 2;
  g.add(body);

  // Snowy pitched roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.hypot(w, d) * 0.56, 1.55, 4),
    new THREE.MeshStandardMaterial({ color: '#f5f8ff', roughness: 0.9 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + 0.72;
  g.add(roof);

  // Chimney
  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.9, 0.42),
    new THREE.MeshStandardMaterial({ color: '#9c3b31', roughness: 0.85 })
  );
  chim.position.set(w * 0.25, h + 0.95, -d * 0.2);
  g.add(chim);

  // Warm glowing windows on front/back
  const winMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a3',
    emissive: '#ffb84d',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  windowMats.push(winMat);
  for (const wx of [-w * 0.25, w * 0.25]) {
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.62), winMat);
    wf.position.set(wx, h * 0.56, d / 2 + 0.02);
    g.add(wf);
    const wb = wf.clone();
    wb.position.z = -d / 2 - 0.02;
    wb.rotation.y = Math.PI;
    g.add(wb);
  }

  // Shop sign for market street
  if (signText) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.62, 0.12),
      new THREE.MeshStandardMaterial({ map: makeSignTexture(signText, signBg), roughness: 0.5 })
    );
    sign.position.set(0, h + 0.1, d / 2 + 0.14);
    g.add(sign);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.96, 0.16, 0.75),
      new THREE.MeshStandardMaterial({ color: signBg, roughness: 0.65 })
    );
    awning.position.set(0, h * 0.78, d / 2 + 0.36);
    awning.rotation.x = 0.28;
    g.add(awning);
  }
  return g;
}

// ===== Market Street Shops (Toys / Cocoa / Bakery) =====
const shops = [
  { x: -4.2, z: 9.2, rot: Math.PI / 2, color: '#c63d35', sign: 'Toys', bg: '#1c693e' },
  { x: -4.2, z: 13.6, rot: Math.PI / 2, color: '#d77a2b', sign: 'Cocoa', bg: '#7f3524' },
  { x: -4.2, z: 18.0, rot: Math.PI / 2, color: '#2e6f9e', sign: 'Gifts', bg: '#a82c26' },
  { x: 4.2, z: 9.2, rot: -Math.PI / 2, color: '#b55233', sign: 'Bakery', bg: '#6e2c26' },
  { x: 4.2, z: 13.6, rot: -Math.PI / 2, color: '#2d7a64', sign: 'Books', bg: '#224a78' },
  { x: 4.2, z: 18.0, rot: -Math.PI / 2, color: '#c7973c', sign: 'Cafe', bg: '#7c2d2a' },
];
shops.forEach((s, idx) => {
  const m = createCottage({
    color: s.color,
    w: 3.1,
    d: 2.5,
    h: 2.6,
    signText: s.sign,
    signBg: s.bg,
  });
  m.position.set(s.x, 0, s.z);
  m.rotation.y = s.rot;
  scene.add(m);
  registerBuildable(m, 0.32 + idx * 0.05);
});

// Arched colorful string lights spanning across Market Street
for (const az of [7.6, 11.4, 15.2, 19.0]) {
  const archGroup = new THREE.Group();
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = -3.0 + t * 6.0;
    const y = 3.25 + Math.sin(t * Math.PI) * 1.45;
    const col = palette[i % palette.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.8,
    });
    bulbMats.push({ mat: bMat, phase: az + i * 0.4 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), bMat);
    bulb.position.set(x, y, az);
    archGroup.add(bulb);
  }
  scene.add(archGroup);
}

// Surrounding Nordic cottages across the valley
const houseColors = ['#c94338', '#3c78b4', '#d8a13b', '#33805d', '#b85a43', '#e0d3be'];
const cottageCoords = [
  [-12, 8], [-15, 11], [-12, 15], [-16, 4], [-18, -2], [-15, -9], [-10, -11], [-5, -12],
  [10, -11], [15, -9], [18, -2], [15, 5], [12, 9], [15, 13], [11, 16], [17, 15],
  [0, -14], [-8, -16], [8, -16], [-19, 12],
];
cottageCoords.forEach(([x, z], idx) => {
  const c = createCottage({
    color: houseColors[idx % houseColors.length],
    w: 2.2 + (idx % 3) * 0.3,
    d: 2.1,
    h: 1.8 + (idx % 2) * 0.45,
  });
  c.position.set(x, 0, z);
  c.rotation.y = Math.atan2(-x, -z) + (idx % 2 === 0 ? 0.15 : -0.15);
  scene.add(c);
  registerBuildable(c, 0.48 + idx * 0.025);
});

// Pine forest around the valley
function createSmallPine(scale = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.18 * scale, 0.6 * scale, 6),
    new THREE.MeshStandardMaterial({ color: '#5c3c24' })
  );
  tr.position.y = 0.3 * scale;
  g.add(tr);
  const c1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.95 * scale, 1.9 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#1f6e3f', roughness: 0.85 })
  );
  c1.position.y = 1.45 * scale;
  g.add(c1);
  const c2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.68 * scale, 1.45 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#e9f2ff', roughness: 0.9 })
  );
  c2.position.y = 2.05 * scale;
  c2.scale.set(0.9, 0.72, 0.9);
  g.add(c2);
  return g;
}

for (let i = 0; i < 65; i++) {
  const a = (i / 65) * Math.PI * 2 + (i % 3) * 0.07;
  const r = 24.5 + (i % 7) * 2.4;
  const p = createSmallPine(0.85 + (i % 4) * 0.28);
  p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  scene.add(p);
}

// ===== Strolling Villagers on Market Street =====
const villagers = [];
const coatColors = ['#ea4335', '#4285f4', '#34a853', '#fbbc05', '#9c27b0', '#f472b6', '#e67e22'];
for (let i = 0; i < 18; i++) {
  const v = new THREE.Group();
  const coat = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.42, 4, 8),
    new THREE.MeshStandardMaterial({ color: coatColors[i % coatColors.length], roughness: 0.7 })
  );
  coat.position.y = 0.48;
  v.add(coat);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#f3d1b0', roughness: 0.6 })
  );
  head.position.y = 0.92;
  v.add(head);
  const laneX = (i % 2 === 0 ? -1 : 1) * (0.4 + (i % 3) * 0.6);
  const startZ = 6.5 + (i / 18) * 14;
  v.position.set(laneX, 0.04, startZ);
  v.userData = { speed: 0.55 + (i % 4) * 0.14, dir: i % 2 === 0 ? 1 : -1, phase: i * 0.8 };
  villagers.push(v);
  scene.add(v);
}

// ===== Cute Snowmen =====
for (const [sx, sz] of [[-2.9, 6.2], [2.9, 6.2], [-7.2, 4.4], [7.8, 2.2]]) {
  const sm = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
  b1.position.y = 0.36;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
  b2.position.y = 0.86;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10), new THREE.MeshStandardMaterial({ color: '#c62828' }));
  hat.position.y = 1.18;
  sm.add(b1, b2, hat);
  sm.position.set(sx, 0, sz);
  scene.add(sm);
}

// ===== Flying Santa's Sleigh & Golden Stardust Trail =====
const sleighGroup = new THREE.Group();
const sBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.72, 2.4),
  new THREE.MeshStandardMaterial({ color: '#d93025', emissive: '#5a0e0a', roughness: 0.35 })
);
sBody.position.y = 0.55;
sleighGroup.add(sBody);

// Santa
const santa = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.32, 0.45, 5, 8),
  new THREE.MeshStandardMaterial({ color: '#ea4335', roughness: 0.6 })
);
santa.position.set(0, 1.25, -0.25);
sleighGroup.add(santa);
const santaHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 10, 10),
  new THREE.MeshStandardMaterial({ color: '#fde0c5' })
);
santaHead.position.set(0, 1.72, -0.25);
sleighGroup.add(santaHead);

// 4 Reindeer
const deerMat = new THREE.MeshStandardMaterial({ color: '#8d5524', roughness: 0.75 });
for (let i = 0; i < 4; i++) {
  const row = Math.floor(i / 2);
  const side = i % 2 === 0 ? -0.58 : 0.58;
  const deer = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.95), deerMat);
  deer.position.set(side, 0.65, 2.7 + row * 1.45);
  sleighGroup.add(deer);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), deerMat);
  dHead.position.set(side, 1.0, 3.15 + row * 1.45);
  sleighGroup.add(dHead);
}
const rudolphNose = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 8, 8),
  new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff2b2b', emissiveIntensity: 3.0 })
);
rudolphNose.position.set(-0.58, 1.0, 4.82);
sleighGroup.add(rudolphNose);
scene.add(sleighGroup);

// Stardust trail behind sleigh
const trailCount = 90;
const trailPos = new Float32Array(trailCount * 3);
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
const trailPoints = new THREE.Points(
  trailGeo,
  new THREE.PointsMaterial({
    color: '#ffe58f',
    size: 0.42,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
);
scene.add(trailPoints);
const trailHistory = Array.from({ length: trailCount }, () => new THREE.Vector3(0, 12, 0));

// ===== Falling Snow & Night Stars =====
const snowCount = 520;
const snowPos = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 76;
  snowPos[i * 3 + 1] = Math.random() * 34;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 76;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({
  color: '#ffffff',
  size: 0.22,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
});
const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

// Stars
const starCount = 260;
const stPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 46 + Math.random() * 38;
  stPos[i * 3] = Math.cos(a) * r;
  stPos[i * 3 + 1] = 16 + Math.random() * 44;
  stPos[i * 3 + 2] = Math.sin(a) * r;
}
const stGeo = new THREE.BufferGeometry();
stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
const starsMat = new THREE.PointsMaterial({ color: '#fff8d6', size: 0.34, transparent: true, opacity: 0.9 });
scene.add(new THREE.Points(stGeo, starsMat));

// ===== Camera Modes & Controls =====
let mode = 'whole'; // 'whole' | 'walk' | 'sleigh'
let isNight = true;
let dayNightMix = 1.0; // 1 = night, 0 = day
let orbitYaw = 0.42;
let orbitPitch = 0.42;
let orbitDist = 30;
let walkPos = new THREE.Vector3(0, 1.55, 19.2);
let walkYaw = 0; // looking toward tree (-Z)
let walkPitch = 0.04;
let buildStartTime = performance.now();
let sleighAngle = 0;

const keys = {};
const padMoves = { forward: false, back: false, left: false, right: false };

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

walkPad?.querySelectorAll('button[data-move]').forEach((btn) => {
  const dir = btn.dataset.move;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); padMoves[dir] = true; });
  const stop = () => { padMoves[dir] = false; };
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
});

let dragging = false;
let lastX = 0;
let lastY = 0;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  if (mode === 'whole') {
    orbitYaw -= dx * 0.0055;
    orbitPitch = Math.max(0.18, Math.min(1.05, orbitPitch + dy * 0.0045));
  } else if (mode === 'walk') {
    walkYaw -= dx * 0.0045;
    walkPitch = Math.max(-0.35, Math.min(0.45, walkPitch - dy * 0.0035));
  }
});
window.addEventListener('pointerup', () => { dragging = false; });

canvas.addEventListener('wheel', (e) => {
  if (mode !== 'whole') return;
  orbitDist = Math.max(14, Math.min(48, orbitDist + e.deltaY * 0.015));
}, { passive: true });

function setMode(next) {
  mode = next;
  document.body.dataset.mode = next;
  [btnWhole, btnWalk, btnSleigh].forEach((b) => {
    if (!b) return;
    b.classList.toggle('is-active', b.dataset.mode === next);
  });
  if (next === 'walk') {
    walkPos.set(0, 1.55, 19.2);
    walkYaw = 0;
    walkPitch = 0.04;
  }
}

btnWhole?.addEventListener('click', () => setMode('whole'));
btnWalk?.addEventListener('click', () => setMode('walk'));
btnSleigh?.addEventListener('click', () => setMode('sleigh'));

btnDayNight?.addEventListener('click', () => {
  isNight = !isNight;
  document.body.dataset.time = isNight ? 'night' : 'day';
  btnDayNight.setAttribute('aria-pressed', String(isNight));
  if (dayNightIcon) dayNightIcon.textContent = isNight ? '☀️' : '🌙';
  if (dayNightLabel) dayNightLabel.textContent = isNight ? '切換白天' : '切換夜晚';
});

btnReplay?.addEventListener('click', () => {
  buildStartTime = performance.now();
  setMode('whole');
});

// Optional Web Audio soft sleigh chime
let audioCtx = null;
let audioOn = false;
let chimeTimer = 0;
function playChime() {
  if (!audioOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.04, audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.95);
  } catch {
    // ignore audio block
  }
}

btnAudio?.addEventListener('click', () => {
  audioOn = !audioOn;
  btnAudio.setAttribute('aria-pressed', String(audioOn));
  btnAudio.textContent = audioOn ? '♪ 鈴聲：開' : '♪ 鈴聲：關';
  if (audioOn) playChime();
});

// ===== Animation Loop =====
let lastT = performance.now();
let elapsed = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  elapsed += dt;

  // Day/Night smooth blend
  const targetMix = isNight ? 1 : 0;
  dayNightMix += (targetMix - dayNightMix) * (1 - Math.exp(-3.2 * dt));
  scene.background.lerpColors(daySky, nightSky, dayNightMix);
  scene.fog.color.lerpColors(new THREE.Color('#dbeeff'), new THREE.Color('#0e214f'), dayNightMix);
  scene.fog.density = 0.011 + dayNightMix * 0.006;
  hemiLight.intensity = 1.65 - dayNightMix * 0.8;
  dirLight.intensity = 1.55 - dayNightMix * 0.72;
  treeGlowLight.intensity = 1.2 + dayNightMix * 4.0;
  starsMat.opacity = Math.max(0, dayNightMix - 0.15);

  windowMats.forEach((m) => {
    m.emissiveIntensity = 0.25 + dayNightMix * 1.45;
  });
  bulbMats.forEach((b) => {
    const twinkle = reducedMotion ? 1 : 0.8 + 0.25 * Math.sin(elapsed * 4.2 + b.phase);
    b.mat.emissiveIntensity = (0.45 + dayNightMix * 1.55) * twinkle;
  });

  if (audioOn) {
    chimeTimer += dt;
    if (chimeTimer > 2.2) {
      chimeTimer = 0;
      playChime();
    }
  }

  // Build / Replay pop-up animation
  const buildElapsed = (now - buildStartTime) / 1000;
  for (const obj of buildables) {
    const localT = Math.max(0, Math.min(1, (buildElapsed - obj.userData.buildDelay) / 0.55));
    const eased = localT < 1 ? 1 - Math.pow(1 - localT, 3) + Math.sin(localT * Math.PI) * 0.08 : 1;
    obj.scale.set(eased, eased, eased);
  }

  // Carousel spin + bobbing horses
  carouselSpinner.rotation.y += dt * (reducedMotion ? 0.2 : 0.65);
  horses.forEach((h) => {
    h.position.y = 1.2 + Math.sin(elapsed * 3.0 + h.userData.phase) * 0.16;
  });

  // Top star gentle spin
  topStar.rotation.y += dt * 0.8;

  // Villagers strolling along Market Street
  villagers.forEach((v) => {
    v.position.z += v.userData.speed * v.userData.dir * dt;
    if (v.position.z > 20.5) v.userData.dir = -1;
    if (v.position.z < 6.4) v.userData.dir = 1;
    v.rotation.y = v.userData.dir > 0 ? 0 : Math.PI;
    if (!reducedMotion) {
      v.position.y = 0.04 + Math.abs(Math.sin(elapsed * 6 + v.userData.phase)) * 0.06;
    }
  });

  // Santa's sleigh soaring loop + stardust trail
  sleighAngle += dt * (reducedMotion ? 0.08 : 0.2);
  const sx = Math.cos(sleighAngle) * 20;
  const sz = Math.sin(sleighAngle) * 18 - 4;
  const sy = 10.5 + Math.sin(sleighAngle * 2) * 2.2;
  const nextX = Math.cos(sleighAngle + 0.05) * 20;
  const nextZ = Math.sin(sleighAngle + 0.05) * 18 - 4;
  const nextY = 10.5 + Math.sin((sleighAngle + 0.05) * 2) * 2.2;
  sleighGroup.position.set(sx, sy, sz);
  sleighGroup.lookAt(nextX, nextY, nextZ);

  trailHistory.pop();
  trailHistory.unshift(new THREE.Vector3(sx, sy + 0.35, sz));
  const tAttr = trailGeo.attributes.position;
  for (let i = 0; i < trailCount; i++) {
    const p = trailHistory[i];
    tAttr.setXYZ(i, p.x, p.y + Math.sin(i * 0.4 + elapsed * 3) * 0.08, p.z);
  }
  tAttr.needsUpdate = true;

  // Snow falling
  const sAttr = snowGeo.attributes.position;
  const fallSpeed = reducedMotion ? 0.6 : 1.9;
  for (let i = 0; i < snowCount; i++) {
    let y = sAttr.getY(i) - fallSpeed * dt;
    let x = sAttr.getX(i) + Math.sin(elapsed * 0.8 + i) * 0.16 * dt;
    if (y < 0) y = 34;
    if (x > 38) x = -38;
    if (x < -38) x = 38;
    sAttr.setXYZ(i, x, y, sAttr.getZ(i));
  }
  sAttr.needsUpdate = true;

  // Camera modes
  if (mode === 'whole') {
    if (!dragging && !reducedMotion) orbitYaw += dt * 0.045;
    const cx = Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
    const cy = Math.sin(orbitPitch) * orbitDist + 2;
    const cz = Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist + 4;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.exp(-5 * dt));
    camera.lookAt(0, 2.2, 4);
  } else if (mode === 'walk') {
    const moveSpeed = 5.2 * dt;
    const fwdX = -Math.sin(walkYaw);
    const fwdZ = -Math.cos(walkYaw);
    const rightX = Math.cos(walkYaw);
    const rightZ = -Math.sin(walkYaw);
    if (keys.KeyW || keys.ArrowUp || padMoves.forward) {
      walkPos.x += fwdX * moveSpeed;
      walkPos.z += fwdZ * moveSpeed;
    }
    if (keys.KeyS || keys.ArrowDown || padMoves.back) {
      walkPos.x -= fwdX * moveSpeed;
      walkPos.z -= fwdZ * moveSpeed;
    }
    if (keys.KeyA || keys.ArrowLeft || padMoves.left) {
      walkPos.x -= rightX * moveSpeed;
      walkPos.z -= rightZ * moveSpeed;
    }
    if (keys.KeyD || keys.ArrowRight || padMoves.right) {
      walkPos.x += rightX * moveSpeed;
      walkPos.z += rightZ * moveSpeed;
    }
    walkPos.x = Math.max(-2.1, Math.min(2.1, walkPos.x));
    walkPos.z = Math.max(6.0, Math.min(21.0, walkPos.z));
    camera.position.lerp(walkPos, 1 - Math.exp(-10 * dt));
    const lookTarget = new THREE.Vector3(
      camera.position.x + fwdX * 10,
      camera.position.y + Math.sin(walkPitch) * 10,
      camera.position.z + fwdZ * 10
    );
    camera.lookAt(lookTarget);
  } else if (mode === 'sleigh') {
    const backDir = new THREE.Vector3(sx - nextX, sy - nextY, sz - nextZ).normalize();
    const camGoal = new THREE.Vector3(sx, sy + 2.8, sz).addScaledVector(backDir, 9.5);
    camera.position.lerp(camGoal, 1 - Math.exp(-4.5 * dt));
    camera.lookAt(nextX, nextY - 0.6, nextZ);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
