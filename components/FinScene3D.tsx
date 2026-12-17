"use client";

// 金融示範的 3D 主畫面：白色黏土風等角平台，中央 API Gateway 光環，
// 周圍弧形平台分別是 行動銀行 App、PAY-API / 核心帳務、交付管線，以橘色光纖串接。
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls, RoundedBox } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import FinLifeRibbon from "./FinLifeRibbon";

export type FinLabel = { id: string; title: string; sub: string; href: string; tone: string };
export type StageState = "passed" | "failed" | "running" | "skipped";

const ORANGE = new THREE.Color("#ff7a1a");
const GLOW = new THREE.Color("#ff7a1a").multiplyScalar(3.2);
const CLAY = "#f4f5f7";
const deg = (d: number) => (d * Math.PI) / 180;
// 極座標（俯視）：0° = 畫面右、90° = 後方、180° = 左、270° = 前方
const P = (r: number, a: number, y = 0) => new THREE.Vector3(r * Math.cos(deg(a)), y, -r * Math.sin(deg(a)));

// ---------- 畫布貼圖（UI 介面示意） ----------
const FONT = "'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif";
type Painter = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const texCache = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, paint: Painter, mirror = false) {
  const k = key + (mirror ? ":m" : "");
  const hit = texCache.get(k);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
  paint(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; }
  texCache.set(k, t);
  return t;
}
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
};
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color = "#334155", weight = 600) => {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textBaseline = "middle"; c.fillText(s, x, y);
};
const bars = (c: CanvasRenderingContext2D, x: number, y: number, ws: number[], h = 14, gap = 26) =>
  ws.forEach((w, i) => rr(c, x, y + i * gap, w, h, h / 2, i === 0 ? "#cbd5e1" : "#e2e8f0"));

// 行動銀行 App（弧形大螢幕）
const paintApp: Painter = (c, w) => {
  rr(c, 0, 0, w, 64, 0, "#f1f5f9");
  ["#fca5a5", "#fde68a", "#bbf7d0"].forEach((col, i) => { c.beginPath(); c.arc(34 + i * 28, 32, 9, 0, 7); c.fillStyle = col; c.fill(); });
  rr(c, 140, 18, 520, 28, 14, "#e2e8f0"); text(c, "bank.example / 行動銀行", 160, 32, 18, "#64748b", 500);
  rr(c, w - 200, 18, 150, 28, 14, "#ffedd5");
  // 左欄：帳戶總覽
  rr(c, 40, 100, 560, 250, 22, "#fff7ed");
  text(c, "活期存款 · 主帳戶", 72, 140, 26, "#9a3412");
  text(c, "NT$ 128,450", 72, 205, 64, "#1e293b", 700);
  rr(c, 72, 270, 170, 52, 26, "#ff7a1a"); text(c, "快速轉帳", 108, 296, 24, "#fff", 700);
  rr(c, 262, 270, 140, 52, 26, "#ffffff"); text(c, "繳費", 307, 296, 24, "#ea580c", 700);
  rr(c, 40, 380, 560, 240, 22, "#f8fafc");
  text(c, "最近交易", 72, 420, 24, "#334155");
  [["轉出 → 王小明", "-3,200"], ["薪資入帳", "+52,000"], ["QR 支付 · 超商", "-189"]].forEach(([a, b], i) => {
    text(c, a, 72, 470 + i * 50, 22, "#475569", 500); text(c, b, 470, 470 + i * 50, 22, b.startsWith("+") ? "#16a34a" : "#334155", 600);
  });
  // 中：影像卡
  rr(c, 640, 100, 420, 260, 22, "#f1f5f9");
  c.strokeStyle = "#cbd5e1"; c.lineWidth = 8; c.lineJoin = "round";
  c.beginPath(); c.moveTo(720, 320); c.lineTo(820, 200); c.lineTo(900, 280); c.lineTo(950, 240); c.lineTo(1010, 320); c.closePath(); c.stroke();
  c.beginPath(); c.arc(940, 170, 26, 0, 7); c.stroke();
  rr(c, 640, 390, 420, 230, 22, "#ffffff");
  text(c, "FIDO 生物辨識綁定", 670, 430, 24, "#334155"); bars(c, 670, 470, [320, 260, 300]);
  rr(c, 670, 560, 200, 40, 20, "#ffedd5"); text(c, "立即綁定", 720, 580, 20, "#c2410c", 700);
  // 右：表單
  rr(c, 1100, 100, 380, 520, 22, "#f8fafc");
  text(c, "轉帳", 1130, 140, 28, "#1e293b", 700);
  ["轉入帳號", "金額", "附言"].forEach((l, i) => { text(c, l, 1130, 200 + i * 100, 20, "#64748b", 500); rr(c, 1130, 220 + i * 100, 320, 44, 12, "#ffffff"); });
  rr(c, 1130, 540, 320, 54, 27, "#ff7a1a"); text(c, "確認 · OTP 驗證", 1200, 567, 24, "#fff", 700);
};

