"use client";

// 金融主畫面背景：一條會轉折、爬牆再翻越的白色「生活金融流水線」，
// 沿線擺放 ESG、房貸、外匯、保險、存款 / 信用卡、投資理財等白色黏土小場景。
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

const CLAY = "#f4f5f7";
const GLOW = new THREE.Color("#ff7a1a").multiplyScalar(3);
const FONT = "'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif";
const UP = new THREE.Vector3(0, 1, 0);

// ---------- 路徑：直線 + 圓角轉折 ----------
const G = 0.07; // 地面段中心高度
const H = 3.1; // 高架段中心高度
const POLY: [number, number, number][] = [
  [-13, G, -1], [-6.8, G, -1], [-6.8, G, -6.6], [-6.8, H, -6.6], [-6.8, H, -9.4],
  [5.8, H, -9.4], [5.8, H, -6.6], [5.8, G, -6.6], [5.8, G, -4.4], [13, G, -4.4],
];
function roundedPath(pts: THREE.Vector3[], r: number) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  let cur = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const din = b.clone().sub(a).normalize(), dout = c.clone().sub(b).normalize();
    const rr = Math.min(r, b.distanceTo(a) / 2, c.distanceTo(b) / 2);
    const p1 = b.clone().addScaledVector(din, -rr), p2 = b.clone().addScaledVector(dout, rr);
    path.add(new THREE.LineCurve3(cur, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2));
    cur = p2;
  }
  path.add(new THREE.LineCurve3(cur, pts[pts.length - 1].clone()));
  return path;
}

type Frames = { p: THREE.Vector3[]; t: THREE.Vector3[]; w: THREE.Vector3[]; n: THREE.Vector3[] };
// 帶狀座標系：寬度方向保持水平（爬牆時沿用前一段），像一條摺疊的紙帶
function frames(path: THREE.CurvePath<THREE.Vector3>, count: number): Frames {
  const f: Frames = { p: [], t: [], w: [], n: [] };
  let prevW = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const p = path.getPointAt(u);
    const t = path.getTangentAt(u).normalize();
    let w = new THREE.Vector3().crossVectors(t, UP);
    if (w.length() < 0.15) w = prevW.clone(); else w.normalize();
    if (w.dot(prevW) < 0 && i > 0) w.negate();
    prevW = w;
    f.p.push(p); f.t.push(t); f.w.push(w); f.n.push(new THREE.Vector3().crossVectors(w, t).normalize());
  }
  return f;
}

