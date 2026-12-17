// 金融產業示範資料：行動銀行 App、API Gateway、支付服務 PAY-API、核心帳務、風控、OTP 簡訊
// 全部為虛構示範資料：銀行、廠商、人員、電話、Email 皆非真實

import { EV_CORE, makeTask as T, type CoreData, type Part, type Phase, type RoleId } from "./data";
import { H, shot, type CollabData, type CollabSeed, type Comment, type CommentKind, type Vendor } from "./collab";
import type { DeliveryData, IncidentScript, JobStatus, Stage, XrayFinding } from "./delivery";
import type { McpData, Scenario } from "./mcp";
import type { Doc } from "./docs";

// ---------- 職位（沿用同一組職位代號，換成金融業的職稱與範圍） ----------
const ROLES: CoreData["ROLES"] = [
  { id: "gm", title: "資訊長 CIO", en: "Chief Information Officer", icon: "star", person: "沈志遠", scope: "all", tools: ["Jira", "Oracle ERP", "Confluence"], desc: "數位通路、核心系統與資安風險總覽" },
  { id: "pm", title: "產品經理 PM/PO", en: "Product Manager / Product Owner", icon: "diamond", person: "許雅雯", scope: ["pm", "sw", "hw"], tools: ["Jira", "Confluence", "Rovo"], desc: "行動銀行需求、驗收標準與上線進度" },
  { id: "projm", title: "專案經理", en: "Project Manager", icon: "board", person: "羅俊傑", scope: "all", tools: ["Jira", "Confluence", "GitLab"], desc: "里程碑、SIT / UAT 排程與跨系統相依" },
  { id: "hw", title: "SRE / 維運工程師", en: "Site Reliability Engineer", icon: "server", person: "鍾承翰", scope: ["hw"], tools: ["Jira", "Red Hat OpenShift", "Confluence"], desc: "API Gateway、容量、SLO 與測試環境" },
  { id: "sw", title: "軟體工程師", en: "Software Engineer", icon: "code", person: "吳冠霖", scope: ["sw"], tools: ["Jira", "GitLab", "GitHub", "Red Hat OpenShift"], desc: "PAY-API 看板、MR、CI 與自動化流轉" },
  { id: "release", title: "Tech Lead / 發版", en: "Release Manager", icon: "rocket", person: "江柏宇", scope: ["sw", "release"], tools: ["Jira", "GitLab", "JFrog Xray", "Confluence"], desc: "跨工具聚合工作台與核准上線" },
  { id: "purchasing", title: "採購 / 委外管理", en: "Procurement & Outsourcing", icon: "cart", person: "蘇怡安", scope: ["purchasing", "hw"], tools: ["Oracle ERP", "Jira"], desc: "委外合約、簡訊通道與 HSM 採購" },
  { id: "sales", title: "通路業務", en: "Channel Sales", icon: "target", person: "葉家豪", scope: ["sales"], tools: ["Oracle CX", "Jira"], desc: "企業金融 API 與合作通路上線承諾" },
  { id: "audit", title: "稽核 / 法遵", en: "Audit & Compliance", icon: "audit", person: "邱淑惠", scope: "all", tools: ["Jira", "JFrog Xray", "GitLab"], desc: "金管會法遵、資安稽核與 AI 軌跡" },
  { id: "hr", title: "人資", en: "Human Resources", icon: "users", person: "林佩君", scope: ["hr"], tools: ["Oracle HCM", "Jira"], desc: "人力負載、招募與訓練" },
];

const PEOPLE: CoreData["PEOPLE"] = [
  { name: "許雅雯", team: "pm", title: "產品經理・行動銀行" },
  { name: "羅俊傑", team: "projm", title: "專案經理" },
  { name: "鍾承翰", team: "hw", title: "SRE・API Gateway / 容器平台" },
  { name: "陳怡伶", team: "hw", title: "DBA・核心帳務維運" },
  { name: "黃士峰", team: "hw", title: "資安工程師・風控 / WAF" },
  { name: "吳冠霖", team: "sw", title: "軟體工程師・PAY-API" },
  { name: "張詠晴", team: "sw", title: "軟體工程師・行動銀行 App" },
  { name: "李宗翰", team: "sw", title: "QA 工程師" },
  { name: "江柏宇", team: "release", title: "Tech Lead / Release Manager" },
  { name: "蘇怡安", team: "purchasing", title: "委外管理專員" },
  { name: "葉家豪", team: "sales", title: "通路業務經理" },
  { name: "邱淑惠", team: "audit", title: "稽核專員" },
  { name: "林佩君", team: "hr", title: "人資經理" },
  { name: "沈志遠", team: "gm", title: "資訊長" },
];

// ---------- 模組（每個節點綁定一條 JQL） ----------
const MODULES: CoreData["MODULES"] = [
  { id: "auth", name: "身分驗證 FIDO", x: 8, y: 14 },
  { id: "app", name: "行動銀行 App", x: 8, y: 46 },
  { id: "web", name: "網路銀行", x: 8, y: 80 },
  { id: "otp", name: "OTP 簡訊", x: 30, y: 10 },
  { id: "gateway", name: "API Gateway", x: 30, y: 46 },
  { id: "notify", name: "推播通知", x: 30, y: 86 },
  { id: "pay", name: "支付服務 PAY-API", x: 53, y: 22 },
  { id: "risk", name: "風控引擎", x: 53, y: 56 },
  { id: "aml", name: "洗錢防制 AML", x: 53, y: 88 },
  { id: "core", name: "核心帳務", x: 73, y: 24 },
  { id: "recon", name: "對帳批次", x: 73, y: 72 },
  { id: "sit", name: "整合測試 SIT/UAT", x: 86, y: 48 },
  { id: "golive", name: "上線 Go-Live", x: 96, y: 48 },
];
const EDGES: CoreData["EDGES"] = [
  ["app", "gateway"], ["web", "gateway"], ["auth", "gateway"], ["otp", "auth"], ["otp", "pay"], ["gateway", "pay"],
  ["gateway", "risk"], ["pay", "risk"], ["pay", "core"], ["pay", "notify"], ["risk", "aml"], ["core", "recon"],
  ["core", "sit"], ["recon", "sit"], ["aml", "sit"], ["risk", "sit"], ["sit", "golive"],
];

