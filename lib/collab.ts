// 卡片協作（Flag 阻塞、留言、決策）、外部廠商與緊急處理流程的資料模型
// 全部為模擬資料：廠商名稱、聯絡人、電話、Email 皆為虛構

import type { ModuleId } from "./data";

// ---------- Flag（紅旗阻塞） ----------
export type FlagReason = "spec" | "api" | "env" | "vendor" | "other";
export const FLAG_REASONS: { id: FlagReason; label: string; hint: string; icon: string }[] = [
  { id: "spec", label: "規格不清", hint: "需求 / 驗收標準有歧義，需 PM 確認", icon: "doc" },
  { id: "api", label: "等別組 API", hint: "相依的內部服務或介面尚未就緒", icon: "plug" },
  { id: "env", label: "環境異常", hint: "測試台架、CI Runner、OpenShift 環境故障", icon: "wrench" },
  { id: "vendor", label: "等外部廠商", hint: "零件、韌體、雲服務需廠商回覆", icon: "factory" },
  { id: "other", label: "其他", hint: "其他阻塞原因", icon: "more" },
];
export const reasonOf = (r: FlagReason) => FLAG_REASONS.find((x) => x.id === r)!;

export type Flag = {
  reason: FlagReason; note: string; by: string; mention: string[]; at: number;
  vendorId?: string; incidentId?: string;
};

// ---------- 留言 / 決策 / 系統歷程 ----------
export type CommentKind = "comment" | "decision" | "system";
export type Comment = {
  id: number; key: string; author: string; at: number; text: string;
  mentions: string[]; images: string[]; kind: CommentKind;
};

// ---------- 外部廠商 ----------
export type Vendor = {
  id: string; name: string; category: string; modules: ModuleId[];
  contact: { name: string; title: string; phone: string; email: string };
  hotline: string; escalation: string; // 24h 緊急窗口、升級窗口
  sla: { p1: string; p2: string; p3: string };
  contract: string; until: string; nda: boolean;
  score: { otd: number; ppm: number; grade: "A" | "B" | "C" };
  status: "ok" | "watch" | "risk"; backup?: string; note: string;
};