function ribbonGeometry(f: Frames, hw: number, ht: number) {
  const pos: number[] = [], idx: number[] = [];
  // 四個面各自一組頂點（上、下、左右側），法線才會俐落
  const faces: [number, number, number, number][] = [[-1, 1, 1, 1], [1, -1, -1, -1], [1, 1, 1, -1], [-1, -1, -1, 1]];
  for (const [a0, b0, a1, b1] of faces) {
    const base = pos.length / 3;
    f.p.forEach((p, i) => {
      for (const [a, b] of [[a0, b0], [a1, b1]]) {
        const v = p.clone().addScaledVector(f.w[i], a * hw).addScaledVector(f.n[i], b * ht);
        pos.push(v.x, v.y, v.z);
      }
    });
    for (let i = 0; i < f.p.length - 1; i++) {
      const k = base + i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- 貼圖 ----------
const cache = new Map<string, THREE.CanvasTexture>();
function canvasTex(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
  paint(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
const label = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color = "#1e293b", weight = 700) => {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textBaseline = "middle"; c.fillText(s, x, y);
};

// 站牌：白色立牌 + 橘點 + 標題
function Sign({ position, rotY = 0, title, sub, s = 1.45, lift = 0 }: { position: [number, number, number]; rotY?: number; title: string; sub: string; s?: number; lift?: number }) {
  const map = useMemo(() => canvasTex(`sign-${title}`, 640, 220, (c) => {
    c.beginPath(); c.arc(56, 80, 20, 0, 7); c.fillStyle = "#ff7a1a"; c.fill();
    label(c, title, 96, 82, 64);
    label(c, sub, 40, 166, 38, "#64748b", 500);
  }), [title, sub]);
  return (
    <group position={position} rotation-y={rotY} scale={s}>
      <mesh position={[0, (0.5 + lift) / 2, 0]} castShadow><boxGeometry args={[0.05, 0.5 + lift, 0.05]} /><meshStandardMaterial color={CLAY} /></mesh>
      <RoundedBox args={[1.5, 0.52, 0.05]} radius={0.03} smoothness={3} position={[0, 0.75 + lift, 0]} castShadow><meshStandardMaterial color="#ffffff" /></RoundedBox>
      <mesh position={[0, 0.75 + lift, 0.027]}><planeGeometry args={[1.44, 0.48]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
    </group>
  );
}

const Mat = ({ c = CLAY, r = 0.5 }: { c?: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;

// ---------- 生活金融小場景 ----------
function Tree({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.05, 0.07, 0.7, 10]} /><Mat /></mesh>
      {[[0, 0.95, 0, 0.36], [0.2, 0.8, 0.1, 0.26], [-0.18, 0.82, -0.08, 0.27], [0.05, 1.18, -0.05, 0.24]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={CLAY} flatShading roughness={0.6} /></mesh>
      ))}
    </group>
  );
}
function WindTurbine({ position }: { position: [number, number, number] }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (rotor.current) rotor.current.rotation.z += dt * 1.2; });
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.04, 0.07, 2.2, 12]} /><Mat /></mesh>
      <mesh position={[0, 2.22, 0.05]} castShadow><boxGeometry args={[0.14, 0.14, 0.3]} /><Mat /></mesh>
      <group ref={rotor} position={[0, 2.22, 0.22]}>
        <mesh><sphereGeometry args={[0.06, 12, 12]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation-z={(i * Math.PI * 2) / 3}>
            <mesh position={[0, 0.75, 0]} castShadow><boxGeometry args={[0.06, 1.5, 0.02]} /><Mat /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
function SolarPanel({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const map = useMemo(() => canvasTex("solar", 256, 160, (c) => {
    c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, 256, 160);
    c.strokeStyle = "#ffffff"; c.lineWidth = 5;
    for (let x = 0; x <= 256; x += 42) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 160); c.stroke(); }
    for (let y = 0; y <= 160; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  }), []);
  return (
    <group position={position} rotation-y={rotY}>
      <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.05, 0.4, 0.05]} /><Mat /></mesh>
      <group position={[0, 0.42, 0]} rotation-x={-0.75}>
        <mesh castShadow><boxGeometry args={[0.9, 0.56, 0.04]} /><Mat c="#ffffff" /></mesh>
        <mesh position={[0, 0, 0.021]}><planeGeometry args={[0.84, 0.5]} /><meshStandardMaterial map={map} roughness={0.3} /></mesh>
      </group>
    </group>
  );
}
function House({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const roof = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0, 0.5); s.lineTo(0.62, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.95, bevelEnabled: false }); g.translate(0, 0, -0.475); return g;
  }, []);
  return (
    <group position={position} rotation-y={rotY}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow><boxGeometry args={[1.0, 0.7, 0.8]} /><Mat /></mesh>
      <mesh geometry={roof} position={[0, 0.7, 0]} castShadow><meshStandardMaterial color={CLAY} flatShading /></mesh>
      <mesh position={[0.32, 1.05, -0.15]} castShadow><boxGeometry args={[0.14, 0.3, 0.14]} /><Mat /></mesh>
      <mesh position={[-0.15, 0.25, 0.401]}><planeGeometry args={[0.24, 0.5]} /><Mat c="#e5e7eb" /></mesh>
      <mesh position={[0.22, 0.42, 0.401]}><planeGeometry args={[0.24, 0.2]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
      {/* 鑰匙 */}
      <group position={[0.85, 0.3, 0.2]} rotation-z={0.4}>
        <mesh><torusGeometry args={[0.11, 0.035, 10, 24]} /><Mat /></mesh>
        <mesh position={[0, -0.28, 0]}><boxGeometry args={[0.04, 0.38, 0.04]} /><Mat /></mesh>
        <mesh position={[0.05, -0.4, 0]}><boxGeometry args={[0.08, 0.04, 0.04]} /><Mat /></mesh>
      </group>
    </group>
  );
}
function FxBoard({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const map = useMemo(() => canvasTex("fx", 640, 400, (c) => {
    label(c, "即時匯率", 32, 44, 40);
    [["USD / TWD", "31.42", "▲"], ["JPY / TWD", "0.2105", "▼"], ["EUR / TWD", "34.18", "▲"], ["CNY / TWD", "4.36", "▲"]].forEach(([a, b, d], i) => {
      const y = 112 + i * 72;
      c.fillStyle = i % 2 ? "#ffffff" : "#f8fafc"; c.fillRect(20, y - 30, 600, 60);
      label(c, a, 40, y, 34, "#334155", 600); label(c, b, 380, y, 36, "#1e293b"); label(c, d, 560, y, 32, d === "▲" ? "#ea580c" : "#64748b");
    });
  }), []);
  return (
    <group position={position} rotation-y={rotY}>
      {[-0.6, 0.6].map((x) => <mesh key={x} position={[x, 0.45, 0]} castShadow><boxGeometry args={[0.05, 0.9, 0.05]} /><Mat /></mesh>)}
      <RoundedBox args={[1.6, 1.0, 0.06]} radius={0.03} smoothness={3} position={[0, 1.2, 0]} castShadow><Mat c="#ffffff" /></RoundedBox>
      <mesh position={[0, 1.2, 0.032]}><planeGeometry args={[1.52, 0.94]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
    </group>
  );
}
function Coins({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[[0, 0, 6], [0.32, 0.1, 4], [0.16, -0.28, 3]].map(([x, z, n], k) => (
        <group key={k} position={[x, 0, z]}>
          {Array.from({ length: n }, (_, i) => (
            <mesh key={i} position={[0, 0.04 + i * 0.075, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.06, 24]} />
              <meshStandardMaterial color={i === n - 1 ? "#ffd9b8" : CLAY} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
function Globe({ position }: { position: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.4; });
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.22, 0.26, 0.12, 24]} /><Mat /></mesh>
      <group ref={g} position={[0, 0.62, 0]} rotation-z={0.4}>
        <mesh castShadow><sphereGeometry args={[0.38, 32, 24]} /><meshStandardMaterial color={CLAY} wireframe={false} roughness={0.6} /></mesh>
        <mesh rotation-x={Math.PI / 2}><torusGeometry args={[0.46, 0.012, 8, 64]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
        <mesh><torusGeometry args={[0.39, 0.01, 8, 64]} /><Mat c="#e2e8f0" /></mesh>
      </group>
    </group>
  );
}
function Umbrella({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.8, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 1.6, 10]} /><Mat /></mesh>
      <mesh position={[0, 1.55, 0]} castShadow><sphereGeometry args={[0.85, 8, 12, 0, Math.PI * 2, 0, Math.PI / 2.6]} /><meshStandardMaterial color={CLAY} flatShading side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.38, 0]}><sphereGeometry args={[0.05, 12, 12]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
      <mesh position={[0.08, 0.02, 0]} rotation-z={Math.PI}><torusGeometry args={[0.08, 0.022, 8, 16, Math.PI]} /><Mat /></mesh>
    </group>
  );
}
function Car({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation-y={rotY}>
      <RoundedBox args={[1.1, 0.26, 0.52]} radius={0.1} smoothness={4} position={[0, 0.22, 0]} castShadow><Mat /></RoundedBox>
      <RoundedBox args={[0.6, 0.22, 0.46]} radius={0.09} smoothness={4} position={[-0.05, 0.42, 0]} castShadow><Mat c="#ffffff" /></RoundedBox>
      {[[-0.35, 0.27], [0.35, 0.27], [-0.35, -0.27], [0.35, -0.27]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.1, z]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.1, 0.1, 0.06, 16]} /><Mat c="#e5e7eb" /></mesh>
      ))}
    </group>
  );
}
function Family({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[[0, 0.5, 1], [0.3, 0.5, 1], [0.15, 0.35, 0.7]].map(([x, h, s], i) => (
        <group key={i} position={[x, 0, i === 2 ? 0.2 : 0]} scale={s}>
          <mesh position={[0, h / 2, 0]} castShadow><capsuleGeometry args={[0.08, h - 0.16, 6, 12]} /><Mat /></mesh>
          <mesh position={[0, h + 0.1, 0]} castShadow><sphereGeometry args={[0.09, 16, 16]} /><Mat /></mesh>
        </group>
      ))}
    </group>
  );
}
function Atm({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const map = useMemo(() => canvasTex("atm", 256, 200, (c) => {
    c.fillStyle = "#fff7ed"; c.fillRect(0, 0, 256, 200);
    label(c, "ATM", 24, 40, 40, "#9a3412");
    c.fillStyle = "#ff7a1a"; c.beginPath(); c.roundRect(24, 120, 208, 50, 25); c.fill();
    label(c, "提款 / 轉帳", 60, 146, 30, "#ffffff");
  }), []);
  return (
    <group position={position} rotation-y={rotY}>
      <RoundedBox args={[0.7, 1.3, 0.55]} radius={0.05} smoothness={3} position={[0, 0.65, 0]} castShadow><Mat /></RoundedBox>
      <mesh position={[0, 0.98, 0.277]}><planeGeometry args={[0.5, 0.38]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.4} /></mesh>
      <mesh position={[0, 0.62, 0.3]} rotation-x={-0.5} castShadow><boxGeometry args={[0.5, 0.04, 0.18]} /><Mat c="#ffffff" /></mesh>
      <mesh position={[0.18, 0.75, 0.28]}><boxGeometry args={[0.16, 0.015, 0.02]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
    </group>
  );
}
function PiggyBank({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation-y={rotY}>
      <mesh position={[0, 0.42, 0]} scale={[1.25, 1, 1]} castShadow><sphereGeometry args={[0.3, 32, 24]} /><Mat r={0.35} /></mesh>
      <mesh position={[0.4, 0.44, 0]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.1, 0.11, 0.1, 20]} /><Mat /></mesh>
      {[[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.12, z]} castShadow><cylinderGeometry args={[0.05, 0.05, 0.2, 10]} /><Mat /></mesh>
      ))}
      {[-0.1, 0.1].map((z) => <mesh key={z} position={[0.25, 0.7, z]} rotation-z={-0.4} castShadow><coneGeometry args={[0.06, 0.12, 8]} /><Mat /></mesh>)}
      <mesh position={[0, 0.73, 0]}><boxGeometry args={[0.16, 0.01, 0.03]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
      {/* 投入中的硬幣 */}
      <mesh position={[0, 0.95, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.1, 0.1, 0.03, 20]} /><meshStandardMaterial color="#ffd9b8" /></mesh>
    </group>
  );
}
function CreditCard({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const map = useMemo(() => canvasTex("card", 320, 200, (c) => {
    const g = c.createLinearGradient(0, 0, 320, 200); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#ffe4cc");
    c.fillStyle = g; c.fillRect(0, 0, 320, 200);
    c.fillStyle = "#fdba74"; c.beginPath(); c.roundRect(28, 60, 54, 40, 8); c.fill();
    label(c, "•••• 5820", 28, 140, 30, "#334155", 600);
    c.beginPath(); c.arc(250, 160, 18, 0, 7); c.fillStyle = "#ff7a1a"; c.fill();
  }), []);
  return (
    <group position={position} rotation-y={rotY}>
      <group position={[0, 0.34, 0]} rotation-x={-0.25}>
        <RoundedBox args={[0.86, 0.54, 0.03]} radius={0.04} smoothness={3} castShadow><Mat c="#ffffff" /></RoundedBox>
        <mesh position={[0, 0, 0.016]}><planeGeometry args={[0.82, 0.5]} /><meshStandardMaterial map={map} /></mesh>
      </group>
      <mesh position={[0, 0.04, -0.05]} castShadow><boxGeometry args={[0.5, 0.08, 0.18]} /><Mat /></mesh>
    </group>
  );
}
function InvestBars({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const hs = [0.35, 0.55, 0.45, 0.8, 1.1];
  const line = useMemo(() => {
    const pts = hs.map((h, i) => new THREE.Vector3(-0.6 + i * 0.3, h + 0.15, 0.13));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.018, 8, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={position} rotation-y={rotY}>
      {hs.map((h, i) => (
        <RoundedBox key={i} args={[0.22, h, 0.22]} radius={0.03} smoothness={3} position={[-0.6 + i * 0.3, h / 2, 0]} castShadow><Mat c={i === hs.length - 1 ? "#ffffff" : CLAY} /></RoundedBox>
      ))}
      <mesh geometry={line}><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
    </group>
  );
}

// 流水線上移動的小方塊（交易封包）
function Packets({ f, count = 7 }: { f: Frames; count?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    refs.current.forEach((mesh, k) => {
      if (!mesh) return;
      const u = (clock.elapsedTime * 0.018 + k / count) % 1;
      const i = Math.min(f.p.length - 1, Math.round(u * (f.p.length - 1)));
      mesh.position.copy(f.p[i]).addScaledVector(f.n[i], 0.15).addScaledVector(f.w[i], -0.45);
      m.makeBasis(f.t[i], f.n[i], f.w[i]); q.setFromRotationMatrix(m); mesh.quaternion.copy(q);
    });
  });
  return (
    <>
      {Array.from({ length: count }, (_, k) => (
        <mesh key={k} ref={(el) => { refs.current[k] = el; }} castShadow>
          <boxGeometry args={[0.32, 0.16, 0.22]} />
          <meshStandardMaterial color={k % 3 === 0 ? "#ffd9b8" : "#ffffff"} roughness={0.4} />
        </mesh>
      ))}
    </>
  );
}

export default function FinLifeRibbon() {
  const { geo, f, edge } = useMemo(() => {
    const path = roundedPath(POLY.map(([x, y, z]) => new THREE.Vector3(x, y, z)), 1.0);
    const f = frames(path, 900);
    const geo = ribbonGeometry(f, 0.95, 0.07);
    // 上緣橘色導引線（貼著帶子外側）
    const pts = f.p.filter((_, i) => i % 3 === 0).map((p, k) => p.clone().addScaledVector(f.w[k * 3], 0.82).addScaledVector(f.n[k * 3], 0.075));
    const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.014, 6, false);
    return { geo, f, edge };
  }, []);
  const top = H + 0.07, ground = G + 0.07;
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={CLAY} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={edge}><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
      <Packets f={f} />

      {/* ESG 永續：左側地面段 */}
      <Tree position={[-11.6, ground, -1.25]} s={1.1} />
      <Tree position={[-10.9, ground, -0.7]} s={0.8} />
      <WindTurbine position={[-9.4, ground, -1.25]} />
      <SolarPanel position={[-8.1, ground, -0.85]} />
      <SolarPanel position={[-6.8, ground, -3.4]} rotY={Math.PI / 2} />
      <SolarPanel position={[-6.8, ground, -4.6]} rotY={Math.PI / 2} />
      <Sign position={[-10.4, ground, -0.35]} title="ESG 永續金融" sub="綠色貸款 · 碳盤查" />

      {/* 高架段：房貸 → 外匯 → 保險 */}
      <Tree position={[-6.6, top, -8.6]} s={0.9} />
      <House position={[-4.4, top, -9.45]} />
      <Sign position={[-4.4, top, -10.05]} title="房貸" sub="線上估價 · 30 秒試算" s={1.6} lift={0.25} />
      <FxBoard position={[-1.6, top, -9.6]} />
      <Coins position={[-0.4, top, -9.0]} />
      <Globe position={[0.6, top, -9.2]} />
      <Sign position={[0.6, top, -10.05]} title="外匯匯率" sub="即時報價 · 換匯" s={1.6} lift={0.25} />
      <Umbrella position={[2.6, top, -9.4]} />
      <Car position={[2.4, top, -9.2]} rotY={0.3} />
      <Family position={[3.6, top, -9.0]} />
      <Sign position={[4.5, top, -10.05]} title="保險" sub="車險 · 壽險 · 健康險" s={1.6} lift={0.25} />

      {/* 右側地面段：存款 / 信用卡、投資理財 */}
      <Atm position={[7.3, ground, -4.75]} />
      <PiggyBank position={[8.4, ground, -4.3]} rotY={-0.4} />
      <CreditCard position={[9.4, ground, -4.5]} rotY={-0.2} />
      <Sign position={[8.5, ground, -3.75]} title="存款 · 信用卡" sub="數位帳戶 · 回饋" />
      <InvestBars position={[11.2, ground, -4.5]} />
      <Sign position={[11.3, ground, -3.75]} title="投資理財" sub="基金 · ETF 定期定額" />
    </group>
  );
}
