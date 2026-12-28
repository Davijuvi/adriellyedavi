import * as THREE from "./vendor/three.module.min.js";

const OPEN_MS = 1500;
const CLOSE_MS = 1280;
const PAPER = "./assets/paper.webp";
const SEAL = "./assets/wax-seal.webp";
const COUPLE = "./assets/couple.webp";
const BRANCH = "./assets/branch.webp";

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function span(progress, start, end) {
  return clamp01((progress - start) / (end - start));
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image " + src));
    image.src = src;
  });
}

function drawCover(ctx, image, x, y, width, height, posX, posY) {
  const imageRatio = image.width / image.height;
  const boxRatio = width / height;
  let drawW;
  let drawH;
  if (imageRatio > boxRatio) {
    drawH = height;
    drawW = height * imageRatio;
  } else {
    drawW = width;
    drawH = width / imageRatio;
  }
  const dx = x + (width - drawW) * posX;
  const dy = y + (height - drawH) * posY;
  ctx.drawImage(image, dx, dy, drawW, drawH);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMeasuredText(ctx, element, cardRect, scale, textOverride) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const style = getComputedStyle(element);
  const size = parseFloat(style.fontSize) * scale;
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const maxWidth = rect.width * scale;
  const lineHeight = (parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4) * scale;
  const lines = wrapText(ctx, textOverride ?? element.textContent, maxWidth);
  const x = (rect.left + rect.width / 2 - cardRect.left) * scale;
  let y = (rect.top - cardRect.top) * scale + lineHeight / 2;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
}

function drawIntro(ctx, cardRect, scale) {
  const intro = document.querySelector(".intro");
  const em = document.querySelector(".intro em");
  if (!intro) return;
  const plain = intro.textContent.replace(em ? em.textContent : "", "").trim();
  drawMeasuredText(ctx, intro, cardRect, scale, plain);
  if (!em) return;
  const rect = em.getBoundingClientRect();
  const style = getComputedStyle(em);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * scale}px ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    em.textContent,
    (rect.left + rect.width / 2 - cardRect.left) * scale,
    (rect.top + rect.height / 2 - cardRect.top) * scale
  );
}

function drawButton(ctx, element, cardRect, scale) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const style = getComputedStyle(element);
  const x = (rect.left - cardRect.left) * scale;
  const y = (rect.top - cardRect.top) * scale;
  const w = rect.width * scale;
  const h = rect.height * scale;
  const radius = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = style.backgroundColor;
  ctx.fill();
  ctx.lineWidth = Math.max(1, parseFloat(style.borderTopWidth) * scale);
  ctx.strokeStyle = style.borderTopColor;
  ctx.stroke();
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * scale}px ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(element.textContent.replace(/\s+/g, " ").trim(), x + w / 2, y + h / 2);
}

