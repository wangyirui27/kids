import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import {
  PAPER_LIGHT,
  paperTextures,
  paperMaterial,
  makeCard,
  crossCard,
  boxFold,
  prismFold,
  layeredCard,
  imageCard,
  hinge,
  paperLights,
  enableSoftShadows,
  fitShadow,
  PaperPost,
} from 'papercraft/lib/paperkit-3d.js';
import { windSway } from 'papercraft/lib/paper-motion.js';
import { PaperSound } from 'papercraft/lib/paper-sound.js';

export const MATH_STOPS = [
  { id: 'num_one',      num: 1, word: '1 · 点名苹果', zh: '1 个苹果', title: '苹果小书桌',   x: -26, z: -2.0,  audio: '../../assets/audio/math-story-theme/num-01.mp3', targetCount: 1 },
  { id: 'num_two',      num: 2, word: '2 · 成双果篮', zh: '2 个苹果', title: '双果小凉亭',   x: -13, z: -0.15, audio: '../../assets/audio/math-story-theme/num-02.mp3', targetCount: 2 },
  { id: 'num_three',    num: 3, word: '3 · 积木算珠', zh: '3 个苹果', title: '积木算盘门',   x:   0, z: -1.8,  audio: '../../assets/audio/math-story-theme/num-03.mp3', targetCount: 3 },
  { id: 'compare_most', num: 4, word: '天平比多少',   zh: '最多的一盘', title: '跷跷板天平', x:  13, z: -0.15, audio: '../../assets/audio/math-story-theme/ep-07.mp3',  targetCount: 4 },
  { id: 'star_castle',  num: 5, word: '5 · 星星城堡', zh: '5 个苹果', title: '星星数字城堡', x:  26, z: -1.6,  audio: '../../assets/audio/math-story-theme/num-05.mp3', targetCount: 5 },
];

const MATH_MOOD_PRESETS = {
  day: {
    bg: '#dcecd0',
    key: '#fff8e4',
    keyIntensity: 3.12,
    keyDir: [-0.72, 0.92, 0.60],
    fill: '#d9ecfa',
    fillIntensity: 1.05,
    sky: '#f8fff2',
    ground: '#9bb885',
    skyIntensity: 0.60,
    leak: '#73915f',
    glow: 0.42,
    cloudTint: '#ffffff',
    cloudOpacity: 0.94,
    cloudShadowColor: '#56754f',
    cloudShadowOpacity: 0.36,
    post: {
      exposure: 1.01,
      contrast: 1.03,
      saturation: 1.06,
      tint: [1.01, 1.01, 0.99],
      shadowTint: '#4f6d4a',
      shadowLift: 0.025,
      haze: '#deecd2',
      hazeStart: 36,
      hazeEnd: 92,
      hazeAmount: 0.24,
      vignette: 0.06,
      vignetteColor: '#415538',
    },
  },
  golden: {
    bg: '#ebd2a7',
    key: '#ffbe78',
    keyIntensity: 3.32,
    keyDir: [-0.84, 0.54, 0.54],
    fill: '#d3b8e8',
    fillIntensity: 0.98,
    sky: '#ffe2be',
    ground: '#9f7852',
    skyIntensity: 0.56,
    leak: '#a36436',
    glow: 1.15,
    cloudTint: '#ffedd6',
    cloudOpacity: 0.90,
    cloudShadowColor: '#5e4568',
    cloudShadowOpacity: 0.40,
    post: {
      exposure: 0.98,
      contrast: 1.04,
      saturation: 1.07,
      tint: [1.04, 0.98, 0.95],
      shadowTint: '#594266',
      shadowLift: 0.025,
      haze: '#eacba0',
      hazeStart: 32,
      hazeEnd: 88,
      hazeAmount: 0.32,
      vignette: 0.10,
      vignetteColor: '#4c321b',
    },
  },
  night: {
    bg: '#232954',
    key: '#c4d2ff',
    keyIntensity: 1.72,
    keyDir: [-0.74, 0.72, 0.62],
    fill: '#6c7bc4',
    fillIntensity: 0.88,
    sky: '#4b5ba8',
    ground: '#1d244c',
    skyIntensity: 0.78,
    leak: '#374285',
    glow: 2.75,
    cloudTint: '#b8c3f2',
    cloudOpacity: 0.60,
    cloudShadowColor: '#131942',
    cloudShadowOpacity: 0.42,
    post: {
      exposure: 0.99,
      contrast: 1.06,
      saturation: 1.10,
      tint: [0.97, 0.98, 1.05],
      shadowTint: '#141c4a',
      shadowLift: 0.04,
      haze: '#232954',
      hazeStart: 22,
      hazeEnd: 76,
      hazeAmount: 0.54,
      vignette: 0.14,
      vignetteColor: '#0c102e',
    },
  },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function smoothstep01(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Hand-cut 2D silhouettes for storybook Montessori meadow
function shapeHill(w, h, lean = 0, n = 14) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (t - 0.5) * w + Math.sin(t * Math.PI) * lean;
    const y = Math.pow(Math.sin(t * Math.PI), 0.88) * h;
    pts.push([x, Math.max(0, y)]);
  }
  return pts;
}

function shapeCraftPine(w = 1.65, h = 2.65) {
  return [
    [-0.14, 0],
    [0.14, 0],
    [0.16, h * 0.28],
    [w * 0.48, h * 0.28],
    [w * 0.24, h * 0.56],
    [w * 0.40, h * 0.56],
    [0, h],
    [-w * 0.40, h * 0.56],
    [-w * 0.24, h * 0.56],
    [-w * 0.48, h * 0.28],
    [-0.16, h * 0.28],
  ];
}

function shapeStar5(rOuter = 0.54, rInner = 0.24, cy = 0.54) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 0.5 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function shapeArchOuter(w = 4.2, h = 3.6) {
  const hw = w * 0.5;
  return [[-hw, 0], [hw, 0], [hw, h * 0.72], [hw * 0.72, h * 0.90], [0, h], [-hw * 0.72, h * 0.90], [-hw, h * 0.72]];
}

function shapeArchCutout(r = 1.12, springY = 1.48) {
  const pts = [[-r, 0]];
  for (let i = 12; i >= 0; i--) {
    const a = (i / 12) * Math.PI;
    pts.push([Math.cos(a) * r, springY + Math.sin(a) * (r * 0.95)]);
  }
  pts.push([r, 0]);
  return pts;
}

