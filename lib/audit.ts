import type { IncidentScript } from "./delivery";
// AI 動作稽核軌跡：每一次 MCP 呼叫（讀 / 寫）、誰核准、何時執行，全部留存並可匯出

export type AuditEntry = {
  id: number;
  at: number;                // 發生時間（毫秒）
  actor: string;             // 執行者（Rovo AI 代理或人員）
  onBehalfOf: string;        // 代表哪位使用者（OAuth 2.1 委派）
  server: string;            // MCP Server 或系統
  tool: string;              // 呼叫的工具
  op: "read" | "write" | "approve";
  scope: string;             // OAuth scope
  detail: string;
  status: "executed" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: number;
  ms?: number;
  ref?: string;              // 相關事件、卡片或 pipeline
  mode: "replay" | "live";   // 回放（示範資料）或實際連線
};

// 示範：今天 09:07 main pipeline 失敗的處理經過
export function seedAudit(now: number, inc: IncidentScript, lead: string, rca: string): AuditEntry[] {
  const d = new Date(now);
  const at = (h: number, m: number, s = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, s).getTime();
  const base = { actor: "Rovo AI 代理", onBehalfOf: lead, mode: "replay" as const, ref: `Pipeline #${inc.failedRun}` };
  const rows: Omit<AuditEntry, "id">[] = [
    { ...base, at: at(9, 7, 3), actor: "GitLab CI", onBehalfOf: "—", server: "GitLab", tool: "pipeline.failed", op: "write", scope: "—", detail: `main #${inc.failedRun} ${inc.failJob} 失敗 → 自動化規則將 ${inc.taskKey} 轉為 Blocked`, status: "executed" },
    { ...base, at: at(9, 8, 10), server: "Atlassian Rovo MCP", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", detail: `搜尋 runbook ${inc.runbook}`, status: "executed", ms: 412 },
    { ...base, at: at(9, 8, 11), server: "GitLab MCP", tool: "get_pipeline", op: "read", scope: "read_api", detail: `取得失敗 Pipeline #${inc.failedRun}`, status: "executed", ms: 286 },
    { ...base, at: at(9, 8, 13), server: "GitLab MCP", tool: "duo_root_cause_analysis", op: "read", scope: "read_api", detail: `Duo 根因：${rca}`, status: "executed", ms: 1840 },
    { ...base, at: at(9, 8, 14), server: "JFrog MCP", tool: "xray_summary", op: "read", scope: "read:xray", detail: `${inc.artifact}：0 Critical / 0 High`, status: "executed", ms: 534 },
  ];
  return rows.map((r, i) => ({ ...r, id: at(9, 7) * 100 + i }));
}

export function toCsv(rows: AuditEntry[]) {
  const head = ["時間", "執行者", "代表使用者", "Server / 系統", "工具", "讀寫", "OAuth scope", "內容", "狀態", "核准人", "核准時間", "耗時 ms", "關聯", "資料來源"];
  const t = (n?: number) => (n ? new Date(n).toLocaleString("zh-TW", { hour12: false }) : "");
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const body = rows.map((r) => [
    t(r.at), r.actor, r.onBehalfOf, r.server, r.tool, r.op, r.scope, r.detail, r.status, r.approvedBy, t(r.approvedAt), r.ms, r.ref,
    r.mode === "replay" ? "回放（示範資料）" : "實際連線",
  ].map(esc).join(","));
  return "﻿" + [head.map(esc).join(","), ...body].join("\n");
}

export function download(name: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
