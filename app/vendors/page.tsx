import TopBar from "@/components/TopBar";
import ThemedPage from "@/components/ThemedPage";
import RoleNav from "@/components/RoleNav";
import VendorsPage from "@/components/Vendors";

// 整個介面是瀏覽器端模擬，不做伺服器預渲染驗證
export const instant = false;

export default function Page() {
  return (
    <ThemedPage>
      <TopBar back={{ href: "/", label: "回到展間" }} themeToggle />
      <main className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6">
        <RoleNav current="vendors" />
        <VendorsPage />
      </main>
    </ThemedPage>
  );
}
