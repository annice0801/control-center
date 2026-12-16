"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { moduleHealth, moduleName, todayOffset, type ModuleId } from "@/lib/data";
import { REPOS } from "@/lib/identity";
import { ToolTag } from "../ui";

type Step = { tool: string; text: string; ms?: number };

// 情境式行動按鈕：一鍵同時觸發 Jira 建單 + Confluence 掛流程圖 + GitLab 開分支 + 通知 Tech Lead
export default function McpAction({ module, slip = 0 }: { module: ModuleId; slip?: number }) {
  const { tasks, addTask, log } = useStore();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);

  const h = moduleHealth(tasks, module);
  const related = tasks.filter((t) => t.module === module);
  const blocked = related.find((t) => t.status === "blocked");
  const kind = blocked ? "異常" : h.overdue ? "逾期" : slip ? "時程風險" : "規格確認";
  const owner = (blocked ?? related.find((t) => t.status !== "done"))?.assignee ?? "楊子軒";
  const name = moduleName(module);
  const title = blocked ? `【異常】${name}：${blocked.title} 卡關處理`
    : kind === "逾期" ? `【逾期】${name}：逾期任務追蹤`
      : kind === "時程風險" ? `【時程風險】${name} 延後 ${slip} 天的調度方案`
        : `【規格確認】${name} 規格變更確認`;
  const tone = kind === "規格確認" ? "from-sky-500 to-indigo-500" : "from-rose-500 to-orange-500";

  function run() {
    const n = tasks.filter((t) => t.key.startsWith("CC-95")).length;
    const key = `CC-95${n}`;
    const branch = `feature/${key}-${module}-${kind === "規格確認" ? "spec" : "fix"}`;
    const list: Step[] = [
      { tool: "Jira", text: `建立 ${key}「${title}」並指派給 ${owner}` },
      { tool: "Confluence", text: `在「${name} ${kind}處理」頁面掛載 Remix 流程圖` },
      { tool: "GitLab", text: `在 ${REPOS[module] ?? "ev/platform"} 從 main 建立 ${branch}` },
      { tool: "Teams", text: "通知 Tech Lead 楊子軒（附 Jira、Confluence、Branch 連結）" },
    ];
    setSteps(list);
    setTotal(null);
    const start = performance.now();
    // 四個 MCP 呼叫並行送出
    const times = list.map(() => 280 + Math.round(Math.random() * 620));
    list.forEach((s, i) =>
      setTimeout(() => {
        setSteps((cur) => cur && cur.map((x, j) => (j === i ? { ...x, ms: times[i] } : x)));
        log({ tool: s.tool === "Teams" ? "Release" : s.tool, kind: "auto", text: `MCP：${s.text}` });
      }, times[i]),
    );
    setTimeout(() => {
      addTask({ key, title, assignee: owner, status: "todo", module, dueOffset: todayOffset() + 2, source: "Jira", priority: "Highest" });
      setTotal(Math.round(performance.now() - start));
    }, Math.max(...times) + 30);
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
      <div className="mb-2 flex items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 ${kind === "規格確認" ? "bg-sky-500/15 text-sky-300" : "bg-rose-500/15 text-rose-300"}`}>
          {kind === "規格確認" ? "規格確認" : `偵測到${kind}`}
        </span>
        <span className="text-slate-500">One-Click MCP Action</span>
      </div>
      <button
        onClick={run} disabled={!!steps && total === null}
        className={`w-full rounded-xl bg-gradient-to-r ${tone} px-3 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60`}
      >
        ⚡ 一鍵啟動{kind === "規格確認" ? "規格確認" : "解決"}流程
      </button>
      <p className="mt-1.5 text-[10px] text-slate-500">Jira 建單 + Confluence 掛流程圖 + GitLab 開分支 + 通知 Tech Lead</p>
      {steps && (
        <ul className="mt-2 space-y-1.5">
          {steps.map((s) => (
            <li key={s.tool} className="flex items-start gap-2 text-[11px]">
              <span className={s.ms ? "text-emerald-400" : "animate-pulse text-slate-500"}>{s.ms ? "✓" : "◌"}</span>
              <ToolTag tool={s.tool} />
              <span className="min-w-0 flex-1 text-slate-300">{s.text}</span>
              {s.ms && <span className="font-mono text-[10px] text-slate-500">{s.ms}ms</span>}
            </li>
          ))}
          {total !== null && <li className="cc-fade-up pt-1 text-[11px] font-medium text-emerald-300">全部完成，耗時 {(total / 1000).toFixed(2)} 秒（4 個 MCP 呼叫並行）</li>}
        </ul>
      )}
    </div>
  );
}