const EV_VENDORS: Vendor[] = [
  {
    id: "v-cell", name: "寧遠電芯科技", category: "電芯 / 電池模組", modules: ["battery", "bms"],
    contact: { name: "孫立群", title: "大客戶經理", phone: "02-2700-1188", email: "lq.sun@ningyuan-cell.example" },
    hotline: "0800-110-221（24h）", escalation: "品質處 林副總 0912-000-301",
    sla: { p1: "30 分鐘回應・4 小時到場", p2: "2 小時回應", p3: "1 工作天" },
    contract: "PA-2026-031", until: "2027-12-31", nda: true,
    score: { otd: 91, ppm: 180, grade: "B" }, status: "watch", backup: "v-cell2",
    note: "第 2 批電芯內阻偏高，已要求 8D；交期延後 6 天影響 BMS 驗證",
  },
  {
    id: "v-cell2", name: "長岳能源", category: "電芯（備援供應商）", modules: ["battery"],
    contact: { name: "簡雅雯", title: "業務專員", phone: "03-578-2201", email: "yw.chien@changyue-energy.example" },
    hotline: "03-578-2299", escalation: "業務處 蘇協理 0933-100-221",
    sla: { p1: "1 小時回應", p2: "4 小時回應", p3: "2 工作天" },
    contract: "PA-2026-058", until: "2027-06-30", nda: true,
    score: { otd: 96, ppm: 90, grade: "A" }, status: "ok",
    note: "已通過 PPAP，可在 2 週內切換 20% 用量",
  },
  {
    id: "v-afe", name: "聯準半導體", category: "BMS AFE 晶片 / 韌體 SDK", modules: ["bms", "eea"],
    contact: { name: "鄧凱文", title: "FAE 應用工程師", phone: "03-666-7300", email: "kevin.deng@lianzhun-semi.example" },
    hotline: "03-666-7399（FAE 專線）", escalation: "技術支援處 方經理 0928-551-002",
    sla: { p1: "1 小時回應", p2: "4 小時回應", p3: "2 工作天" },
    contract: "TA-2025-112", until: "2026-12-31", nda: true,
    score: { otd: 98, ppm: 12, grade: "A" }, status: "ok",
    note: "SDK v3.2 修正 SOC 校正 bug，預計週四釋出",
  },
  {
    id: "v-ota", name: "雲匯軟體服務", category: "OTA 雲端平台（SaaS）", modules: ["ota", "app"],
    contact: { name: "賴品妤", title: "客戶成功經理", phone: "02-8751-6600", email: "py.lai@cloudhub-ota.example" },
    hotline: "status.cloudhub-ota.example ・ 02-8751-6699", escalation: "SRE On-call（PagerDuty）",
    sla: { p1: "15 分鐘回應・99.95% 可用率", p2: "1 小時回應", p3: "8 小時回應" },
    contract: "SA-2026-007", until: "2027-03-31", nda: true,
    score: { otd: 99, ppm: 0, grade: "A" }, status: "ok",
    note: "差分包簽章 API 將於下月升版，需提前回歸測試",
  },
  {
    id: "v-power", name: "極馳電能", category: "充電樁功率模組 OEM", modules: ["power", "ocpp"],
    contact: { name: "曾建豪", title: "專案經理", phone: "07-355-8800", email: "jh.tseng@jichi-power.example" },
    hotline: "07-355-8899", escalation: "製造處 黃處長 0955-220-118",
    sla: { p1: "2 小時回應", p2: "8 小時回應", p3: "3 工作天" },
    contract: "PA-2026-044", until: "2027-09-30", nda: true,
    score: { otd: 84, ppm: 420, grade: "C" }, status: "risk",
    note: "SiC 功率元件缺料，交期延後 3 週；需啟動替代料評估",
  },
  {
    id: "v-lab", name: "安驗國際檢測", category: "第三方驗證實驗室（UN38.3 / ISO 26262）", modules: ["integration", "battery"],
    contact: { name: "Dr. Weber", title: "功能安全稽核員", phone: "02-2655-4400", email: "weber@anyan-testlab.example" },
    hotline: "02-2655-4400 #9", escalation: "實驗室主管 邱博士",
    sla: { p1: "4 小時回應", p2: "1 工作天", p3: "3 工作天" },
    contract: "SV-2026-019", until: "2026-12-31", nda: true,
    score: { otd: 95, ppm: 0, grade: "A" }, status: "ok",
    note: "電池包 UN38.3 檔期：下週三，延後需重新排隊 4 週",
  },
];


// ---------- 緊急處理流程 ----------
export type Severity = "P1" | "P2" | "P3" | "P4";
export type SeverityInfo = { label: string; when: string; respond: string; workaround: string; notify: string; color: string; respondMin: number };
const EV_SEVERITY: Record<Severity, { label: string; when: string; respond: string; workaround: string; notify: string; color: string; respondMin: number }> = {
  P1: { label: "P1 緊急", when: "產線停擺、安全風險、量產 SOP 受威脅", respond: "15 分鐘", workaround: "4 小時", notify: "總經理、PM、專案經理、Tech Lead、採購", color: "#ef4444", respondMin: 15 },
  P2: { label: "P2 高", when: "關鍵路徑阻塞、整車整合測試停擺", respond: "1 小時", workaround: "1 工作天", notify: "PM、專案經理、Tech Lead", color: "#f59e0b", respondMin: 60 },
  P3: { label: "P3 中", when: "單一功能受影響、有暫行做法", respond: "4 小時", workaround: "3 工作天", notify: "PM、模組負責人", color: "#38bdf8", respondMin: 240 },
  P4: { label: "P4 低", when: "一般詢問、文件或非急迫問題", respond: "1 工作天", workaround: "下個迭代", notify: "模組負責人", color: "#94a3b8", respondMin: 480 },
};