function makeCardTexture(couple, branch, aspect, full = false) {
  const card = document.querySelector(".invite-card");
  const hero = document.querySelector(".hero");
  const sprig = document.querySelector(".verse-sprig img");
  const cardRect = card ? card.getBoundingClientRect() : null;
  const viewW = Math.max(1, cardRect && cardRect.width ? cardRect.width : 390);
  const viewH = Math.max(1, viewW / Math.max(0.2, aspect || 0.9));
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewW * scale);
  canvas.height = Math.round(viewH * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#F6F2E8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const heroRect = hero ? hero.getBoundingClientRect() : { top: cardRect ? cardRect.top : 0, height: viewH * 0.4, left: cardRect ? cardRect.left : 0, width: viewW };
  const heroTop = Math.max(0, (heroRect.top - (cardRect ? cardRect.top : 0)) * scale);
  const heroH = Math.max(1, (heroRect.height || viewH * 0.4) * scale);
  const heroX = 0;
  const heroW = canvas.width;
  ctx.save();
  ctx.beginPath();
  ctx.rect(heroX, heroTop, heroW, heroH);
  ctx.clip();
  drawCover(ctx, couple, heroX, heroTop, heroW, heroH, 0.5, 0.28);
  const fade = ctx.createLinearGradient(0, heroTop + heroH * 0.54, 0, heroTop + heroH);
  fade.addColorStop(0, "rgba(246, 242, 232, 0)");
  fade.addColorStop(0.38, "rgba(246, 242, 232, 0.42)");
  fade.addColorStop(0.68, "rgba(246, 242, 232, 0.88)");
  fade.addColorStop(0.86, "#F6F2E8");
  fade.addColorStop(1, "#F6F2E8");
  ctx.fillStyle = fade;
  ctx.fillRect(heroX, heroTop + heroH * 0.54, heroW, heroH * 0.46);
  ctx.restore();

  if (sprig && cardRect) {
    const sprigRect = sprig.getBoundingClientRect();
    ctx.drawImage(
      branch,
      (sprigRect.left - cardRect.left) * scale,
      (sprigRect.top - cardRect.top) * scale,
      sprigRect.width * scale,
      sprigRect.height * scale
    );
  }

  if (cardRect) {
    drawMeasuredText(ctx, document.querySelector(".verse p"), cardRect, scale);
    drawMeasuredText(ctx, document.querySelector(".verse footer"), cardRect, scale);
    drawIntro(ctx, cardRect, scale);
    drawMeasuredText(ctx, document.querySelector(".name-adrielly"), cardRect, scale);
    drawMeasuredText(ctx, document.querySelector(".name-e"), cardRect, scale);
    drawMeasuredText(ctx, document.querySelector(".name-davi"), cardRect, scale);
    if (full) {
      drawMeasuredText(ctx, document.querySelector(".message"), cardRect, scale);
      document.querySelectorAll(".details strong, .details span, .address span").forEach((node) => {
        drawMeasuredText(ctx, node, cardRect, scale);
      });
      drawButton(ctx, document.querySelector(".btn-primary"), cardRect, scale);
      drawButton(ctx, document.querySelector(".btn-secondary"), cardRect, scale);
      drawMeasuredText(ctx, document.querySelector(".closing"), cardRect, scale);
      drawMeasuredText(ctx, document.querySelector(".close-invite"), cardRect, scale);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  texture.userData.aspect = canvas.width / canvas.height;
  return texture;
}

function makeHintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pillW = 900;
  const pillH = 148;
  const pillX = (canvas.width - pillW) / 2;
  const pillY = (canvas.height - pillH) / 2;
  const radius = pillH / 2;
  ctx.beginPath();
  ctx.moveTo(pillX + radius, pillY);
  ctx.arcTo(pillX + pillW, pillY, pillX + pillW, pillY + pillH, radius);
  ctx.arcTo(pillX + pillW, pillY + pillH, pillX, pillY + pillH, radius);
  ctx.arcTo(pillX, pillY + pillH, pillX, pillY, radius);
  ctx.arcTo(pillX, pillY, pillX + pillW, pillY, radius);
  ctx.closePath();
  ctx.fillStyle = "rgba(246, 242, 232, 0.9)";
  ctx.fill();

  ctx.font = "700 68px 'Cormorant Garamond', Palatino, Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#363d2c";
  ctx.fillText("TOQUE PARA ABRIR", canvas.width / 2, canvas.height / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function makeShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(256, 270, 30, 256, 270, 230);
  gradient.addColorStop(0, "rgba(72, 60, 40, 0.28)");
  gradient.addColorStop(0.55, "rgba(72, 60, 40, 0.1)");
  gradient.addColorStop(1, "rgba(72, 60, 40, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function applyPaperUVs(geometry, textureWidth, textureHeight, offsetX = 0, offsetY = 0) {
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i) + offsetX;
    const y = position.getY(i) + offsetY;
    uv.setXY(i, x / textureWidth + 0.5, y / textureHeight + 0.5);
  }
  uv.needsUpdate = true;
}

function creaseRibbon(ax, ay, bx, by, width) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = Math.hypot(dx, dy) || 1;
  const nx = (-dy / length) * (width / 2);
  const ny = (dx / length) * (width / 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    ax + nx, ay + ny, 0,
    ax - nx, ay - ny, 0,
    bx + nx, by + ny, 0,
    bx - nx, by - ny, 0,
  ], 3));
  geometry.setIndex([0, 1, 2, 1, 3, 2]);
  geometry.computeVertexNormals();
  return geometry;
}

