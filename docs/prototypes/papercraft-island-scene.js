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

export const ISLANDS = [
  { id: 'mom',   num: 1, word: 'Mom',   zh: '妈妈', title: '魔法小屋', x: -26, z: -2.0, audio: '../../assets/audio/words/mom.mp3' },
  { id: 'dad',   num: 2, word: 'Dad',   zh: '爸爸', x: -13, z:  0.8, audio: '../../assets/audio/words/dad.mp3' },
  { id: 'apple', num: 3, word: 'Apple', zh: '苹果', x:   0, z: -1.8, audio: '../../assets/audio/words/apple.mp3' },
  { id: 'dog',   num: 4, word: 'Dog',   zh: '小狗', x:  13, z:  0.8, audio: '../../assets/audio/words/dog.mp3' },
  { id: 'star',  num: 5, word: 'Star',  zh: '星星', x:  26, z: -1.6, audio: '../../assets/audio/words/star.mp3' },
];

const MOOD_PRESETS = {
  day: {
    bg: '#bcefe9',
    key: '#fff0d0',
    keyIntensity: 3.1,
    keyDir: [-0.75, 0.92, 0.58],
    fill: '#d9f4f2',
    fillIntensity: 1.05,
    sky: '#fff8ea',
    ground: '#7bb5ad',
    skyIntensity: 0.56,
    glow: 0.35,
    cloudTint: '#ffffff',
    cloudOpacity: 0.96,
    cloudShadowColor: '#1b6d80',
    cloudShadowOpacity: 0.64,
    post: {
      exposure: 1.0,
      contrast: 1.03,
      saturation: 1.04,
      tint: [1.01, 1.0, 0.99],
      shadowTint: '#1a6872',
      shadowLift: 0.02,
      haze: '#c8f0eb',
      hazeStart: 36,
      hazeEnd: 92,
      hazeAmount: 0.28,
      vignette: 0.06,
      vignetteColor: '#134d52',
    },
  },
  golden: {
    bg: '#f8d2a4',
    key: '#ffc27e',
    keyIntensity: 3.35,
    keyDir: [-0.86, 0.52, 0.52],
    fill: '#c7b8dc',
    fillIntensity: 0.95,
    sky: '#ffe6c6',
    ground: '#9d7c66',
    skyIntensity: 0.52,
    glow: 0.85,
    cloudTint: '#fff0d8',
    cloudOpacity: 0.91,
    cloudShadowColor: '#4f3d68',
    cloudShadowOpacity: 0.56,
    post: {
      exposure: 0.96,
      contrast: 1.05,
      saturation: 1.06,
      tint: [1.04, 0.98, 0.94],
      shadowTint: '#3b4a70',
      shadowLift: 0.02,
      haze: '#f5cfa2',
      hazeStart: 32,
      hazeEnd: 88,
      hazeAmount: 0.34,
      vignette: 0.09,
      vignetteColor: '#4e2c1b',
    },
  },
  night: {
    bg: '#1c2f57',
    key: '#bfd2ff',
    keyIntensity: 1.65,
    keyDir: [-0.75, 0.72, 0.62],
    fill: '#6c88c4',
    fillIntensity: 0.85,
    sky: '#4161a8',
    ground: '#1d2b49',
    skyIntensity: 0.75,
    leak: '#2a3e72',
    glow: 2.35,
    cloudTint: '#98b4de',
    cloudOpacity: 0.62,
    cloudShadowColor: '#14244a',
    cloudShadowOpacity: 0.42,
    post: {
      exposure: 0.98,
      contrast: 1.06,
      saturation: 1.1,
      tint: [0.96, 0.98, 1.04],
      shadowTint: '#101d42',
      shadowLift: 0.04,
      haze: '#192a54',
      hazeStart: 22,
      hazeEnd: 74,
      hazeAmount: 0.58,
      vignette: 0.14,
      vignetteColor: '#091029',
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

// Reusable cut shapes (bottom edge y = 0)
function shapeHill(w, h, lean = 0, n = 14) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (t - 0.5) * w + Math.sin(t * Math.PI) * lean;
    const y = Math.pow(Math.sin(t * Math.PI), 0.85) * h;
    pts.push([x, Math.max(0, y)]);
  }
  return pts;
}

function shapePalmLeafCrown(w = 3.2, h = 4.2) {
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

function shapeRoundTree(w = 2.8, h = 3.8) {
  const pts = [[-0.18, 0], [0.18, 0], [0.22, h * 0.42]];
  const cx = 0, cy = h * 0.66, rx = w * 0.5, ry = h * 0.35;
  for (let i = -3; i <= 11; i++) {
    const a = (i / 14) * Math.PI * 1.65 - 0.25;
    const bump = 1 + 0.1 * Math.sin(i * 2.2);
    pts.push([cx + Math.cos(a) * rx * bump, Math.max(h * 0.32, cy + Math.sin(a) * ry * bump)]);
  }
  pts.push([-0.22, h * 0.42]);
  return pts;
}

function shapeWave(w = 2.6, h = 0.75) {
  return [
    [-w * 0.5, 0],
    [w * 0.5, 0],
    [w * 0.42, h * 0.55],
    [w * 0.18, h * 0.95],
    [-0.08, h * 0.56],
    [-w * 0.34, h * 0.82],
  ];
}

function shapeFence(w = 2.4, h = 0.56) {
  return [
    [-w * 0.5, 0],
    [w * 0.5, 0],
    [w * 0.5, h * 0.88],
    [w * 0.35, h],
    [w * 0.2, h * 0.82],
    [0, h],
    [-w * 0.2, h * 0.82],
    [-w * 0.35, h],
    [-w * 0.5, h * 0.88],
  ];
}

function shapeArchOuter(r = 3.2, base = 0.2) {
  const pts = [[-r, base]];
  for (let i = 16; i >= 0; i--) {
    const a = (i / 16) * Math.PI;
    pts.push([Math.cos(a) * r, base + Math.sin(a) * r * 0.92]);
  }
  return pts;
}

function shapeArchInner(r = 1.9, base = 0.35) {
  const pts = [[-r, base]];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI - (i / 14) * Math.PI;
    pts.push([Math.cos(a) * r, base + Math.sin(a) * r * 0.88]);
  }
  return pts;
}

function buildFluffyCloudTexture(seed = 1) {
  const W = 512;
  const H = 256;
  const r = P2.rng(seed * 131 + 17);

  // Paint crisp yet velvety watercolor cumulus silhouette onto offscreen layer, then feather lightly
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

  // 1. Pale sky-cerulean shaded cotton belly along base (distinct volume without brown cardboard look)
  const belly = [
    [0.26, 0.63, 0.105, 0.088],
    [0.39, 0.65, 0.125, 0.098],
    [0.54, 0.65, 0.13,  0.10],
    [0.68, 0.63, 0.11,  0.09],
    [0.77, 0.64, 0.08,  0.068],
  ];
  for (const [nx, ny, rxN, ryN] of belly) {
    puff(tg, nx * W + (r() - 0.5) * 6, ny * H + (r() - 0.5) * 4, rxN * W, ryN * H, 206, 236, 246, 0.94, 0.66);
  }

  // 2. Sculpted luminous white main billows overlapping upward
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
    puff(tg, nx * W + (r() - 0.5) * 6, ny * H + (r() - 0.5) * 4, rxN * W, ryN * H, 255, 255, 255, 0.98, 0.68);
  }

  // 3. Soft cotton sun-lit highlight puffs on top-left crests
  const crests = [
    [0.33, 0.46, 0.085, 0.082],
    [0.45, 0.35, 0.105, 0.102],
    [0.57, 0.40, 0.095, 0.092],
    [0.68, 0.50, 0.078, 0.075],
  ];
  for (const [nx, ny, rxN, ryN] of crests) {
    puff(tg, nx * W, ny * H, rxN * W, ryN * H, 255, 255, 255, 1.0, 0.72);
  }

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  // Subtle cotton feathering so puffs stay well-defined even under macro lens DOF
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

  // Render opaque cumulus silhouette safely inside center bounds (24%..76%)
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

  // Soft 13px Gaussian penumbra keeps recognizable billowing cloud silhouette on the ocean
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

function buildSeagullWingTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // u (0 -> 1) runs spanwise shoulder -> wingtip; v (0 -> 1) runs trailing -> leading edge
  const spanGrad = g.createLinearGradient(0, 0, W, 0);
  spanGrad.addColorStop(0.0, '#fffdf7');
  spanGrad.addColorStop(0.28, '#f7f1e3');
  spanGrad.addColorStop(0.52, '#d5e4eb');
  spanGrad.addColorStop(0.70, '#9fbac8');
  spanGrad.addColorStop(0.84, '#4e6c7e');
  spanGrad.addColorStop(1.0, '#2f4554');
  g.fillStyle = spanGrad;
  g.fillRect(0, 0, W, H);

  // Subtle brighter creamy leading-edge wash
  const leadGrad = g.createLinearGradient(0, H, 0, 0);
  leadGrad.addColorStop(0, 'rgba(65, 92, 108, 0.14)');
  leadGrad.addColorStop(0.45, 'rgba(255, 253, 248, 0.0)');
  leadGrad.addColorStop(1.0, 'rgba(255, 255, 252, 0.34)');
  g.fillStyle = leadGrad;
  g.fillRect(0, 0, W, H);

  // Delicate feather-barb tonal ribs on coverts & primaries
  g.strokeStyle = 'rgba(72, 98, 114, 0.16)';
  g.lineWidth = 2;
  for (let i = 1; i <= 14; i++) {
    const x = W * (0.18 + i * 0.056);
    g.beginPath();
    g.moveTo(x, H * 0.92);
    g.quadraticCurveTo(x - 16, H * 0.45, x - 34, H * 0.04);
    g.stroke();
  }

  // Signature coastal gull white wingtip mirror spots near outer dark slate tips
  g.fillStyle = 'rgba(255, 253, 248, 0.92)';
  g.beginPath();
  g.ellipse(W * 0.89, H * 0.56, 13, 6, -0.35, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(W * 0.94, H * 0.46, 9, 4.5, -0.35, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildSeagullShadowTexture() {
  const W = 192;
  const H = 128;
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  tg.fillStyle = '#ffffff';
  // Swept bird shadow silhouette before soft blur
  tg.beginPath();
  tg.ellipse(W * 0.5, H * 0.5, W * 0.16, H * 0.28, 0, 0, Math.PI * 2);
  tg.fill();
  tg.beginPath();
  tg.moveTo(W * 0.56, H * 0.5);
  tg.quadraticCurveTo(W * 0.50, H * 0.20, W * 0.24, H * 0.12);
  tg.quadraticCurveTo(W * 0.34, H * 0.42, W * 0.40, H * 0.5);
  tg.quadraticCurveTo(W * 0.34, H * 0.58, W * 0.24, H * 0.88);
  tg.quadraticCurveTo(W * 0.50, H * 0.80, W * 0.56, H * 0.5);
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
  // Always ensure CCW 2D polygon ordering in (x, z) before ExtrudeGeometry so normals stay outward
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

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });
  // Rotate +90deg around X: local shape (x, z) lies flat on horizontal (x, +z), thickness centers on y=0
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

function makePapercraftSeagull(paper, wingTex, shadowTex, { scale = 0.78, shadowColor = '#1b6d80', shadowOpacity = 0.22 } = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const creamMat = paperMaterial({
    color: '#fffdf7',
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.22,
    side: THREE.DoubleSide,
  });
  const mantleMat = paperMaterial({
    color: '#d4e4ec',
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.2,
    side: THREE.DoubleSide,
  });
  const wingMat = paperMaterial({
    color: '#ffffff',
    map: wingTex,
    normalMap: paper.normalMap,
    normalScale: 0.2,
    side: THREE.DoubleSide,
  });
  const beakMat = paperMaterial({
    color: '#f2ac34',
    map: paper.map,
    roughness: 0.75,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#321f10' });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Graceful slim coastal fuselage aligned along +X (nose) .. -X (tail base)
  const lathePts = [
    new THREE.Vector2(0.001, -0.50),
    new THREE.Vector2(0.055, -0.36),
    new THREE.Vector2(0.118, -0.10),
    new THREE.Vector2(0.132, 0.10),
    new THREE.Vector2(0.108, 0.28),
    new THREE.Vector2(0.068, 0.42),
    new THREE.Vector2(0.001, 0.48),
  ];
  const torsoGeo = new THREE.LatheGeometry(lathePts, 16);
  torsoGeo.rotateZ(-Math.PI / 2); // Lathe axis (+Y) becomes nose axis (+X)
  const torso = new THREE.Mesh(torsoGeo, creamMat);
  torso.scale.set(1.0, 0.88, 1.0);
  bodyGroup.add(torso);

  // Delicate folded dove-grey back cape
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), mantleMat);
  mantle.position.set(0.02, 0.032, 0);
  mantle.scale.set(2.35, 0.72, 0.96);
  bodyGroup.add(mantle);

  // Sleek rounded head tilted gently forward
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 14, 12), creamMat);
  head.position.set(0.42, 0.11, 0);
  head.scale.set(1.22, 0.98, 0.96);
  bodyGroup.add(head);

  // Warm golden-amber tapered beak pointing +X
  const beakGeo = new THREE.ConeGeometry(0.034, 0.23, 10);
  beakGeo.rotateZ(-Math.PI / 2);
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0.61, 0.095, 0);
  beak.scale.set(1.0, 0.85, 0.72);
  bodyGroup.add(beak);

  // Subtle dark bead eyes on both sides of head
  const eyeGeo = new THREE.SphereGeometry(0.019, 8, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.47, 0.132, s * 0.084);
    bodyGroup.add(eye);
  }

  // Crisp folded paper fan tail behind -X
  const tailGeo = makeWingPanelGeometry(
    [
      [-0.40, -0.055],
      [-0.86, -0.23],
      [-0.90, 0.0],
      [-0.86, 0.23],
      [-0.40, 0.055],
    ],
    0.022,
    [0.08, 0.34]
  );
  const tail = new THREE.Mesh(tailGeo, creamMat);
  tail.position.set(0, 0.025, 0);
  tail.rotation.z = -0.05;
  bodyGroup.add(tail);

  // Double-jointed articulated gull wings (swept shoulder->wrist, tapered wrist->slate tip)
  const buildSideWing = (side) => {
    const innerSpan = 0.62;
    const outerSpan = 0.86;
    const innerPivot = new THREE.Group();
    innerPivot.position.set(0.07, 0.045, side * 0.09);

    const innerGeo = makeWingPanelGeometry(
      [
        [0.21, 0],
        [0.31, side * innerSpan],
        [-0.08, side * innerSpan],
        [-0.22, 0],
      ],
      0.026,
      [0.02, 0.50]
    );
    const innerMesh = new THREE.Mesh(innerGeo, wingMat);
    innerPivot.add(innerMesh);

    const outerPivot = new THREE.Group();
    outerPivot.position.set(0.02, 0, side * (innerSpan - 0.02));
    innerPivot.add(outerPivot);

    const outerGeo = makeWingPanelGeometry(
      [
        [0.29, 0],
        [0.14, side * (outerSpan * 0.45)],
        [-0.24, side * (outerSpan * 0.90)],
        [-0.40, side * outerSpan],
        [-0.42, side * (outerSpan * 0.72)],
        [-0.12, side * (outerSpan * 0.22)],
        [-0.10, 0],
      ],
      0.020,
      [0.48, 1.0]
    );
    const outerMesh = new THREE.Mesh(outerGeo, wingMat);
    outerPivot.add(outerMesh);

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
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75 * scale, 1.05 * scale), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.renderOrder = 3;

  return {
    root,
    bodyGroup,
    leftWing,
    rightWing,
    shadowMesh,
    shadowMat,
    wingAngle: 0,
  };
}

