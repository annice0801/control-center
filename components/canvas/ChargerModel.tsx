"use client";

// 寫實 3D 直流超快充充電樁：石墨金屬機身 + 黑玻璃前面板 + 動態觸控螢幕 + 流光導光條 + 懸浮底座燈
// 原點在地面中心，正面朝 +z。高度約 2.07 m。

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

const H_BASE = 0.08;
const BODY = { w: 0.64, h: 1.9, d: 0.42 };
const BODY_Y = H_BASE + 0.012 + BODY.h / 2;
const TOP = H_BASE + 0.012 + BODY.h;

const IDLE = new THREE.Color("#38bdf8");
const CHARGE = new THREE.Color("#34d399");

// 材質與貼圖在模組層級建立一次（只在瀏覽器端呼叫），動畫直接更新它們
type Assets = {
  blade: THREE.CanvasTexture; screen: THREE.CanvasTexture; logo: THREE.CanvasTexture;
  glowMat: THREE.MeshBasicMaterial; bladeMat: THREE.MeshBasicMaterial; cable: THREE.TubeGeometry;
  soc: number; acc: number;
};
let assets: Assets | null = null;
function getAssets(): Assets {
  if (assets) return assets;
  const blade = makeBladeTexture();
  const curve = new THREE.CatmullRomCurve3([
    [0.31, 0.46, -0.06], [0.44, 0.24, 0.0], [0.6, 0.035, 0.2], [0.76, 0.035, 0.12],
    [0.7, 0.3, 0.04], [0.55, 0.72, 0.05], [0.46, 0.98, 0.06],
  ].map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  assets = {
    blade, screen: makeCanvasTexture(512, 720), logo: makeLogoTexture(),
    glowMat: new THREE.MeshBasicMaterial({ toneMapped: false }),
    bladeMat: new THREE.MeshBasicMaterial({ map: blade, toneMapped: false }),
    cable: new THREE.TubeGeometry(curve, 80, 0.019, 10, false),
    soc: 42, acc: 1,
  };
  return assets;
}

export function Charger3D({ charging = true, hover = false }: { charging?: boolean; hover?: boolean }) {
  const { screen, logo, glowMat, bladeMat, cable } = getAssets();
  const light = useRef<THREE.PointLight>(null);

  useFrame((state, dt) => {
    const a = getAssets();
    const t = state.clock.elapsedTime;
    const base = charging ? CHARGE : IDLE;
    // 充電中：快速向上流動；待機：緩慢呼吸
    a.blade.offset.y -= dt * (charging ? 0.9 : 0.12);
    const breath = charging ? 1 : 0.55 + 0.45 * Math.sin(t * 1.6) ** 2;
    const k = (hover ? 3.6 : 2.6) * breath;
    a.glowMat.color.copy(base).multiplyScalar(k);
    a.bladeMat.color.copy(base).multiplyScalar(k);
    if (light.current) { light.current.color.copy(base); light.current.intensity = 1.6 * breath * (hover ? 1.4 : 1); }

    a.acc += dt;
    if (a.acc > 0.25) {
      if (charging) a.soc = a.soc >= 96 ? 22 : a.soc + 0.12;
      drawScreen(a.screen.image as HTMLCanvasElement, { charging, soc: a.soc, t });
      a.screen.needsUpdate = true;
      a.acc = 0;
    }
  });

  return (
    <group>
      {/* 底座：深色金屬墩 + 懸浮光縫 */}
      <RoundedBox args={[0.9, H_BASE, 0.62]} radius={0.015} position={[0, H_BASE / 2, 0]}>
        <meshPhysicalMaterial color="#2a3037" metalness={0.75} roughness={0.38} clearcoat={0.5} />
      </RoundedBox>
      <mesh position={[0, H_BASE + 0.006, 0]}>
        <boxGeometry args={[BODY.w - 0.02, 0.012, BODY.d - 0.02]} />
        <primitive object={glowMat} attach="material" />
      </mesh>
      <pointLight ref={light} position={[0, 0.14, 0.5]} distance={1.8} decay={2} />

      {/* 機身：陽極石墨金屬 */}
      <RoundedBox args={[BODY.w, BODY.h, BODY.d]} radius={0.04} smoothness={5} position={[0, BODY_Y, 0]}>
        <meshPhysicalMaterial color="#1c2127" metalness={0.82} roughness={0.3} clearcoat={0.9} clearcoatRoughness={0.12} />
      </RoundedBox>
      {/* 側面拉絲鋁飾板 */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (BODY.w / 2 + 0.001), BODY_Y + 0.25, -0.02]} rotation-y={sx * Math.PI / 2}>
          <planeGeometry args={[0.3, 1.1]} />
          <meshPhysicalMaterial color="#aeb8c3" metalness={1} roughness={0.28} anisotropy={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* 側面散熱格柵 */}
      {[-1, 1].map((sx) =>
        Array.from({ length: 12 }, (_, i) => (
          <mesh key={`${sx}-${i}`} position={[sx * (BODY.w / 2 + 0.003), 0.26 + i * 0.026, -0.02]}>
            <boxGeometry args={[0.006, 0.01, 0.3]} />
            <meshStandardMaterial color="#0b0e12" roughness={0.8} />
          </mesh>
        )),
      )}

      {/* 頂蓋 + 頂部光環 */}
      <mesh position={[0, TOP + 0.006, 0]}>
        <boxGeometry args={[BODY.w - 0.02, 0.012, BODY.d - 0.02]} />
        <primitive object={glowMat} attach="material" />
      </mesh>
      <RoundedBox args={[BODY.w + 0.04, 0.07, BODY.d + 0.04]} radius={0.025} position={[0, TOP + 0.047, 0]}>
        <meshPhysicalMaterial color="#1c2127" metalness={0.82} roughness={0.3} clearcoat={0.9} />
      </RoundedBox>

      {/* 正面黑玻璃 */}
      <RoundedBox args={[BODY.w - 0.1, BODY.h - 0.2, 0.012]} radius={0.005} position={[0, BODY_Y + 0.02, BODY.d / 2 + 0.006]}>
        <meshPhysicalMaterial color="#030507" metalness={0.1} roughness={0.04} clearcoat={1} clearcoatRoughness={0.02} reflectivity={0.9} />
      </RoundedBox>
      {/* 觸控螢幕（動態 UI） */}
      <mesh position={[0, 1.5, BODY.d / 2 + 0.0135]}>
        <planeGeometry args={[0.44, 0.62]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      {/* 品牌標示與規格 */}
      <mesh position={[0, 0.5, BODY.d / 2 + 0.0135]}>
        <planeGeometry args={[0.44, 0.22]} />
        <meshBasicMaterial map={logo} transparent toneMapped={false} />
      </mesh>
      {/* RFID 感應區 */}
      <mesh position={[0, 1.0, BODY.d / 2 + 0.014]}>
        <torusGeometry args={[0.045, 0.004, 8, 48]} />
        <primitive object={glowMat} attach="material" />
      </mesh>

      {/* 正面兩側流光導光條 */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (BODY.w / 2 - 0.024), BODY_Y + 0.02, BODY.d / 2 + 0.004]}>
          <boxGeometry args={[0.012, BODY.h - 0.16, 0.012]} />
          <primitive object={bladeMat} attach="material" />
        </mesh>
      ))}

      {/* 槍座 + CCS2 充電槍 */}
      <RoundedBox args={[0.05, 0.24, 0.15]} radius={0.012} position={[BODY.w / 2 + 0.02, 1.16, 0.05]}>
        <meshPhysicalMaterial color="#14181d" metalness={0.6} roughness={0.35} clearcoat={0.8} />
      </RoundedBox>
      <group position={[BODY.w / 2 + 0.07, 1.16, 0.06]}>
        <mesh position={[0, 0.06, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.055, 0.06, 0.08, 32]} />
          <meshPhysicalMaterial color="#1a1d21" roughness={0.45} clearcoat={0.6} />
        </mesh>
        <mesh position={[0.042, 0.06, 0]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.048, 0.005, 8, 40]} />
          <primitive object={glowMat} attach="material" />
        </mesh>
        <mesh position={[0.045, -0.05, 0]} rotation-z={0.38}>
          <capsuleGeometry args={[0.028, 0.15, 6, 16]} />
          <meshPhysicalMaterial color="#202429" roughness={0.55} clearcoat={0.4} />
        </mesh>
        <mesh position={[0.07, -0.02, 0]} rotation-z={0.38}>
          <boxGeometry args={[0.012, 0.05, 0.03]} />
          <meshStandardMaterial color="#b6c0ca" metalness={1} roughness={0.3} />
        </mesh>
      </group>
      {/* 液冷充電線 */}
      <mesh geometry={cable}>
        <meshPhysicalMaterial color="#111316" roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>
    </group>
  );
}

