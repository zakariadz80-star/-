import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ZoomIn, ZoomOut, RotateCw, Sparkles, User } from 'lucide-react';
import { createCharacterRig, type CharacterRig } from '../game/character.ts';
import type { CharacterAppearance, ItemRarity, PlayerAnimState } from '../game/types.ts';

export type CameraPresetId = 'full' | 'head' | 'back' | 'shoes' | 'celebrate';

interface CameraPresetSpec {
  zoom: number;
  camY: number;
  lookY: number;
  targetYaw?: number;
  pitch: number;
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetSpec> = {
  full: { zoom: 4.15, camY: 1.48, lookY: 0.98, pitch: 0.08 },
  head: { zoom: 2.35, camY: 1.46, lookY: 1.38, targetYaw: Math.PI, pitch: 0.04 },
  back: { zoom: 3.45, camY: 1.42, lookY: 1.0, targetYaw: 0.05, pitch: 0.1 },
  shoes: { zoom: 2.55, camY: 0.68, lookY: 0.34, targetYaw: Math.PI + 0.32, pitch: 0.24 },
  celebrate: { zoom: 3.85, camY: 1.28, lookY: 1.06, targetYaw: Math.PI + 0.2, pitch: -0.05 },
};

const RARITY_RING_COLORS: Record<ItemRarity, { color: number; emissive: number; rimLight: number }> = {
  common: { color: 0x38bdf8, emissive: 0x0284c7, rimLight: 0x38bdf8 },
  rare: { color: 0x60a5fa, emissive: 0x2563eb, rimLight: 0x60a5fa },
  legendary: { color: 0xffd166, emissive: 0xf59e0b, rimLight: 0xfbbf24 },
};

interface CharacterPreview3DProps {
  appearance: CharacterAppearance;
  animState?: PlayerAnimState;
  compact?: boolean;
  studioMode?: boolean;
  cameraPreset?: CameraPresetId;
  presetSeq?: number;
  rarityGlow?: ItemRarity;
  autoSpin?: boolean;
  onAutoSpinChange?: (spinning: boolean) => void;
  zoomSignal?: { delta: number; seq: number };
  flashPulseSeq?: number;
  playerName?: string;
  onTriggerEmote?: () => void;
}

export function CharacterPreview3D({
  appearance,
  animState = 'idle',
  compact = false,
  studioMode = false,
  cameraPreset = 'full',
  presetSeq = 0,
  rarityGlow = 'common',
  autoSpin,
  onAutoSpinChange,
  zoomSignal,
  flashPulseSeq = 0,
  playerName,
  onTriggerEmote,
}: CharacterPreview3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const animStateRef = useRef<PlayerAnimState>(animState);
  const rarityRef = useRef<ItemRarity>(rarityGlow);
  const yawRef = useRef<number>(Math.PI + 0.2);
  const targetYawRef = useRef<number | null>(null);
  const pitchRef = useRef<number>(0.08);
  const targetPitchRef = useRef<number>(0.08);
  const zoomRef = useRef<number>(studioMode ? 4.15 : 3.9);
  const camYRef = useRef<number>(1.48);
  const lookYRef = useRef<number>(0.98);
  const autoSpinRef = useRef<boolean>(autoSpin ?? true);
  const draggingRef = useRef<boolean>(false);
  const lastXRef = useRef<number>(0);
  const lastYRef = useRef<number>(0);
  const flashPulseRef = useRef<number>(0);
  const [localEmote, setLocalEmote] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    animStateRef.current = !studioMode && localEmote ? 'emote' : animState;
  }, [animState, localEmote, studioMode]);

  useEffect(() => {
    rarityRef.current = rarityGlow;
  }, [rarityGlow]);

  useEffect(() => {
    if (autoSpin !== undefined) {
      autoSpinRef.current = autoSpin;
    }
  }, [autoSpin]);

  useEffect(() => {
    const spec = CAMERA_PRESETS[cameraPreset];
    zoomRef.current = spec.zoom;
    camYRef.current = spec.camY;
    lookYRef.current = spec.lookY;
    targetPitchRef.current = spec.pitch;
    if (spec.targetYaw !== undefined) {
      targetYawRef.current = spec.targetYaw;
      if (autoSpinRef.current) {
        autoSpinRef.current = false;
        onAutoSpinChange?.(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraPreset, presetSeq]);

  useEffect(() => {
    if (!zoomSignal) return;
    zoomRef.current = Math.max(2.1, Math.min(5.6, zoomRef.current + zoomSignal.delta));
  }, [zoomSignal]);

  useEffect(() => {
    if (flashPulseSeq > 0) {
      flashPulseRef.current = 1.0;
    }
  }, [flashPulseSeq]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const w = Math.max(180, container.clientWidth || 320);
    const h = Math.max(200, container.clientHeight || 300);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: studioMode ? 'high-performance' : 'low-power',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const name = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareGl = /swiftshader|llvmpipe|software/i.test(name);
      }
    } catch {
      // ignore unavailable extension
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = studioMode ? 1.18 : 1.14;
    if (studioMode && !isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    // Physically based studio environment map (skipped under slow software GL to keep frame times fast)
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let roomEnv: RoomEnvironment | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      roomEnv = new RoomEnvironment();
      envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
    }

    const camera = new THREE.PerspectiveCamera(studioMode ? 33 : 34, w / h, 0.1, 45);
    camera.position.set(0, camYRef.current, zoomRef.current);
    const lookTarget = new THREE.Vector3(0, lookYRef.current, 0);
    camera.lookAt(lookTarget);

    // Three-point cheerful Fall-Guys studio lighting
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x1e3a8a, 1.25);
    const key = new THREE.DirectionalLight(0xfffbeb, 2.15);
    key.position.set(3.2, 5.2, 4.4);
    if (studioMode && !isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 14;
      const d = 3.2;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0008;
    }
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rim.position.set(-3.2, 2.8, -2.8);
    const fill = new THREE.DirectionalLight(0xf472b6, 0.52);
    fill.position.set(-2.6, 1.2, 3.0);
    scene.add(hemi, key, rim, fill);

    // Layered studio podium / pedestal
    const pedestalGeo = new THREE.CylinderGeometry(1.08, 1.24, 0.26, 40);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x172554,
      roughness: 0.34,
      metalness: 0.35,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.13;
    pedestal.receiveShadow = true;

    const innerDiskGeo = new THREE.CylinderGeometry(0.92, 0.94, 0.03, 36);
    const innerDiskMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.28,
      metalness: 0.22,
    });
    const innerDisk = new THREE.Mesh(innerDiskGeo, innerDiskMat);
    innerDisk.position.y = 0.005;
    innerDisk.receiveShadow = true;

    const rimGeo = new THREE.TorusGeometry(1.09, 0.052, 10, 44);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      metalness: 0.78,
      roughness: 0.18,
    });
    const rimRing = new THREE.Mesh(rimGeo, rimMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.012;

    const baseRingGeo = new THREE.TorusGeometry(1.36, 0.025, 8, 44);
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -0.24;

    scene.add(pedestal, innerDisk, rimRing, baseRing);

    // Subtle floating studio light pillars for full studio depth
    let pillarGeos: THREE.BufferGeometry[] = [];
    let pillarMats: THREE.Material[] = [];
    if (studioMode) {
      const floorGeo = new THREE.CircleGeometry(6.5, 36);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x0b1633,
        roughness: 0.65,
        metalness: 0.25,
        transparent: true,
        opacity: 0.55,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.26;
      floor.receiveShadow = true;
      scene.add(floor);
      pillarGeos.push(floorGeo);
      pillarMats.push(floorMat);

      const orbGeo = new THREE.OctahedronGeometry(0.12, 0);
      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.65,
      });
      pillarGeos.push(orbGeo);
      pillarMats.push(orbMat);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.set(Math.cos(ang) * 2.45, 0.8 + (i % 3) * 0.55, Math.sin(ang) * 2.45);
        orb.userData.phase = i * 1.1;
        orb.userData.baseY = orb.position.y;
        orb.userData.isOrb = true;
        scene.add(orb);
      }
    }

    const rig = createCharacterRig(appearance, null);
    rig.root.rotation.y = yawRef.current;
    scene.add(rig.root);
    rigRef.current = rig;

    const targetRimColor = new THREE.Color();
    const targetEmissive = new THREE.Color();
    const targetLightColor = new THREE.Color();

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (targetYawRef.current !== null && !draggingRef.current) {
        const diff = THREE.MathUtils.euclideanModulo(
          targetYawRef.current - yawRef.current + Math.PI,
          Math.PI * 2
        ) - Math.PI;
        yawRef.current += diff * Math.min(1, dt * 8.5);
        if (Math.abs(diff) < 0.015) {
          yawRef.current = targetYawRef.current;
          targetYawRef.current = null;
        }
      } else if (autoSpinRef.current && !draggingRef.current) {
        yawRef.current += dt * 0.55;
      }

      pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitchRef.current, 9, dt);
      rig.root.rotation.y = yawRef.current;

      const curZoom = THREE.MathUtils.damp(
        Math.hypot(camera.position.z, camera.position.y - lookYRef.current),
        zoomRef.current,
        9,
        dt
      );
      const targetCamY = camYRef.current + Math.sin(pitchRef.current) * 1.15;
      const targetCamZ = Math.max(1.8, Math.cos(pitchRef.current) * curZoom);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 9, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 9, dt);
      lookTarget.y = THREE.MathUtils.damp(lookTarget.y, lookYRef.current, 9, dt);
      camera.lookAt(lookTarget);

      // Dynamic rarity ring & flash pulse feedback (zero allocation)
      const rSpec = RARITY_RING_COLORS[rarityRef.current];
      targetRimColor.setHex(rSpec.color);
      targetEmissive.setHex(rSpec.emissive);
      targetLightColor.setHex(rSpec.rimLight);
      rimMat.color.lerp(targetRimColor, dt * 6);
      rimMat.emissive.lerp(targetEmissive, dt * 6);
      rim.color.lerp(targetLightColor, dt * 4);
      baseRingMat.color.lerp(targetRimColor, dt * 6);

      if (flashPulseRef.current > 0) {
        flashPulseRef.current = Math.max(0, flashPulseRef.current - dt * 1.8);
      }
      const pulse = flashPulseRef.current;
      const baseGlow = rarityRef.current === 'legendary' ? 0.85 : rarityRef.current === 'rare' ? 0.6 : 0.42;
      rimMat.emissiveIntensity = baseGlow + Math.sin(elapsed * 3.2) * 0.14 + pulse * 1.6;
      baseRing.scale.setScalar(1 + pulse * 0.18 + Math.sin(elapsed * 2.2) * 0.02);
      baseRingMat.opacity = 0.28 + pulse * 0.55;

      if (studioMode) {
        for (const child of scene.children) {
          if (child.userData.isOrb) {
            child.position.y = child.userData.baseY + Math.sin(elapsed * 1.6 + child.userData.phase) * 0.14;
            child.rotation.y += dt * 1.2;
          }
        }
      }

      rig.updateAnimation(dt, animStateRef.current, animStateRef.current === 'run' ? 9.5 : 0, 1, 0);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      const nw = Math.max(160, container.clientWidth || w);
      const nh = Math.max(180, container.clientHeight || h);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      rigRef.current = null;
      rig.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      innerDiskGeo.dispose();
      innerDiskMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      baseRingGeo.dispose();
      baseRingMat.dispose();
      pillarGeos.forEach((g) => g.dispose());
      pillarMats.forEach((m) => m.dispose());
      envRT?.dispose();
      roomEnv?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioMode]);

  useEffect(() => {
    rigRef.current?.setAppearance(appearance);
  }, [appearance]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    targetYawRef.current = null;
    if (autoSpinRef.current) {
      autoSpinRef.current = false;
      onAutoSpinChange?.(false);
    }
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    const dy = e.clientY - lastYRef.current;
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    yawRef.current += dx * 0.014;
    if (studioMode) {
      targetPitchRef.current = Math.max(-0.22, Math.min(0.45, targetPitchRef.current + dy * 0.0045));
    }
  };
  const handlePointerUp = () => {
    draggingRef.current = false;
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    zoomRef.current = Math.max(2.1, Math.min(5.6, zoomRef.current + e.deltaY * 0.002));
  };

  const triggerEmotePreview = () => {
    setLocalEmote((prev) => !prev);
    onTriggerEmote?.();
  };

  if (webglFailed || contextLost) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-2 rounded-2xl text-center p-4"
        style={{
          background: 'radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0b1633 75%)',
          border: '2px solid rgba(255, 209, 102, 0.4)',
        }}
      >
        <div className="w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-300/60 flex items-center justify-center text-amber-200">
          <User className="w-8 h-8" />
        </div>
        <div className="font-display font-extrabold text-white text-base">
          {playerName || 'بطل السباق'}
        </div>
        <p className="text-xs text-slate-300 max-w-[220px]">
          {contextLost ? 'جاري استعادة العرض ثلاثي الأبعاد...' : 'العرض ثلاثي الأبعاد غير متاح على هذا الجهاز حالياً.'}
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col">
      <div
        ref={hostRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        title="اسحب لتدوير البطل 360° وتغيير الزاوية"
        className={`w-full flex-1 overflow-hidden cursor-grab active:cursor-grabbing touch-none ${
          studioMode ? 'rounded-none' : 'rounded-2xl'
        }`}
        style={{
          minHeight: compact ? '160px' : studioMode ? '0px' : '220px',
          background: studioMode
            ? rarityGlow === 'legendary'
              ? 'radial-gradient(circle at 50% 38%, #4c1d95 0%, #1e3a8a 42%, #060b1d 88%)'
              : rarityGlow === 'rare'
              ? 'radial-gradient(circle at 50% 38%, #0284c7 0%, #1e3a8a 48%, #060b1d 90%)'
              : 'radial-gradient(circle at 50% 38%, #2563eb 0%, #0f172a 55%, #060b1d 92%)'
            : 'radial-gradient(circle at 50% 30%, #38bdf8 0%, #2563eb 52%, #1e1b4b 100%)',
          border: studioMode ? 'none' : '2px solid rgba(255, 209, 102, 0.55)',
        }}
      />
      {!compact && !studioMode && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
          <div className="flex items-center gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                zoomRef.current = Math.max(2.1, zoomRef.current - 0.4);
              }}
              aria-label="تكبير"
              className="w-7 h-7 rounded-lg bg-[#0b1633]/90 text-white flex items-center justify-center border border-white/20"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                zoomRef.current = Math.min(5.6, zoomRef.current + 0.4);
              }}
              aria-label="تصغير"
              className="w-7 h-7 rounded-lg bg-[#0b1633]/90 text-white flex items-center justify-center border border-white/20"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                autoSpinRef.current = !autoSpinRef.current;
              }}
              aria-label="تدوير تلقائي"
              className="w-7 h-7 rounded-lg bg-[#0b1633]/90 text-amber-300 flex items-center justify-center border border-white/20"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={triggerEmotePreview}
            className={`pointer-events-auto px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
              localEmote
                ? 'bg-[#f59e0b] text-[#0b1633] border-amber-200'
                : 'bg-[#0b1633]/90 text-amber-200 border-amber-400/40'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{localEmote ? 'إيقاف الرقصة' : 'جرّب الرقصة'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