function paperMaterial(map) {
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.88,
    metalness: 0.01,
    side: THREE.FrontSide,
  });
}

export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch (error) {
    return false;
  }
}

export async function createEnvelopeExperience(canvas, hooks) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xede6d8, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xede6d8);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const cameraBase = new THREE.Vector3(0, 0.18, 8.4);
  camera.position.copy(cameraBase);
  camera.lookAt(0, 0.02, 0);

  scene.add(new THREE.AmbientLight(0xfff8f0, 1.12));
  const key = new THREE.DirectionalLight(0xffe6cc, 1.05);
  key.position.set(-2.4, 3.6, 4.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xf3efe4, 0.28);
  fill.position.set(2.2, 0.4, 2.4);
  scene.add(fill);

  const loader = new THREE.TextureLoader();
  const [paperMap, sealMap, coupleImage, branchImage] = await Promise.all([
    loader.loadAsync(PAPER),
    loader.loadAsync(SEAL),
    loadImage(COUPLE),
    loadImage(BRANCH),
    document.fonts ? document.fonts.ready : Promise.resolve(),
    document.fonts ? document.fonts.load("400 48px 'Alex Brush'") : Promise.resolve(),
  ]);

  paperMap.colorSpace = THREE.SRGBColorSpace;
  paperMap.wrapS = THREE.ClampToEdgeWrapping;
  paperMap.wrapT = THREE.ClampToEdgeWrapping;
  paperMap.generateMipmaps = false;
  paperMap.minFilter = THREE.LinearFilter;
  paperMap.magFilter = THREE.LinearFilter;
  paperMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  sealMap.colorSpace = THREE.SRGBColorSpace;

  const paperW = 2.36;
  const paperH = paperW * (1280 / 720);

  const envelope = new THREE.Group();
  envelope.position.y = -0.55;
  scene.add(envelope);

  const W = 2.28;
  const H = 3.12;
  const pocketTop = 1.04;
  const flapLen = 1.78;

  const backGeo = new THREE.PlaneGeometry(W, H);
  applyPaperUVs(backGeo, paperW, paperH);
  const back = new THREE.Mesh(backGeo, paperMaterial(paperMap));
  back.position.z = -0.045;
  envelope.add(back);

  const lining = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.04, H - 0.04),
    new THREE.MeshStandardMaterial({ color: 0xefe8d8, roughness: 0.92, metalness: 0 })
  );
  lining.position.z = -0.06;
  envelope.add(lining);

  const cardW = W - 0.26;
  const cardH = 2.32;
  let cardTexture = makeCardTexture(coupleImage, branchImage, cardW / cardH);
  let handoffTexture = null;
  let cardMode = "pocket";
  let activeCardW = cardW;
  let activeCardH = cardH;
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(cardW, cardH),
    new THREE.MeshBasicMaterial({
      map: cardTexture,
    })
  );
  const cardRestY = pocketTop - cardH / 2 - 0.08;
  const cardOutY = pocketTop + cardH * 0.38;
  card.position.set(0, cardRestY, -0.01);
  envelope.add(card);

  const pocketH = pocketTop - (-H / 2);
  const pocketY = -H / 2 + pocketH / 2;
  const pocketGeo = new THREE.PlaneGeometry(W, pocketH);
  applyPaperUVs(pocketGeo, paperW, paperH, 0, pocketY);
  const pocket = new THREE.Mesh(pocketGeo, paperMaterial(paperMap));
  pocket.position.set(0, pocketY, 0.1);
  envelope.add(pocket);

  const lip = new THREE.Mesh(
    new THREE.PlaneGeometry(W, 0.018),
    new THREE.MeshStandardMaterial({
      color: 0xd9d0bc,
      roughness: 0.9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  lip.position.set(0, pocketTop, 0.1);
  lip.renderOrder = 1;
  envelope.add(lip);

  const closedFrontGeo = new THREE.PlaneGeometry(W, H);
  applyPaperUVs(closedFrontGeo, paperW, paperH);
  const closedFront = new THREE.Mesh(
    closedFrontGeo,
    new THREE.MeshStandardMaterial({
      map: paperMap,
      roughness: 0.88,
      metalness: 0.01,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    })
  );
  closedFront.position.z = 0.112;
  closedFront.renderOrder = 0;
  envelope.add(closedFront);

  const flapClosedZ = 0.132;
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, H / 2, flapClosedZ);
  envelope.add(flapPivot);

  // ShapeGeometry triangles drop out of the lit, textured pass on some GPUs
  // as soon as the seal fades or the flap rotates. A plain indexed buffer keeps
  // the same paper, lighting, and fold, and stays visible through the opening.
  const flapInset = 0.02;
  const flapGeo = new THREE.BufferGeometry();
  flapGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -W / 2 + flapInset, 0, 0,
    W / 2 - flapInset, 0, 0,
    0, -flapLen, 0,
  ], 3));
  flapGeo.setAttribute("normal", new THREE.Float32BufferAttribute([
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
  ], 3));
  flapGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  flapGeo.setIndex([0, 2, 1]);
  flapGeo.computeBoundingSphere();
  applyPaperUVs(flapGeo, paperW, paperH, 0, H / 2);
  const flapFront = new THREE.Mesh(flapGeo, paperMaterial(paperMap));
  flapPivot.add(flapFront);

  const flapBackGeo = flapGeo.clone();
  const flapBack = new THREE.Mesh(
    flapBackGeo,
    new THREE.MeshStandardMaterial({
      color: 0xefe8d8,
      roughness: 0.9,
      metalness: 0,
      side: THREE.BackSide,
    })
  );
  flapBack.position.z = -0.004;
  flapPivot.add(flapBack);

  const creaseMaterial = new THREE.MeshBasicMaterial({
    color: 0x8a7b64,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const flapEdge = new THREE.Group();
  const sealLocalY = -flapLen + 0.02;
  const sealRadius = 0.33;
  function creaseStop(ax, ay) {
    const bx = 0;
    const by = -flapLen;
    let end = 1;
    for (let step = 1; step <= 40; step += 1) {
      const t = step / 40;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      if (Math.hypot(x, y - sealLocalY) <= sealRadius) {
        end = Math.max(0, (step - 1) / 40);
        break;
      }
    }
    return [ax + (bx - ax) * end, ay + (by - ay) * end];
  }
  const leftStop = creaseStop(-W / 2 + flapInset, 0);
  const rightStop = creaseStop(W / 2 - flapInset, 0);
  const leftCrease = new THREE.Mesh(creaseRibbon(-W / 2 + flapInset, 0, leftStop[0], leftStop[1], 0.01), creaseMaterial);
  const rightCrease = new THREE.Mesh(creaseRibbon(W / 2 - flapInset, 0, rightStop[0], rightStop[1], 0.01), creaseMaterial.clone());
  leftCrease.position.z = 0.003;
  rightCrease.position.z = 0.003;
  leftCrease.renderOrder = 2;
  rightCrease.renderOrder = 2;
  flapEdge.add(leftCrease, rightCrease);
  flapPivot.add(flapEdge);

  const flapShade = new THREE.Mesh(
    flapGeo.clone(),
    new THREE.MeshBasicMaterial({
      color: 0x5c5140,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );
  flapShade.position.set(0.006, -0.02, -0.012);
  flapShade.scale.set(0.985, 0.985, 1);
  flapShade.renderOrder = 1;
  flapPivot.add(flapShade);

  const pocketSeams = new THREE.Group();
  const seamMaterial = new THREE.MeshBasicMaterial({
    color: 0x746854,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const seamLeft = new THREE.Mesh(creaseRibbon(-W / 2, -H / 2, 0, pocketTop - 0.1, 0.014), seamMaterial);
  const seamRight = new THREE.Mesh(creaseRibbon(W / 2, -H / 2, 0, pocketTop - 0.1, 0.014), seamMaterial.clone());
  seamLeft.position.z = 0.104;
  seamRight.position.z = 0.104;
  seamLeft.renderOrder = 1;
  seamRight.renderOrder = 1;
  seamMaterial.opacity = 0;
  seamLeft.material.opacity = 0;
  seamRight.material.opacity = 0;
  pocketSeams.add(seamLeft, seamRight);
  envelope.add(pocketSeams);

  const seal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.62),
    new THREE.MeshStandardMaterial({
      map: sealMap,
      transparent: true,
      roughness: 0.42,
      metalness: 0.04,
      depthWrite: true,
      depthTest: true,
    })
  );
  seal.position.set(0, -flapLen + 0.02, 0.046);
  seal.renderOrder = 20;
  flapPivot.add(seal);

  const hint = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 0.41),
    new THREE.MeshBasicMaterial({
      map: makeHintTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  hint.position.set(0, seal.position.y - 0.58, 0.05);
  hint.renderOrder = 21;
  flapPivot.add(hint);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.15),
    new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  shadow.position.set(0.06, -H / 2 - 0.28, -0.08);
  shadow.rotation.x = -Math.PI / 2.35;
  shadow.scale.set(1.05, 0.72, 1);
  envelope.add(shadow);

  let progress = 0;
  let mode = "idle";
  let raf = 0;
  let startedAt = 0;
  let fromProgress = 0;
  let handoffSent = false;
  let handoffStart = null;
  let disposed = false;
  const targetCameraPos = new THREE.Vector3();
  const targetCameraQuat = new THREE.Quaternion();
  const targetCardPos = new THREE.Vector3();
  const cameraClosedPos = new THREE.Vector3();
  const cameraOpenPos = new THREE.Vector3();
  const cameraClosedLook = new THREE.Vector3(0, -0.55, 0);
  const cameraOpenLook = new THREE.Vector3(0, -0.08, 0);
  const cameraLook = new THREE.Vector3();

  function placeCamera(dist, elevation, lookY, targetPos) {
    targetPos.set(0, dist * Math.sin(elevation) + lookY, dist * Math.cos(elevation));
  }

  function layoutClosedHint(closedDist, tan, aspect) {
    const visH = 2 * closedDist * tan;
    const visW = visH * aspect;
    const hintW = Math.min(1.72, visW * 0.78);
    const hintH = Math.min(0.34, hintW * (0.41 / 1.92) * 1.15);
    hint.scale.set(hintW / 1.92, hintH / 0.41, 1);
    const sealEnvY = H / 2 + seal.position.y;
    const hintHalf = hintH / 2;
    let hintEnvY = sealEnvY - 0.31 - 0.07 - hintHalf;
    const lookLocalY = cameraClosedLook.y - envelope.position.y;
    const visBottom = lookLocalY - visH / 2 + 0.05;
    if (hintEnvY - hintHalf < visBottom) hintEnvY = visBottom + hintHalf;
    hint.position.y = hintEnvY - H / 2;
  }

  function fitCamera() {
    const aspect = camera.aspect || 1;
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const tan = Math.tan(fov / 2);
    const overscan = 1.05;
    const closedDist = Math.min(
      (H / overscan) / (2 * tan),
      (W / overscan) / (2 * tan * aspect)
    );
    const visH = 2 * closedDist * tan;
    const sealEnvY = H / 2 + (-flapLen + 0.02);
    const hintBottom = sealEnvY - 0.31 - 0.48;
    let lookLocalY = 0;
    if (hintBottom < -visH / 2 + 0.06) lookLocalY = hintBottom - 0.06 + visH / 2;
    const maxShift = Math.max(0, (H * 0.98 - visH) / 2);
    lookLocalY = Math.max(-maxShift, Math.min(maxShift, lookLocalY));
    cameraClosedLook.set(0, envelope.position.y + lookLocalY, 0);

    const openSpan = H + flapLen * 1.42;
    let openDist = openSpan / (0.9 * 2 * tan);
    const openFrac = aspect < 0.85 ? 0.7 : 0.32;
    const openWidthDist = (W / openFrac) / (2 * tan * aspect);
    openDist = Math.max(openDist, openWidthDist, closedDist * 1.45);

    const openElevation = aspect < 0.85 ? 0.4 : 0.36;
    placeCamera(closedDist, 0, cameraClosedLook.y, cameraClosedPos);
    placeCamera(openDist, openElevation, cameraOpenLook.y, cameraOpenPos);
    cameraBase.copy(cameraClosedPos);
    layoutClosedHint(closedDist, tan, aspect);
  }

  function visibleInviteAspect() {
    const rect = document.querySelector(".invite-card").getBoundingClientRect();
    const vh = canvas.clientHeight || window.innerHeight;
    const visibleH = Math.max(1, Math.min(rect.height || vh, vh - Math.max(0, rect.top)));
    return Math.max(0.2, (rect.width || 390) / visibleH);
  }

  function setCardMode(mode) {
    if (cardMode === mode && (mode === "pocket" || handoffTexture)) return;
    const previousTop = card.position.y + (activeCardH * card.scale.y) / 2;
    card.geometry.dispose();
    if (mode === "handoff") {
      const aspect = visibleInviteAspect();
      activeCardW = cardW;
      activeCardH = cardW / aspect;
      if (handoffTexture) handoffTexture.dispose();
      handoffTexture = makeCardTexture(coupleImage, branchImage, aspect, true);
      card.geometry = new THREE.PlaneGeometry(activeCardW, activeCardH);
      card.material.map = handoffTexture;
    } else {
      activeCardW = cardW;
      activeCardH = cardH;
      card.geometry = new THREE.PlaneGeometry(cardW, cardH);
      card.material.map = cardTexture;
    }
    card.material.needsUpdate = true;
    cardMode = mode;
    if (card.parent) card.position.y = previousTop - (activeCardH * card.scale.y) / 2;
  }

  function placeCardInPocket(pull, flap) {
    setCardMode("pocket");
    if (card.parent !== envelope) envelope.attach(card);
    card.rotation.set(0, 0, 0);
    card.scale.setScalar(1);
    const cardY = cardRestY + pull * (cardOutY - cardRestY);
    const cardBottom = cardY - (activeCardH * card.scale.y) / 2;
    const cleared = cardBottom > pocketTop + 0.04;
    const cardZ = cleared ? 0.02 : -0.025;
    card.position.set(0, cardY, cardZ);
  }

  function refreshCardTexture() {
    const next = makeCardTexture(coupleImage, branchImage, cardW / cardH);
    if (cardMode === "pocket") {
      card.material.map = next;
      card.material.needsUpdate = true;
    }
    cardTexture.dispose();
    cardTexture = next;
    if (handoffTexture) {
      handoffTexture.dispose();
      handoffTexture = null;
    }
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, true);
    camera.aspect = width / Math.max(1, height);
    fitCamera();
    camera.updateProjectionMatrix();
    if (progress < 0.72) refreshCardTexture();
    applyPose(progress);
    render();
  }

  function frameCamera(p) {
    const dolly = easeInOutCubic(span(p, 0.08, 0.68));
    camera.position.lerpVectors(cameraClosedPos, cameraOpenPos, dolly);
    cameraLook.lerpVectors(cameraClosedLook, cameraOpenLook, dolly);
    camera.lookAt(cameraLook);
  }

  function prepareMatch() {
    const invitation = document.getElementById("invitation");
    const rect = document.querySelector(".invite-card").getBoundingClientRect();
    const scrollTop = invitation ? invitation.scrollTop : 0;
    const cardTop = rect.top + scrollTop;
    const vw = canvas.clientWidth || window.innerWidth;
    const vh = canvas.clientHeight || window.innerHeight;
    const dist = 6;
    const cardZ = 0.55;
    const viewDist = dist - cardZ;
    const visibleH = 2 * viewDist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const visibleW = visibleH * (vw / Math.max(1, vh));
    const targetWorldW = (rect.width / vw) * visibleW;
    const scale = targetWorldW / activeCardW;
    const targetWorldH = activeCardH * scale;
    const topWorldY = (0.5 - cardTop / vh) * visibleH;
    targetCardPos.set(
      ((rect.left + rect.width / 2) / vw - 0.5) * visibleW,
      topWorldY - targetWorldH / 2,
      cardZ
    );
    const savedPos = camera.position.clone();
    const savedQuat = camera.quaternion.clone();
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);
    targetCameraPos.copy(camera.position);
    targetCameraQuat.copy(camera.quaternion);
    camera.position.copy(savedPos);
    camera.quaternion.copy(savedQuat);
    return scale;
  }

  function applyPose(p) {
    const unseal = easeOutCubic(span(p, 0, 0.22));
    const press = Math.sin(Math.min(1, span(p, 0, 0.1)) * Math.PI);
    const flap = easeInOutCubic(span(p, 0.14, 0.58));
    const pull = easeOutQuint(span(p, 0.5, 0.86));
    const leave = easeInOutCubic(span(p, 0.72, 0.9));

    envelope.rotation.x = THREE.MathUtils.degToRad(3.2) * Math.sin(unseal * Math.PI);
    envelope.rotation.z = THREE.MathUtils.degToRad(-1.4) * unseal * (1 - leave);
    envelope.position.y = -0.55 - leave * 5.6;
    envelope.position.z = leave * 0.15;

    seal.scale.setScalar(1 - press * 0.045 + unseal * 0.04);
    seal.position.z = 0.046 + unseal * 0.42;
    seal.material.opacity = 1 - unseal;
    seal.visible = unseal < 0.995;

    hint.material.opacity = 1 - easeOutCubic(span(p, 0.02, 0.2));
    hint.visible = hint.material.opacity > 0.01;

    flapPivot.rotation.x = -flap * Math.PI * 0.99;
    const flapClear = easeOutCubic(span(flap, 0.5, 0.88));
    flapPivot.position.z = flapClosedZ - flapClear * 0.28;
    leftCrease.material.opacity = 0.2 * (1 - flap * 0.35);
    rightCrease.material.opacity = 0.2 * (1 - flap * 0.35);
    flapShade.material.opacity = 0.08 * (1 - flap);
    const pocketReveal = easeOutCubic(span(flap, 0.18, 0.62));
    const frontHide = easeOutCubic(span(flap, 0.02, 0.28));
    closedFront.material.opacity = 1 - frontHide;
    closedFront.visible = closedFront.material.opacity > 0.01;
    lip.material.opacity = 0.7 * pocketReveal * (1 - leave);
    seamLeft.material.opacity = 0.28 * pocketReveal * (1 - leave);
    seamRight.material.opacity = 0.28 * pocketReveal * (1 - leave);
    shadow.material.opacity = 1 - leave;

    if (leave <= 0.001) {
      handoffStart = null;
      placeCardInPocket(pull, flap);
      frameCamera(p);
    } else {
      if (!handoffStart) {
        placeCardInPocket(pull, flap);
        frameCamera(Math.min(p, 0.72));
        const heldW = activeCardW * card.scale.x;
        const heldH = activeCardH * card.scale.y;
        scene.attach(card);
        setCardMode("handoff");
        card.scale.set(heldW / activeCardW, heldH / activeCardH, 1);
        handoffStart = {
          cardPos: card.position.clone(),
          cardQuat: card.quaternion.clone(),
          cardScaleX: card.scale.x,
          cardScaleY: card.scale.y,
          camPos: camera.position.clone(),
          camQuat: camera.quaternion.clone(),
        };
      }
      const targetScale = prepareMatch();
      card.position.lerpVectors(handoffStart.cardPos, targetCardPos, leave);
      card.quaternion.slerpQuaternions(handoffStart.cardQuat, new THREE.Quaternion(), leave);
      card.scale.set(
        THREE.MathUtils.lerp(handoffStart.cardScaleX, targetScale, leave),
        THREE.MathUtils.lerp(handoffStart.cardScaleY, targetScale, leave),
        1
      );
      camera.position.lerpVectors(handoffStart.camPos, targetCameraPos, leave);
      camera.quaternion.slerpQuaternions(handoffStart.camQuat, targetCameraQuat, leave);
    }

    const fade = span(p, 0.92, 1);
    canvas.style.opacity = String(1 - fade);
  }

  function render() {
    if (disposed) return;
    renderer.render(scene, camera);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function tick(now) {
    if (disposed) return;
    if (mode === "closing" && now - startedAt < 280) {
      progress = fromProgress;
      canvas.style.opacity = "1";
      applyPose(progress);
      render();
      raf = requestAnimationFrame(tick);
      return;
    }
    const elapsed = mode === "closing" ? now - startedAt - 280 : now - startedAt;
    const duration = mode === "closing" ? CLOSE_MS : OPEN_MS;
    const t = clamp01(elapsed / duration);
    progress = mode === "closing" ? fromProgress * (1 - easeInOutCubic(t)) : t;
    applyPose(progress);
    render();

    if (mode === "opening" && progress >= 0.92 && !handoffSent) {
      handoffSent = true;
      if (hooks && hooks.onHandoff) hooks.onHandoff();
    }

    if (t < 1) {
      raf = requestAnimationFrame(tick);
      return;
    }

    raf = 0;
    if (mode === "opening") {
      progress = 1;
      applyPose(1);
      render();
      mode = "open";
      stopLoop();
      if (hooks && hooks.onOpened) hooks.onOpened();
    } else if (mode === "closing") {
      progress = 0;
      applyPose(0);
      canvas.style.opacity = "1";
      render();
      mode = "idle";
      stopLoop();
      if (hooks && hooks.onClosed) hooks.onClosed();
    }
  }

  function start(nextMode) {
    stopLoop();
    mode = nextMode;
    fromProgress = progress;
    startedAt = performance.now();
    if (nextMode === "opening") handoffSent = false;
    raf = requestAnimationFrame(tick);
  }

  function open() {
    if (mode === "opening" || mode === "open") return;
    canvas.style.opacity = "1";
    start("opening");
  }

  function close() {
    if (mode === "closing" || mode === "idle") return;
    progress = Math.min(progress, 0.92);
    canvas.style.opacity = "1";
    applyPose(progress);
    render();
    start("closing");
  }

  function showClosed() {
    stopLoop();
    mode = "idle";
    progress = 0;
    handoffSent = false;
    canvas.style.opacity = "1";
    applyPose(0);
    render();
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stopLoop();
    if (hooks && hooks.onContextLost) hooks.onContextLost();
  });

  window.addEventListener("resize", resize);
  resize();
  showClosed();

  return {
    open,
    close,
    showClosed,
    setProgress(value) {
      stopLoop();
      progress = clamp01(value);
      mode = progress >= 1 ? "open" : "idle";
      applyPose(progress);
      render();
    },
    resize,
    stopLoop,
    getProgress() {
      return progress;
    },
    isLoopRunning() {
      return raf !== 0;
    },
    dispose() {
      disposed = true;
      stopLoop();
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}

