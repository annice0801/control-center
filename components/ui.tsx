"use client";

import { statusOf, type StatusId } from "@/lib/data";

export function Ring({
  pct, size = 44, stroke = 4, color = "#38bdf8", children, pulse = false, textClass = "",
}: { pct: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode; pulse?: boolean; textClass?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {pulse && <span className="cc-pulse-ring absolute inset-0 rounded-full border-2" style={{ borderColor: color }} />}
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      <span className={`absolute font-semibold tabular-nums ${size < 36 ? "text-[8px]" : "text-[10px]"} ${textClass}`}>{children ?? `${pct}%`}</span>
    </div>
  );
}

export function Panel({
  title, right, children, className = "",
}: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatusPill({ status }: { status: StatusId }) {
  const s = statusOf(status);
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ background: s.color + "22", color: s.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  );
}

export const TOOL_COLOR: Record<string, string> = {
  Jira: "#2684ff", GitLab: "#fc6d26", "GitLab CI": "#fc6d26", GitHub: "#a3a3a3", Confluence: "#4c9aff",
  Rovo: "#8f7ee7", JFrog: "#40be46", "JFrog Xray": "#40be46", "Red Hat": "#ee0000", "Red Hat OpenShift": "#ee0000",
  Oracle: "#f80000", "Oracle ERP": "#f80000", "Oracle PLM": "#f80000", "Oracle CX": "#f80000", "Oracle HCM": "#f80000",
  Release: "#22c55e", Teams: "#7b83eb", "Jira Automation": "#2684ff",
};

export function ToolTag({ tool }: { tool: string }) {
  const c = TOOL_COLOR[tool] ?? "#94a3b8";
  return (
    <span className="inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: c + "22", color: c }}>
      {tool}
    </span>
  );
}

export function Bar({ pct, color = "#38bdf8" }: { pct: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}
