// 沙盤推演（What-If）用的關鍵路徑模型：所有數字皆為模擬
import { EDGES, MODULES, moduleName, type ModuleId } from "./data";

// base：模組自身預計完成日（距今天數）；dur：上游全部完成後還需要的天數
export const SCHED: Record<ModuleId, { base: number; dur: number }> = {
  eea: { base: 15, dur: 0 },
  bms: { base: 20, dur: 10 },
  frame: { base: 25, dur: 0 },
  ocpp: { base: 18, dur: 0 },
  ota: { base: 22, dur: 0 },
  battery: { base: 35, dur: 12 },
  vcu: { base: 30, dur: 10 },
  power: { base: 40, dur: 10 },
  app: { base: 38, dur: 14 },
  thermal: { base: 45, dur: 8 },
  motor: { base: 42, dur: 10 },
  chassis: { base: 45, dur: 12 },
  integration: { base: 0, dur: 48 },
  sop: { base: 0, dur: 31 },
};
export const TARGET_SOP = 126; // 對外承諾的量產日（距今天數）
export const PENALTY_PER_DAY = 3; // 每延後 1 天，上市窗口保住率扣 3%

export type Mitigation = "splitOta" | "addFw" | "parallelDv";
export const MITIGATIONS: Record<Mitigation, { title: string; detail: string }> = {
  splitOta: { title: "車聯網 App 的 OTA 測試拆分獨立發版", detail: "App/OTA 不再卡整車整合測試，整合測試範圍縮短 3 天" },
  addFw: { title: "加派 1 名韌體工程師支援 BMS", detail: "BMS 完成日拉回 2 天（可先從 VCU 組調度 1 人）" },
  parallelDv: { title: "整車整合測試與 DV 驗證部分並行", detail: "整合測試縮短 2 天，但需追加 1 台測試車與夜班" },
};

export type Delays = Partial<Record<ModuleId, number>>;

const ups = (m: ModuleId) => EDGES.filter(([, b]) => b === m).map(([a]) => a);

export function computeSchedule(delays: Delays, mit: Mitigation[] = []) {
  const has = (x: Mitigation) => mit.includes(x);
  const ef = {} as Record<ModuleId, number>;
  const binding = {} as Record<ModuleId, ModuleId | null>; // 決定完成日的上游（null = 受自身工期決定）

  const upstream = (m: ModuleId) => ups(m).filter((u) => !(has("splitOta") && m === "integration" && u === "app"));
  const dur = (m: ModuleId) => {
    let d = SCHED[m].dur;
    if (m === "integration" && has("splitOta")) d -= 3;
    if (m === "integration" && has("parallelDv")) d -= 2;
    return d;
  };
  // 延遲直接推遲該模組的完成日；加派人力則把 BMS 拉回 2 天
  const shift = (m: ModuleId) => (delays[m] ?? 0) - (m === "bms" && has("addFw") ? 2 : 0);

  const calc = (m: ModuleId): number => {
    if (ef[m] !== undefined) return ef[m];
    let best = SCHED[m].base, by: ModuleId | null = null;
    for (const u of upstream(m)) {
      const v = calc(u) + dur(m);
      if (v > best) { best = v; by = u; }
    }
    binding[m] = by;
    return (ef[m] = best + shift(m));
  };
  MODULES.forEach((m) => calc(m.id));

  // 從 SOP 往回追關鍵路徑
  const critical = new Set<ModuleId>();
  const criticalEdges = new Set<string>();
  let cur: ModuleId | null = "sop";
  while (cur) {
    critical.add(cur);
    const prev: ModuleId | null = binding[cur];
    if (prev) criticalEdges.add(prev + ">" + cur);
    cur = prev;
  }
  const sop = ef.sop;
  const slip = Math.max(0, sop - TARGET_SOP);
  const keep = Math.max(0, 100 - slip * PENALTY_PER_DAY);
  return { ef, critical, criticalEdges, sop, slip, keep };
}

export const BASELINE = computeSchedule({});

// 某模組還能延後幾天才會影響 SOP（浮時）
export function floatOf(m: ModuleId, delays: Delays, mit: Mitigation[]) {
  const base = computeSchedule(delays, mit).sop;
  for (let extra = 0; extra <= 60; extra++) {
    const d = { ...delays, [m]: (delays[m] ?? 0) + extra + 1 };
    if (computeSchedule(d, mit).sop > base) return extra;
  }
  return 60;
}

// 模擬 Rovo MCP 的調度建議：逐一試算每個對策，挑出效果最好的
export function rovoAdvice(delays: Delays, applied: Mitigation[]) {
  const now = computeSchedule(delays, applied);
  const delayed = (Object.entries(delays) as [ModuleId, number][]).filter(([, d]) => d > 0);
  if (!delayed.length) return { now, headline: "目前沒有模擬延遲。拖曳任一模組的完成日，我會即時重算關鍵路徑。", options: [] };

  const desc = delayed.map(([m, d]) => `${moduleName(m)}延後 ${d} 天`).join("、");
  if (now.slip === 0) {
    const f = delayed.map(([m]) => `${moduleName(m)}還有 ${floatOf(m, delays, applied)} 天浮時`).join("；");
    return { now, headline: `若${desc}：仍在浮時內，不影響 SOP（${f}）。`, options: [] };
  }
  const options = (Object.keys(MITIGATIONS) as Mitigation[])
    .filter((m) => !applied.includes(m))
    .map((m) => ({ id: m, ...MITIGATIONS[m], result: computeSchedule(delays, [...applied, m]) }))
    .filter((o) => o.result.keep > now.keep)
    .sort((a, b) => b.result.keep - a.result.keep);
  const best = options[0];
  const headline = best
    ? `若${desc}，上市窗口保住率降至 ${now.keep}%。建議先「${best.title}」，可回升至 ${best.result.keep}%（SOP ${best.result.slip ? `仍延後 ${best.result.slip} 天` : "準時"}）。`
    : `若${desc}，上市窗口保住率降至 ${now.keep}%。已套用的對策已是目前最佳組合，建議與客戶溝通交期。`;
  return { now, headline, options };
}
