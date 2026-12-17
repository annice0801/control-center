"use client";

import { useState } from "react";
import { useStore, gitEventsFor, gitEventLabel } from "@/lib/store";
import { STATUSES, dueDate, fmtDate, isOverdue, type StatusId, type Task } from "@/lib/data";
import { Panel, ToolTag } from "./ui";
import Icon from "./Icon";

// ---------- 自動化狀態流轉規則 ----------
export function AutomationPanel() {
  const { rules, toggleRule } = useStore();
  return (
    <Panel title="Jira Automation 自動化狀態流轉" right={<span className="text-xs text-slate-500">RD 不用手動改卡片</span>}>
      <ul className="space-y-2">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
            <div className="min-w-0 flex-1 text-xs">
              <div className="flex items-center gap-2"><ToolTag tool={r.tool} /><span className="text-slate-400">當</span><span className="text-slate-100">{r.when}</span></div>
              <div className="mt-1 text-slate-400">→ {r.then}</div>
            </div>
            <button
              role="switch" aria-checked={r.enabled} onClick={() => toggleRule(r.id)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${r.enabled ? "bg-emerald-500" : "bg-slate-600"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${r.enabled ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ---------- 看板（7 個細分狀態） ----------
export function Kanban({ tasks, by }: { tasks: Task[]; by: string }) {
  const { simulate, moveTask, flags, comments, openCard } = useStore();
  const [open, setOpen] = useState<string | null>(null);

  return (
    <Panel
      title="Jira 看板（GitLab / GitHub 同步）"
      right={<span className="text-xs text-slate-500">點卡片 → 留言 / 標記阻塞旗標；可模擬 Git 事件</span>}
    >
      <div className="grid auto-cols-[minmax(170px,1fr)] grid-flow-col gap-2 overflow-x-auto pb-2">
        {STATUSES.map((s) => {
          const col = tasks.filter((t) => t.status === s.id);
          return (
            <div key={s.id} className="flex min-h-[260px] flex-col rounded-xl bg-slate-950/50 p-2">
              <div className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold" style={{ color: s.color }}>
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label}<span className="font-normal text-slate-500">{s.zh}</span>
                <span className="ml-auto text-slate-500">{col.length}</span>
              </div>
              <div className="space-y-2">
                {col.map((t) => (
                  <div key={t.key + t.status} className={`cc-fade-up rounded-lg border p-2 text-xs ${flags[t.key] ? "border-red-500/60 bg-red-950/40" : "border-white/5 bg-slate-800/70"}`}>
                    <button className="w-full text-left" onClick={() => openCard(t.key, by)}>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-500">{t.key}</span>
                        <ToolTag tool={t.source} />
                        {t.mr && <span className="font-mono text-xs text-orange-300">{t.mr}</span>}
                        {flags[t.key] && <span className="ml-auto text-red-400" title="阻塞中"><Icon name="flag" className="h-3.5 w-3.5" /></span>}
                      </div>
                      <div className="mt-1 text-slate-100">{t.title}</div>
                      <div className="mt-1 flex justify-between text-xs text-slate-400">
                        <span>{t.assignee}</span>
                        <span className="text-slate-500"><Icon name="chat" className="h-3.5 w-3.5 align-[-2px]" /> {comments.filter((c) => c.key === t.key && c.kind !== "system").length}</span>
                        <span className={isOverdue(t) ? "text-red-300" : ""}>{fmtDate(dueDate(t))}</span>
                      </div>
                    </button>
                    <button onClick={() => setOpen(open === t.key ? null : t.key)} className="mt-1 text-xs text-orange-300/80 hover:text-orange-200">
                      {open === t.key ? "▴ 收起" : "Git 事件 / 改狀態"}
                    </button>
                    {open === t.key && (
                      <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                        {gitEventsFor(t.status, t.source).map((e) => (
                          <button key={e} onClick={() => simulate(t.key, e)} className="block w-full rounded bg-orange-500/15 px-2 py-1 text-left text-xs text-orange-200 hover:bg-orange-500/25">
                            模擬 {gitEventLabel(e)}
                          </button>
                        ))}
                        <select
                          value="" onChange={(e) => e.target.value && moveTask(t.key, e.target.value as StatusId, by)}
                          className="w-full rounded bg-slate-950 px-1 py-1 text-xs text-slate-300"
                        >
                          <option value="">手動改狀態…</option>
                          {STATUSES.filter((x) => x.id !== t.status).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