function buildFluffyCloudTexture(seed = 1) {
  const W = 512;
  const H = 256;
  const r = P2.rng(seed * 131 + 19);

  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';
  const puffs = [
    [0.50, 0.54, 0.22, 0.28],
    [0.32, 0.58, 0.16, 0.21],
    [0.68, 0.58, 0.16, 0.21],
    [0.41, 0.42, 0.14, 0.20],
    [0.59, 0.43, 0.14, 0.19],
    [0.20, 0.65, 0.11, 0.13],
    [0.80, 0.65, 0.11, 0.13],
  ];
  for (const [px, py, rx, ry] of puffs) {
    tg.beginPath();
    tg.ellipse(px * W + (r() - 0.5) * 10, py * H + (r() - 0.5) * 6, rx * W, ry * H, 0, 0, Math.PI * 2);
    tg.fill();
  }

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(9px)';
  g.drawImage(tmp, 0, 0);
  g.restore();

  g.save();
  g.globalCompositeOperation = 'source-atop';
  const bodyGrad = g.createLinearGradient(0, H * 0.18, 0, H * 0.85);
  bodyGrad.addColorStop(0.0, '#ffffff');
  bodyGrad.addColorStop(0.70, '#f4f8ef');
  bodyGrad.addColorStop(1.0, '#dce5eb');
  g.fillStyle = bodyGrad;
  g.fillRect(0, 0, W, H);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildCloudShadowTexture() {
  const W = 256;
  const H = 128;
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';
  for (const [cx, cy, rx, ry] of [[0.5, 0.52, 0.26, 0.24], [0.30, 0.56, 0.16, 0.17], [0.70, 0.56, 0.16, 0.17]]) {
    tg.beginPath();
    tg.ellipse(cx * W, cy * H, rx * W, ry * H, 0, 0, Math.PI * 2);
    tg.fill();
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(18px)';
  g.globalAlpha = 0.72;
  g.drawImage(tmp, 0, 0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildPapercraftCloud(seed, shadowTex, { shadowColor = '#56754f', sx = 6.2, sz = 3.2 } = {}) {
  const grp = new THREE.Group();
  const mats = [];
  const texFront = buildFluffyCloudTexture(seed);
  const texBack = buildFluffyCloudTexture(seed + 7);
  const layers = [
    { tex: texFront, dx: 0, dy: 0, dz: 0.24, sw: sx, sh: sx * 0.5, scale: 1.0 },
    { tex: texBack, dx: sx * 0.12, dy: 0.14, dz: -0.24, sw: sx * 0.84, sh: sx * 0.42, scale: 0.88 },
  ];
  for (const L of layers) {
    const mat = new THREE.MeshBasicMaterial({
      map: L.tex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(L.sw, L.sh), mat);
    plane.position.set(L.dx, L.dy, L.dz);
    grp.add(plane);
    mats.push({ mat, layerScale: L.scale });
  }
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    color: shadowColor,
    transparent: true,
    premultipliedAlpha: true,
    blending: THREE.MultiplyBlending,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(sx * 1.32, sz * 1.32), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.renderOrder = 1;
  return { grp, mats, shadowMesh, shadowMat };
}

// Washi lavender-cream gold-flecked texture for 3D folded origami cranes (千纸鹤)
function buildOrigamiWingTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0.0, '#fffaf2');
  grad.addColorStop(0.32, '#ebe4ff');
  grad.addColorStop(0.68, '#b5a8ea');
  grad.addColorStop(1.0, '#7c6dc7');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // Subtle origami diagonal valley/mountain crease shading
  g.strokeStyle = 'rgba(72, 55, 130, 0.22)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, H * 0.22);
  g.lineTo(W, H * 0.58);
  g.stroke();
  g.beginPath();
  g.moveTo(W * 0.28, 0);
  g.lineTo(W * 0.68, H);
  g.stroke();

  // Japanese washi paper gold-leaf sprinkles
  const r = P2.rng(404);
  for (let i = 0; i < 42; i++) {
    const px = 28 + r() * (W - 56);
    const py = 18 + r() * (H - 36);
    const sz = 3 + r() * 6;
    g.fillStyle = i % 3 === 0 ? 'rgba(246, 201, 89, 0.85)' : 'rgba(255, 248, 224, 0.72)';
    g.save();
    g.translate(px, py);
    g.rotate(r() * Math.PI);
    g.fillRect(-sz * 0.5, -sz * 0.35, sz, sz * 0.7);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildOrigamiShadowTexture() {
  const W = 192;
  const H = 128;
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';
  // Crisp geometric diamond origami crane shadow
  tg.beginPath();
  tg.moveTo(W * 0.82, H * 0.50);
  tg.lineTo(W * 0.56, H * 0.42);
  tg.lineTo(W * 0.44, H * 0.12);
  tg.lineTo(W * 0.36, H * 0.45);
  tg.lineTo(W * 0.14, H * 0.50);
  tg.lineTo(W * 0.36, H * 0.55);
  tg.lineTo(W * 0.44, H * 0.88);
  tg.lineTo(W * 0.56, H * 0.58);
  tg.closePath();
  tg.fill();

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(8px)';
  g.globalAlpha = 0.82;
  g.drawImage(tmp, 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeWingPanelGeometry(ptsXZ, thickness, uRange = [0, 1]) {
  let signedArea = 0;
  for (let i = 0; i < ptsXZ.length; i++) {
    const [x1, y1] = ptsXZ[i];
    const [x2, y2] = ptsXZ[(i + 1) % ptsXZ.length];
    signedArea += x1 * y2 - x2 * y1;
  }
  const poly = signedArea >= 0 ? ptsXZ : [...ptsXZ].reverse();
  const shape = new THREE.Shape();
  poly.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 4 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness * 0.5, 0);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  let maxAbsZ = 0.001;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = Math.abs(pos.getZ(i));
    if (z > maxAbsZ) maxAbsZ = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  const xSpan = Math.max(0.001, maxX - minX);
  const [u0, u1] = uRange;
  for (let i = 0; i < pos.count; i++) {
    const zFrac = clamp(Math.abs(pos.getZ(i)) / maxAbsZ, 0, 1);
    const xFrac = clamp((pos.getX(i) - minX) / xSpan, 0, 1);
    uv.setXY(i, lerp(u0, u1, zFrac), xFrac);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makePapercraftOrigamiCrane(paper, wingTex, shadowTex, { scale = 0.94, shadowColor = '#56754f', shadowOpacity = 0.22 } = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const washiBodyMat = paperMaterial({ color: '#f3edff', map: paper.map, normalMap: paper.normalMap, normalScale: 0.18, flatShading: true, side: THREE.DoubleSide });
  const crestMat = paperMaterial({ color: '#7867c4', map: paper.map, flatShading: true, side: THREE.DoubleSide });
  const beakMat = paperMaterial({ color: '#f3bb45', map: paper.map, flatShading: true });
  const wingMat = paperMaterial({ color: '#ffffff', map: wingTex, normalMap: paper.normalMap, normalScale: 0.16, flatShading: true, side: THREE.DoubleSide });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Faceted diamond origami fuselage core
  const bodyConeF = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), washiBodyMat);
  bodyConeF.rotation.z = -Math.PI / 2;
  bodyConeF.position.set(0.18, 0, 0);
  const bodyConeB = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), washiBodyMat);
  bodyConeB.rotation.z = Math.PI / 2;
  bodyConeB.position.set(-0.22, 0, 0);
  bodyGroup.add(bodyConeF, bodyConeB);

  // Angled paper neck rising forward (+X/+Y) to pointed origami beak
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 4), washiBodyMat);
  neck.position.set(0.42, 0.17, 0);
  neck.rotation.z = -0.56;
  const headCrown = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), crestMat);
  headCrown.position.set(0.55, 0.34, 0);
  headCrown.rotation.z = -1.25;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.16, 4), beakMat);
  beak.position.set(0.65, 0.31, 0);
  beak.rotation.z = -Math.PI * 0.60;
  bodyGroup.add(neck, headCrown, beak);

  // Crisply folded upturned origami paper tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.46, 4), crestMat);
  tail.position.set(-0.46, 0.18, 0);
  tail.rotation.z = 0.62;
  bodyGroup.add(tail);

  // Broad folded triangular origami wings
  const buildOrigamiWing = (side) => {
    const innerSpan = 0.54;
    const outerSpan = 0.80;
    const innerPivot = new THREE.Group();
    innerPivot.position.set(0.05, 0.04, side * 0.08);
    const innerGeo = makeWingPanelGeometry(
      [[0.26, 0], [0.06, side * innerSpan], [-0.28, side * innerSpan], [-0.24, 0]],
      0.018,
      [0.0, 0.52]
    );
    innerPivot.add(new THREE.Mesh(innerGeo, wingMat));

    const outerPivot = new THREE.Group();
    outerPivot.position.set(-0.08, 0, side * (innerSpan - 0.015));
    innerPivot.add(outerPivot);
    const outerGeo = makeWingPanelGeometry(
      [[0.14, 0], [-0.22, side * outerSpan], [-0.26, side * (outerSpan * 0.35)], [-0.20, 0]],
      0.016,
      [0.50, 1.0]
    );
    outerPivot.add(new THREE.Mesh(outerGeo, wingMat));
    bodyGroup.add(innerPivot);
    return { side, innerPivot, outerPivot };
  };

  const leftWing = buildOrigamiWing(-1);
  const rightWing = buildOrigamiWing(1);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    color: shadowColor,
    transparent: true,
    premultipliedAlpha: true,
    blending: THREE.MultiplyBlending,
    opacity: shadowOpacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75 * scale, 1.15 * scale), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.renderOrder = 3;

  return { root, bodyGroup, leftWing, rightWing, shadowMesh, shadowMat, wingAngle: 0 };
}

function buildMathGroundTexture() {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Sunlit Montessori pastel sage-meadow & warm linen craft table ground
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#eef5e2');
  bg.addColorStop(0.32, '#dcecd0');
  bg.addColorStop(0.68, '#cae0bb');
  bg.addColorStop(1.0, '#b9d4a6');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const sheet = P2.paperSheet({ size: 512, color: '#f7fbf0', seed: 43, fibres: 0.70, mottle: 0.08, grain: 0.04 });
  const pat = g.createPattern(sheet, 'repeat');
  if (pat) {
    g.save();
    g.globalAlpha = 0.56;
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  // Soft pastel watercolor meadow blooms & Montessori dot grid
  const r = P2.rng(47);
  for (let i = 0; i < 24; i++) {
    const px = r() * W;
    const py = 120 + r() * (H - 220);
    const rad = 110 + r() * 190;
    const gr = g.createRadialGradient(px, py, 10, px, py, rad);
    gr.addColorStop(0, i % 2 === 0 ? 'rgba(255, 246, 214, 0.24)' : 'rgba(148, 198, 128, 0.20)');
    gr.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = gr;
    g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }

  // Faint craft-mat pin dots (barely-there tactile notebook texture)
  g.fillStyle = 'rgba(116, 148, 98, 0.14)';
  for (let gx = 48; gx < W; gx += 64) {
    for (let gy = 48; gy < H; gy += 64) {
      g.beginPath();
      g.arc(gx, gy, 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Center horizontal wooden gutter fold crease matching the hardcover pop-up spread
  const crease = g.createLinearGradient(0, H * 0.492, 0, H * 0.508);
  crease.addColorStop(0, 'rgba(92, 114, 72, 0)');
  crease.addColorStop(0.5, 'rgba(92, 114, 72, 0.15)');
  crease.addColorStop(1, 'rgba(92, 114, 72, 0)');
  g.fillStyle = crease;
  g.fillRect(0, H * 0.492, W, H * 0.016);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 2D Canvas Paints for Math Papercraft Architecture
function paintMeadowHill(bot, top) {
  return (P) => {
    P.gradient(top, bot, 0.12);
    P.felt(0.50);
    P.marks('dab', { color: P2.shade(top, 0.16), alpha: 0.25, size: 0.09, density: 0.5 });
  };
}

function paintWoodPlank(col = '#dfaa6c') {
  return (P) => {
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.10), 0.14);
    P.felt(0.38);
    P.marks('hatch', { color: P2.shade(col, -0.34), alpha: 0.26, size: 0.08, density: 0.9 });
  };
}

function paintPastelBlock(col = '#63a8e6', accent = '#fff8ea', symbol = null) {
  return (P) => {
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.10), 0.12);
    P.felt(0.45);
    P.layer((g, { box }) => {
      g.strokeStyle = accent;
      g.lineWidth = Math.max(0.05, box.w * 0.06);
      g.strokeRect(box.x0 + box.w * 0.12, box.y0 + box.h * 0.12, box.w * 0.76, box.h * 0.76);
      if (symbol === '+' || symbol === '=') {
        g.fillStyle = accent;
        const cx = box.x0 + box.w * 0.5;
        const cy = box.y0 + box.h * 0.5;
        const s = box.w * 0.28;
        const t = box.w * 0.09;
        if (symbol === '+') {
          g.fillRect(cx - s, cy - t, s * 2, t * 2);
          g.fillRect(cx - t, cy - s, t * 2, s * 2);
        } else {
          g.fillRect(cx - s, cy - t * 2.2, s * 2, t * 1.5);
          g.fillRect(cx - s, cy + t * 0.7, s * 2, t * 1.5);
        }
      }
    }, accent, { lip: 0.5 });
  };
}

function paintCastleStoneWall(isFront = false) {
  return (P) => {
    P.gradient('#fcf2dc', '#e7d5b2', 0.14);
    P.felt(0.45);
    P.layer((g, { box }) => {
      // Soft ashlar stone masonry seams
      g.strokeStyle = 'rgba(136, 108, 72, 0.22)';
      g.lineWidth = 0.04;
      for (let r = 1; r <= 4; r++) {
        const y = box.y0 + (box.h * r) / 5;
        g.beginPath(); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke();
      }
      if (isFront) {
        const cx = box.x0 + box.w * 0.5;
        const dw = box.w * 0.34;
        const dh = box.h * 0.48;
        g.fillStyle = '#5c4b9e';
        g.beginPath();
        g.moveTo(cx - dw * 0.5, 0);
        g.lineTo(cx - dw * 0.5, dh * 0.65);
        g.arc(cx, dh * 0.65, dw * 0.5, Math.PI, 0, true);
        g.lineTo(cx + dw * 0.5, 0);
        g.closePath();
        g.fill();
        // Glowing second-story castle window
        g.fillStyle = '#ffe074';
        g.beginPath();
        g.roundRect(cx - dw * 0.38, box.h * 0.60, dw * 0.76, box.h * 0.26, 0.14);
        g.fill();
      }
    }, '#ffe074', { lip: 0.65 });
    if (isFront) {
      P.glow((gc, { box }) => {
        const cx = box.x0 + box.w * 0.5;
        const dw = box.w * 0.26;
        gc.fillRect(cx - dw * 0.5, box.h * 0.62, dw, box.h * 0.22);
      });
    }
  };
}

function makeMathStopDisc(radius, paper, centerTint = '#fdf3dc') {
  const g = new THREE.Group();
  const mapleMat = paperMaterial({ color: '#f3dfb6', map: paper.map, normalMap: paper.normalMap, normalScale: 0.28 });
  const feltGrassMat = paperMaterial({ color: '#9cd184', map: paper.map, normalMap: paper.normalMap, normalScale: 0.34 });
  const deskMat = paperMaterial({ color: centerTint, map: paper.map, normalMap: paper.normalMap, normalScale: 0.26 });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.07, radius * 1.1, 0.08, 28), mapleMat);
  rim.position.y = 0.04;
  rim.receiveShadow = true;

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 1.0, 0.14, 28), feltGrassMat);
  terrace.position.y = 0.11;
  terrace.castShadow = true;
  terrace.receiveShadow = true;

  const stage = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.76, 0.12, 24), deskMat);
  stage.position.set(0, 0.20, -0.10);
  stage.castShadow = true;
  stage.receiveShadow = true;

  g.add(rim, terrace, stage);
  return g;
}

