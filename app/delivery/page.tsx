import TopBar from "@/components/TopBar";
import ThemedPage from "@/components/ThemedPage";
import RoleNav from "@/components/RoleNav";
import Delivery from "@/components/Delivery";

export const instant = false;

export default function Page() {
  return (
    <ThemedPage>
      <TopBar back={{ href: "/", label: "回到展間" }} themeToggle />
      <main className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6">
        <RoleNav current="delivery" />
        <Delivery />
      </main>
    </ThemedPage>
  );
}
