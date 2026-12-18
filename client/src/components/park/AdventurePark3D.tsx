import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PARK_ZONES } from '../../data/parkContent';
import type { ParkZoneId, PlayerId } from '../../types';
import { soundEngine } from '../../utils/sound';

interface AdventurePark3DProps {
  activePlayer: PlayerId;
  selectedZone: ParkZoneId;
  playerPositions: Record<PlayerId, ParkZoneId>;
  recentReaction: { playerId: PlayerId; playerName: string; emoji: string; text: string } | null;
  onSelectParkZone: (zone: ParkZoneId) => void;
}

function buildMiniAvatar(type: PlayerId): THREE.Group {
  const g = new THREE.Group();
  const isBaba = type === 'baba';
  const isMaheen = type === 'maheen';
  const bodyColor = isBaba ? 0x3b82f6 : isMaheen ? 0xa855f7 : 0xec4899;
  const accent = isBaba ? 0xfacc15 : isMaheen ? 0x22d3ee : 0xfde047;
  const sc = isBaba ? 0.92 : isMaheen ? 0.78 : 0.65;

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.38, 6, 12),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35 })
  );
  body.position.y = 0.46;
  g.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.45 })
  );
  head.position.y = 1.06;
  g.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
  eL.position.set(-0.1, 1.09, 0.26);
  const eR = eL.clone();
  eR.position.x = 0.1;
  g.add(eL, eR);

  if (isBaba) {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.18, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: accent, metalness: 0.4 })
    );
    crown.position.y = 1.38;
    g.add(crown);
  } else if (isMaheen) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: accent })
    );
    cap.position.y = 1.32;
    g.add(cap);
  } else {
    const earMat = new THREE.MeshStandardMaterial({ color: 0xf472b6 });
    const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), earMat);
    earL.position.set(-0.13, 1.44, 0);
    earL.rotation.z = 0.2;
    const earR = earL.clone();
    earR.position.x = 0.13;
    earR.rotation.z = -0.2;
    g.add(earL, earR);
  }

  // Ring pedestal under avatar so everyone can easily spot Baba, Maheen & Mahnoor!
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.48, 20),
    new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);

  g.scale.setScalar(sc);
  return g;
}

function buildZoneLandmark(zoneId: ParkZoneId, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const baseColor = new THREE.Color(colorHex);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.38, 0.22, 22),
    new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.4 })
  );
  pad.position.y = 0.11;
  pad.userData = { parkZoneId: zoneId };
  g.add(pad);

  if (zoneId === 'enchanted-forest') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a });
    [[-0.45, -0.2, 1], [0.42, 0.25, 0.85], [0, -0.45, 1.15]].forEach(([tx, tz, sc]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.55, 8), trunkMat);
      trunk.position.set(tx, 0.45, tz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42 * sc, 1.05 * sc, 10), leafMat);
      cone.position.set(tx, 1.05 * sc, tz);
      cone.userData = { parkZoneId: zoneId };
      g.add(trunk, cone);
    });
  } else if (zoneId === 'mystery-playground') {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 })
    );
    roof.position.y = 1.45;
    roof.name = 'spinner';
    roof.userData = { parkZoneId: zoneId };
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde047 })
    );
    pole.position.y = 0.72;
    g.add(pole, roof);
  } else if (zoneId === 'secret-lake') {
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 0.26, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.2 })
    );
    water.position.y = 0.14;
    water.userData = { parkZoneId: zoneId };
    const lily = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x4ade80 })
    );
    lily.position.set(0.25, 0.3, 0.15);
    g.add(water, lily);
  } else if (zoneId === 'word-garden') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
    const petalColors = [0xfacc15, 0xfb7185, 0x38bdf8];
    [[-0.4, 0.2], [0.4, -0.15], [0, -0.4]].forEach(([fx, fz], idx) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 6), stemMat);
      stem.position.set(fx, 0.5, fz);
      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28),
        new THREE.MeshStandardMaterial({ color: petalColors[idx % 3], roughness: 0.3 })
      );
      bloom.position.set(fx, 0.92, fz);
      bloom.userData = { parkZoneId: zoneId };
      g.add(stem, bloom);
    });
  } else if (zoneId === 'crossword-castle') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.3 });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), wallMat);
    keep.position.y = 0.66;
    keep.userData = { parkZoneId: zoneId };
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.75, 8), roofMat);
    spire.position.y = 1.48;
    spire.userData = { parkZoneId: zoneId };
    g.add(keep, spire);
  } else if (zoneId === 'treasure-cave') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    rock.position.set(0, 0.7, -0.2);
    rock.userData = { parkZoneId: zoneId };
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.42, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25, emissive: 0xca8a04, emissiveIntensity: 0.35 })
    );
    chest.position.set(0, 0.44, 0.45);
    chest.name = 'glowChest';
    chest.userData = { parkZoneId: zoneId };
    g.add(rock, chest);
  } else {
    // Magical Gift Shop pavilion in the center!
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.85, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
    );
    box.position.y = 0.65;
    box.userData = { parkZoneId: zoneId };
    const ribbon = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.28, 0.08, 32, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.35 })
    );
    ribbon.position.y = 1.35;
    ribbon.name = 'spinner';
    ribbon.userData = { parkZoneId: zoneId };
    g.add(box, ribbon);
  }

  return g;
}