const card = (title: string, accent: string, kind: "chart" | "list" | "img" | "form" | "dash"): Painter => (c, w, h) => {
  rr(c, 0, 0, w, 70, 0, "#f8fafc");
  text(c, title, 28, 36, 28, "#1e293b", 700);
  rr(c, w - 90, 24, 60, 22, 11, accent);
  if (kind === "chart") {
    [0.5, 0.75, 0.4, 0.9, 0.65, 0.8].forEach((v, i) => rr(c, 40 + i * ((w - 80) / 6), h - 30 - v * (h - 140), (w - 80) / 6 - 18, v * (h - 140), 8, i === 3 ? accent : "#e2e8f0"));
  } else if (kind === "list") {
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.arc(50, 110 + i * 56, 14, 0, 7); c.fillStyle = i === 1 ? accent : "#e2e8f0"; c.fill();
      rr(c, 80, 102 + i * 56, w - 140 - i * 30, 16, 8, "#e2e8f0");
    }
  } else if (kind === "img") {
    rr(c, 30, 95, w - 60, h - 130, 16, "#f1f5f9");
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 7; c.lineJoin = "round";
    c.beginPath(); c.moveTo(80, h - 60); c.lineTo(w * 0.4, h * 0.45); c.lineTo(w * 0.6, h * 0.65); c.lineTo(w * 0.72, h * 0.55); c.lineTo(w - 80, h - 60); c.closePath(); c.stroke();
  } else if (kind === "form") {
    bars(c, 30, 100, [w - 120, w - 180, w - 140], 16, 44);
    rr(c, 30, h - 70, 160, 44, 22, accent);
  } else {
    c.lineWidth = 26; c.strokeStyle = "#e2e8f0"; c.beginPath(); c.arc(130, h / 2 + 30, 70, 0, 7); c.stroke();
    c.strokeStyle = accent; c.beginPath(); c.arc(130, h / 2 + 30, 70, -1.6, 2.6); c.stroke();
    text(c, "82", 108, h / 2 + 32, 40, "#1e293b", 700);
    c.strokeStyle = accent; c.lineWidth = 6; c.beginPath();
    [0.6, 0.4, 0.55, 0.3, 0.45, 0.2].forEach((v, i) => { const x = 250 + i * ((w - 290) / 5), y = 100 + v * (h - 140); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.stroke();
  }
};

const tile = (label: string, glyph: string): Painter => (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#ffffff");
  rr(c, 24, 30, 110, 110, 26, "#fff1e6");
  text(c, glyph, 52, 88, 58, "#ea580c", 700);
  text(c, label, 160, 88, 64, "#1e293b", 700);
  bars(c, 24, 170, [w - 80, w - 160], 16, 34);
};

// ---------- 幾何 ----------
function arcGeometry(rIn: number, rOut: number, a0: number, a1: number, depth: number) {
  const s = new THREE.Shape();
  const A0 = deg(a0), A1 = deg(a1);
  s.absarc(0, 0, rOut, A0, A1, false);
  s.absarc(0, 0, rIn, A1, A0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.07, bevelSegments: 5, curveSegments: 96 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function ArcPlatform({ rIn, rOut, a0, a1, h = 0.26, onClick, hover }: { rIn: number; rOut: number; a0: number; a1: number; h?: number; onClick?: () => void; hover?: (v: boolean) => void }) {
  const geo = useMemo(() => arcGeometry(rIn, rOut, a0, a1, h), [rIn, rOut, a0, a1, h]);
  const rim = useMemo(() => {
    const pts = Array.from({ length: 64 }, (_, i) => P(rOut + 0.1, a0 + ((a1 - a0) * i) / 63, 0.03));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 128, 0.018, 8, false);
  }, [rOut, a0, a1]);
  return (
    <group
      onClick={(e) => { if (onClick && e.delta < 6) { e.stopPropagation(); onClick(); } }}
      onPointerOver={(e) => { e.stopPropagation(); hover?.(true); }} onPointerOut={() => hover?.(false)}
    >
      <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={CLAY} roughness={0.55} /></mesh>
      <mesh geometry={rim}><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
    </group>
  );
}

// 浮空 UI 面板（白色圓角板 + 介面貼圖）
function Panel3D({ w, h, map, position, rotation = [0, 0, 0], float = true }: { w: number; h: number; map: THREE.Texture; position: THREE.Vector3 | [number, number, number]; rotation?: [number, number, number]; float?: boolean }) {
  const body = (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w, h, 0.05]} radius={0.025} smoothness={4} castShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.28} roughness={0.7} />
      </mesh>
    </group>
  );
  return float ? <Float speed={1.4} rotationIntensity={0.05} floatIntensity={0.25}>{body}</Float> : body;
}

