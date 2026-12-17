"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, OrbitControls, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { Car, HeadBeams, type CarLights } from "./canvas/CarModel";
import { Charger3D } from "./canvas/ChargerModel";
import { Ring } from "./ui";

/*
 * 首頁 3D 展間：依參考照片重建（灰藍牆面、左側獨立隔牆、右上方灑入的冷白光、拋光地坪）
 * 反射環境（Environment）用同樣配置的燈板建成，車身烤漆的反光與展間光線一致
 */
const WALL = "#a9b5c0";
const GLB_URL = "/models/car.glb";

export default function ShowroomCar3D({ chargerPct = 0 }: { chargerPct?: number }) {
  const router = useRouter();
  const [hover, setHover] = useState(false);
  const [chHover, setChHover] = useState(false);
  const [charging, setCharging] = useState(true);
  const labelRef = useRef<HTMLButtonElement>(null);
  const placeLabel = (x: number, y: number, visible: boolean) => {
    const el = labelRef.current;
    if (!el) return;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    el.style.visibility = visible ? "visible" : "hidden";
  };
  const [spin, setSpin] = useState(true);
  const [doors, setDoors] = useState(false);
  const [lights, setLights] = useState<CarLights>({ head: true, brake: false, turn: false });
  const [dpr, setDpr] = useState(1.5);
  const [glb, setGlb] = useState(false);

  // 若放入 public/models/car.glb（專業寫實車模），自動改用該模型
  useEffect(() => {
    fetch(GLB_URL, { method: "HEAD" })
      .then((r) => setGlb(r.ok && !(r.headers.get("content-type") ?? "").includes("text/html")))
      .catch(() => {});
  }, []);

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={dpr} camera={{ position: [9.6, 2.1, 9.2], fov: 22 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, powerPreference: "high-performance" }}
        style={{ cursor: hover || chHover ? "pointer" : "grab", touchAction: "none" }}
      >
        {/* 轉動時若掉幀自動降解析度，維持順暢 */}
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
        <color attach="background" args={["#9eabb8"]} />
        <fog attach="fog" args={["#a3afbb", 32, 70]} />

        {/* 展間燈光：冷色環境光 + 右上方主光（對應照片右側光束） */}
        <hemisphereLight args={["#e6eef7", "#4a5766", 0.5]} />
        <directionalLight
          position={[6, 9, -3]} intensity={1.2} color="#f2f7ff" />

        {/* 反射環境：長條天花燈（在烤漆上形成俐落反光線）、右側光縫、牆面漫射 */}
        <Environment resolution={512}>
          <color attach="background" args={["#7f8d9b"]} />
          {[-3, -1, 1, 3].map((z) => (
            <Lightformer key={z} form="rect" intensity={5} position={[0, 7, z]} rotation-x={Math.PI / 2} scale={[16, 0.35, 1]} color="#ffffff" />
          ))}
          <Lightformer form="rect" intensity={1.2} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 12, 1]} color="#dfe7f0" />
          <Lightformer form="rect" intensity={8} position={[9, 3, -3]} rotation-y={-Math.PI / 2} scale={[1.2, 9, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.0} position={[-9, 2.5, 0]} rotation-y={Math.PI / 2} scale={[14, 5, 1]} color="#c8d4e0" />
          <Lightformer form="rect" intensity={0.7} position={[0, 2.5, -9]} scale={[14, 5, 1]} color="#c3cfdb" />
          <Lightformer form="rect" intensity={0.5} position={[0, 2.5, 9]} rotation-y={Math.PI} scale={[14, 5, 1]} color="#b5c2cf" />
          <Lightformer form="rect" intensity={0.25} position={[0, -1, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} color="#5b6876" />
        </Environment>

        <Room />

        <group
          onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); router.push("/explode/vehicle"); } }}
          onPointerOver={() => setHover(true)}
          onPointerOut={() => setHover(false)}
        >
          {glb ? (
            <Suspense fallback={null}>
              <GlbCar />
              {lights.head && <HeadBeams />}
              <pointLight position={[-2.6, 0.6, 0]} color="#ff2020" intensity={lights.brake ? 3 : 0.8} distance={3} decay={1.5} />
            </Suspense>
          ) : (
            <Car doorsOpen={doors} lights={lights} beams />
          )}
        </group>
        {/* 3D 超快充充電樁：點擊看分解圖 */}
        <group
          position={[0.8, 0, -3.4]} rotation-y={0.45}
          onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); router.push("/explode/charger"); } }}
          onPointerOver={(e) => { e.stopPropagation(); setChHover(true); }}
          onPointerOut={() => setChHover(false)}
        >
          <Charger3D charging={charging} hover={chHover} />
          <ContactShadows frames={1} position={[0, 0.004, 0]} opacity={0.75} scale={2.4} blur={2} far={2.2} resolution={256} color="#0b1219" />
          <ScreenAnchor at={[0, 2.22, 0]} onProject={placeLabel} />
        </group>

        {/* 接觸陰影只在車門開關後重算一段時間，轉動視角時不必每幀重繪 */}
        <ContactShadows key={`${doors}${glb}`} frames={60} position={[0, 0.006, 0]} opacity={0.8} scale={8} blur={2.4} far={2.5} resolution={512} color="#0b1219" />

        <OrbitControls
          makeDefault enablePan={false} enableDamping dampingFactor={0.08} rotateSpeed={0.6}
          minDistance={9} maxDistance={16} minPolarAngle={0.75} maxPolarAngle={1.5}
          target={[0, 0.6, 0]} autoRotate={spin} autoRotateSpeed={0.45} onStart={() => setSpin(false)}
        />

        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.1} intensity={0.6} radius={0.65} />
          <Vignette offset={0.3} darkness={0.5} />
        </EffectComposer>
      </Canvas>

      {/* 充電樁標籤：位置由 ScreenAnchor 每幀投影更新 */}
      <button
        ref={labelRef}
        onClick={() => router.push("/explode/charger")}
        onPointerEnter={() => setChHover(true)} onPointerLeave={() => setChHover(false)}
        style={{ visibility: "hidden" }}
        className={`absolute left-0 top-0 z-10 flex items-center gap-2 whitespace-nowrap rounded-xl border bg-slate-950/55 px-3 py-1.5 backdrop-blur-md transition-colors hover:border-sky-300/60 ${chHover ? "border-sky-300/60" : "border-white/20"}`}
      >
        <Ring pct={chargerPct} size={30} stroke={3} color="#38bdf8" />
        <span className="text-left">
          <span className="block text-xs font-semibold text-white">充電樁分解圖 →</span>
          <span className="block text-xs text-slate-300">8 個模組 · {chargerPct}%</span>
        </span>
      </button>

      {/* 車輛功能控制 */}
      <div className="absolute bottom-28 right-4 z-20 flex flex-col gap-1.5 rounded-2xl border border-white/20 bg-slate-950/45 p-2 text-xs text-white backdrop-blur-md">
        <div className="px-1 pb-0.5 text-xs text-slate-300">車輛控制</div>
        {!glb && <Toggle on={doors} onClick={() => { setDoors(!doors); setSpin(false); }} label="鷗翼門" icon="⌃" />}
        <Toggle on={lights.head} onClick={() => setLights({ ...lights, head: !lights.head })} label="頭燈" icon="◐" />
        <Toggle on={lights.brake} onClick={() => setLights({ ...lights, brake: !lights.brake })} label="煞車燈" icon="■" tone="red" />
        <Toggle on={lights.turn} onClick={() => setLights({ ...lights, turn: !lights.turn })} label="方向燈" icon="⇆" tone="amber" />
        <Toggle on={charging} onClick={() => setCharging(!charging)} label="充電中" icon="ϟ" tone="emerald" />
        <Toggle on={spin} onClick={() => setSpin(!spin)} label="自動旋轉" icon="⟲" />
      </div>
    </div>
  );
}

