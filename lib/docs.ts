// Confluence 相關文件（規格、runbook、事後檢討），附 Rovo 摘要 —— 示範資料
import { moduleName, type ModuleId } from "./data";

export type DocType = "規格" | "Runbook" | "事後檢討" | "發版說明";
export type Doc = { id: string; type: DocType; title: string; space: string; updated: string; author: string; rovo: string };

const EV_DOCS: Record<string, Doc[]> = {
  bms: [
    { id: "SPEC-BMS-12", type: "規格", title: "BMS SOC 估算規格 v3.2", space: "BMS 韌體", updated: "12/12", author: "張家豪", rovo: "以 EKF 融合庫倫積分與 OCV 查表；-20°C 以下改用低溫補償表，誤差需 ≤ 3%。" },
    { id: "RB-BMS-03", type: "Runbook", title: "電芯過溫保護誤觸發排查", space: "BMS 韌體", updated: "11/28", author: "吳欣怡", rovo: "先確認 NTC 接線與 CAN 0x3A1 訊號，再比對 HIL 台架溫度注入值；多數為台架介面卡掉線。" },
    { id: "PIR-2026-031", type: "事後檢討", title: "BMS SOC 漂移導致剩餘里程誤判", space: "品質", updated: "10/30", author: "楊子軒", rovo: "低溫補償表未隨電芯批次更新；已新增 -20°C 回歸案例與批次檢核。" },
  ],
  ota: [
    { id: "SPEC-OTA-07", type: "規格", title: "OTA 差分包簽章與驗證流程", space: "OTA 平台", updated: "12/09", author: "黃冠宇", rovo: "差分包以 ECDSA P-256 簽章，車端驗證失敗須拒裝並回報；憑證由 Vault 管理。" },
    { id: "RB-OTA-07", type: "Runbook", title: "OTA 簽章憑證輪替", space: "OTA 平台", updated: "12/02", author: "楊子軒", rovo: "憑證到期前 30 天告警；以 Vault 輪替後重跑 test:ota-signature，並更新 CI 變數。" },
    { id: "PIR-2026-019", type: "事後檢討", title: "OTA 差分包簽章憑證過期，3% 車輛安裝失敗", space: "品質", updated: "08/21", author: "楊子軒", rovo: "根因為憑證到期未告警；改善：到期監控、灰度發佈、回滾演練。" },
  ],
  ocpp: [
    { id: "SPEC-OCPP-04", type: "規格", title: "OCPP 2.0.1 遠端啟停介面規格", space: "充電樁", updated: "12/05", author: "林雅婷", rovo: "RemoteStartTransaction 需 3 秒內回應；斷線時排程於本地執行，恢復後補傳紀錄。" },
    { id: "RB-OCPP-02", type: "Runbook", title: "充電樁離線與心跳逾時處理", space: "充電樁", updated: "11/18", author: "何承恩", rovo: "檢查 4G 模組與 WebSocket 重連；超過 15 分鐘離線自動開單給維運。" },
  ],
  app: [
    { id: "PRD-APP-24", type: "規格", title: "v2.4 PRD：智慧充電排程", space: "產品", updated: "12/01", author: "林雅婷", rovo: "使用者設定離峰時段後自動充電；需顯示預估費用與完成時間。" },
    { id: "RB-APP-05", type: "Runbook", title: "App 與雲端充電紀錄不一致", space: "App", updated: "11/22", author: "黃冠宇", rovo: "比對 session id 與雲端事件序號；以補傳 API 修正，勿手動改資料庫。" },
  ],
  power: [
    { id: "SPEC-PWR-02", type: "規格", title: "350 kW 功率模組散熱設計規格", space: "充電樁", updated: "12/08", author: "何承恩", rovo: "IGBT 結溫上限 150°C，液冷流量 ≥ 8 L/min；過溫時降載至 60%。" },
    { id: "PIR-2026-022", type: "事後檢討", title: "IGBT 模組交期延誤影響試產", space: "採購", updated: "09/14", author: "劉建宏", rovo: "單一供應商風險；已啟動二供認證並建立 8 週安全庫存。" },
  ],
  battery: [
    { id: "SPEC-BAT-09", type: "規格", title: "電池包 DV 驗證計畫", space: "電池", updated: "11/30", author: "王志明", rovo: "振動、擠壓、浸水、熱失控 4 大項；振動依 ISO 12405-4。" },
  ],
  eea: [
    { id: "SPEC-EEA-15", type: "規格", title: "CAN DBC 變更管理規範", space: "電子電氣", updated: "12/10", author: "張家豪", rovo: "DBC 變更需附匯流排負載試算，負載超過 70% 須架構審查。" },
  ],
  vcu: [
    { id: "RB-VCU-01", type: "Runbook", title: "VCU HIL 測試失敗排查", space: "VCU", updated: "11/26", author: "吳欣怡", rovo: "先比對扭力命令與回授曲線，再檢查冷啟動情境參數。" },
  ],
  sop: [
    { id: "REL-240", type: "發版說明", title: "v2.4.0 Release Notes", space: "EV 平台 / 發版", updated: "12/16", author: "林雅婷", rovo: "離峰自動充電、OCPP 遠端啟停、CVE 修補；OTA 簽章驗證為發版前必要條件。" },
  ],
  integration: [
    { id: "RB-INT-02", type: "Runbook", title: "整車整合測試排程與台架預約", space: "整合測試", updated: "12/03", author: "陳柏翰", rovo: "台架需提前 5 個工作天預約；卡關時優先順序由專案經理決定。" },
  ],
};

export let DOCS = EV_DOCS;
export const EV_DOC_DATA = EV_DOCS;
export function setDocsData(d: Record<string, Doc[]>) { DOCS = d; }

export function docsFor(m: ModuleId): Doc[] {
  return DOCS[m] ?? [{
    id: `SPEC-${m.toUpperCase()}-01`, type: "規格", title: `${moduleName(m)} 設計規格`, space: moduleName(m), updated: "12/01", author: "林雅婷",
    rovo: `${moduleName(m)} 的介面、驗收標準與相依模組說明。`,
  }];
}

export const DOC_TONE: Record<DocType, string> = {
  規格: "#4c9aff", Runbook: "#22c55e", 事後檢討: "#f59e0b", 發版說明: "#a78bfa",
};