function makeCanvasTexture(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 導光條：明暗段落的垂直漸層，平移 offset 形成能量往上流動
function makeBladeTexture() {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  for (let i = 0; i <= 4; i++) {
    grd.addColorStop(i / 4, "rgba(255,255,255,0.35)");
    if (i < 4) {
      grd.addColorStop(i / 4 + 0.06, "rgba(255,255,255,1)");
      grd.addColorStop(i / 4 + 0.16, "rgba(255,255,255,0.45)");
    }
  }
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.5);
  return tex;
}

function makeLogoTexture() {
  const tex = makeCanvasTexture(512, 256);
  const g = (tex.image as HTMLCanvasElement).getContext("2d")!;
  g.textAlign = "center";
  g.fillStyle = "rgba(235,242,250,0.92)";
  g.font = "700 64px 'Helvetica Neue', Arial, sans-serif";
  g.letterSpacing = "14px";
  g.fillText("CC CHARGE", 263, 110);
  g.letterSpacing = "6px";
  g.fillStyle = "rgba(148,163,184,0.9)";
  g.font = "500 26px 'Helvetica Neue', Arial, sans-serif";
  g.fillText("ULTRA FAST · 350 kW · CCS2", 259, 168);
  g.fillStyle = "rgba(56,189,248,0.8)";
  g.fillRect(206, 200, 100, 4);
  tex.needsUpdate = true;
  return tex;
}

