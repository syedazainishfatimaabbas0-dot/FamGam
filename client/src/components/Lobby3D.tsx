import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ZONES } from '../data/gameContent';
import type { PlayerId, ZoneId } from '../types';
import { soundEngine } from '../utils/sound';

interface Lobby3DProps {
  activePlayer: PlayerId;
  onSelectZone: (zone: ZoneId) => void;
  celebrating?: boolean;
}

function createAvatar(type: PlayerId): THREE.Group {
  const group = new THREE.Group();
  const isBaba = type === 'baba';
  const isMaheen = type === 'maheen';

  const bodyColor = isBaba ? 0x3b82f6 : isMaheen ? 0xa855f7 : 0xec4899;
  const accentColor = isBaba ? 0xf59e0b : isMaheen ? 0x22d3ee : 0xfacc15;
  const scale = isBaba ? 1.12 : isMaheen ? 0.94 : 0.78;

  // Body (rounded capsule/cylinder)
  const bodyGeo = new THREE.CapsuleGeometry(0.32, 0.45, 8, 16);
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.05 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.52;
  body.castShadow = true;
  group.add(body);

  // Scarf / Collar accent
  const collarGeo = new THREE.TorusGeometry(0.28, 0.06, 8, 20);
  const collarMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.3 });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.86;
  group.add(collar);

  // Head
  const headGeo = new THREE.SphereGeometry(0.34, 20, 20);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.45 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.22;
  head.castShadow = true;
  group.add(head);

  // Cute rosy cheeks
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 });
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), cheekMat);
  leftCheek.position.set(-0.19, 1.15, 0.27);
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.19;
  group.add(leftCheek, rightCheek);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), eyeMat);
  leftEye.position.set(-0.11, 1.25, 0.3);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.11;
  group.add(leftEye, rightEye);

  // Happy smile arc
  const smileGeo = new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI);
  const smileMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12 });
  const smile = new THREE.Mesh(smileGeo, smileMat);
  smile.position.set(0, 1.14, 0.31);
  smile.rotation.z = Math.PI;
  group.add(smile);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 10);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.42, 0.64, 0);
  leftArm.rotation.z = 0.45;
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.42, 0.64, 0);
  rightArm.rotation.z = -0.45;
  rightArm.name = 'wavingArm';
  group.add(leftArm, rightArm);

  // Personalised Hat / Accessory!
  if (isBaba) {
    // Baba's golden host crown + smart glasses
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.25 });
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 8), crownMat);
    crownBase.position.y = 1.57;
    group.add(crownBase);
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), crownMat);
      const ang = (i * Math.PI) / 2;
      spike.position.set(Math.cos(ang) * 0.16, 1.69, Math.sin(ang) * 0.16);
      group.add(spike);
    }
    // Glasses rim
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 });
    const gL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), glassMat);
    gL.position.set(-0.11, 1.25, 0.33);
    const gR = gL.clone();
    gR.position.x = 0.11;
    group.add(gL, gR);
  } else if (isMaheen) {
    // Maheen's detective cap + glowing star badge
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.5 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
    cap.position.y = 1.28;
    group.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x22d3ee }));
    brim.position.set(0, 1.4, 0.08);
    group.add(brim);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.5 }));
    gem.position.set(0, 1.52, 0.28);
    group.add(gem);
  } else {
    // Mahnoor's adorable bunny ears + yellow bow!
    const earMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 });
    const leftEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 10), earMat);
    leftEar.position.set(-0.16, 1.66, 0);
    leftEar.rotation.z = 0.22;
    const rightEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 10), earMat);
    rightEar.position.set(0.16, 1.66, 0);
    rightEar.rotation.z = -0.22;
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), innerEarMat);
    bow.position.set(0, 1.54, 0.14);
    group.add(leftEar, rightEar, bow);
  }

  group.scale.setScalar(scale);
  group.userData = { avatarId: type };
  return group;
}

