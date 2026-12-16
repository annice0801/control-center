"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { ToolTag } from "./ui";

// 顯示最新一筆事件（自動化流轉、手動變更、發版核准）
export default function Toaster() {
  const { events } = useStore();
  const latest = events[0];
  const [hidden, setHidden] = useState<number | null>(latest?.id ?? null);

  useEffect(() => {
    if (!latest) return;
    const t = setTimeout(() => setHidden(latest.id), 5000);
    return () => clearTimeout(t);
  }, [latest]);

  if (!latest || hidden === latest.id) return null;
  const color = { auto: "border-emerald-400/40", manual: "border-sky-400/40", warn: "border-amber-400/50", release: "border-emerald-400/60" }[latest.kind];
  return (
    <div key={latest.id} className={`cc-fade-up fixed bottom-24 right-4 z-50 w-[min(420px,calc(100vw-2rem))] rounded-xl border ${color} bg-slate-900/95 p-3 text-sm shadow-2xl backdrop-blur`}>
      <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-400">
        <ToolTag tool={latest.tool} />
        {latest.kind === "auto" ? "自動化流轉" : latest.kind === "warn" ? "注意" : latest.kind === "release" ? "發版" : "手動變更"}
        <span className="ml-auto font-mono">{latest.time}</span>
        <button onClick={() => setHidden(latest.id)} className="hover:text-white">✕</button>
      </div>
      <p className="text-slate-200">{latest.text}</p>
    </div>
  );
}
