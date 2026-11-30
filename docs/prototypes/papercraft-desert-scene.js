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

export const DESERT_STOPS = [
  { id: 'good_morning',  num: 1, word: 'Good morning!',  zh: '早上好',   title: '金色金字塔', x: -26, z: -2.0, audio: '../../assets/audio/words/good_morning.mp3' },
  { id: 'how_are_you',   num: 2, word: 'How are you?',   zh: '你好吗',   title: '绿洲帐篷池', x: -13, z:  0.8, audio: '../../assets/audio/words/how_are_you.mp3' },
  { id: 'see_you_later', num: 3, word: 'See you later!', zh: '待会儿见', title: '红砂岩拱门', x:   0, z: -1.8, audio: '../../assets/audio/words/see_you_later.mp3' },
  { id: 'good_night',    num: 4, word: 'Good night!',    zh: '晚安',     title: '星月方尖碑', x:  13, z:  0.8, audio: '../../assets/audio/words/good_night.mp3' },
  { id: 'have_fun',      num: 5, word: 'Have fun!',      zh: '玩得开心', title: '金色市集城', x:  26, z: -1.6, audio: '../../assets/audio/words/have_fun.mp3' },
];

const DESERT_MOOD_PRESETS = {
  day: {
    bg: '#f6deb4',
    key: '#fff0ce',
    keyIntensity: 3.15,
    keyDir: [-0.74, 0.92, 0.58],
    fill: '#dcecf0',
    fillIntensity: 1.02,
    sky: '#fff8e8',
    ground: '#c78c4c',
    skyIntensity: 0.58,
    leak: '#a8642c',
    glow: 0.36,
    cloudTint: '#fffaf0',
    cloudOpacity: 0.94,
    cloudShadowColor: '#8c4f24',
    cloudShadowOpacity: 0.44,
    post: {
      exposure: 1.0,
      contrast: 1.03,
      saturation: 1.05,
      tint: [1.02, 1.0, 0.97],
      shadowTint: '#7a4520',
      shadowLift: 0.025,
      haze: '#f5d9ad',
      hazeStart: 36,
      hazeEnd: 92,
      hazeAmount: 0.28,
      vignette: 0.06,
      vignetteColor: '#693616',
    },
  },
  golden: {
    bg: '#eb9c6e',
    key: '#ffb26b',
    keyIntensity: 3.4,
    keyDir: [-0.86, 0.50, 0.52],
    fill: '#d0aed8',
    fillIntensity: 0.95,
    sky: '#ffd9b0',
    ground: '#8f4f32',
    skyIntensity: 0.54,
    leak: '#9c4c24',
    glow: 1.05,
    cloudTint: '#ffe8ce',
    cloudOpacity: 0.90,
    cloudShadowColor: '#58365c',
    cloudShadowOpacity: 0.46,
    post: {
      exposure: 0.97,
      contrast: 1.05,
      saturation: 1.07,
      tint: [1.05, 0.97, 0.93],
      shadowTint: '#503258',
      shadowLift: 0.025,
      haze: '#ea9e70',
      hazeStart: 32,
      hazeEnd: 88,
      hazeAmount: 0.34,
      vignette: 0.10,
      vignetteColor: '#4c2214',
    },
  },
  night: {
    bg: '#18244a',
    key: '#b8ceff',
    keyIntensity: 1.65,
    keyDir: [-0.75, 0.72, 0.62],
    fill: '#607bb8',
    fillIntensity: 0.85,
    sky: '#3c589c',
    ground: '#1b2444',
    skyIntensity: 0.76,
    leak: '#2a3c6c',
    glow: 2.55,
    cloudTint: '#a6bce8',
    cloudOpacity: 0.62,
    cloudShadowColor: '#0e1738',
    cloudShadowOpacity: 0.42,
    post: {
      exposure: 0.98,
      contrast: 1.06,
      saturation: 1.10,
      tint: [0.96, 0.98, 1.05],
      shadowTint: '#101b42',
      shadowLift: 0.04,
      haze: '#18244c',
      hazeStart: 22,
      hazeEnd: 74,
      hazeAmount: 0.56,
      vignette: 0.14,
      vignetteColor: '#080e24',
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

// Hand-cut 2D silhouettes for desert pop-up scenery (bottom edge y = 0)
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

function shapePalmLeafCrown(w = 3.1, h = 4.0) {
  return [
    [-0.16, 0],
    [0.16, 0],
    [0.24, h * 0.52],
    [w * 0.48, h * 0.62],
    [w * 0.34, h * 0.78],
    [w * 0.45, h * 0.92],
    [0.12, h * 0.86],
    [0, h],
    [-0.12, h * 0.86],
    [-w * 0.45, h * 0.92],
    [-w * 0.34, h * 0.78],
    [-w * 0.48, h * 0.62],
    [-0.24, h * 0.52],
  ];
}

function shapeSaguaroCactus(w = 1.9, h = 3.1) {
  return [
    [-0.24, 0],
    [0.24, 0],
    [0.24, h * 0.40],
    [w * 0.44, h * 0.44],
    [w * 0.46, h * 0.74],
    [w * 0.27, h * 0.74],
    [w * 0.25, h * 0.55],
    [0.23, h * 0.56],
    [0.20, h * 0.94],
    [0, h],
    [-0.20, h * 0.94],
    [-0.22, h * 0.62],
    [-w * 0.27, h * 0.60],
    [-w * 0.29, h * 0.82],
    [-w * 0.46, h * 0.82],
    [-w * 0.44, h * 0.48],
    [-0.24, h * 0.46],
  ];
}

function shapeSunburstDisc(rInner = 1.45, rOuter = 2.05, rays = 12, cy = 2.15) {
  const pts = [];
  for (let i = 0; i < rays * 2; i++) {
    const a = (i / (rays * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? rOuter : rInner;
    pts.push([Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}

function shapeArchOuter(w = 4.2, h = 3.7) {
  const hw = w * 0.5;
  const pts = [[-hw, 0], [hw, 0], [hw, h * 0.76], [hw * 0.72, h * 0.92], [0, h], [-hw * 0.72, h * 0.92], [-hw, h * 0.76]];
  return pts;
}

function shapeArchCutout(r = 1.15, springY = 1.65) {
  const pts = [[-r, 0]];
  for (let i = 12; i >= 0; i--) {
    const a = (i / 12) * Math.PI;
    pts.push([Math.cos(a) * r, springY + Math.sin(a) * (r * 0.96)]);
  }
  pts.push([r, 0]);
  return pts;
}

function shapeCrescentMoon(R = 1.15, cy = 1.6) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI * 0.68 + (i / 14) * Math.PI * 1.42;
    pts.push([Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  for (let i = 14; i >= 0; i--) {
    const a = -Math.PI * 0.68 + (i / 14) * Math.PI * 1.42;
    pts.push([0.36 + Math.cos(a) * (R * 0.74), cy + 0.10 + Math.sin(a) * (R * 0.74)]);
  }
  return pts;
}

function shapeSphinxProfile() {
  return [
    [-1.45, 0],
    [1.45, 0],
    [1.38, 0.36],
    [0.98, 0.48],
    [1.06, 1.32],
    [0.86, 1.85],
    [0.44, 1.92],
    [0.14, 1.50],
    [-0.18, 1.05],
    [-1.08, 0.94],
    [-1.36, 0.45],
  ];
}

// Soft desert watercolor clouds + warm dusk shadow
function buildFluffyCloudTexture(seed = 1) {
  const W = 512;
  const H = 256;
  const r = P2.rng(seed * 131 + 19);

  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');

  function puff(ctx, cx, cy, rx, ry, rCol, gCol, bCol, coreA, edgeStop = 0.62) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * edgeStop * 0.45, 0, 0, rx);
    grad.addColorStop(0, `rgba(${rCol},${gCol},${bCol},${coreA.toFixed(3)})`);
    grad.addColorStop(edgeStop, `rgba(${rCol},${gCol},${bCol},${(coreA * 0.92).toFixed(3)})`);
    grad.addColorStop(0.88, `rgba(${rCol},${gCol},${bCol},${(coreA * 0.36).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rCol},${gCol},${bCol},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const belly = [
    [0.26, 0.63, 0.105, 0.088],
    [0.39, 0.65, 0.125, 0.098],
    [0.54, 0.65, 0.130, 0.100],
    [0.68, 0.63, 0.110, 0.090],
    [0.77, 0.64, 0.080, 0.068],
  ];
  for (const [nx, ny, rxN, ryN] of belly) {
    puff(tg, nx * W + (r() - 0.5) * 6, ny * H + (r() - 0.5) * 4, rxN * W, ryN * H, 248, 224, 194, 0.94, 0.66);
  }

  const body = [
    [0.24, 0.57, 0.095, 0.088],
    [0.34, 0.48, 0.115, 0.115],
    [0.46, 0.38, 0.140, 0.140],
    [0.58, 0.43, 0.128, 0.125],
    [0.69, 0.52, 0.108, 0.102],
    [0.77, 0.59, 0.080, 0.072],
    [0.41, 0.54, 0.135, 0.110],
    [0.55, 0.55, 0.135, 0.110],
  ];
  for (const [nx, ny, rxN, ryN] of body) {
    puff(tg, nx * W + (r() - 0.5) * 6, ny * H + (r() - 0.5) * 4, rxN * W, ryN * H, 255, 252, 244, 0.98, 0.68);
  }

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(2.5px)';
  g.drawImage(tmp, 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildSoftCloudShadowTexture(seed = 1) {
  const W = 256;
  const H = 160;
  const r = P2.rng(seed * 97 + 13);

  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';

  const coreCircles = [
    [0.31, 0.58, 0.115],
    [0.43, 0.43, 0.135],
    [0.56, 0.46, 0.130],
    [0.67, 0.57, 0.110],
    [0.50, 0.57, 0.142],
    [0.37, 0.61, 0.105],
  ];
  for (const [nx, ny, rn] of coreCircles) {
    tg.beginPath();
    tg.arc(nx * W + (r() - 0.5) * 4, ny * H + (r() - 0.5) * 3, rn * W, 0, Math.PI * 2);
    tg.fill();
  }

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(13px)';
  g.globalAlpha = 0.90;
  g.drawImage(tmp, 0, 0);
  g.globalAlpha = 0.72;
  g.drawImage(tmp, 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeFluffyCloud(w, h, seed, cloudTint, cloudOpacity, opacityWeight) {
  const grp = new THREE.Group();
  const mats = [];

  const frontMat = new THREE.MeshBasicMaterial({
    map: buildFluffyCloudTexture(seed),
    color: cloudTint,
    transparent: true,
    opacity: cloudOpacity * opacityWeight,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frontMat);
  frontMesh.renderOrder = 6;
  mats.push({ mat: frontMat, layerScale: 1.0 });

  const backMat = new THREE.MeshBasicMaterial({
    map: buildFluffyCloudTexture(seed + 19),
    color: cloudTint,
    transparent: true,
    opacity: cloudOpacity * opacityWeight * 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.68), backMat);
  backMesh.position.set(-w * 0.14, h * 0.08, -0.45);
  backMesh.renderOrder = 5;
  mats.push({ mat: backMat, layerScale: 0.72 });

  grp.add(backMesh, frontMesh);
  grp.rotation.x = -0.22;
  return { grp, mats };
}

// Hand-painted scalloped tortoiseshell wing wash for Desert Spotted Doves (老斑鸠)
function buildDoveWingTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Canvas X (left->right) = U (wing root -> wing tip)
  // Canvas Y (top->bottom, flipY=true) = 1 - V (leading edge -> trailing edge)
  const spanGrad = g.createLinearGradient(0, 0, W, 0);
  spanGrad.addColorStop(0.0, '#d8aa86');
  spanGrad.addColorStop(0.24, '#ba7c52');
  spanGrad.addColorStop(0.52, '#8b5436');
  spanGrad.addColorStop(0.76, '#59392b');
  spanGrad.addColorStop(1.0, '#36241d');
  g.fillStyle = spanGrad;
  g.fillRect(0, 0, W, H);

  // Subtle dusty rose-buff leading edge highlight
  const leadGrad = g.createLinearGradient(0, 0, 0, H * 0.36);
  leadGrad.addColorStop(0, 'rgba(245, 222, 198, 0.45)');
  leadGrad.addColorStop(1, 'rgba(245, 222, 198, 0)');
  g.fillStyle = leadGrad;
  g.fillRect(0, 0, W * 0.72, H * 0.36);

  // Scalloped spotted-dove (老斑鸠) tortoiseshell coverts across inner & mid wing
  const rows = [
    { y: H * 0.16, rx: 22, ry: 17, count: 6, xStart: 42, xStep: 42 },
    { y: H * 0.33, rx: 25, ry: 19, count: 6, xStart: 28, xStep: 44 },
    { y: H * 0.51, rx: 26, ry: 20, count: 6, xStart: 46, xStep: 44 },
    { y: H * 0.68, rx: 24, ry: 18, count: 5, xStart: 36, xStep: 46 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const cx = row.xStart + i * row.xStep;
      const cy = row.y + (i % 2 === 0 ? -3 : 3);
      // Warm golden-buff scalloped feather rim
      g.fillStyle = 'rgba(243, 211, 162, 0.88)';
      g.beginPath();
      g.ellipse(cx + 3, cy + 2, row.rx * 0.84, row.ry * 0.78, -0.15, 0, Math.PI * 2);
      g.fill();
      // Deep umber-espresso tortoiseshell feather center
      g.fillStyle = '#3d2215';
      g.beginPath();
      g.ellipse(cx - 2, cy - 1, row.rx * 0.64, row.ry * 0.58, -0.15, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Secondary & primary flight feather shafts and delicate pale outer fringes
  g.strokeStyle = 'rgba(42, 24, 16, 0.28)';
  g.lineWidth = 2.2;
  for (let i = 0; i < 12; i++) {
    const x = W * (0.20 + i * 0.068);
    g.beginPath();
    g.moveTo(x - 10, H * 0.42);
    g.quadraticCurveTo(x, H * 0.72, x - 14, H * 0.98);
    g.stroke();
  }
  const trailRim = g.createLinearGradient(0, H * 0.84, 0, H);
  trailRim.addColorStop(0, 'rgba(247, 232, 208, 0)');
  trailRim.addColorStop(1, 'rgba(247, 232, 208, 0.42)');
  g.fillStyle = trailRim;
  g.fillRect(W * 0.08, H * 0.84, W * 0.84, H * 0.16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Signature pearl-spotted black neck collar texture (珠颈斑鸠)
function buildDoveCollarTexture() {
  const W = 256;
  const H = 64;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  g.fillStyle = '#c59277';
  g.fillRect(0, 0, W, H);

  // Dark espresso-charcoal collar band across the nape & sides
  const bandGrad = g.createLinearGradient(0, 4, 0, H - 4);
  bandGrad.addColorStop(0, '#4f3529');
  bandGrad.addColorStop(0.24, '#241712');
  bandGrad.addColorStop(0.76, '#241712');
  bandGrad.addColorStop(1, '#5a3d30');
  g.fillStyle = bandGrad;
  g.fillRect(0, 6, W, H - 12);

  // Staggered rows of pearl-cream spots
  g.fillStyle = '#fff5e2';
  for (let row = 0; row < 3; row++) {
    const py = 18 + row * 14;
    const cols = 13;
    for (let col = 0; col < cols; col++) {
      const px = (col + (row % 2) * 0.5) * (W / cols);
      g.beginPath();
      g.ellipse(px, py, 5.2, 3.6, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Graduated dove fan tail with classic white outer corners
function buildDoveTailTexture() {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // U (x: 0..W) = center spine -> outer edge; V (y: 0..H, flipY=true) = base -> tail tip
  const horiz = g.createLinearGradient(0, 0, W, 0);
  horiz.addColorStop(0.0, '#9a684a');
  horiz.addColorStop(0.45, '#734a34');
  horiz.addColorStop(0.70, '#3a2921');
  horiz.addColorStop(1.0, '#2a1d17');
  g.fillStyle = horiz;
  g.fillRect(0, 0, W, H);

  // Creamy-white outer corner tips on spread fan rectrices
  const cornerGrad = g.createLinearGradient(W * 0.45, H * 0.58, W * 0.92, H * 0.98);
  cornerGrad.addColorStop(0, 'rgba(255, 249, 235, 0)');
  cornerGrad.addColorStop(0.35, '#fff7e6');
  cornerGrad.addColorStop(1, '#fffcf4');
  g.fillStyle = cornerGrad;
  g.beginPath();
  g.moveTo(W * 0.42, H);
  g.quadraticCurveTo(W * 0.55, H * 0.66, W, H * 0.44);
  g.lineTo(W, H);
  g.closePath();
  g.fill();

  // Subtle dark feather dividers
  g.strokeStyle = 'rgba(34, 20, 14, 0.25)';
  g.lineWidth = 2;
  for (let i = 1; i <= 5; i++) {
    const x = i * (W / 6);
    g.beginPath();
    g.moveTo(x * 0.55, 0);
    g.lineTo(x, H);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildDoveShadowTexture() {
  const W = 192;
  const H = 128;
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';
  // Plumper dove body + broad rounded wings
  tg.beginPath();
  tg.ellipse(W * 0.50, H * 0.50, W * 0.17, H * 0.34, 0, 0, Math.PI * 2);
  tg.fill();
  // Smooth rounded fan tail shadow
  tg.beginPath();
  tg.moveTo(W * 0.44, H * 0.50);
  tg.lineTo(W * 0.20, H * 0.34);
  tg.quadraticCurveTo(W * 0.14, H * 0.50, W * 0.20, H * 0.66);
  tg.closePath();
  tg.fill();

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.save();
  g.filter = 'blur(9px)';
  g.globalAlpha = 0.85;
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

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 8 });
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

function makePapercraftDesertDove(paper, textures, { scale = 0.94, shadowColor = '#8c4f24', shadowOpacity = 0.24 } = {}) {
  const { wingTex, collarTex, tailTex, shadowTex } = textures;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const breastMat = paperMaterial({ color: '#deb294', map: paper.map, normalMap: paper.normalMap, normalScale: 0.22, side: THREE.DoubleSide });
  const mantleMat = paperMaterial({ color: '#9f6945', map: paper.map, normalMap: paper.normalMap, normalScale: 0.20, side: THREE.DoubleSide });
  const headMat = paperMaterial({ color: '#cfa086', map: paper.map, normalMap: paper.normalMap, normalScale: 0.18, side: THREE.DoubleSide });
  const collarMat = paperMaterial({ color: '#ffffff', map: collarTex, normalMap: paper.normalMap, normalScale: 0.18, side: THREE.DoubleSide });
  const wingMat = paperMaterial({ color: '#ffffff', map: wingTex, normalMap: paper.normalMap, normalScale: 0.20, side: THREE.DoubleSide });
  const tailMat = paperMaterial({ color: '#ffffff', map: tailTex, normalMap: paper.normalMap, normalScale: 0.18, side: THREE.DoubleSide });
  const beakMat = paperMaterial({ color: '#453732', map: paper.map, roughness: 0.72 });
  const cereMat = paperMaterial({ color: '#f3dad0', map: paper.map, roughness: 0.78 });
  const eyeRingMat = new THREE.MeshBasicMaterial({ color: '#f6e6d0' });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#29170d' });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Plumper, cozy dove torso silhouette
  const lathePts = [
    new THREE.Vector2(0.001, -0.44),
    new THREE.Vector2(0.068, -0.32),
    new THREE.Vector2(0.132, -0.08),
    new THREE.Vector2(0.148, 0.12),
    new THREE.Vector2(0.124, 0.27),
    new THREE.Vector2(0.072, 0.38),
    new THREE.Vector2(0.001, 0.43),
  ];
  const torsoGeo = new THREE.LatheGeometry(lathePts, 16);
  torsoGeo.rotateZ(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, breastMat);
  torso.scale.set(1.0, 0.94, 1.02);
  bodyGroup.add(torso);

  const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), mantleMat);
  mantle.position.set(0.00, 0.040, 0);
  mantle.scale.set(2.20, 0.76, 0.98);
  bodyGroup.add(mantle);

  // Signature speckled pearl neck collar (珠颈斑鸠)
  const collarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.098, 0.125, 16, 1, false), collarMat);
  collarMesh.position.set(0.305, 0.082, 0);
  collarMesh.rotation.z = -1.04;
  bodyGroup.add(collarMesh);

  // Delicate rounded dove head + short slender beak with pale cere
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), headMat);
  head.position.set(0.415, 0.138, 0);
  head.scale.set(1.16, 1.0, 0.96);
  bodyGroup.add(head);

  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), cereMat);
  cere.position.set(0.495, 0.126, 0);
  cere.scale.set(1.0, 0.88, 0.92);
  bodyGroup.add(cere);

  const beakGeo = new THREE.ConeGeometry(0.022, 0.125, 10);
  beakGeo.rotateZ(-Math.PI / 2);
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0.552, 0.118, 0);
  beak.scale.set(1.0, 0.84, 0.76);
  bodyGroup.add(beak);

  const eyeRingGeo = new THREE.SphereGeometry(0.025, 8, 8);
  const eyeGeo = new THREE.SphereGeometry(0.018, 8, 8);
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(eyeRingGeo, eyeRingMat);
    ring.position.set(0.452, 0.156, s * 0.076);
    ring.scale.set(1.0, 1.0, 0.55);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.456, 0.157, s * 0.082);
    bodyGroup.add(ring, eye);
  }

  // Spread rounded fan tail with creamy-white outer corners
  const tailGeo = makeWingPanelGeometry(
    [
      [-0.36, -0.058],
      [-0.86, -0.27],
      [-0.99, -0.12],
      [-1.02, 0.0],
      [-0.99, 0.12],
      [-0.86, 0.27],
      [-0.36, 0.058],
    ],
    0.024,
    [0, 1]
  );
  const tail = new THREE.Mesh(tailGeo, tailMat);
  tail.position.set(0, 0.028, 0);
  tail.rotation.z = -0.04;
  bodyGroup.add(tail);

  // Broad rounded papercraft dove wings
  const buildSideWing = (side) => {
    const innerSpan = 0.56;
    const outerSpan = 0.78;
    const innerPivot = new THREE.Group();
    innerPivot.position.set(0.06, 0.048, side * 0.10);

    const innerGeo = makeWingPanelGeometry(
      [[0.23, 0], [0.22, side * innerSpan], [-0.20, side * innerSpan], [-0.24, 0]],
      0.028,
      [0.0, 0.52]
    );
    innerPivot.add(new THREE.Mesh(innerGeo, wingMat));

    const outerPivot = new THREE.Group();
    outerPivot.position.set(0.0, 0, side * (innerSpan - 0.02));
    innerPivot.add(outerPivot);

    const outerGeo = makeWingPanelGeometry(
      [
        [0.22, 0],
        [0.16, side * (outerSpan * 0.38)],
        [-0.02, side * (outerSpan * 0.78)],
        [-0.18, side * outerSpan],
        [-0.32, side * (outerSpan * 0.86)],
        [-0.34, side * (outerSpan * 0.46)],
        [-0.20, 0],
      ],
      0.022,
      [0.50, 1.0]
    );
    outerPivot.add(new THREE.Mesh(outerGeo, wingMat));
    bodyGroup.add(innerPivot);
    return { side, innerPivot, outerPivot };
  };

  const leftWing = buildSideWing(-1);
  const rightWing = buildSideWing(1);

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
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.70 * scale, 1.12 * scale), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.renderOrder = 3;

  return { root, bodyGroup, leftWing, rightWing, shadowMesh, shadowMat, wingAngle: 0 };
}

function buildDesertGroundTexture() {
  const W = 2048;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Warm sun-baked watercolor Sahara sand gradient
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#faebc6');
  bg.addColorStop(0.28, '#f3d091');
  bg.addColorStop(0.62, '#e6b86e');
  bg.addColorStop(1.0, '#d69d52');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const sheet = P2.paperSheet({ size: 512, color: '#fff4da', seed: 29, fibres: 0.72, mottle: 0.08, grain: 0.04 });
  const pat = g.createPattern(sheet, 'repeat');
  if (pat) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.56;
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  // Wind-swept paper-cut golden dune ripple bands
  const r = P2.rng(84);
  for (let band = 0; band < 7; band++) {
    const yBase = H * (0.20 + band * 0.115);
    g.beginPath();
    g.moveTo(0, yBase);
    for (let x = 0; x <= W; x += 64) {
      g.lineTo(x, yBase + Math.sin(x * 0.0065 + band * 1.45) * 18 + (r() - 0.5) * 5);
    }
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    g.fillStyle = band % 2 === 0 ? 'rgba(255, 248, 224, 0.14)' : 'rgba(176, 102, 38, 0.075)';
    g.fill();
  }

  const toCanvas = (x, z) => [((x + 60) / 120) * W, ((z + 32) / 64) * H];

  // Warm sandstone halos under each landmark terrace
  for (const stp of DESERT_STOPS) {
    const [cx, cy] = toCanvas(stp.x, stp.z);
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, 88, 46, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255, 244, 212, 0.42)';
    g.fill();
    g.beginPath();
    g.ellipse(cx, cy, 66, 33, 0, 0, Math.PI * 2);
    g.fillStyle = stp.id === 'how_are_you' ? 'rgba(116, 214, 200, 0.36)' : 'rgba(218, 152, 74, 0.38)';
    g.fill();
    g.restore();
  }

  // Foreground caravan dashed cream trail (z = 4.4)
  g.save();
  g.beginPath();
  const routePts = DESERT_STOPS.map((stp) => toCanvas(stp.x, 4.4));
  g.moveTo(routePts[0][0], routePts[0][1]);
  for (let i = 1; i < routePts.length; i++) {
    const mx = (routePts[i - 1][0] + routePts[i][0]) * 0.5;
    const my = (routePts[i - 1][1] + routePts[i][1]) * 0.5 + (i % 2 === 0 ? 16 : -16);
    g.quadraticCurveTo(mx, my, routePts[i][0], routePts[i][1]);
  }
  g.setLineDash([18, 14]);
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 249, 232, 0.78)';
  g.stroke();
  g.restore();

  // Subtle pop-up fold creases between spreads
  g.save();
  g.strokeStyle = 'rgba(130, 74, 26, 0.14)';
  g.lineWidth = 3;
  for (const fx of [-19.5, -6.5, 6.5, 19.5]) {
    const [cx] = toCanvas(fx, 0);
    g.beginPath();
    g.moveTo(cx, 0);
    g.lineTo(cx, H);
    g.stroke();
  }
  g.restore();

  // Printed sun-compass rose on lower left sand margin
  const [rx, ry] = toCanvas(-34, 12);
  g.save();
  g.translate(rx, ry);
  g.strokeStyle = 'rgba(130, 72, 24, 0.30)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 38, 0, Math.PI * 2);
  g.stroke();
  for (let k = 0; k < 8; k++) {
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.moveTo(0, k % 2 === 0 ? -48 : -36);
    g.lineTo(6, -12);
    g.lineTo(0, 0);
    g.closePath();
    g.fillStyle = 'rgba(150, 84, 30, 0.28)';
    g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Painters using papercraft 2D layered collage API
function paintSandDune(base = '#eab76a', accent = '#fae0a2') {
  return (P) => {
    P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.14), 0.22);
    P.felt(0.5);
    P.layer((g, { box }) => {
      g.fillStyle = accent;
      g.beginPath();
      g.ellipse(0, box.y1 * 0.72, box.w * 0.35, box.h * 0.25, 0.06, 0, Math.PI * 2);
      g.fill();
    }, accent, { lip: 0.8, shadow: 0.65 });
    P.marks('dab', { color: P2.shade(base, -0.28), alpha: 0.25, size: 0.06, density: 0.55 });
  };
}

function paintWoodPlank(col = '#d89b60') {
  return (P) => {
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.12), 0.15);
    P.felt(0.4);
    P.marks('hatch', { color: P2.shade(col, -0.35), alpha: 0.28, size: 0.08, density: 0.9 });
  };
}

function paintPyramidStone(withPortal = false) {
  return (P) => {
    P.gradient('#f7d589', '#d69745', 0.12);
    P.felt(0.48);
    // Horizontal sandstone brick courses
    P.draw((g, { box }) => {
      g.strokeStyle = 'rgba(142, 82, 28, 0.32)';
      g.lineWidth = 0.045;
      for (let r = 1; r <= 6; r++) {
        const y = box.y0 + (box.h * r) / 7;
        g.beginPath();
        g.moveTo(box.x0, y);
        g.lineTo(box.x1, y);
        g.stroke();
      }
    });
    // Gilded capstone near tip
    P.layer((g, { box }) => {
      g.fillStyle = '#ffd55a';
      g.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.78, box.w + 0.2, box.h * 0.24);
    }, '#ffd55a', { lip: 0.65 });

    if (withPortal) {
      P.layer((g, { box }) => {
        const cx = box.x0 + box.w * 0.5;
        const dw = box.w * 0.22;
        const dh = box.h * 0.28;
        g.fillStyle = '#7b4822';
        g.beginPath();
        g.roundRect(cx - dw * 0.55, 0, dw * 1.1, dh + 0.08, 0.08);
        g.fill();
        g.fillStyle = '#ffe072';
        g.beginPath();
        g.roundRect(cx - dw * 0.42, 0.05, dw * 0.84, dh - 0.02, 0.06);
        g.fill();
      }, '#ffe072', { lip: 0.6 });
      P.glow((gc, { box }) => {
        const cx = box.x0 + box.w * 0.5;
        const dw = box.w * 0.18;
        const dh = box.h * 0.24;
        gc.fillRect(cx - dw * 0.5, 0.08, dw, dh);
      });
    }
  };
}

function paintPalmFoliage() {
  return (P) => {
    P.gradient('#78cc54', '#4fa038', 0.1);
    P.felt(0.55);
    P.layer((g, { box }) => {
      g.fillStyle = '#c47b40';
      g.fillRect(-0.18, 0, 0.36, box.h * 0.55);
    }, '#c47b40', { lip: 0.7 });
    P.marks('leaf', { color: '#397b25', alpha: 0.35, size: 0.09, density: 0.6 });
  };
}

function paintCactus() {
  return (P) => {
    P.gradient('#6fc462', '#3d8f3c', 0.12);
    P.felt(0.52);
    P.marks('stripe', { color: '#2b6b29', alpha: 0.28, size: 0.09, density: 0.75 });
    // Tiny coral blossom on crown
    P.layer((g, { box }) => {
      g.fillStyle = '#f2785c';
      g.beginPath();
      g.arc(0, box.y1 - 0.16, 0.18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffe16b';
      g.beginPath();
      g.arc(0, box.y1 - 0.16, 0.08, 0, Math.PI * 2);
      g.fill();
    }, '#f2785c', { lip: 0.65 });
  };
}

function paintNomadTentWall(isFront = false) {
  return (P) => {
    P.gradient('#fff3da', '#ecd5ae', 0.14);
    P.felt(0.45);
    P.layer((g, { box }) => {
      g.fillStyle = '#e56f4c';
      g.fillRect(box.x0, box.y0 + box.h * 0.68, box.w, box.h * 0.18);
      g.fillStyle = '#3cb4a8';
      g.fillRect(box.x0, box.y0 + box.h * 0.14, box.w, box.h * 0.14);
    }, '#e56f4c', { lip: 0.65 });
    if (isFront) {
      P.layer((g, { box }) => {
        const cx = box.x0 + box.w * 0.5;
        const dw = box.w * 0.42;
        const dh = box.h * 0.66;
        g.fillStyle = '#6f4222';
        g.beginPath();
        g.moveTo(cx - dw * 0.5, 0);
        g.lineTo(cx, dh);
        g.lineTo(cx + dw * 0.5, 0);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffe074';
        g.beginPath();
        g.arc(cx, dh * 0.46, dw * 0.20, 0, Math.PI * 2);
        g.fill();
      }, '#ffe074', { lip: 0.6 });
      P.glow((gc, { box }) => {
        const cx = box.x0 + box.w * 0.5;
        gc.beginPath();
        gc.arc(cx, box.h * 0.30, box.w * 0.10, 0, Math.PI * 2);
        gc.fill();
      });
    }
  };
}

function paintNomadTentRoof() {
  return (P) => {
    P.gradient('#ee7c54', '#c9502e', 0.12);
    P.felt(0.5);
    P.marks('stripe', { color: '#fff3d6', alpha: 0.42, size: 0.14 });
  };
}

function paintDesertArchGate() {
  return (P) => {
    P.gradient('#eb9a68', '#c8683a', 0.14);
    P.felt(0.48);
    // Decorative turquoise geometric mosaic border
    P.layer((g, { box }) => {
      g.fillStyle = '#3bb5a8';
      g.fillRect(box.x0 + 0.2, box.y0 + box.h * 0.72, box.w - 0.4, box.h * 0.10);
      g.fillStyle = '#ffd964';
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.arc(i * 0.48, box.y0 + box.h * 0.77, 0.08, 0, Math.PI * 2);
        g.fill();
      }
    }, '#3bb5a8', { lip: 0.7 });
    // Glowing hanging lantern on left pillar
    P.layer((g, { box }) => {
      g.fillStyle = '#ffe378';
      g.beginPath();
      g.roundRect(box.x0 + 0.36, box.y0 + box.h * 0.34, 0.34, 0.44, 0.08);
      g.fill();
    }, '#ffe378', { lip: 0.6 });
    P.glow((gc, { box }) => {
      gc.fillRect(box.x0 + 0.38, box.y0 + box.h * 0.36, 0.30, 0.40);
    });
  };
}

function paintObeliskFace() {
  return (P) => {
    P.gradient('#fae4ae', '#e2b568', 0.12);
    P.felt(0.45);
    P.layer((g, { box }) => {
      const cx = box.x0 + box.w * 0.5;
      g.fillStyle = '#37afa4';
      for (const frac of [0.22, 0.44, 0.66]) {
        g.beginPath();
        g.roundRect(cx - box.w * 0.24, box.y0 + box.h * frac, box.w * 0.48, box.h * 0.10, 0.04);
        g.fill();
      }
      g.fillStyle = '#ffdf6b';
      g.beginPath();
      g.arc(cx, box.y0 + box.h * 0.84, box.w * 0.20, 0, Math.PI * 2);
      g.fill();
    }, '#ffdf6b', { lip: 0.65 });
    P.glow((gc, { box }) => {
      const cx = box.x0 + box.w * 0.5;
      gc.beginPath();
      gc.arc(cx, box.y0 + box.h * 0.84, box.w * 0.18, 0, Math.PI * 2);
      gc.fill();
    });
  };
}

function paintCitadelWall() {
  return (P) => {
    P.gradient('#fdf0d2', '#e9cc98', 0.15);
    P.felt(0.45);
    P.layer((g, { box }) => {
      // Grand arched turquoise doorway
      const dw = box.w * 0.30;
      const dh = box.h * 0.54;
      g.fillStyle = '#2d9f94';
      g.beginPath();
      g.moveTo(-dw * 0.5, 0);
      g.lineTo(-dw * 0.5, dh * 0.65);
      g.arc(0, dh * 0.65, dw * 0.5, Math.PI, 0, true);
      g.lineTo(dw * 0.5, 0);
      g.closePath();
      g.fill();
      // Lit upper storybook windows
      g.fillStyle = '#ffd766';
      for (const sx of [-box.w * 0.28, box.w * 0.28]) {
        g.beginPath();
        g.roundRect(sx - 0.18, box.h * 0.54, 0.36, 0.44, 0.14);
        g.fill();
      }
    }, '#ffd766', { lip: 0.7 });
    P.glow((gc, { box }) => {
      for (const sx of [-box.w * 0.28, box.w * 0.28]) {
        gc.fillRect(sx - 0.15, box.h * 0.56, 0.30, 0.40);
      }
    });
  };
}

function makeDesertStopDisc(radius, paper, isOasis = false) {
  const g = new THREE.Group();
  const outerMat = paperMaterial({ color: '#f7e1b2', map: paper.map, normalMap: paper.normalMap, normalScale: 0.30 });
  const sandMat = paperMaterial({ color: '#eab86e', map: paper.map, normalMap: paper.normalMap, normalScale: 0.36 });
  const stageMat = paperMaterial({
    color: isOasis ? '#53cdc2' : '#d99a4d',
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.26,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.07, radius * 1.1, 0.08, 28), outerMat);
  rim.position.y = 0.04;
  rim.receiveShadow = true;

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 1.0, 0.14, 28), sandMat);
  terrace.position.y = 0.11;
  terrace.castShadow = true;
  terrace.receiveShadow = true;

  const center = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.76, 0.12, 24), stageMat);
  center.position.set(isOasis ? 0.45 : 0, 0.20, isOasis ? 0.35 : -0.15);
  center.castShadow = true;
  center.receiveShadow = true;

  g.add(rim, terrace, center);
  return g;
}

export async function createPapercraftDesertMap({ canvas, onIslandSelect, onStateChange, onSeagullCall }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(DESERT_MOOD_PRESETS.day.bg);

  const camera = new THREE.PerspectiveCamera(
    28,
    (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight),
    0.5,
    180
  );

  const paper = paperTextures(renderer, { color: '#faf0db', seed: 23, size: 512, unitsPerTile: 6, normalStrength: 2.0 });

  const lights = paperLights(scene, {
    key: DESERT_MOOD_PRESETS.day.key,
    keyIntensity: DESERT_MOOD_PRESETS.day.keyIntensity,
    keyDir: DESERT_MOOD_PRESETS.day.keyDir,
    fill: DESERT_MOOD_PRESETS.day.fill,
    fillIntensity: DESERT_MOOD_PRESETS.day.fillIntensity,
    sky: DESERT_MOOD_PRESETS.day.sky,
    ground: DESERT_MOOD_PRESETS.day.ground,
    skyIntensity: DESERT_MOOD_PRESETS.day.skyIntensity,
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
      edgeLineColor: '#b38b5c',
      ...DESERT_MOOD_PRESETS.day.post,
    });
    post.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  } catch (err) {
    console.warn('PaperPost fallback to direct renderer:', err);
    post = null;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
  }

  const sfx = new PaperSound({ volume: 0.62, spacing: 0.26, maxVoices: 6 });

  const groundTex = buildDesertGroundTexture();
  const groundMat = paperMaterial({ color: '#ffffff', map: groundTex, normalMap: paper.normalMap, normalScale: 0.30 });
  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(120, 64), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.receiveShadow = true;
  scene.add(groundPlane);

  const hinges = [];
  const windItems = [];
  const pinwheelRotors = [];
  const glowMaterials = [];

  function collectGlowMats(obj) {
    obj.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (m.emissiveMap || (m.emissive && m.emissive.getHex() > 0)) {
            glowMaterials.push(m);
          }
        }
      }
    });
  }

  function addPopHinge(parent, child, { at = [0, 0, 0], yaw = 0, delay = 0, size = 0.45, swayAmp = 0 } = {}) {
    const h = hinge(child, { at: new THREE.Vector3(...at), yaw, open: 1, delay, size });
    h.onStart = (inst) => {
      sfx.flap({ size, up: inst.open > 0.5, pan: clamp(at[0] / 30, -0.8, 0.8), seed: Math.round(Math.abs(at[0] * 17 + delay * 100)) });
    };
    parent.add(h.group);
    hinges.push({ h, x: at[0], z: at[2], swayAmp });
    if (swayAmp > 0) windItems.push({ h, x: at[0], z: at[2], swayAmp });
    collectGlowMats(child);
    return h;
  }

  // Sunlit puffy watercolor clouds + warm desert shadows
  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);
  const cloudShadowGroup = new THREE.Group();
  scene.add(cloudShadowGroup);
  const cloudShadowGeo = new THREE.PlaneGeometry(1, 1);
  cloudShadowGeo.rotateX(-Math.PI / 2);

  const CLOUD_CONFIGS = [
    { x: -34, y: 7.4, z: -2.4, w: 6.2, h: 3.1, speed: 0.70, phase: 0.2, opacityWeight: 1.0, shadowScale: 1.15, overhead: true, seed: 10 },
    { x: -20, y: 7.9, z: -1.8, w: 7.0, h: 3.4, speed: 0.54, phase: 1.4, opacityWeight: 0.96, shadowScale: 1.22, overhead: true, seed: 12 },
    { x: -5,  y: 7.2, z: -2.6, w: 5.8, h: 2.9, speed: 0.64, phase: 2.5, opacityWeight: 0.94, shadowScale: 1.14, overhead: true, seed: 14 },
    { x: 10,  y: 8.1, z: -1.6, w: 7.4, h: 3.5, speed: 0.48, phase: 3.7, opacityWeight: 0.96, shadowScale: 1.24, overhead: true, seed: 16 },
    { x: 25,  y: 7.3, z: -2.4, w: 6.0, h: 3.0, speed: 0.58, phase: 4.8, opacityWeight: 0.95, shadowScale: 1.16, overhead: true, seed: 18 },
    { x: -26, y: 8.8, z: -7.5, w: 8.4, h: 3.9, speed: 0.36, phase: 0.9, opacityWeight: 0.88, shadowScale: 1.32, overhead: false, seed: 20 },
    { x: 2,   y: 9.2, z: -8.6, w: 9.0, h: 4.1, speed: 0.32, phase: 2.8, opacityWeight: 0.85, shadowScale: 1.35, overhead: false, seed: 22 },
    { x: 30,  y: 8.7, z: -7.2, w: 7.8, h: 3.6, speed: 0.40, phase: 4.5, opacityWeight: 0.88, shadowScale: 1.28, overhead: false, seed: 24 },
  ];

  const cloudActors = CLOUD_CONFIGS.map((cfg) => {
    const minX = -56;
    const maxX = 56;
    let mesh = null;
    let mats = [];
    if (cfg.overhead) {
      const built = makeFluffyCloud(cfg.w, cfg.h, cfg.seed, DESERT_MOOD_PRESETS.day.cloudTint, DESERT_MOOD_PRESETS.day.cloudOpacity, cfg.opacityWeight);
      mesh = built.grp;
      mats = built.mats;
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      cloudGroup.add(mesh);
    }

    const shadowTex = buildSoftCloudShadowTexture(cfg.seed + 5);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      color: DESERT_MOOD_PRESETS.day.cloudShadowColor,
      transparent: true,
      premultipliedAlpha: true,
      blending: THREE.MultiplyBlending,
      opacity: DESERT_MOOD_PRESETS.day.cloudShadowOpacity * cfg.opacityWeight,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowMesh = new THREE.Mesh(cloudShadowGeo, shadowMat);
    shadowMesh.renderOrder = 2;
    cloudShadowGroup.add(shadowMesh);

    return { ...cfg, minX, maxX, mesh, mats, shadowMesh, shadowMat, baseY: cfg.y, shadowW: cfg.w * 0.98 * cfg.shadowScale, shadowD: cfg.h * 1.15 * cfg.shadowScale, sx: cfg.x, sz: cfg.z };
  });

  function updateCloudAndShadows(now, dt, moodName = 'day') {
    const preset = DESERT_MOOD_PRESETS[moodName] || DESERT_MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const stretch = clamp(1 / Math.max(0.58, ky), 1.0, 1.45);

    for (const cl of cloudActors) {
      if (dt > 0) {
        cl.x += cl.speed * dt;
        if (cl.x > cl.maxX) cl.x = cl.minX + (cl.x - cl.maxX);
      }
      const cy = cl.baseY + Math.sin(now * 0.6 + cl.phase) * 0.18;
      if (cl.mesh) cl.mesh.position.set(cl.x, cy, cl.z);

      const sx = cl.x + cy * (-kx / ky);
      const sz = cl.z + cy * (-kz / ky);
      cl.sx = sx;
      cl.sz = sz;
      cl.shadowMesh.position.set(sx, 0.035, sz);
      cl.shadowMesh.scale.set(cl.shadowW * stretch, 1, cl.shadowD * (0.95 + (stretch - 1) * 0.35));

      const fadeX = 1 - smoothstep01(45, 56, Math.abs(sx));
      const fadeZ = 1 - smoothstep01(20, 29, Math.abs(sz));
      cl.shadowMat.opacity = preset.cloudShadowOpacity * cl.opacityWeight * fadeX * fadeZ;
      cl.shadowMesh.visible = cl.shadowMat.opacity > 0.004;
    }
  }

  // Independent 3D Desert Spotted Doves (老斑鸠 — tortoiseshell wings, pearl collar & gliding wingbeats)
  const birdGroup = new THREE.Group();
  scene.add(birdGroup);
  const birdShadowGroup = new THREE.Group();
  scene.add(birdShadowGroup);

  const doveTextures = {
    wingTex: buildDoveWingTexture(),
    collarTex: buildDoveCollarTexture(),
    tailTex: buildDoveTailTexture(),
    shadowTex: buildDoveShadowTexture(),
  };
  const reducedMotionMedia = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let overlayPaused = false;
  const _birdProj = new THREE.Vector3();

  function createBirdFlock(id, birdConfigs, delayCfg) {
    const birds = birdConfigs.map((cfg) => {
      const bird = makePapercraftDesertDove(paper, doveTextures, {
        scale: cfg.scale,
        shadowColor: DESERT_MOOD_PRESETS.day.cloudShadowColor,
        shadowOpacity: 0.25,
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
      baseY: 3.45,
      arcY: 0.45,
      curveZ: 0.6,
      callTriggered: false,
      forceCall: false,
      worldPos: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      screenPos: { x: 0, y: 0, visible: false },
    };
  }

  const birdFlocks = [
    createBirdFlock('solo', [{ scale: 1.0, offsetLocal: [0, 0, 0], phaseOffset: 0.0 }], { initialCooldown: 1.4, minDelay: 7.0, maxDelay: 15.5, minDur: 7.4, maxDur: 10.2, callProb: 0.85 }),
    createBirdFlock('pair', [{ scale: 0.96, offsetLocal: [0, 0, 0], phaseOffset: 0.14 }, { scale: 0.82, offsetLocal: [-1.35, 0.26, -1.10], phaseOffset: 0.48 }], { initialCooldown: 6.2, minDelay: 13.5, maxDelay: 23.0, minDur: 8.4, maxDur: 11.2, callProb: 1.0 }),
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
    flight.baseY = 3.15 + Math.random() * 0.85;
    flight.arcY = 0.35 + Math.random() * 0.50;
    flight.curveZ = (Math.random() - 0.5) * 2.2;
    flight.duration = flight.minDur + Math.random() * (flight.maxDur - flight.minDur);
    flight.progress = clamp(initialProgress, 0, 0.85);
    flight.active = true;
    flight.callTriggered = false;
    flight.forceCall = forceCall;
    return flight;
  }

  function applyBirdWingAngles(bird, now, cycleShift) {
    // Dove flight: brisk clipped wingbeats alternating with graceful shallow-V glide
    const cycle = (now * 0.28 + cycleShift) % 1;
    let innerLift = 0.28;
    let outerLift = -0.18;
    let bobY = 0;

    if (cycle < 0.58) {
      const f = cycle / 0.58;
      const env = Math.sin(f * Math.PI);
      const beatPhase = now * 11.8 + cycleShift * 6.2;
      const stroke = Math.sin(beatPhase);
      innerLift = 0.10 + stroke * 0.48 * env;
      outerLift = -0.16 + Math.sin(beatPhase - 0.68) * 0.44 * env;
      bobY = -stroke * 0.042 * env;
    } else {
      const g = (cycle - 0.58) / 0.42;
      const glideWave = Math.sin(g * Math.PI * 2) * 0.032;
      innerLift = 0.28 + glideWave;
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

    const preset = DESERT_MOOD_PRESETS[moodName] || DESERT_MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const baseShadowOpacity = moodName === 'night' ? 0.10 : (moodName === 'golden' ? 0.18 : 0.23);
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
      const roll = flight.dir * 0.22 + turnBank;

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

  // ================= Build 5 Pop-Up Golden Desert Landmarks =================
  const stopGroups = [];
  const stopAnchors = [];
  const rayTargets = [];
  const cardBaseOpts = { paper, thickness: 0.08, pxPerUnit: 64 };

  DESERT_STOPS.forEach((stp, idx) => {
    const root = new THREE.Group();
    root.position.set(stp.x, 0, stp.z);
    scene.add(root);
    stopGroups.push(root);

    root.add(makeDesertStopDisc(4.4, paper, idx === 1));

    // Layered ochre sand dunes framing the backdrop of every stop
    const dunes = layeredCard([
      { pts: shapeHill(6.4, 2.20, -0.35), paint: paintSandDune('#de9c52', '#f7d89c'), z: -0.6 },
      { pts: shapeHill(5.0, 1.45, 0.28),  paint: paintSandDune('#ebb46a', '#fde4aa'), z: 0.45 },
    ], { ...cardBaseOpts, seed: 200 + idx * 17 });
    addPopHinge(root, dunes, { at: [0, 0.24, -0.45], delay: 0.03 + idx * 0.03, size: 0.45 });

    if (idx === 0) {
      // Stop 1: Folded 3D Great Golden Pyramid + Radiant Sunburst + Date Palms
      const sunCard = makeCard(shapeSunburstDisc(1.25, 1.85, 12, 1.95), {
        ...cardBaseOpts,
        seed: 600,
        back: 'mirror',
        paint: (P) => {
          P.gradient('#ffe375', '#f29e38', 0.15);
          P.felt(0.4);
          P.glow((gc) => { gc.beginPath(); gc.arc(0, 1.95, 1.0, 0, Math.PI * 2); gc.fill(); });
        },
      });
      addPopHinge(root, sunCard, { at: [1.55, 0.24, -0.95], yaw: -0.14, delay: 0.10, size: 0.48, swayAmp: 0.35 });

      const pyramidFp = [[-1.55, 1.45], [1.55, 1.45], [1.55, -1.45], [-1.55, -1.45]];
      const pyramid = prismFold(pyramidFp, {
        h: 0.26,
        roof: 'pyramid',
        roofH: 3.15,
        paper,
        seed: 601,
        center: true,
        paints: {
          wall: paintSandDune('#d69444', '#f6d288'),
          roof: [paintPyramidStone(true), paintPyramidStone(false), paintPyramidStone(false), paintPyramidStone(false)],
        },
      });
      addPopHinge(root, pyramid, { at: [-0.25, 0.25, 0.25], yaw: 0.16, delay: 0.15, size: 0.68 });

      const palmA = crossCard(shapePalmLeafCrown(2.7, 3.6), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 602 });
      addPopHinge(root, palmA, { at: [-2.25, 0.22, -0.35], yaw: 0.26, delay: 0.22, size: 0.42, swayAmp: 0.9 });

      const palmB = crossCard(shapePalmLeafCrown(2.3, 2.95), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 603 });
      addPopHinge(root, palmB, { at: [2.15, 0.22, 0.72], yaw: -0.28, delay: 0.26, size: 0.36, swayAmp: 0.85 });
    } else if (idx === 1) {
      // Stop 2: Oasis Turquoise Pool + Hexagonal Nomad Pavilion Tent + Date Palms
      const tentFp = [
        [-1.05, 0.92], [1.05, 0.92], [1.35, 0.0],
        [1.05, -0.92], [-1.05, -0.92], [-1.35, 0.0],
      ];
      const tent = prismFold(tentFp, {
        h: 1.50,
        roof: 'pyramid',
        roofH: 1.55,
        paper,
        seed: 620,
        center: true,
        paints: {
          wall: [paintNomadTentWall(true), paintNomadTentWall(false), paintNomadTentWall(false), paintNomadTentWall(false), paintNomadTentWall(false), paintNomadTentWall(false)],
          roof: paintNomadTentRoof(),
        },
      });
      addPopHinge(root, tent, { at: [-0.95, 0.25, -0.15], yaw: 0.22, delay: 0.15, size: 0.62 });

      const palm = crossCard(shapePalmLeafCrown(2.8, 3.75), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 621 });
      addPopHinge(root, palm, { at: [1.95, 0.22, -0.25], yaw: -0.35, delay: 0.22, size: 0.44, swayAmp: 0.9 });

      const reedBush = makeCard(shapeHill(1.85, 0.95, 0.12, 10), { ...cardBaseOpts, paint: paintSandDune('#63b859', '#9be27a'), seed: 622 });
      addPopHinge(root, reedBush, { at: [2.05, 0.22, 1.05], yaw: -0.22, delay: 0.27, size: 0.28, swayAmp: 0.6 });
    } else if (idx === 2) {
      // Stop 3: Terracotta Desert Arch Gate + Paired Saguaro Cacti
      const archGate = makeCard(shapeArchOuter(4.0, 3.45), {
        ...cardBaseOpts,
        holes: [shapeArchCutout(1.12, 1.55)],
        paint: paintDesertArchGate(),
        seed: 640,
        back: 'mirror',
      });
      addPopHinge(root, archGate, { at: [0, 0.25, -0.1], yaw: 0.08, delay: 0.14, size: 0.68 });

      const cactusA = crossCard(shapeSaguaroCactus(1.8, 2.95), { ...cardBaseOpts, paint: paintCactus(), seed: 641 });
      addPopHinge(root, cactusA, { at: [-2.15, 0.22, 0.72], yaw: 0.25, delay: 0.22, size: 0.40, swayAmp: 0.45 });

      const cactusB = crossCard(shapeSaguaroCactus(1.5, 2.40), { ...cardBaseOpts, paint: paintCactus(), seed: 642 });
      addPopHinge(root, cactusB, { at: [2.15, 0.22, 0.55], yaw: -0.30, delay: 0.25, size: 0.36, swayAmp: 0.42 });
    } else if (idx === 3) {
      // Stop 4: Golden Sandstone Obelisk + Storybook Sphinx + Glowing Crescent Moon
      const obeliskFp = [[-0.65, 0.65], [0.65, 0.65], [0.55, -0.65], [-0.55, -0.65]];
      const obelisk = prismFold(obeliskFp, {
        h: 3.45,
        roof: 'pyramid',
        roofH: 0.92,
        paper,
        seed: 660,
        center: true,
        paints: {
          wall: paintObeliskFace(),
          roof: (P) => { P.gradient('#ffe272', '#dfa024', 0.15); P.felt(0.4); },
        },
      });
      addPopHinge(root, obelisk, { at: [-0.95, 0.25, -0.15], yaw: 0.14, delay: 0.14, size: 0.72 });

      const sphinx = makeCard(shapeSphinxProfile(), {
        ...cardBaseOpts,
        seed: 661,
        back: 'mirror',
        paint: (P) => {
          P.gradient('#f5d08a', '#d49546', 0.15);
          P.felt(0.48);
          P.layer((g) => {
            // Striped headdress
            g.fillStyle = '#33a89d';
            g.fillRect(0.44, 1.38, 0.60, 0.14);
            g.fillRect(0.48, 1.62, 0.52, 0.12);
            // Friendly eye & blush
            g.fillStyle = '#472c16';
            g.beginPath(); g.arc(0.94, 1.60, 0.055, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#eb7c5c';
            g.beginPath(); g.arc(0.92, 1.46, 0.08, 0, Math.PI * 2); g.fill();
          }, '#33a89d', { lip: 0.65 });
        },
      });
      addPopHinge(root, sphinx, { at: [1.15, 0.24, 0.55], yaw: -0.18, delay: 0.21, size: 0.48 });

      const moon = makeCard(shapeCrescentMoon(1.05, 1.45), {
        ...cardBaseOpts,
        seed: 662,
        back: 'mirror',
        paint: (P) => {
          P.gradient('#fff1a6', '#f2bd3a', 0.12);
          P.felt(0.35);
          P.glow((gc) => { gc.beginPath(); gc.arc(-0.2, 1.45, 0.8, 0, Math.PI * 2); gc.fill(); });
        },
      });
      addPopHinge(root, moon, { at: [1.65, 0.24, -0.75], yaw: -0.12, delay: 0.26, size: 0.44, swayAmp: 0.3 });
    } else {
      // Stop 5: Golden Bazaar Citadel + Spinning Desert Pinwheel + Bunting Banner
      const citadel = boxFold({
        w: 2.35, d: 1.95, wallH: 2.25, roofH: 1.15, overhang: 0.18,
        paper, seed: 680,
        paints: {
          front: paintCitadelWall(),
          gable: paintSandDune('#f4dba6', '#ffeecb'),
          roof: (P) => { P.gradient('#f28b5b', '#cc5834', 0.12); P.felt(0.48); P.marks('scallop', { color: '#ffd966', alpha: 0.5, size: 0.12 }); },
        },
      });
      citadel.position.z = 0.95;

      const rotor = new THREE.Group();
      rotor.position.set(1.55, 2.25, 0.25);
      for (let b = 0; b < 4; b++) {
        const blade = makeCard([[-0.16, 0], [0.16, 0], [0.22, 1.25], [-0.22, 1.25]], {
          ...cardBaseOpts,
          seed: 685 + b,
          back: 'mirror',
          effects: 0,
          paint: (P) => {
            P.fill(b % 2 === 0 ? '#ffd863' : '#4ec7ba');
            P.marks('stripe', { color: '#fff8ea', alpha: 0.45, size: 0.16 });
          },
        });
        blade.rotation.z = (b * Math.PI) / 2;
        rotor.add(blade);
      }
      citadel.add(rotor);
      pinwheelRotors.push(rotor);

      const cWrap = new THREE.Group();
      cWrap.add(citadel);
      addPopHinge(root, cWrap, { at: [-0.25, 0.25, 0.15], yaw: 0.12, delay: 0.14, size: 0.65 });

      const cactus = crossCard(shapeSaguaroCactus(1.55, 2.45), { ...cardBaseOpts, paint: paintCactus(), seed: 689 });
      addPopHinge(root, cactus, { at: [-2.1, 0.22, 0.72], yaw: 0.25, delay: 0.24, size: 0.38, swayAmp: 0.45 });
    }

    const PLAQUE_HEIGHTS = [4.95, 4.95, 4.80, 5.25, 4.95];
    const anchor = new THREE.Object3D();
    anchor.position.set(0, PLAQUE_HEIGHTS[idx] || 4.95, 0.55);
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

  // ================= True 3D Articulated Papercraft Storybook Camel + Beaver Rider =================
  const camelRoot = new THREE.Group();
  camelRoot.position.set(DESERT_STOPS[0].x, 0, 4.65);
  scene.add(camelRoot);

  const camelBodyPivot = new THREE.Group();
  camelBodyPivot.position.y = 1.06;
  camelRoot.add(camelBodyPivot);

  const camelCoatMat = paperMaterial({ color: '#e6ae65', map: paper.map, normalMap: paper.normalMap, normalScale: 0.44 });
  const camelLightMat = paperMaterial({ color: '#f6d59e', map: paper.map, normalMap: paper.normalMap, normalScale: 0.34 });
  const hoofMat = paperMaterial({ color: '#7a4b25', map: paper.map });

  // Torso barrel
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.56, 8), camelCoatMat);
  torsoMesh.rotation.z = Math.PI / 2;
  torsoMesh.scale.set(1.0, 1.0, 0.92);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;

  // Rounded single storybook camel hump
  const humpMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), camelCoatMat);
  humpMesh.position.set(-0.04, 0.34, 0);
  humpMesh.scale.set(1.18, 0.92, 0.85);
  humpMesh.castShadow = true;

  // Woven terracotta & turquoise nomad saddle blanket
  const saddleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.14, 0.96),
    paperMaterial({ color: '#e46f4e', map: paper.map })
  );
  saddleBase.position.set(-0.04, 0.48, 0);
  saddleBase.castShadow = true;

  function paintSaddleRug() {
    return (P) => {
      P.fill('#e87854');
      P.marks('stripe', { color: '#3bc2b5', alpha: 0.85, size: 0.14 });
      P.layer((g, { box }) => {
        g.fillStyle = '#ffd666';
        g.fillRect(box.x0, box.y0, box.w, 0.12);
      }, '#ffd666', { lip: 0.5 });
    };
  }
  const rugFront = makeCard([[-0.44, -0.34], [0.44, -0.34], [0.40, 0.16], [-0.40, 0.16]], {
    ...cardBaseOpts, thickness: 0.045, paint: paintSaddleRug(), seed: 801, back: 'mirror',
  });
  rugFront.position.set(-0.04, 0.24, 0.46);
  rugFront.rotation.x = -0.14;

  const rugBack = makeCard([[-0.44, -0.34], [0.44, -0.34], [0.40, 0.16], [-0.40, 0.16]], {
    ...cardBaseOpts, thickness: 0.045, paint: paintSaddleRug(), seed: 802, back: 'mirror',
  });
  rugBack.position.set(-0.04, 0.24, -0.46);
  rugBack.rotation.x = 0.14;

  // Articulated nodding curved neck & smiling camel head (+X forward)
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.64, 0.12, 0);
  const lowerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.62, 8), camelCoatMat);
  lowerNeck.position.set(0.18, 0.18, 0);
  lowerNeck.rotation.z = -0.78;
  lowerNeck.castShadow = true;

  const upperNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.64, 8), camelCoatMat);
  upperNeck.position.set(0.38, 0.58, 0);
  upperNeck.rotation.z = 0.12;
  upperNeck.castShadow = true;

  const camelHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), camelCoatMat);
  camelHead.position.set(0.50, 0.90, 0);
  camelHead.scale.set(1.28, 0.92, 0.88);
  camelHead.castShadow = true;

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), camelLightMat);
  snout.position.set(0.70, 0.86, 0);
  snout.scale.set(1.1, 0.82, 0.86);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#3b2110' });
  const earGeo = new THREE.ConeGeometry(0.065, 0.16, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(0.54, 0.96, side * 0.185);
    const ear = new THREE.Mesh(earGeo, camelCoatMat);
    ear.position.set(0.38, 1.09, side * 0.15);
    ear.rotation.z = 0.25;
    ear.rotation.x = side * 0.35;
    neckPivot.add(eye, ear);
  }
  // Crimson bridle collar + decorative pom-pom
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 6, 14), paperMaterial({ color: '#e55c3c', map: paper.map }));
  collar.position.set(0.36, 0.44, 0);
  collar.rotation.x = Math.PI / 2;

  neckPivot.add(lowerNeck, upperNeck, camelHead, snout, collar);

  // Articulated swishing tail (-X)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.78, 0.12, 0);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.56, 6), camelCoatMat);
  tailStem.position.set(-0.10, -0.24, 0);
  tailStem.rotation.z = -0.35;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), hoofMat);
  tailTuft.position.set(-0.20, -0.50, 0);
  tailPivot.add(tailStem, tailTuft);

  // Fluttering caravan pennant
  const flagMast = makeCard([[-0.03, 0], [0.03, 0], [0.03, 1.05], [-0.03, 1.05]], {
    ...cardBaseOpts, paint: paintWoodPlank('#9b5c2d'), seed: 805, thickness: 0.04, effects: 0,
  });
  flagMast.position.set(-0.78, 0.34, -0.32);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.78, 1.12, -0.32);
  const flagCard = makeCard([[0, -0.20], [0, 0.24], [-0.68, 0.02]], {
    ...cardBaseOpts,
    seed: 806,
    back: 'mirror',
    thickness: 0.04,
    paint: (P) => {
      P.fill('#fff4db');
      P.marks('stripe', { color: '#e86f4c', alpha: 0.85, size: 0.20 });
    },
  });
  flagPivot.add(flagCard);

  // 4 Articulated walking camel legs pivoted at hip/shoulder
  function makeCamelLeg(lx, lz) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, -0.14, lz);
    const legCol = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.82, 0.15), camelCoatMat);
    legCol.position.y = -0.41;
    legCol.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.19), hoofMat);
    hoof.position.set(0.03, -0.84, 0);
    hoof.castShadow = true;
    legPivot.add(legCol, hoof);
    camelBodyPivot.add(legPivot);
    return legPivot;
  }

  const legFL = makeCamelLeg(0.46, 0.27);
  const legFR = makeCamelLeg(0.46, -0.27);
  const legBL = makeCamelLeg(-0.48, 0.27);
  const legBR = makeCamelLeg(-0.48, -0.27);

  camelBodyPivot.add(torsoMesh, humpMesh, saddleBase, rugFront, rugBack, neckPivot, tailPivot, flagMast, flagPivot);

  // Warm caramel little beaver pop-up rider with handmade kraft cardstock back
  const beaverRiderPivot = new THREE.Group();
  beaverRiderPivot.position.set(-0.04, 0.36, 0);
  camelBodyPivot.add(beaverRiderPivot);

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
    grad.addColorStop(0, '#e8d2ad');
    grad.addColorStop(0.52, '#d8bc8e');
    grad.addColorStop(1, '#c5a270');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, cw, ch);

    const sheet = P2.paperSheet({ size: 512, color: '#f4e4c7', seed: 77, fibres: 1.0, mottle: 0.18, grain: 0.08 });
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
    bctx.globalAlpha = 0.36;
    bctx.drawImage(inv, 0, 0);
    bctx.restore();

    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(sil, 0, 0);
    return backC;
  }

  const riderPromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const backPaper = buildStorybookPaperBack(img);
      const card = imageCard(img, {
        height: 1.82,
        thickness: 0.08,
        back: backPaper,
        backColor: '#d8bc8e',
        edgeColor: '#b58d5e',
        tooth: 0.55,
        paper,
        alphaTest: 0.35,
        contact: 0.14,
        rim: 0.02,
      });
      card.castShadow = true;
      beaverRiderPivot.add(card);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = './assets/mascot-desert-wave.webp';
  });

  // Soft cream-gold sand footstep puffs spawned under hooves
  const sandPuffs = [];
  const puffGeo = new THREE.CircleGeometry(0.20, 10);
  const puffMat = new THREE.MeshBasicMaterial({ color: '#fce8b8', transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  function spawnSandPuff(wx, wz) {
    const m = new THREE.Mesh(puffGeo, puffMat.clone());
    m.rotation.x = -Math.PI / 2;
    m.position.set(wx + (Math.random() - 0.5) * 0.36, 0.04, wz + (Math.random() - 0.5) * 0.28);
    scene.add(m);
    sandPuffs.push({ mesh: m, life: 1.0, grow: 1.45 });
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
    boatX: DESERT_STOPS[0].x,
    boatZ: 4.65,
    boatTargetX: DESERT_STOPS[0].x,
    boatYaw: 0.16,
    camX: DESERT_STOPS[0].x,
    camTargetX: DESERT_STOPS[0].x,
    camVelX: 0,
    camDragging: false,
    isPanning: false,
    dragZoomCooldown: 0,
    camZoom: 0.15,
    camZoomTarget: 1,
    camDist: 38,
    rowPhase: 0,
    splashTimer: 0,
    sailStartX: DESERT_STOPS[0].x,
    sailElapsed: 0,
    sailDuration: 1.85,
    sailFollowCamera: true,
    boatDwellPending: false,
    boatDwellTargetIdx: -1,
    lastSwipeThresholdPx: 100,
    lastIngressStartX: DESERT_STOPS[0].x,
  };

  let boatDwellTimer = 0;

  function emitState() {
    onStateChange?.({ ...state, currentIsland: DESERT_STOPS[state.selectedIdx] });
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
    const distToCamel = Math.hypot(camPosY - 0.8, camPosZ - 4.65);
    const halfH = distToCamel * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    return halfH * Math.max(0.8, camera.aspect || 1.4);
  }

  function summonCamelFromNegativeSpace(targetIdx) {
    if (overlayPaused || state.camDragging || state.foldedFlat || state.selectedIdx !== targetIdx) return;
    const targetX = DESERT_STOPS[targetIdx].x;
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
    if (Math.abs(state.boatX - DESERT_STOPS[targetIdx].x) <= 0.35) return;
    state.boatDwellPending = true;
    state.boatDwellTargetIdx = targetIdx;
    boatDwellTimer = setTimeout(() => {
      clearBoatDwellTimer();
      summonCamelFromNegativeSpace(targetIdx);
    }, BOAT_DWELL_MS);
  }

  function focusStopBySwipe(targetIdx, prevOriginIdx) {
    clearBoatDwellTimer();
    const safeIdx = clamp(targetIdx, 0, DESERT_STOPS.length - 1);
    const changed = safeIdx !== prevOriginIdx;
    state.selectedIdx = safeIdx;
    state.camTargetX = DESERT_STOPS[safeIdx].x;
    state.isPanning = false;
    state.dragZoomCooldown = 0;

    if (changed) {
      state.isSailing = false;
      state.sailFollowCamera = true;
      onIslandSelect?.(safeIdx, false, { source: 'swipe' });
    }
    if (Math.abs(state.boatX - DESERT_STOPS[safeIdx].x) > 0.35) {
      scheduleBoatDwell(safeIdx);
    }
    emitState();
  }

  function sailTo(idx, opts = {}) {
    const { source = 'api', followCamera = true } = opts;
    clearBoatDwellTimer();
    const safeIdx = clamp(idx, 0, DESERT_STOPS.length - 1);
    const targetX = DESERT_STOPS[safeIdx].x;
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
    const preset = DESERT_MOOD_PRESETS[moodName] || DESERT_MOOD_PRESETS.day;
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
    PAPER_LIGHT.leak.value.set(preset.leak || '#a8642c');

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
  let dragOriginCamX = DESERT_STOPS[0].x;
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
    dragOriginCamX = DESERT_STOPS[state.selectedIdx].x;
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
      const atEdge = (dragOriginIdx === 0 && rawWorldDelta < 0) || (dragOriginIdx === DESERT_STOPS.length - 1 && rawWorldDelta > 0);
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
      const targetIdx = clamp(dragOriginIdx + step, 0, DESERT_STOPS.length - 1);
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
      const targetIdx = clamp(originIdx + step, 0, DESERT_STOPS.length - 1);
      if (targetIdx === originIdx) state.camVelX += step * 11;
      else {
        state.camVelX += step * 3.5;
        focusStopBySwipe(targetIdx, originIdx);
      }
    } else if (!wheelSteppedInBurst) {
      const originX = DESERT_STOPS[state.selectedIdx].x;
      const rawWorldDelta = wheelAccum * 0.032;
      const atEdge = (state.selectedIdx === 0 && rawWorldDelta < 0) || (state.selectedIdx === DESERT_STOPS.length - 1 && rawWorldDelta > 0);
      state.camTargetX = originX + applyRubberBand(rawWorldDelta, atEdge ? 0 : 4.2, 2.4);
    }

    if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      wheelSnapTimer = 0;
      wheelAccum = 0;
      wheelSteppedInBurst = false;
      state.camTargetX = DESERT_STOPS[state.selectedIdx].x;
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

  function driveCamelStride(dt, now, dir) {
    state.rowPhase += dt * 10.5;
    const swing = Math.sin(state.rowPhase) * 0.42;
    legFL.rotation.z = swing;
    legBR.rotation.z = swing * 0.92;
    legFR.rotation.z = -swing;
    legBL.rotation.z = -swing * 0.92;

    camelBodyPivot.position.y = 1.06 + Math.abs(Math.sin(state.rowPhase)) * 0.065;
    camelBodyPivot.rotation.z = Math.cos(state.rowPhase) * 0.03;
    neckPivot.rotation.z = -0.05 + Math.sin(state.rowPhase * 2) * 0.055;
    beaverRiderPivot.rotation.z = -Math.sin(state.rowPhase) * 0.08;
    tailPivot.rotation.z = Math.sin(now * 9.5) * 0.24;
    flagPivot.rotation.y = Math.sin(now * 10) * 0.25;

    state.splashTimer += dt;
    if (state.splashTimer > 0.18) {
      state.splashTimer = 0;
      spawnSandPuff(state.boatX - dir * 0.55, state.boatZ + 0.26);
      spawnSandPuff(state.boatX - dir * 0.45, state.boatZ - 0.26);
    }
  }

  function settleIdleCamel(dt, now) {
    state.boatZ = lerp(state.boatZ, 4.65, clamp(dt * 4, 0, 1));
    state.boatYaw = lerpAngle(state.boatYaw, 0.18, clamp(dt * 3.5, 0, 1));
    legFL.rotation.z = lerp(legFL.rotation.z, 0.04, clamp(dt * 6, 0, 1));
    legFR.rotation.z = lerp(legFR.rotation.z, -0.04, clamp(dt * 6, 0, 1));
    legBL.rotation.z = lerp(legBL.rotation.z, -0.03, clamp(dt * 6, 0, 1));
    legBR.rotation.z = lerp(legBR.rotation.z, 0.03, clamp(dt * 6, 0, 1));
    camelBodyPivot.position.y = 1.06 + Math.sin(now * 2.0) * 0.018;
    camelBodyPivot.rotation.z = Math.sin(now * 1.4) * 0.012;
    neckPivot.rotation.z = Math.sin(now * 1.7) * 0.035;
    beaverRiderPivot.rotation.z = Math.sin(now * 1.6) * 0.028;
    tailPivot.rotation.z = Math.sin(now * 3.2) * 0.12;
    flagPivot.rotation.y = Math.sin(now * 4.5) * 0.14;
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    const now = performance.now() * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - prevTime));
    prevTime = now;

    for (const item of hinges) {
      if (item.swayAmp > 0) item.h.sway = windSway(now, item.x, item.z, { amp: item.swayAmp, heroHeight: 2.2 });
      item.h.update(dt);
    }
    for (const r of pinwheelRotors) r.rotation.z -= dt * 1.55;

    updateCloudAndShadows(now, dt, state.mood);
    updateBirds(now, dt, state.mood);

    if (state.isSailing) {
      state.sailElapsed += dt;
      const u = clamp(state.sailElapsed / state.sailDuration, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const dir = state.boatTargetX >= state.sailStartX ? 1 : -1;
      const walkLead = dir * 1.65 * Math.sin(u * Math.PI);
      state.boatX = lerp(state.sailStartX, state.boatTargetX, ease);
      state.boatZ = 4.65 + Math.sin(u * Math.PI) * 0.48;
      if (state.sailFollowCamera && !state.camDragging) {
        state.camTargetX = clamp(state.boatX + walkLead, -28, 28);
      }
      const targetYaw = dir > 0 ? 0.08 : Math.PI - 0.08;
      state.boatYaw = lerpAngle(state.boatYaw, targetYaw, clamp(dt * 7.5, 0, 1));
      driveCamelStride(dt, now, dir);

      if (u >= 1) {
        state.boatX = state.boatTargetX;
        state.camTargetX = state.boatTargetX;
        state.isSailing = false;
        state.sailFollowCamera = true;
        emitState();
      }
    } else {
      settleIdleCamel(dt, now);
    }

    camelRoot.position.set(state.boatX, 0, state.boatZ);
    camelRoot.rotation.y = state.boatYaw;

    for (let i = sandPuffs.length - 1; i >= 0; i--) {
      const sp = sandPuffs[i];
      sp.life -= dt * 1.45;
      sp.mesh.scale.setScalar(1 + (1 - sp.life) * sp.grow);
      sp.mesh.material.opacity = Math.max(0, sp.life * 0.72);
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        sp.mesh.material.dispose();
        sandPuffs.splice(i, 1);
      }
    }

    // Keep wide framing until camel comes to a full stop, then zoom smoothly into destination stop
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
    ready: riderPromise,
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
