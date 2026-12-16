import ExplodeView from "@/components/ExplodeView";

// 整個介面是瀏覽器端模擬（依今天日期計算），不做伺服器預渲染驗證
export const instant = false;

export default function Page() {
  return <ExplodeView kind="charger" />;
}
