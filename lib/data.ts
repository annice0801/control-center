// 所有資料皆為模擬資料，用來展示 Jira / Confluence / GitLab / GitHub / JFrog / Red Hat / Oracle 串接效果

// ---------- 任務狀態（拆得比 To Do / Doing / Done 更細） ----------
export const STATUSES = [
  { id: "todo", label: "To Do", zh: "待辦", color: "#94a3b8", weight: 0 },
  { id: "inprogress", label: "In Progress", zh: "進行中", color: "#38bdf8", weight: 0.2 },
  { id: "indev", label: "In Dev", zh: "開發中", color: "#6366f1", weight: 0.4 },
  { id: "review", label: "Code Review", zh: "審查中", color: "#a855f7", weight: 0.6 },
  { id: "qa", label: "QA Testing", zh: "測試中", color: "#f59e0b", weight: 0.8 },
  { id: "blocked", label: "Blocked", zh: "卡關", color: "#ef4444", weight: 0.1 },
  { id: "done", label: "Done", zh: "完成", color: "#22c55e", weight: 1 },
] as const;
export type StatusId = (typeof STATUSES)[number]["id"];
export const statusOf = (id: StatusId) => STATUSES.find((s) => s.id === id)!;

// ---------- 職位 ----------
export type RoleId =
  | "gm" | "pm" | "projm" | "hw" | "sw" | "release" | "purchasing" | "sales" | "audit" | "hr";

const EV_ROLES: {
  id: RoleId; title: string; en: string; icon: string; person: string;
  scope: RoleId[] | "all"; tools: string[]; desc: string;
}[] = [
  { id: "gm", title: "總經理", en: "General Manager", icon: "star", person: "周國強", scope: "all", tools: ["Jira", "Oracle ERP", "Confluence"], desc: "全公司進度、風險與發版總覽" },
  { id: "pm", title: "產品經理 PM/PO", en: "Product Manager / Product Owner", icon: "diamond", person: "林雅婷", scope: ["pm", "sw", "hw"], tools: ["Jira", "Confluence", "Rovo"], desc: "需求、驗收標準與功能進度" },
  { id: "projm", title: "專案經理", en: "Project Manager", icon: "board", person: "陳柏翰", scope: "all", tools: ["Jira", "Confluence", "GitLab"], desc: "里程碑、負責人 × 狀態、影響範圍" },
  { id: "hw", title: "硬體工程師", en: "Hardware Engineer", icon: "cpu", person: "王志明", scope: ["hw"], tools: ["Jira", "Oracle PLM", "Confluence"], desc: "零件開發、驗證與 BOM" },
  { id: "sw", title: "軟體工程師", en: "Software Engineer", icon: "code", person: "張家豪", scope: ["sw"], tools: ["Jira", "GitLab", "GitHub", "Red Hat OpenShift"], desc: "看板、MR、CI 與自動化流轉" },
  { id: "release", title: "Tech Lead / 發版", en: "Release Manager", icon: "rocket", person: "楊子軒", scope: ["sw", "release"], tools: ["Jira", "GitLab", "JFrog Xray", "Confluence"], desc: "跨工具聚合工作台與核准發版" },
  { id: "purchasing", title: "採購", en: "Procurement", icon: "cart", person: "劉建宏", scope: ["purchasing", "hw"], tools: ["Oracle ERP", "Jira"], desc: "採購單、交期與供應商風險" },
  { id: "sales", title: "業務", en: "Sales", icon: "target", person: "蔡怡君", scope: ["sales"], tools: ["Oracle CX", "Jira"], desc: "訂單交期與充電站建置承諾" },
  { id: "audit", title: "稽核", en: "Audit & Compliance", icon: "audit", person: "許文傑", scope: "all", tools: ["Jira", "JFrog Xray", "GitLab"], desc: "稽核軌跡、法規遵循與資安" },
  { id: "hr", title: "人資", en: "Human Resources", icon: "users", person: "鄭淑芬", scope: ["hr"], tools: ["Oracle HCM", "Jira"], desc: "人力負載、招募與訓練" },
];
export const roleOf = (id: string) => ROLES.find((r) => r.id === id);

