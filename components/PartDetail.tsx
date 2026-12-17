"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  HEALTH_COLOR, downstreamOf, fmtDate, dueDate, jqlOf, moduleHealth, moduleName, partProgress, type Part,
} from "@/lib/data";
import { Ring, StatusPill } from "./ui";
import Icon from "./Icon";

const MIN = -20, MAX = 18; // 時程軸：相對本週的週數

export default function PartDetail({ part, index, total, onPrev, onNext }: {
  part: Part; index: number; total: number; onPrev: () => void; onNext: () => void;
}) {
  const { tasks } = useStore();
  const h = moduleHealth(tasks, part.module);
  const pct = partProgress(part);
  const related = tasks.filter((t) => t.module === part.module);
  const down = [...downstreamOf(part.module)];
  const pos = (w: number) => ((w - MIN) / (MAX - MIN)) * 100;

  return (
    <div key={part.id} className="cc-fade-up flex h-full flex-col gap-4 overflow-y-auto p-5">
      <div className="flex items-start gap-4">
        <Ring pct={pct} size={64} stroke={6} color={HEALTH_COLOR[h.level]} pulse={h.level === "risk"} />
        <div className="min-w-0 flex-1">
          <div className="text-xs text-slate-400">零件 {index + 1} / {total}</div>
          <h2 className="text-xl font-semibold text-white">{part.name}</h2>
          <div className="text-xs text-slate-400">{part.sub}</div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <Info k="供應商" v={part.supplier} />
        <Info k="負責人" v={part.owner} />
        <Info k="所屬模組" v={moduleName(part.module)} />
        <Info k="健康度" v={h.level === "risk" ? "● 有卡關" : h.level === "warn" ? "● 有逾期" : "● 正常"} />
      </dl>

      <div className="rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200"><Icon name="pin" className="h-3.5 w-3.5 align-[-2px]" /> {part.note}</div>

      {/* 時程甘特 */}
      <div>
        <div className="mb-2 text-xs font-medium text-slate-300">時程進度安排</div>
        <div className="relative space-y-2.5 rounded-xl bg-slate-950/50 p-3">
          <div className="absolute bottom-2 top-2 z-10 w-px bg-sky-400" style={{ left: `calc(12px + (100% - 24px) * ${pos(0) / 100})` }}>
            <span className="absolute -top-0.5 left-1 text-xs text-sky-300">本週</span>
          </div>
          {part.phases.map((ph) => (
            <div key={ph.name}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">{ph.name}</span>
                <span className="tabular-nums text-slate-400">{ph.pct}%</span>
              </div>
              <div className="relative h-2.5 rounded-full bg-white/5">
                <div
                  className="absolute h-full overflow-hidden rounded-full bg-white/15"
                  style={{ left: `${pos(ph.start)}%`, width: `${pos(ph.end) - pos(ph.start)}%` }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-700"
                    style={{ width: `${ph.pct}%`, background: ph.pct === 100 ? "#22c55e" : ph.start <= 0 && ph.end >= 0 ? HEALTH_COLOR[h.level] : "#38bdf8" }}
                  />
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-between pt-1 text-xs text-slate-500"><span>-20 週</span><span>SOP +18 週</span></div>
        </div>
      </div>

      {/* Jira JQL 綁定 */}
      <div>
        <div className="mb-1 text-xs font-medium text-slate-300">Jira 即時查詢</div>
        <code className="block rounded-lg bg-slate-950/70 px-3 py-2 font-mono text-xs text-sky-300">{jqlOf(part.module)}</code>
        <ul className="mt-2 space-y-1.5">
          {related.map((t) => (
            <li key={t.key} className="flex items-center gap-2 text-xs">
              <span className="font-mono text-slate-500">{t.key}</span>
              <span className="min-w-0 flex-1 truncate text-slate-200">{t.title}</span>
              <span className="text-xs text-slate-500">{fmtDate(dueDate(t))}</span>
              <StatusPill status={t.status} />
            </li>
          ))}
        </ul>
      </div>

      {down.length > 0 && (
        <div className="text-xs">
          <div className="mb-1 font-medium text-slate-300">延誤時會影響的下游模組</div>
          <div className="flex flex-wrap gap-1.5">
            {down.map((d) => <span key={d} className="rounded-full bg-red-400/10 px-2 py-0.5 text-red-200">{moduleName(d)}</span>)}
          </div>
        </div>
      )}

      <div className="mt-auto flex items-center gap-2 pt-2">
        <button onClick={onPrev} className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/10">← 上一個</button>
        <button onClick={onNext} className="flex-1 rounded-lg bg-sky-500 px-3 py-2 text-xs font-medium text-white hover:bg-sky-400">下一個零件 →</button>
        <Link href="/role/projm" className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/10">影響範圍圖</Link>
      </div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-white/5 px-3 py-2">
      <dt className="text-xs text-slate-500">{k}</dt>
      <dd className="truncate text-slate-200">{v}</dd>
    </div>
  );
}