// ---------- 任務（Jira 專案 BNK） ----------
const TASKS = [
  // 軟體
  T("BNK-201", "PAY-API 跨行轉帳冪等鍵", "吳冠霖", "indev", "pay", 3, "Highest", "GitLab"),
  T("BNK-202", "轉帳逾時自動沖正", "吳冠霖", "inprogress", "pay", 2, "High", "GitLab"),
  T("BNK-203", "API Gateway 路由與限流設定", "吳冠霖", "review", "gateway", 1, "Medium", "GitLab", "!318"),
  T("BNK-204", "行動銀行 App 快速轉帳頁面", "張詠晴", "indev", "app", 4, "High", "GitHub"),
  T("BNK-205", "App 綁定 FIDO 生物辨識", "張詠晴", "inprogress", "auth", 4, "Medium", "GitHub"),
  T("BNK-206", "PAY-API 轉帳 API 契約測試", "吳冠霖", "blocked", "pay", 2, "Highest", "GitLab"),
  T("BNK-207", "風控規則引擎回歸測試", "李宗翰", "qa", "risk", 3, "High", "GitLab", "!305"),
  T("BNK-208", "App 轉帳 E2E 回歸", "李宗翰", "qa", "app", 4, "Medium", "GitHub", "#64"),
  T("BNK-209", "PAY-API 單元測試覆蓋率 > 85%", "李宗翰", "todo", "pay", 7, "Medium", "GitLab"),
  T("BNK-210", "OTP 簡訊重送節流", "張詠晴", "done", "otp", 1, "Medium", "GitLab", "!290"),
  T("BNK-211", "推播通知模板改版", "張詠晴", "done", "notify", 0, "Medium", "GitHub", "#58"),
  T("BNK-212", "網路銀行登入頁改版", "張詠晴", "todo", "web", 9, "Low", "GitHub"),
  T("BNK-213", "App 深色模式", "張詠晴", "todo", "app", 11, "Low", "GitHub"),
  // 發版
  T("BNK-301", "v3.8.0 上線檢查表", "江柏宇", "inprogress", "golive", 4, "Highest"),
  T("BNK-302", "CVE-2026-2231 spring-web 升級", "江柏宇", "review", "pay", 2, "High", "GitLab", "!322"),
  T("BNK-303", "上線公告與變更說明", "江柏宇", "todo", "golive", 4, "Medium"),
  // SRE / DBA / 資安
  T("BNK-101", "API Gateway 壓力測試 3,000 TPS", "鍾承翰", "qa", "gateway", 2, "Highest"),
  T("BNK-102", "OpenShift 節點擴容", "鍾承翰", "inprogress", "gateway", 3, "High"),
  T("BNK-103", "核心帳務 DB 主備切換演練", "陳怡伶", "blocked", "core", 1, "High"),
  T("BNK-104", "對帳批次效能調校", "陳怡伶", "indev", "recon", 4, "High"),
  T("BNK-105", "核心帳務日終批次凍結", "陳怡伶", "done", "core", -3, "Medium"),
  T("BNK-106", "WAF 規則更新", "黃士峰", "todo", "gateway", 4, "Medium"),
  T("BNK-107", "風控模型閾值校正", "黃士峰", "qa", "risk", 3, "High"),
  T("BNK-108", "OTP 簡訊備援通道切換測試", "黃士峰", "inprogress", "otp", 1, "Highest"),
  T("BNK-109", "HSM 金鑰輪替", "黃士峰", "todo", "auth", 8, "Medium"),
  T("BNK-110", "AML 名單比對效能", "陳怡伶", "inprogress", "aml", -1, "High"),
  // 產品
  T("BNK-401", "v3.8 PRD：快速轉帳 2.0", "許雅雯", "done", "app", -3, "High"),
  T("BNK-402", "驗收標準：轉帳 OTP 改 FIDO", "許雅雯", "inprogress", "auth", 2, "High"),
  T("BNK-403", "競品行動銀行體驗分析", "許雅雯", "todo", "app", 7, "Low"),
  // 專案
  T("BNK-501", "SIT 第二輪檢討會", "羅俊傑", "inprogress", "sit", 3, "High"),
  T("BNK-502", "跨系統相依風險登錄", "羅俊傑", "todo", "sit", 4, "Medium"),
  T("BNK-503", "UAT 環境與核心帳務排程", "羅俊傑", "blocked", "sit", 2, "Highest"),
  // 採購 / 委外
  T("BNK-601", "OTP 簡訊備援供應商簽約", "蘇怡安", "inprogress", "otp", 4, "Highest"),
  T("BNK-602", "HSM 硬體交期協調", "蘇怡安", "blocked", "auth", 1, "Highest"),
  T("BNK-603", "雲端 WAF 授權續約", "蘇怡安", "done", "gateway", -1, "Medium"),
  T("BNK-604", "弱點掃描委外採購", "蘇怡安", "todo", "risk", 4, "High"),
  // 通路業務
  T("BNK-701", "企業金融 API 開放提案", "葉家豪", "inprogress", "golive", 3, "High"),
  T("BNK-702", "電商合作通路串接報價", "葉家豪", "todo", "pay", 4, "Medium"),
  T("BNK-703", "合作夥伴上線時程確認", "葉家豪", "todo", "golive", 10, "Medium"),
  // 稽核 / 法遵
  T("BNK-801", "金管會資安自評", "邱淑惠", "inprogress", "gateway", 4, "High"),
  T("BNK-802", "PCI DSS 年度稽核準備", "邱淑惠", "todo", "pay", 7, "Medium"),
  T("BNK-803", "委外廠商稽核報告", "邱淑惠", "done", "otp", -2, "Medium"),
  // 人資
  T("BNK-901", "後端工程師招募面試", "林佩君", "inprogress", "pay", 3, "High"),
  T("BNK-902", "資安意識教育訓練", "林佩君", "todo", "risk", 4, "Medium"),
  T("BNK-903", "Q1 人力配置規劃", "林佩君", "todo", "golive", 11, "Low"),
  // 資訊長
  T("BNK-001", "董事會數位轉型簡報", "沈志遠", "todo", "golive", 4, "High"),
  T("BNK-002", "核心系統現代化預算核准", "沈志遠", "inprogress", "core", 2, "Highest"),
];