// ---------- 人員 ----------
const EV_PEOPLE: { name: string; team: RoleId; title: string }[] = [
  { name: "林雅婷", team: "pm", title: "產品經理" },
  { name: "陳柏翰", team: "projm", title: "專案經理" },
  { name: "王志明", team: "hw", title: "硬體工程師・電池/動力" },
  { name: "李佳穎", team: "hw", title: "硬體工程師・車身/底盤" },
  { name: "何承恩", team: "hw", title: "硬體工程師・充電樁" },
  { name: "張家豪", team: "sw", title: "軟體工程師・BMS 韌體" },
  { name: "黃冠宇", team: "sw", title: "軟體工程師・App / 雲端" },
  { name: "吳欣怡", team: "sw", title: "QA 工程師" },
  { name: "楊子軒", team: "release", title: "Tech Lead / Release Manager" },
  { name: "劉建宏", team: "purchasing", title: "採購專員" },
  { name: "蔡怡君", team: "sales", title: "業務經理" },
  { name: "許文傑", team: "audit", title: "稽核專員" },
  { name: "鄭淑芬", team: "hr", title: "人資經理" },
  { name: "周國強", team: "gm", title: "總經理" },
];
export const teamOf = (name: string) => PEOPLE.find((p) => p.name === name)?.team;

// ---------- 模組（每個節點綁定一條 JQL） ----------
export type ModuleId = string;

const EV_MODULES: { id: ModuleId; name: string; x: number; y: number }[] = [
  { id: "bms", name: "BMS 韌體", x: 8, y: 18 },
  { id: "eea", name: "電子電氣架構", x: 8, y: 50 },
  { id: "frame", name: "車身框架", x: 8, y: 82 },
  { id: "ocpp", name: "充電協定 OCPP", x: 30, y: 8 },
  { id: "ota", name: "OTA 平台", x: 30, y: 36 },
  { id: "battery", name: "電池系統", x: 32, y: 64 },
  { id: "vcu", name: "VCU 控制軟體", x: 32, y: 90 },
  { id: "power", name: "充電樁功率模組", x: 55, y: 14 },
  { id: "app", name: "車機 App", x: 55, y: 40 },
  { id: "thermal", name: "熱管理", x: 55, y: 64 },
  { id: "motor", name: "驅動電機", x: 55, y: 90 },
  { id: "chassis", name: "底盤總成", x: 74, y: 82 },
  { id: "integration", name: "整車整合測試", x: 78, y: 46 },
  { id: "sop", name: "量產發版 SOP", x: 94, y: 46 },
];
export const moduleName = (id: ModuleId) => MODULES.find((m) => m.id === id)?.name ?? id;
export const jqlOf = (id: ModuleId) => `project = ${KEY} AND component = "${moduleName(id)}" ORDER BY duedate`;

// 上游 → 下游
const EV_EDGES: [ModuleId, ModuleId][] = [
  ["bms", "battery"], ["battery", "thermal"], ["battery", "power"], ["eea", "vcu"],
  ["vcu", "motor"], ["motor", "integration"], ["thermal", "integration"], ["ocpp", "power"],
  ["ocpp", "app"], ["ota", "app"], ["app", "integration"], ["frame", "chassis"],
  ["chassis", "integration"], ["power", "integration"], ["integration", "sop"], ["eea", "bms"],
];

export function downstreamOf(id: ModuleId): Set<ModuleId> {
  const out = new Set<ModuleId>();
  const walk = (n: ModuleId) =>
    EDGES.filter(([a]) => a === n).forEach(([, b]) => {
      if (!out.has(b)) { out.add(b); walk(b); }
    });
  walk(id);
  return out;
}

// ---------- 任務 ----------
export type Source = "Jira" | "GitLab" | "GitHub";
export type Task = {
  key: string; title: string; assignee: string; status: StatusId; module: ModuleId;
  dueOffset: number; // 相對本週一的天數
  source: Source; priority: "Highest" | "High" | "Medium" | "Low";
  mr?: string; ac?: string[];
};

const T = (
  key: string, title: string, assignee: string, status: StatusId, module: ModuleId,
  dueOffset: number, priority: Task["priority"] = "Medium", source: Source = "Jira", mr?: string,
): Task => ({ key, title, assignee, status, module, dueOffset: workday(dueOffset), priority, source, mr });

// 到期日一律落在工作日：週六提前到週五、週日延到週一（offset 以週一為 0）
export const makeTask = (...a: Parameters<typeof T>) => T(...a);

