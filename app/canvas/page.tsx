import EvOnly from "@/components/EvOnly";
import CanvasPage from "@/components/canvas/CanvasPage";

// 整個介面是瀏覽器端模擬（依今天日期計算），不做伺服器預渲染驗證
export const instant = false;

export default function Page() {
  return <EvOnly title="空間拓撲畫布"><CanvasPage /></EvOnly>;
}