// 弧形大螢幕：內側面朝中央
function CurvedScreen({ r, a0, a1, y, h }: { r: number; a0: number; a1: number; y: number; h: number }) {
  const map = useMemo(() => tex("app", 1520, 660, paintApp, true), []);
  const thetaStart = deg(a0 + 90), thetaLen = deg(a1 - a0);
  return (
    <group position={[0, y, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[r + 0.06, r + 0.06, h + 0.12, 64, 1, true, thetaStart - 0.02, thetaLen + 0.04]} />
        <meshStandardMaterial color="#ffffff" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[r, r, h, 64, 1, true, thetaStart, thetaLen]} />
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.3} roughness={0.7} side={THREE.BackSide} />
      </mesh>
      {/* 支撐腳 */}
      {[a0 + 8, a1 - 8].map((a) => (
        <mesh key={a} position={P(r + 0.03, a, -h / 2 - 0.35)} castShadow>
          <boxGeometry args={[0.1, 0.7, 0.1]} /><meshStandardMaterial color={CLAY} />
        </mesh>
      ))}
    </group>
  );
}

// 橘色光纖 + 流動光點
function Fiber({ pts, speed = 0.25, offset = 0 }: { pts: THREE.Vector3[]; speed?: number; offset?: number }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts), [pts]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 96, 0.022, 8, false), [curve]);
  const dot = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (dot.current) dot.current.position.copy(curve.getPointAt((clock.elapsedTime * speed + offset) % 1));
  });
  return (
    <group>
      <mesh geometry={geo}><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
      <mesh ref={dot}><sphereGeometry args={[0.06, 16, 16]} /><meshBasicMaterial color={new THREE.Color("#ffd2a8").multiplyScalar(4)} toneMapped={false} /></mesh>
    </group>
  );
}

// 中央 API Gateway 圓盤
function Hub({ onClick, hover }: { onClick: () => void; hover: (v: boolean) => void }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ring.current?.material as THREE.MeshBasicMaterial | undefined;
    if (m) m.color.copy(ORANGE).multiplyScalar(2.6 + Math.sin(clock.elapsedTime * 2) * 0.8);
  });
  return (
    <group onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); onClick(); } }}
      onPointerOver={(e) => { e.stopPropagation(); hover(true); }} onPointerOut={() => hover(false)}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.35, 1.45, 0.4, 96]} /><meshStandardMaterial color={CLAY} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.15, 0.18, 96]} /><meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
      <mesh ref={ring} position={[0, 0.575, 0]} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.82, 0.05, 24, 128]} /><meshBasicMaterial color={GLOW} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.575, 0]} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.98, 0.014, 12, 128]} /><meshBasicMaterial color={GLOW} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.06, 96]} /><meshStandardMaterial color="#fafafa" roughness={0.35} />
      </mesh>
      <pointLight position={[0, 1.1, 0]} color="#ff8a3d" intensity={1.2} distance={3} decay={2} />
    </group>
  );
}

