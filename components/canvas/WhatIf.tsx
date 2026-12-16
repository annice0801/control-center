"use client";

import { useRef, useState } from "react";
import { EDGES, MODULES, moduleName, type ModuleId } from "@/lib/data";
import {
  BASELINE, MITIGATIONS, TARGET_SOP, computeSchedule, rovoAdvice, type Delays, type Mitigation,
} from "@/lib/schedule";

const MAX = 150;
const ORDER = [...MODULES].sort((a, b) => BASELINE.ef[a.id] - BASELINE.ef[b.id]).map((m) => m.id);

export default function WhatIf({
  delays, setDelays, mit, setMit, readOnly, selected, onSelect,
}: {
  delays: Delays; setDelays: (d: Delays) => void; mit: Mitigation[]; setMit: (m: Mitigation[]) => void;
  readOnly: boolean; selected: ModuleId | null; onSelect: (m: ModuleId) => void;
}) {
  const sched = computeSchedule(delays, mit);
  const trackRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<ModuleId | null>(null);
  const [rovo, setRovo] = useState<"idle" | "loading" | "done">("idle");
  const advice = rovoAdvice(delays, mit);

  const startOf = (m: ModuleId) =>
    Math.max(0, ...EDGES.filter(([, b]) => b === m).map(([a]) => sched.ef[a]));
  const pct = (d: number) => `${(Math.min(d, MAX) / MAX) * 100}%`;

  function onMove(e: React.PointerEvent) {
    if (!drag || !trackRef.current) return;
    const r = trackRef.current.getBoundingClientRect();
    const day = ((e.clientX - r.left) / r.width) * MAX;
    const without = sched.ef[drag] - (delays[drag] ?? 0);
    const d = Math.max(0, Math.min(40, Math.round(day - without)));
    if (d !== (delays[drag] ?? 0)) setDelays({ ...delays, [drag]: d });
  }

  function callRovo() {
    setRovo("loading");
    setTimeout(() => setRovo("done"), 900);
  }

  const chain = ORDER.filter((m) => sched.critical.has(m)).map(moduleName).join(" → ");
  const keepColor = sched.keep >= 95 ? "text-emerald-300" : sched.keep >= 80 ? "text-amber-300" : "text-red-300";

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      {/* 甘特沙盤 */}
      <div onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} className={drag ? "cursor-ew-resize select-none" : ""}>
        <div className="mb-2 flex items-center gap-3 text-xs">
          <span className="font-semibold text-slate-200">互動式沙盤（What-If）</span>
          <span className="text-slate-500">{readOnly ? "唯讀：你的 token 只有 whatif:read" : "拖曳任一模組右端的把手，改變預計完成日"}</span>
          <button onClick={() => { setDelays({}); setMit([]); setRovo("idle"); }} className="ml-auto rounded-lg border border-white/10 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10">重設</button>
        </div>
        <div className="flex">
          <div className="w-28 shrink-0 space-y-[3px] pt-4 text-[11px]">
            {ORDER.map((m) => (
              <button key={m} onClick={() => onSelect(m)}
                className={`block h-[17px] w-full truncate text-left ${selected === m ? "text-sky-300" : sched.critical.has(m) ? "text-amber-200" : "text-slate-400"}`}>
                {moduleName(m)}
              </button>
            ))}
          </div>
          <div ref={trackRef} className="relative flex-1 space-y-[3px] pt-4">
            {[0, 30, 60, 90, 120, 150].map((d) => (
              <span key={d} className="absolute top-0 -translate-x-1/2 text-[9px] text-slate-600" style={{ left: pct(d) }}>{d}天</span>
            ))}
            <div className="absolute bottom-0 top-4 w-px bg-slate-400/50" style={{ left: pct(TARGET_SOP) }} title="承諾 SOP" />
            <div className="absolute bottom-0 top-4 w-px bg-amber-400" style={{ left: pct(sched.sop) }} />
            {ORDER.map((m) => {
              const s = startOf(m), e = sched.ef[m], base = BASELINE.ef[m];
              const crit = sched.critical.has(m);
              const delayed = (delays[m] ?? 0) > 0;
              return (
                <div key={m} className="relative h-[17px] rounded bg-white/[0.03]">
                  <div className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-slate-400" style={{ left: pct(base) }} title="基準完成日" />
                  <div
                    className={`absolute inset-y-[3px] rounded-sm transition-[left,width] duration-200 ${crit ? "bg-amber-400/80" : "bg-sky-500/50"} ${selected === m ? "ring-1 ring-white" : ""}`}
                    style={{ left: pct(s), width: `calc(${pct(e)} - ${pct(s)})` }}
                  />
                  {e > base && <div className="absolute inset-y-[5px] rounded-sm bg-red-500/70" style={{ left: pct(base), width: `calc(${pct(e)} - ${pct(base)})` }} />}
                  {!readOnly && m !== "sop" && m !== "integration" && (
                    <button
                      aria-label={`拖曳調整 ${moduleName(m)} 完成日`}
                      onPointerDown={(ev) => { ev.preventDefault(); setDrag(m); onSelect(m); }}
                      className={`absolute top-1/2 z-10 h-4 w-2.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-sm border ${delayed ? "border-red-200 bg-red-400" : "border-white/60 bg-slate-200"} hover:scale-125`}
                      style={{ left: pct(e) }}
                    />
                  )}
                  {delayed && <span className="absolute top-1/2 -translate-y-1/2 pl-2 text-[10px] text-red-300" style={{ left: pct(e) }}>+{delays[m]}</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex gap-4 text-[10px] text-slate-500">
          <span><i className="mr-1 inline-block h-2 w-3 rounded-sm bg-amber-400/80" />關鍵路徑</span>
          <span><i className="mr-1 inline-block h-2 w-3 rounded-sm bg-red-500/70" />延後</span>
          <span><i className="mr-1 inline-block h-2 w-px bg-slate-300" />基準 / 承諾 SOP</span>
          <span><i className="mr-1 inline-block h-2 w-px bg-amber-400" />推算 SOP</span>
        </div>
      </div>

      {/* 即時重算結果 + Rovo MCP */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <Kpi label="推算 SOP" value={`第 ${sched.sop} 天`} />
          <Kpi label="延後" value={`${sched.slip} 天`} tone={sched.slip ? "text-red-300" : "text-emerald-300"} />
          <Kpi label="上市窗口保住率" value={`${sched.keep}%`} tone={keepColor} />
        </div>
        <div className="rounded-xl bg-slate-950/60 p-2.5 text-[11px]">
          <div className="mb-1 text-slate-500">關鍵路徑（即時重算）</div>
          <div className="text-amber-200">{chain}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(MITIGATIONS) as Mitigation[]).map((m) => (
            <label key={m} className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] ${mit.includes(m) ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-200" : "border-white/10 text-slate-400"}`}>
              <input type="checkbox" disabled={readOnly} checked={mit.includes(m)} onChange={() => setMit(mit.includes(m) ? mit.filter((x) => x !== m) : [...mit, m])} className="accent-emerald-500" />
              {MITIGATIONS[m].title}
            </label>
          ))}
        </div>

        <div className="rounded-xl border border-violet-400/30 bg-violet-500/5 p-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-violet-300">✦ Rovo MCP 調度建議</span>
            <button onClick={callRovo} disabled={rovo === "loading"} className="ml-auto rounded-lg bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-violet-400 disabled:opacity-60">
              {rovo === "loading" ? "呼叫中…" : rovo === "done" ? "重新詢問" : "呼叫 Rovo MCP"}
            </button>
          </div>
          {rovo === "loading" && (
            <ul className="mt-2 space-y-0.5 font-mono text-[10px] text-slate-500">
              <li>→ jira.search(&quot;project = CC AND duedate &lt;= SOP&quot;)</li>
              <li>→ confluence.get_page(&quot;EV-X1 量產計畫&quot;)</li>
              <li>→ gitlab.list_merge_requests(state=opened)</li>
              <li>→ schedule.simulate(delays, mitigations)</li>
            </ul>
          )}
          {rovo === "done" && (
            <div className="cc-fade-up mt-2 space-y-2 text-xs">
              <p className="leading-relaxed text-slate-200">{advice.headline}</p>
              {advice.options.map((o) => (
                <div key={o.id} className="flex items-center gap-2 rounded-lg bg-slate-950/60 p-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-200">{o.title}</div>
                    <div className="text-[10px] text-slate-500">{o.detail}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-300">{o.result.keep}%</span>
                  {!readOnly && (
                    <button onClick={() => setMit([...mit, o.id])} className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200 hover:bg-emerald-500/30">套用</button>
                  )}
                </div>
              ))}
              <p className="text-[10px] text-slate-500">依目前沙盤即時重算 · 來源：Jira、Confluence、GitLab</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-white/[0.04] p-2">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className={`text-base font-semibold tabular-nums ${tone}`}>{value}</div>
    </div>
  );
}
