"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import RelatedDocs from "./RelatedDocs";
import { EDGES, HEALTH_COLOR, MODULES, downstreamOf, jqlOf, moduleHealth, moduleName, type ModuleId } from "@/lib/data";
import { Panel, Ring, StatusPill } from "./ui";

// 模組健康地圖：每個節點綁定一條 JQL；點選節點會亮起所有下游受影響模組
export default function ModuleGraph() {
  const { tasks } = useStore();
  const [sel, setSel] = useState<ModuleId | null>("battery");
  const down = sel ? downstreamOf(sel) : new Set<ModuleId>();
  const pos = Object.fromEntries(MODULES.map((m) => [m.id, m])) as Record<ModuleId, (typeof MODULES)[number]>;
  const lit = (id: ModuleId) => !sel || id === sel || down.has(id);

  return (
    <Panel
      title="模組健康度 × 影響範圍"
      right={<span className="text-xs text-slate-500">點選模組 → 亮起受牽連的下游</span>}
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_260px]">
        <div className="relative h-[340px] rounded-xl bg-slate-950/60">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {EDGES.map(([a, b]) => {
              const on = sel && (a === sel || down.has(a)) && down.has(b);
              return (
                <line
                  key={a + b} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y}
                  stroke={on ? "#f87171" : "var(--color-slate-700)"} strokeWidth={on ? 0.6 : 0.3}
                  strokeDasharray={on ? "1.5 1" : undefined} vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: on ? 2 : 1, opacity: on ? 1 : 0.6 }}
                  className={on ? "cc-dash" : ""}
                />
              );
            })}
          </svg>
          {MODULES.map((m) => {
            const h = moduleHealth(tasks, m.id);
            const isSel = sel === m.id;
            const isDown = down.has(m.id);
            return (
              <button
                key={m.id}
                onClick={() => setSel(isSel ? null : m.id)}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-opacity"
                style={{ left: `${m.x}%`, top: `${m.y}%`, opacity: lit(m.id) ? 1 : 0.3 }}
                title={jqlOf(m.id)}
              >
                <span className={`rounded-full ${isSel ? "ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-950" : isDown ? "ring-2 ring-red-400/70 ring-offset-2 ring-offset-slate-950" : ""}`}>
                  <Ring pct={h.pct} size={38} stroke={4} color={HEALTH_COLOR[h.level]} pulse={h.level !== "ok"} />
                </span>
                <span className={`mt-1 whitespace-nowrap rounded px-1 text-xs ${isDown ? "bg-red-500/20 text-red-200" : "text-slate-300"}`}>{m.name}</span>
              </button>
            );
          })}
          <div className="absolute bottom-2 left-3 flex gap-3 text-xs text-slate-400">
            {(["ok", "warn", "risk"] as const).map((l) => (
              <span key={l} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: HEALTH_COLOR[l] }} />
                {{ ok: "正常", warn: "有逾期", risk: "有卡關（脈衝）" }[l]}
              </span>
            ))}
          </div>
        </div>

        <div className="text-xs">
          {sel ? (
            <>
              <div className="text-sm font-semibold text-white">{moduleName(sel)}</div>
              <code className="mt-1 block rounded bg-slate-950/70 px-2 py-1.5 font-mono text-xs text-sky-300">{jqlOf(sel)}</code>
              <div className="mt-3 font-medium text-slate-300">受影響下游（{down.size}）</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {down.size ? [...down].map((d) => (
                  <span key={d} className="rounded-full bg-red-400/10 px-2 py-0.5 text-red-200">{moduleName(d)}</span>
                )) : <span className="text-slate-500">無下游模組</span>}
              </div>
              <div className="mt-3 font-medium text-slate-300">查詢結果</div>
              <ul className="mt-1 space-y-1.5">
                {tasks.filter((t) => t.module === sel).map((t) => (
                  <li key={t.key} className="flex items-center gap-2">
                    <span className="font-mono text-slate-500">{t.key}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-200">{t.title}</span>
                    <StatusPill status={t.status} />
                  </li>
                ))}
              </ul>
              <div className="mt-4"><RelatedDocs module={sel} compact /></div>
            </>
          ) : (
            <p className="text-slate-500">選一個模組查看 JQL 查詢結果與影響範圍。Jira 的 Linked Issues 只有文字清單，這裡直接把整條下游鏈亮出來。</p>
          )}
        </div>
      </div>
    </Panel>
  );
}
