"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  CHARGER_PARTS, ROLES, VEHICLE_PARTS, isOverdue, isThisWeek, partProgress, statusOf,
} from "@/lib/data";
import TopBar from "./TopBar";
import { ChargerSvg } from "./ChargerArt";
import { Ring } from "./ui";
import dynamic from "next/dynamic";

const ShowroomCar3D = dynamic(() => import("./ShowroomCar3D"), { ssr: false });

const avg = (ns: number[]) => Math.round(ns.reduce((a, b) => a + b, 0) / ns.length);

export default function Scene() {
  const { tasks, approved } = useStore();
  const [hudOpen, setHudOpen] = useState(true);
  const vehiclePct = avg(VEHICLE_PARTS.map(partProgress));
  const chargerPct = avg(CHARGER_PARTS.map(partProgress));
  const overall = Math.round((tasks.reduce((s, t) => s + statusOf(t.status).weight, 0) / tasks.length) * 100);
  const dueOpen = tasks.filter((t) => isThisWeek(t) && t.status !== "done").length;
  const blocked = tasks.filter((t) => t.status === "blocked").length;
  const overdue = tasks.filter(isOverdue).length;
  const sw = tasks.filter((t) => ["GitLab", "GitHub"].includes(t.source));
  const inReview = sw.filter((t) => t.status === "review").length;

  return (
    <div className="relative h-screen overflow-hidden bg-[#9eabb8] text-white">
      {/* 背景：3D 展間（依展間照片重建，車身反光與展間燈光一致） */}
      <ShowroomCar3D />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(10,14,22,0.35)_100%)]" />

      <div className="absolute inset-x-0 top-0 z-30">
        <TopBar transparent />
      </div>

      {/* 舞台：固定比例 190:100，所有熱點以百分比定位 */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [&_a]:pointer-events-auto"
        style={{ width: "calc(var(--u) * 190)", height: "calc(var(--u) * 100)", ["--u" as string]: "min(1vh, calc(1vw / 1.9))" }}
      >
        {/* 車子標籤（3D 車在背景畫布中，可拖曳旋轉） */}
        <Link href="/explode/vehicle" className="group absolute" style={{ left: "50%", top: "8%" }} aria-label="查看整車分解圖">
          <Label x="0" y="0" title="整車分解圖" sub={`9 大零件 · 整體 ${vehiclePct}%`} pct={vehiclePct} />
        </Link>
        <span className="absolute bottom-[3%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/50 px-3 py-1 text-[11px] text-slate-100 backdrop-blur">
          ⟲ 拖曳旋轉 360° · 滾輪縮放 · 點車身看分解圖
        </span>

        {/* 充電樁熱點 */}
        <Link
          href="/explode/charger" aria-label="查看充電樁分解圖"
          className="group absolute"
          style={{ left: "77%", top: "31%", width: "10.5%", height: "44%" }}
        >
          <ChargerSvg className="h-full w-full drop-shadow-[0_20px_25px_rgba(0,0,0,0.45)] transition duration-500 group-hover:drop-shadow-[0_0_30px_rgba(56,189,248,0.55)]" />
          <Hotspot x="50%" y="25%" />
          <Label x="50%" y="-10%" title="充電樁分解圖" sub={`8 個模組 · ${chargerPct}%`} pct={chargerPct} />
        </Link>

        {/* 軟體工程站 */}
        <Link
          href="/role/sw" aria-label="進入軟體工程師工作站"
          className="group absolute"
          style={{ left: "8%", top: "52%", width: "12%", height: "32%" }}
        >
          <SoftwareStation review={inReview} blocked={sw.filter((t) => t.status === "blocked").length} />
          <Hotspot x="50%" y="20%" />
          <Label x="50%" y="-17%" title="軟體工程站" sub={`MR 審查中 ${inReview} · CI 自動流轉`} />
        </Link>
      </div>

      {/* 左上 HUD */}
      <div className="absolute left-4 top-20 z-20 hidden w-64 rounded-2xl border border-white/15 bg-slate-950/45 p-3.5 backdrop-blur-md sm:block">
        <div className="flex items-center gap-3">
          <Ring pct={overall} size={hudOpen ? 56 : 40} stroke={5} color="#38bdf8" />
          <div className="flex-1">
            <div className="text-xs text-slate-400">專案整體健康度</div>
            <div className="text-sm font-semibold">EV-X1 量產計畫</div>
          </div>
          <button
            onClick={() => setHudOpen(!hudOpen)} aria-label={hudOpen ? "收合面板" : "展開面板"}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-base text-slate-200 hover:bg-white/20"
          >
            {hudOpen ? "▴" : "▾"}
          </button>
        </div>
        {hudOpen && <>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label="本週到期" value={dueOpen} />
          <Stat label="已逾期" value={overdue} tone="text-amber-300" />
          <Stat label="卡關" value={blocked} tone="text-red-300" />
        </dl>
        <Link href="/canvas" className="mt-4 flex items-center justify-between rounded-xl bg-gradient-to-r from-sky-500/30 to-indigo-500/30 px-3 py-2 text-xs hover:from-sky-500/40 hover:to-indigo-500/40">
          <span>◈ 空間拓撲畫布</span><span>3D · What-If →</span>
        </Link>
        <Link href="/release" className="mt-2 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
          <span>發版 v2.4.0</span>
          <span className={approved ? "text-emerald-300" : "text-amber-300"}>{approved ? "已核准 ✓" : "待核准 →"}</span>
        </Link>
        </>}
      </div>

      {/* 下方職位 Dock */}
      <nav className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/55 p-1.5 backdrop-blur-md">
          <Link href="/canvas" className="flex min-w-[76px] flex-col items-center gap-1 rounded-xl bg-sky-500/15 px-2.5 py-2 text-center transition hover:bg-sky-500/25">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600 text-sm">◈</span>
            <span className="whitespace-nowrap text-[11px] text-sky-100">拓撲畫布</span>
          </Link>
          <Link href="/vendors" className="flex min-w-[76px] flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-center transition hover:bg-white/10">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/80 to-red-600/80 text-sm">🏭</span>
            <span className="whitespace-nowrap text-[11px] text-slate-200">外部廠商</span>
          </Link>
          {ROLES.map((r) => (
            <Link
              key={r.id} href={r.id === "release" ? "/release" : `/role/${r.id}`}
              className="flex min-w-[76px] flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-center transition hover:bg-white/10"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-slate-600/80 to-slate-800/80 text-sm">{r.icon}</span>
              <span className="whitespace-nowrap text-[11px] text-slate-200">{r.title}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Stat({ label, value, tone = "text-white" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-lg bg-white/5 py-2">
      <dd className={`text-lg font-semibold tabular-nums ${tone}`}>{value}</dd>
      <dt className="text-[10px] text-slate-400">{label}</dt>
    </div>
  );
}

function Hotspot({ x, y }: { x: string; y: string }) {
  return (
    <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
      <span className="cc-pulse-ring absolute -inset-3 rounded-full border-2 border-sky-300/80" />
      <span className="block h-3.5 w-3.5 rounded-full border-2 border-white bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,1)]" />
    </span>
  );
}

function Label({ x, y, title, sub, pct, align = "center" }: { x: string; y: string; title: string; sub: string; pct?: number; align?: "center" | "left" }) {
  return (
    <span
      className={`pointer-events-none absolute flex ${align === "center" ? "-translate-x-1/2" : ""} items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-slate-950/55 px-3 py-1.5 backdrop-blur-md transition group-hover:border-sky-300/60`}
      style={{ left: x, top: y }}
    >
      {pct !== undefined && <Ring pct={pct} size={30} stroke={3} color="#38bdf8" />}
      <span className="text-left">
        <span className="block text-xs font-semibold text-white">{title} →</span>
        <span className="block text-[10px] text-slate-300">{sub}</span>
      </span>
    </span>
  );
}

function SoftwareStation({ review, blocked }: { review: number; blocked: number }) {
  const lines = [
    ["#c084fc", 40], ["#7dd3fc", 70], ["#94a3b8", 55], ["#4ade80", 35], ["#7dd3fc", 62], ["#fbbf24", 48], ["#94a3b8", 30],
  ] as const;
  return (
    <div className="relative h-full w-full">
      {/* 全息螢幕 */}
      <div className="absolute inset-x-0 top-0 h-[62%] rounded-lg border border-sky-300/50 bg-sky-400/10 p-[8%] shadow-[0_0_40px_rgba(56,189,248,0.35)] backdrop-blur-sm transition group-hover:bg-sky-400/20">
        <div className="mb-[6%] flex gap-1">
          {["#ef4444", "#f59e0b", "#22c55e"].map((c) => <span key={c} className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />)}
        </div>
        {lines.map(([c, w], i) => (
          <div key={i} className="mb-[5%] h-[5%] rounded-full opacity-80" style={{ width: `${w}%`, background: c, marginLeft: i % 3 === 1 ? "12%" : 0 }} />
        ))}
        <div className="absolute bottom-[6%] left-[8%] right-[8%] flex justify-between font-mono text-[9px] text-sky-200">
          <span>MR {review}</span>
          <span className={blocked ? "text-red-300" : ""}>CI {blocked ? "✕" : "✓"}</span>
        </div>
      </div>
      {/* 支架與底座 */}
      <div className="absolute left-1/2 top-[62%] h-[30%] w-[6%] -translate-x-1/2 bg-gradient-to-b from-slate-300/70 to-slate-500/70" />
      <div className="absolute bottom-0 left-1/2 h-[8%] w-[55%] -translate-x-1/2 rounded-[50%] bg-gradient-to-b from-slate-300/80 to-slate-600/80 shadow-[0_0_25px_rgba(56,189,248,0.5)]" />
    </div>
  );
}
