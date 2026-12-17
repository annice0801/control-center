// 交付管線（GitLab CI + Duo 根因分析）、JFrog 制品與 Xray、發版證據包 —— 全部為示範資料

export type JobStatus = "passed" | "failed" | "skipped" | "running";
export type Job = { name: string; status: JobStatus; dur: string; detail?: string };
export type Stage = { name: string; zh: string; jobs: Job[] };

// 失敗的 main pipeline #9934（09:07 告警）
const EV_FAILED_PIPELINE = {
  id: 9934, ref: "main", commit: "a91f3c2", trigger: "MR !476 合併（楊子軒）", started: "09:02", failedAt: "09:07",
  stages: [
    { name: "build", zh: "建置", jobs: [
      { name: "build:bms-firmware", status: "passed", dur: "3m12s" },
      { name: "build:ocpp-gateway", status: "passed", dur: "1m48s" },
      { name: "build:app-backend", status: "passed", dur: "2m05s" },
      { name: "build:ota-delta", status: "passed", dur: "0m54s" },
    ] },
    { name: "test", zh: "測試", jobs: [
      { name: "test:bms-unit", status: "passed", dur: "1m31s", detail: "1,284 passed" },
      { name: "test:hil-can-regression", status: "passed", dur: "4m02s", detail: "212 / 212" },
      { name: "test:ota-signature", status: "failed", dur: "2m14s", detail: "38 failed · CERT_EXPIRED" },
      { name: "test:app-e2e", status: "passed", dur: "3m40s", detail: "96 passed" },
    ] },
    { name: "scan", zh: "掃描", jobs: [
      { name: "scan:sast", status: "skipped", dur: "—" },
      { name: "scan:xray", status: "skipped", dur: "—" },
    ] },
    { name: "deploy", zh: "部署", jobs: [
      { name: "deploy:staging（OpenShift）", status: "skipped", dur: "—" },
      { name: "promote:artifactory", status: "skipped", dur: "—" },
    ] },
  ] as Stage[],
};

// 修復後的 pipeline #9935
const EV_FIXED_PIPELINE = {
  ...EV_FAILED_PIPELINE, id: 9935, commit: "c04be71", trigger: "Fix Pipeline（Rovo MCP 代 楊子軒 觸發，經人工核准）", started: "09:16", failedAt: "",
  stages: EV_FAILED_PIPELINE.stages.map((s) => ({
    ...s,
    jobs: s.jobs.map((j) => ({
      ...j,
      status: "passed" as JobStatus,
      dur: j.dur === "—" ? (s.name === "scan" ? "2m20s" : "1m35s") : j.dur,
      detail: j.name === "test:ota-signature" ? "38 passed" : j.name === "scan:xray" ? "0 Critical / 0 High" : j.detail,
    })),
  })),
};

const EV_DUO_RCA = {
  job: "test:ota-signature",
  summary: "測試用 OTA 簽章憑證 ota-test-signing.pem 已於 12/16 23:59 到期，verify() 回傳 CERT_EXPIRED，38 個簽章驗證測試全部失敗。產品程式碼沒有問題。",
  evidence: [
    "[09:06:41] OtaSignatureTest > verifyDeltaPackage FAILED",
    "[09:06:41]   SignatureError: CERT_EXPIRED (notAfter=2026-12-16T23:59:59+08:00)",
    "[09:06:42] 38 tests completed, 38 failed",
    "[09:07:03] ERROR: Job failed: exit code 1",
  ],
  fix: "從 Vault 輪替測試簽章憑證（有效期 90 天），並在 pre-test 加入「憑證 30 天內到期即告警」檢查。",
  diff: [
    "  ota-test:",
    "-   cert: ci/certs/ota-test-signing.pem",
    "+   cert: vault://ci/ota/test-signing   # 自動輪替",
    "+ pre_test:",
    "+   - scripts/check-cert-expiry.sh --warn-days 30",
  ],
  confidence: 92,
  related: "PIR-2026-019：OTA 差分包簽章憑證過期（同類事故）",
};

// ---------- JFrog Artifactory + Xray ----------
const EV_ARTIFACTS = [
  { name: "bms-firmware", version: "2.4.0", repo: "ev-firmware-local", build: "#9935", sha: "3f9a…e21c", stage: "staging" },
  { name: "ocpp-gateway", version: "2.4.0", repo: "docker-prod-local", build: "#9935", sha: "b71d…09fa", stage: "staging" },
  { name: "app-backend", version: "2.4.0", repo: "docker-prod-local", build: "#9935", sha: "e02c…7741", stage: "dev" },
  { name: "ota-delta", version: "2.4.0", repo: "ota-generic-local", build: "#9935", sha: "9c44…a3b0", stage: "staging" },
] ;
export const PROMO_STAGES = ["dev", "staging", "prod"] as const;

