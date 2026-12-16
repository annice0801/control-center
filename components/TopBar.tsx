"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./SplashScreen";
import { TOOL_COLOR } from "./ui";
import Rovo from "./Rovo";

const TOOLS = ["Jira", "Rovo", "Confluence", "GitLab", "GitHub", "JFrog", "Red Hat", "Oracle"];

export default function TopBar({ transparent = false, back }: { transparent?: boolean; back?: { href: string; label: string } }) {
  const [time, setTime] = useState("");
  const [rovo, setRovo] = useState(false);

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
        <button
          onClick={() => setRovo(true)}
          className="ml-auto rounded-lg bg-gradient-to-r from-violet-500 to-indigo-500 px-3 py-1.5 text-xs font-medium text-white shadow-lg shadow-violet-500/20 lg:ml-2"
        >
          ✦ 問 Rovo
        </button>
        <span className="hidden w-16 text-right font-mono text-xs text-slate-400 sm:inline">{time}</span>
      </header>
      {rovo && <Rovo onClose={() => setRovo(false)} />}
    </>
  );
}
