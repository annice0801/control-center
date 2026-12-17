"use client";

import { useStore } from "@/lib/store";

// 支援開燈 / 關燈模式的頁面外框（職位工作台、外部廠商、發版工作台）
export default function ThemedPage({ children }: { children: React.ReactNode }) {
  const { theme } = useStore();
  return (
    <div data-theme={theme} className="cc-page-bg min-h-screen text-white transition-colors duration-300">
      {children}
    </div>
  );
}