// ---------- 系統元件（取代車廠的零件） ----------
const P = (d: number, p: number, v: number, s: number): Phase[] => [
  { name: "設計", start: -20, end: -12, pct: d },
  { name: "開發", start: -12, end: -4, pct: p },
  { name: "SIT", start: -4, end: 4, pct: v },
  { name: "UAT / 上線", start: 4, end: 10, pct: s },
];
const PARTS_A: Part[] = [
  { id: "f1", name: "行動銀行 App", sub: "iOS / Android", supplier: "自研", owner: "張詠晴", module: "app", phases: P(100, 95, 62, 0), note: "快速轉帳頁面開發中，E2E 回歸 QA 中" },
  { id: "f2", name: "網路銀行", sub: "Web 前端", supplier: "自研", owner: "張詠晴", module: "web", phases: P(100, 80, 40, 0), note: "登入頁改版排在下個迭代" },
  { id: "f3", name: "身分驗證 FIDO", sub: "生物辨識綁定", supplier: "信安科技（HSM）", owner: "黃士峰", module: "auth", phases: P(100, 85, 30, 0), note: "HSM 交期延後，金鑰輪替待硬體到位" },
  { id: "f4", name: "API Gateway", sub: "路由、限流、mTLS", supplier: "Red Hat 3scale", owner: "鍾承翰", module: "gateway", phases: P(100, 100, 70, 0), note: "3,000 TPS 壓測 QA 中" },
  { id: "f5", name: "推播通知", sub: "交易通知 / 行銷", supplier: "自研", owner: "張詠晴", module: "notify", phases: P(100, 100, 90, 20), note: "模板改版已完成" },
];
const PARTS_B: Part[] = [
  { id: "g1", name: "支付服務 PAY-API", sub: "轉帳、繳費、QR 支付", supplier: "自研", owner: "吳冠霖", module: "pay", phases: P(100, 90, 45, 0), note: "契約測試卡關（Pipeline 失敗）" },
  { id: "g2", name: "核心帳務", sub: "存款、帳務、日終批次", supplier: "鼎核資訊（維護）", owner: "陳怡伶", module: "core", phases: P(100, 100, 55, 0), note: "主備切換演練卡關：UAT 排程衝突" },
  { id: "g3", name: "風控引擎", sub: "交易風險評分", supplier: "自研", owner: "黃士峰", module: "risk", phases: P(100, 100, 65, 0), note: "模型閾值校正 QA 中" },
  { id: "g4", name: "OTP 簡訊閘道", sub: "主通道 + 備援通道", supplier: "訊通電信 / 群達行動", owner: "黃士峰", module: "otp", phases: P(100, 100, 75, 0), note: "主通道尖峰送達率 96%，備援切換測試中" },
  { id: "g5", name: "洗錢防制 AML", sub: "名單比對", supplier: "自研", owner: "陳怡伶", module: "aml", phases: P(100, 90, 50, 0), note: "名單比對效能逾期 1 天" },
  { id: "g6", name: "對帳批次", sub: "跨行清算對帳", supplier: "自研", owner: "陳怡伶", module: "recon", phases: P(100, 85, 35, 0), note: "批次效能調校中" },
];

const RELEASE: CoreData["RELEASE"] = {
  version: "v3.8.0", name: "快速轉帳 2.0 + FIDO 綁定", epic: "BNK-400",
  ac: [
    { text: "App 首頁可一鍵快速轉帳給常用帳戶", done: true },
    { text: "轉帳 API P95 回應 ≤ 3 秒", done: true },
    { text: "重複送出不會重複扣款（冪等）", done: true },
    { text: "PAY-API 契約測試全數通過才可上線", done: false, task: "BNK-206" },
    { text: "大額轉帳觸發風控評分 + 第二因子驗證", done: true },
  ],
  mrs: [
    { id: "!318", title: "API Gateway 限流設定", files: 4, add: 60, del: 12, coverage: 0.5, critical: true, author: "吳冠霖" },
    { id: "!322", title: "spring-web 升級（CVE 修補）", files: 18, add: 420, del: 260, coverage: -0.6, critical: true, author: "江柏宇" },
    { id: "!305", title: "風控規則調整", files: 7, add: 180, del: 70, coverage: 1.8, critical: true, author: "黃士峰" },
    { id: "#64", title: "App 快速轉帳頁（GitHub）", files: 12, add: 520, del: 96, coverage: 2.5, critical: false, author: "張詠晴" },
  ],
  artifacts: [
    { name: "pay-api:3.8.0（OCI image）", critical: 0, high: 1, medium: 2, low: 4 },
    { name: "api-gateway-config-3.8.0.tgz", critical: 0, high: 0, medium: 0, low: 1 },
    { name: "mobile-banking-3.8.0.ipa / .aab", critical: 0, high: 0, medium: 1, low: 3 },
    { name: "risk-engine:3.8.0（OCI image）", critical: 0, high: 0, medium: 0, low: 2 },
  ],
  env: [
    { name: "Red Hat OpenShift · staging", ok: true, detail: "12/12 pods Ready" },
    { name: "GitLab CI · main pipeline", ok: true, detail: "#5121 passed" },
    { name: "GitHub Actions · mobile", ok: true, detail: "build #208 passed" },
    { name: "Oracle DB · 核心帳務 UAT", ok: true, detail: "個資遮罩完成" },
  ],
};

