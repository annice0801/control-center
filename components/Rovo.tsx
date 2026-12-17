"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { identityOf } from "@/lib/identity";
import {
  CHARGER_PARTS, MODULES, PEOPLE, RELEASE, UI, VEHICLE_PARTS, isOverdue, moduleHealth, partProgress, statusOf, type Task,
} from "@/lib/data";
import { SERVERS, SUGGEST, authLine, scenarioFor, type McpStep } from "@/lib/mcp";
import { CHANGE, INCIDENT, RELEASE_NOTES, XRAY, ZTR } from "@/lib/delivery";
import Icon from "./Icon";


type Run = McpStep & { state: "wait" | "run" | "done" | "pending" | "rejected" };

// AI 指令面板：輸入一句話 → 右側即時列出 MCP 呼叫軌跡（哪座 Server、什麼權限、耗時、讀或寫），寫入前等待人工確認
export default function Rovo({ onClose, initial = "" }: { onClose: () => void; initial?: string }) {
  const store = useStore();
  const { tasks, approved, flags, identity, addAudit, runFixPipeline, addComment, log } = store;
  const who = identityOf(identity)?.name ?? UI.lead;
  const [q, setQ] = useState(initial);
  const [question, setQuestion] = useState("");
  const [title, setTitle] = useState("");
  const [runs, setRuns] = useState<Run[]>([]);
  const [answer, setAnswer] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [total, setTotal] = useState(0);
  const decide = useRef<((ok: boolean) => void) | null>(null);

  async function ask(text: string) {
    if (busy) return;
    const sc = scenarioFor(text);
    setQuestion(text); setTitle(sc.title); setQ(""); setAnswer(null); setBusy(true); setTotal(0);
    const list: Run[] = sc.steps.map((s) => ({ ...s, state: "wait" }));
    setRuns(list);
    const set = (i: number, state: Run["state"]) => setRuns((r) => r.map((x, j) => (j === i ? { ...x, state } : x)));
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const server = SERVERS[s.server].name;
      if (s.op === "write") {
        // 寫入前停下來，等使用者核准
        set(i, "pending");
        const ok = await new Promise<boolean>((res) => { decide.current = res; });
        decide.current = null;
        if (!ok) {
          set(i, "rejected");
          addAudit({ actor: "Rovo AI 代理", onBehalfOf: who, server, tool: s.tool, op: "write", scope: s.scope, detail: `${s.label}（使用者拒絕，未執行）`, status: "rejected", approvedBy: who });
          continue;
        }
        set(i, "run");
        await wait(Math.min(s.ms, 900));
        doAction(s);
        set(i, "done");
        sum += s.ms;
        addAudit({ actor: "Rovo AI 代理", onBehalfOf: who, server, tool: s.tool, op: "write", scope: s.scope, detail: s.label, status: "approved", approvedBy: who, ms: s.ms, ref: sc.title });
      } else {
        set(i, "run");
        await wait(Math.min(s.ms, 900));
        set(i, "done");
        sum += s.ms;
        addAudit({ actor: "Rovo AI 代理", onBehalfOf: who, server, tool: s.tool, op: "read", scope: s.scope, detail: s.label, status: "executed", ms: s.ms, ref: sc.title });
      }
      setTotal(sum);
    }
    setAnswer(answerFor(sc.id, text, tasks, !!approved, Object.keys(flags).length));
    setBusy(false);
  }

  function doAction(s: McpStep) {
    if (s.action === "fixPipeline") runFixPipeline(who);
    if (s.action === "jiraComment") {
      addComment({ key: INCIDENT.taskKey, author: who, text: `@${INCIDENT.pm} [由 Rovo AI 代發] ${INCIDENT.comment}` });
    }
    if (s.action === "confluenceDraft") log({ tool: "Confluence", kind: "auto", text: `Rovo MCP 代 ${who} 更新《${RELEASE_NOTES.title.split(" — ")[0]}》待辦段落（經人工核准）` });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 pt-20 backdrop-blur-sm" onClick={onClose}>
      <div className="cc-fade-up w-full max-w-6xl rounded-2xl border border-violet-400/30 bg-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3">
          <Icon name="sparkles" className="h-5 w-5 text-violet-300" />
          <div className="font-semibold text-white">AI 指令面板</div>
          <span className="text-sm text-slate-300">以 {who} 的身分執行 · {authLine(who)}</span>
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200"
            title="目前沒有連到真實的 MCP Server：呼叫順序、權限與耗時都是預錄的示範資料">
            <Icon name="play" className="h-3 w-3" />回放模式 · 示範資料
          </span>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><Icon name="x" /></button>
        </div>

        <div className="grid gap-0 lg:grid-cols-[1fr_1.15fr]">
          {/* 左：指令與回答 */}
          <div className="border-b border-white/10 p-5 lg:border-b-0 lg:border-r">
            <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q.trim()); }}>
              <input
                autoFocus value={q} onChange={(e) => setQ(e.target.value)} disabled={busy}
                placeholder="用一句話下指令，例如：09:07 Pipeline 失敗了怎麼處理？"
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-base text-white outline-none focus:border-violet-400/60 disabled:opacity-60"
              />
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGEST.map((s) => (
                <button key={s} disabled={busy} onClick={() => ask(s)} className="rounded-full border border-white/10 px-3 py-1 text-sm text-slate-200 hover:bg-white/10 disabled:opacity-50">{s}</button>
              ))}
            </div>
            {question && (
              <div className="mt-5 rounded-xl bg-slate-950/70 p-4">
                <div className="mb-2 text-sm text-slate-400">指令：{question}</div>
                {answer ? (
                  <div className="space-y-1.5 text-[15px] leading-relaxed text-slate-100">{answer.map((l, i) => <p key={i}>{l}</p>)}</div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-slate-300">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400" />
                    {runs.some((r) => r.state === "pending") ? "等待你確認寫入動作…" : "正在呼叫 MCP 工具…"}
                  </div>
                )}
              </div>
            )}
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              每次呼叫都以你本人的 OAuth 2.1 權杖執行，AI 能讀寫的範圍不會超過你在 Jira / Confluence / GitLab / JFrog 的權限。
              所有呼叫寫入 <Link href="/audit" className="text-sky-300 underline-offset-2 hover:underline">AI 稽核軌跡</Link>。
            </p>
          </div>

          {/* 右：MCP 呼叫軌跡 */}
          <div className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <Icon name="hub" className="h-4 w-4 text-sky-300" />
              <span className="font-semibold text-white">MCP 呼叫軌跡</span>
              {title && <span className="text-sm text-slate-400">· {title}</span>}
              {total > 0 && <span className="ml-auto font-mono text-sm text-slate-300">共 {total.toLocaleString()} ms</span>}
            </div>
            {!runs.length && <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">下指令後，這裡會即時列出每一步呼叫哪座 MCP Server</div>}
            <ol className="space-y-2">
              {runs.map((r, i) => {
                const sv = SERVERS[r.server];
                return (
                  <li key={i} className={`rounded-xl border p-3 transition ${
                    r.state === "pending" ? "border-amber-400/60 bg-amber-500/10"
                      : r.state === "rejected" ? "border-white/10 bg-white/[0.02] opacity-60"
                        : r.state === "wait" ? "border-white/5 bg-white/[0.02] opacity-50" : "border-white/10 bg-slate-950/60"}`}>
                    <div className="flex items-center gap-2">
                      <StepDot state={r.state} />
                      <span className="rounded px-1.5 py-0.5 text-xs font-semibold" style={{ background: sv.color + "26", color: sv.color }}>{sv.name}</span>
                      <span className="text-slate-500">→</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-white">{r.label}</span>
                      <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${r.op === "write" ? "bg-amber-500/20 text-amber-200" : "bg-emerald-500/15 text-emerald-200"}`}>
                        {r.op === "write" ? "寫入" : "讀取"}
                      </span>
                      <span className="w-16 text-right font-mono text-sm tabular-nums text-slate-300">{r.state === "done" ? `${r.ms} ms` : r.state === "run" ? "…" : ""}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 pl-6 text-xs text-slate-400">
                      <span className="font-mono text-slate-300">{r.tool}</span>
                      <span className="flex items-center gap-1"><Icon name="key" className="h-3 w-3" />scope <span className="font-mono">{r.scope}</span></span>
                      <span>OAuth 2.1 · 沿用 {who} 的權限</span>
                    </div>
                    {r.state === "done" && <div className="mt-1 pl-6 text-sm text-slate-200">↳ {r.result}</div>}
                    {r.state === "pending" && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
                        <span className="flex items-center gap-1 text-sm text-amber-200"><Icon name="lock" className="h-3.5 w-3.5" />寫入前等待人工確認</span>
                        <button onClick={() => decide.current?.(true)} className="ml-auto rounded-lg bg-emerald-500 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-400">核准執行</button>
                        <button onClick={() => decide.current?.(false)} className="rounded-lg border border-white/15 px-3 py-1 text-sm text-slate-200 hover:bg-white/10">拒絕</button>
                      </div>
                    )}
                    {r.state === "rejected" && <div className="mt-1 pl-6 text-sm text-slate-400">已拒絕，未執行（已記錄）</div>}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepDot({ state }: { state: Run["state"] }) {
  if (state === "done") return <Icon name="checkCircle" className="h-4 w-4 text-emerald-400" />;
  if (state === "run") return <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />;
  if (state === "pending") return <Icon name="lock" className="h-4 w-4 text-amber-300" />;
  if (state === "rejected") return <Icon name="x" className="h-4 w-4 text-slate-400" />;
  return <span className="h-4 w-4 rounded-full border border-white/20" />;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function answerFor(id: string, question: string, tasks: Task[], approved: boolean, flagCount: number): string[] {
  const lines: string[] = [];
  if (id === "oncall") {
    lines.push(...INCIDENT.answer);
  } else if (id === "release") {
    const left = RELEASE.ac.filter((a) => !a.done);
    const vul = XRAY.filter((x) => x.applicable);
    if (approved) lines.push(`${RELEASE.version} 已核准。`);
    else {
      lines.push(`${RELEASE.version} 尚未達到上線 / 發版條件：`);
      left.forEach((a) => lines.push(`• 驗收標準未通過：${a.text}${a.task ? `（相依 ${a.task}）` : ""}`));
      vul.forEach((x) => lines.push(`• ${x.artifact} 有 1 個「適用」的 ${x.sev} 弱點（${x.cve}），Zero-Touch Remediation 已開 MR ${ZTR[0].mr} 待審`));
      lines.push(`• 變更單 ${CHANGE.id} 已通過審查；證據包可在「發版閘門」一鍵檢視`);
    }
  } else if (id === "risk") {
    const b = tasks.filter((t) => t.status === "blocked");
    lines.push(`目前有 ${b.length} 張卡關單、${flagCount} 張被標記阻塞旗標：`);
    b.slice(0, 5).forEach((t) => lines.push(`• ${t.key} ${t.title}（${t.assignee}）`));
    lines.push(`另有 ${tasks.filter(isOverdue).length} 張已逾期未完成。`);
  } else if (id === "load") {
    const rank = PEOPLE.map((p) => ({ p, n: tasks.filter((t) => t.assignee === p.name && t.status !== "done").length }))
      .sort((a, b) => b.n - a.n).slice(0, 4);
    lines.push("未完成任務數排行：");
    rank.forEach((r) => lines.push(`• ${r.p.name}（${r.p.title}）${r.n} 張`));
  } else {
    const m = MODULES.find((x) => question.includes(x.name.replace(/ .*/, "")));
    const part = [...VEHICLE_PARTS, ...CHARGER_PARTS].find((p) => question.includes(p.name.slice(0, 2)));
    if (m || part) {
      const mid = m?.id ?? part!.module;
      const h = moduleHealth(tasks, mid);
      lines.push(`「${m?.name ?? part!.name}」整體完成度 ${part ? partProgress(part) : h.pct}%。`);
      lines.push(`相關 Jira 單 ${h.count} 張，卡關 ${h.blocked}、逾期 ${h.overdue}。`);
      tasks.filter((t) => t.module === mid && t.status !== "done").slice(0, 4)
        .forEach((t) => lines.push(`• ${t.key} ${t.title} — ${statusOf(t.status).label}`));
    } else {
      lines.push("我在 Jira 與 Confluence 中沒有找到明確對應的內容。");
      lines.push("可以試著問：Pipeline 失敗處理、發版狀態、卡關風險、人力負載或某個零件的進度。");
    }
  }
  return lines;
}
