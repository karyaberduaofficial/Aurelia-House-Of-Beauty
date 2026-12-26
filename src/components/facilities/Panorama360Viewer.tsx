import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ArrowRightCircle,
} from 'lucide-react';
import type { RoomFacility, RoomHotspot } from '../../types/domain';

interface Panorama360ViewerProps {
  room: RoomFacility;
  allRooms: RoomFacility[];
  onSelectRoom: (roomId: string) => void;
  onShowRoomList?: () => void;
}

interface ProjectedHotspot {
  hotspot: RoomHotspot;
  x: number;
  y: number;
  visible: boolean;
}

export function Panorama360Viewer({ room, allRooms, onSelectRoom, onShowRoomList }: Panorama360ViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [yaw, setYaw] = useState(0);
  const [fov, setFov] = useState(72);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<RoomHotspot | null>(null);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);

  // Mutable camera state inside ref for 60fps Three.js loop without re-mounting WebGL
  const stateRef = useRef({
    lon: 0,
    lat: 0,
    fov: 72,
    isDragging: false,
    pointerStartX: 0,
    pointerStartY: 0,
    lonStart: 0,
    latStart: 0,
    pinchStartDist: 0,
    pinchStartFov: 72,
    hotspots: room.hotspots,
  });

  useEffect(() => {
    stateRef.current.hotspots = room.hotspots;
    stateRef.current.lon = 0;
    stateRef.current.lat = 0;
    stateRef.current.fov = 72;
    setFov(72);
    setYaw(0);
    setActiveHotspot(null);
  }, [room]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    setLoading(true);
    const width = host.clientWidth || 800;
    const height = host.clientHeight || 450;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(stateRef.current.fov, width / height, 1, 1100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const geometry = new THREE.SphereGeometry(500, 64, 40);
    geometry.scale(-1, 1, 1);

    const loader = new THREE.TextureLoader();
    const texture = loader.load(
      room.panorama360,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        tex.wrapS = THREE.RepeatWrapping;
        setLoading(false);
      },
      undefined,
      () => setLoading(false)
    );

    const material = new THREE.MeshBasicMaterial({ map: texture });
    const sphere = new THREE.Mesh(geometry, material);
    // Align u = 0.25 (main center of seamless mirrored equirectangular panorama) directly with initial lon = 0°
    sphere.rotation.y = Math.PI * 0.5;
    scene.add(sphere);

    const target = new THREE.Vector3();
    let frameId = 0;
    let lastUiSync = 0;

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);

      const s = stateRef.current;
      s.lat = Math.max(-55, Math.min(55, s.lat));

      const phi = THREE.MathUtils.degToRad(90 - s.lat);
      const theta = THREE.MathUtils.degToRad(s.lon);

      target.x = 500 * Math.sin(phi) * Math.cos(theta);
      target.y = 500 * Math.cos(phi);
      target.z = 500 * Math.sin(phi) * Math.sin(theta);

      camera.fov = s.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      renderer.render(scene, camera);

      if (now - lastUiSync > 50) {
        lastUiSync = now;
        const w = host.clientWidth;
        const h = host.clientHeight;
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);

        const nextProjected: ProjectedHotspot[] = s.hotspots.map((hs) => {
          const hsPhi = THREE.MathUtils.degToRad(90 - hs.pitch);
          const hsTheta = THREE.MathUtils.degToRad(hs.yaw);
          const pos = new THREE.Vector3(
            480 * Math.sin(hsPhi) * Math.cos(hsTheta),
            480 * Math.cos(hsPhi),
            480 * Math.sin(hsPhi) * Math.sin(hsTheta)
          );
          const dirToPoint = pos.clone().normalize();
          const inFront = camDir.dot(dirToPoint) > 0.25;
          pos.project(camera);
          const x = (pos.x * 0.5 + 0.5) * w;
          const y = (-pos.y * 0.5 + 0.5) * h;
          return {
            hotspot: hs,
            x,
            y,
            visible: inFront && x >= 24 && x <= w - 24 && y >= 24 && y <= h - 24,
          };
        });
        setProjectedHotspots(nextProjected);
        setYaw(((Math.round(s.lon) % 360) + 360) % 360);
      }
    };

    frameId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!host) return;
      const w = host.clientWidth || 800;
      const h = host.clientHeight || 450;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(host);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const nextFov = Math.max(40, Math.min(95, stateRef.current.fov + e.deltaY * 0.04));
      stateRef.current.fov = nextFov;
      setFov(Math.round(nextFov));
    };
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('wheel', onWheel);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, [room.panorama360]);

  // Pointer & touch handlers (mouse drag + single-finger touch swipe + two-finger pinch zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.isDragging = true;
    stateRef.current.pointerStartX = e.clientX;
    stateRef.current.pointerStartY = e.clientY;
    stateRef.current.lonStart = stateRef.current.lon;
    stateRef.current.latStart = stateRef.current.lat;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stateRef.current.isDragging) return;
    const dx = e.clientX - stateRef.current.pointerStartX;
    const dy = e.clientY - stateRef.current.pointerStartY;
    const sensitivity = stateRef.current.fov / 340;
    stateRef.current.lon = stateRef.current.lonStart - dx * sensitivity;
    stateRef.current.lat = Math.max(-55, Math.min(55, stateRef.current.latStart + dy * sensitivity));
  };

  const handlePointerUp = () => {
    stateRef.current.isDragging = false;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      stateRef.current.pinchStartDist = Math.hypot(dx, dy);
      stateRef.current.pinchStartFov = stateRef.current.fov;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && stateRef.current.pinchStartDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = stateRef.current.pinchStartDist / Math.max(10, dist);
      const nextFov = Math.max(40, Math.min(95, stateRef.current.pinchStartFov * scale));
      stateRef.current.fov = nextFov;
      setFov(Math.round(nextFov));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') stateRef.current.lon -= 12;
    else if (e.key === 'ArrowRight') stateRef.current.lon += 12;
    else if (e.key === 'ArrowUp') stateRef.current.lat = Math.min(55, stateRef.current.lat + 8);
    else if (e.key === 'ArrowDown') stateRef.current.lat = Math.max(-55, stateRef.current.lat - 8);
    else if (e.key === '+' || e.key === '=') adjustZoom(-8);
    else if (e.key === '-') adjustZoom(8);
  };

  const adjustZoom = (deltaFov: number) => {
    const next = Math.max(40, Math.min(95, stateRef.current.fov + deltaFov));
    stateRef.current.fov = next;
    setFov(Math.round(next));
  };

  const resetView = () => {
    stateRef.current.lon = 0;
    stateRef.current.lat = 0;
    stateRef.current.fov = 72;
    setFov(72);
    setActiveHotspot(null);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-label={`Tampilan 360 derajat ${room.name}. Geser dengan mouse, sentuhan, atau tombol panah untuk memutar.`}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      className="relative aspect-[16/9] w-full cursor-grab overflow-hidden bg-[#2A2220] select-none active:cursor-grabbing touch-none"
    >
      {/* WebGL 360° Sphere Host */}
      <div ref={canvasHostRef} className="h-full w-full" />

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F8F4EF]/85 text-xs font-semibold text-[#463735]">
          Memuat ruang 360° {room.name}...
        </div>
      )}

      {/* Top Overlay: Sequence Room Name + Daftar Ruangan + Live Compass Yaw */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#463735]/85 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
            <Compass className="h-3.5 w-3.5 text-[#E8C9C9]" />
            <span>
              {room.sequenceOrder}/{allRooms.length} · {room.name}
            </span>
            <span className="tabular-nums text-[11px] text-[#E8DFD7]">({yaw}°)</span>
          </div>
          {onShowRoomList && (
            <button
              type="button"
              onClick={onShowRoomList}
              className="rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#463735] shadow-xs hover:bg-[#F7ECEE]"
            >
              Daftar Ruangan
            </button>
          )}
        </div>

        <span className="hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-[#463735] sm:inline-flex">
          <Move className="h-3.5 w-3.5 text-[#B97883]" />
          Geser / Usap untuk eksplorasi 360°
        </span>
      </div>

      {/* 3D-Projected Interactive Hotspots */}
      {projectedHotspots.map(({ hotspot, x, y, visible }) =>
        visible ? (
          <button
            key={hotspot.id}
            type="button"
            style={{ left: `${x}px`, top: `${y}px` }}
            onClick={(e) => {
              e.stopPropagation();
              if (hotspot.targetRoomId) {
                onSelectRoom(hotspot.targetRoomId);
              } else {
                setActiveHotspot(activeHotspot?.id === hotspot.id ? null : hotspot);
              }
            }}
            aria-label={hotspot.label}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full border-2 border-white bg-[#B97883] px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg transition-transform hover:scale-105"
          >
            {hotspot.targetRoomId ? (
              <ArrowRightCircle className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-white" />
            )}
            <span className="whitespace-nowrap">{hotspot.label}</span>
          </button>
        ) : null
      )}

      {/* Active Hotspot Detail Card */}
      {activeHotspot && (
        <div className="absolute right-4 bottom-16 left-4 z-20 max-w-md rounded-2xl border border-[#E8DFD7] bg-white/95 p-3.5 text-xs text-[#463735] shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-[#463735]">{activeHotspot.label}</p>
              <p className="mt-0.5 text-[#6B5A57]">{activeHotspot.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              className="rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#7C6B68] hover:bg-[#F8F4EF]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Bottom Interactive Control Bar: Zoom In/Out, Reset, Room Quick-Jump, Fullscreen */}
      <div className="absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-xl bg-[#463735]/85 p-1 text-white backdrop-blur-xs">
          <button
            type="button"
            onClick={() => adjustZoom(-10)}
            aria-label="Perbesar tampilan (Zoom In)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <span className="px-1.5 tabular-nums text-[11px] font-semibold">
            {Math.round((72 / fov) * 100)}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(10)}
            aria-label="Perkecil tampilan (Zoom Out)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset sudut pandang 360 derajat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/15"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Quick next/prev room switcher inside viewer */}
        <div className="flex items-center gap-1.5 rounded-xl bg-[#463735]/85 p-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          {(() => {
            const idx = allRooms.findIndex((r) => r.id === room.id);
            const prevRoom = allRooms[(idx - 1 + allRooms.length) % allRooms.length];
            const nextRoom = allRooms[(idx + 1) % allRooms.length];
            return (
              <>
                <button
                  type="button"
                  onClick={() => onSelectRoom(prevRoom.id)}
                  className="rounded-lg px-2.5 py-1 hover:bg-white/15"
                >
                  ← {prevRoom.category}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRoom(nextRoom.id)}
                  className="rounded-lg bg-[#B97883] px-2.5 py-1 hover:bg-[#A46570]"
                >
                  {nextRoom.category} →
                </button>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