function buildOceanGroundTexture(paperTex) {
  const W = 2048, H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Base watercolor sea gradient
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#c8f2ec');
  bg.addColorStop(0.28, '#8be1d8');
  bg.addColorStop(0.60, '#53c8c0');
  bg.addColorStop(1.0, '#3ab0aa');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Multiply subtle paper sheet texture over water
  const sheet = P2.paperSheet({ size: 512, color: '#f7f2e7', seed: 19, fibres: 0.65, mottle: 0.06, grain: 0.03 });
  const pat = g.createPattern(sheet, 'repeat');
  if (pat) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.55;
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  // Printed paper-cut horizontal depth wave bands
  const r = P2.rng(42);
  for (let band = 0; band < 7; band++) {
    const yBase = H * (0.24 + band * 0.11);
    g.beginPath();
    g.moveTo(0, yBase);
    for (let x = 0; x <= W; x += 64) {
      g.lineTo(x, yBase + Math.sin(x * 0.008 + band * 1.3) * 14 + (r() - 0.5) * 6);
    }
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    g.fillStyle = band % 2 === 0 ? 'rgba(255, 250, 236, 0.10)' : 'rgba(18, 128, 130, 0.08)';
    g.fill();
  }

  // World (x, z) -> canvas (u, v) for plane 120x64 centered at (0,0)
  const toCanvas = (x, z) => [((x + 60) / 120) * W, ((z + 32) / 64) * H];

  // Sandy lagoon shoal rings under each island
  for (const isl of ISLANDS) {
    const [cx, cy] = toCanvas(isl.x, isl.z);
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, 88, 46, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255, 245, 214, 0.52)';
    g.fill();
    g.beginPath();
    g.ellipse(cx, cy, 68, 34, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(247, 224, 173, 0.72)';
    g.fill();
    g.restore();
  }

  // Dashed cream storybook route in foreground sea lane
  g.save();
  g.beginPath();
  const routePts = ISLANDS.map((isl) => toCanvas(isl.x, 4.4));
  g.moveTo(routePts[0][0], routePts[0][1]);
  for (let i = 1; i < routePts.length; i++) {
    const mx = (routePts[i - 1][0] + routePts[i][0]) * 0.5;
    const my = (routePts[i - 1][1] + routePts[i][1]) * 0.5 + (i % 2 === 0 ? 18 : -18);
    g.quadraticCurveTo(mx, my, routePts[i][0], routePts[i][1]);
  }
  g.setLineDash([18, 14]);
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 251, 238, 0.85)';
  g.stroke();
  g.restore();

  // Pop-up book subtle fold creases between pages
  g.save();
  g.strokeStyle = 'rgba(26, 94, 96, 0.14)';
  g.lineWidth = 3;
  for (const fx of [-19.5, -6.5, 6.5, 19.5]) {
    const [cx] = toCanvas(fx, 0);
    g.beginPath();
    g.moveTo(cx, 0);
    g.lineTo(cx, H);
    g.stroke();
  }
  g.restore();

  // Printed compass rose motif on lower left
  const [rx, ry] = toCanvas(-34, 12);
  g.save();
  g.translate(rx, ry);
  g.strokeStyle = 'rgba(255, 249, 230, 0.42)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 40, 0, Math.PI * 2);
  g.stroke();
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, -48);
    g.lineTo(8, -10);
    g.lineTo(0, 0);
    g.closePath();
    g.fillStyle = 'rgba(255, 249, 230, 0.45)';
    g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Painters using papercraft 2D layered collage API
function paintMossHill(base = '#55b868', accent = '#95df7c') {
  return (P) => {
    P.gradient(P2.shade(base, 0.16), P2.shade(base, -0.14), 0.25);
    P.felt(0.55);
    P.layer((g, { box }) => {
      g.fillStyle = accent;
      g.beginPath();
      g.ellipse(0, box.y1 * 0.72, box.w * 0.34, box.h * 0.26, 0.08, 0, Math.PI * 2);
      g.fill();
    }, accent, { lip: 0.85, shadow: 0.7 });
    P.marks('dab', { color: P2.shade(base, -0.26), alpha: 0.32, size: 0.07, density: 0.7 });
  };
}

