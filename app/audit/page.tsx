import TopBar from "@/components/TopBar";
import ThemedPage from "@/components/ThemedPage";
import RoleNav from "@/components/RoleNav";
import AuditTrail from "@/components/AuditTrail";

export const instant = false;

export default function Page() {
  return (
    <ThemedPage>
      <TopBar back={{ href: "/", label: "回到展間" }} themeToggle />
      <main className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6">
        <RoleNav current="audit" />
        <div>
          <div className="text-sm text-slate-400">Audit Trail · 金融等級可追溯</div>
          <h1 className="text-2xl font-semibold text-white">AI 稽核軌跡</h1>
          <p className="text-[15px] text-slate-300">AI 做了哪些動作、代表誰、用什麼權限、寫入前由誰核准、時間點 —— 每一筆都可匯出給稽核。</p>
        </div>
        <AuditTrail />
      </main>
    </ThemedPage>
  );
}
