// 模擬 SSO + OAuth 2.1：每個身分拿到的 token scope 決定畫面要重組成什麼樣子
import type { ModuleId } from "./data";

export type IdentityId = "ceo" | "pm" | "techlead" | "dev" | "external";

export type Identity = {
  id: IdentityId; name: string; title: string; org: "內部" | "外部"; avatar: string;
  scopes: string[]; focus?: ModuleId[];
};

export const IDENTITIES: Identity[] = [
  {
    id: "ceo", name: "周國強", title: "總經理 CEO", org: "內部", avatar: "周",
    scopes: ["jira:read", "confluence:read", "gitlab:read", "xray:read", "finance:read", "procurement:read", "whatif:write", "release:approve", "mcp:actions"],
  },
  {
    id: "pm", name: "林雅婷", title: "產品經理 PM", org: "內部", avatar: "林",
    scopes: ["jira:read", "jira:write", "confluence:write", "gitlab:read", "xray:read", "whatif:write", "mcp:actions"],
  },
  {
    id: "techlead", name: "楊子軒", title: "Tech Lead / Release Manager", org: "內部", avatar: "楊",
    scopes: ["jira:read", "jira:write", "gitlab:write", "xray:read", "whatif:read", "release:approve", "mcp:actions"],
  },
  {
    id: "dev", name: "張家豪", title: "軟體工程師（BMS 韌體）", org: "內部", avatar: "張",
    scopes: ["jira:read:own", "jira:write", "gitlab:write", "ide:launch", "pir:read", "mcp:actions"],
    focus: ["bms", "eea", "vcu", "power"],
  },
  {
    id: "external", name: "Dr. Weber（TÜV 稽核員）", title: "外部稽核 / 客戶代表", org: "外部", avatar: "W",
    scopes: ["compliance:read:masked", "testing:read:aggregate"],
  },
];

export const identityOf = (id: IdentityId | null) => IDENTITIES.find((i) => i.id === id) ?? null;
export const can = (id: IdentityId | null, scope: string) =>
  !!identityOf(id)?.scopes.some((s) => s === scope || s.startsWith(scope + ":"));

// 研發看的歷史事故回顧（Post-Incident Review）
export const PIRS = [
  { id: "PIR-2026-031", module: "bms" as ModuleId, sev: "SEV-2", title: "BMS SOC 漂移導致剩餘里程誤判", lesson: "低溫補償表需隨電芯批次更新；新增 -20°C 回歸案例" },
  { id: "PIR-2026-027", module: "eea" as ModuleId, sev: "SEV-3", title: "CAN 匯流排負載 > 80% 造成訊號遺失", lesson: "DBC 變更需附匯流排負載試算" },
  { id: "PIR-2026-019", module: "ota" as ModuleId, sev: "SEV-1", title: "OTA 差分包簽章憑證過期，3% 車輛安裝失敗", lesson: "憑證到期 30 天前自動告警" },
  { id: "PIR-2026-012", module: "vcu" as ModuleId, sev: "SEV-2", title: "VCU 低溫扭力限制失效", lesson: "HIL 需加入冷啟動情境" },
];

export const REPOS: Partial<Record<ModuleId, string>> = {
  bms: "ev/bms-firmware", eea: "ev/can-dbc", vcu: "ev/vcu-control", power: "charger/power-fw",
  ocpp: "charger/ocpp-gateway", ota: "platform/ota-service", app: "app/vehicle-app",
};