function paintWoodPlank(col = '#d89b60') {
  return (P) => {
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.12), 0.15);
    P.felt(0.4);
    P.marks('hatch', { color: P2.shade(col, -0.35), alpha: 0.28, size: 0.08, density: 0.9 });
  };
}

function paintCottageWall() {
  return (P) => {
    P.gradient('#fdf5e2', '#ecdcb9', 0.2);
    P.felt(0.45);
    // Painted arched blue storybook door with timber trim & brass knob
    P.layer((g, { box }) => {
      const dx = -box.w * 0.21;
      const dw = box.w * 0.27, dh = box.h * 0.56;
      g.fillStyle = '#3c859e';
      g.beginPath();
      g.moveTo(dx - dw / 2, 0);
      g.lineTo(dx - dw / 2, dh * 0.64);
      g.arc(dx, dh * 0.64, dw / 2, Math.PI, 0, true);
      g.lineTo(dx + dw / 2, 0);
      g.closePath();
      g.fill();
      g.strokeStyle = '#6f4222';
      g.lineWidth = 0.06;
      g.stroke();
      g.fillStyle = '#f4c04e';
      g.beginPath();
      g.arc(dx + dw * 0.24, dh * 0.42, 0.045, 0, Math.PI * 2);
      g.fill();
    }, '#3c859e', { lip: 0.8 });

    // Glowing cozy window with timber frame + cross muntins
    const wx = boxWFrac(0.10), wyFrac = 0.36, wwFrac = 0.25, whFrac = 0.29;
    function boxWFrac(f) { return f; }
    P.layer((g, { box }) => {
      const rx = box.w * wx, ry = box.h * wyFrac, rw = box.w * wwFrac, rh = box.h * whFrac;
      g.fillStyle = '#754624';
      g.beginPath();
      g.roundRect(rx - 0.06, ry - 0.06, rw + 0.12, rh + 0.12, 0.07);
      g.fill();
      g.fillStyle = '#ffd666';
      g.beginPath();
      g.roundRect(rx, ry, rw, rh, 0.04);
      g.fill();
      g.strokeStyle = '#754624';
      g.lineWidth = 0.055;
      g.beginPath();
      g.moveTo(rx + rw * 0.5, ry);
      g.lineTo(rx + rw * 0.5, ry + rh);
      g.moveTo(rx, ry + rh * 0.5);
      g.lineTo(rx + rw, ry + rh * 0.5);
      g.stroke();
    }, '#ffd666', { lip: 0.65 });
    P.glow((gc, { box }) => {
      const rx = box.w * wx, ry = box.h * wyFrac, rw = box.w * wwFrac, rh = box.h * whFrac;
      const gx = rw * 0.41, gy = rh * 0.41;
      const padX = rw * 0.09, padY = rh * 0.09;
      gc.fillRect(rx, ry, gx, gy);
      gc.fillRect(rx + rw * 0.5 + padX * 0.5, ry, gx, gy);
      gc.fillRect(rx, ry + rh * 0.5 + padY * 0.5, gx, gy);
      gc.fillRect(rx + rw * 0.5 + padX * 0.5, ry + rh * 0.5 + padY * 0.5, gx, gy);
    });
  };
}

function paintCottageGable() {
  return (P) => {
    P.gradient('#f9efd9', '#e6d5b2', 0.15);
    P.felt(0.4);
    P.layer((g, { box }) => {
      const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.68, rad = box.w * 0.16;
      g.fillStyle = '#754624';
      g.beginPath();
      g.arc(cx, cy, rad + 0.05, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffd56a';
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#754624';
      g.lineWidth = 0.045;
      g.beginPath();
      g.moveTo(cx - rad, cy); g.lineTo(cx + rad, cy);
      g.moveTo(cx, cy - rad); g.lineTo(cx, cy + rad);
      g.stroke();
    }, '#ffd56a', { lip: 0.65 });
    P.glow((gc, { box }) => {
      gc.beginPath();
      gc.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.68, box.w * 0.145, 0, Math.PI * 2);
      gc.fill();
    });
  };
}

function paintTerracottaRoof() {
  return (P) => {
    P.gradient('#eb7c5c', '#c85538', 0.1);
    P.felt(0.5);
    P.marks('scallop', { color: '#9c3720', alpha: 0.42, size: 0.11, density: 1.0, light: 'rgba(255,222,196,0.55)' });
  };
}

function paintPalmFoliage() {
  return (P) => {
    P.gradient('#78cc54', '#4fa038', 0.1);
    P.felt(0.55);
    // Trunk at bottom center
    P.layer((g, { box }) => {
      g.fillStyle = '#cf8c52';
      g.fillRect(-0.18, 0, 0.36, box.h * 0.55);
    }, '#cf8c52', { lip: 0.7 });
    P.marks('leaf', { color: '#397b25', alpha: 0.35, size: 0.09, density: 0.6 });
  };
}

function paintAppleTree() {
  return (P) => {
    P.gradient('#67c44e', '#409030', 0.1);
    P.felt(0.55);
    P.layer((g, { box }) => {
      g.fillStyle = '#aa6e3e';
      g.fillRect(-0.2, 0, 0.4, box.h * 0.45);
    }, '#aa6e3e', { lip: 0.7 });
    // Bright cardstock apples
    P.layer((g, { box }) => {
      g.fillStyle = '#eb4b40';
      for (const [ax, ay] of [[-0.55, 0.66], [0.42, 0.72], [-0.1, 0.82], [0.6, 0.54], [-0.62, 0.50]]) {
        g.beginPath();
        g.arc(ax * box.w * 0.5, ay * box.h, 0.17, 0, Math.PI * 2);
        g.fill();
      }
    }, '#eb4b40', { lip: 0.85, shadow: 0.65 });
  };
}

function paintLighthouseWall() {
  return (P) => {
    P.gradient('#fbf6e8', '#ebe0c8', 0.15);
    P.felt(0.4);
    P.layer((g, { box }) => {
      g.fillStyle = '#38bcb0';
      for (const frac of [0.12, 0.46]) {
        g.fillRect(box.x0 - 0.1, box.y0 + box.h * frac, box.w + 0.2, box.h * 0.18);
      }
    }, '#38bcb0', { lip: 0.7 });
    P.layer((g, { box }) => {
      g.fillStyle = '#ffe074';
      g.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.74, box.w * 0.56, box.h * 0.18);
    }, '#ffe074', { lip: 0.6 });
    P.glow((gc, { box }) => {
      gc.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.74, box.w * 0.56, box.h * 0.18);
    });
  };
}

function paintRainbowArch() {
  return (P) => {
    const bands = ['#ff7d78', '#ffb756', '#ffe364', '#7fd972', '#5cc5f0'];
    P.fill('#f8f1df');
    P.draw((g) => {
      const r0 = 3.2;
      bands.forEach((col, i) => {
        const rr = r0 - i * 0.26;
        g.beginPath();
        g.arc(0, 0.2, rr, 0, Math.PI, false);
        g.lineWidth = 0.28;
        g.strokeStyle = col;
        g.stroke();
      });
    });
    P.felt(0.35);
  };
}

function makeIslandBaseDisc(radius, paper) {
  const g = new THREE.Group();
  const sandMat = paperMaterial({
    color: '#f5dcb0',
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.32,
  });
  const grassMat = paperMaterial({
    color: '#6ec467',
    map: paper.map,
    normalMap: paper.normalMap,
    normalScale: 0.36,
  });
  const foamMat = paperMaterial({ color: '#effcfa', map: paper.map });

  const foam = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.07, radius * 1.1, 0.08, 28), foamMat);
  foam.position.y = 0.04;
  foam.receiveShadow = true;

  const sand = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 1.0, 0.14, 28), sandMat);
  sand.position.y = 0.11;
  sand.castShadow = true;
  sand.receiveShadow = true;

  const turf = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 0.80, 0.12, 24), grassMat);
  turf.position.set(0, 0.21, -0.15);
  turf.castShadow = true;
  turf.receiveShadow = true;

  g.add(foam, sand, turf);
  return g;
}

