import TopBar from "@/components/TopBar";
import VendorsPage from "@/components/Vendors";

// 整個介面是瀏覽器端模擬，不做伺服器預渲染驗證
export const instant = false;

export default function Page() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#13233f_0%,#070b14_55%)] text-white">
      <TopBar back={{ href: "/", label: "回到展間" }} />
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6">
        <VendorsPage />
      </main>
    </div>
  );
}
