"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { identityOf } from "@/lib/identity";
import { UI } from "@/lib/data";
import { ARTIFACTS, DUO_RCA, INCIDENT, FAILED_PIPELINE, FIXED_PIPELINE, PROMO_STAGES, XRAY, ZTR, type JobStatus } from "@/lib/delivery";
import { Panel, ToolTag } from "./ui";
import Icon from "./Icon";

const JOB: Record<JobStatus, { color: string; label: string }> = {
  passed: { color: "#22c55e", label: "通過" },
  failed: { color: "#ef4444", label: "失敗" },
  skipped: { color: "#64748b", label: "略過" },
  running: { color: "#38bdf8", label: "執行中" },
};

export function DemoBadge({ text = "回放模式 · 示範資料" }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-xs font-medium text-violet-200"
      title="未連線真實系統，內容為預錄的示範資料">
      <Icon name="play" className="h-3 w-3" />{text}
    </span>
  );
}

// ---------- Pipeline 階段圖 + Duo 根因 ----------
export function PipelinePanel({ compact = false }: { compact?: boolean }) {
  const { pipeline, runFixPipeline, identity, addAudit } = useStore();
  const who = identityOf(identity)?.name ?? UI.lead;
  const [confirm, setConfirm] = useState(false);
  const p = pipeline.status === "failed" ? FAILED_PIPELINE : FIXED_PIPELINE;
  const running = pipeline.status === "running";

  function start() {
    addAudit({ actor: who, onBehalfOf: who, server: "GitLab MCP", tool: "create_pipeline", op: "write", scope: "api", detail: `啟動 Fix Pipeline #${INCIDENT.fixRun}：${DUO_RCA.fix}`, status: "approved", approvedBy: who, approvedAt: Date.now(), ms: 640, ref: `Pipeline #${INCIDENT.failedRun}` });
    runFixPipeline(who);
    setConfirm(false);
  }

  return (
    <Panel
      title={<span className="flex items-center gap-2"><ToolTag tool="GitLab CI" />交付管線 · Pipeline #{p.id}<span className="font-normal text-slate-400">（{p.ref} · {p.commit}）</span></span>}
      right={<DemoBadge />}
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
        <span>觸發：{p.trigger}</span>
        <span>開始 {p.started}</span>
        <span className="font-semibold" style={{ color: running ? JOB.running.color : pipeline.status === "failed" ? JOB.failed.color : JOB.passed.color }}>
          {running ? "執行中…" : pipeline.status === "failed" ? `${FAILED_PIPELINE.failedAt} 失敗` : "全部通過"}
        </span>
      </div>

      {/* 階段圖：build → test → scan → deploy */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {p.stages.map((s, si) => (
          <div key={s.name} className="relative">
            <div className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <span className="font-mono">{s.name}</span><span className="font-normal text-slate-400">{s.zh}</span>
              {si < p.stages.length - 1 && <span className="ml-auto hidden text-slate-500 md:inline">→</span>}
            </div>
            <ul className="space-y-1.5">
              {s.jobs.map((j) => {
                const st: JobStatus = running ? (s.name === "build" ? "passed" : "running") : j.status;
                const c = JOB[st];
                return (
                  <li key={j.name} className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: c.color + "55", background: c.color + "12" }}>
                    <div className="flex items-center gap-1.5">
                      {st === "running" ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
                        : <Icon name={st === "passed" ? "checkCircle" : st === "failed" ? "x" : "more"} className="h-3.5 w-3.5" />}
                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-100">{j.name}</span>
                    </div>
                    {!compact && <div className="mt-0.5 flex justify-between text-xs text-slate-400"><span>{j.detail ?? c.label}</span><span>{st === "running" ? "" : j.dur}</span></div>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {pipeline.status === "failed" && (
        <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Icon name="sparkles" className="h-4 w-4 text-orange-300" />
            <span className="font-semibold text-white">GitLab Duo 根因分析</span>
            <span className="font-mono text-sm text-red-200">{DUO_RCA.job}</span>
            <span className="ml-auto rounded-full bg-orange-500/20 px-2 py-0.5 text-xs text-orange-200">信心 {DUO_RCA.confidence}%</span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-100">{DUO_RCA.summary}</p>
          {!compact && (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              <pre className="overflow-x-auto rounded-lg bg-slate-950/80 p-3 font-mono text-xs leading-relaxed text-slate-300">{DUO_RCA.evidence.join("\n")}</pre>
              <div>
                <div className="text-sm text-slate-300">建議修正：{DUO_RCA.fix}</div>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950/80 p-3 font-mono text-xs leading-relaxed">
                  {DUO_RCA.diff.map((l, i) => <div key={i} className={l.startsWith("+") ? "text-emerald-300" : l.startsWith("-") ? "text-red-300" : "text-slate-400"}>{l}</div>)}
                </pre>
              </div>
            </div>
          )}
          <div className="mt-2 text-sm text-slate-400">相關：{DUO_RCA.related} · Runbook {INCIDENT.runbook}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!confirm ? (
              <button onClick={() => setConfirm(true)} className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-400">
                <Icon name="refresh" className="h-4 w-4" />啟動 Fix Pipeline
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-2">
                <Icon name="lock" className="h-4 w-4 text-amber-300" />
                <span className="text-sm text-amber-100">寫入動作：以 {who} 的 GitLab 權限（scope api）建立 Pipeline #{INCIDENT.fixRun}，確認執行？</span>
                <button onClick={start} className="rounded-md bg-emerald-500 px-3 py-1 text-sm font-medium text-white">核准執行</button>
                <button onClick={() => setConfirm(false)} className="rounded-md border border-white/15 px-3 py-1 text-sm text-slate-200">取消</button>
              </div>
            )}
            <span className="text-sm text-slate-400">通過後 {INCIDENT.taskKey} 會由規則自動解除 Blocked</span>
          </div>
        </div>
      )}
      {pipeline.status === "passed" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-sm text-emerald-100">
          <Icon name="checkCircle" className="h-4 w-4" />
          Fix Pipeline #{INCIDENT.fixRun} 全數通過（由 {pipeline.by} 核准觸發）→ {INCIDENT.taskKey} 已自動轉為 QA Testing；制品已推送 Artifactory。
        </div>
      )}
    </Panel>
  );
}

// ---------- JFrog：制品、Xray 適用性、Zero-Touch Remediation ----------
export function JFrogPanel() {
  const [tab, setTab] = useState<"applicable" | "na">("applicable");
  const list = XRAY.filter((x) => (tab === "applicable" ? x.applicable : !x.applicable));
  const sevColor = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#94a3b8" };
  return (
    <Panel title={<span className="flex items-center gap-2"><ToolTag tool="JFrog" />Artifactory 制品 · Xray · Zero-Touch Remediation</span>} right={<DemoBadge />}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-400">
            <tr><th className="pb-2 font-normal">制品</th><th className="pb-2 font-normal">版本 / Build</th><th className="pb-2 font-normal">Repository</th><th className="pb-2 font-normal">晉升階段</th></tr>
          </thead>
          <tbody>
            {ARTIFACTS.map((a) => (
              <tr key={a.name} className="border-t border-white/5">
                <td className="py-2 font-mono text-slate-100">{a.name}</td>
                <td className="py-2 text-slate-300">{a.version} · {a.build} <span className="font-mono text-xs text-slate-400">{a.sha}</span></td>
                <td className="py-2 font-mono text-xs text-slate-300">{a.repo}</td>
                <td className="py-2">
                  <div className="flex items-center gap-1">
                    {PROMO_STAGES.map((s, i) => {
                      const on = PROMO_STAGES.indexOf(a.stage as (typeof PROMO_STAGES)[number]) >= i;
                      return <span key={s} className={`rounded px-1.5 py-0.5 text-xs ${on ? "bg-emerald-500/20 text-emerald-200" : "bg-white/5 text-slate-500"}`}>{s}</span>;
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="font-semibold text-slate-100">Xray 掃描結果</span>
        <div className="ml-auto flex rounded-lg bg-slate-950/60 p-0.5 text-sm">
          {([["applicable", "適用（需處理）"], ["na", "不適用（情境分析排除）"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-2.5 py-1 ${tab === k ? "bg-white/10 text-white" : "text-slate-400"}`}>
              {l} {XRAY.filter((x) => (k === "applicable" ? x.applicable : !x.applicable)).length}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-2 space-y-1.5">
        {list.map((x) => (
          <li key={x.cve} className="rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded px-1.5 text-xs font-semibold" style={{ background: sevColor[x.sev] + "26", color: sevColor[x.sev] }}>{x.sev}</span>
              <span className="font-mono text-slate-100">{x.cve}</span>
              <span className="text-slate-300">{x.pkg}</span>
              <span className="ml-auto text-xs text-slate-400">{x.artifact}</span>
            </div>
            <div className="mt-0.5 text-slate-400">{x.reason}{x.fixed && <span className="text-emerald-300"> · 修補版本 {x.fixed}</span>}</div>
          </li>
        ))}
      </ul>

      <div className="mt-4 mb-2 flex items-center gap-2 font-semibold text-slate-100"><Icon name="refresh" className="h-4 w-4 text-emerald-300" />Zero-Touch Remediation 自動修補紀錄</div>
      <ul className="space-y-1.5">
        {ZTR.map((z) => (
          <li key={z.mr} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
            <span className="font-mono text-xs text-slate-400">{z.at}</span>
            <span className="text-slate-100">{z.pkg} {z.from} → <b className="text-emerald-300">{z.to}</b></span>
            <span className="font-mono text-xs text-slate-400">{z.cve}</span>
            <span className="font-mono text-orange-300">MR {z.mr}</span>
            <span className={`ml-auto rounded px-1.5 text-xs ${z.status === "已合併" ? "bg-emerald-500/15 text-emerald-200" : "bg-amber-500/15 text-amber-200"}`}>{z.status}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function Delivery() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <div className="text-sm text-slate-400">Delivery Pipeline · GitLab CI + Duo · JFrog Artifactory / Xray</div>
          <h1 className="text-2xl font-semibold text-white">交付管線</h1>
        </div>
        <Link href="/release" className="ml-auto flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-sm text-emerald-200 hover:bg-emerald-500/25">
          <Icon name="shield" className="h-4 w-4" />前往{UI.industry === "金融" ? "上線" : "發版"}閘門 →
        </Link>
      </div>
      <PipelinePanel />
      <JFrogPanel />
    </div>
  );
}
