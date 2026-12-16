"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import {
  CHARGER_PARTS, MODULES, PEOPLE, RELEASE, VEHICLE_PARTS, isOverdue, isThisWeek, moduleHealth, partProgress, statusOf,
} from "@/lib/data";
import { ToolTag } from "./ui";

const SUGGEST = ["本週有哪些卡關風險？", "v2.4.0 可以發版嗎？", "誰的未完成任務最多？", "電池系統進度如何？"];

export default function Rovo({ onClose }: { onClose: () => void }) {
  const { tasks, approved } = useStore();
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<{ q: string; lines: string[]; sources: string[] } | null>(null);

  function ask(question: string) {
    const lines: string[] = [];
    let sources = ["Jira"];
    if (/卡關|風險|block/i.test(question)) {
      const b = tasks.filter((t) => t.status === "blocked");
      lines.push(`目前有 ${b.length} 張卡關單：`);
      b.forEach((t) => lines.push(`• ${t.key} ${t.title}（${t.assignee}）`));
      const od = tasks.filter(isOverdue);
      lines.push(`另有 ${od.length} 張已逾期未完成。`);
    } else if (/發版|release|v2/i.test(question)) {
      sources = ["Jira", "GitLab", "JFrog Xray", "Confluence"];
      const acLeft = RELEASE.ac.filter((a) => !a.done).length;
      const high = RELEASE.artifacts.reduce((s, a) => s + a.high + a.critical, 0);
      if (approved) lines.push(`${approved.version} 已由 ${approved.by} 於 ${approved.time} 核准發版。`);
      else {
        lines.push(`${RELEASE.version} 尚未核准。`);
        lines.push(`• 驗收標準剩 ${acLeft} 項未通過（OTA 差分包簽章驗證）`);
        lines.push(`• JFrog Xray 有 ${high} 個 High 以上漏洞待修補`);
        lines.push("• 建議至「發版工作台」逐項確認後按下核准。");
      }
    } else if (/誰|最多|負載/.test(question)) {
      const rank = PEOPLE.map((p) => ({ p, n: tasks.filter((t) => t.assignee === p.name && t.status !== "done").length }))
        .sort((a, b) => b.n - a.n).slice(0, 4);
      lines.push("未完成任務數排行：");
      rank.forEach((r) => lines.push(`• ${r.p.name}（${r.p.title}）${r.n} 張`));
    } else {
      const m = MODULES.find((x) => question.includes(x.name.replace(/ .*/, "")));
      const part = [...VEHICLE_PARTS, ...CHARGER_PARTS].find((p) => question.includes(p.name.slice(0, 2)));
      if (m || part) {
        sources = ["Jira", "Confluence", "Oracle PLM"];
        const id = m?.id ?? part!.module;
        const h = moduleHealth(tasks, id);
        lines.push(`「${m?.name ?? part!.name}」整體完成度 ${part ? partProgress(part) : h.pct}%。`);
        lines.push(`相關 Jira 單 ${h.count} 張，卡關 ${h.blocked}、逾期 ${h.overdue}。`);
        tasks.filter((t) => t.module === id && t.status !== "done").slice(0, 4)
          .forEach((t) => lines.push(`• ${t.key} ${t.title} — ${statusOf(t.status).label}`));
        if (part) lines.push(`備註：${part.note}`);
      } else {
        const due = tasks.filter((t) => isThisWeek(t) && t.status !== "done").length;
        lines.push(`我在 Jira 與 Confluence 中找到本週到期未完成任務共 ${due} 張。`);
        lines.push("可以試著問：卡關風險、發版狀態、人力負載或某個零件的進度。");
      }
    }
    setAnswer({ q: question, lines, sources });
    setQ("");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-sm" onClick={onClose}>
      <div className="cc-fade-up w-full max-w-xl rounded-2xl border border-violet-400/30 bg-slate-900 p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <div className="font-semibold text-violet-300">✦ Rovo 搜尋與問答 <span className="text-xs font-normal text-slate-500">（模擬）</span></div>
          <button onClick={onClose} className="text-slate-500 hover:text-white">✕</button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q.trim()); }}>
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="問 Jira、Confluence、GitLab 中的任何事…"
            className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-violet-400/60"
          />
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGEST.map((s) => (
            <button key={s} onClick={() => ask(s)} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 hover:bg-white/10">{s}</button>
          ))}
        </div>
        {answer && (
          <div className="mt-4 rounded-xl bg-slate-950/70 p-4 text-sm">
            <div className="mb-2 text-xs text-slate-500">問：{answer.q}</div>
            <div className="space-y-1 text-slate-200">{answer.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">來源：{answer.sources.map((s) => <ToolTag key={s} tool={s} />)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