export const AdventurePark3D: React.FC<AdventurePark3DProps> = ({
  selectedZone,
  playerPositions,
  recentReaction,
  onSelectParkZone
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const positionsRef = useRef(playerPositions);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  useEffect(() => {
    positionsRef.current = playerPositions;
  }, [playerPositions]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0ea5e9);
    scene.fog = new THREE.FogExp2(0x38bdf8, 0.022);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 8.6, 12.2);
    camera.lookAt(0, 0.4, 0.3);

    const isMobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: isMobile ? 'low-power' : 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xfef9c3, 0x166534, 1.35));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(8, 14, 10);
    scene.add(sun);

    const parkGroup = new THREE.Group();
    scene.add(parkGroup);

    // Sunny Cartoon Park Island Ground
    const meadow = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 6.4, 0.7, 40),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7 })
    );
    meadow.position.y = -0.35;
    parkGroup.add(meadow);

    // Golden Cobblestone Treasure Path Ring
    const pathRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.7, 0.35, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 })
    );
    pathRing.rotation.x = Math.PI / 2;
    pathRing.position.y = 0.02;
    parkGroup.add(pathRing);

    // Build all 7 Park Landmarks!
    const clickable: THREE.Object3D[] = [];
    const spinners: THREE.Object3D[] = [];
    const zoneCoords = new Map<ParkZoneId, THREE.Vector3>();

    PARK_ZONES.forEach((z) => {
      const lm = buildZoneLandmark(z.id, z.color);
      lm.position.set(z.pos3d[0], 0, z.pos3d[1]);
      parkGroup.add(lm);
      zoneCoords.set(z.id, new THREE.Vector3(z.pos3d[0], 0, z.pos3d[1]));
      lm.traverse((obj) => {
        if (obj.userData?.parkZoneId) {
          obj.userData.zoneName = `${z.emoji} ${z.name}`;
          clickable.push(obj);
        }
        if (obj.name === 'spinner' || obj.name === 'glowChest') {
          spinners.push(obj);
        }
      });
    });

    // Live 3D Avatars for Baba, Maheen & Mahnoor exploring the park together!
    const offsets: Record<PlayerId, [number, number]> = {
      baba: [0, 0.85],
      maheen: [-0.75, 0.55],
      mahnoor: [0.75, 0.55]
    };

    const avatarMeshes: Record<PlayerId, THREE.Group> = {
      baba: buildMiniAvatar('baba'),
      maheen: buildMiniAvatar('maheen'),
      mahnoor: buildMiniAvatar('mahnoor')
    };

    (['baba', 'maheen', 'mahnoor'] as PlayerId[]).forEach((pid) => {
      const zId = positionsRef.current[pid] || 'enchanted-forest';
      const coord = zoneCoords.get(zId) || new THREE.Vector3();
      avatarMeshes[pid].position.set(coord.x + offsets[pid][0], 0.18, coord.z + offsets[pid][1]);
      parkGroup.add(avatarMeshes[pid]);
    });

    // Fluffy floating cartoon clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), cloudMat);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), cloudMat);
      c2.position.set(0.55, -0.05, 0);
      const c3 = c2.clone();
      c3.position.x = -0.55;
      cloud.add(c1, c2, c3);
      const ang = (i / 6) * Math.PI * 2;
      cloud.position.set(Math.cos(ang) * 9.5, 4.4 + (i % 2) * 0.8, Math.sin(ang) * 9.5);
      scene.add(cloud);
    }

    // Drag to rotate & Tap any of the 7 zones to walk there!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let moved = 0;
    let lastX = 0;
    let targetRotY = 0;

    const setPointer = (cx: number, cy: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
    };

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      moved = 0;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved += Math.abs(dx);
        targetRotY += dx * 0.007;
      } else {
        setPointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickable, false);
        if (hits.length > 0 && hits[0].object.userData?.zoneName) {
          setHoveredName(hits[0].object.userData.zoneName);
          renderer.domElement.style.cursor = 'pointer';
        } else {
          setHoveredName(null);
          renderer.domElement.style.cursor = 'grab';
        }
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (moved < 10) {
        setPointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickable, false);
        if (hits.length > 0 && hits[0].object.userData?.parkZoneId) {
          soundEngine.playPop();
          onSelectParkZone(hits[0].object.userData.parkZoneId as ParkZoneId);
        }
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const t0 = performance.now();
    let lastRender = 0;
    const minFrameMs = isMobile ? 33 : 16;
    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      if (document.hidden || now - lastRender < minFrameMs) return;
      lastRender = now;
      const t = (now - t0) * 0.001;

      if (!isDragging) targetRotY += 0.0015;
      parkGroup.rotation.y += (targetRotY - parkGroup.rotation.y) * 0.08;

      // Smoothly walk & hop each family avatar toward its live multiplayer zone!
      (['baba', 'maheen', 'mahnoor'] as PlayerId[]).forEach((pid, idx) => {
        const zId = positionsRef.current[pid] || 'enchanted-forest';
        const targetCoord = zoneCoords.get(zId) || new THREE.Vector3();
        const tx = targetCoord.x + offsets[pid][0];
        const tz = targetCoord.z + offsets[pid][1];
        const av = avatarMeshes[pid];
        const dist = Math.hypot(tx - av.position.x, tz - av.position.z);
        av.position.x += (tx - av.position.x) * 0.08;
        av.position.z += (tz - av.position.z) * 0.08;
        // Hop faster while walking between zones!
        const hopAmp = dist > 0.15 ? 0.35 : 0.07;
        const hopFreq = dist > 0.15 ? 10 : 3;
        av.position.y = 0.18 + Math.abs(Math.sin(t * hopFreq + idx * 1.5)) * hopAmp;
      });

      spinners.forEach((sp, i) => {
        sp.rotation.y = t * 1.2 + i;
      });

      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [onSelectParkZone]);

  const activeZoneMeta = PARK_ZONES.find((z) => z.id === selectedZone);

  return (
    <div className="relative w-full h-64 sm:h-80 rounded-3xl overflow-hidden border-4 border-emerald-300/70 shadow-2xl bg-sky-500">
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Top Left Current Zone Pill */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
        <span className="px-3.5 py-1.5 rounded-full bg-indigo-950/85 border border-yellow-300/70 text-yellow-200 text-xs font-black backdrop-blur">
          🎢 Baba&apos;s 3D Adventure Park • Now at {activeZoneMeta?.emoji} {activeZoneMeta?.name}
        </span>
      </div>

      {/* Live Family Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-1.5">
        {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => {
          const z = PARK_ZONES.find((item) => item.id === playerPositions[pid]);
          return (
            <span
              key={pid}
              className="px-2.5 py-1 rounded-full bg-indigo-950/85 text-white text-[11px] font-black border border-white/25 backdrop-blur capitalize"
            >
              {pid === 'baba' ? '👑' : pid === 'maheen' ? '🔍' : '🌟'} {pid}: {z?.emoji} {z?.shortLabel}
            </span>
          );
        })}
      </div>

      {hoveredName && (
        <div className="pointer-events-none absolute bottom-3 right-3 px-4 py-1.5 rounded-full bg-yellow-300 text-indigo-950 font-black text-xs shadow-lg animate-pop">
          Tap to visit {hoveredName}!
        </div>
      )}

      {/* Floating Multiplayer Reaction Bubble */}
      {recentReaction && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-3xl bg-white text-indigo-950 font-black text-sm sm:text-base shadow-2xl border-4 border-amber-400 animate-pop flex items-center gap-2">
          <span className="text-2xl">{recentReaction.emoji}</span>
          <span>
            {recentReaction.playerName}: {recentReaction.text}
          </span>
        </div>
      )}
    </div>
  );
};
