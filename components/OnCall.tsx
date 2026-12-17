"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { PipelinePanel, DemoBadge } from "./Delivery";
import { INCIDENT } from "@/lib/delivery";
import { Panel } from "./ui";
import AuditTrail from "./AuditTrail";
import Rovo from "./Rovo";
import Icon from "./Icon";

// 事件值班視角：重演今天 09:07 main Pipeline 失敗 → AI 經 MCP 調查 → 人工核准修復 → 自動解除 Blocked
export default function OnCall() {
  const { pipeline, tasks } = useStore();
  const [ai, setAi] = useState(false);
  const card = tasks.find((t) => t.key === INCIDENT.taskKey);
  const approvedFix = pipeline.status !== "failed";
  const fixed = pipeline.status === "passed";
  const steps = INCIDENT.timeline.map((x) => ({ ...x, done: x.phase === "approve" ? approvedFix : x.phase === "fixed" ? fixed : true }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500"><Icon name="pager" className="h-7 w-7 text-white" /></span>
        <div>
          <div className="text-sm text-slate-400">On-call · 主值班 {INCIDENT.primary} · 備援 {INCIDENT.backup}</div>
          <h1 className="text-2xl font-semibold text-white">事件值班</h1>
          <p className="text-sm text-slate-300">{INCIDENT.summary}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <DemoBadge />
          <button onClick={() => setAi(true)} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white">
            <Icon name="sparkles" className="h-4 w-4" />用 AI 指令重演
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
        <Panel title="事件時間軸（今天）" right={<span className={`rounded-full px-2 py-0.5 text-sm ${fixed ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>{fixed ? "已恢復" : "處理中"}</span>}>
          <ol className="relative space-y-3 border-l border-white/10 pl-5">
            {steps.map((s, i) => (
              <li key={i} className={s.done ? "" : "opacity-45"}>
                <span className="absolute -left-[11px] flex h-5 w-5 items-center justify-center rounded-full bg-slate-900" style={{ color: s.done ? s.tone : "#64748b" }}>
                  <Icon name={s.icon} className="h-4 w-4" />
                </span>
                <div className="flex items-baseline gap-2"><span className="font-mono text-sm text-slate-300">{s.t}</span><span className="text-sm font-semibold text-slate-100">{s.who}</span></div>
                <div className="text-[15px] leading-relaxed text-slate-200">{s.text}</div>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-xl bg-white/[0.04] p-3 text-sm">
            <div className="text-slate-400">受影響卡片</div>
            <div className="mt-1 text-slate-100">{INCIDENT.taskKey} {INCIDENT.taskTitle} · {INCIDENT.assignee}</div>
            <div className={card?.status === "blocked" ? "text-red-300" : "text-emerald-300"}>目前狀態：{card?.status === "blocked" ? "Blocked" : card?.status === "qa" ? "QA Testing" : card?.status}</div>
          </div>
        </Panel>
        <PipelinePanel compact />
      </div>

      <AuditTrail limit={8} />
      {ai && <Rovo initial={INCIDENT.question} onClose={() => setAi(false)} />}
    </div>
  );
}