const FONT = "'PingFang TC', 'Noto Sans TC', 'Helvetica Neue', sans-serif";

function drawScreen(c: HTMLCanvasElement, s: { charging: boolean; soc: number; t: number }) {
  const g = c.getContext("2d")!;
  const W = c.width, H = c.height;
  const accent = s.charging ? "#34d399" : "#38bdf8";
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#071226"); bg.addColorStop(1, "#02060e");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // 頂部狀態列
  g.textAlign = "left"; g.fillStyle = "#e2e8f0"; g.font = `700 26px ${FONT}`;
  g.fillText("CC · CHARGE", 30, 50);
  g.textAlign = "right"; g.fillStyle = "#64748b"; g.font = `500 22px ${FONT}`;
  g.fillText("HPC 350 kW", W - 30, 50);
  g.fillStyle = "#1e293b"; g.fillRect(30, 70, W - 60, 2);

  // 電量環
  const cx = W / 2, cy = 300, r = 150;
  g.lineCap = "round";
  g.lineWidth = 22; g.strokeStyle = "#10233f";
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  if (s.charging) {
    const end = -Math.PI / 2 + (Math.PI * 2 * s.soc) / 100;
    const arc = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
    arc.addColorStop(0, "#38bdf8"); arc.addColorStop(1, "#34d399");
    g.strokeStyle = arc; g.shadowColor = accent; g.shadowBlur = 24;
    g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, end); g.stroke();
    g.shadowBlur = 0;
  } else {
    const a = s.t * 1.8;
    g.strokeStyle = accent; g.shadowColor = accent; g.shadowBlur = 20;
    g.beginPath(); g.arc(cx, cy, r, a, a + 1.1); g.stroke();
    g.shadowBlur = 0;
  }
  g.textAlign = "center";
  g.fillStyle = "#f8fafc";
  if (s.charging) {
    g.font = `800 96px ${FONT}`; g.fillText(`${Math.floor(s.soc)}`, cx - 14, cy + 28);
    g.font = `600 40px ${FONT}`; g.fillStyle = "#94a3b8"; g.fillText("%", cx + 72, cy + 26);
    g.font = `500 24px ${FONT}`; g.fillText("電池電量", cx, cy + 74);
  } else {
    g.font = `700 40px ${FONT}`; g.fillText("請插槍", cx, cy - 4);
    g.font = `500 24px ${FONT}`; g.fillStyle = "#94a3b8"; g.fillText("或感應卡片啟動", cx, cy + 40);
  }

  // 數據卡
  const kw = s.charging ? Math.round(308 + Math.sin(s.t * 1.3) * 9) : 0;
  const mins = s.charging ? Math.max(1, Math.round((80 - Math.min(s.soc, 80)) / 3.4)) : 0;
  const cards = s.charging
    ? [["即時功率", `${kw}`, "kW"], ["預估完成", `${mins}`, "分"]]
    : [["最大輸出", "350", "kW"], ["電價", "11.5", "元/度"]];
  cards.forEach(([label, v, unit], i) => {
    const x = 30 + i * ((W - 72) / 2 + 12), y = 500, w = (W - 72) / 2;
    g.fillStyle = "#0b1a30"; roundRect(g, x, y, w, 120, 16); g.fill();
    g.textAlign = "left"; g.fillStyle = "#64748b"; g.font = `500 22px ${FONT}`; g.fillText(label, x + 20, y + 38);
    g.fillStyle = "#f1f5f9"; g.font = `800 48px ${FONT}`; g.fillText(v, x + 20, y + 96);
    const vw = g.measureText(v).width;
    g.fillStyle = accent; g.font = `600 22px ${FONT}`; g.fillText(unit, x + 28 + vw, y + 96);
  });

  // 底部流動能量條
  for (let i = 0; i < 16; i++) {
    const on = s.charging ? (i + Math.floor(s.t * 8)) % 16 < 6 : i % 4 === 0;
    g.fillStyle = on ? accent : "#10233f";
    g.fillRect(30 + i * ((W - 60) / 16), 660, (W - 60) / 16 - 6, 10);
  }
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