export const IR_STEPS: { title: string; owner: string; desc: string; tool: string }[] = [
  { title: "偵測與標記", owner: "RD", desc: "在 Jira 卡片標記阻塞旗標、@PM 說明原因與影響", tool: "Jira" },
  { title: "分級與通報", owner: "Incident Commander（Tech Lead）", desc: "確認 P1–P4 等級，依等級自動通知對應主管（Teams + Email）", tool: "Teams" },
  { title: "聯繫外部廠商", owner: "採購 + 模組負責人", desc: "撥打廠商 24h 緊急窗口，依合約 SLA 計時；逾時自動升級到廠商主管", tool: "Oracle ERP" },
  { title: "暫行對策", owner: "模組負責人", desc: "Workaround / 降版 / 切換備援廠商 / 調整關鍵路徑（What-If）", tool: "Jira" },
  { title: "根因與 8D", owner: "廠商 + 品保", desc: "廠商提交 8D 報告與矯正預防措施，附件掛在卡片", tool: "Confluence" },
  { title: "結案與 PIR", owner: "PM", desc: "Confluence 事後檢討（PIR）、更新廠商評分與風險清單", tool: "Confluence" },
];

export type Incident = {
  id: string; title: string; severity: Severity; vendorId?: string; taskKey?: string;
  openedAt: number; openedBy: string; step: number; closedAt?: number;
  timeline: { at: number; by: string; text: string }[];
};

// ---------- 初始示範資料（相對「現在」的時間） ----------
export const H = 3600_000;
function seedCollabEV(now: number): CollabSeed {
  const flags: Record<string, Flag> = {
    "CC-202": { reason: "env", note: "HIL 台架 #2 的 CAN 介面卡掉線，過溫保護測試無法跑", by: "張家豪", mention: ["林雅婷", "楊子軒"], at: now - 5 * H },
    "CC-205": { reason: "api", note: "等雲端組的車輛狀態 API v2（/vehicles/{vin}/state），目前只有 mock", by: "黃冠宇", mention: ["林雅婷"], at: now - 26 * H },
    "CC-201": { reason: "vendor", note: "AFE 晶片 SDK 的 SOC 校正有 bug，需聯準半導體提供修正版", by: "張家豪", mention: ["林雅婷"], at: now - 3 * H, vendorId: "v-afe", incidentId: "INC-031" },
  };
  let id = 1;
  const c = (key: string, author: string, ago: number, text: string, kind: CommentKind = "comment", mentions: string[] = [], images: string[] = []): Comment =>
    ({ id: id++, key, author, at: now - ago * H, text, kind, mentions, images });
  const comments: Comment[] = [
    c("CC-202", "系統", 5, "張家豪 標記阻塞旗標（環境異常）並 @林雅婷 @楊子軒", "system"),
    c("CC-202", "張家豪", 5, "@林雅婷 @楊子軒 HIL 台架 #2 的 CAN 卡從早上開始掉線，log 附在下面。過溫保護 3 個測試案例卡住。", "comment", ["林雅婷", "楊子軒"], [shot("CAN bus-off ×14", "#ef4444")]),
    c("CC-202", "楊子軒", 4, "先借用台架 #3（下午 2–6 點空檔），我請 IT 換卡。"),
    c("CC-202", "林雅婷", 3.5, "決策：本週先在台架 #3 驗過溫保護，驗收日不變；台架 #2 修好後補跑回歸。", "decision"),
    c("CC-205", "系統", 26, "黃冠宇 標記阻塞旗標（等別組 API）並 @林雅婷", "system"),
    c("CC-205", "黃冠宇", 26, "@林雅婷 雲端組說 API v2 下週一才上 staging，App 充電排程頁面沒辦法串真資料。", "comment", ["林雅婷"]),
    c("CC-205", "林雅婷", 20, "我跟雲端組確認了：週五先給 OpenAPI spec + 錄好的回應範例。", "comment"),
    c("CC-205", "林雅婷", 19, "決策：App 先用 contract test（依 OpenAPI spec）開發，API 上線後再跑整合測試；Demo 改用 mock server。", "decision"),
    c("CC-201", "系統", 3, "張家豪 標記阻塞旗標（等外部廠商：聯準半導體）並 @林雅婷", "system"),
    c("CC-201", "張家豪", 3, "@林雅婷 SDK v3.1 的 SOC 在 15% 以下會跳動 ±4%，已開 case 給聯準 FAE。", "comment", ["林雅婷"], [shot("SOC 曲線跳動 ±4%", "#f59e0b")]),
    c("CC-201", "系統", 2.8, "已啟動緊急處理流程 INC-031（P2）", "system"),
  ];
  const incidents: Incident[] = [
    {
      id: "INC-031", title: "AFE SDK SOC 校正錯誤，BMS 估算跳動", severity: "P2", vendorId: "v-afe", taskKey: "CC-201",
      openedAt: now - 2.8 * H, openedBy: "張家豪", step: 3,
      timeline: [
        { at: now - 2.8 * H, by: "張家豪", text: "由卡片 CC-201 的阻塞旗標啟動緊急處理" },
        { at: now - 2.6 * H, by: "楊子軒", text: "確認為 P2（關鍵路徑：BMS → 電池系統 → 整車整合測試），已通知 PM 與專案經理" },
        { at: now - 2.2 * H, by: "劉建宏", text: "已電話聯繫聯準 FAE 鄧凱文，廠商承諾週四前提供 SDK v3.2" },
      ],
    },
    {
      id: "INC-029", title: "SiC 功率元件缺料，充電樁功率模組交期延後", severity: "P1", vendorId: "v-power",
      openedAt: now - 50 * H, openedBy: "劉建宏", step: 3,
      timeline: [
        { at: now - 50 * H, by: "劉建宏", text: "極馳電能通知 SiC 缺料，交期延後 3 週" },
        { at: now - 49.5 * H, by: "陳柏翰", text: "升級為 P1，通知總經理；What-If 推算 SOP 延後 9 天" },
        { at: now - 46 * H, by: "劉建宏", text: "廠商 15 分鐘內回應，提供替代料清單" },
        { at: now - 30 * H, by: "何承恩", text: "暫行對策：前 50 台改用替代 MOSFET 設計，啟動降額驗證" },
      ],
    },
  ];
  return { flags, comments, incidents };
}

