"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "初始化核心模組…",
  "載入使用者設定…",
  "連線至服務節點…",
  "同步裝置狀態…",
  "準備就緒",
];

export default function SplashScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => Math.min(100, p + Math.random() * 9 + 3));
    }, 120);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [progress, onDone]);

  const step = STEPS[Math.min(STEPS.length - 1, Math.floor((progress / 100) * STEPS.length))];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#0f1b33_0%,#05070d_70%)]">
      <div className="relative mb-8 flex h-24 w-24 items-center justify-center">
        <span className="cc-pulse-ring absolute inset-0 rounded-3xl border border-sky-400/50" />
        <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-[0_0_60px_-10px_rgba(56,189,248,0.7)]">
          <Logo className="h-12 w-12 text-white" />
        </div>
      </div>

      <h1 className="text-3xl font-semibold tracking-tight text-white">Control Center</h1>
      <p className="mt-1 text-sm text-slate-400">控制中心</p>

      <div className="mt-10 w-72">
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex justify-between font-mono text-xs text-slate-500">
          <span>{step}</span>
          <span>{Math.floor(progress)}%</span>
        </div>
      </div>

      <p className="absolute bottom-6 font-mono text-xs text-slate-600">v1.0.0 · © 2026 Control Center</p>
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21" strokeLinecap="round" />
    </svg>
  );
}