const kpi = (label = "", value = "") => ({ label, value });
export const FIN_CORE: CoreData = {
  KEY: "BNK", ROLES, PEOPLE, MODULES, EDGES, INITIAL_TASKS: TASKS, VEHICLE_PARTS: PARTS_A, CHARGER_PARTS: PARTS_B,
  INITIAL_RULES: EV_CORE.INITIAL_RULES, RELEASE,
  PURCHASE_ORDERS: [
    { po: "PO-31021", item: "OTP 簡訊備援通道（年約）", supplier: "群達行動", qty: "1,200 萬則", eta: 9, status: "議約中", risk: "high" },
    { po: "PO-31017", item: "HSM 硬體安全模組 ×2", supplier: "信安科技", qty: "2 台", eta: 21, status: "交期延後", risk: "high" },
    { po: "PO-31009", item: "OpenShift 訂閱擴充", supplier: "紅帽授權代理", qty: "48 core", eta: 14, status: "待下單", risk: "warn" },
    { po: "PO-30998", item: "雲端 WAF / DDoS 防護", supplier: "雲盾資安", qty: "1 年", eta: 3, status: "已續約", risk: "ok" },
    { po: "PO-30990", item: "滲透測試與弱點掃描", supplier: "安驗資安顧問", qty: "4 次", eta: 12, status: "評選中", risk: "warn" },
    { po: "PO-30985", item: "核心帳務維護合約", supplier: "鼎核資訊", qty: "1 年", eta: 30, status: "已簽約", risk: "ok" },
  ],
  DEALS: [
    { name: "企業金融 Open API（10 家企業）", value: 1800, stage: "提案", commit: "上線 + 4 週" },
    { name: "電商平台支付串接", value: 2600, stage: "報價", commit: "Q2" },
    { name: "保險業代收代付", value: 950, stage: "議價", commit: "Q1 末" },
    { name: "合作夥伴 Open API 首批 5 家", value: 4200, stage: "簽約", commit: "上線 + 8 週" },
  ],
  AUDIT_CHECKS: [
    { name: "金管會 資通安全管理辦法", status: "進行中", pct: 70 },
    { name: "PCI DSS v4.0", status: "進行中", pct: 55 },
    { name: "ISO/IEC 27001", status: "已取得", pct: 100 },
    { name: "個人資料保護法", status: "抽查中", pct: 82 },
    { name: "電子銀行交易安全設計規範", status: "送審", pct: 75 },
  ],
  HIRING: [
    { role: "後端工程師（Java / Spring）", open: 3, stage: "面試中 6 位" },
    { role: "資安工程師", open: 1, stage: "offer 洽談" },
    { role: "SRE 工程師", open: 2, stage: "履歷篩選 21 份" },
  ],
  UI: {
    industry: "金融", program: "行動銀行 v3.8 上線計畫", lead: "江柏宇", leadTitle: "Tech Lead / Release Manager",
    partsA: { title: "通路層元件進度", href: "/delivery", link: "交付管線 →" },
    partsB: { title: "交易與核心系統進度", href: "/delivery", link: "交付管線 →" },
    labsTitle: "測試環境與壓測排程", labsTool: "Red Hat OpenShift",
    labs: [["SIT 環境 #1", "週一–週三", "使用中"], ["UAT 核心帳務", "週三", "衝突"], ["壓測環境 3,000 TPS", "週四晚間", "已預約"], ["DR 異地備援演練", "週六 02:00", "已預約"]],
    salesTitle: "上線風險提醒（來自研發與委外）",
    salesRisks: ["HSM 硬體交期延後 3 週 → FIDO 綁定上線可能順延", "核心帳務主備切換演練卡關 → 影響 UAT 與上線日", "OTP 備援簡訊通道切換測試進行中，預計本週完成"],
    salesLink: { href: "/delivery", text: "查看交付管線 →" },
    milestones: [
      { name: "需求凍結", start: 0, end: 25, pct: 100 }, { name: "開發", start: 20, end: 55, pct: 90 },
      { name: "SIT 整合測試", start: 50, end: 72, pct: 60 }, { name: "UAT 使用者驗收", start: 70, end: 88, pct: 0 }, { name: "上線 Go-Live", start: 88, end: 100, pct: 0 },
    ],
    milestoneNote: "藍線 = 今天。SIT 進度 60%，受「核心帳務主備切換演練」與「UAT 環境排程」卡關影響。",
    kpi: {
      gm: kpi("距 v3.8 上線", "38 天"), pm: kpi(), projm: kpi("SIT 里程碑", "第 2 / 3 輪"), hw: kpi("系統元件平均"), sw: kpi(),
      release: kpi(), purchasing: kpi(), sales: kpi(), audit: kpi(), hr: kpi(),
    } as Record<RoleId, { label: string; value: string }>,
    hasCanvas: false,
  },
};

// ---------- 外部廠商與緊急處理 ----------
const VENDORS: Vendor[] = [
  {
    id: "v-sms", name: "訊通電信", category: "OTP 簡訊閘道（主通道）", modules: ["otp", "auth"],
    contact: { name: "周家瑜", title: "企業客戶經理", phone: "02-2311-5800", email: "jy.chou@xuntong-tel.example" },
    hotline: "0800-311-580（24h NOC）", escalation: "網路維運處 吳協理 0912-330-118",
    sla: { p1: "15 分鐘回應・送達率 ≥ 99%", p2: "1 小時回應", p3: "1 工作天" },
    contract: "OS-2026-012", until: "2027-06-30", nda: true,
    score: { otd: 96, ppm: 0, grade: "B" }, status: "risk", backup: "v-sms2",
    note: "尖峰時段 OTP 送達率降至 96%，已要求改善並啟動備援通道切換測試",
  },
  {
    id: "v-sms2", name: "群達行動", category: "OTP 簡訊閘道（備援通道）", modules: ["otp"],
    contact: { name: "鄭宇翔", title: "業務經理", phone: "02-2700-8899", email: "yx.cheng@qunda-mobile.example" },
    hotline: "02-2700-8800", escalation: "技術處 林經理 0933-660-212",
    sla: { p1: "30 分鐘回應", p2: "2 小時回應", p3: "1 工作天" },
    contract: "OS-2026-031（議約中）", until: "2027-12-31", nda: true,
    score: { otd: 98, ppm: 0, grade: "A" }, status: "ok",
    note: "已完成資安評鑑，簽約後 1 週內可承接 30% 流量",
  },
  {
    id: "v-hsm", name: "信安科技", category: "HSM 硬體安全模組", modules: ["auth", "pay"],
    contact: { name: "王俊凱", title: "解決方案顧問", phone: "03-578-6600", email: "jk.wang@xinan-sec.example" },
    hotline: "03-578-6699", escalation: "客服處 楊經理 0922-118-330",
    sla: { p1: "2 小時回應・4 小時到場", p2: "4 小時回應", p3: "2 工作天" },
    contract: "PA-2026-077", until: "2028-12-31", nda: true,
    score: { otd: 82, ppm: 0, grade: "C" }, status: "watch",
    note: "原廠晶片缺料，HSM 交期延後 3 週，影響 FIDO 綁定金鑰上線",
  },
  {
    id: "v-core", name: "鼎核資訊", category: "核心帳務系統維護", modules: ["core", "recon"],
    contact: { name: "陳柏廷", title: "駐點專案經理", phone: "02-2655-3300", email: "bt.chen@dinghe-it.example" },
    hotline: "02-2655-3399（駐點專線）", escalation: "服務處 何副總 0910-221-556",
    sla: { p1: "30 分鐘回應・2 小時到場", p2: "2 小時回應", p3: "1 工作天" },
    contract: "MA-2026-003", until: "2026-12-31", nda: true,
    score: { otd: 93, ppm: 0, grade: "B" }, status: "watch",
    note: "UAT 主備切換演練需廠商駐點支援，檔期與日終批次衝突",
  },
  {
    id: "v-cloud", name: "雲盾資安", category: "雲端 WAF / DDoS 防護", modules: ["gateway"],
    contact: { name: "許雅琪", title: "技術客戶經理", phone: "02-8797-1100", email: "yc.hsu@cloudshield.example" },
    hotline: "soc.cloudshield.example ・ 02-8797-1199", escalation: "SOC On-call",
    sla: { p1: "15 分鐘回應・99.99% 可用率", p2: "1 小時回應", p3: "8 小時回應" },
    contract: "SA-2026-021", until: "2027-12-31", nda: true,
    score: { otd: 99, ppm: 0, grade: "A" }, status: "ok",
    note: "API Gateway 新限流政策需同步 WAF 規則",
  },
  {
    id: "v-pen", name: "安驗資安顧問", category: "滲透測試 / 弱點掃描", modules: ["risk", "gateway"],
    contact: { name: "Dr. Lin", title: "資安稽核顧問", phone: "02-2765-4400", email: "lin@anyan-sec.example" },
    hotline: "02-2765-4400 #9", escalation: "顧問處 邱博士",
    sla: { p1: "4 小時回應", p2: "1 工作天", p3: "3 工作天" },
    contract: "SV-2026-040", until: "2026-12-31", nda: true,
    score: { otd: 95, ppm: 0, grade: "A" }, status: "ok",
    note: "上線前滲透測試檔期：下週二，延後需重排 3 週",
  },
];