function buildStorybookPaperBack(img) {
  const sw = img.naturalWidth || img.width || 1;
  const sh = img.naturalHeight || img.height || 1;
  const scaleDown = Math.min(1, 768 / Math.max(sw, sh));
  const cw = Math.max(2, Math.round(sw * scaleDown));
  const ch = Math.max(2, Math.round(sh * scaleDown));

  const mkCanvas = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
  const sil = mkCanvas();
  const sctx = sil.getContext('2d');
  sctx.translate(cw, 0);
  sctx.scale(-1, 1);
  sctx.drawImage(img, 0, 0, cw, ch);

  const backC = mkCanvas();
  const bctx = backC.getContext('2d');
  const grad = bctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, '#ebe0cc');
  grad.addColorStop(0.52, '#dcc9a6');
  grad.addColorStop(1, '#c8af84');
  bctx.fillStyle = grad;
  bctx.fillRect(0, 0, cw, ch);

  const sheet = P2.paperSheet({ size: 512, color: '#f7ecda', seed: 77, fibres: 1.0, mottle: 0.18, grain: 0.08 });
  const pat = bctx.createPattern(sheet, 'repeat');
  if (pat) {
    bctx.save();
    bctx.globalCompositeOperation = 'multiply';
    bctx.globalAlpha = 0.62;
    bctx.fillStyle = pat;
    bctx.fillRect(0, 0, cw, ch);
    bctx.restore();
  }

  const inv = mkCanvas();
  const ictx = inv.getContext('2d');
  ictx.fillStyle = '#5a381b';
  ictx.fillRect(0, 0, cw, ch);
  ictx.globalCompositeOperation = 'destination-out';
  ictx.drawImage(sil, 0, 0);
  bctx.save();
  bctx.filter = 'blur(14px)';
  bctx.globalAlpha = 0.34;
  bctx.drawImage(inv, 0, 0);
  bctx.restore();

  bctx.globalCompositeOperation = 'destination-in';
  bctx.drawImage(sil, 0, 0);
  return backC;
}

