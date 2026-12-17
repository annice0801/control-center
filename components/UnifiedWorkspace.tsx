"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { RELEASE, UI, mrRisk } from "@/lib/data";
import { INCIDENT } from "@/lib/delivery";
import { Panel, ToolTag } from "./ui";
import Icon from "./Icon";

const riskColor = (r: number) => (r >= 70 ? "#ef4444" : r >= 40 ? "#f59e0b" : "#22c55e");

// 跨工具聚合工作台：Jira 驗收標準 + Confluence 流程圖 | GitLab MR 風險 | JFrog Xray CVE → 核准發版
export default function UnifiedWorkspace({ by = UI.lead, canApprove = true }: { by?: string; canApprove?: boolean }) {
  const { tasks, approved, approveRelease, pipeline } = useStore();
  const env = RELEASE.env.map((e) => e.name.startsWith("GitLab CI") ? { ...e, ok: pipeline.status === "passed", detail: pipeline.status === "passed" ? `#${INCIDENT.fixRun} passed（Fix Pipeline）` : pipeline.status === "running" ? `#${INCIDENT.fixRun} 執行中…` : `#${INCIDENT.failedRun} failed（${INCIDENT.failJob}）` } : e);
  const linked = (key?: string) => (key ? tasks.find((t) => t.key === key) : undefined);
  const [ac, setAc] = useState(RELEASE.ac.map((a) => a.done));
  const [ack, setAck] = useState<Record<string, boolean>>({});
  const [arts, setArts] = useState(RELEASE.artifacts);
  const [scanning, setScanning] = useState(false);

  const mrs = RELEASE.mrs.map((m) => ({ ...m, risk: mrRisk(m) }));
  const highRisk = mrs.filter((m) => m.risk >= 60);
  const overall = Math.round(mrs.reduce((s, m) => s + m.risk, 0) / mrs.length);

  const gates = [
    { name: "Jira 驗收標準全數通過", ok: ac.every(Boolean), tool: "Jira" },
    { name: "高風險 MR 已由 Tech Lead 確認", ok: highRisk.every((m) => ack[m.id]), tool: "GitLab" },
    { name: "JFrog Xray 無 Critical / High 漏洞", ok: arts.every((a) => a.critical + a.high === 0), tool: "JFrog Xray" },
    { name: "部署環境與 Pipeline 正常", ok: env.every((e) => e.ok), tool: "GitLab CI" },
  ];
  const ready = gates.every((g) => g.ok);

  function rescan() {
    setScanning(true);
    setTimeout(() => {
      setArts((a) => a.map((x) => ({ ...x, high: 0, critical: 0 })));
      setScanning(false);
    }, 1400);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <div className="text-xs text-slate-400">Release Candidate · Epic {RELEASE.epic}</div>
          <h2 className="text-2xl font-semibold text-white">{RELEASE.version} <span className="text-base font-normal text-slate-300">{RELEASE.name}</span></h2>
        </div>
        <span className="ml-auto text-sm text-slate-400">{UI.industry === "金融" ? "上線閘門" : "發版閘門"}：一個畫面對齊 Jira、GitLab、JFrog、Confluence 的證據</span>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* 左：Jira + Confluence */}
        <Panel title={<span className="flex items-center gap-2"><ToolTag tool="Jira" />驗收標準 Acceptance Criteria</span>}>
          <ul className="space-y-2">
            {RELEASE.ac.map((a, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-2 text-xs">
                  <input type="checkbox" checked={ac[i]} onChange={() => setAc((x) => x.map((v, j) => (j === i ? !v : v)))} className="mt-0.5 accent-emerald-500" />
                  <span className={ac[i] ? "text-slate-300" : "text-amber-200"}>{a.text}</span>
                </label>
                {!ac[i] && linked(a.task) && (
                  <div className="ml-5 mt-1 text-xs text-red-300">關聯 {a.task}（目前 {linked(a.task)!.status === "blocked" ? "Blocked" : linked(a.task)!.status}）— QA 驗證通過後勾選</div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-300"><ToolTag tool="Confluence" />Remix 發版流程圖</div>
          <FlowChart step={approved ? 6 : ready ? 5 : 4} />
        </Panel>

        {/* 中：GitLab MR 風險 */}
        <Panel title={<span className="flex items-center gap-2"><ToolTag tool="GitLab" />MR 程式碼變更風險評分</span>}>
          <div className="mb-4 flex items-center gap-4">
            <div className="relative h-20 w-36">
              <svg viewBox="0 0 100 55" className="h-full w-full">
                <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
                <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke={riskColor(overall)} strokeWidth="9" strokeLinecap="round"
                  strokeDasharray="126" strokeDashoffset={126 * (1 - overall / 100)} />
              </svg>
              <div className="absolute inset-x-0 bottom-0 text-center">
                <div className="text-xl font-semibold tabular-nums" style={{ color: riskColor(overall) }}>{overall}</div>
              </div>
            </div>
            <p className="text-xs text-slate-400">依變更行數、檔案數、覆蓋率變化與是否觸及關鍵路徑（安全 / 控制）即時計算。≥ 60 需 Tech Lead 確認。</p>
          </div>
          <ul className="space-y-2">
            {mrs.map((m) => (
              <li key={m.id} className="rounded-xl bg-white/[0.03] p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-orange-300">{m.id}</span>
                  <span className="min-w-0 flex-1 truncate text-slate-200">{m.title}</span>
                  <span className="font-semibold tabular-nums" style={{ color: riskColor(m.risk) }}>{m.risk}</span>
                </div>
                <div className="mt-1 flex gap-3 text-xs text-slate-500">
                  <span>{m.files} 檔</span><span className="text-emerald-400">+{m.add}</span><span className="text-red-400">-{m.del}</span>
                  <span>覆蓋率 {m.coverage > 0 ? "+" : ""}{m.coverage}%</span>{m.critical && <span className="text-amber-300">關鍵路徑</span>}
                  <span className="ml-auto">{m.author}</span>
                </div>
                {m.risk >= 60 && (
                  <label className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-200">
                    <input type="checkbox" checked={!!ack[m.id]} onChange={() => setAck((a) => ({ ...a, [m.id]: !a[m.id] }))} className="accent-amber-500" />
                    我已審視此高風險變更
                  </label>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        {/* 右：JFrog Xray + 環境 */}
        <Panel
          title={<span className="flex items-center gap-2"><ToolTag tool="JFrog Xray" />CVE 掃描</span>}
          right={<button onClick={rescan} disabled={scanning} className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300 hover:bg-white/10 disabled:opacity-50">{scanning ? "掃描中…" : "套用修補並重新掃描"}</button>}
        >
          <ul className="space-y-2">
            {arts.map((a) => {
              const lightColor = a.critical ? "#ef4444" : a.high ? "#f59e0b" : "#22c55e";
              return (
                <li key={a.name} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2.5 text-xs">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: lightColor, boxShadow: `0 0 10px ${lightColor}` }} />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200">{a.name}</span>
                  <span className="flex gap-1 text-xs">
                    <Sev n={a.critical} c="#ef4444" l="C" /><Sev n={a.high} c="#f97316" l="H" /><Sev n={a.medium} c="#eab308" l="M" /><Sev n={a.low} c="#64748b" l="L" />
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 space-y-1.5">
            {env.map((e) => (
              <div key={e.name} className="flex items-center gap-2 text-xs">
                <span className={e.ok ? "text-emerald-400" : "text-red-400"}>{e.ok ? "●" : "●"}</span>
                <span className="text-slate-300">{e.name}</span>
                <span className="ml-auto text-xs text-slate-500">{e.detail}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* 發版關卡 */}
      <div className={`rounded-2xl border p-4 ${approved ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/10 bg-slate-900/60"}`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {gates.map((g) => (
              <div key={g.name} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${g.ok ? "bg-emerald-500/10 text-emerald-200" : "bg-amber-500/10 text-amber-200"}`}>
                <Icon name={g.ok ? "checkCircle" : "alert"} className="h-4 w-4" />{g.name}
              </div>
            ))}
          </div>
          {approved ? (
            <div className="text-sm text-emerald-300">{approved.version} 已由 {approved.by} 於 {approved.time} 核准發版</div>
          ) : (
            <button
              disabled={!ready || !canApprove} onClick={() => approveRelease(RELEASE.version, by)}
              className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none"
            >
              {canApprove ? "核准發版 Approve Release" : "僅 Tech Lead / CEO 可核准"}
            </button>
          )}
        </div>
        {!ready && !approved && <p className="mt-2 text-xs text-slate-500">所有關卡轉綠後才能核准；核准動作會寫入稽核軌跡。</p>}
      </div>
    </div>
  );
}

function Sev({ n, c, l }: { n: number; c: string; l: string }) {
  return <span className="rounded px-1 tabular-nums" style={{ background: n ? c + "33" : "transparent", color: n ? c : "#475569" }}>{l}{n}</span>;
}

function FlowChart({ step }: { step: number }) {
  const nodes = UI.industry === "金融" ? ["PRD", "開發", "Code Review", "SIT / UAT", "安全掃描", "CAB 核准", "上線"] : ["PRD", "開發", "Code Review", "QA", "安全掃描", "核准發版", "OTA 推送"];
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1 rounded-xl bg-slate-950/60 p-3">
      {nodes.map((n, i) => (
        <div key={n} className="flex items-center gap-1">
          <span
            className={`rounded-md border px-2 py-1 text-xs ${
              i < step ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                : i === step ? "animate-pulse border-sky-400 bg-sky-500/20 text-sky-100"
                  : "border-white/10 text-slate-500"
            }`}
          >
            {n}
          </span>
          {i < nodes.length - 1 && <span className="text-slate-600">→</span>}
        </div>
      ))}
    </div>
  );
}