export function workday(offset: number) {
  const d = ((offset % 7) + 7) % 7;
  return d === 5 ? offset - 1 : d === 6 ? offset + 1 : offset;
}

const EV_INITIAL_TASKS: Task[] = [
  // 軟體
  T("CC-201", "BMS SOC 估算演算法改版", "張家豪", "indev", "bms", 3, "Highest", "GitLab"),
  T("CC-202", "電芯過溫保護閾值調整", "張家豪", "inprogress", "bms", 2, "High", "GitLab"),
  T("CC-203", "CAN 訊號 DBC 更新", "張家豪", "review", "eea", 1, "Medium", "GitLab", "!482"),
  T("CC-204", "OCPP 2.0.1 遠端啟停充電", "黃冠宇", "indev", "ocpp", 4, "High", "GitHub"),
  T("CC-205", "車機 App 充電排程頁面", "黃冠宇", "inprogress", "app", 4, "Medium", "GitHub"),
  T("CC-206", "OTA 差分包簽章驗證", "黃冠宇", "blocked", "ota", 2, "Highest", "GitLab"),
  T("CC-207", "VCU 扭力分配 HIL 測試", "吳欣怡", "qa", "vcu", 3, "High", "GitLab", "!471"),
  T("CC-208", "App 充電紀錄回歸測試", "吳欣怡", "qa", "app", 5, "Medium", "GitHub", "#88"),
  T("CC-209", "BMS 單元測試覆蓋率 > 80%", "吳欣怡", "todo", "bms", 6, "Medium", "GitLab"),
  T("CC-210", "OTA 平台壓力測試", "黃冠宇", "done", "ota", 1, "Medium", "GitLab", "!455"),
  T("CC-211", "充電樁韌體看門狗", "張家豪", "done", "power", 0, "High", "GitLab", "!450"),
  T("CC-212", "VCU 能量回收曲線", "張家豪", "todo", "vcu", 9, "Medium", "GitLab"),
  T("CC-213", "車機 App 深色模式", "黃冠宇", "todo", "app", 12, "Low", "GitHub"),
  // 發版
  T("CC-301", "v2.4.0 發版檢查表", "楊子軒", "inprogress", "sop", 4, "Highest"),
  T("CC-302", "CVE-2026-1147 依賴升級", "楊子軒", "review", "ota", 2, "High", "GitLab", "!476"),
  T("CC-303", "Release Note 撰寫", "楊子軒", "todo", "sop", 5, "Medium"),
  // 硬體
  T("CC-101", "電池包 DV 振動測試", "王志明", "qa", "battery", 2, "Highest"),
  T("CC-102", "液冷板流阻驗證", "王志明", "inprogress", "thermal", 3, "High"),
  T("CC-103", "驅動電機 NVH 量測", "王志明", "blocked", "motor", 1, "High"),
  T("CC-104", "車身框架碰撞模擬 CAE", "李佳穎", "indev", "frame", 4, "High"),
  T("CC-105", "懸架硬點凍結", "李佳穎", "done", "chassis", -2, "Medium"),
  T("CC-106", "底盤剛性台架測試", "李佳穎", "todo", "chassis", 5, "Medium"),
  T("CC-107", "充電槍溫升測試", "何承恩", "qa", "power", 3, "High"),
  T("CC-108", "功率模組散熱設計審查", "何承恩", "inprogress", "power", 1, "Highest"),
  T("CC-109", "充電樁外殼 IP55 驗證", "何承恩", "todo", "power", 8, "Medium"),
  T("CC-110", "線束 3D 佈線凍結", "李佳穎", "inprogress", "eea", -1, "High"),
  // 產品
  T("CC-401", "v2.4 PRD：智慧充電排程", "林雅婷", "done", "app", -3, "High"),
  T("CC-402", "驗收標準：OCPP 遠端啟停", "林雅婷", "inprogress", "ocpp", 2, "High"),
  T("CC-403", "競品充電體驗分析", "林雅婷", "todo", "app", 6, "Low"),
  // 專案
  T("CC-501", "DV 里程碑檢討會", "陳柏翰", "inprogress", "integration", 3, "High"),
  T("CC-502", "跨部門風險登錄更新", "陳柏翰", "todo", "integration", 4, "Medium"),
  T("CC-503", "整車整合測試排程", "陳柏翰", "blocked", "integration", 2, "Highest"),
  // 採購
  T("CC-601", "電芯二供認證", "劉建宏", "inprogress", "battery", 4, "Highest"),
  T("CC-602", "IGBT 模組交期協調", "劉建宏", "blocked", "power", 1, "Highest"),
  T("CC-603", "鋁擠型框架議價", "劉建宏", "done", "frame", -1, "Medium"),
  T("CC-604", "車規 MCU 長單下訂", "劉建宏", "todo", "eea", 5, "High"),
  // 業務
  T("CC-701", "車隊客戶 PoC 提案", "蔡怡君", "inprogress", "sop", 3, "High"),
  T("CC-702", "商場充電站建置報價", "蔡怡君", "todo", "power", 4, "Medium"),
  T("CC-703", "經銷商交車時程確認", "蔡怡君", "todo", "sop", 10, "Medium"),
  // 稽核
  T("CC-801", "ISO 21434 資安稽核準備", "許文傑", "inprogress", "ota", 4, "High"),
  T("CC-802", "UN R156 軟體更新紀錄抽查", "許文傑", "todo", "ota", 5, "Medium"),
  T("CC-803", "供應商品質稽核報告", "許文傑", "done", "battery", -2, "Medium"),
  // 人資
  T("CC-901", "嵌入式工程師招募面試", "鄭淑芬", "inprogress", "bms", 3, "High"),
  T("CC-902", "功能安全教育訓練", "鄭淑芬", "todo", "integration", 5, "Medium"),
  T("CC-903", "Q1 人力配置規劃", "鄭淑芬", "todo", "sop", 11, "Low"),
  // 總經理
  T("CC-001", "董事會 DV 進度簡報", "周國強", "todo", "sop", 4, "High"),
  T("CC-002", "量產投資案核准", "周國強", "inprogress", "sop", 2, "Highest"),
];

