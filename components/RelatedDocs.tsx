"use client";

import { useState } from "react";
import { DOC_TONE, docsFor } from "@/lib/docs";
import type { ModuleId } from "@/lib/data";
import Icon from "./Icon";

// Confluence 相關文件：規格、runbook、事後檢討，展開看 Rovo 摘要
export default function RelatedDocs({ module, compact = false }: { module: ModuleId; compact?: boolean }) {
  const docs = docsFor(module);
  const [open, setOpen] = useState<string | null>(compact ? null : docs[0]?.id ?? null);
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-100">
        <span className="h-2 w-2 rounded-full bg-[#4c9aff]" />Confluence 相關文件
        <span className="ml-auto text-xs font-normal text-slate-400">回放 · 示範資料</span>
      </div>
      <ul className="space-y-1.5">
        {docs.map((d) => (
          <li key={d.id} className="rounded-lg bg-white/[0.04]">
            <button onClick={() => setOpen(open === d.id ? null : d.id)} className="flex w-full items-center gap-2 px-2.5 py-2 text-left">
              <span className="rounded px-1.5 py-0.5 text-xs font-medium" style={{ background: DOC_TONE[d.type] + "26", color: DOC_TONE[d.type] }}>{d.type}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-slate-100">{d.title}</span>
              <span className="shrink-0 text-xs text-slate-400">{d.updated}</span>
            </button>
            {open === d.id && (
              <div className="border-t border-white/5 px-2.5 py-2 text-sm">
                <div className="flex items-start gap-1.5 text-violet-100">
                  <Icon name="sparkles" className="mt-0.5 h-3.5 w-3.5 text-violet-300" />
                  <span><b className="font-medium text-violet-300">Rovo 摘要：</b>{d.rovo}</span>
                </div>
                <div className="mt-1 text-xs text-slate-400">{d.id} · 空間「{d.space}」 · {d.author}</div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
