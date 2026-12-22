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
  getSkyDomeForStage: (stageId: string) => THREE.CanvasTexture;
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
  const size = 512;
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

interface SkyPalette {
  stops: [number, string][];
  sunX: number;
  sunY: number;
  sunColor: string;
  cloudAlpha: number;
  cloudColor: string;
  stars: boolean;
}

const SKY_PALETTES: Record<string, SkyPalette> = {
  hammers_hell: {
    stops: [
      [0.0, '#1d8cf8'],
      [0.32, '#38bdf8'],
      [0.62, '#bae6fd'],
      [0.78, '#fef3c7'],
      [1.0, '#7dd3fc'],
    ],
    sunX: 0.72,
    sunY: 0.28,
    sunColor: 'rgba(255, 250, 200, 0.92)',
    cloudAlpha: 0.45,
    cloudColor: '#ffffff',
    stars: false,
  },
  falling_path: {
    stops: [
      [0.0, '#7c3aed'],
      [0.3, '#c084fc'],
      [0.58, '#f9a8d4'],
      [0.78, '#fed7aa'],
      [1.0, '#fb7185'],
    ],
    sunX: 0.65,
    sunY: 0.46,
    sunColor: 'rgba(255, 240, 175, 0.92)',
    cloudAlpha: 0.38,
    cloudColor: '#ffe4e6',
    stars: false,
  },
  crazy_vortex: {
    stops: [
      [0.0, '#0284c7'],
      [0.34, '#0ea5e9'],
      [0.64, '#7dd3fc'],
      [0.8, '#e0f2fe'],
      [1.0, '#38bdf8'],
    ],
    sunX: 0.35,
    sunY: 0.25,
    sunColor: 'rgba(255, 255, 220, 0.9)',
    cloudAlpha: 0.42,
    cloudColor: '#f0f9ff',
    stars: false,
  },
  ice_race: {
    stops: [
      [0.0, '#0369a1'],
      [0.35, '#38bdf8'],
      [0.66, '#e0f2fe'],
      [0.82, '#f8fafc'],
      [1.0, '#7dd3fc'],
    ],
    sunX: 0.58,
    sunY: 0.3,
    sunColor: 'rgba(255, 255, 240, 0.92)',
    cloudAlpha: 0.34,
    cloudColor: '#ffffff',
    stars: false,
  },
  volcano_fire: {
    stops: [
      [0.0, '#7c2d12'],
      [0.28, '#c2410c'],
      [0.55, '#f97316'],
      [0.76, '#fde047'],
      [1.0, '#ea580c'],
    ],
    sunX: 0.5,
    sunY: 0.52,
    sunColor: 'rgba(255, 245, 160, 0.95)',
    cloudAlpha: 0.24,
    cloudColor: '#fed7aa',
    stars: false,
  },
  heroes_tower: {
    stops: [
      [0.0, '#2563eb'],
      [0.3, '#38bdf8'],
      [0.62, '#a5f3fc'],
      [0.8, '#fef9c3'],
      [1.0, '#60a5fa'],
    ],
    sunX: 0.68,
    sunY: 0.22,
    sunColor: 'rgba(255, 252, 210, 0.95)',
    cloudAlpha: 0.48,
    cloudColor: '#ffffff',
    stars: false,
  },
  mirror_team: {
    stops: [
      [0.0, '#4f46e5'],
      [0.32, '#38bdf8'],
      [0.62, '#c4b5fd'],
      [0.8, '#fbcfe8'],
      [1.0, '#818cf8'],
    ],
    sunX: 0.5,
    sunY: 0.28,
    sunColor: 'rgba(255, 255, 245, 0.9)',
    cloudAlpha: 0.4,
    cloudColor: '#f5f3ff',
    stars: false,
  },
  chain_team: {
    stops: [
      [0.0, '#9a3412'],
      [0.3, '#ea580c'],
      [0.58, '#fb923c'],
      [0.78, '#fef08a'],
      [1.0, '#c2410c'],
    ],
    sunX: 0.42,
    sunY: 0.5,
    sunColor: 'rgba(255, 240, 150, 0.92)',
    cloudAlpha: 0.22,
    cloudColor: '#ffedd5',
    stars: false,
  },
  balloon_slide: {
    stops: [
      [0.0, '#0284c7'],
      [0.28, '#22d3ee'],
      [0.6, '#bae6fd'],
      [0.8, '#fef9c3'],
      [1.0, '#38bdf8'],
    ],
    sunX: 0.72,
    sunY: 0.22,
    sunColor: 'rgba(255, 252, 200, 0.95)',
    cloudAlpha: 0.46,
    cloudColor: '#ffffff',
    stars: false,
  },
  monster_mansion: {
    stops: [
      [0.0, '#1e1b4b'],
      [0.3, '#312e81'],
      [0.58, '#581c87'],
      [0.78, '#7e22ce'],
      [1.0, '#1e1b4b'],
    ],
    sunX: 0.65,
    sunY: 0.28,
    sunColor: 'rgba(254, 249, 195, 0.85)',
    cloudAlpha: 0.2,
    cloudColor: '#a78bfa',
    stars: true,
  },
  giant_kitchen: {
    stops: [
      [0.0, '#f59e0b'],
      [0.26, '#fbbf24'],
      [0.58, '#fef3c7'],
      [0.8, '#ffedd5'],
      [1.0, '#fed7aa'],
    ],
    sunX: 0.68,
    sunY: 0.24,
    sunColor: 'rgba(255, 252, 224, 0.96)',
    cloudAlpha: 0.34,
    cloudColor: '#fffbeb',
    stars: false,
  },
  space_escape: {
    stops: [
      [0.0, '#040714'],
      [0.3, '#0f1738'],
      [0.56, '#2e1065'],
      [0.78, '#4c1d95'],
      [1.0, '#090d24'],
    ],
    sunX: 0.72,
    sunY: 0.28,
    sunColor: 'rgba(103, 232, 249, 0.78)',
    cloudAlpha: 0.16,
    cloudColor: '#c084fc',
    stars: true,
  },
};