// ---------- 日期工具 ----------
export function weekStart(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7; // 週一 = 0
  x.setDate(x.getDate() - day);
  return x;
}
export function dueDate(t: Task) {
  const d = weekStart();
  d.setDate(d.getDate() + t.dueOffset);
  return d;
}
export const todayOffset = () => (new Date().getDay() + 6) % 7;
export const isThisWeek = (t: Task) => t.dueOffset >= 0 && t.dueOffset <= 6;
export const isOverdue = (t: Task) => t.status !== "done" && t.dueOffset < todayOffset();
export const fmtDate = (d: Date) =>
  `${d.getMonth() + 1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）`;

export function tasksForRole(tasks: Task[], role: RoleId) {
  const r = roleOf(role)!;
  if (r.scope === "all") return tasks;
  const scope = r.scope;
  return tasks.filter((t) => scope.includes(teamOf(t.assignee) as RoleId));
}

export function moduleHealth(tasks: Task[], id: ModuleId) {
  const ts = tasks.filter((t) => t.module === id);
  const pct = ts.length
    ? Math.round((ts.reduce((s, t) => s + statusOf(t.status).weight, 0) / ts.length) * 100)
    : 100;
  const blocked = ts.filter((t) => t.status === "blocked").length;
  const overdue = ts.filter(isOverdue).length;
  const level: "ok" | "warn" | "risk" = blocked ? "risk" : overdue ? "warn" : "ok";
  return { pct, blocked, overdue, count: ts.length, level };
}
export const HEALTH_COLOR = { ok: "#22c55e", warn: "#f59e0b", risk: "#ef4444" };

// ---------- 零件（整車 & 充電樁） ----------
export type Phase = { name: string; start: number; end: number; pct: number }; // start/end：相對本週一的週數
export type Part = {
  id: string; name: string; sub: string; supplier: string; owner: string;
  module: ModuleId; phases: Phase[]; img?: string; note: string;
};

const P = (d: number, p: number, v: number, s: number): Phase[] => [
  { name: "設計", start: -20, end: -12, pct: d },
  { name: "打樣", start: -12, end: -4, pct: p },
  { name: "DV 驗證", start: -4, end: 6, pct: v },
  { name: "PV / 量產", start: 6, end: 18, pct: s },
];

