"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  AUDIT_CHECKS, CHARGER_PARTS, DEALS, HEALTH_COLOR, HIRING, PEOPLE, PURCHASE_ORDERS, RELEASE, ROLES, UI, VEHICLE_PARTS,
  isOverdue, isThisWeek, moduleHealth, partProgress, statusOf, tasksForRole, type Part, type RoleId, type Task,
} from "@/lib/data";
import TopBar from "./TopBar";
import RoleNav from "./RoleNav";
import Icon from "./Icon";
import AuditTrail from "./AuditTrail";
import { PipelinePanel } from "./Delivery";
import ThemedPage from "./ThemedPage";
import ModuleGraph from "./ModuleGraph";
import UnifiedWorkspace from "./UnifiedWorkspace";
import { AssigneeMatrix, DueThisWeek, EventLog, FlagInbox } from "./TaskViews";
import { AutomationPanel, Kanban } from "./Engineering";
import { Bar, Panel, Ring, ToolTag } from "./ui";

export default function RoleWorkspace({ roleId }: { roleId: RoleId }) {
  const role = ROLES.find((r) => r.id === roleId)!;
  const { tasks } = useStore();
  const scoped = tasksForRole(tasks, roleId);

  return (
    <ThemedPage>
      <TopBar back={{ href: "/", label: "回到展間" }} themeToggle />

      <main className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6">
        <RoleNav current={roleId} />

        <header className="flex flex-wrap items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600"><Icon name={role.icon} className="h-7 w-7 text-white" /></span>
          <div>
            <div className="text-xs text-slate-400">{role.en} · {role.person}</div>
            <h1 className="text-2xl font-semibold">{role.title}{/[A-Za-z]$/.test(role.title) ? " " : ""}工作台</h1>
            <p className="text-sm text-slate-400">{role.desc}</p>
          </div>
          <div className="ml-auto flex flex-wrap gap-1.5">{role.tools.map((t) => <ToolTag key={t} tool={t} />)}</div>
        </header>

        <Kpis roleId={roleId} tasks={scoped} />
        {roleId === "audit" && <AuditTrail limit={10} />}
        {roleId === "sw" && <PipelinePanel compact />}
        <FlagInbox tasks={roleId === "pm" || roleId === "projm" || roleId === "gm" || roleId === "release" ? tasks : scoped} me={role.person} />

        {roleId === "release" ? (
          <UnifiedWorkspace by={role.person} />
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
              <DueThisWeek tasks={scoped} mine={role.person} />
              <AssigneeMatrix tasks={scoped} />
            </div>
            <RoleSpecific roleId={roleId} tasks={scoped} />
          </>
        )}
      </main>
    </ThemedPage>
  );
}