export async function createPapercraftMap({ canvas, onIslandSelect, onStateChange, onSeagullCall }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(MOOD_PRESETS.day.bg);

  const camera = new THREE.PerspectiveCamera(
    28,
    (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight),
    0.5,
    180
  );

  // Paper textures & lights
  const paper = paperTextures(renderer, {
    color: '#f8f2e4',
    seed: 11,
    size: 512,
    unitsPerTile: 6,
    normalStrength: 2.0,
  });

  const lights = paperLights(scene, {
    key: MOOD_PRESETS.day.key,
    keyIntensity: MOOD_PRESETS.day.keyIntensity,
    keyDir: MOOD_PRESETS.day.keyDir,
    fill: MOOD_PRESETS.day.fill,
    fillIntensity: MOOD_PRESETS.day.fillIntensity,
    sky: MOOD_PRESETS.day.sky,
    ground: MOOD_PRESETS.day.ground,
    skyIntensity: MOOD_PRESETS.day.skyIntensity,
    shadowExtent: 34,
    mapSize: 2048,
    distance: 52,
  });
  lights.key.shadow.radius = 2.0;
  enableSoftShadows(lights.key, { softness: 0.24, maxPenumbra: 1.0, minPenumbra: 0.02, mapSize: 2048 });

  // Macro tilt-shift post-processing with clean fallback
  let post = null;
  try {
    post = new PaperPost(renderer, scene, camera, {
      focusBand: 0.40,
      ramp: 0.44,
      maxBlur: 7,
      taps: 24,
      edgeLine: 0.26,
      edgeLineColor: '#9fb8b3',
      ...MOOD_PRESETS.day.post,
    });
    post.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  } catch (err) {
    console.warn('PaperPost fallback to direct renderer:', err);
    post = null;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
  }

  // Paper foley synthesizer
  const sfx = new PaperSound({ volume: 0.65, spacing: 0.26, maxVoices: 6 });
  const paddleAudio = new Audio('../../assets/audio/boat/rowing-paddle.mp3');
  paddleAudio.preload = 'auto';
  paddleAudio.volume = 0.65;
  paddleAudio.playbackRate = 1.55;

  // Printed ocean ground sheet
  const oceanTex = buildOceanGroundTexture(paper);
  const oceanMat = paperMaterial({
    color: '#ffffff',
    map: oceanTex,
    normalMap: paper.normalMap,
    normalScale: 0.28,
  });
  const oceanPlane = new THREE.Mesh(new THREE.PlaneGeometry(120, 64), oceanMat);
  oceanPlane.rotation.x = -Math.PI / 2;
  oceanPlane.receiveShadow = true;
  scene.add(oceanPlane);

  // Tracked hinges, wind-sway cards, emissive meshes & rotating props
  const hinges = [];
  const windItems = [];
  const windmillRotors = [];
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
    const h = hinge(child, {
      at: new THREE.Vector3(...at),
      yaw,
      open: 1,
      delay,
      size,
    });
    h.onStart = (inst) => {
      sfx.flap({ size, up: inst.open > 0.5, pan: clamp(at[0] / 30, -0.8, 0.8), seed: Math.round(Math.abs(at[0] * 17 + delay * 100)) });
    };
    parent.add(h.group);
    hinges.push({ h, swayAmp, x: at[0], z: at[2], hScale: size });
    collectGlowMats(child);
    return h;
  }

  // Scattered pop-up cardstock sea-wave ribbons
  const wavePaint = (P) => {
    P.gradient('#f4fffd', '#6cd2ca', 0.05);
    P.felt(0.35);
    P.layer((g, { box }) => {
      g.fillStyle = '#ffffff';
      g.fillRect(box.x0 - 0.1, box.y1 - 0.16, box.w + 0.2, 0.18);
    }, '#ffffff', { lip: 0.4, shadow: 0.2 });
  };
  const waveCoords = [
    [-33, 2.5], [-21, 7.2], [-17, -5.0], [-7.5, 6.8], [-3.5, -5.2],
    [6.8, 7.0], [9.5, -5.1], [19.5, 7.1], [22, -5.2], [32, 3.0],
  ];
  waveCoords.forEach(([wx, wz], i) => {
    const card = makeCard(shapeWave(2.6, 0.65), {
      paper,
      paint: wavePaint,
      seed: 200 + i,
      thickness: 0.05,
      back: 'mirror',
      pxPerUnit: 48,
      effects: 0,
    });
    addPopHinge(scene, card, { at: [wx, 0.01, wz], yaw: (i % 3 - 1) * 0.12, delay: 0.08 + i * 0.02, size: 0.25, swayAmp: 0.7 });
  });

  // Intermittent drifting watercolor cotton clouds & soft Gaussian-feathered ocean shadows
  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);
  const cloudShadowGroup = new THREE.Group();
  scene.add(cloudShadowGroup);
  const cloudShadowGeo = new THREE.PlaneGeometry(1, 1);
  cloudShadowGeo.rotateX(-Math.PI / 2);

  const CLOUD_SPECS = [
    // Tier 1: High-sky soft cumulus clouds glowing cleanly in the upper turquoise sky
    { x: -22.5, y: 3.70, z: -7.0, w: 6.4, h: 3.1, speed: 1.25, opacityWeight: 0.96, shadowScale: 0.92, minX: -58, maxX: 58, phase: 0.4, overhead: false },
    { x: -2.0,  y: 4.30, z: -8.4, w: 7.0, h: 3.4, speed: 1.08, opacityWeight: 0.94, shadowScale: 0.94, minX: -58, maxX: 58, phase: 1.9, overhead: false },
    { x: 18.0,  y: 3.80, z: -7.2, w: 6.0, h: 2.9, speed: 1.38, opacityWeight: 0.96, shadowScale: 0.90, minX: -58, maxX: 58, phase: 3.3, overhead: false },
    { x: 38.5,  y: 4.45, z: -9.0, w: 7.2, h: 3.5, speed: 1.02, opacityWeight: 0.92, shadowScale: 0.96, minX: -58, maxX: 58, phase: 4.7, overhead: false },
    { x: -43.0, y: 3.95, z: -7.8, w: 6.2, h: 3.0, speed: 1.32, opacityWeight: 0.94, shadowScale: 0.92, minX: -58, maxX: 58, phase: 5.8, overhead: false },
    // Tier 2: Overhead sun-passing clouds casting soft Gaussian-blurred shadows across the foreground sea
    { x: -29.8, y: 9.8,  z: 9.2,  w: 6.8, h: 3.4, speed: 1.68, opacityWeight: 1.0,  shadowScale: 1.05, minX: -64, maxX: 64, phase: 0.9, overhead: true },
    { x: 10.5,  y: 10.4, z: 9.0,  w: 7.2, h: 3.6, speed: 1.54, opacityWeight: 1.0,  shadowScale: 1.08, minX: -64, maxX: 64, phase: 2.7, overhead: true },
    { x: -52.0, y: 10.0, z: 9.6,  w: 6.4, h: 3.2, speed: 1.78, opacityWeight: 0.95, shadowScale: 1.02, minX: -64, maxX: 64, phase: 4.5, overhead: true },
  ];

  const cloudActors = CLOUD_SPECS.map((cfg, i) => {
    let mesh = null;
    let mats = [];
    if (!cfg.overhead) {
      const built = makeFluffyCloud(
        cfg.w,
        cfg.h,
        310 + i * 7,
        MOOD_PRESETS.day.cloudTint,
        MOOD_PRESETS.day.cloudOpacity,
        cfg.opacityWeight
      );
      mesh = built.grp;
      mats = built.mats;
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      cloudGroup.add(mesh);
    }

    const shadowMat = new THREE.MeshBasicMaterial({
      map: buildSoftCloudShadowTexture(410 + i * 11),
      color: MOOD_PRESETS.day.cloudShadowColor,
      transparent: true,
      premultipliedAlpha: true,
      blending: THREE.MultiplyBlending,
      opacity: MOOD_PRESETS.day.cloudShadowOpacity * cfg.opacityWeight,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowMesh = new THREE.Mesh(cloudShadowGeo, shadowMat);
    shadowMesh.renderOrder = 2;
    cloudShadowGroup.add(shadowMesh);

    return {
      ...cfg,
      mesh,
      mats,
      shadowMesh,
      shadowMat,
      baseY: cfg.y,
      shadowW: cfg.w * 0.98 * cfg.shadowScale,
      shadowD: cfg.h * 1.15 * cfg.shadowScale,
      sx: cfg.x,
      sz: cfg.z,
    };
  });

  function updateCloudAndShadows(now, dt, moodName = 'day') {
    const preset = MOOD_PRESETS[moodName] || MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const stretch = clamp(1 / Math.max(0.58, ky), 1.0, 1.45);

    for (const cl of cloudActors) {
      if (dt > 0) {
        cl.x += cl.speed * dt;
        if (cl.x > cl.maxX) {
          cl.x = cl.minX + (cl.x - cl.maxX);
        }
      }
      const cy = cl.baseY + Math.sin(now * 0.6 + cl.phase) * 0.18;
      if (cl.mesh) {
        cl.mesh.position.set(cl.x, cy, cl.z);
      }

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

  // Graceful 3D World-Space Papercraft Seagulls (completely independent of boat/camera movement)
  const seagullGroup = new THREE.Group();
  scene.add(seagullGroup);
  const seagullShadowGroup = new THREE.Group();
  scene.add(seagullShadowGroup);

  const seagullWingTex = buildSeagullWingTexture();
  const seagullShadowTex = buildSeagullShadowTexture();
  const reducedMotionMedia = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let overlayPaused = false;
  const _gullProj = new THREE.Vector3();

  function createSeagullFlock(id, birdConfigs, delayCfg) {
    const birds = birdConfigs.map((cfg) => {
      const gull = makePapercraftSeagull(paper, seagullWingTex, seagullShadowTex, {
        scale: cfg.scale,
        shadowColor: MOOD_PRESETS.day.cloudShadowColor,
        shadowOpacity: 0.24,
      });
      gull.root.rotation.order = 'YXZ';
      gull.root.visible = false;
      gull.shadowMesh.visible = false;
      seagullGroup.add(gull.root);
      seagullShadowGroup.add(gull.shadowMesh);
      return {
        ...gull,
        offsetLocal: cfg.offsetLocal || [0, 0, 0],
        phaseOffset: cfg.phaseOffset || 0,
      };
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
      baseY: 4.0,
      arcY: 0.5,
      curveZ: 0.6,
      callTriggered: false,
      forceCall: false,
      worldPos: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      screenPos: { x: 0, y: 0, visible: false },
    };
  }

  const seagullFlocks = [
    createSeagullFlock(
      'solo',
      [{ scale: 0.88, offsetLocal: [0, 0, 0], phaseOffset: 0.0 }],
      { initialCooldown: 1.4, minDelay: 7.0, maxDelay: 15.5, minDur: 7.4, maxDur: 10.2, callProb: 0.85 }
    ),
    createSeagullFlock(
      'pair',
      [
        { scale: 0.84, offsetLocal: [0, 0, 0], phaseOffset: 0.14 },
        { scale: 0.64, offsetLocal: [-1.45, 0.36, -1.25], phaseOffset: 0.52 },
      ],
      { initialCooldown: 6.8, minDelay: 14.5, maxDelay: 25.0, minDur: 8.6, maxDur: 11.4, callProb: 1.0 }
    ),
  ];

  function launchSeagullFlight(flight, { forceCall = false, initialProgress = 0 } = {}) {
    if (reducedMotionMedia?.matches) return flight;
    // Anchor world trajectory around current visible sky at launch, then freeze it in 3D world coordinates
    const anchorX = clamp(state.camX + (Math.random() - 0.5) * 4.5, -24, 24);
    const dir = Math.random() < 0.5 ? -1 : 1;
    flight.dir = dir;
    flight.startX = anchorX - dir * 19;
    flight.endX = anchorX + dir * 21;
    flight.startZ = -3.8 + Math.random() * 4.8;
    flight.endZ = clamp(flight.startZ + (Math.random() - 0.5) * 3.4, -4.8, 2.2);
    flight.baseY = 3.55 + Math.random() * 0.95;
    flight.arcY = 0.35 + Math.random() * 0.55;
    flight.curveZ = (Math.random() - 0.5) * 2.2;
    flight.duration = flight.minDur + Math.random() * (flight.maxDur - flight.minDur);
    flight.progress = clamp(initialProgress, 0, 0.85);
    flight.active = true;
    flight.callTriggered = false;
    flight.forceCall = forceCall;
    return flight;
  }

  function applyGullWingAngles(bird, now, cycleShift, fadeAlpha) {
    // Organic coastal flap-flap-glide cadence (~4.1s cycle)
    const cycle = (now * 0.24 + cycleShift) % 1;
    let innerLift = 0.24;
    let outerLift = -0.34;
    let bobY = 0;

    if (cycle < 0.56) {
      const f = cycle / 0.56;
      const env = Math.sin(f * Math.PI);
      const beatPhase = now * 9.8 + cycleShift * 6.2;
      const stroke = Math.sin(beatPhase);
      innerLift = 0.08 + stroke * 0.46 * env;
      outerLift = -0.22 + Math.sin(beatPhase - 0.72) * 0.44 * env;
      bobY = -stroke * 0.045 * env;
    } else {
      const g = (cycle - 0.56) / 0.44;
      const glideWave = Math.sin(g * Math.PI * 2) * 0.035;
      innerLift = 0.24 + glideWave;
      outerLift = -0.34 - glideWave * 0.6;
      bobY = glideWave * 0.28;
    }

    // Right (+Z): -liftAngle raises upward (+Y); Left (-Z): +liftAngle raises upward (+Y)
    bird.rightWing.innerPivot.rotation.x = -innerLift;
    bird.rightWing.outerPivot.rotation.x = -outerLift;
    bird.leftWing.innerPivot.rotation.x = innerLift;
    bird.leftWing.outerPivot.rotation.x = outerLift;
    bird.bodyGroup.position.y = bobY;
    bird.wingAngle = Number(((innerLift * 180) / Math.PI).toFixed(1));
    bird.root.scale.setScalar(bird.root.scale.x); // noop keep scale crisp
    void fadeAlpha;
  }

  function updateSeagulls(now, dt, moodName = 'day') {
    const hideAll = Boolean(reducedMotionMedia?.matches) || state.foldedFlat || overlayPaused;
    seagullGroup.visible = !hideAll;
    seagullShadowGroup.visible = !hideAll;
    if (hideAll) return;

    const preset = MOOD_PRESETS[moodName] || MOOD_PRESETS.day;
    const [kx, ky, kz] = preset.keyDir;
    const baseShadowOpacity = moodName === 'night' ? 0.10 : (moodName === 'golden' ? 0.18 : 0.23);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    for (const flight of seagullFlocks) {
      if (!flight.active) {
        for (const b of flight.birds) {
          b.root.visible = false;
          b.shadowMesh.visible = false;
        }
        flight.cooldown -= dt;
        if (flight.cooldown <= 0) {
          launchSeagullFlight(flight);
        }
        continue;
      }

      flight.progress += dt / flight.duration;
      if (flight.progress >= 1) {
        flight.active = false;
        flight.progress = 0;
        flight.cooldown = flight.minDelay + Math.random() * (flight.maxDelay - flight.minDelay);
        for (const b of flight.birds) {
          b.root.visible = false;
          b.shadowMesh.visible = false;
        }
        continue;
      }

      const u = clamp(flight.progress, 0, 1);
      const fadeIn = smoothstep01(0.0, 0.08, u);
      const fadeOut = 1 - smoothstep01(0.90, 1.0, u);
      const edgeFade = fadeIn * fadeOut;

      // Independent world-space curve & analytic derivative
      const wx = lerp(flight.startX, flight.endX, u);
      const wy = flight.baseY + Math.sin(u * Math.PI) * flight.arcY;
      const wz = lerp(flight.startZ, flight.endZ, u) + Math.sin(u * Math.PI * 2) * flight.curveZ;

      const vx = (flight.endX - flight.startX) / flight.duration;
      const vy = (Math.cos(u * Math.PI) * Math.PI * flight.arcY) / flight.duration;
      const vz = ((flight.endZ - flight.startZ) + Math.cos(u * Math.PI * 2) * Math.PI * 2 * flight.curveZ) / flight.duration;

      const yaw = Math.atan2(-vz, vx);
      const pitch = clamp(Math.atan2(vy, Math.max(0.01, Math.hypot(vx, vz))), -0.32, 0.32);
      const turnBank = clamp((Math.cos(u * Math.PI * 2) * flight.curveZ) * 0.09, -0.18, 0.18);
      // Tilt dorsal wing surface gently toward +Z camera for clear silhouette reading regardless of L/R direction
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
        applyGullWingAngles(b, now, b.phaseOffset, edgeFade);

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
          _gullProj.set(bx, by, bz).project(camera);
          const vis = _gullProj.z < 1 && Math.abs(_gullProj.x) <= 0.96 && Math.abs(_gullProj.y) <= 0.98;
          flight.screenPos = {
            x: Math.round((_gullProj.x * 0.5 + 0.5) * w),
            y: Math.round((-_gullProj.y * 0.5 + 0.5) * h),
            visible: vis,
          };
          if (!flight.callTriggered && vis && Math.abs(_gullProj.x) <= 0.78) {
            flight.callTriggered = true;
            if (flight.forceCall || Math.random() < flight.callProb) {
              onSeagullCall?.(flight.forceCall);
            }
          }
        }
      });
    }
  }

  // Build 5 Pop-Up Islands
  const islandGroups = [];
  const islandAnchors = [];
  const rayTargets = [];

  const cardBaseOpts = { paper, thickness: 0.08, pxPerUnit: 64 };

  ISLANDS.forEach((isl, idx) => {
    const root = new THREE.Group();
    root.position.set(isl.x, 0, isl.z);
    scene.add(root);
    islandGroups.push(root);

    // Contact base disc
    const baseDisc = makeIslandBaseDisc(4.4, paper);
    root.add(baseDisc);

    // Layered emerald cardstock hills
    const hills = layeredCard([
      { pts: shapeHill(6.4, 2.35, -0.35), paint: paintMossHill('#4ba75d', '#86d672'), z: -0.6 },
      { pts: shapeHill(5.0, 1.55, 0.25), paint: paintMossHill('#62bf6e', '#a3e483'), z: 0.5 },
    ], { ...cardBaseOpts, seed: 100 + idx * 17 });
    addPopHinge(root, hills, { at: [0, 0.24, -0.35], delay: 0.03 + idx * 0.03, size: 0.45 });

    // Landmark per island
    if (idx === 0) {
      // Island 1: Folded 3D Cozy Cottage + Fence + Palms
      const cottage = boxFold({
        w: 2.7, d: 2.1, wallH: 1.75, roofH: 1.3, overhang: 0.22,
        paper, seed: 501,
        paints: {
          front: paintCottageWall(),
          gable: paintCottageGable(),
          roof: paintTerracottaRoof(),
        },
      });
      cottage.position.z = 1.05;
      const cottageHolder = new THREE.Group();
      cottageHolder.add(cottage);
      addPopHinge(root, cottageHolder, { at: [-0.2, 0.25, 0.2], yaw: 0.18, delay: 0.14, size: 0.6 });

      const palmA = crossCard(shapePalmLeafCrown(2.8, 3.8), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 502 });
      addPopHinge(root, palmA, { at: [-2.1, 0.22, -0.6], yaw: 0.25, delay: 0.22, size: 0.45, swayAmp: 0.9 });

      const palmB = crossCard(shapePalmLeafCrown(2.4, 3.1), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 503 });
      addPopHinge(root, palmB, { at: [2.0, 0.2, 0.55], yaw: -0.3, delay: 0.25, size: 0.38, swayAmp: 0.85 });

      const fence = makeCard(shapeFence(2.3, 0.54), { ...cardBaseOpts, paint: paintWoodPlank('#dea66a'), seed: 504 });
      addPopHinge(root, fence, { at: [0.3, 0.22, 1.55], yaw: -0.08, delay: 0.28, size: 0.25 });
    } else if (idx === 1) {
      // Island 2: Striped Prism Lighthouse + Pier + Mini Sailboat
      const fp = [[-0.85, 0.7], [0.85, 0.7], [0.65, -0.8], [-0.65, -0.8]];
      const tower = prismFold(fp, {
        h: 3.6, roof: 'cone', roofH: 1.25, paper, seed: 520, center: true,
        paints: { wall: paintLighthouseWall(), roof: paintTerracottaRoof() },
      });
      addPopHinge(root, tower, { at: [0, 0.25, -0.15], yaw: 0.15, delay: 0.14, size: 0.7 });

      const palm = crossCard(shapePalmLeafCrown(2.6, 3.4), { ...cardBaseOpts, paint: paintPalmFoliage(), seed: 521 });
      addPopHinge(root, palm, { at: [-2.05, 0.22, 0.25], yaw: 0.4, delay: 0.22, size: 0.42, swayAmp: 0.9 });

      const sailboat = makeCard(
        [[-0.75, 0.28], [0.75, 0.28], [0.48, 0], [-0.48, 0], [-0.04, 0.28], [-0.04, 1.35], [0.62, 0.44]],
        {
          ...cardBaseOpts,
          seed: 522,
          back: 'mirror',
          paint: (P) => {
            P.fill('#f7edd8');
            P.layer((g) => {
              g.fillStyle = '#e56f55';
              g.beginPath();
              g.moveTo(-0.02, 0.38); g.lineTo(-0.02, 1.3); g.lineTo(0.58, 0.44); g.closePath();
              g.fill();
            }, '#e56f55', { lip: 0.65 });
          },
        }
      );
      addPopHinge(root, sailboat, { at: [2.1, 0.14, 1.45], yaw: -0.35, delay: 0.26, size: 0.3, swayAmp: 1.1 });
    } else if (idx === 2) {
      // Island 3: Sunny Apple Orchard + Folded Picnic Table
      const tree = crossCard(shapeRoundTree(3.5, 4.3), { ...cardBaseOpts, paint: paintAppleTree(), seed: 540 });
      addPopHinge(root, tree, { at: [0.55, 0.25, -0.45], yaw: 0.2, delay: 0.15, size: 0.65, swayAmp: 0.7 });

      const table = boxFold({
        w: 1.65, d: 1.15, wallH: 0.58, roofH: 0.18, overhang: 0.18,
        paper, seed: 541,
        paints: {
          front: paintWoodPlank('#df9f64'),
          gable: paintWoodPlank('#c8864c'),
          roof: paintWoodPlank('#ebba82'),
        },
      });
      table.position.z = 0.55;
      const tblWrap = new THREE.Group();
      tblWrap.add(table);
      addPopHinge(root, tblWrap, { at: [-1.1, 0.24, 0.75], yaw: -0.22, delay: 0.22, size: 0.35 });

      const bush = makeCard(shapeHill(2.1, 1.0, 0.15, 10), { ...cardBaseOpts, paint: paintMossHill('#5ab858', '#f9c25b'), seed: 542 });
      addPopHinge(root, bush, { at: [1.85, 0.22, 0.85], yaw: 0.1, delay: 0.26, size: 0.3, swayAmp: 0.6 });
    } else if (idx === 3) {
      // Island 4: Windmill Tower with Spinning 4-Blade Rotor + Puppy House
      const mill = boxFold({
        w: 2.0, d: 1.8, wallH: 2.7, roofH: 1.15, overhang: 0.18,
        paper, seed: 560,
        paints: {
          front: paintCottageWall(),
          gable: paintCottageGable(),
          roof: paintMossHill('#4ba79f', '#7edcd2'),
        },
      });
      mill.position.z = 0.9;
      const rotor = new THREE.Group();
      rotor.position.set(0, 2.35, 1.06);
      for (let b = 0; b < 4; b++) {
        const blade = makeCard([[-0.18, 0], [0.18, 0], [0.24, 1.55], [-0.24, 1.55]], {
          ...cardBaseOpts,
          seed: 565 + b,
          paint: (P) => {
            P.fill('#fff8ea');
            P.marks('stripe', { color: '#58c4b8', alpha: 0.55, size: 0.16 });
          },
          back: 'mirror',
          effects: 0,
        });
        blade.rotation.z = (b * Math.PI) / 2;
        rotor.add(blade);
      }
      mill.add(rotor);
      windmillRotors.push(rotor);

      const millWrap = new THREE.Group();
      millWrap.add(mill);
      addPopHinge(root, millWrap, { at: [-0.45, 0.25, -0.1], yaw: 0.14, delay: 0.14, size: 0.65 });

      const dogHouse = boxFold({
        w: 1.25, d: 1.1, wallH: 0.82, roofH: 0.65, overhang: 0.14,
        paper, seed: 561,
        paints: {
          front: paintWoodPlank('#f3d5a5'),
          gable: paintWoodPlank('#e2bf8b'),
          roof: paintTerracottaRoof(),
        },
      });
      dogHouse.position.z = 0.55;
      const dhWrap = new THREE.Group();
      dhWrap.add(dogHouse);
      addPopHinge(root, dhWrap, { at: [1.65, 0.22, 0.8], yaw: -0.32, delay: 0.22, size: 0.35 });
    } else {
      // Island 5: Pastel Cutout Rainbow Arch + Star Turret
      const rainbow = makeCard(shapeArchOuter(3.15, 0.15), {
        ...cardBaseOpts,
        holes: [shapeArchInner(1.88, 0.3)],
        paint: paintRainbowArch(),
        seed: 580,
        back: 'mirror',
      });
      addPopHinge(root, rainbow, { at: [0, 0.24, -0.5], yaw: 0, delay: 0.12, size: 0.72 });

      const turret = boxFold({
        w: 1.85, d: 1.65, wallH: 2.15, roofH: 1.2, overhang: 0.18,
        paper, seed: 581,
        paints: {
          front: paintCottageWall(),
          gable: paintCottageGable(),
          roof: (P) => { P.gradient('#ffd66b', '#eba22c', 0.1); P.felt(0.45); },
        },
      });
      turret.position.z = 0.82;
      const tWrap = new THREE.Group();
      tWrap.add(turret);
      addPopHinge(root, tWrap, { at: [0, 0.25, 0.45], yaw: -0.1, delay: 0.2, size: 0.55 });
    }

    // World anchor above island for floating frosted word plaque (per-island tall landmark clearance)
    const PLAQUE_HEIGHTS = [4.65, 5.45, 5.05, 4.90, 4.85];
    const anchor = new THREE.Object3D();
    anchor.position.set(0, PLAQUE_HEIGHTS[idx] || 4.85, 0.55);
    root.add(anchor);
    islandAnchors.push(anchor);

    // Raycast hit proxy cylinder
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 4.5, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 2.1;
    hitMesh.userData.islandIdx = idx;
    root.add(hitMesh);
    rayTargets.push(hitMesh);
  });

  // ================= True 60fps 3D Articulated Papercraft Rowing Boat =================
  const boatRoot = new THREE.Group();
  boatRoot.position.set(ISLANDS[0].x, 0, 4.65);
  scene.add(boatRoot);

  const hullPivot = new THREE.Group();
  hullPivot.position.y = 0.10;
  boatRoot.add(hullPivot);

  // Enclosed tapered hexagonal wooden hull + inner recessed deck + cardstock plank flanks
  const hullCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.60, 0.44, 0.64, 6),
    paperMaterial({ color: '#d78a47', map: paper.map, normalMap: paper.normalMap, normalScale: 0.42 })
  );
  hullCore.rotation.y = Math.PI / 2;
  hullCore.scale.set(1.05, 1.0, 2.75);
  hullCore.position.y = 0.34;
  hullCore.castShadow = true;
  hullCore.receiveShadow = true;

  const hullBilge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.39, 0.14, 6),
    paperMaterial({ color: '#7b4822', map: paper.map })
  );
  hullBilge.rotation.y = Math.PI / 2;
  hullBilge.scale.set(0.95, 1.0, 2.52);
  hullBilge.position.y = 0.605;
  hullBilge.receiveShadow = true;

  const sidePlankShape = [[-0.86, 0.64], [0.86, 0.64], [0.64, 0], [-0.64, 0]];
  const hullFront = makeCard(sidePlankShape, { ...cardBaseOpts, thickness: 0.05, paint: paintWoodPlank('#e29a54'), seed: 701, back: 'kraft' });
  hullFront.position.set(0, 0.02, 0.43);
  hullFront.rotation.x = 0.22;

  const hullBack = makeCard(sidePlankShape, { ...cardBaseOpts, thickness: 0.05, paint: paintWoodPlank('#c87e3e'), seed: 702, back: 'kraft' });
  hullBack.position.set(0, 0.02, -0.43);
  hullBack.rotation.x = -0.22;

  const hullSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.09, 0.94),
    paperMaterial({ color: '#b56c32', map: paper.map })
  );
  hullSeat.position.y = 0.66;
  hullSeat.castShadow = true;

  // Bow striped cardstock pennant flag
  const flagMast = makeCard([[-0.03, 0], [0.03, 0], [0.03, 1.35], [-0.03, 1.35]], {
    ...cardBaseOpts, paint: paintWoodPlank('#9b5c2d'), seed: 703, thickness: 0.04, effects: 0,
  });
  flagMast.position.set(1.26, 0.56, 0);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(1.26, 1.44, 0);
  const flagCard = makeCard([[0, -0.22], [0, 0.26], [0.78, 0.04]], {
    ...cardBaseOpts,
    seed: 704,
    back: 'mirror',
    thickness: 0.04,
    paint: (P) => {
      P.fill('#f9f4e7');
      P.marks('stripe', { color: '#19c8b9', alpha: 0.85, size: 0.22 });
    },
  });
  flagPivot.add(flagCard);
  hullPivot.add(hullCore, hullBilge, hullFront, hullBack, hullSeat, flagMast, flagPivot);

  // Two real 3D articulated wooden oars extending outward laterally from port & starboard gunwales
  function buildOar(seed) {
    const g = new THREE.Group();
    const shaft = makeCard([[-0.055, -0.35], [0.055, -0.35], [0.055, 1.92], [-0.055, 1.92]], {
      ...cardBaseOpts, paint: paintWoodPlank('#a86531'), seed, thickness: 0.05, back: 'mirror', effects: 0,
    });
    const blade = makeCard([[-0.25, 1.82], [0.25, 1.82], [0.19, 2.75], [-0.19, 2.75]], {
      ...cardBaseOpts,
      seed: seed + 1,
      thickness: 0.06,
      back: 'mirror',
      paint: (P) => {
        P.gradient('#f79b5c', '#df6d3c', 0.2);
        P.felt(0.35);
        P.layer((ctx) => {
          ctx.fillStyle = '#fff8ea';
          ctx.fillRect(-0.25, 1.92, 0.50, 0.16);
        }, '#fff8ea', { lip: 0.4 });
      },
    });
    g.add(shaft, blade);
    return g;
  }

  const rowlockGeo = new THREE.BoxGeometry(0.14, 0.12, 0.12);
  const rowlockMat = paperMaterial({ color: '#78461f', map: paper.map });
  const leftRowlock = new THREE.Mesh(rowlockGeo, rowlockMat);
  leftRowlock.position.set(0.06, 0.68, 0.56);
  const rightRowlock = new THREE.Mesh(rowlockGeo, rowlockMat);
  rightRowlock.position.set(0.06, 0.68, -0.56);
  hullPivot.add(leftRowlock, rightRowlock);

  const leftOarPivot = new THREE.Group();
  leftOarPivot.rotation.order = 'YXZ';
  leftOarPivot.position.set(0.06, 0.72, 0.57);
  const leftOarMesh = buildOar(710);
  leftOarMesh.rotation.x = Math.PI * 0.54;
  leftOarPivot.add(leftOarMesh);

  const rightOarPivot = new THREE.Group();
  rightOarPivot.rotation.order = 'YXZ';
  rightOarPivot.position.set(0.06, 0.72, -0.57);
  const rightOarMesh = buildOar(720);
  rightOarMesh.rotation.x = -Math.PI * 0.54;
  rightOarPivot.add(rightOarMesh);

  hullPivot.add(leftOarPivot, rightOarPivot);

  // Warm caramel little beaver pop-up cutout with handmade storybook cardstock back
  const otterPivot = new THREE.Group();
  otterPivot.position.set(-0.08, 0.42, 0);
  hullPivot.add(otterPivot);

  function buildStorybookPaperBack(img) {
    const sw = img.naturalWidth || img.width || 1;
    const sh = img.naturalHeight || img.height || 1;
    const scaleDown = Math.min(1, 768 / Math.max(sw, sh));
    const cw = Math.max(2, Math.round(sw * scaleDown));
    const ch = Math.max(2, Math.round(sh * scaleDown));

    const mkCanvas = () => {
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      return c;
    };

    // Horizontally mirrored silhouette so imageCard's internal flipX aligns rims 1:1 with frontC
    const sil = mkCanvas();
    const sctx = sil.getContext('2d');
    sctx.translate(cw, 0);
    sctx.scale(-1, 1);
    sctx.drawImage(img, 0, 0, cw, ch);

    const backC = mkCanvas();
    const bctx = backC.getContext('2d');

    // 1. Warm kraft-parchment watercolor gradient base
    const grad = bctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#e8d2ad');
    grad.addColorStop(0.52, '#d8bc8e');
    grad.addColorStop(1, '#c5a270');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, cw, ch);

    // 2. Soft hand-painted watercolor tonal variation
    const r = P2.rng(77);
    for (let i = 0; i < 16; i++) {
      const px = r() * cw;
      const py = r() * ch;
      const rad = 45 + r() * 95;
      const wash = bctx.createRadialGradient(px, py, 2, px, py, rad);
      const isWarm = i % 2 === 0;
      wash.addColorStop(0, isWarm ? 'rgba(138, 92, 45, 0.08)' : 'rgba(255, 246, 224, 0.10)');
      wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = wash;
      bctx.fillRect(0, 0, cw, ch);
    }

    // 3. Rich cotton cardstock paper fibres & pulp grain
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

    // 4. Papercraft innerShade perimeter depth shadow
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

    // 5. Hand-cut cardstock rim: inner eroded mask -> dark cut hairline + pale paper bevel
    const inner = mkCanvas();
    const nctx = inner.getContext('2d');
    nctx.drawImage(sil, 0, 0);
    nctx.globalCompositeOperation = 'destination-in';
    const dpx = 4.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      nctx.drawImage(sil, Math.cos(a) * dpx, Math.sin(a) * dpx);
    }

    const litRim = mkCanvas();
    const lctx = litRim.getContext('2d');
    lctx.drawImage(inner, 0, 0);
    lctx.globalCompositeOperation = 'destination-out';
    lctx.drawImage(inner, -4.5, 4.5);
    lctx.globalCompositeOperation = 'source-in';
    lctx.fillStyle = 'rgba(255, 246, 224, 0.58)';
    lctx.fillRect(0, 0, cw, ch);
    bctx.drawImage(litRim, 0, 0);

    const darkRim = mkCanvas();
    const dctx = darkRim.getContext('2d');
    dctx.drawImage(sil, 0, 0);
    dctx.globalCompositeOperation = 'destination-out';
    dctx.drawImage(inner, 0, 0);
    dctx.globalCompositeOperation = 'source-in';
    dctx.fillStyle = 'rgba(72, 44, 18, 0.68)';
    dctx.fillRect(0, 0, cw, ch);
    bctx.drawImage(darkRim, 0, 0);

    // 6. Bottom fold-crease contact darkening into boat seat
    const contactGrad = bctx.createLinearGradient(0, ch * 0.78, 0, ch);
    contactGrad.addColorStop(0, 'rgba(60, 35, 14, 0)');
    contactGrad.addColorStop(1, 'rgba(60, 35, 14, 0.32)');
    bctx.fillStyle = contactGrad;
    bctx.fillRect(0, ch * 0.78, cw, ch * 0.22);

    // 7. Cleanly clip to silhouette
    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(sil, 0, 0);

    return backC;
  }

  const otterPromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const backPaper = buildStorybookPaperBack(img);
      const card = imageCard(img, {
        height: 2.15,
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
      otterPivot.add(card);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = './assets/mascot-ocean-wave.webp';
  });

  // Lightweight cardstock splash droplets spawned while rowing
  const splashes = [];
  const splashGeo = new THREE.CircleGeometry(0.18, 10);
  const splashMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  function spawnSplash(wx, wz) {
    const m = new THREE.Mesh(splashGeo, splashMat.clone());
    m.rotation.x = -Math.PI / 2;
    m.position.set(wx + (Math.random() - 0.5) * 0.4, 0.04, wz + (Math.random() - 0.5) * 0.3);
    scene.add(m);
    splashes.push({ mesh: m, life: 1.0, grow: 1.6 });
  }

  // ================= Interactive State & Loop =================
  const BOAT_DWELL_MS = 1500;
  const ISLAND_STEP_WORLD = 13.0;

  const state = {
    selectedIdx: 0,
    isSailing: false,
    foldedFlat: false,
    muted: false,
    mood: 'day',
    boatX: ISLANDS[0].x,
    boatZ: 4.65,
    boatTargetX: ISLANDS[0].x,
    boatYaw: 0.18,
    camX: ISLANDS[0].x,
    camTargetX: ISLANDS[0].x,
    camVelX: 0,
    camDragging: false,
    isPanning: false,
    dragZoomCooldown: 0,
    camZoom: 0.15,
    camZoomTarget: 1,
    camDist: 38,
    rowPhase: 0,
    splashTimer: 0,
    sailStartX: ISLANDS[0].x,
    sailElapsed: 0,
    sailDuration: 1.85,
    sailFollowCamera: true,
    boatDwellPending: false,
    boatDwellTargetIdx: -1,
    lastSwipeThresholdPx: 100,
    lastIngressStartX: ISLANDS[0].x,
  };

  let boatDwellTimer = 0;

  function emitState() {
    onStateChange?.({ ...state, currentIsland: ISLANDS[state.selectedIdx] });
  }

  function stopPaddleAudio() {
    try {
      paddleAudio.pause();
      paddleAudio.currentTime = 0;
    } catch (_) {}
  }

  function startPaddleAudio() {
    if (state.muted) return;
    try {
      paddleAudio.loop = true;
      if (paddleAudio.paused) paddleAudio.play().catch(() => {});
    } catch (_) {}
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

  function computeVisibleHalfWidthAtBoat() {
    const elevY = lerp(0.575, 0.455, state.camZoom);
    const elevZ = lerp(0.818, 0.890, state.camZoom);
    const camPosY = state.camDist * elevY;
    const camPosZ = state.camDist * elevZ;
    const distToBoat = Math.hypot(camPosY - 0.5, camPosZ - 4.65);
    const halfH = distToBoat * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    return halfH * Math.max(0.8, camera.aspect || 1.4);
  }

  function summonBoatFromNegativeSpace(targetIdx) {
    if (overlayPaused || state.camDragging || state.foldedFlat || state.selectedIdx !== targetIdx) return;
    const targetX = ISLANDS[targetIdx].x;
    const rawDist = Math.abs(targetX - state.boatX);
    if (rawDist <= 0.35) {
      state.boatX = targetX;
      state.boatTargetX = targetX;
      state.isSailing = false;
      state.sailFollowCamera = true;
      stopPaddleAudio();
      emitState();
      return;
    }

    const offscreenMargin = computeVisibleHalfWidthAtBoat() + 2.6;
    const dir = targetX >= state.boatX ? 1 : -1;
    const ingressStartX = rawDist > offscreenMargin ? targetX - dir * offscreenMargin : state.boatX;

    state.boatX = ingressStartX;
    state.sailStartX = ingressStartX;
    state.lastIngressStartX = Number(ingressStartX.toFixed(2));
    state.boatTargetX = targetX;
    state.sailElapsed = 0;
    state.sailDuration = clamp(Math.abs(targetX - ingressStartX) / 8.2, 1.05, 1.85);
    state.sailFollowCamera = false;
    state.isSailing = true;
    sfx.unlock();
    startPaddleAudio();
    emitState();
  }

  function scheduleBoatDwell(targetIdx) {
    clearBoatDwellTimer();
    if (Math.abs(state.boatX - ISLANDS[targetIdx].x) <= 0.35) return;
    state.boatDwellPending = true;
    state.boatDwellTargetIdx = targetIdx;
    boatDwellTimer = setTimeout(() => {
      clearBoatDwellTimer();
      summonBoatFromNegativeSpace(targetIdx);
    }, BOAT_DWELL_MS);
  }

  function focusIslandBySwipe(targetIdx, prevOriginIdx) {
    clearBoatDwellTimer();
    const safeIdx = clamp(targetIdx, 0, ISLANDS.length - 1);
    const changed = safeIdx !== prevOriginIdx;
    state.selectedIdx = safeIdx;
    state.camTargetX = ISLANDS[safeIdx].x;
    state.isPanning = false;
    state.dragZoomCooldown = 0;

    if (changed) {
      state.isSailing = false;
      state.sailFollowCamera = true;
      stopPaddleAudio();
      onIslandSelect?.(safeIdx, false, { source: 'swipe' });
    }
    if (Math.abs(state.boatX - ISLANDS[safeIdx].x) > 0.35) {
      scheduleBoatDwell(safeIdx);
    }
    emitState();
  }

  function sailTo(idx, opts = {}) {
    const { source = 'api', followCamera = true } = opts;
    clearBoatDwellTimer();
    const safeIdx = clamp(idx, 0, ISLANDS.length - 1);
    const targetX = ISLANDS[safeIdx].x;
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
      startPaddleAudio();
    } else {
      state.boatX = targetX;
      state.boatTargetX = targetX;
      state.isSailing = false;
      state.sailFollowCamera = true;
      stopPaddleAudio();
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
    const preset = MOOD_PRESETS[moodName] || MOOD_PRESETS.day;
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
    PAPER_LIGHT.leak.value.set(preset.leak || '#a0602c');

    for (const m of glowMaterials) {
      m.emissiveIntensity = preset.glow;
    }
    for (const cl of cloudActors) {
      cl.shadowMat.color.set(preset.cloudShadowColor);
      for (const { mat, layerScale } of cl.mats) {
        mat.color.set(preset.cloudTint);
        mat.opacity = preset.cloudOpacity * cl.opacityWeight * layerScale;
      }
    }
    for (const fl of seagullFlocks) {
      for (const b of fl.birds) {
        b.shadowMat.color.set(preset.cloudShadowColor);
      }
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
    if (state.muted) stopPaddleAudio();
    emitState();
  }

  // Camera framing & single-step distance-gated rubber-band drag + wheel pan + raycast click
  const cameraTarget = new THREE.Vector3(state.camX, 1.2, 0.8);
  let dragStartX = 0;
  let dragTotalDx = 0;
  let dragOriginIdx = 0;
  let dragOriginCamX = ISLANDS[0].x;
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
    if (wheelSnapTimer) {
      clearTimeout(wheelSnapTimer);
      wheelSnapTimer = 0;
    }
    wheelAccum = 0;
    wheelSteppedInBurst = false;
    state.camDragging = true;
    dragStartX = e.clientX;
    dragTotalDx = 0;
    dragOriginIdx = state.selectedIdx;
    dragOriginCamX = ISLANDS[state.selectedIdx].x;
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
      const atEdge = (dragOriginIdx === 0 && rawWorldDelta < 0) || (dragOriginIdx === ISLANDS.length - 1 && rawWorldDelta > 0);
      const bandedDelta = applyRubberBand(rawWorldDelta, atEdge ? 0 : ISLAND_STEP_WORLD, atEdge ? 3.8 : 3.4);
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
      const targetIdx = clamp(dragOriginIdx + step, 0, ISLANDS.length - 1);
      if (step !== 0 && targetIdx !== dragOriginIdx) {
        // Gentle kinetic nudge adds tactile storybook spring rebound after snapping 1 level
        state.camVelX += step * 3.5;
      }
      focusIslandBySwipe(targetIdx, dragOriginIdx);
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
      const targetIdx = clamp(originIdx + step, 0, ISLANDS.length - 1);
      if (targetIdx === originIdx) {
        state.camVelX += step * 11;
      } else {
        state.camVelX += step * 3.5;
        focusIslandBySwipe(targetIdx, originIdx);
      }
    } else if (!wheelSteppedInBurst) {
      const originX = ISLANDS[state.selectedIdx].x;
      const rawWorldDelta = wheelAccum * 0.032;
      const atEdge = (state.selectedIdx === 0 && rawWorldDelta < 0) || (state.selectedIdx === ISLANDS.length - 1 && rawWorldDelta > 0);
      state.camTargetX = originX + applyRubberBand(rawWorldDelta, atEdge ? 0 : 4.2, 2.4);
    }

    if (wheelSnapTimer) clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      wheelSnapTimer = 0;
      wheelAccum = 0;
      wheelSteppedInBurst = false;
      state.camTargetX = ISLANDS[state.selectedIdx].x;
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

  // Screen projection helper for floating HTML plaques
  const _proj = new THREE.Vector3();
  function getProjectedAnchors() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    return islandAnchors.map((anchor, idx) => {
      anchor.getWorldPosition(_proj);
      _proj.project(camera);
      const visible = _proj.z < 1 && _proj.x > -1.15 && _proj.x < 1.15;
      return {
        idx,
        x: (_proj.x * 0.5 + 0.5) * w,
        y: (-_proj.y * 0.5 + 0.5) * h,
        visible,
      };
    });
  }

  // Main animation loop
  let prevTime = performance.now() * 0.001;
  let rafId = 0;

  /** Animate bilateral oars, otter lean, hull bob, flag flutter, and oar splashes during active rowing. */
  function driveActiveRowing(dt, now, dir) {
    state.rowPhase += dt * 11.5;
    const sweep = Math.sin(state.rowPhase) * 0.76;
    const dip = -Math.cos(state.rowPhase) * 0.14 + 0.06;

    leftOarPivot.rotation.set(dip, sweep, 0);
    rightOarPivot.rotation.set(-dip, -sweep, 0);

    otterPivot.rotation.z = -Math.sin(state.rowPhase) * 0.14;
    hullPivot.position.y = 0.10 + Math.abs(Math.sin(state.rowPhase)) * 0.09;
    hullPivot.rotation.z = Math.cos(state.rowPhase) * 0.045;
    flagPivot.rotation.y = Math.sin(now * 11) * 0.28;

    state.splashTimer += dt;
    if (state.splashTimer > 0.16 && dip > 0.10) {
      state.splashTimer = 0;
      const oarOffsetX = Math.sin(sweep) * 1.9 * dir;
      spawnSplash(state.boatX + oarOffsetX, state.boatZ + 2.35);
      spawnSplash(state.boatX + oarOffsetX, state.boatZ - 2.35);
    }
  }

  /** Settle oars and hull gently when docked or paused mid-swipe. */
  function settleIdleDocking(dt, now) {
    state.boatZ = lerp(state.boatZ, 4.65, clamp(dt * 4, 0, 1));
    state.boatYaw = lerpAngle(state.boatYaw, 0.22, clamp(dt * 3.5, 0, 1));
    const idleSweep = Math.sin(now * 1.4) * 0.06;
    leftOarPivot.rotation.set(-0.04, idleSweep, 0);
    rightOarPivot.rotation.set(0.04, -idleSweep, 0);
    otterPivot.rotation.z = Math.sin(now * 1.6) * 0.03;
    hullPivot.position.y = 0.10 + Math.sin(now * 2.1) * 0.055;
    hullPivot.rotation.z = Math.sin(now * 1.5) * 0.025;
    flagPivot.rotation.y = Math.sin(now * 4.5) * 0.14;
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    const now = performance.now() * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - prevTime));
    prevTime = now;

    // 1. Update pop-up hinges & wind sway
    for (const item of hinges) {
      if (item.swayAmp > 0) {
        item.h.sway = windSway(now, item.x, item.z, { amp: item.swayAmp, heroHeight: 2.2 });
      }
      item.h.update(dt);
    }

    // 2. Spin windmill rotors
    for (const r of windmillRotors) {
      r.rotation.z -= dt * 1.45;
    }

    // 3. Drift sky clouds, light-projected ocean shadows & independent 3D seagulls
    updateCloudAndShadows(now, dt, state.mood);
    updateSeagulls(now, dt, state.mood);

    // 4. Boat sailing & frame-rate-locked 3D oar kinematics
    if (state.isSailing) {
      state.sailElapsed += dt;
      const u = clamp(state.sailElapsed / state.sailDuration, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const dir = state.boatTargetX >= state.sailStartX ? 1 : -1;
      const sailLead = dir * 1.65 * Math.sin(u * Math.PI);
      state.boatX = lerp(state.sailStartX, state.boatTargetX, ease);
      state.boatZ = 4.65 + Math.sin(u * Math.PI) * 0.58;
      if (state.sailFollowCamera && !state.camDragging) {
        state.camTargetX = clamp(state.boatX + sailLead, -28, 28);
      }

      const targetYaw = dir > 0 ? 0.08 : Math.PI - 0.08;
      state.boatYaw = lerpAngle(state.boatYaw, targetYaw, clamp(dt * 7.5, 0, 1));
      driveActiveRowing(dt, now, dir);

      if (u >= 1) {
        state.boatX = state.boatTargetX;
        state.camTargetX = state.boatTargetX;
        state.isSailing = false;
        state.sailFollowCamera = true;
        stopPaddleAudio();
        emitState();
      }
    } else {
      stopPaddleAudio();
      settleIdleDocking(dt, now);
    }

    boatRoot.position.set(state.boatX, 0, state.boatZ);
    boatRoot.rotation.y = state.boatYaw;

    // 5. Update splash particles
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.life -= dt * 1.45;
      sp.mesh.scale.setScalar(1 + (1 - sp.life) * sp.grow);
      sp.mesh.material.opacity = Math.max(0, sp.life * 0.8);
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        sp.mesh.material.dispose();
        splashes.splice(i, 1);
      }
    }

    // 6. Cinematic dynamic camera framing, underdamped spring rebound & shadow fit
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
      // Underdamped harmonic spring (k=62, zeta=0.56) in 2 sub-steps for responsive rebound feel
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
    ready: otterPromise,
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
      seagullFlocks.map((f) => ({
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
      const target = seagullFlocks.find((f) => f.id === kind) || seagullFlocks[0];
      launchSeagullFlight(target, { forceCall: true, initialProgress });
      updateSeagulls(performance.now() * 0.001, 0, state.mood);
      return {
        id: target.id,
        dir: target.dir,
        worldPos: target.worldPos,
        screenPos: target.screenPos,
      };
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
      stopPaddleAudio();
      window.removeEventListener('resize', resize);
      if (post) post.dispose();
      renderer.dispose();
    },
  };
}