const EV_VEHICLE_PARTS: Part[] = ([
  { id: "p1", name: "車身外覆蓋件", sub: "鋁製", supplier: "北辰輕金屬", owner: "李佳穎", module: "frame", phases: P(100, 100, 72, 0), note: "外觀 A 面已凍結，車門內板模具 T2 試模中" },
  { id: "p2", name: "內飾總成", sub: "座椅、儀表台等", supplier: "宏毅內裝", owner: "李佳穎", module: "chassis", phases: P(100, 95, 40, 0), note: "儀表台軟質材料 VOC 測試待補" },
  { id: "p3", name: "車身框架結構", sub: "鋁製", supplier: "華嶼汽車結構", owner: "李佳穎", module: "frame", phases: P(100, 100, 58, 0), note: "碰撞 CAE 第 3 輪模擬中" },
  { id: "p4", name: "底板總成", sub: "含熱管理板", supplier: "旭東精密", owner: "王志明", module: "thermal", phases: P(100, 90, 35, 0), note: "液冷板流阻驗證進行中" },
  { id: "p5", name: "電池系統", sub: "電芯 + 模組 + 電池包", supplier: "台能電池（二供認證中）", owner: "王志明", module: "battery", phases: P(100, 100, 64, 0), note: "DV 振動測試 QA 中；電芯二供認證影響交期" },
  { id: "p6", name: "驅動電機", sub: "後置單電機", supplier: "自研", owner: "王志明", module: "motor", phases: P(100, 100, 30, 0), note: "NVH 量測卡關：台架排程衝突" },
  { id: "p7", name: "懸架系統", sub: "前後懸架", supplier: "拓峰底盤", owner: "李佳穎", module: "chassis", phases: P(100, 100, 80, 5), note: "硬點已凍結，台架耐久測試 80%" },
  { id: "p8", name: "電子電氣架構", sub: "線束、控制器等", supplier: "安聯電子", owner: "張家豪", module: "eea", phases: P(100, 85, 45, 0), note: "線束 3D 佈線逾期 1 天" },
  { id: "p9", name: "底盤總成", sub: "含制動、轉向", supplier: "博瑞制動", owner: "李佳穎", module: "chassis", phases: P(100, 100, 52, 0), note: "剛性台架測試排程本週五" },
] as Part[]).map((p) => ({ ...p, img: `/img/parts/${p.id}.png` }));

const EV_CHARGER_PARTS: Part[] = [
  { id: "c1", name: "前面板外殼", sub: "鋁合金 + 強化玻璃", supplier: "北辰輕金屬", owner: "何承恩", module: "power", phases: P(100, 100, 60, 0), note: "IP55 防水驗證排程下週" },
  { id: "c2", name: "觸控顯示 HMI", sub: "10.1 吋戶外高亮", supplier: "群光顯示", owner: "黃冠宇", module: "app", phases: P(100, 90, 40, 0), note: "陽光下可讀性測試通過" },
  { id: "c3", name: "控制主板", sub: "OCPP 2.0.1 / ISO 15118", supplier: "自研", owner: "黃冠宇", module: "ocpp", phases: P(100, 80, 35, 0), note: "遠端啟停功能開發中" },
  { id: "c4", name: "功率模組", sub: "AC/DC 30kW × 4", supplier: "固德電力（IGBT 缺料）", owner: "何承恩", module: "power", phases: P(100, 70, 20, 0), note: "IGBT 交期延後 3 週，卡關中" },
  { id: "c5", name: "液冷散熱系統", sub: "泵浦 + 冷排", supplier: "旭東精密", owner: "何承恩", module: "thermal", phases: P(100, 100, 55, 0), note: "散熱設計審查本週二" },
  { id: "c6", name: "計量電表", sub: "MID 認證", supplier: "大同計量", owner: "何承恩", module: "power", phases: P(100, 100, 90, 10), note: "認證文件送審" },
  { id: "c7", name: "充電槍與線纜", sub: "CCS2 液冷槍", supplier: "鴻碩連接器", owner: "何承恩", module: "power", phases: P(100, 100, 70, 0), note: "溫升測試 QA 中" },
  { id: "c8", name: "底座與安裝支架", sub: "鍍鋅鋼", supplier: "永固鋼構", owner: "何承恩", module: "power", phases: P(100, 100, 100, 30), note: "已進入試產" },
];

