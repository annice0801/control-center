// MCP（Model Context Protocol）呼叫軌跡與工具連線狀態
// 誠實標示：目前沒有連到真實的 MCP Server，所有回應都是「回放模式」預錄的示範資料。

// ---------- 工具連線狀態 ----------
export type ConnStatus = "live" | "replay" | "sim" | "off";
export const CONN_LABEL: Record<ConnStatus, { text: string; dot: string; tip: string }> = {
  live: { text: "已連線", dot: "#22c55e", tip: "實際連線中，資料即時讀寫" },
  replay: { text: "回放", dot: "#a78bfa", tip: "回放模式：重播預錄的 MCP 回應（示範資料），未連到真實環境" },
  sim: { text: "模擬", dot: "#f59e0b", tip: "以本機模擬資料呈現，未串接 API" },
  off: { text: "未連線", dot: "#64748b", tip: "尚未設定連線" },
};

export const TOOLS: { id: string; tier: "primary" | "secondary"; status: ConnStatus; via: string }[] = [
  { id: "Jira", tier: "primary", status: "replay", via: "Atlassian Rovo MCP" },
  { id: "Confluence", tier: "primary", status: "replay", via: "Atlassian Rovo MCP" },
  { id: "GitLab", tier: "primary", status: "replay", via: "GitLab MCP（含 Duo）" },
  { id: "JFrog", tier: "primary", status: "replay", via: "JFrog MCP（Artifactory / Xray）" },
  { id: "GitHub", tier: "secondary", status: "sim", via: "Webhook 模擬" },
  { id: "Red Hat", tier: "secondary", status: "sim", via: "OpenShift 狀態模擬" },
  { id: "Oracle", tier: "secondary", status: "off", via: "ERP / PLM 尚未串接" },
];

// ---------- MCP Server ----------
export type ServerId = "rovo" | "gitlab" | "jfrog";
export const SERVERS: Record<ServerId, { name: string; short: string; color: string; endpoint: string }> = {
  rovo: { name: "Atlassian Rovo MCP", short: "Rovo MCP", color: "#2684ff", endpoint: "mcp.atlassian.com/v1/sse" },
  gitlab: { name: "GitLab MCP", short: "GitLab MCP", color: "#fc6d26", endpoint: "gitlab.example.com/api/v4/mcp" },
  jfrog: { name: "JFrog MCP", short: "JFrog MCP", color: "#40be46", endpoint: "jfrog.example.io/mcp" },
};

export type McpOp = "read" | "write";
export type McpAction = "fixPipeline" | "jiraComment" | "confluenceDraft";
export type McpStep = {
  server: ServerId; tool: string; op: McpOp; scope: string;
  label: string; result: string; ms: number; action?: McpAction;
};

export type Scenario = { id: string; match: RegExp; title: string; steps: McpStep[] };