// 銀行建築圖示（三角屋頂 + 柱）
function BankIcon({ position }: { position: THREE.Vector3 }) {
  return (
    <group position={position} scale={0.75}>
      <mesh position={[0, 0.05, 0]} castShadow><boxGeometry args={[1.1, 0.1, 0.7]} /><meshStandardMaterial color={CLAY} /></mesh>
      {[-0.4, -0.13, 0.13, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.38, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.56, 16]} /><meshStandardMaterial color={CLAY} /></mesh>
      ))}
      <mesh position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.1, 0.1, 0.7]} /><meshStandardMaterial color={CLAY} /></mesh>
      <mesh position={[0, 0.98, 0]} rotation-y={Math.PI / 4} castShadow>
        <coneGeometry args={[0.72, 0.42, 4]} /><meshStandardMaterial color={CLAY} flatShading />
      </mesh>
    </group>
  );
}

// 盾牌（風控）與手機（OTP）
function ShieldIcon({ position }: { position: THREE.Vector3 }) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.55); s.quadraticCurveTo(0.3, 0.45, 0.42, 0.48); s.lineTo(0.42, 0.05);
    s.quadraticCurveTo(0.4, -0.35, 0, -0.55); s.quadraticCurveTo(-0.4, -0.35, -0.42, 0.05);
    s.lineTo(-0.42, 0.48); s.quadraticCurveTo(-0.3, 0.45, 0, 0.55);
    return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4 });
  }, []);
  return (
    <group position={position}>
      <mesh geometry={shape} position={[0, 0.65, 0]} rotation-y={deg(25)} castShadow><meshStandardMaterial color={CLAY} roughness={0.45} /></mesh>
      <mesh position={[0, 0.66, 0.07]} rotation-y={deg(25)}><torusGeometry args={[0.16, 0.025, 12, 48]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
    </group>
  );
}
function PhoneIcon({ position }: { position: THREE.Vector3 }) {
  const map = useMemo(() => tex("otp", 256, 480, (c, w) => {
    rr(c, 70, 18, 116, 14, 7, "#e2e8f0");
    text(c, "OTP", 92, 110, 40, "#1e293b", 700);
    ["4", "8", "2", "6", "1", "9"].forEach((d, i) => { rr(c, 22 + i * 36, 170, 30, 48, 8, "#fff1e6"); text(c, d, 30 + i * 36, 195, 28, "#ea580c", 700); });
    bars(c, 30, 270, [w - 60, w - 100, w - 80], 14, 30);
    rr(c, 30, 390, w - 60, 52, 26, "#ff7a1a");
  }), []);
  return (
    <Float speed={1.6} floatIntensity={0.3} rotationIntensity={0.08}>
      <group position={position} rotation-y={deg(-30)}>
        <RoundedBox args={[0.55, 1.0, 0.08]} radius={0.07} smoothness={4} castShadow><meshStandardMaterial color="#ffffff" roughness={0.4} /></RoundedBox>
        <mesh position={[0, 0, 0.042]}><planeGeometry args={[0.47, 0.88]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
      </group>
    </Float>
  );
}

// 工具圖示：扳手 + 螺絲起子（白色黏土）
function Tools({ position }: { position: THREE.Vector3 }) {
  return (
    <group position={position} rotation-y={deg(-20)}>
      <group rotation-z={deg(70)} position={[0, 0.25, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.06, 0.06, 0.8, 16]} /><meshStandardMaterial color={CLAY} /></mesh>
        <mesh position={[0, 0.45, 0]} castShadow><torusGeometry args={[0.13, 0.05, 12, 24, 4.6]} /><meshStandardMaterial color={CLAY} /></mesh>
      </group>
      <group position={[0.45, 0.22, 0.2]} rotation-z={deg(-65)}>
        <mesh position={[0, -0.25, 0]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.35, 20]} /><meshStandardMaterial color={CLAY} /></mesh>
        <mesh position={[0, 0.08, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.4, 12]} /><meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.3} /></mesh>
      </group>
    </group>
  );
}