export const partProgress = (p: Part) =>
  Math.round(p.phases.reduce((s, ph) => s + ph.pct, 0) / p.phases.length);

// ---------- 自動化規則 ----------
export type Rule = { id: string; tool: string; when: string; then: string; enabled: boolean };
const EV_INITIAL_RULES: Rule[] = [
  { id: "mr-open", tool: "GitLab", when: "RD 發出 Merge Request", then: "Jira 卡片 In Progress / In Dev → Code Review", enabled: true },
  { id: "mr-merge", tool: "GitLab", when: "MR 合併到 main", then: "Jira 卡片 Code Review → QA Testing", enabled: true },
  { id: "ci-fail", tool: "GitLab CI", when: "Pipeline 失敗", then: "Jira 卡片 → Blocked，並通知負責人", enabled: true },
  { id: "pr-open", tool: "GitHub", when: "RD 發出 Pull Request", then: "Jira 卡片 → Code Review", enabled: true },
  { id: "qa-pass", tool: "Jira", when: "QA 測試全數通過", then: "Jira 卡片 QA Testing → Done", enabled: false },
];

// ---------- 採購、業務、人資等模擬資料 ----------
const EV_PURCHASE_ORDERS = [
  { po: "PO-24117", item: "21700 電芯（二供）", supplier: "台能電池", qty: "48,000 顆", eta: 9, status: "認證中", risk: "high" },
  { po: "PO-24102", item: "IGBT 功率模組", supplier: "固德電力", qty: "1,200 組", eta: 21, status: "交期延後", risk: "high" },
  { po: "PO-24098", item: "車規 MCU", supplier: "聯科半導體", qty: "30,000 顆", eta: 35, status: "待下單", risk: "warn" },
  { po: "PO-24090", item: "鋁擠型框架", supplier: "華嶼汽車結構", qty: "600 套", eta: 6, status: "已議價", risk: "ok" },
  { po: "PO-24085", item: "CCS2 液冷充電槍", supplier: "鴻碩連接器", qty: "800 支", eta: 4, status: "出貨中", risk: "ok" },
  { po: "PO-24077", item: "線束總成", supplier: "安聯電子", qty: "600 套", eta: 12, status: "生產中", risk: "warn" },
];

const EV_DEALS = [
  { name: "城市物流車隊 PoC", value: 3200, stage: "提案", commit: "SOP + 4 週" },
  { name: "連鎖商場充電站 × 24 站", value: 1850, stage: "報價", commit: "Q2 建置" },
  { name: "經銷商首批交車 300 台", value: 9000, stage: "簽約", commit: "SOP + 8 週" },
  { name: "企業園區充電樁 × 40", value: 980, stage: "議價", commit: "Q1 末" },
];

const EV_AUDIT_CHECKS = [
  { name: "ISO 26262 功能安全", status: "進行中", pct: 68 },
  { name: "ISO/SAE 21434 車輛資安", status: "進行中", pct: 54 },
  { name: "UN R155 資安管理系統", status: "已取得", pct: 100 },
  { name: "UN R156 軟體更新管理", status: "抽查中", pct: 80 },
  { name: "IEC 61851 充電樁安規", status: "送審", pct: 75 },
];

const EV_HIRING = [
  { role: "嵌入式韌體工程師", open: 3, stage: "面試中 5 位" },
  { role: "功能安全工程師", open: 1, stage: "offer 洽談" },
  { role: "QA 自動化工程師", open: 2, stage: "履歷篩選 18 份" },
];

