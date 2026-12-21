import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCharacterRig, type CharacterRig } from '../game/character.ts';
import type { CharacterAppearance } from '../game/types.ts';

interface CharacterPreview3DProps {
  appearance: CharacterAppearance;
}

export function CharacterPreview3D({ appearance }: CharacterPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 30);
    camera.position.set(0, 1.45, 4.05);
    camera.lookAt(0, 0.96, 0);

    const hemi = new THREE.HemisphereLight(0xa5b4fc, 0x1e1b4b, 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe4b5, 2.0);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x34d399, 0.9);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    // Subtle stadium pedestal disc
    const baseGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.16, 32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x172554,
      roughness: 0.45,
      metalness: 0.35,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.08;
    const ringGeo = new THREE.TorusGeometry(0.98, 0.035, 10, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe6a817,
      roughness: 0.28,
      metalness: 0.72,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.01;
    scene.add(base, ring);

    const rig = createCharacterRig(appearance, null);
    rig.root.rotation.y = Math.PI + 0.35; // face camera with slight heroic 3/4 turn
    scene.add(rig.root);
    rigRef.current = rig;

    let frameId = 0;
    let last = performance.now();
    const animate = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      rig.root.rotation.y += dt * 0.55;
      rig.updateAnimation(dt, 'idle', 0, 1, 0);
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      rig.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      rigRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rigRef.current?.setAppearance(appearance);
  }, [appearance]);

  return (
    <div
      ref={mountRef}
      className="w-full h-40 sm:h-52 rounded-2xl bg-gradient-to-b from-[#1e2d5c] via-[#271b52] to-[#0f172a] border border-[#e6a817]/30 overflow-hidden"
    />
  );
}
