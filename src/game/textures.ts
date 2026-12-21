import * as THREE from 'three';

export interface GameTextureSet {
  trackMain: THREE.CanvasTexture;
  trackAlt: THREE.CanvasTexture;
  finishChecker: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  rampChevron: THREE.CanvasTexture;
  iceDeck: THREE.CanvasTexture;
  magmaSea: THREE.CanvasTexture;
  basaltRock: THREE.CanvasTexture;
  boostStrip: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  tileRoughness: THREE.CanvasTexture;
  iceBump: THREE.CanvasTexture;
  basaltBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeArenaTileTexture(
  baseA: string,
  baseB: string,
  seamColor: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseA;
  ctx.fillRect(0, 0, size, size);

  const cell = size / 4;
  ctx.fillStyle = baseB;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  // Subtle matte grain texture to avoid flat plastic look
  for (let i = 0; i < 650; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    const alpha = Math.random() * 0.045;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.fillRect(gx, gy, 3, 3);
  }

  // Crisp recessed panel seams
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }

  // Inner highlight bevel line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.strokeRect(x * cell + 8, y * cell + 8, cell - 16, cell - 16);
    }
  }

  // Forward athletic lane chevron
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.34, size * 0.58);
  ctx.lineTo(size * 0.5, size * 0.4);
  ctx.lineTo(size * 0.66, size * 0.58);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

function makeFinishCheckerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const count = 8;
  const cell = size / count;
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e2e8f0' : '#0b1633';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  // Burnished gold finish framing strips
  ctx.fillStyle = '#e6a817';
  ctx.fillRect(0, 0, size, 22);
  ctx.fillRect(0, size - 22, size, 22);

  return finalizeColorTexture(canvas, maxAnisotropy, 2, 1);
}

function makeHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#1e1b4b';
  const stripeW = 42;
  for (let x = -size; x < size * 2; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - size, size);
    ctx.lineTo(x - size, size);
    ctx.closePath();
    ctx.fill();
  }

  // Thin coral edge glow accent
  ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillRect(0, size - 12, size, 12);

  return finalizeColorTexture(canvas, maxAnisotropy, 2, 1);
}

function makeRampChevronTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0, '#047857');
  grad.addColorStop(0.55, '#059669');
  grad.addColorStop(1, '#10b981');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Side rail lines
  ctx.fillStyle = '#0b1633';
  ctx.fillRect(0, 0, 26, size);
  ctx.fillRect(size - 26, 0, 26, size);

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const baseY = size * (0.26 + i * 0.28);
    ctx.beginPath();
    ctx.moveTo(size * 0.22, baseY + 56);
    ctx.lineTo(size * 0.5, baseY - 38);
    ctx.lineTo(size * 0.78, baseY + 56);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(6, 10, 24, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 14, 34, 0.36)');
  grad.addColorStop(1, 'rgba(8, 14, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSkyDomeTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich royal-indigo twilight stadium sky transitioning to warm amber horizon
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, '#0a1430');
  grad.addColorStop(0.28, '#162959');
  grad.addColorStop(0.5, '#3b246b');
  grad.addColorStop(0.68, '#8d3b5c');
  grad.addColorStop(0.79, '#d96b27');
  grad.addColorStop(0.88, '#4a2c5a');
  grad.addColorStop(1.0, '#0f1b3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Warm sunset solar disc glow
  const sunGrad = ctx.createRadialGradient(width * 0.68, height * 0.62, 6, width * 0.68, height * 0.62, 92);
  sunGrad.addColorStop(0, 'rgba(255, 224, 150, 0.85)');
  sunGrad.addColorStop(0.35, 'rgba(242, 106, 27, 0.36)');
  sunGrad.addColorStop(1, 'rgba(242, 106, 27, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle upper twilight stars
  for (let i = 0; i < 65; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height * 0.42;
    const r = Math.random() * 1.4 + 0.5;
    ctx.fillStyle = `rgba(255, 248, 220, ${0.28 + Math.random() * 0.42})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

function makeIceDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Diagonal crystal glints
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 6;
  for (let i = -size; i < size * 2; i += 96) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 180, size);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(12, 74, 110, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  return finalizeColorTexture(canvas, maxAnisotropy, 1, 1);
}

function makeMagmaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 24 + Math.random() * 58;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, '#fde047');
    g.addColorStop(0.45, '#f97316');
    g.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 6, 8);
}

function makeBoostStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    const y = 78 + i * 116;
    ctx.beginPath();
    ctx.moveTo(44, y + 36);
    ctx.lineTo(128, y - 34);
    ctx.lineTo(212, y + 36);
    ctx.stroke();
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 1, 2);
}

function makeLinearTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeTileBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);

  const cell = size / 4;
  // Recessed mortar seams (dark = low height)
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }
  // Micro grip dots & corner rivets
  ctx.fillStyle = '#efefef';
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const bx = x * cell;
      const by = y * cell;
      for (const [rx, ry] of [
        [9, 9],
        [cell - 9, 9],
        [9, cell - 9],
        [cell - 9, cell - 9],
      ]) {
        ctx.beginPath();
        ctx.arc(bx + rx, by + ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Subtle surface grain
  for (let i = 0; i < 420; i++) {
    const v = 175 + Math.floor(Math.random() * 50);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  return makeLinearTexture(canvas, maxAnisotropy, 1, 1);
}

function makeTileRoughnessMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Base mid-matte neoprene/composite deck
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, size, size);
  const cell = size / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#848484' : '#a8a8a8';
      ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
    }
  }
  // Very matte mortar crevices
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(size, i * cell);
    ctx.stroke();
  }
  return makeLinearTexture(canvas, maxAnisotropy, 1, 1);
}

function makeCrackedBumpMap(maxAnisotropy: number, crackColor: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#bcbcbc';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const v = 135 + Math.floor(Math.random() * 85);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 4, 4);
  }
  ctx.strokeStyle = crackColor;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 62;
      y += (Math.random() - 0.5) * 62;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return makeLinearTexture(canvas, maxAnisotropy, 1, 1);
}

export function createGameTextures(maxAnisotropy: number): GameTextureSet {
  const trackMain = makeArenaTileTexture(
    '#1c315e',
    '#253f75',
    'rgba(5, 11, 28, 0.7)',
    'rgba(249, 115, 22, 0.45)',
    maxAnisotropy
  );
  const trackAlt = makeArenaTileTexture(
    '#2c1f57',
    '#392870',
    'rgba(9, 6, 28, 0.72)',
    'rgba(16, 185, 129, 0.48)',
    maxAnisotropy
  );
  const basaltRock = makeArenaTileTexture(
    '#272024',
    '#36292b',
    'rgba(234, 88, 12, 0.44)',
    'rgba(249, 115, 22, 0.56)',
    maxAnisotropy
  );
  const finishChecker = makeFinishCheckerTexture(maxAnisotropy);
  const hazardStripe = makeHazardStripeTexture(maxAnisotropy);
  const rampChevron = makeRampChevronTexture(maxAnisotropy);
  const iceDeck = makeIceDeckTexture(maxAnisotropy);
  const magmaSea = makeMagmaTexture(maxAnisotropy);
  const boostStrip = makeBoostStripTexture(maxAnisotropy);
  const tileBump = makeTileBumpMap(maxAnisotropy);
  const tileRoughness = makeTileRoughnessMap(maxAnisotropy);
  const iceBump = makeCrackedBumpMap(maxAnisotropy, '#525252');
  const basaltBump = makeCrackedBumpMap(maxAnisotropy, '#1e1e1e');
  const contactShadow = makeContactShadowTexture();
  const skyDome = makeSkyDomeTexture();

  return {
    trackMain,
    trackAlt,
    finishChecker,
    hazardStripe,
    rampChevron,
    iceDeck,
    magmaSea,
    basaltRock,
    boostStrip,
    tileBump,
    tileRoughness,
    iceBump,
    basaltBump,
    contactShadow,
    skyDome,
    dispose: () => {
      trackMain.dispose();
      trackAlt.dispose();
      finishChecker.dispose();
      hazardStripe.dispose();
      rampChevron.dispose();
      iceDeck.dispose();
      magmaSea.dispose();
      basaltRock.dispose();
      boostStrip.dispose();
      tileBump.dispose();
      tileRoughness.dispose();
      iceBump.dispose();
      basaltBump.dispose();
      contactShadow.dispose();
      skyDome.dispose();
    },
  };
}