// ---------- 發版（跨工具聚合工作台） ----------
const EV_RELEASE: ReleaseData = {
  version: "v2.4.0",
  name: "智慧充電排程 + OCPP 遠端啟停",
  epic: "CC-400",
  ac: [
    { text: "使用者可於 App 設定離峰時段自動充電", done: true },
    { text: "充電樁收到 RemoteStartTransaction 3 秒內回應", done: true },
    { text: "斷網時排程於本地端照常執行", done: true },
    { text: "OTA 差分包須通過簽章驗證才可安裝", done: false, task: "CC-206" },
    { text: "充電紀錄於 App 與雲端一致", done: true },
  ],
  mrs: [
    { id: "!482", title: "CAN DBC 更新", files: 6, add: 120, del: 40, coverage: 2.1, critical: false, author: "張家豪" },
    { id: "!476", title: "OTA 依賴升級（CVE 修補）", files: 14, add: 380, del: 210, coverage: -0.8, critical: true, author: "楊子軒" },
    { id: "!471", title: "VCU 扭力分配", files: 9, add: 260, del: 95, coverage: 1.4, critical: true, author: "張家豪" },
    { id: "#88", title: "App 充電紀錄同步（GitHub）", files: 11, add: 410, del: 88, coverage: 3.0, critical: false, author: "黃冠宇" },
  ],
  artifacts: [
    { name: "bms-firmware-2.4.0.bin", critical: 0, high: 0, medium: 1, low: 3 },
    { name: "ocpp-gateway:2.4.0（OCI image）", critical: 0, high: 0, medium: 0, low: 2 },
    { name: "app-backend:2.4.0（OCI image）", critical: 0, high: 1, medium: 2, low: 5 },
    { name: "ota-delta-2.4.0.pkg", critical: 0, high: 0, medium: 0, low: 0 },
  ],
  env: [
    { name: "Red Hat OpenShift · staging", ok: true, detail: "6/6 pods Ready" },
    { name: "GitLab CI · main pipeline", ok: true, detail: "#9921 passed（14 分 12 秒）" },
    { name: "GitHub Actions · app", ok: true, detail: "build #312 passed" },
    { name: "Oracle ERP · BOM 版本鎖定", ok: true, detail: "BOM rev. F 已凍結" },
  ],
};

export function mrRisk(m: ReleaseData["mrs"][number]) {
  const size = Math.min(40, (m.add + m.del) / 20);
  const files = Math.min(20, m.files * 1.2);
  const cov = m.coverage < 0 ? 15 : 0;
  const crit = m.critical ? 25 : 0;
  return Math.round(size + files + cov + crit);
}


// ======================================================================
// 產業資料集：車廠（EV）與金融（FIN）共用同一套介面，切換時替換以下資料
// ======================================================================
export type PurchaseOrder = { po: string; item: string; supplier: string; qty: string; eta: number; status: string; risk: string };
export type Deal = { name: string; value: number; stage: string; commit: string };
export type AuditCheck = { name: string; status: string; pct: number };
export type Hiring = { role: string; open: number; stage: string };
export type ReleaseData = {
  version: string; name: string; epic: string;
  ac: { text: string; done: boolean; task?: string }[];
  mrs: { id: string; title: string; files: number; add: number; del: number; coverage: number; critical: boolean; author: string }[];
  artifacts: { name: string; critical: number; high: number; medium: number; low: number }[];
  env: { name: string; ok: boolean; detail: string }[];
};
// 各職位頁面上與產業相關的文案
export type UiText = {
  industry: string; program: string; lead: string; leadTitle: string;
  partsA: { title: string; href: string; link: string };
  partsB: { title: string; href: string; link: string };
  labsTitle: string; labsTool: string; labs: [string, string, string][];
  salesTitle: string; salesRisks: string[]; salesLink: { href: string; text: string };
  milestones: { name: string; start: number; end: number; pct: number }[]; milestoneNote: string;
  kpi: Record<RoleId, { label: string; value: string }>;
  roleTools?: Partial<Record<RoleId, string[]>>;
  hasCanvas: boolean;
};