function seedCollab(now: number): CollabSeed {
  let id = 1;
  const c = (key: string, author: string, ago: number, text: string, kind: CommentKind = "comment", mentions: string[] = [], images: string[] = []): Comment =>
    ({ id: id++, key, author, at: now - ago * H, text, kind, mentions, images });
  return {
    flags: {
      "BNK-202": { reason: "env", note: "SIT 環境的核心帳務模擬器回應逾時，沖正測試無法跑", by: "吳冠霖", mention: ["許雅雯", "江柏宇"], at: now - 5 * H },
      "BNK-205": { reason: "api", note: "等資安組的 FIDO 註冊 API（/fido/register）上 SIT，目前只有 mock", by: "張詠晴", mention: ["許雅雯"], at: now - 26 * H },
      "BNK-108": { reason: "vendor", note: "訊通電信尖峰送達率 96%，OTP 驗證失敗率上升，需廠商改善並切換備援", by: "黃士峰", mention: ["許雅雯"], at: now - 3 * H, vendorId: "v-sms", incidentId: "INC-041" },
    },
    comments: [
      c("BNK-202", "系統", 5, "吳冠霖 標記阻塞旗標（環境異常）並 @許雅雯 @江柏宇", "system"),
      c("BNK-202", "吳冠霖", 5, "@許雅雯 @江柏宇 SIT 的核心帳務模擬器從早上開始逾時，沖正 4 個測試案例卡住，截圖如下。", "comment", ["許雅雯", "江柏宇"], [shot("core-sim timeout ×23", "#ef4444", "capture · SIT-01 · Grafana")]),
      c("BNK-202", "江柏宇", 4, "先改用 SIT #2 的模擬器（下午 2–6 點），我請 SRE 重啟。"),
      c("BNK-202", "許雅雯", 3.5, "決策：本週先在 SIT #2 驗沖正，驗收日不變；SIT #1 修好後補跑回歸。", "decision"),
      c("BNK-205", "系統", 26, "張詠晴 標記阻塞旗標（等別組 API）並 @許雅雯", "system"),
      c("BNK-205", "張詠晴", 26, "@許雅雯 資安組說 FIDO 註冊 API 下週一才上 SIT，App 綁定流程沒辦法串真資料。", "comment", ["許雅雯"]),
      c("BNK-205", "許雅雯", 20, "已和資安組確認：週五先給 OpenAPI spec 與錄好的回應範例。"),
      c("BNK-205", "許雅雯", 19, "決策：App 先依 OpenAPI spec 做契約測試開發，API 上 SIT 後再跑整合測試；Demo 改用 mock server。", "decision"),
      c("BNK-108", "系統", 3, "黃士峰 標記阻塞旗標（等外部廠商：訊通電信）並 @許雅雯", "system"),
      c("BNK-108", "黃士峰", 3, "@許雅雯 晚間尖峰 OTP 送達率掉到 96%，登入失敗客訴增加，已開 case 給訊通 NOC。", "comment", ["許雅雯"], [shot("OTP 送達率 96.1%", "#f59e0b", "capture · SMS-GW · Grafana")]),
      c("BNK-108", "系統", 2.8, "已啟動緊急處理流程 INC-041（P2）", "system"),
    ],
    incidents: [
      {
        id: "INC-041", title: "OTP 簡訊送達率下降，登入與轉帳驗證失敗增加", severity: "P2", vendorId: "v-sms", taskKey: "BNK-108",
        openedAt: now - 2.8 * H, openedBy: "黃士峰", step: 3,
        timeline: [
          { at: now - 2.8 * H, by: "黃士峰", text: "由卡片 BNK-108 的阻塞旗標啟動緊急處理" },
          { at: now - 2.6 * H, by: "江柏宇", text: "確認為 P2（關鍵交易：登入、轉帳 OTP），已通知 PM 與專案經理" },
          { at: now - 2.2 * H, by: "蘇怡安", text: "已電話聯繫訊通 NOC 周家瑜，廠商承諾 4 小時內提出改善；備援通道群達行動待簽約" },
        ],
      },
      {
        id: "INC-039", title: "HSM 硬體交期延後，FIDO 綁定金鑰無法上線", severity: "P1", vendorId: "v-hsm",
        openedAt: now - 50 * H, openedBy: "蘇怡安", step: 3,
        timeline: [
          { at: now - 50 * H, by: "蘇怡安", text: "信安科技通知原廠晶片缺料，HSM 交期延後 3 週" },
          { at: now - 49.5 * H, by: "羅俊傑", text: "升級為 P1，通知資訊長；評估上線日可能延後 9 天" },
          { at: now - 46 * H, by: "蘇怡安", text: "廠商 2 小時內回應，提供租借機方案" },
          { at: now - 30 * H, by: "黃士峰", text: "暫行對策：先以雲端 HSM 租借機上 UAT，正式機到貨後切換" },
        ],
      },
    ],
  };
}