function makeSkyDomeTexture(stageId = 'hammers_hell'): THREE.CanvasTexture {
  const palette = SKY_PALETTES[stageId] ?? SKY_PALETTES.hammers_hell;
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of palette.stops) {
    grad.addColorStop(stop, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Bright sun or full moon glow
  const sx = width * palette.sunX;
  const sy = height * palette.sunY;
  const sunGrad = ctx.createRadialGradient(sx, sy, 6, sx, sy, 76);
  sunGrad.addColorStop(0, palette.sunColor);
  sunGrad.addColorStop(0.32, palette.sunColor.replace(/[\d.]+\)$/, '0.35)'));
  sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft horizon cloud bands
  ctx.fillStyle = palette.cloudColor;
  ctx.globalAlpha = palette.cloudAlpha;
  for (let i = 0; i < 14; i++) {
    const cx = (i / 14) * width + (i % 2) * 14;
    const cy = height * (0.48 + (i % 3) * 0.08);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 + (i % 3) * 14, 10 + (i % 2) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (palette.stars) {
    const starCount = stageId === 'space_escape' ? 140 : 75;
    if (stageId === 'space_escape') {
      const neb1 = ctx.createRadialGradient(width * 0.28, height * 0.34, 8, width * 0.28, height * 0.34, 120);
      neb1.addColorStop(0, 'rgba(232, 121, 249, 0.34)');
      neb1.addColorStop(0.55, 'rgba(99, 102, 241, 0.18)');
      neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, width, height);

      const neb2 = ctx.createRadialGradient(width * 0.74, height * 0.54, 8, width * 0.74, height * 0.54, 110);
      neb2.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      neb2.addColorStop(0.6, 'rgba(59, 130, 246, 0.12)');
      neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, width, height);
    }
    for (let i = 0; i < starCount; i++) {
      const rx = (i * 73 + (i % 7) * 19) % width;
      const maxY = stageId === 'space_escape' ? height : Math.floor(height * 0.44);
      const ry = (i * 37 + (i % 5) * 13) % maxY;
      const r = 0.7 + (i % 4) * 0.45;
      const tint =
        stageId === 'space_escape' && i % 5 === 0
          ? 'rgba(165, 243, 252,'
          : stageId === 'space_escape' && i % 7 === 0
          ? 'rgba(245, 208, 254,'
          : 'rgba(255, 248, 220,';
      ctx.fillStyle = `${tint} ${0.42 + (i % 4) * 0.14})`;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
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
  const size = 512;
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
  const size = 512;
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
    '#2563eb',
    '#3b82f6',
    'rgba(15, 23, 42, 0.32)',
    'rgba(254, 240, 138, 0.72)',
    maxAnisotropy
  );
  const trackAlt = makeArenaTileTexture(
    '#8b5cf6',
    '#a78bfa',
    'rgba(30, 27, 75, 0.32)',
    'rgba(255, 255, 255, 0.72)',
    maxAnisotropy
  );
  const basaltRock = makeArenaTileTexture(
    '#3b2f2f',
    '#4f3734',
    'rgba(249, 115, 22, 0.52)',
    'rgba(253, 224, 71, 0.65)',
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
  const skyDome = makeSkyDomeTexture('hammers_hell');
  const skyCache = new Map<string, THREE.CanvasTexture>();
  skyCache.set('hammers_hell', skyDome);

  const getSkyDomeForStage = (stageId: string): THREE.CanvasTexture => {
    const existing = skyCache.get(stageId);
    if (existing) return existing;
    const created = makeSkyDomeTexture(stageId);
    skyCache.set(stageId, created);
    return created;
  };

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
    getSkyDomeForStage,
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
      skyCache.forEach((tex) => tex.dispose());
      skyCache.clear();
    },
  };
}
