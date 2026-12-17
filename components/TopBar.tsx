"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./SplashScreen";
import { TOOL_COLOR } from "./ui";
import Rovo from "./Rovo";
import { useStore } from "@/lib/store";

const TOOLS = ["Jira", "Rovo", "Confluence", "GitLab", "GitHub", "JFrog", "Red Hat", "Oracle"];

export default function TopBar({ transparent = false, back, themeToggle = false }: { transparent?: boolean; back?: { href: string; label: string }; themeToggle?: boolean }) {
  const [time, setTime] = useState("");
  const [rovo, setRovo] = useState(false);
  const { db, resetDemo, theme, setTheme } = useStore();
  const [menu, setMenu] = useState(false);
  const dbInfo = {
    ok: { dot: "#22c55e", text: "MongoDB 已存檔", tip: "所有變更即時寫入 MongoDB（control-center 資料庫）" },
    error: { dot: "#f59e0b", text: "存檔失敗", tip: "最近一次寫入失敗，請檢查網路或資料庫" },
    offline: { dot: "#ef4444", text: "未連線資料庫", tip: "讀不到資料庫，目前為本機示範資料，變更不會保存" },
    loading: { dot: "#94a3b8", text: "連線中", tip: "" },
  }[db];

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("zh-TW", { hour12: false }));
    const t = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(t); clearTimeout(first); };
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 flex h-14 items-center gap-4 px-4 sm:px-6 ${
          transparent ? "bg-gradient-to-b from-slate-950/70 to-transparent" : "border-b border-white/10 bg-slate-950/80 backdrop-blur"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600">
            <Logo className="h-5 w-5 text-white" />
          </span>
          <span className="hidden font-semibold text-white sm:inline">Control Center</span>
        </Link>
        {back && (
          <Link href={back.href} className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10">
            ← {back.label}
          </Link>
        )}

        <div className="ml-auto hidden items-center gap-1.5 lg:flex">
          {TOOLS.map((t) => (
            <span key={t} title={`${t}：已連線（模擬）`} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/50 px-2 py-0.5 text-[11px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: TOOL_COLOR[t] ?? "#22c55e", boxShadow: `0 0 6px ${TOOL_COLOR[t]}` }} />
              {t}
            </span>
          ))}
        </div>
        <div className="relative ml-auto lg:ml-2">
          <button onClick={() => setMenu(!menu)} title={dbInfo.tip}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: dbInfo.dot, boxShadow: `0 0 6px ${dbInfo.dot}` }} />
            <span className="hidden sm:inline">{dbInfo.text}</span>
          </button>
          {menu && (
            <div className="absolute right-0 top-9 z-50 w-64 rounded-xl border border-white/10 bg-slate-900/95 p-3 text-xs text-slate-300 shadow-2xl backdrop-blur">
              <p>{dbInfo.tip}</p>
              {db !== "offline" && (
                <button
                  onClick={async () => { if (confirm("確定要把資料庫重置為示範資料？目前的留言、旗標與狀態變更都會清除。")) { await resetDemo(); setMenu(false); } }}
                  className="mt-2 w-full rounded-lg bg-red-500/15 px-3 py-1.5 text-red-200 hover:bg-red-500/25"
                >
                  重置為示範資料
                </button>
              )}
            </div>
          )}
        </div>
        {themeToggle && (
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={theme === "dark" ? "切換為淺色（開燈）" : "切換為深色（關燈）"}
            className="flex items-center gap-1 rounded-full border border-white/10 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
          >
            {theme === "dark" ? "☀ 開燈" : "🌙 關燈"}
          </button>
        )}
        <button
          onClick={() => setRovo(true)}
          className="rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg shadow-violet-500/20"
        >
          ✦ 問 Rovo
        </button>
        <span className="hidden w-16 text-right font-mono text-xs text-slate-400 sm:inline">{time}</span>
      </header>
      {rovo && <Rovo onClose={() => setRovo(false)} />}
    </>
  );
}
