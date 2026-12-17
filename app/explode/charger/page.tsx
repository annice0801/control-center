import EvOnly from "@/components/EvOnly";
import ExplodeView from "@/components/ExplodeView";

// 整個介面是瀏覽器端模擬（依今天日期計算），不做伺服器預渲染驗證
export const instant = false;

export default function Page() {
  return <EvOnly title="充電樁分解圖"><ExplodeView kind="charger" /></EvOnly>;
}
