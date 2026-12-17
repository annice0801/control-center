"use client";

import { useStore } from "@/lib/store";
import RelatedDocs from "../RelatedDocs";
import { HEALTH_COLOR, downstreamOf, dueDate, fmtDate, jqlOf, moduleHealth, moduleName, type ModuleId } from "@/lib/data";
import { can, identityOf, PIRS, type IdentityId } from "@/lib/identity";
import { floatOf, type Delays, type Mitigation } from "@/lib/schedule";
import { Ring, StatusPill } from "../ui";
import McpAction from "./McpAction";

export default function ModuleInspector({ id, module, delays, mit, slip, onSelect }: {
  id: IdentityId; module: ModuleId | null; delays: Delays; mit: Mitigation[]; slip: number; onSelect: (m: ModuleId) => void;
}) {
  const { tasks } = useStore();
  const me = identityOf(id)!;

  if (!module) {
    return (
      <div className="p-5 text-xs leading-relaxed text-slate-400">
        <div className="mb-2 text-sm font-semibold text-slate-200">點選車上的任一模組節點</div>
        • 拖曳畫布可 360° 轉動車輛<br />
        • 節點顏色 / 脈衝 / 百分比環 = 綁定 JQL 的即時健康度<br />
        • 選中模組後，所有受牽連的下游模組會以紅色亮起<br />
        • 有異常時，可一鍵觸發 MCP 解決流程
      </div>
    );
  }

  const h = moduleHealth(tasks, module);
  const down = [...downstreamOf(module)];
  const ownOnly = me.scopes.includes("jira:read:own") && !me.scopes.includes("jira:read");
  const list = tasks.filter((t) => t.module === module && (!ownOnly || t.assignee === me.name));
  const pir = PIRS.filter((p) => p.module === module);
  const fl = floatOf(module, delays, mit);

  return (
    <div key={module} className="cc-fade-up space-y-4 p-4">
      <div className="flex items-center gap-3">
        <Ring pct={h.pct} size={58} stroke={6} color={HEALTH_COLOR[h.level]} pulse={h.level !== "ok"} textClass="text-white" />
        <div>
          <div className="text-xs text-slate-500">模組節點</div>
          <div className="text-lg font-semibold text-white">{moduleName(module)}</div>
          <div className="text-xs text-slate-400">卡關 {h.blocked} · 逾期 {h.overdue} · 浮時 {fl >= 60 ? "充足" : `${fl} 天`}</div>
        </div>
      </div>

      <code className="block rounded-lg bg-slate-950/70 px-2.5 py-2 font-mono text-xs text-sky-300">{jqlOf(module)}{ownOnly ? ` AND assignee = "${me.name}"` : ""}</code>

      <div>
        <div className="mb-1.5 text-xs font-medium text-slate-300">受牽連的下游模組（{down.length}）</div>
        <div className="flex flex-wrap gap-1.5">
          {down.length ? down.map((d) => (
            <button key={d} onClick={() => onSelect(d)} className="rounded-full bg-red-400/10 px-2 py-0.5 text-xs text-red-200 hover:bg-red-400/20">{moduleName(d)}</button>
          )) : <span className="text-xs text-slate-500">無</span>}
        </div>
      </div>

      {can(id, "mcp:actions") && <McpAction key={module} module={module} slip={slip} />}

      <div>
        <div className="mb-1.5 text-xs font-medium text-slate-300">JQL 查詢結果{ownOnly && <span className="ml-1 text-xs text-slate-500">（僅顯示我的）</span>}</div>
        <ul className="space-y-1.5">
          {list.map((t) => (
            <li key={t.key} className="flex items-center gap-2 text-xs">
              <span className="font-mono text-slate-500">{t.key}</span>
              <span className="min-w-0 flex-1 truncate text-slate-200">{t.title}</span>
              <span className="text-xs text-slate-500">{fmtDate(dueDate(t))}</span>
              <StatusPill status={t.status} />
            </li>
          ))}
          {!list.length && <li className="text-xs text-slate-500">沒有符合的任務</li>}
        </ul>
      </div>

      {id !== "external" && <RelatedDocs module={module} compact />}

      {can(id, "pir:read") && pir.length > 0 && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2.5 text-xs">
          {pir.map((p) => <div key={p.id}><span className="font-mono text-amber-300">{p.id}</span> <span className="text-slate-300">{p.title}</span></div>)}
        </div>
      )}
    </div>
  );
}
