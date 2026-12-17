"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import TopBar from "./TopBar";
import ThemedPage from "./ThemedPage";
import Icon from "./Icon";

// 只屬於車廠示範的頁面（分解圖、空間拓撲畫布）：金融模式下改顯示切換提示，避免拿到不相容的資料
export default function EvOnly({ title, children }: { title: string; children: React.ReactNode }) {
  const { industry, setIndustry } = useStore();
  if (industry === "ev") return <>{children}</>;
  return (
    <ThemedPage>
      <TopBar back={{ href: "/", label: "主畫面" }} />
      <main className="mx-auto mt-24 max-w-lg rounded-2xl border border-white/10 bg-slate-900/60 p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300"><Icon name="bolt" className="h-6 w-6" /></span>
        <h1 className="mt-4 text-xl font-semibold text-white">{title}是車廠示範專用</h1>
        <p className="mt-2 text-sm text-slate-400">目前是「金融」示範產業，沒有實體零件可拆解。可以切回車廠查看，或回到金融主畫面。</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => setIndustry("ev")} className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400">切換到車廠</button>
          <Link href="/" className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-200 hover:bg-white/10">回金融主畫面</Link>
        </div>
      </main>
    </ThemedPage>
  );
}