export async function createPapercraftMathMap({ canvas, onIslandSelect, onStateChange, onSeagullCall }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(MATH_MOOD_PRESETS.day.bg);

  const camera = new THREE.PerspectiveCamera(
    28,
    (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight),
    0.5,
    180
  );

  const paper = paperTextures(renderer, { color: '#faf4e6', seed: 31, size: 512, unitsPerTile: 6, normalStrength: 2.0 });

  const lights = paperLights(scene, {
    key: MATH_MOOD_PRESETS.day.key,
    keyIntensity: MATH_MOOD_PRESETS.day.keyIntensity,
    keyDir: MATH_MOOD_PRESETS.day.keyDir,
    fill: MATH_MOOD_PRESETS.day.fill,
    fillIntensity: MATH_MOOD_PRESETS.day.fillIntensity,
    sky: MATH_MOOD_PRESETS.day.sky,
    ground: MATH_MOOD_PRESETS.day.ground,
    skyIntensity: MATH_MOOD_PRESETS.day.skyIntensity,
    shadowExtent: 34,
    mapSize: 2048,
    distance: 52,
  });
  lights.key.shadow.radius = 2.0;
  enableSoftShadows(lights.key, { softness: 0.24, maxPenumbra: 1.0, minPenumbra: 0.02, mapSize: 2048 });

  let post = null;
  try {
    post = new PaperPost(renderer, scene, camera, {
      focusBand: 0.40,
      ramp: 0.44,
      maxBlur: 7,
      taps: 24,
      edgeLine: 0.26,
      edgeLineColor: '#6d8259',
      ...MATH_MOOD_PRESETS.day.post,
    });
    post.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  } catch (err) {
    console.warn('PaperPost fallback to direct renderer:', err);
    post = null;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
  }

  const glowMaterials = [];
  const collectGlowMats = (obj) => {
    obj?.traverse?.((n) => {
      if (n.isMesh && n.material) {
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        mats.forEach((m) => {
          if (m.emissiveMap || (m.emissive && m.emissive.getHex() > 0)) {
            if (!glowMaterials.includes(m)) glowMaterials.push(m);
          }
        });
      }
    });
  };
  const trackEmissive = (mat) => {
    if (mat && mat.emissiveIntensity !== undefined && mat.emissive?.getHex() > 0) {
      if (!glowMaterials.includes(mat)) glowMaterials.push(mat);
    }
    if (Array.isArray(mat)) mat.forEach(trackEmissive);
    return mat;
  };

  // Painted Montessori craft meadow & wooden railway track plane
  const groundTex = buildMathGroundTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    metalness: 0.0,
    normalMap: paper.normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(150, 74), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.02, -4);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Wooden peg railway sleeper track dashes along train path z = 5.15
  const TRACK_Z = 5.15;
  const sleeperGeo = new THREE.BoxGeometry(0.46, 0.04, 0.86);
  const sleeperMat = paperMaterial({ color: '#d89b56', map: paper.map });
  for (let x = -30; x <= 30; x += 1.45) {
    const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
    tie.position.set(x, 0.005, TRACK_Z);
    tie.receiveShadow = true;
    scene.add(tie);
  }
  const railGeo = new THREE.BoxGeometry(62, 0.035, 0.08);
  const railMat = paperMaterial({ color: '#a86a35', map: paper.map });
  for (const rz of [TRACK_Z - 0.33, TRACK_Z + 0.33]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, 0.025, rz);
    scene.add(rail);
  }

  // Scattered folded pastel craft triangles & miniature trees in meadow
  const cardBaseOpts = { paper, thickness: 0.08, pxPerUnit: 64 };
  const sfx = new PaperSound({ volume: 0.72, spacing: 0.16, maxVoices: 6 });
  const hinges = [];
  const addPopHinge = (parent, mesh, { at = [0, 0, 0], yaw = 0, delay = 0, size = 0.45, swayAmp = 0 } = {}) => {
    const h = hinge(mesh, { at: new THREE.Vector3(...at), yaw, open: 1, delay, size });
    h.onStart = (inst) => {
      sfx.flap({ size, up: inst.open > 0.5, pan: clamp(at[0] / 30, -0.8, 0.8), seed: Math.round(Math.abs(at[0] * 17 + delay * 100)) });
    };
    parent.add(h.group);
    hinges.push({ h, swayAmp, x: at[0], z: at[2] });
    collectGlowMats(mesh);
    return h;
  };

  for (const [bx, bz, col, rot] of [
    [-20.5, -5.6, '#e87a58', 0.2],
    [-8.5, 8.2, '#f6c959', -0.4],
    [6.5, -5.8, '#53b7ec', 0.3],
    [19.5, 8.0, '#7b64b8', -0.2],
  ]) {
    const block = crossCard(shapeCraftPine(1.3, 2.0), { ...cardBaseOpts, paint: paintPastelBlock(col), seed: Math.round(bx + 100) });
    block.position.set(bx, 0, bz);
    block.rotation.y = rot;
    scene.add(block);
  }

  // Drifting Montessori Chalk Clouds + Synchronized Ground Shadows
  const cloudShadowTex = buildCloudShadowTexture();
  const cloudConfigs = [
    { x: -34, y: 11.4, z: -9.8, sx: 8.6, sz: 4.1, speed: 0.14, phase: 0.1, weight: 0.90, seed: 31 },
    { x: -16, y: 12.1, z: -5.4, sx: 6.4, sz: 3.1, speed: 0.11, phase: 1.5, weight: 0.78, seed: 32, overhead: true },
    { x:   2, y: 11.2, z: -8.6, sx: 7.4, sz: 3.5, speed: 0.13, phase: 2.8, weight: 0.85, seed: 33 },
    { x:  20, y: 11.8, z: -4.2, sx: 5.8, sz: 2.8, speed: 0.15, phase: 4.1, weight: 0.72, seed: 34, overhead: true },
    { x:  36, y: 11.1, z: -9.0, sx: 8.0, sz: 3.8, speed: 0.12, phase: 5.2, weight: 0.86, seed: 35 },
  ];
  const cloudActors = cloudConfigs.map((cfg) => {
    const c = buildPapercraftCloud(cfg.seed, cloudShadowTex, {
      shadowColor: MATH_MOOD_PRESETS.day.cloudShadowColor,
      sx: cfg.sx,
      sz: cfg.sz,
    });
    c.grp.position.set(cfg.x, cfg.y, cfg.z);
    scene.add(c.grp);
    scene.add(c.shadowMesh);
    return { ...cfg, baseY: cfg.y, mesh: c.grp, mats: c.mats, shadowMesh: c.shadowMesh, shadowMat: c.shadowMat, opacityWeight: cfg.weight };
  });

  function updateCloudAndShadows(now, dt, moodName = 'day') {
    const preset = MATH_MOOD_PRESETS[moodName] || MATH_MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const wrapHalf = 46;
    for (const cl of cloudActors) {
      cl.x += cl.speed * dt;
      if (cl.x > wrapHalf) cl.x = -wrapHalf;
      const floatY = cl.baseY + Math.sin(now * 0.42 + cl.phase) * 0.24;
      cl.mesh.position.set(cl.x, floatY, cl.z);
      const sx = cl.x + floatY * (-kx / ky);
      const sz = cl.z + floatY * (-kz / ky);
      cl.shadowMesh.position.set(sx, 0.028, sz);
      cl.shadowMat.color.set(preset.cloudShadowColor);
      cl.shadowMat.opacity = preset.cloudShadowOpacity * cl.opacityWeight;
    }
  }

  // Independent 3D Folded Origami Paper Cranes (折纸千纸鹤)
  const birdGroup = new THREE.Group();
  scene.add(birdGroup);
  const birdShadowGroup = new THREE.Group();
  scene.add(birdShadowGroup);

  const craneWingTex = buildOrigamiWingTexture();
  const craneShadowTex = buildOrigamiShadowTexture();
  const reducedMotionMedia = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let overlayPaused = false;
  const _birdProj = new THREE.Vector3();

  function createBirdFlock(id, birdConfigs, delayCfg) {
    const birds = birdConfigs.map((cfg) => {
      const bird = makePapercraftOrigamiCrane(paper, craneWingTex, craneShadowTex, {
        scale: cfg.scale,
        shadowColor: MATH_MOOD_PRESETS.day.cloudShadowColor,
        shadowOpacity: 0.22,
      });
      bird.root.rotation.order = 'YXZ';
      bird.root.visible = false;
      bird.shadowMesh.visible = false;
      birdGroup.add(bird.root);
      birdShadowGroup.add(bird.shadowMesh);
      return { ...bird, offsetLocal: cfg.offsetLocal || [0, 0, 0], phaseOffset: cfg.phaseOffset || 0 };
    });
    return {
      id,
      birds,
      active: false,
      progress: 0,
      duration: delayCfg.minDur,
      cooldown: delayCfg.initialCooldown,
      ...delayCfg,
      dir: -1,
      startX: 0,
      endX: 0,
      startZ: -1.5,
      endZ: -1.5,
      baseY: 3.4,
      arcY: 0.42,
      curveZ: 0.5,
      callTriggered: false,
      forceCall: false,
      worldPos: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      screenPos: { x: 0, y: 0, visible: false },
    };
  }

  const birdFlocks = [
    createBirdFlock('solo', [{ scale: 0.98, offsetLocal: [0, 0, 0], phaseOffset: 0.0 }], { initialCooldown: 1.4, minDelay: 7.5, maxDelay: 15.0, minDur: 7.8, maxDur: 10.6, callProb: 0.85 }),
    createBirdFlock('pair', [{ scale: 0.94, offsetLocal: [0, 0, 0], phaseOffset: 0.14 }, { scale: 0.80, offsetLocal: [-1.35, 0.25, -1.10], phaseOffset: 0.46 }], { initialCooldown: 6.4, minDelay: 14.0, maxDelay: 24.0, minDur: 8.6, maxDur: 11.4, callProb: 1.0 }),
  ];

  function launchBirdFlight(flight, { forceCall = false, initialProgress = 0 } = {}) {
    if (reducedMotionMedia?.matches) return flight;
    const anchorX = clamp(state.camX + (Math.random() - 0.5) * 4.5, -24, 24);
    const dir = Math.random() < 0.5 ? -1 : 1;
    flight.dir = dir;
    flight.startX = anchorX - dir * 19;
    flight.endX = anchorX + dir * 21;
    flight.startZ = -3.8 + Math.random() * 4.8;
    flight.endZ = clamp(flight.startZ + (Math.random() - 0.5) * 3.4, -4.8, 2.2);
    flight.baseY = 3.25 + Math.random() * 0.85;
    flight.arcY = 0.35 + Math.random() * 0.45;
    flight.curveZ = (Math.random() - 0.5) * 2.2;
    flight.duration = flight.minDur + Math.random() * (flight.maxDur - flight.minDur);
    flight.progress = clamp(initialProgress, 0, 0.85);
    flight.active = true;
    flight.callTriggered = false;
    flight.forceCall = forceCall;
    return flight;
  }

  function applyBirdWingAngles(bird, now, cycleShift) {
    const cycle = (now * 0.24 + cycleShift) % 1;
    let innerLift = 0.26;
    let outerLift = -0.18;
    let bobY = 0;

    if (cycle < 0.52) {
      const f = cycle / 0.52;
      const env = Math.sin(f * Math.PI);
      const beatPhase = now * 8.4 + cycleShift * 6.2;
      const stroke = Math.sin(beatPhase);
      innerLift = 0.10 + stroke * 0.40 * env;
      outerLift = -0.16 + Math.sin(beatPhase - 0.65) * 0.36 * env;
      bobY = -stroke * 0.04 * env;
    } else {
      const g = (cycle - 0.52) / 0.48;
      const glideWave = Math.sin(g * Math.PI * 2) * 0.03;
      innerLift = 0.26 + glideWave;
      outerLift = -0.18 - glideWave * 0.5;
      bobY = glideWave * 0.24;
    }

    bird.rightWing.innerPivot.rotation.x = -innerLift;
    bird.rightWing.outerPivot.rotation.x = -outerLift;
    bird.leftWing.innerPivot.rotation.x = innerLift;
    bird.leftWing.outerPivot.rotation.x = outerLift;
    bird.bodyGroup.position.y = bobY;
    bird.wingAngle = Number(((innerLift * 180) / Math.PI).toFixed(1));
  }

  function updateBirds(now, dt, moodName = 'day') {
    const hideAll = Boolean(reducedMotionMedia?.matches) || state.foldedFlat || overlayPaused;
    birdGroup.visible = !hideAll;
    birdShadowGroup.visible = !hideAll;
    if (hideAll) return;

    const preset = MATH_MOOD_PRESETS[moodName] || MATH_MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const baseShadowOpacity = moodName === 'night' ? 0.12 : (moodName === 'golden' ? 0.18 : 0.22);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    for (const flight of birdFlocks) {
      if (!flight.active) {
        for (const b of flight.birds) { b.root.visible = false; b.shadowMesh.visible = false; }
        flight.cooldown -= dt;
        if (flight.cooldown <= 0) launchBirdFlight(flight);
        continue;
      }

      flight.progress += dt / flight.duration;
      if (flight.progress >= 1) {
        flight.active = false;
        flight.progress = 0;
        flight.cooldown = flight.minDelay + Math.random() * (flight.maxDelay - flight.minDelay);
        for (const b of flight.birds) { b.root.visible = false; b.shadowMesh.visible = false; }
        continue;
      }

      const u = clamp(flight.progress, 0, 1);
      const edgeFade = smoothstep01(0.0, 0.08, u) * (1 - smoothstep01(0.90, 1.0, u));

      const wx = lerp(flight.startX, flight.endX, u);
      const wy = flight.baseY + Math.sin(u * Math.PI) * flight.arcY;
      const wz = lerp(flight.startZ, flight.endZ, u) + Math.sin(u * Math.PI * 2) * flight.curveZ;

      const vx = (flight.endX - flight.startX) / flight.duration;
      const vy = (Math.cos(u * Math.PI) * Math.PI * flight.arcY) / flight.duration;
      const vz = ((flight.endZ - flight.startZ) + Math.cos(u * Math.PI * 2) * Math.PI * 2 * flight.curveZ) / flight.duration;

      const yaw = Math.atan2(-vz, vx);
      const pitch = clamp(Math.atan2(vy, Math.max(0.01, Math.hypot(vx, vz))), -0.32, 0.32);
      const turnBank = clamp((Math.cos(u * Math.PI * 2) * flight.curveZ) * 0.09, -0.18, 0.18);
      const roll = flight.dir * 0.20 + turnBank;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      flight.birds.forEach((b, idx) => {
        const [ox, oy, oz] = b.offsetLocal;
        const bx = wx + ox * cosY + oz * sinY;
        const by = wy + oy;
        const bz = wz - ox * sinY + oz * cosY;

        b.root.visible = true;
        b.root.position.set(bx, by, bz);
        b.root.rotation.set(roll, yaw, pitch);
        applyBirdWingAngles(b, now, b.phaseOffset);

        const sx = bx + by * (-kx / ky);
        const sz = bz + by * (-kz / ky);
        b.shadowMesh.visible = edgeFade > 0.02;
        b.shadowMesh.position.set(sx, 0.045, sz);
        b.shadowMesh.rotation.z = yaw;
        b.shadowMat.color.set(preset.cloudShadowColor);
        b.shadowMat.opacity = baseShadowOpacity * edgeFade;

        if (idx === 0) {
          flight.worldPos = { x: Number(bx.toFixed(3)), y: Number(by.toFixed(3)), z: Number(bz.toFixed(3)) };
          flight.velocity = { x: Number(vx.toFixed(3)), y: Number(vy.toFixed(3)), z: Number(vz.toFixed(3)) };
          _birdProj.set(bx, by, bz).project(camera);
          const vis = _birdProj.z < 1 && Math.abs(_birdProj.x) <= 0.96 && Math.abs(_birdProj.y) <= 0.98;
          flight.screenPos = { x: Math.round((_birdProj.x * 0.5 + 0.5) * w), y: Math.round((-_birdProj.y * 0.5 + 0.5) * h), visible: vis };
          if (!flight.callTriggered && vis && Math.abs(_birdProj.x) <= 0.78) {
            flight.callTriggered = true;
            if (flight.forceCall || Math.random() < flight.callProb) onSeagullCall?.(flight.forceCall);
          }
        }
      });
    }
  }

  // Helper for mounting sprite cards into pop-up hinges with synced preloading
  const preloadPromises = [];
  function mountImageSprite(parentGroup, src, height = 1.6) {
    const slot = new THREE.Group();
    parentGroup.add(slot);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const backPaper = buildStorybookPaperBack(img);
        const card = imageCard(img, {
          height,
          thickness: 0.075,
          back: backPaper,
          backColor: '#dcc9a6',
          edgeColor: '#ba9d70',
          tooth: 0.50,
          paper,
          alphaTest: 0.35,
          contact: 0.14,
          rim: 0.02,
        });
        card.castShadow = true;
        slot.add(card);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = src;
    });
    preloadPromises.push(p);
    return slot;
  }

  const APPLE_SRC = '../../assets/math-map/quiz/apple-handpaint-depth-v2.webp';
  const DIGIT_SRC = (n) => `../../assets/math-map/quiz/wood-digits/wood-digit-${n}-v7.webp`;

  // Animated milestone actors driven inside tick()
  let abacusBeads = [];
  let balanceBeamPivot = null;
  let starSpirePivot = null;

  // ================= Build 5 Pop-Up Math Storybook Landmarks =================
  const stopGroups = [];
  const stopAnchors = [];
  const rayTargets = [];

  MATH_STOPS.forEach((stp, idx) => {
    const root = new THREE.Group();
    root.position.set(stp.x, 0, stp.z);
    scene.add(root);
    stopGroups.push(root);

    root.add(makeMathStopDisc(4.4, paper, idx === 4 ? '#dfd8f6' : '#fdf2d8'));

    // Layered pastel craft hills framing every stop
    const hills = layeredCard([
      { pts: shapeHill(6.4, 2.10, -0.32), paint: paintMeadowHill('#90c77c', '#c3e7a4'), z: -0.6 },
      { pts: shapeHill(5.0, 1.38,  0.26), paint: paintMeadowHill('#a6d88c', '#d5f0ba'), z: 0.42 },
    ], { ...cardBaseOpts, seed: 300 + idx * 17 });
    addPopHinge(root, hills, { at: [0, 0.24, -0.45], delay: 0.03 + idx * 0.03, size: 0.45 });

    if (idx === 0) {
      // Stop 1: Montessori Study Table + Watercolor Apple Stand + Wood Digit "1" + Blue Pencil
      const tableWrap = new THREE.Group();
      const tabletop = prismFold([[-1.35, 0.72], [1.35, 0.72], [1.35, -0.72], [-1.35, -0.72]], {
        h: 0.22,
        roof: 'flat',
        paper,
        seed: 501,
        center: true,
        paints: { wall: paintWoodPlank('#dfaa6c'), roof: paintWoodPlank('#f0c88c') },
      });
      tabletop.position.y = 0.76;
      const legMat = paperMaterial({ color: '#b8763c', map: paper.map });
      for (const [lx, lz] of [[-1.08, 0.52], [1.08, 0.52], [-1.08, -0.52], [1.08, -0.52]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.76, 8), legMat);
        leg.position.set(lx, 0.38, lz);
        leg.castShadow = true;
        tableWrap.add(leg);
      }
      // 1 single red watercolor apple + blue geometric cube on tabletop
      const appleSlot = new THREE.Group();
      appleSlot.position.set(-0.32, 0.98, 0.10);
      mountImageSprite(appleSlot, APPLE_SRC, 1.25);
      const blueCube = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), paperMaterial({ color: '#56a6e6', map: paper.map }));
      blueCube.position.set(0.66, 1.22, 0.08);
      blueCube.rotation.y = 0.32;
      blueCube.castShadow = true;
      tableWrap.add(tabletop, appleSlot, blueCube);
      addPopHinge(root, tableWrap, { at: [-0.45, 0.24, 0.28], yaw: 0.14, delay: 0.12, size: 0.55 });

      const digitOne = new THREE.Group();
      mountImageSprite(digitOne, DIGIT_SRC(1), 2.38);
      addPopHinge(root, digitOne, { at: [1.58, 0.24, 0.42], yaw: -0.16, delay: 0.18, size: 0.52 });

      const pencilProp = makeCard([[-0.12, 0], [0.12, 0], [0.12, 1.75], [0, 2.18], [-0.12, 1.75]], {
        ...cardBaseOpts, seed: 505, back: 'mirror', paint: paintPastelBlock('#4e94d4', '#f6c959'),
      });
      addPopHinge(root, pencilProp, { at: [-2.15, 0.22, 0.65], yaw: 0.24, delay: 0.24, size: 0.35, swayAmp: 0.45 });
    } else if (idx === 1) {
      // Stop 2: Twin Fruit-Basket Stall + 2 Apples + Paired Counting Beads + Wood Digit "2"
      const stall = prismFold([[-1.38, 0.92], [1.38, 0.92], [1.38, -0.92], [-1.38, -0.92]], {
        h: 0.92,
        roof: 'pyramid',
        roofH: 1.08,
        paper,
        seed: 520,
        center: true,
        paints: {
          wall: paintWoodPlank('#ecc58e'),
          roof: (P) => { P.gradient('#f07d5b', '#d15737', 0.12); P.felt(0.45); P.marks('stripe', { color: '#fff8ea', alpha: 0.55, size: 0.16 }); },
        },
      });
      const stallWrap = new THREE.Group();
      stallWrap.add(stall);
      // 2 apples proudly resting in front of stall
      const appL = new THREE.Group();
      appL.position.set(-0.54, 0.02, 1.15);
      mountImageSprite(appL, APPLE_SRC, 0.96);
      const appR = new THREE.Group();
      appR.position.set(0.42, 0.02, 1.15);
      mountImageSprite(appR, APPLE_SRC, 0.96);
      stallWrap.add(appL, appR);
      addPopHinge(root, stallWrap, { at: [-0.72, 0.24, -0.10], yaw: 0.16, delay: 0.14, size: 0.62 });

      const digitTwo = new THREE.Group();
      mountImageSprite(digitTwo, DIGIT_SRC(2), 2.35);
      addPopHinge(root, digitTwo, { at: [1.58, 0.24, 0.48], yaw: -0.18, delay: 0.20, size: 0.52 });
    } else if (idx === 2) {
      // Stop 3: Montessori Geometry Block Gate + Animated 3-Bead Abacus + Wood Digit "3"
      const abacusGate = new THREE.Group();
      const postL = boxFold({ w: 0.52, d: 0.52, wallH: 2.25, roofH: 0.02, overhang: 0, paper, seed: 540, paints: { front: paintPastelBlock('#eb7b5a'), gable: paintPastelBlock('#eb7b5a'), roof: paintPastelBlock('#f5a184') } });
      postL.position.set(-1.35, 0, 0);
      const postR = boxFold({ w: 0.52, d: 0.52, wallH: 2.25, roofH: 0.02, overhang: 0, paper, seed: 541, paints: { front: paintPastelBlock('#51a3df'), gable: paintPastelBlock('#51a3df'), roof: paintPastelBlock('#85c4f0') } });
      postR.position.set(1.35, 0, 0);
      const lintel = prismFold([[-1.78, 0.42], [1.78, 0.42], [1.78, -0.42], [-1.78, -0.42]], {
        h: 0.38,
        roof: 'pyramid',
        roofH: 0.95,
        paper,
        seed: 542,
        center: true,
        paints: {
          wall: paintPastelBlock('#f5c956'),
          roof: paintPastelBlock('#f7d87c', '#fffaf0'),
        },
      });
      lintel.position.set(0, 2.24, 0);

      // Horizontal abacus wire + 3 brightly painted wooden counting spheres
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 8), paperMaterial({ color: '#9c6334', map: paper.map }));
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 1.52, 0.06);
      abacusGate.add(postL, postR, lintel, rod);

      abacusBeads = [
        { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paperMaterial({ color: '#e86f4c', map: paper.map })), baseX: -0.62, amp: 0.22, speed: 1.8, phase: 0.0 },
        { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paperMaterial({ color: '#f6c959', map: paper.map })), baseX:  0.00, amp: 0.20, speed: 1.8, phase: 1.1 },
        { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paperMaterial({ color: '#39b6a8', map: paper.map })), baseX:  0.62, amp: 0.22, speed: 1.8, phase: 2.2 },
      ];
      for (const b of abacusBeads) {
        b.mesh.position.set(b.baseX, 1.52, 0.06);
        b.mesh.castShadow = true;
        abacusGate.add(b.mesh);
      }
      addPopHinge(root, abacusGate, { at: [-0.55, 0.24, -0.15], yaw: 0.08, delay: 0.14, size: 0.65 });

      const digitThree = new THREE.Group();
      mountImageSprite(digitThree, DIGIT_SRC(3), 2.38);
      addPopHinge(root, digitThree, { at: [1.75, 0.24, 0.72], yaw: -0.20, delay: 0.22, size: 0.52 });
    } else if (idx === 3) {
      // Stop 4: Animated Rocking Papercraft Wooden Balance Scale + "+" & "=" Craft Blocks
      const scaleWrap = new THREE.Group();
      const basePed = prismFold([[-0.82, 0.68], [0.82, 0.68], [0.64, -0.68], [-0.64, -0.68]], {
        h: 0.36, roof: 'flat', paper, seed: 560, center: true,
        paints: { wall: paintWoodPlank('#cf9254'), roof: paintWoodPlank('#edc58c') },
      });
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.88, 0.32), paperMaterial({ color: '#b9783e', map: paper.map }));
      pillar.position.set(0, 1.18, 0);
      pillar.castShadow = true;

      balanceBeamPivot = new THREE.Group();
      balanceBeamPivot.position.set(0, 2.08, 0);
      const beamBar = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.18, 0.24), paperMaterial({ color: '#7b64b8', map: paper.map }));
      beamBar.castShadow = true;
      balanceBeamPivot.add(beamBar);

      // Left heavy pan (3 red beads) & right light pan (1 teal bead)
      const panMat = paperMaterial({ color: '#f3d18d', map: paper.map });
      for (const [px, count, beadCol] of [[-1.45, 3, '#e86f4c'], [1.45, 1, '#39b6a8']]) {
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.12, 14), panMat);
        tray.position.set(px, -0.45, 0);
        tray.castShadow = true;
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 6), panMat);
        hanger.position.set(px, -0.22, 0);
        balanceBeamPivot.add(tray, hanger);
        const beadMat = paperMaterial({ color: beadCol, map: paper.map });
        for (let bi = 0; bi < count; bi++) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), beadMat);
          const bxOff = count === 1 ? 0 : (bi - 1) * 0.25;
          const byOff = bi === 1 && count === 3 ? 0.20 : 0.04;
          bead.position.set(px + bxOff, -0.26 + byOff, 0);
          bead.castShadow = true;
          balanceBeamPivot.add(bead);
        }
      }
      scaleWrap.add(basePed, pillar, balanceBeamPivot);
      addPopHinge(root, scaleWrap, { at: [-0.25, 0.24, 0.15], yaw: 0.12, delay: 0.14, size: 0.62 });

      const plusBlock = makeCard([[-0.42, 0], [0.42, 0], [0.42, 0.84], [-0.42, 0.84]], {
        ...cardBaseOpts, seed: 564, back: 'mirror', paint: paintPastelBlock('#eb7b5a', '#fffaf0', '+'),
      });
      addPopHinge(root, plusBlock, { at: [-2.10, 0.24, 0.72], yaw: 0.24, delay: 0.22, size: 0.34 });

      const eqBlock = makeCard([[-0.42, 0], [0.42, 0], [0.42, 0.84], [-0.42, 0.84]], {
        ...cardBaseOpts, seed: 565, back: 'mirror', paint: paintPastelBlock('#3bb5a8', '#fffaf0', '='),
      });
      addPopHinge(root, eqBlock, { at: [2.05, 0.24, 0.75], yaw: -0.22, delay: 0.25, size: 0.34 });
    } else {
      // Stop 5: Starry Number Observatory Castle + Spinning Golden Star Spire + Carved Wood "5"
      const castleWrap = new THREE.Group();
      const baseKeep = boxFold({
        w: 2.30, d: 1.90, wallH: 1.85, roofH: 0.85, overhang: 0.16,
        paper, seed: 580,
        paints: {
          front: paintCastleStoneWall(true),
          gable: paintCastleStoneWall(false),
          roof: (P) => { P.gradient('#5b68b8', '#3c458f', 0.12); P.felt(0.45); P.marks('star', { color: '#ffe16b', alpha: 0.65, size: 0.11 }); },
        },
      });
      baseKeep.position.z = 0.88;

      const turret = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, 2.35, 14),
        paperMaterial({ color: '#e9dec8', map: paper.map, normalMap: paper.normalMap, normalScale: 0.25 })
      );
      turret.position.set(0.62, 1.38, -0.25);
      turret.castShadow = true;

      const coneRoof = new THREE.Mesh(
        new THREE.ConeGeometry(0.92, 1.25, 12),
        paperMaterial({ color: '#4756a8', map: paper.map, normalMap: paper.normalMap, normalScale: 0.22 })
      );
      coneRoof.position.set(0.62, 3.08, -0.25);
      coneRoof.castShadow = true;

      // Brass observatory telescope poking playfully out of top tower gallery
      const scope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.085, 0.72, 10),
        paperMaterial({ color: '#f2b841', map: paper.map, roughness: 0.45 })
      );
      scope.position.set(1.18, 2.48, 0.02);
      scope.rotation.z = -1.12;
      scope.rotation.y = 0.22;

      // Spinning golden 5-point observatory star spire
      starSpirePivot = new THREE.Group();
      starSpirePivot.position.set(0.62, 3.72, -0.25);
      const starCard = makeCard(shapeStar5(0.56, 0.24, 0.44), {
        ...cardBaseOpts,
        seed: 584,
        back: 'mirror',
        paint: (P) => {
          P.gradient('#fff1a6', '#f2b538', 0.14);
          P.felt(0.35);
          P.glow((gc) => { gc.beginPath(); gc.arc(0, 0.44, 0.36, 0, Math.PI * 2); gc.fill(); });
        },
      });
      starSpirePivot.add(starCard);

      castleWrap.add(baseKeep, turret, coneRoof, scope, starSpirePivot);
      addPopHinge(root, castleWrap, { at: [-0.35, 0.24, 0.15], yaw: 0.12, delay: 0.14, size: 0.65 });

      const digitFive = new THREE.Group();
      mountImageSprite(digitFive, DIGIT_SRC(5), 2.38);
      addPopHinge(root, digitFive, { at: [-2.05, 0.24, 0.78], yaw: 0.22, delay: 0.22, size: 0.50 });
    }

    const PLAQUE_HEIGHTS = [4.55, 4.55, 4.85, 4.65, 5.45];
    const anchor = new THREE.Object3D();
    anchor.position.set(0, PLAQUE_HEIGHTS[idx] || 4.85, 0.55);
    root.add(anchor);
    stopAnchors.push(anchor);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 4.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 2.1;
    hitMesh.userData.islandIdx = idx;
    root.add(hitMesh);
    rayTargets.push(hitMesh);
  });

  // ================= True 3D Articulated Wooden Toy Block Train + Math Scholar IP =================
  const trainRoot = new THREE.Group();
  trainRoot.position.set(MATH_STOPS[0].x, 0, TRACK_Z);
  scene.add(trainRoot);

  const trainBodyPivot = new THREE.Group();
  trainBodyPivot.position.y = 0.42;
  trainRoot.add(trainBodyPivot);

  const oakMat = paperMaterial({ color: '#e6b272', map: paper.map, normalMap: paper.normalMap, normalScale: 0.34 });
  const creamMat = paperMaterial({ color: '#fbf1dc', map: paper.map, normalMap: paper.normalMap, normalScale: 0.30 });
  const lavenderMat = paperMaterial({ color: '#6b5aa8', map: paper.map, normalMap: paper.normalMap, normalScale: 0.30 });
  const coralMat = paperMaterial({ color: '#e87a58', map: paper.map, normalMap: paper.normalMap, normalScale: 0.30 });
  const woodDarkMat = paperMaterial({ color: '#7a4923', map: paper.map });

  // Solid maple base chassis + red front cowcatcher bumper (+X forward)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.22, 1.06), oakMat);
  chassis.position.set(0.04, 0.14, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 0.96, 6), coralMat);
  bumper.rotation.x = Math.PI / 2;
  bumper.position.set(1.16, 0.16, 0);
  bumper.castShadow = true;

  // Front cylindrical wooden boiler & cheerful coral chimney funnel
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.92, 14), creamMat);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.56, 0.56, 0);
  boiler.castShadow = true;

  const boilerNose = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.14, 14), lavenderMat);
  boilerNose.rotation.z = Math.PI / 2;
  boilerNose.position.set(1.02, 0.56, 0);

  const headlampMat = trackEmissive(new THREE.MeshStandardMaterial({
    color: '#ffe892',
    emissive: '#ffcf52',
    emissiveIntensity: 0.42,
    roughness: 0.4,
  }));
  const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 12), headlampMat);
  headlamp.rotation.z = Math.PI / 2;
  headlamp.position.set(1.10, 0.62, 0);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.48, 12), coralMat);
  chimney.position.set(0.74, 1.04, 0);
  chimney.castShadow = true;

  // Open lavender conductor cab surrounding the rider
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 1.02), lavenderMat);
  cabBack.position.set(-0.92, 0.68, 0);
  cabBack.castShadow = true;
  const cabSideF = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.10), lavenderMat);
  cabSideF.position.set(-0.48, 0.50, 0.48);
  cabSideF.castShadow = true;
  const cabSideB = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.10), lavenderMat);
  cabSideB.position.set(-0.48, 0.50, -0.48);
  cabSideB.castShadow = true;

  // Caboose trailing striped lavender-and-gold pennant (facing -X away from rider's waving paw)
  const flagMast = makeCard([[-0.03, 0], [0.03, 0], [0.03, 1.10], [-0.03, 1.10]], {
    ...cardBaseOpts, paint: paintWoodPlank('#8f592c'), seed: 901, thickness: 0.04, effects: 0,
  });
  flagMast.position.set(-0.96, 0.72, -0.34);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.96, 1.54, -0.34);
  const flagCard = makeCard([[0, -0.20], [0, 0.22], [-0.68, 0.01]], {
    ...cardBaseOpts,
    seed: 902,
    back: 'mirror',
    thickness: 0.04,
    paint: (P) => {
      P.fill('#f7f0ff');
      P.marks('stripe', { color: '#7b64b8', alpha: 0.88, size: 0.20 });
    },
  });
  flagPivot.add(flagCard);

  // 4 Articulated Wooden Toy Train Wheels that visibly spin during travel
  function makeTrainWheel(wx, wz) {
    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(wx, -0.14, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), woodDarkMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 10), coralMat);
    hub.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.17), creamMat);
    wheelPivot.add(tire, hub, spoke);
    trainBodyPivot.add(wheelPivot);
    return wheelPivot;
  }

  const wheels = [
    makeTrainWheel(0.68, 0.56),
    makeTrainWheel(0.68, -0.56),
    makeTrainWheel(-0.56, 0.56),
    makeTrainWheel(-0.56, -0.56),
  ];

  trainBodyPivot.add(chassis, bumper, boiler, boilerNose, headlamp, chimney, cabBack, cabSideF, cabSideB, flagMast, flagPivot);

  // Math Scholar Video-IP Rider seated inside wooden conductor cab
  const riderPivot = new THREE.Group();
  riderPivot.position.set(-0.34, 0.40, 0);
  trainBodyPivot.add(riderPivot);
  mountImageSprite(riderPivot, './assets/mascot-math-wave.webp', 1.92);

  // Soft cream watercolor locomotive steam puffs from funnel
  const steamPuffs = [];
  const steamGeo = new THREE.CircleGeometry(0.19, 10);
  const steamMat = new THREE.MeshBasicMaterial({ color: '#fffcf4', transparent: true, opacity: 0.80, side: THREE.DoubleSide });
  function spawnSteamPuff(wx, wy, wz) {
    const m = new THREE.Mesh(steamGeo, steamMat.clone());
    m.rotation.x = -Math.PI * 0.35;
    m.position.set(wx + (Math.random() - 0.5) * 0.20, wy, wz + (Math.random() - 0.5) * 0.14);
    scene.add(m);
    steamPuffs.push({ mesh: m, life: 1.0, vy: 1.3 + Math.random() * 0.4, vx: -0.35 * trainRoot.scale.x });
  }

  // ================= Interactive State & Loop =================
  const BOAT_DWELL_MS = 1500;
  const STOP_STEP_WORLD = 13.0;

  const state = {
    selectedIdx: 0,
    isSailing: false,
    foldedFlat: false,
    muted: false,
    mood: 'day',
    boatX: MATH_STOPS[0].x,
    boatZ: TRACK_Z,
    boatTargetX: MATH_STOPS[0].x,
    boatYaw: 0.12,
    camX: MATH_STOPS[0].x,
    camTargetX: MATH_STOPS[0].x,
    camVelX: 0,
    camDragging: false,
    isPanning: false,
    dragZoomCooldown: 0,
    camZoom: 0.15,
    camZoomTarget: 1,
    camDist: 38,
    rowPhase: 0,
    wheelAngle: 0,
    splashTimer: 0,
    sailStartX: MATH_STOPS[0].x,
    sailElapsed: 0,
    sailDuration: 1.85,
    sailFollowCamera: true,
    boatDwellPending: false,
    boatDwellTargetIdx: -1,
    lastSwipeThresholdPx: 100,
    lastIngressStartX: MATH_STOPS[0].x,
  };

  let boatDwellTimer = 0;

  function emitState() {
    onStateChange?.({ ...state, currentIsland: MATH_STOPS[state.selectedIdx] });
  }

  function clearBoatDwellTimer() {
    if (boatDwellTimer) {
      clearTimeout(boatDwellTimer);
      boatDwellTimer = 0;
    }
    state.boatDwellPending = false;
    state.boatDwellTargetIdx = -1;
  }

  function applyRubberBand(value, limit, maxExtra) {
    const abs = Math.abs(value);
    if (abs <= limit) return value;
    const excess = abs - limit;
    return Math.sign(value) * (limit + maxExtra * (1 - Math.exp(-excess / (maxExtra * 1.4))));
  }

  function computeSwipeThresholdPx() {
    return clamp(Math.round((canvas.clientWidth || window.innerWidth) * 0.10), 72, 130);
  }

  function computeVisibleHalfWidthAtTraveler() {
    const elevY = lerp(0.575, 0.455, state.camZoom);
    const elevZ = lerp(0.818, 0.890, state.camZoom);
    const camPosY = state.camDist * elevY;
    const camPosZ = state.camDist * elevZ;
    const distToTrain = Math.hypot(camPosY - 0.8, camPosZ - TRACK_Z);
    const halfH = distToTrain * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    return halfH * Math.max(0.8, camera.aspect || 1.4);
  }

  function summonTrainFromNegativeSpace(targetIdx) {
    if (overlayPaused || state.camDragging || state.foldedFlat || state.selectedIdx !== targetIdx) return;
    const targetX = MATH_STOPS[targetIdx].x;
    const rawDist = Math.abs(targetX - state.boatX);
    if (rawDist <= 0.35) {
      state.boatX = targetX;
      state.boatTargetX = targetX;
      state.isSailing = false;
      state.sailFollowCamera = true;
      emitState();
      return;
    }

    const offscreenMargin = computeVisibleHalfWidthAtTraveler() + 2.6;
    const dir = targetX >= state.boatX ? 1 : -1;
    const ingressStartX = rawDist > offscreenMargin ? targetX - dir * offscreenMargin : state.boatX;

    state.boatX = ingressStartX;
    state.sailStartX = ingressStartX;
    state.lastIngressStartX = Number(ingressStartX.toFixed(2));
    state.boatTargetX = targetX;
    state.sailElapsed = 0;
    state.sailDuration = clamp(Math.abs(targetX - ingressStartX) / 8.0, 1.05, 1.85);
    state.sailFollowCamera = false;
    state.isSailing = true;
    sfx.unlock();
    emitState();
  }

  function scheduleBoatDwell(targetIdx) {
    clearBoatDwellTimer();
    if (Math.abs(state.boatX - MATH_STOPS[targetIdx].x) <= 0.35) return;
    state.boatDwellPending = true;
    state.boatDwellTargetIdx = targetIdx;
    boatDwellTimer = setTimeout(() => {
      clearBoatDwellTimer();
      summonTrainFromNegativeSpace(targetIdx);
    }, BOAT_DWELL_MS);
  }

  function focusStopBySwipe(targetIdx, prevOriginIdx) {
    clearBoatDwellTimer();
    const safeIdx = clamp(targetIdx, 0, MATH_STOPS.length - 1);
    const changed = safeIdx !== prevOriginIdx;
    state.selectedIdx = safeIdx;
    state.camTargetX = MATH_STOPS[safeIdx].x;
    state.isPanning = false;
    state.dragZoomCooldown = 0;

    if (changed) {
      state.isSailing = false;
      state.sailFollowCamera = true;
      onIslandSelect?.(safeIdx, false, { source: 'swipe' });
    }
    if (Math.abs(state.boatX - MATH_STOPS[safeIdx].x) > 0.35) {
      scheduleBoatDwell(safeIdx);
    }
    emitState();
  }

  function sailTo(idx, opts = {}) {
    const { source = 'api', followCamera = true } = opts;
    clearBoatDwellTimer();
    const safeIdx = clamp(idx, 0, MATH_STOPS.length - 1);
    const targetX = MATH_STOPS[safeIdx].x;
    const prevIdx = state.selectedIdx;
    state.selectedIdx = safeIdx;
    state.camTargetX = targetX;
    state.isPanning = false;
    state.dragZoomCooldown = 0;
    state.sailFollowCamera = followCamera;

    const dist = Math.abs(targetX - state.boatX);
    if (dist > 0.35) {
      state.sailStartX = state.boatX;
      state.boatTargetX = targetX;
      state.sailElapsed = 0;
      state.sailDuration = clamp(dist / 10.5, 0.55, 2.2);
      state.isSailing = true;
      sfx.unlock();
    } else {
      state.boatX = targetX;
      state.boatTargetX = targetX;
      state.isSailing = false;
      state.sailFollowCamera = true;
    }
    emitState();
    onIslandSelect?.(safeIdx, prevIdx === safeIdx, { source });
  }

  function toggleFoldAll() {
    sfx.unlock();
    state.foldedFlat = !state.foldedFlat;
    const openVal = state.foldedFlat ? 0 : 1;
    hinges.forEach(({ h }, i) => {
      h.set(openVal, state.foldedFlat ? (i % 5) * 0.025 : (i % 5) * 0.04);
    });
    emitState();
    return state.foldedFlat;
  }

  function setMood(moodName) {
    const preset = MATH_MOOD_PRESETS[moodName] || MATH_MOOD_PRESETS.day;
    state.mood = moodName;
    scene.background.set(preset.bg);
    lights.key.color.set(preset.key);
    lights.key.intensity = preset.keyIntensity;
    lights.key.position.copy(cameraTarget).addScaledVector(new THREE.Vector3(...preset.keyDir).normalize(), 52);
    lights.fill.color.set(preset.fill);
    lights.fill.intensity = preset.fillIntensity;
    lights.sky.color.set(preset.sky);
    lights.sky.groundColor.set(preset.ground);
    lights.sky.intensity = preset.skyIntensity;
    PAPER_LIGHT.leak.value.set(preset.leak || '#73915f');

    for (const m of glowMaterials) m.emissiveIntensity = preset.glow;
    for (const cl of cloudActors) {
      cl.shadowMat.color.set(preset.cloudShadowColor);
      for (const { mat, layerScale } of cl.mats) {
        mat.color.set(preset.cloudTint);
        mat.opacity = preset.cloudOpacity * cl.opacityWeight * layerScale;
      }
    }
    for (const fl of birdFlocks) {
      for (const b of fl.birds) b.shadowMat.color.set(preset.cloudShadowColor);
    }

    if (post) {
      Object.assign(post.o, preset.post);
      post.apply();
    }
    emitState();
  }

  function setMuted(m) {
    state.muted = Boolean(m);
    sfx.muted = state.muted;
    emitState();
  }

  // Camera framing & single-step distance-gated rubber-band drag + wheel pan + click
  const cameraTarget = new THREE.Vector3(state.camX, 1.2, 0.8);
  let dragStartX = 0;
  let dragTotalDx = 0;
  let dragOriginIdx = 0;
  let dragOriginCamX = MATH_STOPS[0].x;
  let dragMoved = false;
  let wheelSnapTimer = 0;
  let wheelAccum = 0;
  let wheelSteppedInBurst = false;
  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const inputAbort = new AbortController();
  const inputSignal = inputAbort.signal;

  canvas.addEventListener('pointerdown', (e) => {
    if (overlayPaused) return;
    sfx.unlock();
    clearBoatDwellTimer();
    if (wheelSnapTimer) { clearTimeout(wheelSnapTimer); wheelSnapTimer = 0; }
    wheelAccum = 0;
    wheelSteppedInBurst = false;
    state.camDragging = true;
    dragStartX = e.clientX;
    dragTotalDx = 0;
    dragOriginIdx = state.selectedIdx;
    dragOriginCamX = MATH_STOPS[state.selectedIdx].x;
    dragMoved = false;
  }, { signal: inputSignal });

  window.addEventListener('pointermove', (e) => {
    if (!state.camDragging || overlayPaused) return;
    dragTotalDx = e.clientX - dragStartX;
    if (!dragMoved && Math.abs(dragTotalDx) > 8) {
      dragMoved = true;
      state.isPanning = true;
      state.dragZoomCooldown = 0;
    }
    if (dragMoved) {
      const rawWorldDelta = -dragTotalDx * 0.044;
      const atEdge = (dragOriginIdx === 0 && rawWorldDelta < 0) || (dragOriginIdx === MATH_STOPS.length - 1 && rawWorldDelta > 0);
      const bandedDelta = applyRubberBand(rawWorldDelta, atEdge ? 0 : STOP_STEP_WORLD, atEdge ? 3.8 : 3.4);
      state.camTargetX = dragOriginCamX + bandedDelta;
    }
  }, { signal: inputSignal });

  function finishPointerDrag(e, allowClick = true) {
    if (!state.camDragging) return;
    state.camDragging = false;
    state.isPanning = false;
    if (dragMoved) {
      const thresholdPx = computeSwipeThresholdPx();
      state.lastSwipeThresholdPx = thresholdPx;
      let step = 0;
      if (dragTotalDx <= -thresholdPx) step = 1;
      else if (dragTotalDx >= thresholdPx) step = -1;
      const targetIdx = clamp(dragOriginIdx + step, 0, MATH_STOPS.length - 1);
      if (step !== 0 && targetIdx !== dragOriginIdx) {
        state.camVelX += step * 3.5;
      }
      focusStopBySwipe(targetIdx, dragOriginIdx);
    } else if (allowClick && e && !overlayPaused) {
      const rect = canvas.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.islandIdx;
        if (typeof idx === 'number') sailTo(idx, { source: 'canvas-click' });
      }
    }
  }

  window.addEventListener('pointerup', (e) => finishPointerDrag(e, true), { signal: inputSignal });
  window.addEventListener('pointercancel', (e) => finishPointerDrag(e, false), { signal: inputSignal });

  canvas.addEventListener('wheel', (e) => {
    if (overlayPaused) return;
    e.preventDefault();
    sfx.unlock();
    const rawDelta = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(rawDelta) < 0.5) return;

    wheelAccum += rawDelta;
    if (!wheelSteppedInBurst && Math.abs(wheelAccum) >= 95) {
      wheelSteppedInBurst = true;
      const step = wheelAccum > 0 ? 1 : -1;
      const originIdx = state.selectedIdx;
      const targetIdx = clamp(originIdx + step, 0, MATH_STOPS.length - 1);
      if (targetIdx === originIdx) state.camVelX += step * 11;
      else {
        state.camVelX += step * 3.5;
        focusStopBySwipe(targetIdx, originIdx);
      }
    } else if (!wheelSteppedInBurst) {
      const originX = MATH_STOPS[state.selectedIdx].x;
      const rawWorldDelta = wheelAccum * 0.032;
      const atEdge = (state.selectedIdx === 0 && rawWorldDelta < 0) || (state.selectedIdx === MATH_STOPS.length - 1 && rawWorldDelta > 0);
      state.camTargetX = originX + applyRubberBand(rawWorldDelta, atEdge ? 0 : 4.2, 2.4);
    }

    if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      wheelSnapTimer = 0;
      wheelAccum = 0;
      wheelSteppedInBurst = false;
      state.camTargetX = MATH_STOPS[state.selectedIdx].x;
    }, 280);
  }, { passive: false, signal: inputSignal });

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (post) post.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  const _proj = new THREE.Vector3();
  function getProjectedAnchors() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    return stopAnchors.map((anchor, idx) => {
      anchor.getWorldPosition(_proj);
      _proj.project(camera);
      const visible = _proj.z < 1 && _proj.x > -1.15 && _proj.x < 1.15;
      return { idx, x: (_proj.x * 0.5 + 0.5) * w, y: (-_proj.y * 0.5 + 0.5) * h, visible };
    });
  }

  let prevTime = performance.now() * 0.001;
  let rafId = 0;

  function driveTrainChug(dt, now, dir) {
    state.rowPhase += dt * 12.0;
    state.wheelAngle -= dir * dt * 8.2;
    for (const w of wheels) w.rotation.z = state.wheelAngle;
    trainBodyPivot.position.y = 0.42 + Math.abs(Math.sin(state.rowPhase)) * 0.045;
    trainBodyPivot.rotation.z = Math.sin(state.rowPhase * 0.5) * 0.025;
    riderPivot.rotation.z = -Math.sin(state.rowPhase * 0.5) * 0.06;
    flagPivot.rotation.y = Math.sin(now * 11) * 0.28;

    state.splashTimer += dt;
    if (state.splashTimer > 0.16) {
      state.splashTimer = 0;
      spawnSteamPuff(state.boatX + dir * 0.72, 1.65, state.boatZ);
    }
  }

  function settleIdleTrain(dt, now) {
    state.boatZ = lerp(state.boatZ, TRACK_Z, clamp(dt * 4, 0, 1));
    state.boatYaw = lerpAngle(state.boatYaw, 0.12, clamp(dt * 3.5, 0, 1));
    trainBodyPivot.position.y = 0.42 + Math.sin(now * 2.4) * 0.015;
    trainBodyPivot.rotation.z = Math.sin(now * 1.4) * 0.008;
    riderPivot.rotation.z = Math.sin(now * 1.6) * 0.025;
    flagPivot.rotation.y = Math.sin(now * 4.5) * 0.14;
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    const now = performance.now() * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - prevTime));
    prevTime = now;

    for (const item of hinges) {
      if (item.swayAmp > 0) item.h.sway = windSway(now, item.x, item.z, { amp: item.swayAmp, heroHeight: 2.0 });
      item.h.update(dt);
    }

    // Landmark kinetic details: abacus beads glide, balance scale rocks, star castle spire spins
    for (const b of abacusBeads) {
      b.mesh.position.x = b.baseX + Math.sin(now * b.speed + b.phase) * b.amp;
    }
    if (balanceBeamPivot) {
      balanceBeamPivot.rotation.z = 0.14 + Math.sin(now * 1.55) * 0.10;
    }
    if (starSpirePivot) {
      starSpirePivot.rotation.y = now * 0.9;
    }

    updateCloudAndShadows(now, dt, state.mood);
    updateBirds(now, dt, state.mood);

    if (state.isSailing) {
      state.sailElapsed += dt;
      const u = clamp(state.sailElapsed / state.sailDuration, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const dir = state.boatTargetX >= state.sailStartX ? 1 : -1;
      const chugLead = dir * 1.65 * Math.sin(u * Math.PI);
      state.boatX = lerp(state.sailStartX, state.boatTargetX, ease);
      state.boatZ = TRACK_Z;
      if (state.sailFollowCamera && !state.camDragging) {
        state.camTargetX = clamp(state.boatX + chugLead, -28, 28);
      }
      const targetYaw = dir > 0 ? 0.06 : Math.PI - 0.06;
      state.boatYaw = lerpAngle(state.boatYaw, targetYaw, clamp(dt * 7.5, 0, 1));
      driveTrainChug(dt, now, dir);

      if (u >= 1) {
        state.boatX = state.boatTargetX;
        state.camTargetX = state.boatTargetX;
        state.isSailing = false;
        state.sailFollowCamera = true;
        emitState();
      }
    } else {
      settleIdleTrain(dt, now);
    }

    trainRoot.position.set(state.boatX, 0, state.boatZ);
    trainRoot.rotation.y = state.boatYaw;

    for (let i = steamPuffs.length - 1; i >= 0; i--) {
      const sp = steamPuffs[i];
      sp.life -= dt * 1.35;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.scale.setScalar(1 + (1 - sp.life) * 1.55);
      sp.mesh.material.opacity = Math.max(0, sp.life * 0.78);
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        sp.mesh.material.dispose();
        steamPuffs.splice(i, 1);
      }
    }

    // Keep wide framing during drag/dwell/travel; zoom into destination stop once settled
    state.dragZoomCooldown = Math.max(0, state.dragZoomCooldown - dt);
    const wantsWide = state.camDragging || state.isPanning || state.isSailing || state.boatDwellPending || state.dragZoomCooldown > 0 || state.foldedFlat;
    state.camZoomTarget = wantsWide ? 0 : 1;

    const zoomSpeed = state.camZoomTarget < state.camZoom ? 3.8 : 2.4;
    state.camZoom = lerp(state.camZoom, state.camZoomTarget, 1 - Math.exp(-dt * zoomSpeed));

    const wideDist = camera.aspect < 1.35 ? 43 : (camera.aspect > 1.85 ? 39 : 40.5);
    const closeDist = camera.aspect < 1.35 ? 27.5 : (camera.aspect > 1.85 ? 27.0 : 25.0);
    state.camDist = lerp(wideDist, closeDist, state.camZoom);

    const elevY = lerp(0.575, 0.455, state.camZoom);
    const elevZ = lerp(0.818, 0.890, state.camZoom);
    const targetY = lerp(1.15, 1.44, state.camZoom);
    const targetZ = lerp(0.45, 1.05, state.camZoom);
    const breathX = Math.sin(now * 0.55) * 0.16 * state.camZoom;
    const breathY = Math.cos(now * 0.42) * 0.06 * state.camZoom;

    if (state.camDragging) {
      const nextCamX = lerp(state.camX, state.camTargetX, 1 - Math.exp(-dt * 18));
      state.camVelX = clamp((nextCamX - state.camX) / Math.max(dt, 0.008), -32, 32);
      state.camX = nextCamX;
    } else {
      const k = 62;
      const c = 2 * 0.56 * Math.sqrt(62);
      const subDt = dt * 0.5;
      for (let s = 0; s < 2; s++) {
        const acc = k * (state.camTargetX - state.camX) - c * state.camVelX;
        state.camVelX += acc * subDt;
        state.camX += state.camVelX * subDt;
      }
      if (Math.abs(state.camTargetX - state.camX) < 0.012 && Math.abs(state.camVelX) < 0.04) {
        state.camX = state.camTargetX;
        state.camVelX = 0;
      }
    }

    cameraTarget.set(state.camX, targetY, targetZ);
    camera.position.set(state.camX + breathX, state.camDist * elevY + breathY, state.camDist * elevZ);
    camera.lookAt(cameraTarget);
    fitShadow(lights, cameraTarget);

    if (post) {
      post.focus.copy(cameraTarget);
      post.render(now);
    } else {
      renderer.render(scene, camera);
    }
  }

  updateCloudAndShadows(prevTime, 0, state.mood);
  tick();

  return {
    ready: Promise.all(preloadPromises),
    sailTo,
    toggleFoldAll,
    setMood,
    setMuted,
    setOverlayPaused(paused) {
      overlayPaused = Boolean(paused);
      if (overlayPaused) clearBoatDwellTimer();
    },
    getProjectedAnchors,
    getSeagullSnapshots: () =>
      birdFlocks.map((f) => ({
        id: f.id,
        active: f.active,
        dir: f.dir,
        progress: Number(f.progress.toFixed(3)),
        birdCount: f.birds.length,
        wingAngle: f.birds[0]?.wingAngle ?? 0,
        worldPos: f.worldPos,
        velocity: f.velocity,
        screenPos: f.screenPos,
      })),
    triggerSeagull: (kind = 'solo', initialProgress = 0.28) => {
      const target = birdFlocks.find((f) => f.id === kind) || birdFlocks[0];
      launchBirdFlight(target, { forceCall: true, initialProgress });
      updateBirds(performance.now() * 0.001, 0, state.mood);
      return { id: target.id, dir: target.dir, worldPos: target.worldPos, screenPos: target.screenPos };
    },
    getCloudSnapshots: () =>
      cloudActors.map((cl) => ({
        x: cl.x,
        y: cl.mesh ? cl.mesh.position.y : cl.baseY,
        z: cl.z,
        sx: cl.sx,
        sz: cl.sz,
        opacity: cl.shadowMat.opacity,
        overhead: Boolean(cl.overhead),
      })),
    getState: () => ({ ...state }),
    isSettled: () => {
      const target = state.foldedFlat ? 0 : 1;
      return hinges.every(({ h }) => !h.pending && Math.abs(h.p - target) < 0.04);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      clearBoatDwellTimer();
      if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
      inputAbort.abort();
      window.removeEventListener('resize', resize);
      if (post) post.dispose();
      renderer.dispose();
    },
  };
}
