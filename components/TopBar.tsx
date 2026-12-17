"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./SplashScreen";
import { TOOL_COLOR } from "./ui";
import Rovo from "./Rovo";
import Icon from "./Icon";
import { INDUSTRIES } from "@/lib/industry";
import { useStore } from "@/lib/store";
import { CONN_LABEL, TOOLS } from "@/lib/mcp";

export default function TopBar({ transparent = false, back, themeToggle = false }: { transparent?: boolean; back?: { href: string; label: string }; themeToggle?: boolean }) {
  const [time, setTime] = useState("");
  const [rovo, setRovo] = useState(false);
  const { db, resetDemo, theme, setTheme, mode, setMode } = useStore();
  const [menu, setMenu] = useState<"" | "data" | "tools">("");
  const [projector, setProjector] = useState(() => typeof window !== "undefined" && localStorage.getItem("cc-projector") === "1");
  const toggleProjector = () => {
    const on = !projector;
    setProjector(on);
    localStorage.setItem("cc-projector", on ? "1" : "0");
    document.documentElement.classList.toggle("cc-projector", on);
  };
  const dbInfo = {
    ok: { dot: "#22c55e", text: "MongoDB 已存檔", tip: "所有變更即時寫入 MongoDB（control-center 資料庫）" },
    error: { dot: "#f59e0b", text: "存檔失敗", tip: "最近一次寫入失敗，請檢查網路或資料庫；畫面資料仍保留在瀏覽器" },
    offline: { dot: "#ef4444", text: "離線 · 預載資料", tip: "連不上資料庫，目前使用預載資料（上次快照），可照常示範" },
    loading: { dot: "#94a3b8", text: "同步中", tip: "畫面已用預載資料顯示，正在背景向資料庫取最新資料" },
    replay: { dot: "#a78bfa", text: "回放模式", tip: "離線回放：不連任何外部服務與資料庫，所有資料都是預載的示範資料，變更只存在這台瀏覽器" },
  }[db];
  const primary = TOOLS.filter((t) => t.tier === "primary");
  const secondary = TOOLS.filter((t) => t.tier === "secondary");

  useEffect(() => { document.documentElement.classList.toggle("cc-projector", projector); }, [projector]);

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("zh-TW", { hour12: false }));
    const t = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(t); clearTimeout(first); };
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 flex h-14 items-center gap-3 whitespace-nowrap px-4 sm:px-6 [&>*]:shrink-0 ${
          transparent ? "bg-gradient-to-b from-slate-950/70 to-transparent" : "border-b border-white/10 bg-slate-950/80 backdrop-blur"
        }`}
      >
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600">
            <Logo className="h-5 w-5 text-white" />
          </span>
          <span className="hidden font-semibold text-white sm:inline">Control Center</span>
        </Link>
        <IndustryTabs />
        {back && (
          <Link href={back.href} className="rounded-lg border border-white/10 px-2.5 py-1 text-sm text-slate-300 hover:bg-white/10">
            ←<span className="hidden 2xl:inline"> {back.label}</span>
          </Link>
        )}

        {/* 主推工具：Jira / Confluence / GitLab / JFrog，清楚標示連線狀態 */}
        <div className="ml-auto hidden items-center gap-1.5 xl:flex">
          {primary.map((t) => {
            const c = CONN_LABEL[t.status];
            return (
              <span key={t.id} title={`${t.id}：${c.text}（${t.via}）— ${c.tip}`}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1 text-sm text-white">
                <span className="h-2 w-2 rounded-full" style={{ background: TOOL_COLOR[t.id] }} />
                <span className="font-medium">{t.id}</span>
                <span className="rounded px-1 text-xs" style={{ background: c.dot + "26", color: c.dot }}>{c.text}</span>
              </span>
            );
          })}
          <div className="relative">
            <button onClick={() => setMenu(menu === "tools" ? "" : "tools")}
              className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10">其他 {secondary.length} ▾</button>
            {menu === "tools" && (
              <div className="absolute right-0 top-9 z-50 w-72 rounded-xl border border-white/10 bg-slate-900/95 p-3 text-sm shadow-2xl backdrop-blur">
                <div className="mb-2 text-xs text-slate-400">次要工具（示範中不主打）</div>
                {secondary.map((t) => {
                  const c = CONN_LABEL[t.status];
                  return (
                    <div key={t.id} className="flex items-center gap-2 py-1">
                      <span className="h-2 w-2 rounded-full" style={{ background: c.dot }} />
                      <span className="text-slate-200">{t.id}</span>
                      <span className="text-xs text-slate-400">{t.via}</span>
                      <span className="ml-auto text-xs" style={{ color: c.dot }}>{c.text}</span>
                    </div>
                  );
                })}
                <div className="mt-2 border-t border-white/10 pt-2 text-xs leading-relaxed text-slate-400">
                  <b className="text-violet-300">回放</b>＝重播預錄的 MCP 回應（示範資料）；<b className="text-amber-300">模擬</b>＝本機假資料；<b className="text-slate-300">未連線</b>＝尚未串接。
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 資料來源：MongoDB / 離線預載 / 回放模式 */}
        <div className="relative ml-auto xl:ml-1">
          <button onClick={() => setMenu(menu === "data" ? "" : "data")} title={dbInfo.tip}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/60 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10">
            <span className="h-2 w-2 rounded-full" style={{ background: dbInfo.dot, boxShadow: `0 0 6px ${dbInfo.dot}` }} />
            <span className="hidden lg:inline">{dbInfo.text}</span>
          </button>
          {menu === "data" && (
            <div className="absolute right-0 top-9 z-50 w-72 rounded-xl border border-white/10 bg-slate-900/95 p-3 text-sm text-slate-300 shadow-2xl backdrop-blur">
              <p className="text-xs leading-relaxed">{dbInfo.tip}</p>
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-1 text-xs">
                {(["live", "replay"] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)}
                    className={`rounded-md px-2 py-1.5 ${mode === m ? "bg-sky-500/25 text-sky-100" : "text-slate-400 hover:bg-white/5"}`}>
                    {m === "live" ? "連線資料庫" : "離線回放"}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">客戶現場網路不穩時切到「離線回放」，不需要任何網路連線。</p>
              <button
                onClick={async () => { if (confirm("確定要重置為示範資料？目前的留言、旗標、稽核紀錄與狀態變更都會清除。")) { await resetDemo(); setMenu(""); } }}
                className="mt-2 w-full rounded-lg bg-red-500/15 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/25"
              >
                重置為示範資料
              </button>
            </div>
          )}
        </div>
        {themeToggle && (
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={theme === "dark" ? "切換為淺色（開燈）" : "切換為深色（關燈）"}
            className="flex items-center gap-1 rounded-full border border-white/10 bg-slate-900/60 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} className="h-3.5 w-3.5" />{theme === "dark" ? "開燈" : "關燈"}
          </button>
        )}
        <button onClick={toggleProjector} title="投影模式：整體放大字級，投影或大螢幕簡報時使用"
          className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-xs md:flex ${projector ? "border-sky-400/60 bg-sky-500/20 text-sky-100" : "border-white/10 bg-slate-900/60 text-slate-200 hover:bg-white/10"}`}>
          <Icon name="eye" className="h-3.5 w-3.5" />投影{projector ? " ON" : ""}
        </button>
        <button
          onClick={() => setRovo(true)}
          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 px-3 py-1.5 text-sm font-medium text-white shadow-lg shadow-violet-500/20"
        >
          <Icon name="sparkles" className="h-4 w-4" />AI 指令<span className="hidden 2xl:inline"> · MCP</span>
        </button>
        <span className="hidden w-16 text-right font-mono text-sm text-slate-300 2xl:inline">{time}</span>
      </header>
      {rovo && <Rovo onClose={() => setRovo(false)} />}
    </>
  );
}

// 示範產業切換：同一套平台，換一整套情境資料
function IndustryTabs() {
  const { industry, setIndustry } = useStore();
  return (
    <div role="tablist" aria-label="示範產業" className="flex items-center gap-0.5 rounded-xl border border-white/15 bg-slate-900/70 p-0.5">
      {INDUSTRIES.map((i) => (
        <button key={i.id} role="tab" aria-selected={industry === i.id} onClick={() => industry !== i.id && setIndustry(i.id)}
          title={`示範產業：${i.label}（${i.sub}）`}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm ${industry === i.id ? (i.id === "fin" ? "bg-orange-500 text-white" : "bg-sky-500 text-white") : "text-slate-300 hover:bg-white/10"}`}>
          <Icon name={i.icon} className="h-4 w-4" />{i.label}<span className="hidden text-xs opacity-80 2xl:inline">{i.sub}</span>
        </button>
      ))}
    </div>
  );
}