// 把 3D 座標投影成螢幕位置，直接寫入 DOM 標籤的 transform（不觸發 React 重繪）
function ScreenAnchor({ at, onProject }: { at: [number, number, number]; onProject: (x: number, y: number, visible: boolean) => void }) {
  const ref = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const g = ref.current;
    if (!g) return;
    g.getWorldPosition(v).project(camera);
    onProject((v.x * 0.5 + 0.5) * size.width, (-v.y * 0.5 + 0.5) * size.height, v.z < 1);
  });
  return <group ref={ref} position={at} />;
}

function Toggle({ on, onClick, label, icon, tone = "sky" }: { on: boolean; onClick: () => void; label: string; icon: string; tone?: "sky" | "red" | "amber" | "emerald" }) {
  const onCls = tone === "red" ? "bg-red-500/80" : tone === "amber" ? "bg-amber-500/80" : tone === "emerald" ? "bg-emerald-500/80" : "bg-sky-500/80";
  return (
    <button
      onClick={onClick}
      className={`flex w-28 items-center justify-between rounded-xl px-3 py-1.5 transition ${on ? onCls : "bg-white/10 hover:bg-white/20"}`}
    >
      <span>{icon} {label}</span>
      <span className="text-xs opacity-80">{on ? "ON" : "OFF"}</span>
    </button>
  );
}