// ---------- KPI ----------
function Kpis({ roleId, tasks }: { roleId: RoleId; tasks: Task[] }) {
  const { approved } = useStore();
  const pct = tasks.length ? Math.round((tasks.reduce((s, t) => s + statusOf(t.status).weight, 0) / tasks.length) * 100) : 0;
  const base = [
    { label: "範圍內任務", value: tasks.length },
    { label: "本週到期未完成", value: tasks.filter((t) => isThisWeek(t) && t.status !== "done").length, tone: "text-amber-300" },
    { label: "已逾期", value: tasks.filter(isOverdue).length, tone: "text-red-300" },
    { label: "卡關 Blocked", value: tasks.filter((t) => t.status === "blocked").length, tone: "text-red-300" },
  ];
  const extra: Record<RoleId, { label: string; value: string | number; tone?: string }> = {
    gm: { label: UI.kpi.gm.label, value: UI.kpi.gm.value },
    pm: { label: `${RELEASE.version.replace(/\.0$/, "")} 驗收標準`, value: `${RELEASE.ac.filter((a) => a.done).length}/${RELEASE.ac.length}` },
    projm: { label: UI.kpi.projm.label, value: UI.kpi.projm.value },
    hw: { label: UI.kpi.hw.label, value: `${Math.round(VEHICLE_PARTS.reduce((s, p) => s + partProgress(p), 0) / VEHICLE_PARTS.length)}%` },
    sw: { label: "審查中 MR", value: tasks.filter((t) => t.status === "review").length },
    release: { label: RELEASE.version, value: approved ? "已核准" : "待核准", tone: approved ? "text-emerald-300" : "text-amber-300" },
    purchasing: { label: "高風險採購單", value: PURCHASE_ORDERS.filter((p) => p.risk === "high").length, tone: "text-red-300" },
    sales: { label: "Pipeline 金額", value: `NT$ ${(DEALS.reduce((s, d) => s + d.value, 0) / 100).toFixed(1)} 億` },
    audit: { label: "法規完成平均", value: `${Math.round(AUDIT_CHECKS.reduce((s, a) => s + a.pct, 0) / AUDIT_CHECKS.length)}%` },
    hr: { label: "開放職缺", value: HIRING.reduce((s, h) => s + h.open, 0) },
  };
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/60 p-3">
        <Ring pct={pct} size={48} stroke={5} />
        <div className="text-xs text-slate-400">加權完成度</div>
      </div>
      {[...base, extra[roleId]].map((k) => (
        <div key={k.label} className="rounded-2xl border border-white/10 bg-slate-900/60 p-3">
          <div className="text-xs text-slate-400">{k.label}</div>
          <div className={`mt-1 text-2xl font-semibold tabular-nums ${("tone" in k && k.tone) || "text-white"}`}>{k.value}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- 各職位專屬區塊 ----------
function RoleSpecific({ roleId, tasks }: { roleId: RoleId; tasks: Task[] }) {
  const role = ROLES.find((r) => r.id === roleId)!;
  switch (roleId) {
    case "gm":
      return (
        <>
          <ModuleGraph />
          <div className="grid gap-4 lg:grid-cols-3">
            <PartsSummary {...UI.partsA} parts={VEHICLE_PARTS} />
            <PartsSummary {...UI.partsB} parts={CHARGER_PARTS} />
            <DeptLoad />
          </div>
        </>
      );
    case "pm":
      return (
        <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <ModuleGraph />
          <Panel title={<span className="flex items-center gap-2"><ToolTag tool="Confluence" />{RELEASE.version.replace(/\.0$/, "")} PRD 驗收標準</span>}>
            <ul className="space-y-2 text-xs">
              {RELEASE.ac.map((a) => (
                <li key={a.text} className="flex gap-2"><span className={a.done ? "text-emerald-400" : "text-amber-300"}>{a.done ? "✓" : "○"}</span><span className="text-slate-300">{a.text}</span></li>
              ))}
            </ul>
            <Link href="/release" className="mt-4 block rounded-lg bg-white/5 px-3 py-2 text-center text-xs hover:bg-white/10">前往{UI.industry === "金融" ? "上線" : "發版"}工作台 →</Link>
          </Panel>
        </div>
      );
    case "projm":
      return (
        <>
          <ModuleGraph />
          <div className="grid gap-4 lg:grid-cols-2">
            <Milestones />
            <EventLog />
          </div>
        </>
      );
    case "hw":
      return (
        <div className="grid gap-4 lg:grid-cols-3">
          <PartsSummary {...UI.partsA} parts={VEHICLE_PARTS} />
          <PartsSummary {...UI.partsB} parts={CHARGER_PARTS} />
          <Panel title={<span className="flex items-center gap-2"><ToolTag tool={UI.labsTool} />{UI.labsTitle}</span>}>
            <ul className="space-y-2 text-xs">
              {UI.labs.map(([n, d, s]) => (
                <li key={n} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
                  <span className="text-slate-200">{n}</span><span className="text-slate-500">{d}</span>
                  <span className={s === "衝突" ? "text-red-300" : "text-emerald-300"}>{s}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      );
    case "sw":
      return (
        <>
          <Kanban tasks={tasks} by={role.person} />
          <div className="grid gap-4 lg:grid-cols-2">
            <AutomationPanel />
            <EventLog />
          </div>
          <ModuleGraph />
        </>
      );
    case "purchasing":
      return (
        <Panel title={<span className="flex items-center gap-2"><ToolTag tool="Oracle ERP" />採購單與交期風險</span>}>
          <table className="w-full text-xs">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">PO</th><th>品項</th><th>供應商</th><th>數量</th><th>到貨</th><th>狀態</th></tr>
            </thead>
            <tbody>
              {PURCHASE_ORDERS.map((p) => (
                <tr key={p.po} className="border-t border-white/5">
                  <td className="py-2 font-mono text-slate-400">{p.po}</td><td className="text-slate-200">{p.item}</td>
                  <td className="text-slate-300">{p.supplier}</td><td className="text-slate-400">{p.qty}</td>
                  <td className="text-slate-400">{p.eta} 天後</td>
                  <td><span className="rounded-full px-2 py-0.5" style={{ background: HEALTH_COLOR[p.risk === "high" ? "risk" : p.risk === "warn" ? "warn" : "ok"] + "22", color: HEALTH_COLOR[p.risk === "high" ? "risk" : p.risk === "warn" ? "warn" : "ok"] }}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      );
    case "sales":
      return (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title={<span className="flex items-center gap-2"><ToolTag tool="Oracle CX" />商機與交期承諾</span>}>
            <ul className="space-y-2 text-xs">
              {DEALS.map((d) => (
                <li key={d.name} className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2">
                  <span className="flex-1 text-slate-200">{d.name}</span>
                  <span className="rounded bg-sky-500/15 px-2 text-sky-300">{d.stage}</span>
                  <span className="w-24 text-right tabular-nums text-slate-300">NT$ {d.value} 萬</span>
                  <span className="w-24 text-right text-slate-500">{d.commit}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title={UI.salesTitle}>
            <ul className="space-y-2 text-xs text-slate-300">
              {UI.salesRisks.map((r) => <li key={r}>• {r}</li>)}
            </ul>
            <Link href={UI.salesLink.href} className="mt-4 block rounded-lg bg-white/5 px-3 py-2 text-center text-xs hover:bg-white/10">{UI.salesLink.text}</Link>
          </Panel>
        </div>
      );
    case "audit":
      return (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="法規遵循進度">
            <ul className="space-y-3 text-xs">
              {AUDIT_CHECKS.map((a) => (
                <li key={a.name}>
                  <div className="mb-1 flex justify-between"><span className="text-slate-200">{a.name}</span><span className="text-slate-400">{a.status} · {a.pct}%</span></div>
                  <Bar pct={a.pct} color={a.pct === 100 ? "#22c55e" : "#38bdf8"} />
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-lg bg-white/[0.03] p-3 text-xs">
              <div className="mb-1 flex items-center gap-2"><ToolTag tool="JFrog Xray" />{RELEASE.version} 漏洞摘要</div>
              <span className="text-slate-300">Critical 0 · High {RELEASE.artifacts.reduce((s, a) => s + a.high, 0)} · Medium {RELEASE.artifacts.reduce((s, a) => s + a.medium, 0)}</span>
            </div>
          </Panel>
          <EventLog title="稽核軌跡（狀態流轉 / 核准紀錄）" limit={40} />
        </div>
      );
    case "hr":
      return (
        <div className="grid gap-4 lg:grid-cols-2">
          <DeptLoad />
          <Panel title={<span className="flex items-center gap-2"><ToolTag tool="Oracle HCM" />招募進度</span>}>
            <ul className="space-y-2 text-xs">
              {HIRING.map((h) => (
                <li key={h.role} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
                  <span className="text-slate-200">{h.role}</span><span className="text-slate-400">缺 {h.open}</span><span className="text-sky-300">{h.stage}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      );
    default:
      return null;
  }
}

function PartsSummary({ title, parts, href, link }: { title: string; parts: Part[]; href: string; link: string }) {
  const { tasks } = useStore();
  return (
    <Panel title={title} right={<Link href={href} className="text-xs text-sky-300 hover:underline">{link}</Link>}>
      <ul className="space-y-2 text-xs">
        {parts.map((p) => {
          const lvl = moduleHealth(tasks, p.module).level;
          return (
            <li key={p.id}>
              <Link href={href} className="block">
                <div className="mb-1 flex justify-between"><span className="text-slate-200">{p.name}</span><span className="tabular-nums text-slate-400">{partProgress(p)}%</span></div>
                <Bar pct={partProgress(p)} color={HEALTH_COLOR[lvl]} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function DeptLoad() {
  const { tasks } = useStore();
  const rows = PEOPLE.map((p) => {
    const mine = tasks.filter((t) => t.assignee === p.name);
    return { ...p, open: mine.filter((t) => t.status !== "done").length, late: mine.filter(isOverdue).length };
  }).filter((r) => r.open > 0).sort((a, b) => b.open - a.open);
  const max = Math.max(...rows.map((r) => r.open));
  return (
    <Panel title="人員負載（未完成任務數）">
      <ul className="space-y-2 text-xs">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3">
            <span className="w-14 shrink-0 text-slate-200">{r.name}</span>
            <div className="flex-1"><Bar pct={(r.open / max) * 100} color={r.open >= 4 ? "#f59e0b" : "#38bdf8"} /></div>
            <span className="w-16 text-right tabular-nums text-slate-400">{r.open} 張{r.late ? <span className="text-red-300"> ·逾{r.late}</span> : ""}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Milestones() {
  const ms = UI.milestones;
  return (
    <Panel title="專案里程碑">
      <div className="relative space-y-3">
        <div className="absolute bottom-0 top-0 z-10 w-px bg-sky-400" style={{ left: "calc(7rem + (100% - 7rem) * 0.6)" }} />
        {ms.map((m) => (
          <div key={m.name} className="flex items-center gap-2 text-xs">
            <span className="w-28 shrink-0 text-slate-300">{m.name}</span>
            <div className="relative h-4 flex-1 rounded bg-white/5">
              <div className="absolute h-full overflow-hidden rounded bg-white/10" style={{ left: `${m.start}%`, width: `${m.end - m.start}%` }}>
                <div className="h-full bg-gradient-to-r from-sky-500 to-indigo-500" style={{ width: `${m.pct}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">{UI.milestoneNote}</p>
    </Panel>
  );
}