export type XrayFinding = {
  cve: string; pkg: string; sev: "Critical" | "High" | "Medium" | "Low"; artifact: string;
  applicable: boolean; reason: string; fixed?: string;
};
const EV_XRAY: XrayFinding[] = [
  { cve: "CVE-2026-1147", pkg: "protobuf-java 3.21.7", sev: "High", artifact: "app-backend", applicable: true, reason: "程式有呼叫受影響的 parseFrom()，可被觸發", fixed: "3.25.5" },
  { cve: "CVE-2026-0921", pkg: "openssl 3.0.13", sev: "Medium", artifact: "bms-firmware", applicable: false, reason: "受影響的 PKCS#12 解析未被編入韌體" },
  { cve: "CVE-2025-4417", pkg: "lodash 4.17.20", sev: "Medium", artifact: "app-backend", applicable: false, reason: "僅在建置期使用，不在執行期映像中" },
  { cve: "CVE-2025-3310", pkg: "busybox 1.36.0", sev: "Low", artifact: "ocpp-gateway", applicable: false, reason: "未開放受影響的 telnetd 元件" },
];

// Zero-Touch Remediation：自動開 MR 升級有漏洞的依賴
const EV_ZTR = [
  { at: "12/17 08:12", pkg: "protobuf-java", from: "3.21.7", to: "3.25.5", cve: "CVE-2026-1147", mr: "!479", status: "待 Tech Lead 審查" },
  { at: "12/15 22:40", pkg: "jackson-databind", from: "2.15.2", to: "2.17.1", cve: "CVE-2025-5203", mr: "!468", status: "已合併" },
  { at: "12/12 03:05", pkg: "netty-codec-http", from: "4.1.100", to: "4.1.115", cve: "CVE-2025-2970", mr: "!452", status: "已合併" },
];

// ---------- 發版證據包 ----------
const EV_CHANGE = {
  id: "CHG-2026-1217", system: "Jira Service Management", risk: "中", cab: "12/16 CAB 會議已核准",
  window: "12/18（五）22:00–23:00", rollback: "OTA 回滾至 v2.3.4（已演練 12/10）", owner: "楊子軒",
};
const EV_RELEASE_NOTES = {
  title: "v2.4.0 Release Notes — 智慧充電排程 + OCPP 遠端啟停", space: "EV 平台 / 發版", version: 8, updated: "12/16 18:20", author: "林雅婷",
  rovo: "新增離峰自動充電排程與 OCPP 2.0.1 遠端啟停；修補 CVE-2026-1147；OTA 差分包須通過簽章驗證才可安裝。已知限制：舊款 OBU 需先升級至 v2.3.x。",
};
const EV_TEST_SUMMARY = [
  { suite: "BMS 單元測試", passed: 1284, total: 1284 },
  { suite: "HIL CAN 回歸", passed: 212, total: 212 },
  { suite: "OTA 簽章驗證", passed: 38, total: 38, needFix: true },
  { suite: "App E2E", passed: 96, total: 96 },
];