export const Lobby3D: React.FC<Lobby3DProps> = ({ activePlayer, onSelectZone, celebrating }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [avatarCheer, setAvatarCheer] = useState<string | null>(null);
  const cheerTimeRef = useRef<number>(0);

  useEffect(() => {
    if (celebrating) {
      cheerTimeRef.current = performance.now() + 2500;
    }
  }, [celebrating]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e1b4b);
    scene.fog = new THREE.FogExp2(0x1e1b4b, 0.032);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 5.2, 9.6);
    camera.lookAt(0, 0.8, 0);

    const isMobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: isMobile ? 'low-power' : 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = !isMobile;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Bright cartoon lighting
    const hemiLight = new THREE.HemisphereLight(0xfef08a, 0x312e81, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 1.3);
    sunLight.position.set(6, 12, 8);
    sunLight.castShadow = true;
    scene.add(sunLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Central Floating Family Island
    const grassGeo = new THREE.CylinderGeometry(2.55, 2.2, 0.6, 32);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.55 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.position.y = -0.3;
    grass.receiveShadow = true;
    worldGroup.add(grass);

    const soilGeo = new THREE.ConeGeometry(2.2, 1.7, 24);
    const soilMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.rotation.x = Math.PI;
    soil.position.y = -1.42;
    worldGroup.add(soil);

    // Rainbow ring around center plaza
    const ringGeo = new THREE.TorusGeometry(2.48, 0.09, 10, 48);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.25 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    worldGroup.add(ring);

    // Add Baba, Maheen & Mahnoor 3D Avatars
    const baba = createAvatar('baba');
    baba.position.set(0, 0, -0.35);
    const maheen = createAvatar('maheen');
    maheen.position.set(-1.15, 0, 0.45);
    maheen.rotation.y = 0.35;
    const mahnoor = createAvatar('mahnoor');
    mahnoor.position.set(1.15, 0, 0.45);
    mahnoor.rotation.y = -0.35;

    const avatars: { id: PlayerId; mesh: THREE.Group; baseY: number }[] = [
      { id: 'baba', mesh: baba, baseY: 0 },
      { id: 'maheen', mesh: maheen, baseY: 0 },
      { id: 'mahnoor', mesh: mahnoor, baseY: 0 }
    ];
    avatars.forEach((a) => worldGroup.add(a.mesh));

    // Active player glow pedestal
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 });
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), glowMat);
    glowRing.rotation.x = -Math.PI / 2;
    const activeTarget = avatars.find((a) => a.id === activePlayer)?.mesh || baba;
    glowRing.position.set(activeTarget.position.x, 0.04, activeTarget.position.z);
    worldGroup.add(glowRing);

    // 6 Clickable Floating Zone Islands!
    const zoneIslands: { zoneId: ZoneId; name: string; group: THREE.Group; angle: number; baseY: number }[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    ZONES.forEach((z, idx) => {
      const angle = (idx / ZONES.length) * Math.PI * 2 - Math.PI / 2;
      const radius = 4.65;
      const islandGroup = new THREE.Group();
      islandGroup.position.set(Math.cos(angle) * radius, 0.3, Math.sin(angle) * radius);

      const colorHex = new THREE.Color(z.islandColor);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.72, 0.38, 18),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.1 })
      );
      pad.userData = { zoneId: z.id, zoneName: z.name };
      islandGroup.add(pad);
      clickableMeshes.push(pad);

      // Unique cartoon landmark per zone!
      let landmark: THREE.Mesh;
      if (z.id === 'quiz-arena') {
        landmark = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
      } else if (z.id === 'mystery-island') {
        landmark = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.09, 40, 8), new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.25 }));
      } else if (z.id === 'brain-gym') {
        landmark = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshStandardMaterial({ color: 0x67e8f9, roughness: 0.2 }));
      } else if (z.id === 'funny-town') {
        landmark = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.2 }));
      } else if (z.id === 'creative-studio') {
        landmark = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 12, 24), new THREE.MeshStandardMaterial({ color: 0xd8b4fe, roughness: 0.25 }));
      } else {
        landmark = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.45, roughness: 0.2 }));
      }
      landmark.position.y = 0.65;
      landmark.userData = { zoneId: z.id, zoneName: z.name };
      islandGroup.add(landmark);
      clickableMeshes.push(landmark);

      worldGroup.add(islandGroup);
      zoneIslands.push({ zoneId: z.id, name: z.name, group: islandGroup, angle, baseY: 0.3 });
    });

    // Floating Stars & Cartoon Clouds
    const starGeo = new THREE.OctahedronGeometry(0.08);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const stars: THREE.Mesh[] = [];
    for (let i = 0; i < 36; i++) {
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.set((Math.random() - 0.5) * 18, 2 + Math.random() * 5, (Math.random() - 0.5) * 14 - 2);
      scene.add(s);
      stars.push(s);
    }

    // Touch/Mouse drag rotation + click raycast
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let movedDist = 0;
    let lastX = 0;
    let targetRotY = 0;

    const getPointerCoords = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      movedDist = 0;
      lastX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        movedDist += Math.abs(dx);
        targetRotY += dx * 0.008;
      } else {
        getPointerCoords(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0 && hits[0].object.userData?.zoneName) {
          setHoveredZone(hits[0].object.userData.zoneName);
          renderer.domElement.style.cursor = 'pointer';
        } else {
          setHoveredZone(null);
          renderer.domElement.style.cursor = 'grab';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (movedDist < 10) {
        getPointerCoords(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const zoneHits = raycaster.intersectObjects(clickableMeshes, false);
        if (zoneHits.length > 0 && zoneHits[0].object.userData?.zoneId) {
          soundEngine.playPop();
          onSelectZone(zoneHits[0].object.userData.zoneId as ZoneId);
          return;
        }
        // Check if user tapped one of the family avatars!
        const avatarObjects = avatars.flatMap((a) => a.mesh.children);
        const avHits = raycaster.intersectObjects(avatarObjects, true);
        if (avHits.length > 0) {
          soundEngine.playCorrect();
          cheerTimeRef.current = performance.now() + 1800;
          const greetings = [
            'Baba says: Let\'s shuffle a fun game! 👑',
            'Maheen says: Ready to solve a mystery! 🔍',
            'Mahnoor says: Yay! Let\'s play pictures & puzzles! 🌟'
          ];
          setAvatarCheer(greetings[Math.floor(Math.random() * greetings.length)]);
          window.setTimeout(() => setAvatarCheer(null), 2400);
        }
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop (auto-pauses when tab hidden & caps to smooth 30fps on mobile to save battery & eliminate lag!)
    let animId = 0;
    const startTime = performance.now();
    let lastRender = 0;
    const minFrameMs = isMobile ? 33 : 16;
    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      if (document.hidden || now - lastRender < minFrameMs) return;
      lastRender = now;
      const t = (now - startTime) * 0.001;

      if (!isDragging) {
        targetRotY += 0.0022;
      }
      worldGroup.rotation.y += (targetRotY - worldGroup.rotation.y) * 0.08;

      const isCheering = now < cheerTimeRef.current;

      // Animate avatars (bouncing, waving, jumping when celebrating!)
      avatars.forEach((a, idx) => {
        const bounceSpeed = isCheering ? 12 : 2.6;
        const bounceAmp = isCheering ? 0.42 : 0.07;
        a.mesh.position.y = a.baseY + Math.abs(Math.sin(t * bounceSpeed + idx * 1.4)) * bounceAmp;
        const waveArm = a.mesh.getObjectByName('wavingArm');
        if (waveArm) {
          waveArm.rotation.z = -0.45 - Math.sin(t * (isCheering ? 14 : 4) + idx) * (isCheering ? 0.9 : 0.35);
        }
      });

      // Animate floating zone islands
      zoneIslands.forEach((zi, idx) => {
        zi.group.position.y = zi.baseY + Math.sin(t * 1.8 + idx * 1.1) * 0.22;
        const landmark = zi.group.children[1];
        if (landmark) {
          landmark.rotation.y = t * 0.9 + idx;
        }
      });

      // Twinkle stars
      stars.forEach((s, i) => {
        s.rotation.y = t + i;
        const sc = 0.75 + Math.sin(t * 3 + i) * 0.3;
        s.scale.setScalar(sc);
      });

      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [activePlayer, onSelectZone]);

  return (
    <div className="relative w-full h-64 sm:h-80 rounded-3xl overflow-hidden border-4 border-indigo-400/50 shadow-2xl bg-indigo-950">
      <div ref={mountRef} className="w-full h-full touch-none" />
      {/* Overlay helper pills */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-indigo-950/80 border border-amber-400/50 text-amber-200 text-xs font-extrabold backdrop-blur">
          🏝️ 3D Family Island • Drag to Spin • Tap Islands or Avatars!
        </span>
      </div>
      {hoveredZone && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-amber-400 text-indigo-950 font-black text-sm shadow-lg animate-pop">
          Tap to enter {hoveredZone}!
        </div>
      )}
      {avatarCheer && (
        <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 px-4 py-2 rounded-2xl bg-white text-indigo-950 font-extrabold text-xs sm:text-sm shadow-xl border-2 border-amber-400 animate-pop text-center max-w-[90%]">
          {avatarCheer}
        </div>
      )}
    </div>
  );
};
