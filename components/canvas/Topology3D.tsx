"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows, Environment, Lightformer, Line, MeshReflectorMaterial, OrbitControls, RoundedBox,
} from "@react-three/drei";
import * as THREE from "three";
import { EDGES, HEALTH_COLOR, type ModuleId } from "@/lib/data";
import { Ring } from "../ui";
import { Car } from "./CarModel";

// 模組在車上的 3D 錨點（車頭朝 +x）
export const ANCHOR: Record<ModuleId, [number, number, number]> = {
  eea: [0.75, 1.0, 0.35],
  bms: [1.0, 0.5, -0.55],
  battery: [0.1, 0.32, 0.55],
  thermal: [1.85, 0.62, 0],
  vcu: [-0.2, 0.85, -0.45],
  motor: [-1.5, 0.55, 0],
  frame: [-0.7, 1.42, 0.62],
  chassis: [1.45, 0.36, 0.95],
  ota: [-0.9, 1.52, -0.2],
  app: [0.35, 1.25, -0.1],
  ocpp: [3.3, 1.55, -1.35],
  power: [3.3, 0.75, -1.35],
  integration: [-0.4, 2.35, 0],
  sop: [1.1, 2.6, 0],
};

export type NodeView = {
  id: ModuleId; label: string; pct: number; level: "ok" | "warn" | "risk";
  dim?: boolean; slip?: number; critical?: boolean;
};

export default function Topology3D({
  nodes, selected, downstream, criticalEdges, onSelect, autoRotate, onInteract,
}: {
  nodes: NodeView[]; selected: ModuleId | null; downstream: Set<ModuleId>; criticalEdges?: Set<string>;
  onSelect: (id: ModuleId | null) => void; autoRotate: boolean; onInteract: () => void;
}) {
  const shown = new Set(nodes.map((n) => n.id));
  const els = useRef<Partial<Record<ModuleId, HTMLDivElement | null>>>({});
  return (
    <div className="relative h-full w-full overflow-hidden">
    <Canvas
      shadows dpr={[1, 2]} camera={{ position: [7.6, 3.3, 7.9], fov: 30 }}
      onPointerMissed={() => onSelect(null)}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
    >
      <color attach="background" args={["#26303b"]} />
      <fog attach="fog" args={["#26303b", 11, 22]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 8, 5]} intensity={1.4} castShadow />
      <spotLight position={[-6, 6, -2]} intensity={40} angle={0.5} penumbra={1} color="#9ecbff" />

      {/* 自建棚燈環境（不需外部 HDR 檔） */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} color="#cfe3ff" />
        <Lightformer form="rect" intensity={2} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="ring" intensity={1.2} position={[0, 3, -6]} scale={3} color="#38bdf8" />
      </Environment>

      <Car />
      <Charger />

      {/* 連線：一般邊、下游影響、關鍵路徑 */}
      {EDGES.filter(([a, b]) => shown.has(a) && shown.has(b)).map(([a, b]) => {
        const isDown = !!selected && (a === selected || downstream.has(a)) && downstream.has(b);
        const isCrit = criticalEdges?.has(a + ">" + b);
        return (
          <Line
            key={a + b} points={[ANCHOR[a], ANCHOR[b]]}
            color={isDown ? "#f87171" : isCrit ? "#fbbf24" : "#94a3b8"}
            lineWidth={isDown || isCrit ? 2.5 : 1}
            transparent opacity={isDown || isCrit ? 0.95 : 0.25}
            dashed={isDown} dashSize={0.12} gapSize={0.08}
          />
        );
      })}

      <Projector
        ids={nodes.map((n) => n.id)}
        place={(id, x, y, z) => {
          const el = els.current[id];
          if (!el) return;
          el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -30%)`;
          el.style.zIndex = String(Math.round((1 - z) * 10000));
        }}
      />

      <Floor />
      <ContactShadows position={[0, 0.005, 0]} opacity={0.6} scale={12} blur={2.4} far={3} />

      <OrbitControls
        makeDefault enablePan={false} minDistance={5} maxDistance={13} minPolarAngle={0.35} maxPolarAngle={1.45}
        autoRotate={autoRotate} autoRotateSpeed={0.6} target={[0.5, 0.9, -0.2]} onStart={onInteract}
      />
    </Canvas>
      {/* 節點標籤：每幀把 3D 錨點投影到螢幕座標，維持固定像素大小 */}
      <div className="pointer-events-none absolute inset-0">
        {nodes.map((n) => (
          <div key={n.id} ref={(el) => { els.current[n.id] = el; }} className="absolute left-0 top-0 will-change-transform">
            <Node n={n} selected={selected === n.id} down={downstream.has(n.id)} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Projector({ ids, place }: { ids: ModuleId[]; place: (id: ModuleId, x: number, y: number, z: number) => void }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const id of ids) {
      v.set(...ANCHOR[id]).project(camera);
      place(id, ((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height, v.z);
    }
  });
  return null;
}

function Node({ n, selected, down, onSelect }: { n: NodeView; selected: boolean; down: boolean; onSelect: (id: ModuleId) => void }) {
  return (
      <button
        onClick={(e) => { e.stopPropagation(); onSelect(n.id); }}
        className="pointer-events-auto flex select-none flex-col items-center transition-opacity duration-300"
        style={{ opacity: n.dim && !selected && !down ? 0.28 : 1 }}
      >
        <span className={`rounded-full bg-slate-950/60 ${selected ? "ring-4 ring-sky-400" : down ? "ring-4 ring-red-400" : n.critical ? "ring-2 ring-amber-300" : ""}`}>
          <Ring pct={n.pct} size={34} stroke={4} color={HEALTH_COLOR[n.level]} pulse={n.level !== "ok" || down} textClass="text-white" />
        </span>
        <span className={`mt-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-medium ${down ? "bg-red-500/80 text-white" : selected ? "bg-sky-500/90 text-white" : "bg-slate-950/70 text-slate-100"}`}>
          {n.label}
          {!!n.slip && <span className="ml-1 text-amber-300">+{n.slip}天</span>}
        </span>
      </button>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <MeshReflectorMaterial
        blur={[300, 80]} resolution={1024} mixBlur={1} mixStrength={18} roughness={0.85} depthScale={1.1}
        minDepthThreshold={0.4} maxDepthThreshold={1.4} color="#1c2530" metalness={0.6} mirror={0.4}
      />
    </mesh>
  );
}

function Charger() {
  return (
    <group position={[3.3, 0, -1.35]} rotation-y={-0.9}>
      <RoundedBox args={[0.55, 1.7, 0.38]} radius={0.08} position={[0, 0.85, 0]} castShadow>
        <meshPhysicalMaterial color="#e6ebf0" metalness={0.3} roughness={0.25} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, 1.3, 0.195]}>
        <planeGeometry args={[0.36, 0.42]} />
        <meshStandardMaterial color="#0b1b34" emissive="#1d4ed8" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.285, 0.85, 0]}>
        <boxGeometry args={[0.012, 1.3, 0.03]} />
        <meshStandardMaterial emissive="#38bdf8" emissiveIntensity={6} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[0.7, 0.08, 0.5]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}