// 展間空間：拋光地坪、四面牆、左側獨立隔牆、右側光縫
function Room() {
  const floorTex = useMemo(() => makeFloorTexture(), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <MeshReflectorMaterial
          map={floorTex}
          blur={[220, 60]} resolution={512} mixBlur={0.9} mixStrength={2.2} roughness={0.55} depthScale={0}
          color="#56636f" metalness={0.45} mirror={0.5} envMapIntensity={0.3}
        />
      </mesh>
      {/* 四周牆面與天花 */}
      <mesh position={[0, 6.9, 0]}>
        <boxGeometry args={[60, 14, 60]} />
        <meshStandardMaterial color={WALL} roughness={0.95} side={THREE.BackSide} />
      </mesh>
      {/* 左後方獨立隔牆（照片左側的白牆） */}
      <mesh position={[-3, 2.6, -17]} receiveShadow>
        <boxGeometry args={[9, 5.2, 0.4]} />
        <meshStandardMaterial color="#d3dbe3" roughness={0.9} />
      </mesh>
      {/* 右側光縫與牆面光暈 */}
      <mesh position={[18, 4.5, -4]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[1.4, 9]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <mesh position={[4, 4.5, -18.5]}>
        <planeGeometry args={[8, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.18} />
      </mesh>
      {/* 天花線型燈 */}
      {[-4, 0, 4].map((x) => (
        <mesh key={x} position={[x, 13.9, 0]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[0.3, 30]} />
          <meshStandardMaterial emissive="#f1f6fc" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// 拋光水泥地坪貼圖：細微斑駁 + 大板分割縫（Canvas 生成，含 mipmap 與異向過濾，轉動時不閃爍）
function makeFloorTexture() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c8ced4";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const v = 185 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.18)`;
    const r = Math.random() * 18 + 2;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(70,80,92,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 12);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 專業車模（glTF/GLB）：自動縮放到 4.6m 車長、置中落地
function GlbCar() {
  const { scene } = useGLTF(GLB_URL);
  const obj = useMemo(() => {
    const root = new THREE.Group();
    const s = scene.clone(true);
    root.add(s);
    const size = new THREE.Box3().setFromObject(s).getSize(new THREE.Vector3());
    if (size.z > size.x) s.rotation.y = Math.PI / 2;
    s.scale.setScalar(4.6 / Math.max(size.x, size.z));
    s.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(s);
    const ctr = box.getCenter(new THREE.Vector3());
    s.position.set(-ctr.x, -box.min.y, -ctr.z);
    s.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return root;
  }, [scene]);
  return <primitive object={obj} />;
}