export const FIN_COLLAB: CollabData = {
  VENDORS, seedCollab,
  SEVERITY: {
    P1: { label: "P1 緊急", when: "全行交易中斷、資安事件、需通報主管機關", respond: "15 分鐘", workaround: "2 小時", notify: "資訊長、PM、專案經理、Tech Lead、資安、法遵", color: "#ef4444", respondMin: 15 },
    P2: { label: "P2 高", when: "關鍵交易功能異常（登入、轉帳、OTP）", respond: "1 小時", workaround: "1 工作天", notify: "PM、專案經理、Tech Lead", color: "#f59e0b", respondMin: 60 },
    P3: { label: "P3 中", when: "單一功能受影響、有暫行做法", respond: "4 小時", workaround: "3 工作天", notify: "PM、模組負責人", color: "#38bdf8", respondMin: 240 },
    P4: { label: "P4 低", when: "一般詢問、文件或非急迫問題", respond: "1 工作天", workaround: "下個迭代", notify: "模組負責人", color: "#94a3b8", respondMin: 480 },
  },
};

// ---------- 交付管線（PAY-API main pipeline #5120 於 09:07 失敗） ----------
const FAILED = {
  id: 5120, ref: "main", commit: "7d2e19b", trigger: "MR !318 合併（吳冠霖）", started: "09:02", failedAt: "09:07",
  stages: [
    { name: "build", zh: "建置", jobs: [
      { name: "build:pay-api", status: "passed", dur: "2m41s" },
      { name: "build:api-gateway-config", status: "passed", dur: "0m38s" },
      { name: "build:mobile-banking", status: "passed", dur: "6m12s" },
      { name: "build:risk-engine", status: "passed", dur: "1m55s" },
    ] },
    { name: "test", zh: "測試", jobs: [
      { name: "test:pay-unit", status: "passed", dur: "1m22s", detail: "2,416 passed" },
      { name: "test:pay-contract", status: "failed", dur: "1m48s", detail: "64 failed · HTTP 429" },
      { name: "test:sit-core-banking", status: "passed", dur: "5m10s", detail: "180 / 180" },
      { name: "test:mobile-e2e", status: "passed", dur: "4m05s", detail: "88 passed" },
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
const FIXED = {
  ...FAILED, id: 5121, commit: "b93a0c4", trigger: "Fix Pipeline（Rovo MCP 代 江柏宇 觸發，經人工核准）", started: "09:16", failedAt: "",
  stages: FAILED.stages.map((s) => ({
    ...s,
    jobs: s.jobs.map((j) => ({
      ...j, status: "passed" as JobStatus,
      dur: j.dur === "—" ? (s.name === "scan" ? "2m05s" : "1m40s") : j.dur,
      detail: j.name === "test:pay-contract" ? "64 passed" : j.name === "scan:xray" ? "0 Critical / 0 High" : j.detail,
    })),
  })),
};

const XRAY: XrayFinding[] = [
  { cve: "CVE-2026-2231", pkg: "spring-web 6.1.4", sev: "High", artifact: "pay-api", applicable: true, reason: "PAY-API 使用受影響的 multipart 解析，可被外部請求觸發", fixed: "6.1.14" },
  { cve: "CVE-2026-1180", pkg: "bcprov 1.76", sev: "Medium", artifact: "risk-engine", applicable: false, reason: "未使用受影響的 PKIX 憑證路徑驗證" },
  { cve: "CVE-2025-6672", pkg: "okhttp 4.10.0", sev: "Medium", artifact: "mobile-banking", applicable: false, reason: "僅在測試相依中，不在正式 App 套件內" },
  { cve: "CVE-2025-3310", pkg: "busybox 1.36.0", sev: "Low", artifact: "api-gateway-config", applicable: false, reason: "未開放受影響的 telnetd 元件" },
];

const INCIDENT: IncidentScript = {
  taskKey: "BNK-206", taskTitle: "PAY-API 轉帳 API 契約測試", assignee: "吳冠霖", primary: "吳冠霖", backup: "江柏宇", pm: "許雅雯",
  failedRun: 5120, fixRun: 5121, failJob: "test:pay-contract", runbook: "RB-GW-03", artifact: "pay-api:3.8.0",
  question: "09:07 PAY-API Pipeline 失敗了，怎麼處理？", summary: "09:07 PAY-API main Pipeline 失敗的處理經過：AI 調查、人工核准、自動恢復",
  timeline: [
    { t: "09:07", icon: "alert", who: "GitLab CI", text: "PAY-API main Pipeline #5120 失敗（test:pay-contract，HTTP 429）；Jira 規則自動把 BNK-206 轉為 Blocked", tone: "#ef4444" },
    { t: "09:07", icon: "pager", who: "告警", text: "Teams 值班頻道通知：主值班 吳冠霖、備援 江柏宇（Incident Commander）", tone: "#f59e0b" },
    { t: "09:08", icon: "sparkles", who: "江柏宇 → AI 指令", text: "「PAY-API Pipeline 失敗了，怎麼處理？」", tone: "#a78bfa" },
    { t: "09:08", icon: "hub", who: "Rovo / GitLab / JFrog MCP", text: "4 次唯讀呼叫：runbook、失敗 Pipeline、Duo 根因、Xray 摘要（共 2,941 ms）", tone: "#38bdf8" },
    { t: "09:12", icon: "lock", who: "AI 提案", text: "建議把 CI 測試用戶端加入限流白名單後重跑；寫入動作停在「等待人工確認」", tone: "#f59e0b" },
    { t: "09:16", icon: "checkCircle", who: "江柏宇 核准", text: "以本人 GitLab 權限建立 Fix Pipeline #5121", phase: "approve", tone: "#22c55e" },
    { t: "09:21", icon: "rocket", who: "GitLab CI", text: "#5121 全數通過 → BNK-206 自動轉 QA Testing，Jira 留言同步根因", phase: "fixed", tone: "#22c55e" },
  ],
  answer: [
    "09:07 PAY-API main Pipeline #5120 失敗，失敗的是 test:pay-contract（64 個契約測試收到 HTTP 429）。",
    "根因（GitLab Duo，信心 89%）：MR !318 在 API Gateway 新增的限流政策把 CI 測試用戶端也擋下。PAY-API 程式碼沒有問題，正式交易不受影響。",
    "Xray 確認 pay-api 制品沒有新增 Critical 弱點；既有的 CVE-2026-2231 已由 Zero-Touch Remediation 開 MR !322。",
    "依 runbook RB-GW-03 將 ci-contract 用戶端加入白名單後重跑；核准的寫入動作已執行，結果可在「交付管線」查看。",
  ],
  comment: "根因：API Gateway 新限流政策（MR !318）誤擋 CI 契約測試用戶端（HTTP 429）。已啟動 Fix Pipeline #5121，通過後自動轉 QA。參考 RB-GW-03、PIR-2026-044",
};

export const FIN_DELIVERY: DeliveryData = {
  FAILED_PIPELINE: FAILED, FIXED_PIPELINE: FIXED, XRAY, INCIDENT,
  DUO_RCA: {
    job: "test:pay-contract",
    summary: "MR !318 在 API Gateway 新增的限流政策（每用戶端 50 req/s）把 CI 契約測試的用戶端也擋下，64 個測試收到 HTTP 429 Too Many Requests。PAY-API 程式碼沒有問題。",
    evidence: [
      "[09:06:52] TransferContractTest > postTransfer_idempotent FAILED",
      "[09:06:52]   expected status 201 but was 429 (Too Many Requests)",
      "[09:06:53] x-ratelimit-policy: partner-default (50 req/s) client=ci-contract",
      "[09:07:04] ERROR: Job failed: exit code 1",
    ],
    fix: "把 CI 測試用戶端 ci-contract 加入限流白名單，並在契約測試加入 429 重試與退避；正式環境限流政策不變。",
    diff: [
      "  rate_limit:",
      "    policy: partner-default   # 50 req/s",
      "+   allowlist:",
      "+     - client_id: ci-contract   # 僅 CI 環境",
      "+   retry_after_header: true",
    ],
    confidence: 89,
    related: "PIR-2026-044：API Gateway 限流誤擋合作夥伴（同類事故）",
  },
  ARTIFACTS: [
    { name: "pay-api", version: "3.8.0", repo: "docker-prod-local", build: "#5121", sha: "4be1…90cd", stage: "staging" },
    { name: "api-gateway-config", version: "3.8.0", repo: "config-generic-local", build: "#5121", sha: "a7f2…3e18", stage: "staging" },
    { name: "mobile-banking", version: "3.8.0", repo: "mobile-release-local", build: "#5121", sha: "c90b…6d21", stage: "dev" },
    { name: "risk-engine", version: "3.8.0", repo: "docker-prod-local", build: "#5121", sha: "1d5e…b7a4", stage: "staging" },
  ],
  ZTR: [
    { at: "12/17 08:20", pkg: "spring-web", from: "6.1.4", to: "6.1.14", cve: "CVE-2026-2231", mr: "!322", status: "待 Tech Lead 審查" },
    { at: "12/15 23:10", pkg: "jackson-databind", from: "2.15.2", to: "2.17.1", cve: "CVE-2025-5203", mr: "!311", status: "已合併" },
    { at: "12/12 02:45", pkg: "netty-codec-http", from: "4.1.100", to: "4.1.115", cve: "CVE-2025-2970", mr: "!297", status: "已合併" },
  ],
  CHANGE: {
    id: "CHG-2026-0388", system: "Jira Service Management", risk: "中高（涉及轉帳交易）", cab: "12/16 變更管理委員會已核准（含資安長）",
    window: "12/19（六）02:00–04:00（離峰）", rollback: "藍綠部署切回 v3.7.2（已演練 12/13）", owner: "江柏宇",
  },
  RELEASE_NOTES: {
    title: "v3.8.0 上線說明 — 快速轉帳 2.0 + FIDO 綁定", space: "數位金融 / 上線", version: 5, updated: "12/16 19:05", author: "許雅雯",
    rovo: "新增首頁快速轉帳與 FIDO 生物辨識綁定；大額轉帳加做風控評分；修補 CVE-2026-2231。已知限制：舊版 App（3.5 以前）需先更新才可使用 FIDO。",
  },
  TEST_SUMMARY: [
    { suite: "PAY-API 單元測試", passed: 2416, total: 2416 },
    { suite: "PAY-API 契約測試", passed: 64, total: 64, needFix: true },
    { suite: "SIT 核心帳務", passed: 180, total: 180 },
    { suite: "App E2E", passed: 88, total: 88 },
  ],
};

// ---------- MCP 情境 ----------
const SCENARIOS: Scenario[] = [
  {
    id: "oncall", match: /pipeline|失敗|09:07|值班|修|runbook|事件|429/i, title: "09:07 PAY-API Pipeline 失敗的處理",
    steps: [
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋 runbook：契約測試 HTTP 429", result: "命中 RB-GW-03《API Gateway 限流例外處理》與 PIR-2026-044", ms: 398 },
      { server: "gitlab", tool: "get_pipeline", op: "read", scope: "read_api", label: "取得失敗 Pipeline #5120（main）", result: "test 階段 test:pay-contract 失敗，64 個測試 HTTP 429", ms: 271 },
      { server: "gitlab", tool: "duo_root_cause_analysis", op: "read", scope: "read_api", label: "Duo 根因分析 job 日誌", result: "MR !318 的限流政策誤擋 CI 用戶端；信心 89%", ms: 1765 },
      { server: "jfrog", tool: "xray_summary", op: "read", scope: "read:xray", label: "查 Xray 弱點摘要（pay-api:3.8.0）", result: "0 Critical；1 High 已有修補 MR !322", ms: 507 },
      { server: "rovo", tool: "jira_get_issue", op: "read", scope: "read:jira-work", label: "讀取 BNK-206 狀態", result: "已被自動化規則轉為 Blocked，負責人吳冠霖", ms: 186 },
      { server: "gitlab", tool: "create_pipeline", op: "write", scope: "api", label: "啟動 Fix Pipeline：CI 用戶端加入限流白名單後重跑", result: "Pipeline #5121 已建立並開始執行", ms: 612, action: "fixPipeline" },
      { server: "rovo", tool: "jira_add_comment", op: "write", scope: "write:jira-work", label: "在 BNK-206 留言根因與修復連結並 @許雅雯", result: "留言已新增", ms: 305, action: "jiraComment" },
    ],
  },
  {
    id: "release", match: /上線|發版|release|v3|核准/i, title: "v3.8.0 上線就緒度",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：Epic BNK-400 的驗收標準與子任務", result: "5 項驗收標準，4 項通過；BNK-206 未完成", ms: 341 },
      { server: "gitlab", tool: "list_merge_requests", op: "read", scope: "read_api", label: "列出 v3.8.0 的 MR 與風險", result: "4 個 MR，3 個觸及關鍵交易路徑", ms: 259 },
      { server: "jfrog", tool: "xray_summary", op: "read", scope: "read:xray", label: "查 4 個制品的 Xray 結果", result: "pay-api 有 1 個 High（適用），其餘無", ms: 588 },
      { server: "rovo", tool: "confluence_get_page", op: "read", scope: "read:confluence-content.all", label: "讀取 v3.8.0 上線說明", result: "《v3.8.0 上線說明》最後更新 12/16", ms: 276 },
      { server: "rovo", tool: "confluence_update_page", op: "write", scope: "write:confluence-content", label: "把就緒度摘要寫入上線說明「待辦」段落", result: "頁面版本 v5 → v6", ms: 431, action: "confluenceDraft" },
    ],
  },
  {
    id: "risk", match: /卡關|風險|block|阻塞/i, title: "本週卡關風險",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：status = Blocked OR flagged = Impediment", result: "找到卡關與旗標卡片", ms: 322 },
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋相關 runbook 與事後檢討", result: "3 份相關文件", ms: 389 },
      { server: "gitlab", tool: "list_pipelines", op: "read", scope: "read_api", label: "列出最近失敗的 Pipeline", result: "PAY-API main #5120 失敗（test:pay-contract）", ms: 233 },
    ],
  },
  {
    id: "load", match: /誰|最多|負載|人力/i, title: "人力負載",
    steps: [{ server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：statusCategory != Done，依負責人分組", result: "14 位成員的未完成任務", ms: 305 }],
  },
  {
    id: "module", match: /.*/, title: "系統模組查詢",
    steps: [
      { server: "rovo", tool: "jira_search", op: "read", scope: "read:jira-work", label: "JQL：依模組查詢相關卡片", result: "相關卡片與狀態", ms: 296 },
      { server: "rovo", tool: "confluence_search", op: "read", scope: "read:confluence-content.all", label: "搜尋模組規格與 runbook", result: "相關文件", ms: 364 },
    ],
  },
];
export const FIN_MCP: McpData = {
  SCENARIOS,
  SUGGEST: ["09:07 PAY-API Pipeline 失敗了，怎麼處理？", "v3.8.0 可以上線嗎？", "本週有哪些卡關風險？", "誰的未完成任務最多？", "核心帳務進度如何？"],
};

// ---------- Confluence 相關文件 ----------
export const FIN_DOCS: Record<string, Doc[]> = {
  pay: [
    { id: "SPEC-PAY-08", type: "規格", title: "PAY-API 轉帳 API 規格 v2.3（OpenAPI）", space: "支付服務", updated: "12/11", author: "吳冠霖", rovo: "轉帳需帶 Idempotency-Key；逾時 30 秒自動沖正；P95 ≤ 3 秒。" },
    { id: "RB-PAY-02", type: "Runbook", title: "轉帳逾時與重複扣款排查", space: "支付服務", updated: "11/30", author: "李宗翰", rovo: "先查冪等鍵與沖正紀錄，再比對核心帳務交易序號；勿直接改帳。" },
    { id: "PIR-2026-038", type: "事後檢討", title: "跨行轉帳重複扣款 12 筆", space: "品質", updated: "10/22", author: "江柏宇", rovo: "重試未帶冪等鍵；已強制 Gateway 檢查 Idempotency-Key。" },
  ],
  gateway: [
    { id: "SPEC-GW-05", type: "規格", title: "API Gateway 路由、限流與 mTLS 規範", space: "平台", updated: "12/09", author: "鍾承翰", rovo: "合作夥伴預設 50 req/s；內部與 CI 用戶端走白名單；全部 mTLS。" },
    { id: "RB-GW-03", type: "Runbook", title: "API Gateway 限流例外處理", space: "平台", updated: "12/02", author: "江柏宇", rovo: "契約測試收到 429 時，確認用戶端 ID 是否在白名單；只在 CI 環境放寬。" },
    { id: "PIR-2026-044", type: "事後檢討", title: "API Gateway 限流誤擋合作夥伴 40 分鐘", space: "品質", updated: "11/05", author: "江柏宇", rovo: "限流政策上線前未跑契約測試；改善：政策變更必經 CI 契約測試。" },
  ],
  core: [
    { id: "SPEC-CORE-11", type: "規格", title: "核心帳務介接規格（電文格式）", space: "核心系統", updated: "11/28", author: "陳怡伶", rovo: "轉帳電文 0200/0210；日終批次期間（23:30–00:30）暫停入帳。" },
    { id: "RB-CORE-04", type: "Runbook", title: "核心帳務主備切換", space: "核心系統", updated: "12/01", author: "陳怡伶", rovo: "切換前凍結批次、確認 Data Guard 同步延遲 < 1 秒；需鼎核駐點支援。" },
  ],
  risk: [
    { id: "SPEC-RISK-06", type: "規格", title: "交易風控評分規則 v4", space: "風控", updated: "12/06", author: "黃士峰", rovo: "大額或新裝置轉帳評分 ≥ 70 需第二因子；≥ 90 直接攔截並通知客服。" },
  ],
  otp: [
    { id: "RB-OTP-01", type: "Runbook", title: "OTP 簡訊送達率下降處理", space: "身分驗證", updated: "12/10", author: "黃士峰", rovo: "送達率 < 98% 持續 10 分鐘即切 30% 流量到備援通道，並通知廠商 NOC。" },
    { id: "PIR-2026-029", type: "事後檢討", title: "OTP 簡訊延遲導致登入失敗", space: "品質", updated: "09/18", author: "江柏宇", rovo: "單一通道風險；已建立備援通道與自動切換門檻。" },
  ],
  auth: [
    { id: "SPEC-AUTH-03", type: "規格", title: "FIDO2 生物辨識綁定流程", space: "身分驗證", updated: "12/04", author: "許雅雯", rovo: "首次綁定需 OTP + 臨櫃或視訊驗證；私鑰存於裝置安全晶片，伺服器端金鑰由 HSM 管理。" },
  ],
  app: [
    { id: "PRD-APP-38", type: "規格", title: "v3.8 PRD：快速轉帳 2.0", space: "產品", updated: "12/01", author: "許雅雯", rovo: "首頁一鍵轉帳給常用帳戶；超過 5 萬元需第二因子；顯示手續費與到帳時間。" },
  ],
  golive: [
    { id: "REL-380", type: "發版說明", title: "v3.8.0 上線說明", space: "數位金融 / 上線", updated: "12/16", author: "許雅雯", rovo: "快速轉帳 2.0、FIDO 綁定、CVE 修補；契約測試全數通過為上線必要條件。" },
  ],
  sit: [
    { id: "RB-SIT-02", type: "Runbook", title: "SIT / UAT 環境預約與資料遮罩", space: "測試", updated: "12/03", author: "羅俊傑", rovo: "UAT 使用遮罩後的正式資料；環境需提前 5 個工作天預約。" },
  ],
};
