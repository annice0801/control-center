"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "./Icon";
import { ROLES, UI, type RoleId } from "@/lib/data";

// 示範主推視角：對應封面的三層 + 事件值班；其餘收進「更多視角」
export const FEATURED: { layer: string; items: { id: string; label: string; icon: string; href: string }[] }[] = [
  { layer: "協作層", items: [{ id: "pm", label: "PM / PO", icon: "diamond", href: "/role/pm" }] },
  { layer: "開發層", items: [
    { id: "sw", label: "RD", icon: "code", href: "/role/sw" },
    { id: "release", label: "Tech Lead / 發版", icon: "rocket", href: "/release" },
    { id: "delivery", label: "交付管線", icon: "pipeline", href: "/delivery" },
  ] },
  { layer: "管理層", items: [{ id: "audit", label: "稽核", icon: "audit", href: "/role/audit" }] },
  { layer: "值班", items: [{ id: "oncall", label: "事件值班", icon: "pager", href: "/oncall" }] },
];
// 其他視角：名稱跟著目前示範產業的職稱
export function moreItems() {
  const role = (id: RoleId) => ROLES.find((r) => r.id === id)!;
  const short = (t: string) => t.replace(/\s*[A-Za-z].*$/, "").replace(/\s*\/.*$/, "") || t;
  return [
    ...(["gm", "projm", "hw", "purchasing", "sales", "hr"] as RoleId[]).map((id) => ({ id, label: short(role(id).title), icon: role(id).icon, href: `/role/${id}` })),
    { id: "vendors", label: "外部廠商", icon: "factory", href: "/vendors" },
    ...(UI.hasCanvas ? [{ id: "canvas", label: "空間拓撲畫布", icon: "hub", href: "/canvas" }] : []),
  ];
}

export default function RoleNav({ current }: { current: string }) {
  const [more, setMore] = useState(false);
  const [info, setInfo] = useState(false);
  const MORE = moreItems();
  const inMore = MORE.find((m) => m.id === current);
  return (
    <nav className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="relative">
        <button onClick={() => setInfo(!info)}
          className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-sm text-amber-100">
          <Icon name="eye" className="h-4 w-4" />視角切換（示範模式）<Icon name="more" className="h-3.5 w-3.5 opacity-70" />
        </button>
        {info && (
          <div className="absolute left-0 top-10 z-30 w-80 rounded-xl border border-white/10 bg-slate-900/95 p-3 text-sm leading-relaxed text-slate-200 shadow-2xl backdrop-blur">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-white"><Icon name="lock" className="h-4 w-4 text-sky-300" />正式環境不能自行切換角色</div>
            示範時為了說明不同職務看到的畫面，開放任意切換。正式環境走 SSO 單一登入（Entra ID / Okta），
            角色依群組自動帶入，資料權限繼承自 Jira、Confluence、GitLab、JFrog 既有的專案權限；AI 透過 MCP 呼叫時也沿用同一份 OAuth 2.1 權限。
          </div>
        )}
      </div>
      {FEATURED.map((g) => (
        <div key={g.layer} className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/50 p-1">
          <span className="px-1.5 text-xs text-slate-400">{g.layer}</span>
          {g.items.map((it) => (
            <Link key={it.id} href={it.href}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${it.id === current ? "bg-sky-500/25 text-sky-100" : "text-slate-200 hover:bg-white/5"}`}>
              <Icon name={it.icon} className="h-4 w-4" />{it.label}
            </Link>
          ))}
        </div>
      ))}
      <div className="relative">
        <button onClick={() => setMore(!more)}
          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm ${inMore ? "bg-sky-500/25 text-sky-100" : "text-slate-300 hover:bg-white/5"}`}>
          {inMore ? <><Icon name={inMore.icon} className="h-4 w-4" />{inMore.label}</> : "更多視角"} ▾
        </button>
        {more && (
          <div className="absolute right-0 top-10 z-30 w-48 rounded-xl border border-white/10 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur">
            {MORE.map((m) => (
              <Link key={m.id} href={m.href} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-slate-200 hover:bg-white/10">
                <Icon name={m.icon} className="h-4 w-4 text-slate-400" />{m.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
