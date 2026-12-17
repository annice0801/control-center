"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { download, toCsv, type AuditEntry } from "@/lib/audit";
import { Panel } from "./ui";
import { DemoBadge } from "./Delivery";
import Icon from "./Icon";

const FILTERS: { id: string; label: string; test: (a: AuditEntry) => boolean }[] = [
  { id: "all", label: "全部", test: () => true },
  { id: "ai-read", label: "AI 讀取", test: (a) => a.actor.includes("AI") && a.op === "read" },
  { id: "ai-write", label: "AI 寫入", test: (a) => a.op === "write" && a.actor.includes("AI") },
  { id: "approve", label: "人工核准", test: (a) => !!a.approvedBy && a.status === "approved" },
  { id: "rejected", label: "已拒絕", test: (a) => a.status === "rejected" },
];

const fmt = (n?: number) => (n ? new Date(n).toLocaleString("zh-TW", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—");

// 稽核軌跡：AI 做了哪些動作、代表誰、用什麼權限、誰核准、什麼時間，全部可匯出
export default function AuditTrail({ limit }: { limit?: number }) {
  const { audit } = useStore();
  const [f, setF] = useState("all");
  const [q, setQ] = useState("");
  const rows = audit
    .filter(FILTERS.find((x) => x.id === f)!.test)
    .filter((a) => !q || `${a.detail}${a.tool}${a.server}${a.approvedBy ?? ""}${a.ref ?? ""}`.includes(q))
    .sort((a, b) => b.at - a.at);
  const shown = limit ? rows.slice(0, limit) : rows;
  const aiCalls = audit.filter((a) => a.actor.includes("AI"));
  const writes = audit.filter((a) => a.op === "write" && a.actor.includes("AI"));
  const unapproved = writes.filter((a) => a.status === "executed").length;
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <Panel
      title={<span className="flex items-center gap-2"><Icon name="audit" className="h-4 w-4 text-sky-300" />AI 動作稽核軌跡</span>}
      right={
        <div className="flex items-center gap-2">
          <DemoBadge />
          <button onClick={() => download(`ai-audit-${stamp}.csv`, toCsv(rows))}
            className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-sm text-slate-200 hover:bg-white/10"><Icon name="download" className="h-3.5 w-3.5" />CSV</button>
          <button onClick={() => download(`ai-audit-${stamp}.json`, JSON.stringify(rows, null, 2), "application/json")}
            className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-sm text-slate-200 hover:bg-white/10"><Icon name="download" className="h-3.5 w-3.5" />JSON</button>
        </div>
      }
    >
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="AI 呼叫次數" value={aiCalls.length} />
        <Stat label="AI 寫入動作" value={writes.length} />
        <Stat label="寫入經人工核准" value={`${writes.length ? Math.round(((writes.length - unapproved) / writes.length) * 100) : 100}%`} tone="text-emerald-300" />
        <Stat label="被拒絕的寫入" value={audit.filter((a) => a.status === "rejected").length} tone="text-amber-300" />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map((x) => (
          <button key={x.id} onClick={() => setF(x.id)}
            className={`rounded-full px-3 py-1 text-sm ${f === x.id ? "bg-sky-500/20 text-sky-100" : "text-slate-300 hover:bg-white/5"}`}>{x.label}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋內容、工具、核准人…"
          className="ml-auto w-56 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-1.5 text-sm text-white outline-none focus:border-sky-400/50" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-left text-xs text-slate-400">
            <tr>
              <th className="pb-2 font-normal">時間</th><th className="pb-2 font-normal">執行者 / 代表</th><th className="pb-2 font-normal">Server · 工具</th>
              <th className="pb-2 font-normal">讀寫</th><th className="pb-2 font-normal">內容</th><th className="pb-2 font-normal">核准</th><th className="pb-2 text-right font-normal">耗時</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((a) => (
              <tr key={a.id} className="border-t border-white/5 align-top">
                <td className="py-2 pr-3 font-mono text-xs text-slate-300">{fmt(a.at)}</td>
                <td className="py-2 pr-3"><div className="text-slate-100">{a.actor}</div><div className="text-xs text-slate-400">代表 {a.onBehalfOf}</div></td>
                <td className="py-2 pr-3"><div className="text-slate-200">{a.server}</div><div className="font-mono text-xs text-slate-400">{a.tool} · {a.scope}</div></td>
                <td className="py-2 pr-3"><OpBadge a={a} /></td>
                <td className="py-2 pr-3 text-slate-200">{a.detail}{a.ref && <div className="text-xs text-slate-400">{a.ref}</div>}</td>
                <td className="py-2 pr-3">
                  {a.approvedBy ? (
                    <div className={a.status === "rejected" ? "text-amber-200" : "text-emerald-200"}>
                      {a.status === "rejected" ? "拒絕" : "核准"}：{a.approvedBy}
                      <div className="font-mono text-xs text-slate-400">{fmt(a.approvedAt)}</div>
                    </div>
                  ) : <span className="text-slate-500">{a.op === "read" ? "讀取免核准" : "—"}</span>}
                </td>
                <td className="py-2 text-right font-mono text-xs text-slate-300">{a.ms ? `${a.ms} ms` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <div className="py-6 text-center text-sm text-slate-400">沒有符合條件的紀錄</div>}
      </div>
      {limit && rows.length > limit && <div className="mt-2 text-sm text-slate-400">顯示最近 {limit} 筆，共 {rows.length} 筆</div>}
    </Panel>
  );
}

function OpBadge({ a }: { a: AuditEntry }) {
  const m = { read: ["讀取", "bg-emerald-500/15 text-emerald-200"], write: ["寫入", "bg-amber-500/20 text-amber-200"], approve: ["核准", "bg-sky-500/20 text-sky-200"] }[a.op];
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${m[1]}`}>{m[0]}</span>;
}

function Stat({ label, value, tone = "text-white" }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-xl bg-white/[0.04] p-3">
      <div className="text-sm text-slate-400">{label}</div>
      <div className={`mt-0.5 text-2xl font-semibold tabular-nums ${tone}`}>{value}</div>
    </div>
  );
}
