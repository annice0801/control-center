"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { fmtAgo, reasonOf } from "@/lib/collab";
import { useStore } from "@/lib/store";
import {
  MODULES, PEOPLE, STATUSES, dueDate, fmtDate, isOverdue, isThisWeek, moduleName, todayOffset,
  type ModuleId, type StatusId, type Task,
} from "@/lib/data";
import { Panel, StatusPill, ToolTag } from "./ui";
import Icon from "./Icon";

// ---------- 本週到期但尚未完成 ----------
export function DueThisWeek({ tasks, mine }: { tasks: Task[]; mine?: string }) {
  const [onlyMine, setOnlyMine] = useState(false);
  const { flags, openCard } = useStore();
  const list = tasks
    .filter((t) => isThisWeek(t) && t.status !== "done" && (!onlyMine || t.assignee === mine))
    .sort((a, b) => a.dueOffset - b.dueOffset);
  const today = todayOffset();

  return (
    <Panel
      title={<>本週到期・尚未完成 <span className="ml-1 rounded-full bg-amber-400/15 px-2 text-amber-300">{list.length}</span></>}
      right={mine && (
        <label className="flex items-center gap-1.5 text-xs text-slate-400">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="accent-sky-500" />
          只看我（{mine}）
        </label>
      )}
    >
      <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
        {list.length === 0 && <li className="py-6 text-center text-xs text-slate-500">本週沒有未完成的到期任務</li>}
        {list.map((t) => {
          const late = t.dueOffset < today;
          const isToday = t.dueOffset === today;
          return (
            <li key={t.key + t.status} onClick={() => openCard(t.key, mine ?? "訪客")}
              className={`cc-fade-up cursor-pointer rounded-xl border p-3 hover:bg-white/[0.06] ${flags[t.key] ? "border-red-500/50 bg-red-950/30" : "border-white/5 bg-white/[0.03]"}`}>
              <div className="flex items-center gap-2 text-xs">
                {flags[t.key] && <span title="阻塞中" className="text-red-400"><Icon name="flag" className="h-3.5 w-3.5" /></span>}
                <span className="font-mono text-slate-500">{t.key}</span>
                <ToolTag tool={t.source} />
                <span className={`ml-auto ${late ? "text-red-300" : isToday ? "text-amber-300" : "text-slate-400"}`}>
                  {late ? "已逾期 · " : isToday ? "今天到期 · " : ""}{fmtDate(dueDate(t))}
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-100">{t.title}</div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                <StatusPill status={t.status} />
                <span>{t.assignee}</span>
                <span className="truncate">· {moduleName(t.module)}</span>
                {t.priority === "Highest" && <span className="ml-auto text-red-300">▲ Highest</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

// ---------- 負責人 × 任務狀態 二維統計表 ----------
export function AssigneeMatrix({ tasks }: { tasks: Task[] }) {
  const [mod, setMod] = useState<ModuleId | "all">("all");
  const [src, setSrc] = useState<"all" | Task["source"]>("all");
  const [week, setWeek] = useState(false);
  const [cell, setCell] = useState<{ a: string; s: StatusId } | null>(null);

  const filtered = useMemo(
    () => tasks.filter((t) => (mod === "all" || t.module === mod) && (src === "all" || t.source === src) && (!week || isThisWeek(t))),
    [tasks, mod, src, week],
  );
  const people = PEOPLE.map((p) => p.name).filter((n) => tasks.some((t) => t.assignee === n));
  const count = (a: string, s: StatusId) => filtered.filter((t) => t.assignee === a && t.status === s).length;
  const max = Math.max(1, ...people.flatMap((a) => STATUSES.map((s) => count(a, s.id))));
  const picked = cell ? filtered.filter((t) => t.assignee === cell.a && t.status === cell.s) : [];

  const sel = "rounded-lg border border-white/10 bg-slate-950 px-2 py-1 text-xs text-slate-200";
  return (
    <Panel
      title="負責人 × 任務狀態"
      right={
        <div className="flex flex-wrap items-center gap-2">
          <select className={sel} value={mod} onChange={(e) => setMod(e.target.value as ModuleId | "all")}>
            <option value="all">全部模組</option>
            {MODULES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select className={sel} value={src} onChange={(e) => setSrc(e.target.value as typeof src)}>
            <option value="all">全部來源</option>
            <option>Jira</option><option>GitLab</option><option>GitHub</option>
          </select>
          <label className="flex items-center gap-1 text-xs text-slate-400">
            <input type="checkbox" checked={week} onChange={(e) => setWeek(e.target.checked)} className="accent-sky-500" />本週到期
          </label>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="w-20 px-2 text-left font-normal text-slate-500">負責人</th>
              {STATUSES.map((s) => (
                <th key={s.id} className="px-1 font-medium" style={{ color: s.color }}>
                  {s.label}<div className="text-xs font-normal text-slate-500">{s.zh}</div>
                </th>
              ))}
              <th className="w-12 px-1 font-normal text-slate-500">合計</th>
            </tr>
          </thead>
          <tbody>
            {people.map((a) => {
              const total = STATUSES.reduce((n, s) => n + count(a, s.id), 0);
              return (
                <tr key={a}>
                  <td className="whitespace-nowrap px-2 text-slate-300">{a}</td>
                  {STATUSES.map((s) => {
                    const n = count(a, s.id);
                    const on = cell?.a === a && cell.s === s.id;
                    return (
                      <td key={s.id} className="p-0">
                        <button
                          disabled={!n}
                          onClick={() => setCell(on ? null : { a, s: s.id })}
                          className={`h-8 w-full rounded-md text-center tabular-nums transition ${on ? "ring-2 ring-white" : ""} ${n ? "text-white hover:brightness-125" : "text-slate-700"}`}
                          style={{ background: n ? s.color + Math.round(25 + (n / max) * 140).toString(16).padStart(2, "0") : "rgba(255,255,255,0.02)" }}
                        >
                          {n || "·"}
                        </button>
                      </td>
                    );
                  })}
                  <td className="text-center tabular-nums text-slate-400">{total}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {cell && (
        <div className="cc-fade-up mt-3 rounded-xl bg-slate-950/60 p-3">
          <div className="mb-2 text-xs text-slate-400">
            篩選：{cell.a} × <StatusPill status={cell.s} />
            <code className="ml-2 font-mono text-xs text-sky-300">assignee = &quot;{cell.a}&quot; AND status = &quot;{STATUSES.find((s) => s.id === cell.s)!.label}&quot;</code>
          </div>
          {picked.map((t) => (
            <div key={t.key} className="flex items-center gap-2 py-1 text-xs">
              <span className="font-mono text-slate-500">{t.key}</span>
              <span className="flex-1 text-slate-200">{t.title}</span>
              <span className={isOverdue(t) ? "text-red-300" : "text-slate-500"}>{fmtDate(dueDate(t))}</span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ---------- 事件紀錄（也是稽核軌跡） ----------
export function EventLog({ title = "即時事件 / Webhook 紀錄", limit = 12 }: { title?: string; limit?: number }) {
  const { events } = useStore();
  const tone = { auto: "text-emerald-300", manual: "text-sky-300", warn: "text-amber-300", release: "text-emerald-300" };
  return (
    <Panel title={title}>
      <ul className="max-h-[320px] space-y-2 overflow-y-auto text-xs">
        {events.slice(0, limit).map((e) => (
          <li key={e.id} className="cc-fade-up flex gap-2">
            <span className="shrink-0 font-mono text-slate-500">{e.time}</span>
            <ToolTag tool={e.tool} />
            <span className={tone[e.kind]}>{e.text}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ---------- 阻塞旗標收件匣（@ 我的優先） ----------
export function FlagInbox({ tasks, me }: { tasks: Task[]; me: string }) {
  const { flags, openCard, incidents } = useStore();
  const list = tasks
    .filter((t) => flags[t.key])
    .map((t) => ({ t, f: flags[t.key] }))
    .sort((a, b) => Number(b.f.mention.includes(me)) - Number(a.f.mention.includes(me)) || a.f.at - b.f.at);
  if (list.length === 0) return null;
  const mineCount = list.filter((x) => x.f.mention.includes(me)).length;
  return (
    <Panel
      className="border-red-500/30"
      title={<><Icon name="flag" className="mr-1 h-4 w-4 align-[-3px] text-red-400" />阻塞旗標 <span className="ml-1 rounded-full bg-red-500/20 px-2 text-red-200">{list.length}</span>{mineCount > 0 && <span className="ml-2 rounded-full bg-sky-500/20 px-2 text-sky-200">@{me} {mineCount}</span>}</>}
      right={<Link href="/vendors" className="text-xs text-sky-300 hover:underline">外部廠商與緊急處理 →</Link>}
    >
      <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {list.map(({ t, f }) => {
          const r = reasonOf(f.reason);
          const inc = incidents.find((i) => i.id === f.incidentId && !i.closedAt);
          return (
            <li key={t.key}>
              <button onClick={() => openCard(t.key, me)} className={`w-full rounded-xl p-3 text-left hover:bg-white/[0.07] ${f.mention.includes(me) ? "bg-sky-500/10 ring-1 ring-sky-400/40" : "bg-white/[0.04]"}`}>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-slate-500">{t.key}</span>
                  <span className="rounded-full bg-red-500/20 px-2 text-red-200"><Icon name={r.icon} className="mr-1 h-3.5 w-3.5 align-[-2px]" />{r.label}</span>
                  {inc && <span className="rounded-full bg-amber-500/20 px-2 text-amber-200"><Icon name="siren" className="h-3.5 w-3.5 align-[-2px]" /> {inc.id}</span>}
                  <span className="ml-auto text-slate-500">{fmtAgo(f.at)}</span>
                </div>
                <div className="mt-1 text-sm text-slate-100">{t.title}</div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{f.by}：{f.note}</p>
                <div className="mt-1 flex flex-wrap gap-1">{f.mention.map((m) => <span key={m} className={`text-xs ${m === me ? "text-sky-300" : "text-slate-500"}`}>@{m}</span>)}</div>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