const EV_SCENARIOS: Scenario[] = [
  {
    id: "oncall", match: /pipeline|失敗|09:07|值班|修|runbook|事件/i, title: "09:07 main Pipeline 失敗的處理",
    steps: [
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋 runbook：OTA 簽章驗證失敗", result: "命中 RB-OTA-07《OTA 簽章憑證輪替》與 PIR-2026-019", ms: 412 },
      { server: "gitlab", tool: "get_pipeline", op: "read", scope: "read_api", label: "取得失敗 Pipeline #9934（main）", result: "test 階段 test:ota-signature 失敗，38 個測試 CERT_EXPIRED", ms: 286 },
      { server: "gitlab", tool: "duo_root_cause_analysis", op: "read", scope: "read_api", label: "Duo 根因分析 job 日誌", result: "測試簽章憑證 12/16 23:59 到期；信心 92%", ms: 1840 },
      { server: "jfrog", tool: "xray_summary", op: "read", scope: "read:xray", label: "查 Xray 弱點摘要（ota-delta-2.4.0.pkg）", result: "0 Critical / 0 High；1 Medium 經情境分析判定不適用", ms: 534 },
      { server: "rovo", tool: "jira_get_issue", op: "read", scope: "read:jira-work", label: "讀取 CC-206 狀態", result: "已被自動化規則轉為 Blocked，負責人黃冠宇", ms: 198 },
      { server: "gitlab", tool: "create_pipeline", op: "write", scope: "api", label: "啟動 Fix Pipeline：輪替測試憑證後重跑", result: "Pipeline #9935 已建立並開始執行", ms: 640, action: "fixPipeline" },
      { server: "rovo", tool: "jira_add_comment", op: "write", scope: "write:jira-work", label: "在 CC-206 留言根因與修復連結並 @林雅婷", result: "留言已新增", ms: 322, action: "jiraComment" },
    ],
  },
  {
    id: "release", match: /發版|release|v2|核准/i, title: "v2.4.0 發版就緒度",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：Epic CC-400 的驗收標準與子任務", result: "5 項驗收標準，4 項通過；CC-206 未完成", ms: 352 },
      { server: "gitlab", tool: "list_merge_requests", op: "read", scope: "read_api", label: "列出 v2.4.0 的 MR 與風險", result: "4 個 MR，2 個觸及關鍵路徑（!476、!471）", ms: 268 },
      { server: "jfrog", tool: "xray_summary", op: "read", scope: "read:xray", label: "查 4 個制品的 Xray 結果", result: "app-backend 有 1 個 High（適用），其餘無", ms: 611 },
      { server: "rovo", tool: "confluence_get_page", op: "read", scope: "read:confluence-content.all", label: "讀取 v2.4.0 發版說明草稿", result: "《v2.4.0 Release Notes》最後更新 12/16", ms: 289 },
      { server: "rovo", tool: "confluence_update_page", op: "write", scope: "write:confluence-content", label: "把就緒度摘要寫入發版說明「待辦」段落", result: "頁面版本 v7 → v8", ms: 455, action: "confluenceDraft" },
    ],
  },
  {
    id: "risk", match: /卡關|風險|block|阻塞/i, title: "本週卡關風險",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：status = Blocked OR flagged = Impediment", result: "找到卡關與旗標卡片", ms: 337 },
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋相關 runbook 與事後檢討", result: "3 份相關文件", ms: 402 },
      { server: "gitlab", tool: "list_pipelines", op: "read", scope: "read_api", label: "列出最近失敗的 Pipeline", result: "main #9934 失敗（test:ota-signature）", ms: 245 },
    ],
  },
  {
    id: "load", match: /誰|最多|負載|人力/i, title: "人力負載",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：statusCategory != Done，依負責人分組", result: "14 位成員的未完成任務", ms: 318 },
    ],
  },
  {
    id: "module", match: /.*/, title: "模組 / 零件查詢",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：依模組查詢相關卡片", result: "相關卡片與狀態", ms: 301 },
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋模組規格與 runbook", result: "相關文件", ms: 377 },
    ],
  },
];

const EV_SUGGEST = ["09:07 main Pipeline 失敗了，怎麼處理？", "v2.4.0 可以發版嗎？", "本週有哪些卡關風險？", "誰的未完成任務最多？", "電池系統進度如何？"];

export type McpData = { SCENARIOS: Scenario[]; SUGGEST: string[] };
export const EV_MCP: McpData = { SCENARIOS: EV_SCENARIOS, SUGGEST: EV_SUGGEST };
export let SCENARIOS = EV_MCP.SCENARIOS;
export let SUGGEST = EV_MCP.SUGGEST;
export function setMcpData(d: McpData) { SCENARIOS = d.SCENARIOS; SUGGEST = d.SUGGEST; }

export const scenarioFor = (q: string) => SCENARIOS.find((s) => s.match.test(q)) ?? SCENARIOS[SCENARIOS.length - 1];

// OAuth 2.1 委派授權：MCP 以使用者本人的 token 呼叫，權限不會超過使用者在該工具的權限
export const authLine = (who: string) => `OAuth 2.1 · 代表 ${who}（沿用使用者權限）`;