// ---------- 09:07 事件劇本（值班視角、AI 指令、Fix Pipeline 共用） ----------
export type IncidentScript = {
  taskKey: string; taskTitle: string; assignee: string; primary: string; backup: string; pm: string;
  failedRun: number; fixRun: number; failJob: string; runbook: string; artifact: string;
  question: string; summary: string;
  timeline: { t: string; icon: string; who: string; text: string; phase?: "approve" | "fixed"; tone: string }[];
  answer: string[]; comment: string;
};
const EV_INCIDENT: IncidentScript = {
  taskKey: "CC-206", taskTitle: "OTA 差分包簽章驗證", assignee: "黃冠宇", primary: "黃冠宇", backup: "楊子軒", pm: "林雅婷",
  failedRun: 9934, fixRun: 9935, failJob: "test:ota-signature", runbook: "RB-OTA-07", artifact: "ota-delta-2.4.0.pkg",
  question: "09:07 main Pipeline 失敗了，怎麼處理？", summary: "09:07 main Pipeline 失敗的處理經過：AI 調查、人工核准、自動恢復",
  timeline: [
    { t: "09:07", icon: "alert", who: "GitLab CI", text: "main Pipeline #9934 失敗（test:ota-signature）；Jira 規則自動把 CC-206 轉為 Blocked", tone: "#ef4444" },
    { t: "09:07", icon: "pager", who: "告警", text: "Teams 值班頻道通知：主值班 黃冠宇、備援 楊子軒（Incident Commander）", tone: "#f59e0b" },
    { t: "09:08", icon: "sparkles", who: "楊子軒 → AI 指令", text: "「main Pipeline 失敗了，怎麼處理？」", tone: "#a78bfa" },
    { t: "09:08", icon: "hub", who: "Rovo / GitLab / JFrog MCP", text: "4 次唯讀呼叫：runbook、失敗 Pipeline、Duo 根因、Xray 摘要（共 3,072 ms）", tone: "#38bdf8" },
    { t: "09:12", icon: "lock", who: "AI 提案", text: "建議輪替測試憑證並重跑；寫入動作停在「等待人工確認」", tone: "#f59e0b" },
    { t: "09:16", icon: "checkCircle", who: "楊子軒 核准", text: "以本人 GitLab 權限建立 Fix Pipeline #9935", phase: "approve", tone: "#22c55e" },
    { t: "09:21", icon: "rocket", who: "GitLab CI", text: "#9935 全數通過 → CC-206 自動轉 QA Testing，Jira 留言同步根因", phase: "fixed", tone: "#22c55e" },
  ],
  answer: [
    "09:07 main Pipeline #9934 失敗，失敗的是 test:ota-signature（38 個測試）。",
    "根因（GitLab Duo，信心 92%）：測試用 OTA 簽章憑證已到期，verify() 回傳 CERT_EXPIRED。產品程式碼沒有問題。",
    "Xray 確認制品沒有 Critical / High 弱點，屬於測試環境問題。",
    "依 runbook RB-OTA-07 輪替憑證後重跑；核准的寫入動作已執行，結果可在「交付管線」查看。",
  ],
  comment: "根因：測試用 OTA 簽章憑證到期（CERT_EXPIRED）。已啟動 Fix Pipeline #9935，通過後自動轉 QA。參考 RB-OTA-07、PIR-2026-019",
};

export type DeliveryData = {
  FAILED_PIPELINE: typeof EV_FAILED_PIPELINE; FIXED_PIPELINE: typeof EV_FAILED_PIPELINE; DUO_RCA: typeof EV_DUO_RCA;
  ARTIFACTS: typeof EV_ARTIFACTS; XRAY: XrayFinding[]; ZTR: typeof EV_ZTR; CHANGE: typeof EV_CHANGE;
  RELEASE_NOTES: typeof EV_RELEASE_NOTES; TEST_SUMMARY: { suite: string; passed: number; total: number; needFix?: boolean }[];
  INCIDENT: IncidentScript;
};
export const EV_DELIVERY: DeliveryData = {
  FAILED_PIPELINE: EV_FAILED_PIPELINE, FIXED_PIPELINE: EV_FIXED_PIPELINE, DUO_RCA: EV_DUO_RCA, ARTIFACTS: EV_ARTIFACTS, XRAY: EV_XRAY,
  ZTR: EV_ZTR, CHANGE: EV_CHANGE, RELEASE_NOTES: EV_RELEASE_NOTES, TEST_SUMMARY: EV_TEST_SUMMARY, INCIDENT: EV_INCIDENT,
};
export let FAILED_PIPELINE = EV_DELIVERY.FAILED_PIPELINE;
export let FIXED_PIPELINE = EV_DELIVERY.FIXED_PIPELINE;
export let DUO_RCA = EV_DELIVERY.DUO_RCA;
export let ARTIFACTS = EV_DELIVERY.ARTIFACTS;
export let XRAY = EV_DELIVERY.XRAY;
export let ZTR = EV_DELIVERY.ZTR;
export let CHANGE = EV_DELIVERY.CHANGE;
export let RELEASE_NOTES = EV_DELIVERY.RELEASE_NOTES;
export let TEST_SUMMARY = EV_DELIVERY.TEST_SUMMARY;
export let INCIDENT = EV_DELIVERY.INCIDENT;
export function setDeliveryData(d: DeliveryData) {
  FAILED_PIPELINE = d.FAILED_PIPELINE; FIXED_PIPELINE = d.FIXED_PIPELINE; DUO_RCA = d.DUO_RCA; ARTIFACTS = d.ARTIFACTS; XRAY = d.XRAY;
  ZTR = d.ZTR; CHANGE = d.CHANGE; RELEASE_NOTES = d.RELEASE_NOTES; TEST_SUMMARY = d.TEST_SUMMARY; INCIDENT = d.INCIDENT;
}