// 交付管線的流程節點
const STAGE_COLOR: Record<StageState, string> = { passed: "#22c55e", failed: "#ef4444", running: "#f59e0b", skipped: "#cbd5e1" };
function FlowTile({ a, r, label, glyph, state }: { a: number; r: number; label: string; glyph: string; state: StageState }) {
  const map = useMemo(() => tex(`tile-${label}`, 512, 240, tile(label, glyph)), [label, glyph]);
  const lamp = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = lamp.current?.material as THREE.MeshBasicMaterial | undefined;
    if (m) m.color.set(STAGE_COLOR[state]).multiplyScalar(state === "running" ? 1.5 + Math.sin(clock.elapsedTime * 6) : state === "skipped" ? 1 : 2.2);
  });
  const p = P(r, a, 0.36);
  return (
    <group position={p} rotation-y={deg(a - 270)}>
      <RoundedBox args={[0.95, 0.12, 0.5]} radius={0.04} smoothness={4} castShadow receiveShadow><meshStandardMaterial color="#ffffff" roughness={0.45} /></RoundedBox>
      <mesh position={[0, 0.062, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.9, 0.44]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.25} />
      </mesh>
      <mesh ref={lamp} position={[0.38, 0.1, -0.16]}><sphereGeometry args={[0.05, 16, 16]} /><meshBasicMaterial color={STAGE_COLOR[state]} toneMapped={false} /></mesh>
    </group>
  );
}

function Anchor({ at, onProject }: { at: THREE.Vector3; onProject: (x: number, y: number, visible: boolean) => void }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    v.copy(at).project(camera);
    onProject((v.x * 0.5 + 0.5) * size.width, (-v.y * 0.5 + 0.5) * size.height, v.z < 1);
  });
  return null;
}

// 標籤錨點（3D 座標）
const ANCHORS: Record<string, THREE.Vector3> = {
  gateway: new THREE.Vector3(0, 1.15, 0),
  app: P(4.25, 150, 3.55),
  crm: P(3.6, 103, 3.15),
  pay: P(3.9, 22, 2.35),
  delivery: P(3.6, 270, 0.9),
  risk: P(4.4, 206, 1.75),
  otp: P(4.6, 331, 2.0),
};

