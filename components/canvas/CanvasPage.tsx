"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { MODULES, downstreamOf, moduleHealth, moduleName, type ModuleId } from "@/lib/data";
import { can, identityOf } from "@/lib/identity";
import { BASELINE, computeSchedule, type Delays, type Mitigation } from "@/lib/schedule";
import TopBar from "../TopBar";
import UnifiedWorkspace from "../UnifiedWorkspace";
import SsoLogin from "./SsoLogin";
import RolePanel from "./RolePanels";
import ModuleInspector from "./ModuleInspector";
import WhatIf from "./WhatIf";
import type { NodeView } from "./Topology3D";

const Topology3D = dynamic(() => import("./Topology3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-xs text-slate-500">載入 3D 畫布…</div>,
});

export default function CanvasPage() {
  const { identity } = useStore();
  return (
    <div className="flex h-screen flex-col bg-slate-950 text-white">
      <TopBar back={{ href: "/", label: "回到展間" }} />
      {identity ? <Workspace key={identity} /> : <SsoLogin />}
    </div>
  );
}

function Workspace() {
  const { identity, setIdentity, tasks } = useStore();
  const id = identity!;
  const me = identityOf(id)!;
  const [selected, setSelected] = useState<ModuleId | null>(id === "dev" ? "bms" : null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [delays, setDelays] = useState<Delays>({});
  const [mit, setMit] = useState<Mitigation[]>([]);
  const [whatIfOpen, setWhatIfOpen] = useState(id === "ceo" || id === "pm");
  const [releaseOpen, setReleaseOpen] = useState(false);

  const showWhatIf = can(id, "whatif");
  const sched = computeSchedule(delays, mit);
  const simActive = whatIfOpen && showWhatIf;
  const slipOf = (m: ModuleId) => (simActive ? sched.ef[m] - BASELINE.ef[m] : 0);
  const external = id === "external";

  const nodes: NodeView[] = external ? [] : MODULES.map((m) => {
    const h = moduleHealth(tasks, m.id);
    return {
      id: m.id, label: m.name, pct: h.pct, level: h.level,
      dim: me.focus ? !me.focus.includes(m.id) : false,
      slip: Math.max(0, slipOf(m.id)), critical: simActive && sched.critical.has(m.id),
    };
  });
  const down = selected ? downstreamOf(selected) : new Set<ModuleId>();

  return (
    <>
      {/* SSO 身分列 */}
      <div className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-4 py-2 text-xs">
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">SSO ✓</span>
        <span className="text-slate-200">{me.name}</span>
        <span className="text-slate-500">{me.title}</span>
        <div className="hidden flex-wrap gap-1 md:flex">
          {me.scopes.map((s) => <code key={s} className="rounded bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-400">{s}</code>)}
        </div>
        <button onClick={() => setIdentity(null)} className="ml-auto rounded-lg border border-white/10 px-2.5 py-1 text-slate-300 hover:bg-white/10">切換身分</button>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-r border-white/10 bg-slate-950 p-3 md:block">
          <RolePanel id={id} slip={sched.slip} onSelect={setSelected} onOpenRelease={() => setReleaseOpen(true)} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            <Topology3D
              nodes={nodes} selected={selected} downstream={down} criticalEdges={simActive ? sched.criticalEdges : undefined}
              onSelect={external ? () => {} : setSelected} autoRotate={autoRotate} onInteract={() => setAutoRotate(false)}
            />
            <div className="pointer-events-none absolute left-4 top-3">
              <div className="text-sm font-semibold">空間拓撲畫布 · EV-X1</div>
              <div className="text-[11px] text-slate-400">拖曳旋轉 · 滾輪縮放 · 點節點看影響範圍</div>
            </div>
            <div className="absolute right-3 top-3 flex gap-2">
              <button onClick={() => setAutoRotate((a) => !a)} className="rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-200 backdrop-blur hover:bg-slate-800">
                {autoRotate ? "⏸ 停止旋轉" : "⟳ 自動旋轉"}
              </button>
              {showWhatIf && (
                <button onClick={() => setWhatIfOpen((o) => !o)} className={`rounded-lg px-2.5 py-1 text-[11px] backdrop-blur ${whatIfOpen ? "bg-amber-500 text-slate-950" : "bg-slate-900/80 text-slate-200"}`}>
                  {whatIfOpen ? "收合沙盤" : "▲ What-If 沙盤"}
                </button>
              )}
            </div>
            {selected && !external && (
              <div className="pointer-events-none absolute bottom-3 left-4 rounded-lg bg-slate-950/70 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
                已選 <b className="text-sky-300">{moduleName(selected)}</b> → 亮起 {down.size} 個下游模組
              </div>
            )}
            {external && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-amber-500/15 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur">
                外部身分：內部模組節點與開發細節已隔離
              </div>
            )}
          </div>
          {simActive && (
            <div className="max-h-[48%] shrink-0 overflow-y-auto border-t border-white/10 bg-slate-900/95 p-4">
              <WhatIf
                delays={delays} setDelays={setDelays} mit={mit} setMit={setMit}
                readOnly={!can(id, "whatif:write")} selected={selected} onSelect={setSelected}
              />
            </div>
          )}
        </div>

        {!external && (
          <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-white/10 bg-slate-950 lg:block">
            <ModuleInspector
              id={id} module={selected} delays={delays} mit={mit}
              slip={selected ? Math.max(0, slipOf(selected)) : 0} onSelect={setSelected}
            />
          </aside>
        )}
      </div>

      {releaseOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4 backdrop-blur-sm sm:p-8" onClick={() => setReleaseOpen(false)}>
          <div className="cc-fade-up mx-auto max-w-[1400px] rounded-3xl border border-white/10 bg-slate-950 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center">
              <span className="text-xs text-slate-500">跨工具聚合工作台 · 以 {me.name} 身分檢視</span>
              <button onClick={() => setReleaseOpen(false)} className="ml-auto text-slate-400 hover:text-white">✕</button>
            </div>
            <UnifiedWorkspace by={me.name} canApprove={can(id, "release:approve")} />
          </div>
        </div>
      )}
    </>
  );
}
