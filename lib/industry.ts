// 示範產業切換：車廠（EV）/ 金融（FIN）。同一套介面，替換整批資料。
import { EV_CORE, setCoreData, type CoreData } from "./data";
import { EV_COLLAB, setCollabData, type CollabData } from "./collab";
import { EV_DELIVERY, setDeliveryData, type DeliveryData } from "./delivery";
import { EV_MCP, setMcpData, type McpData } from "./mcp";
import { EV_DOC_DATA, setDocsData, type Doc } from "./docs";
import { seedAudit } from "./audit";
import { FIN_COLLAB, FIN_CORE, FIN_DELIVERY, FIN_DOCS, FIN_MCP } from "./fin";

export type IndustryId = "ev" | "fin";
export const INDUSTRIES: { id: IndustryId; label: string; sub: string; icon: string }[] = [
  { id: "ev", label: "車廠", sub: "EV 研發", icon: "bolt" },
  { id: "fin", label: "金融", sub: "行動銀行", icon: "shield" },
];

type Dataset = { core: CoreData; collab: CollabData; delivery: DeliveryData; mcp: McpData; docs: Record<string, Doc[]> };
export const DATASETS: Record<IndustryId, Dataset> = {
  ev: { core: EV_CORE, collab: EV_COLLAB, delivery: EV_DELIVERY, mcp: EV_MCP, docs: EV_DOC_DATA },
  fin: { core: FIN_CORE, collab: FIN_COLLAB, delivery: FIN_DELIVERY, mcp: FIN_MCP, docs: FIN_DOCS },
};

export const isIndustry = (v: unknown): v is IndustryId => v === "ev" || v === "fin";

let current: IndustryId = "ev";
export const currentIndustry = () => current;

export function applyIndustry(id: IndustryId) {
  const d = DATASETS[id];
  setCoreData(d.core); setCollabData(d.collab); setDeliveryData(d.delivery); setMcpData(d.mcp); setDocsData(d.docs);
  current = id;
}

// 示範種子資料（伺服器建庫與瀏覽器離線預載共用）
export function seedFor(id: IndustryId, now: number) {
  const d = DATASETS[id];
  const c = d.collab.seedCollab(now);
  const inc = d.delivery.INCIDENT;
  return {
    tasks: d.core.INITIAL_TASKS, rules: d.core.INITIAL_RULES, flags: c.flags, comments: c.comments, incidents: c.incidents,
    events: [{ id: now * 100, time: "09:07", tool: "GitLab CI", kind: "warn" as const, text: `main #${inc.failedRun} ${inc.failJob} 失敗 → ${inc.taskKey} 自動轉為 Blocked` }],
    audit: seedAudit(now, inc, d.core.UI.lead, d.delivery.DUO_RCA.summary.slice(0, 40) + "…（信心 " + d.delivery.DUO_RCA.confidence + "%）"),
    pipeline: { run: inc.failedRun, status: "failed" as const },
  };
}

// 瀏覽器載入時套用上次選擇的產業
if (typeof window !== "undefined") {
  const saved = localStorage.getItem("cc-industry");
  if (isIndustry(saved)) applyIndustry(saved);
}
