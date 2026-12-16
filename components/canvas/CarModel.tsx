"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

/*
 * 程序化楔形超跑模型（雙座 + 鷗翼門 + 大尾翼；車頭朝 +x，長約 4.65、高約 1.13）
 * - 車身與座艙以「截面放樣（loft）」建成：每個 x 取一個超橢圓截面，沿縱向平滑變化
 * - 輪拱：把落在輪拱圓內、靠外側的頂點推到圓周上，再補深色內襯
 * - 鷗翼門以車頂中線為鉸鏈開啟，門內有座艙內裝；燈具、擴散器、多輻輪圈、紅色卡鉗
 */

type Key = [number, number];

// 單調三次插值（Fritsch–Carlson），讓輪廓平滑又不會過衝
function mono(keys: Key[]) {
  const n = keys.length;
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => k[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const sp = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);
type Section = { top: number; bot: number; hw: number; p: number; tumble: number; base?: number };
type Profile = { x0: number; x1: number; at: (x: number) => Section };

// 截面上的點：θ=0 指向 +z（右側），θ=π/2 指向上方
function point(s: Section, th: number, out = new THREE.Vector3(), x = 0) {
  const c = Math.cos(th), si = Math.sin(th);
  const yc = s.base ?? (s.top + s.bot) / 2;
  const up = s.top - yc, down = yc - s.bot;
  const y = si >= 0 ? yc + up * sp(si, s.p) : yc - down * sp(-si, s.p);
  const narrow = si >= 0 ? 1 - s.tumble * si * si : 1 - 0.07 * si * si;
  return out.set(x, y, s.hw * sp(c, s.p) * narrow);
}

// ---------- 楔形超跑車身（低矮車頭、高平尾、寬後輪拱） ----------
const bodyTop = mono([
  [-2.32, 0.62], [-2.26, 0.86], [-2.05, 0.95], [-1.6, 0.95], [-1.1, 0.9], [-0.4, 0.84], [0.4, 0.8],
  [0.9, 0.76], [1.4, 0.68], [1.9, 0.58], [2.18, 0.5], [2.32, 0.4],
]);
const bodyBot = mono([
  [-2.32, 0.42], [-2.2, 0.26], [-1.9, 0.16], [-1.5, 0.14], [1.6, 0.14], [2.0, 0.17], [2.22, 0.24], [2.32, 0.34],
]);
const bodyHw = mono([
  [-2.32, 0.72], [-2.22, 0.9], [-1.9, 0.99], [-1.4, 1.0], [-0.8, 0.95], [-0.1, 0.9], [0.6, 0.91],
  [1.4, 0.96], [1.9, 0.92], [2.18, 0.8], [2.32, 0.58],
]);
const BODY: Profile = {
  x0: -2.32, x1: 2.33,
  at: (x) => ({ top: bodyTop(x), bot: bodyBot(x), hw: bodyHw(x), p: 0.3, tumble: 0.16 }),
};

// ---------- 座艙罩：前移的楔形玻璃頂 ----------
const ghTop = mono([
  [-1.8, 0.88], [-1.4, 0.98], [-0.9, 1.08], [-0.35, 1.13], [0.1, 1.11], [0.45, 1.02], [0.75, 0.88], [0.98, 0.78],
]);
const ghHw = mono([[-1.8, 0.5], [-1.4, 0.7], [-0.6, 0.77], [0.3, 0.76], [0.75, 0.66], [0.98, 0.45]]);
const GREEN: Profile = {
  x0: -1.8, x1: 0.98,
  at: (x) => ({ top: ghTop(x), bot: 0.74, base: 0.78, hw: ghHw(x), p: 0.5, tumble: 0.36 }),
};

export const WHEELS: [number, number][] = [[1.42, 1], [1.42, -1], [-1.42, 1], [-1.42, -1]];
const WHEEL_Y = 0.38, WHEEL_Z = 0.84, ARCH_R = 0.47, WHEEL_SCALE = 1.06;

// 鷗翼門範圍（x 與截面角 θ），左右對稱
const DOOR = { x0: -0.72, x1: 0.82, body: [-0.3, 1.32] as [number, number], glass: [-0.8, 1.08] as [number, number] };
const HINGE_Y = 1.11;
const CABIN = { x0: -1.25, x1: 0.72 };

const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// 右側角度 θ；左側以 π-θ 鏡射
const sideAngle = (th: number) => [norm(th), norm(Math.PI - th)];
const inRange = (th: number, [a, b]: [number, number]) => sideAngle(th).some((t) => t >= a && t <= b);

function loft(pr: Profile, slices: number, ring: number, opts: { arches?: boolean; skip?: (x: number, th: number) => boolean } = {}) {
  const pos: number[] = [];
  const v = new THREE.Vector3();
  const xs: number[] = [];
  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
    xs.push(pr.x0 + (pr.x1 - pr.x0) * (0.55 * t + 0.45 * e));
  }
  const orig: number[] = [];
  for (const x of xs) {
    const s = pr.at(x);
    for (let j = 0; j < ring; j++) {
      point(s, (j / ring) * Math.PI * 2, v, x);
      orig.push(v.x, v.y, v.z);
      if (opts.arches && Math.abs(v.z) > 0.5) {
        for (const wx of [WHEELS[0][0], WHEELS[2][0]]) {
          const dx = v.x - wx, dy = v.y - WHEEL_Y, r = Math.hypot(dx, dy);
          if (r < ARCH_R) {
            if (dy >= 0) {
              const k = ARCH_R / Math.max(r, 1e-4);
              v.x = wx + dx * k; v.y = WHEEL_Y + dy * k;
            } else {
              // 輪心以下：水平推到拱緣，形成垂直的開口邊
              v.x = wx + Math.sign(dx || 1) * Math.sqrt(ARCH_R * ARCH_R - dy * dy);
            }
          }
        }
      }
      pos.push(v.x, v.y, v.z);
    }
  }
  const s0 = pr.at(xs[0]), s1 = pr.at(xs[xs.length - 1]);
  const tip0 = pos.length / 3; pos.push(xs[0] - 0.004, (s0.top + s0.bot) / 2, 0);
  const tip1 = tip0 + 1; pos.push(xs[xs.length - 1] + 0.004, (s1.top + s1.bot) / 2, 0);

  const idx: number[] = [];
  for (let i = 0; i < slices; i++) {
    const xm = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ring; j++) {
      if (opts.skip?.(xm, ((j + 0.5) / ring) * Math.PI * 2)) continue;
      const a = i * ring + j, b = (i + 1) * ring + j, c = (i + 1) * ring + ((j + 1) % ring), d = i * ring + ((j + 1) % ring);
      if (opts.arches) {
        // 輪拱下半部（輪心以下、靠外側）直接開口，避免車身包住輪胎
        const cx = (orig[a * 3] + orig[c * 3]) / 2, cy = (orig[a * 3 + 1] + orig[c * 3 + 1]) / 2, cz = Math.abs(orig[a * 3 + 2] + orig[c * 3 + 2]) / 2;
        if (cz > 0.5 && cy < WHEEL_Y + 0.02 && [WHEELS[0][0], WHEELS[2][0]].some((wx) => Math.hypot(cx - wx, cy - WHEEL_Y) < ARCH_R)) continue;
      }
      idx.push(a, b, d, b, c, d);
    }
  }
  const last = slices * ring;
  for (let j = 0; j < ring; j++) {
    idx.push(tip0, j, (j + 1) % ring);
    idx.push(tip1, last + ((j + 1) % ring), last + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 參數曲面上的一塊（門板、門窗）；side=-1 為左側鏡像
function patch(pr: Profile, x0: number, x1: number, [t0, t1]: [number, number], side: 1 | -1, nx = 40, nt = 28) {
  const pos: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    const s = pr.at(x);
    for (let j = 0; j <= nt; j++) {
      const th = t0 + ((t1 - t0) * j) / nt;
      point(s, side === 1 ? th : Math.PI - th, v, x);
      pos.push(v.x, v.y, v.z);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
    const a = i * (nt + 1) + j, b = a + nt + 1, c = b + 1, d = a + 1;
    if (side === 1) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function outline(pr: Profile, x0: number, x1: number, [t0, t1]: [number, number], side: 1 | -1) {
  const pts: THREE.Vector3[] = [];
  const at = (x: number, th: number) => surf(pr, x, side === 1 ? th : Math.PI - th, 0.003).p;
  for (let i = 0; i <= 16; i++) pts.push(at(x0 + ((x1 - x0) * i) / 16, t0));
  for (let i = 0; i <= 16; i++) pts.push(at(x1, t0 + ((t1 - t0) * i) / 16));
  for (let i = 0; i <= 16; i++) pts.push(at(x1 - ((x1 - x0) * i) / 16, t1));
  for (let i = 0; i <= 16; i++) pts.push(at(x0, t1 - ((t1 - t0) * i) / 16));
  return pts;
}

function surf(pr: Profile, x: number, th: number, lift = 0.004) {
  const s = pr.at(x);
  const p = point(s, th, new THREE.Vector3(), x);
  const e = 0.004;
  const px = point(pr.at(x + e), th, new THREE.Vector3(), x + e).sub(point(pr.at(x - e), th, new THREE.Vector3(), x - e));
  const pt = point(s, th + e, new THREE.Vector3(), x).sub(point(s, th - e, new THREE.Vector3(), x));
  const n = new THREE.Vector3().crossVectors(px, pt).normalize();
  return { p: p.addScaledVector(n, lift), n };
}

const mirrorZ = (pts: THREE.Vector3[]) => pts.map((p) => new THREE.Vector3(p.x, p.y, -p.z));

function strip(pr: Profile, from: [number, number], to: [number, number], n = 24, lift = 0.004) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(surf(pr, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, lift).p);
  }
  return pts;
}

const tube = (pts: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10, false);

// 雙色塗裝：上半銀白、下緣與車尾黑色。以物件座標在 shader 裡切分，分界線平滑俐落
function makePaint() {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0.75, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.9 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObjPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjPos = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObjPos;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float sill = 0.43 + max(0.0, -vObjPos.x - 1.0) * 0.32 + max(0.0, vObjPos.x - 1.85) * 0.25;
        float dark = max(1.0 - smoothstep(sill - 0.006, sill + 0.006, vObjPos.y), 1.0 - smoothstep(-2.205, -2.195, vObjPos.x));
        diffuseColor.rgb = mix(vec3(0.62, 0.65, 0.69), vec3(0.004, 0.005, 0.006), dark);`,
      );
  };
  return m;
}
const twoTone = (g: THREE.BufferGeometry) => g;

const INTERIOR = "#2a1a12";

function Paint({ color = "#0e1116" }: { color?: string }) {
  return <meshPhysicalMaterial color={color} metalness={0.55} roughness={0.22} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.5} />;
}
function Glass() {
  return <meshPhysicalMaterial color="#020305" metalness={0.8} roughness={0.0} clearcoat={1} envMapIntensity={3} transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />;
}

export type CarLights = { head: boolean; brake: boolean; turn: boolean };

export function Car({ doorsOpen = false, lights = { head: true, brake: false, turn: false }, beams = false }: {
  doorsOpen?: boolean; lights?: CarLights; beams?: boolean;
}) {
  const g = useMemo(() => {
    const inDoorX = (x: number) => x > DOOR.x0 && x < DOOR.x1;
    const body = twoTone(loft(BODY, 230, 120, {
      arches: true,
      skip: (x, th) =>
        (inDoorX(x) && inRange(th, DOOR.body)) ||
        (x > CABIN.x0 && x < CABIN.x1 && inRange(th, [DOOR.body[1], Math.PI / 2])),
    }));
    const glass = loft(GREEN, 120, 80, {
      skip: (x, th) => (inDoorX(x) && inRange(th, DOOR.glass)) || (x > CABIN.x0 - 0.1 && x < CABIN.x1 && Math.sin(th) < -0.1),
    });
    const doors = ([1, -1] as const).map((side) => ({
      side,
      panel: twoTone(patch(BODY, DOOR.x0, DOOR.x1, DOOR.body, side, 56, 40)),
      glass: patch(GREEN, DOOR.x0, DOOR.x1, DOOR.glass, side, 56, 30),
      seam: outline(BODY, DOOR.x0, DOOR.x1, DOOR.body, side),
      handle: surf(BODY, 0.5, side === 1 ? 0.55 : Math.PI - 0.55, 0.004),
    }));

    // 前：全寬 LED 燈條 + 兩側頭燈組；後：全寬尾燈 + 下方第二道燈條
    const ledFront = strip(BODY, [2.27, 0.62], [2.27, Math.PI - 0.62], 60, 0.01);
    const headR = strip(BODY, [2.22, 0.3], [1.95, 0.78], 24, 0.006);
    const markerR = strip(BODY, [2.12, 0.05], [2.0, 0.22], 8, 0.008);
    const tailTop = strip(BODY, [-2.28, 0.5], [-2.28, Math.PI - 0.5], 60, 0.012);
    const tailLow = strip(BODY, [-2.3, 0.12], [-2.3, Math.PI - 0.12], 60, 0.012);
    const intake = strip(BODY, [2.27, -0.45], [2.27, -Math.PI + 0.45], 40, 0.01);
    const ventR = strip(BODY, [-1.15, 0.05], [-0.85, 0.42], 16, 0.006);
    const trimR = strip(GREEN, [-1.72, 0.1], [DOOR.x0, 0.1], 24, 0.006);

    const liner = new THREE.CylinderGeometry(ARCH_R - 0.006, ARCH_R - 0.006, 0.46, 48, 1, true);
    liner.rotateX(Math.PI / 2);

    // 尾翼翼型
    const foil = new THREE.Shape();
    foil.moveTo(0.28, 0);
    foil.quadraticCurveTo(0.05, 0.075, -0.24, 0.02);
    foil.lineTo(-0.26, -0.005);
    foil.quadraticCurveTo(0.02, 0.02, 0.28, 0);
    const wing = new THREE.ExtrudeGeometry(foil, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3, curveSegments: 24 });
    wing.translate(0, 0, -1.0);

    return {
      body, glass, liner, doors, wing,
      led: { front: tube(ledFront, 0.008), headR: tube(headR, 0.018), headL: tube(mirrorZ(headR), 0.018),
        markR: tube(markerR, 0.02), markL: tube(mirrorZ(markerR), 0.02),
        tailTop: tube(tailTop, 0.012), tailLow: tube(tailLow, 0.01) },
      dark: [tube(intake, 0.045), tube(ventR, 0.035), tube(mirrorZ(ventR), 0.035)],
      trim: [trimR, mirrorZ(trimR)],
    };
  }, []);

  const paintMat = useMemo(() => makePaint(), []);

  // 動畫：鷗翼門開合、方向燈閃爍
  const doorRefs = useRef<(THREE.Group | null)[]>([]);
  const turnMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const cabinLight = useRef<THREE.PointLight>(null);
  useFrame(({ clock }, dt) => {
    const target = doorsOpen ? 1.2 : 0;
    doorRefs.current.forEach((grp, i) => {
      if (!grp) return;
      const want = (i === 0 ? -1 : 1) * target;
      grp.rotation.x += (want - grp.rotation.x) * Math.min(1, dt * 3);
    });
    const on = lights.turn && Math.floor(clock.elapsedTime * 2.6) % 2 === 0;
    turnMats.current.forEach((m) => { if (m) m.emissiveIntensity = on ? 9 : 0.05; });
    if (cabinLight.current) {
      const want = doorsOpen ? 2.2 : 0.5;
      cabinLight.current.intensity += (want - cabinLight.current.intensity) * Math.min(1, dt * 3);
    }
  });

  const tailI = lights.brake ? 14 : 4.5;
  return (
    <group>
      {/* 車身：外側雙色烤漆，內側為座艙內裝色 */}
      <mesh geometry={g.body} material={paintMat} castShadow receiveShadow />
      <mesh geometry={g.body}><meshStandardMaterial color={INTERIOR} roughness={0.9} side={THREE.BackSide} /></mesh>
      <mesh geometry={g.glass}><Glass /></mesh>

      <Interior />
      <pointLight ref={cabinLight} position={[-0.3, 0.75, 0]} color="#ff8a3d" intensity={0.5} distance={2.2} decay={1.6} />

      {/* 鷗翼門：鉸鏈在車頂中線 */}
      {g.doors.map((d, i) => (
        <group key={d.side} position={[0, HINGE_Y, 0]} ref={(el) => { doorRefs.current[i] = el; }}>
          <group position={[0, -HINGE_Y, 0]}>
            <mesh geometry={d.panel} material={paintMat} castShadow />
            <mesh geometry={d.panel}><meshStandardMaterial color="#3a2416" roughness={0.8} side={THREE.BackSide} /></mesh>
            <mesh geometry={d.glass}><Glass /></mesh>
            <Line points={d.seam} color="#2b323b" lineWidth={1.2} />
            <mesh position={d.handle.p} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.handle.n)}>
              <boxGeometry args={[0.22, 0.028, 0.01]} />
              <meshStandardMaterial color="#14181e" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        </group>
      ))}

      {/* 輪拱內襯 */}
      {WHEELS.map(([x, s]) => (
        <group key={`l${x}${s}`}>
          <mesh geometry={g.liner} position={[x, WHEEL_Y, s * 0.75]}>
            <meshStandardMaterial color="#050608" roughness={1} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[x, WHEEL_Y, s * 0.52]}>
            <circleGeometry args={[ARCH_R, 48]} />
            <meshStandardMaterial color="#050608" roughness={1} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* 底盤、前下擾流、後擴散器與尾管 */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[3.6, 0.03, 1.4]} />
        <meshStandardMaterial color="#0b0e13" roughness={0.9} />
      </mesh>
      <mesh position={[2.08, 0.15, 0]}>
        <boxGeometry args={[0.24, 0.015, 1.25]} />
        <meshPhysicalMaterial color="#0d1015" metalness={0.3} roughness={0.35} clearcoat={1} />
      </mesh>
      <group position={[-2.2, 0.24, 0]}>
        {[-0.5, -0.25, 0, 0.25, 0.5].map((z) => (
          <mesh key={`fin${z}`} position={[0, 0, z]} rotation-z={0.35}>
            <boxGeometry args={[0.32, 0.14, 0.012]} />
            <meshStandardMaterial color="#0d1015" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {[-0.36, -0.12, 0.12, 0.36].map((z) => (
          <mesh key={`ex${z}`} position={[-0.1, 0.05, z]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.045, 0.045, 0.12, 24, 1, true]} />
            <meshStandardMaterial color="#b8a27a" metalness={1} roughness={0.25} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* 大型尾翼 + 翼端紅色燈條 */}
      <group position={[-2.05, 1.22, 0]} rotation-z={-0.08}>
        <mesh geometry={g.wing} castShadow><Paint /></mesh>
        <mesh position={[-0.255, 0.0, 0]}>
          <boxGeometry args={[0.012, 0.012, 1.9]} />
          <meshStandardMaterial color="#fecaca" emissive="#ff2a2a" emissiveIntensity={tailI} toneMapped={false} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`ep${s}`} position={[0, -0.02, s * 1.0]}>
            <boxGeometry args={[0.6, 0.2, 0.015]} />
            <Paint />
          </mesh>
        ))}
        {[-0.45, 0.45].map((z) => (
          <mesh key={`st${z}`} position={[0.05, -0.2, z]} rotation-z={0.25}>
            <boxGeometry args={[0.16, 0.4, 0.025]} />
            <Paint />
          </mesh>
        ))}
      </group>

      {/* 前燈：全寬 LED 燈條、頭燈組；側邊琥珀色方向燈 */}
      <mesh geometry={g.led.front}>
        <meshStandardMaterial color="#e0f2fe" emissive="#cfe8ff" emissiveIntensity={lights.head ? 7 : 0.4} toneMapped={false} />
      </mesh>
      {[g.led.headR, g.led.headL].map((geo, i) => (
        <mesh key={`h${i}`} geometry={geo}>
          <meshStandardMaterial color="#dbeafe" emissive="#ffffff" emissiveIntensity={lights.head ? 4 : 0} toneMapped={false} metalness={0.6} roughness={0.1} />
        </mesh>
      ))}
      {[g.led.markR, g.led.markL].map((geo, i) => (
        <mesh key={`mk${i}`} geometry={geo}>
          <meshStandardMaterial ref={(m) => { turnMats.current[i] = m; }} color="#fbbf24" emissive="#ff9900" emissiveIntensity={0.05} toneMapped={false} />
        </mesh>
      ))}
      {/* 尾燈（踩煞車時增亮） */}
      {[g.led.tailTop, g.led.tailLow].map((geo, i) => (
        <mesh key={`t${i}`} geometry={geo}>
          <meshStandardMaterial color="#fecaca" emissive="#ff1f1f" emissiveIntensity={i === 0 ? tailI : tailI * 0.6} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[-2.6, 0.6, 0]} color="#ff2020" intensity={lights.brake ? 3 : 1} distance={3} decay={1.5} />
      {beams && lights.head && <HeadBeams />}

      {g.dark.map((geo, i) => (
        <mesh key={`v${i}`} geometry={geo}>
          <meshStandardMaterial color="#090b0e" roughness={0.6} />
        </mesh>
      ))}
      {g.trim.map((pts, i) => <Line key={`tr${i}`} points={pts} color="#0f1318" lineWidth={2} />)}

      {/* 後照鏡（攝影機式細桿） */}
      {[1, -1].map((s) => (
        <group key={`m${s}`} position={[0.9, 0.82, s * 0.8]}>
          <mesh position={[0, 0.02, s * 0.1]} scale={[0.09, 0.035, 0.07]} castShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <Paint />
          </mesh>
          <mesh position={[0, 0, s * 0.04]}>
            <boxGeometry args={[0.03, 0.015, 0.1]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        </group>
      ))}

      {WHEELS.map(([x, s]) => (
        <Wheel key={`w${x}${s}`} position={[x, WHEEL_Y, s * WHEEL_Z]} side={s} />
      ))}
    </group>
  );
}

// 頭燈真實投射光束（打在地面與牆面）
export function HeadBeams() {
  const targets = useMemo(() => [new THREE.Object3D(), new THREE.Object3D()], []);
  return (
    <>
      {[0.6, -0.6].map((z, i) => (
        <group key={z}>
          <primitive object={targets[i]} position={[7, 0, z * 2.2]} />
          <spotLight position={[2.25, 0.5, z]} target={targets[i]} color="#eaf4ff" intensity={7} angle={0.38} penumbra={0.7} distance={14} decay={1.4} />
        </group>
      ))}
    </>
  );
}

// ---------- 座艙內裝：橘棕皮革雙座、儀表板、方向盤、中控螢幕 ----------
function Interior() {
  const leather = <meshStandardMaterial color="#7a3414" roughness={0.6} />;
  return (
    <group>
      <mesh position={[-0.25, 0.17, 0]}>
        <boxGeometry args={[1.9, 0.02, 1.45]} />
        <meshStandardMaterial color="#1a120d" roughness={1} />
      </mesh>
      {[0.37, -0.37].map((z) => (
        <group key={z} position={[-0.55, 0, z]}>
          <RoundedBox args={[0.5, 0.12, 0.44]} radius={0.05} position={[0, 0.28, 0]}>{leather}</RoundedBox>
          <RoundedBox args={[0.12, 0.56, 0.44]} radius={0.05} position={[-0.27, 0.55, 0]} rotation-z={0.32}>{leather}</RoundedBox>
          <RoundedBox args={[0.1, 0.15, 0.26]} radius={0.04} position={[-0.38, 0.88, 0]} rotation-z={0.32}>{leather}</RoundedBox>
        </group>
      ))}
      <RoundedBox args={[0.3, 0.12, 1.5]} radius={0.05} position={[0.6, 0.62, 0]}>
        <meshStandardMaterial color="#17191d" roughness={0.6} />
      </RoundedBox>
      {/* 儀表板下緣橘色氛圍燈 */}
      <mesh position={[0.45, 0.56, 0]}>
        <boxGeometry args={[0.01, 0.01, 1.4]} />
        <meshStandardMaterial emissive="#ff7a1a" emissiveIntensity={6} toneMapped={false} />
      </mesh>
      <RoundedBox args={[0.9, 0.12, 0.2]} radius={0.04} position={[0.0, 0.32, 0]}>
        <meshStandardMaterial color="#17191d" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0.46, 0.76, 0]} rotation-y={-Math.PI / 2} rotation-x={-0.25}>
        <planeGeometry args={[0.34, 0.2]} />
        <meshStandardMaterial color="#0b1b34" emissive="#2563eb" emissiveIntensity={1.4} />
      </mesh>
      <group position={[0.32, 0.66, -0.37]} rotation-z={0.35}>
        <mesh rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.13, 0.018, 12, 40]} />
          <meshStandardMaterial color="#111" roughness={0.5} />
        </mesh>
        <mesh position={[0.08, 0, 0]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.02, 0.03, 0.16, 12]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>
    </group>
  );
}

// ---------- 輪胎與 6 輻輪圈 ----------
function Wheel({ position, side }: { position: [number, number, number]; side: number }) {
  const { tire, barrel } = useMemo(() => {
    const prof = [
      [0.25, -0.13], [0.31, -0.138], [0.345, -0.13], [0.36, -0.105], [0.365, -0.05], [0.365, 0.05],
      [0.36, 0.105], [0.345, 0.13], [0.31, 0.138], [0.25, 0.13],
    ].map(([r, h]) => new THREE.Vector2(r, h));
    return {
      tire: new THREE.LatheGeometry(prof, 72),
      barrel: new THREE.CylinderGeometry(0.252, 0.252, 0.24, 48, 1, true),
    };
  }, []);
  const o = side;
  return (
    <group position={position} rotation-x={Math.PI / 2} scale={WHEEL_SCALE}>
      <mesh geometry={tire} castShadow>
        <meshStandardMaterial color="#141619" roughness={0.88} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={barrel}>
        <meshStandardMaterial color="#15181c" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 0.025, 48]} />
        <meshStandardMaterial color="#7b818a" metalness={0.9} roughness={0.4} />
      </mesh>
      <mesh position={[0.12, o * 0.04, -0.11]} rotation-y={0.75}>
        <boxGeometry args={[0.09, 0.06, 0.15]} />
        <meshStandardMaterial color="#b91c1c" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* 輪圈外緣（亮面車削） */}
      <mesh position={[0, o * 0.11, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.248, 0.012, 12, 72]} />
        <meshStandardMaterial color="#d7dde3" metalness={1} roughness={0.15} />
      </mesh>
      {/* 6 輻：黑色輪輻 + 銀色車削稜線 */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i * Math.PI * 2) / 6;
        return (
          <group key={i} rotation-y={-a}>
            <mesh position={[0.13, o * 0.1, 0]}>
              <boxGeometry args={[0.24, 0.03, 0.05]} />
              <meshPhysicalMaterial color="#0c0e11" metalness={0.6} roughness={0.25} clearcoat={1} />
            </mesh>
            <mesh position={[0.13, o * 0.117, 0.018]}>
              <boxGeometry args={[0.22, 0.004, 0.008]} />
              <meshStandardMaterial color="#e5e7eb" metalness={1} roughness={0.12} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, o * 0.11, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.025, 32]} />
        <meshStandardMaterial color="#0c0e11" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}