// 示範用「截圖」：以 SVG 產生的示意圖（data URL）
export function shot(label: string, color: string, caption = "capture · HIL-02 · CANalyzer") {
  const bars = Array.from({ length: 22 }, (_, i) => {
    const h = 20 + Math.round(Math.abs(Math.sin(i * 1.7)) * 50);
    return `<rect x="${12 + i * 13}" y="${100 - h}" width="8" height="${h}" fill="${i % 5 === 3 ? color : "#38bdf8"}" opacity="0.85"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="140"><rect width="320" height="140" fill="#0b1220"/><text x="12" y="22" fill="#94a3b8" font-size="12" font-family="monospace">${label}</text>${bars}<line x1="0" y1="100" x2="320" y2="100" stroke="#334155"/><text x="12" y="126" fill="#475569" font-size="10" font-family="monospace">${caption}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export const fmtAgo = (at: number, now = Date.now()) => {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return "剛剛";
  if (m < 60) return `${m} 分鐘前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小時前`;
  return `${Math.floor(h / 24)} 天前`;
};
export const fmtTime = (at: number) =>
  new Date(at).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export type CollabSeed = { flags: Record<string, Flag>; comments: Comment[]; incidents: Incident[] };
export type CollabData = { VENDORS: Vendor[]; SEVERITY: Record<Severity, SeverityInfo>; seedCollab: (now: number) => CollabSeed };
export const EV_COLLAB: CollabData = { VENDORS: EV_VENDORS, SEVERITY: EV_SEVERITY, seedCollab: seedCollabEV };

// 目前產業的廠商、分級定義與示範種子（切換產業時替換）
export let VENDORS = EV_COLLAB.VENDORS;
export let SEVERITY = EV_COLLAB.SEVERITY;
export let seedCollab = EV_COLLAB.seedCollab;
export function setCollabData(d: CollabData) { VENDORS = d.VENDORS; SEVERITY = d.SEVERITY; seedCollab = d.seedCollab; }
export const vendorOf = (id?: string) => VENDORS.find((v) => v.id === id);