const EV_UI: UiText = {
  industry: "車廠", program: "EV-X1 量產計畫", lead: "楊子軒", leadTitle: "Tech Lead / Release Manager",
  partsA: { title: "整車零件進度", href: "/explode/vehicle", link: "分解圖 →" },
  partsB: { title: "充電樁零件進度", href: "/explode/charger", link: "分解圖 →" },
  labsTitle: "驗證台架排程", labsTool: "Oracle PLM",
  labs: [["電池包振動台", "週二–週四", "使用中"], ["電機 NVH 消音室", "週三", "衝突"], ["底盤剛性台架", "週五", "已預約"], ["充電槍溫升箱", "週一–週三", "使用中"]],
  salesTitle: "交期風險提醒（來自研發與採購）",
  salesRisks: ["IGBT 功率模組延後 3 週 → 商場充電站建置可能順延", "驅動電機 NVH 卡關 → 影響整車整合測試與 SOP", "充電槍溫升測試進行中，預計本週完成"],
  salesLink: { href: "/explode/charger", text: "查看充電樁各模組時程 →" },
  milestones: [
    { name: "設計凍結", start: 0, end: 30, pct: 100 }, { name: "打樣 Prototype", start: 25, end: 55, pct: 95 },
    { name: "DV 設計驗證", start: 50, end: 72, pct: 55 }, { name: "PV 生產驗證", start: 70, end: 88, pct: 0 }, { name: "SOP 量產", start: 88, end: 100, pct: 0 },
  ],
  milestoneNote: "藍線 = 今天。DV 進度 55%，受「驅動電機 NVH」與「整車整合測試排程」卡關影響。",
  kpi: {
    gm: { label: "距 SOP 量產", value: "126 天" }, pm: { label: "", value: "" }, projm: { label: "DV 里程碑", value: "第 3 / 4 週" },
    hw: { label: "整車零件平均", value: "" }, sw: { label: "", value: "" }, release: { label: "", value: "" },
    purchasing: { label: "", value: "" }, sales: { label: "", value: "" }, audit: { label: "", value: "" }, hr: { label: "", value: "" },
  },
  hasCanvas: true,
};

export type CoreData = {
  KEY: string; UI: UiText;
  ROLES: typeof EV_ROLES; PEOPLE: typeof EV_PEOPLE; MODULES: typeof EV_MODULES; EDGES: typeof EV_EDGES;
  INITIAL_TASKS: Task[]; VEHICLE_PARTS: Part[]; CHARGER_PARTS: Part[]; INITIAL_RULES: Rule[];
  PURCHASE_ORDERS: PurchaseOrder[]; DEALS: Deal[]; AUDIT_CHECKS: AuditCheck[]; HIRING: Hiring[]; RELEASE: ReleaseData;
};
export const EV_CORE: CoreData = {
  KEY: "CC", UI: EV_UI, ROLES: EV_ROLES, PEOPLE: EV_PEOPLE, MODULES: EV_MODULES, EDGES: EV_EDGES, INITIAL_TASKS: EV_INITIAL_TASKS,
  VEHICLE_PARTS: EV_VEHICLE_PARTS, CHARGER_PARTS: EV_CHARGER_PARTS, INITIAL_RULES: EV_INITIAL_RULES, PURCHASE_ORDERS: EV_PURCHASE_ORDERS,
  DEALS: EV_DEALS, AUDIT_CHECKS: EV_AUDIT_CHECKS, HIRING: EV_HIRING, RELEASE: EV_RELEASE,
};

// 目前產業的資料（ES module live binding：切換產業時整批替換，介面重新掛載後即讀到新值）
export let KEY = EV_CORE.KEY;
export let UI = EV_CORE.UI;
export let ROLES = EV_CORE.ROLES;
export let PEOPLE = EV_CORE.PEOPLE;
export let MODULES = EV_CORE.MODULES;
export let EDGES = EV_CORE.EDGES;
export let INITIAL_TASKS = EV_CORE.INITIAL_TASKS;
export let VEHICLE_PARTS = EV_CORE.VEHICLE_PARTS;
export let CHARGER_PARTS = EV_CORE.CHARGER_PARTS;
export let INITIAL_RULES = EV_CORE.INITIAL_RULES;
export let PURCHASE_ORDERS = EV_CORE.PURCHASE_ORDERS;
export let DEALS = EV_CORE.DEALS;
export let AUDIT_CHECKS = EV_CORE.AUDIT_CHECKS;
export let HIRING = EV_CORE.HIRING;
export let RELEASE = EV_CORE.RELEASE;

export function setCoreData(d: CoreData) {
  KEY = d.KEY; UI = d.UI; ROLES = d.ROLES; PEOPLE = d.PEOPLE; MODULES = d.MODULES; EDGES = d.EDGES;
  INITIAL_TASKS = d.INITIAL_TASKS; VEHICLE_PARTS = d.VEHICLE_PARTS; CHARGER_PARTS = d.CHARGER_PARTS; INITIAL_RULES = d.INITIAL_RULES;
  PURCHASE_ORDERS = d.PURCHASE_ORDERS; DEALS = d.DEALS; AUDIT_CHECKS = d.AUDIT_CHECKS; HIRING = d.HIRING; RELEASE = d.RELEASE;
}