export default function FinScene3D({ labels, stages }: { labels: FinLabel[]; stages: { label: string; glyph: string; state: StageState }[] }) {
  const router = useRouter();
  const [hover, setHover] = useState(false);
  const refs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const place = (id: string) => (x: number, y: number, visible: boolean) => {
    const el = refs.current[id];
    if (!el) return;
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    el.style.visibility = visible ? "visible" : "hidden";
  };
  const go = (id: string) => () => { const l = labels.find((x) => x.id === id); if (l) router.push(l.href); };

  const cards = useMemo(() => ({
    crm: tex("crm", 720, 460, card("風控儀表板 · 交易監控", "#ff7a1a", "dash")),
    a1: tex("a1", 512, 380, card("帳戶總覽", "#fdba74", "list")),
    a2: tex("a2", 512, 620, card("轉帳表單", "#ff7a1a", "form")),
    p1: tex("p1", 512, 620, card("PAY-API", "#ff7a1a", "chart")),
    p2: tex("p2", 512, 620, card("核心帳務", "#fdba74", "list")),
    p3: tex("p3", 512, 620, card("對帳批次", "#fed7aa", "img")),
    s1: tex("s1", 512, 360, card("交易明細", "#ff7a1a", "img")),
    s2: tex("s2", 512, 360, card("清算", "#fdba74", "list")),
    s3: tex("s3", 512, 360, card("AML", "#fed7aa", "chart")),
  }), []);

  // 光纖路徑：由中央 Gateway 拉到各平台
  const fibers = useMemo(() => [
    [P(1.4, 140, 0.03), P(1.9, 150, 0.03), P(2.4, 148, 0.03), P(2.6, 150, 0.03)],
    [P(1.4, 30, 0.03), P(1.9, 22, 0.03), P(2.4, 12, 0.03), P(2.6, 10, 0.03)],
    [P(1.4, 265, 0.03), P(1.9, 270, 0.03), P(2.5, 272, 0.03), P(2.7, 270, 0.03)],
    [P(1.4, 215, 0.03), P(2.4, 212, 0.03), P(3.4, 208, 0.03), P(4.0, 206, 0.03)],
    [P(1.4, 320, 0.03), P(2.6, 326, 0.03), P(3.6, 330, 0.03), P(4.2, 331, 0.03)],
    [P(1.4, 95, 0.03), P(1.8, 98, 0.03), P(2.2, 102, 0.03), P(2.5, 104, 0.03)],
    // 往外延伸：財金跨行 / 合作夥伴
    [P(4.95, 240, 0.03), P(6.5, 225, 0.03), P(9, 212, 0.03), P(13, 205, 0.03)],
    [P(4.6, 60, 0.03), P(6.5, 70, 0.03), P(9, 78, 0.03), P(13, 82, 0.03)],
  ], []);

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows dpr={[1, 1.75]} camera={{ position: [2.6, 15.6, 18.6], fov: 34 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        style={{ cursor: hover ? "pointer" : "grab", touchAction: "none" }}
      >
        <color attach="background" args={["#eceef2"]} />
        <fog attach="fog" args={["#eceef2", 30, 60]} />
        <hemisphereLight args={["#ffffff", "#d7dbe2", 1.35]} />
        <directionalLight position={[-6, 12, 7]} intensity={1.6} castShadow
          shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-radius={6}
          shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={13} shadow-camera-bottom={-13} />
        <directionalLight position={[8, 5, -4]} intensity={0.45} />

        {/* 地面 */}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[80, 80]} /><meshStandardMaterial color="#e9ebef" roughness={0.9} />
        </mesh>

        <Hub onClick={go("gateway")} hover={setHover} />
        {fibers.map((pts, i) => <Fiber key={i} pts={pts} speed={0.18 + (i % 3) * 0.05} offset={i * 0.17} />)}

        {/* 後左：行動銀行 App 平台 + 弧形大螢幕 */}
        <ArcPlatform rIn={2.6} rOut={4.8} a0={118} a1={188} onClick={go("app")} hover={setHover} />
        <CurvedScreen r={4.35} a0={124} a1={176} y={2.05} h={2.2} />
        <Panel3D w={1.0} h={1.25} map={cards.a2} position={P(3.3, 140, 1.25)} rotation={[0, deg(140 - 90), 0]} />
        <Panel3D w={0.95} h={0.7} map={cards.a1} position={P(3.0, 165, 0.95)} rotation={[0, deg(165 - 90), 0]} />
        <BankIcon position={P(3.6, 180, 0.32)} />

        {/* 後方：浮空風控儀表板 */}
        <Panel3D w={1.9} h={1.2} map={cards.crm} position={P(3.3, 102, 2.45)} rotation={[0, deg(102 - 90), 0]} />
        <ArcPlatform rIn={2.6} rOut={3.6} a0={92} a1={112} h={0.18} />

        {/* 右側：PAY-API / 核心帳務（直立卡片 + 傾斜卡片 + 工具） */}
        <ArcPlatform rIn={2.6} rOut={4.9} a0={-38} a1={62} onClick={go("pay")} hover={setHover} />
        {[["p1", 50], ["p2", 37], ["p3", 24]].map(([k, a]) => (
          <Panel3D key={k} w={0.9} h={1.1} map={cards[k as "p1"]} position={P(4.45, a as number, 0.95)} rotation={[0, deg((a as number) - 90), 0]} float={false} />
        ))}
        {[["s1", 8], ["s2", -6], ["s3", -20]].map(([k, a], i) => (
          <group key={k} position={P(3.55 + i * 0.05, a as number, 0.45 + i * 0.02)} rotation-y={deg((a as number) - 90)}>
            <Panel3D w={0.8} h={0.56} map={cards[k as "s1"]} position={[0, 0, 0]} rotation={[deg(-58), 0, 0]} float={false} />
          </group>
        ))}
        <Tools position={P(3.4, 48, 0.3)} />

        {/* 前方：交付管線流程（Pipeline 狀態即時上色） */}
        <ArcPlatform rIn={2.7} rOut={4.9} a0={232} a1={308} onClick={go("delivery")} hover={setHover} />
        {stages.map((s, i) => (
          <FlowTile key={s.label} a={240 + i * (60 / (stages.length - 1))} r={3.8} {...s} />
        ))}
        {stages.slice(1).map((_, i) => {
          const a = 240 + (i + 0.5) * (60 / (stages.length - 1));
          return (
            <group key={i} position={P(3.8, a, 0.4)} rotation-y={deg(a - 270)}>
              <mesh rotation-z={-Math.PI / 2}><coneGeometry args={[0.05, 0.12, 12]} /><meshBasicMaterial color={GLOW} toneMapped={false} /></mesh>
            </group>
          );
        })}
        <Panel3D w={2.6} h={0.22} map={tex("bar", 1024, 88, (c, w) => {
          ["#fca5a5", "#fde68a", "#bbf7d0"].forEach((col, i) => { c.beginPath(); c.arc(30 + i * 26, 44, 9, 0, 7); c.fillStyle = col; c.fill(); });
          text(c, "GitLab CI · pay-api / main", 120, 44, 30, "#475569", 600);
          rr(c, w - 140, 26, 110, 36, 18, "#ffedd5");
        })} position={P(4.55, 270, 0.55)} rotation={[0, 0, 0]} float={false} />

        {/* 左前：風控引擎；右前：OTP 簡訊 */}
        <mesh position={P(4.4, 206, 0.12)} castShadow receiveShadow><cylinderGeometry args={[0.75, 0.82, 0.24, 64]} /><meshStandardMaterial color={CLAY} roughness={0.5} /></mesh>
        <group onClick={go("risk")} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}><ShieldIcon position={P(4.4, 206, 0.24)} /></group>
        <mesh position={P(4.6, 331, 0.12)} castShadow receiveShadow><cylinderGeometry args={[0.7, 0.78, 0.24, 64]} /><meshStandardMaterial color={CLAY} roughness={0.5} /></mesh>
        <group onClick={go("otp")} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}><PhoneIcon position={P(4.6, 331, 1.0)} /></group>

        {/* 背景：生活金融流水線 */}
        <FinLifeRibbon />

        <ContactShadows frames={1} position={[0, 0.005, 0]} opacity={0.35} scale={18} blur={2.6} far={3} resolution={1024} color="#6b7280" />

        {labels.map((l) => ANCHORS[l.id] && <Anchor key={l.id} at={ANCHORS[l.id]} onProject={place(l.id)} />)}

        <OrbitControls
          makeDefault enablePan={false} enableDamping dampingFactor={0.08} rotateSpeed={0.5}
          minDistance={12} maxDistance={34} minPolarAngle={0.45} maxPolarAngle={1.15} target={[0, 1.55, -3.1]}
        />
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.0} intensity={0.9} radius={0.7} />
        </EffectComposer>
      </Canvas>

      {/* 站點標籤：每幀投影到螢幕座標 */}
      {labels.map((l) => (
        <a key={l.id} ref={(el) => { refs.current[l.id] = el; }} href={l.href}
          onClick={(e) => { e.preventDefault(); router.push(l.href); }}
          style={{ visibility: "hidden" }}
          className="absolute left-0 top-0 z-10 flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-900/10 bg-white/85 px-3 py-1.5 text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-colors hover:border-orange-400">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.tone }} />
          <span className="text-left">
            <span className="block text-sm font-semibold">{l.title}</span>
            <span className="block text-xs text-slate-500">{l.sub}</span>
          </span>
        </a>
      ))}
    </div>
  );
}
