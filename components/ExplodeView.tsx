"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { CHARGER_PARTS, HEALTH_COLOR, VEHICLE_PARTS, moduleHealth, partProgress, type Part } from "@/lib/data";
import TopBar from "./TopBar";
import PartDetail from "./PartDetail";
import { CHARGER_LAYERS, CHARGER_ORDER } from "./ChargerArt";
import { Ring } from "./ui";

// 參考圖中各零件的原始位置（x, y, w, h），用來還原上下排列的分解圖
const BOX: Record<string, [number, number, number, number]> = {
  p1: [135, 92, 375, 166], p2: [172, 236, 333, 152], p3: [168, 362, 337, 146],
  p4: [168, 472, 337, 140], p5: [182, 582, 323, 126], p6: [285, 708, 140, 100],
  p7: [148, 772, 362, 113], p8: [222, 876, 250, 119], p9: [148, 976, 364, 179],
};
const OX = -60, OY = 80, W = 580, H = 1085; // 舞台座標範圍

export default function ExplodeView({ kind }: { kind: "vehicle" | "charger" }) {
  const parts = kind === "vehicle" ? VEHICLE_PARTS : CHARGER_PARTS;
  const { tasks } = useStore();
  const [exploded, setExploded] = useState(false);
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(true);

  // 進場：先顯示組裝狀態，再拆開
  useEffect(() => {
    const t = setTimeout(() => setExploded(true), 700);
    return () => clearTimeout(t);
  }, []);

  // 依序巡覽每個零件
  useEffect(() => {
    if (!auto || !exploded) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % parts.length), 4500);
    return () => clearTimeout(t);
  }, [auto, exploded, idx, parts.length]);

  const go = (i: number) => { setIdx((i + parts.length) % parts.length); setAuto(false); };
  const health = (p: Part) => moduleHealth(tasks, p.module).level;

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-white">
      <TopBar back={{ href: "/", label: "回到展間" }} />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 舞台 */}
        <div className="relative min-h-[60vh] flex-1 overflow-hidden cc-stage-bg">
          <div className="absolute left-5 top-4 z-10 text-slate-800">
            <h1 className="text-lg font-semibold">{kind === "vehicle" ? "EV-X1 整車縱向分解圖" : "CC-Charge 120kW 充電樁分解圖"}</h1>
            <p className="text-xs text-slate-500">點擊零件查看時程；自動依序巡覽每個零件</p>
          </div>
          <div className="absolute right-4 top-4 z-10 flex gap-2">
            <button onClick={() => setExploded((e) => !e)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-white hover:bg-slate-700">
              {exploded ? "組裝" : "拆解"}
            </button>
            <button onClick={() => setAuto((a) => !a)} className={`rounded-lg px-3 py-1.5 text-xs ${auto ? "bg-sky-500 text-white" : "bg-white/70 text-slate-700"}`}>
              {auto ? "⏸ 暫停巡覽" : "▶ 自動巡覽"}
            </button>
          </div>

          {kind === "vehicle" ? (
            <div className="absolute inset-0 flex items-center justify-center pb-2 pt-16">
              {/* 容器本身也鋪同一個（固定於視窗的）漸層，darken 混色才有底可混，白底會完全消失 */}
              <div className="cc-stage-bg relative h-full max-w-full" style={{ aspectRatio: `${W} / ${H}`, containerType: "size" }}>
                {parts.map((p, i) => {
                  const [x, y, w, h] = BOX[p.id];
                  const cy = y + h / 2, cx = x + w / 2;
                  // 組裝狀態：全部收到舞台中央，只露出車身外覆蓋件
                  const dx = exploded ? 0 : 320 - cx;
                  const dy = exploded ? 0 : 600 - cy;
                  const active = i === idx;
                  const lvl = health(p);
                  return (
                    <div key={p.id}>
                      <button
                        onClick={() => go(i)}
                        className="absolute transition-all duration-1000 ease-out"
                        style={{
                          left: `${((x - OX) / W) * 100}%`, top: `${((y - OY) / H) * 100}%`, width: `${(w / W) * 100}%`,
                          transform: `translate(${(dx / W) * 100}cqw, ${(dy / H) * 100}cqh) scale(1)`,
                          transitionDelay: exploded ? `${(parts.length - i) * 70}ms` : "0ms",
                          opacity: exploded ? (active ? 1 : 0.4) : i === 0 ? 1 : 0,
                          filter: active && exploded ? "drop-shadow(0 0 0 transparent)" : undefined,
                          zIndex: exploded ? (active ? 20 : 10 - i) : 20 - i,
                          mixBlendMode: "darken",
                        }}
                      >
                        <img src={p.img} alt={p.name} className="w-full" draggable={false} />
                      </button>
                      {/* 左側標籤 */}
                      <button
                        onClick={() => go(i)}
                        className="absolute flex -translate-y-1/2 items-center gap-1.5 text-left transition-all duration-700"
                        style={{ left: "0%", top: `${((cy - OY) / H) * 100}%`, opacity: exploded ? 1 : 0, transitionDelay: exploded ? `${700 + i * 60}ms` : "0ms" }}
                      >
                        <Ring pct={partProgress(p)} size={30} stroke={3} color={HEALTH_COLOR[lvl]} pulse={lvl === "risk"} textClass="text-slate-700" />
                        <span className={`text-[11px] leading-tight ${active ? "font-semibold text-slate-900" : "text-slate-600"}`}>
                          {i + 1}. {p.name}
                          <span className="block text-[9px] text-slate-500">（{p.sub}）</span>
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 pt-16">
              <div className="relative mx-auto h-full w-full max-w-5xl" style={{ containerType: "size" }}>
                {CHARGER_ORDER.map((id) => {
                  const i = parts.findIndex((p) => p.id === id);
                  const p = parts[i];
                  const active = i === idx;
                  const lvl = health(p);
                  const dx = exploded ? (i - 3.5) * 11.5 : 0;
                  const dy = exploded ? (i % 2 ? 4 : -2) : 0;
                  return (
                    <button
                      key={id} onClick={() => go(i)}
                      className="absolute transition-all duration-1000 ease-out"
                      style={{
                        left: "50%", top: "4%", height: "78%", aspectRatio: "1 / 2",
                        transform: `translateX(-50%) translate(${dx}cqw, ${dy}cqh) scale(${exploded ? (active ? 0.82 : 0.74) : 1})`,
                        transitionDelay: exploded ? `${i * 80}ms` : "0ms",
                        opacity: exploded && !active ? 0.5 : 1,
                        zIndex: active && exploded ? 30 : CHARGER_ORDER.indexOf(id),
                        pointerEvents: exploded ? "auto" : "none",
                      }}
                    >
                      <svg viewBox="0 0 200 400" className="h-full w-full overflow-visible">
                        <ChargerDefs />
                        {CHARGER_LAYERS[id]}
                      </svg>
                      <span
                        className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap transition-opacity duration-500"
                        style={{ top: "100%", opacity: exploded ? 1 : 0 }}
                      >
                        <Ring pct={partProgress(p)} size={34} stroke={3} color={HEALTH_COLOR[lvl]} pulse={lvl === "risk"} textClass="text-slate-700" />
                        <span className={`text-sm ${active ? "font-semibold text-slate-900" : "text-slate-600"}`}>{i + 1}. {p.name}</span>
                      </span>
                    </button>
                  );
                })}
                {!exploded && (
                  <button onClick={() => setExploded(true)} className="absolute inset-0" aria-label="拆解" />
                )}
              </div>
            </div>
          )}

          {/* 底部步驟點 */}
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {parts.map((p, i) => (
              <button key={p.id} onClick={() => go(i)} aria-label={p.name}
                className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-sky-500" : "w-1.5 bg-slate-400"}`} />
            ))}
          </div>
        </div>

        {/* 詳細面板 */}
        <aside className="w-full border-l border-white/10 bg-slate-900 lg:w-[400px]">
          <PartDetail part={parts[idx]} index={idx} total={parts.length} onPrev={() => go(idx - 1)} onNext={() => go(idx + 1)} />
        </aside>
      </div>
    </div>
  );
}

function ChargerDefs() {
  return (
    <defs>
      <linearGradient id="cg-shell" x1="0" x2="1">
        <stop offset="0" stopColor="#cbd5e1" /><stop offset="0.45" stopColor="#f1f5f9" /><stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="cg-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1e293b" /><stop offset="1" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="cg-base" x1="0" x2="1">
        <stop offset="0" stopColor="#334155" /><stop offset="0.5" stopColor="#64748b" /><stop offset="1" stopColor="#334155" />
      </linearGradient>
      <filter id="cg-glow"><feGaussianBlur stdDeviation="2.5" /></filter>
    </defs>
  );
}
