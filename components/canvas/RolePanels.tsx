"use client";

import { useStore } from "@/lib/store";
import {
  AUDIT_CHECKS, PEOPLE, RELEASE, ROLES, isOverdue, isThisWeek, moduleHealth, moduleName, mrRisk, statusOf,
  HEALTH_COLOR, type ModuleId, type RoleId,
} from "@/lib/data";
import { PIRS, REPOS, identityOf, type IdentityId } from "@/lib/identity";
import { Bar, Ring, StatusPill, ToolTag } from "../ui";

const Card = ({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) => (
  <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-3.5 backdrop-blur">
    <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-slate-200">{title}{right}</div>
    {children}
  </section>
);

export default function RolePanel({ id, slip, onSelect, onOpenRelease }: {
  id: IdentityId; slip: number; onSelect: (m: ModuleId) => void; onOpenRelease: () => void;
}) {
  switch (id) {
    case "ceo": return <CeoPanel slip={slip} onOpenRelease={onOpenRelease} />;
    case "pm": return <PmPanel onOpenRelease={onOpenRelease} />;
    case "techlead": return <TechLeadPanel onOpenRelease={onOpenRelease} />;
    case "dev": return <DevPanel onSelect={onSelect} />;
    case "external": return <ExternalPanel />;
  }
}

function useOverall() {
  const { tasks } = useStore();
  return Math.round((tasks.reduce((s, t) => s + statusOf(t.status).weight, 0) / tasks.length) * 100);
}

// ---------- CEO：完成度、預算燃燒率、跨部門瓶頸紅燈 ----------
function CeoPanel({ slip, onOpenRelease }: { slip: number; onOpenRelease: () => void }) {
  const { tasks, approved } = useStore();
  const overall = useOverall();
  const budget = 12, spent = 7.42, burn = 0.62; // 億
  const extra = +(slip * 0.018).toFixed(2);
  const depts: { name: string; teams: RoleId[] }[] = [
    { name: "軟體研發", teams: ["sw"] }, { name: "硬體研發", teams: ["hw"] }, { name: "採購供應鏈", teams: ["purchasing"] },
    { name: "專案管理", teams: ["projm"] }, { name: "發版 / 品質", teams: ["release", "audit"] }, { name: "業務", teams: ["sales"] },
  ];
  return (
    <div className="space-y-3">
      <Card title="全產品完成度">
        <div className="flex items-center gap-3">
          <Ring pct={overall} size={64} stroke={6} textClass="text-white" />
          <div className="text-xs text-slate-400">EV-X1 整車 + CC-Charge 充電樁<br />共 {tasks.length} 張 Jira 單</div>
        </div>
      </Card>
      <Card title="預算燃燒率" right={<ToolTag tool="Oracle ERP" />}>
        <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">已用 NT$ {spent} 億 / {budget} 億</span><span className="text-slate-200">{Math.round((spent / budget) * 100)}%</span></div>
        <Bar pct={(spent / budget) * 100} color="#a78bfa" />
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-white/5 p-2"><div className="text-slate-500">月燃燒</div><div className="text-slate-100">{burn} 億 / 月</div></div>
          <div className="rounded-lg bg-white/5 p-2"><div className="text-slate-500">剩餘跑道</div><div className="text-slate-100">{((budget - spent) / burn).toFixed(1)} 個月</div></div>
        </div>
        {slip > 0 && <div className="mt-2 text-[11px] text-red-300">沙盤延後 {slip} 天 → 追加成本約 NT$ {extra} 億</div>}
      </Card>
      <Card title="跨部門瓶頸燈號">
        <ul className="space-y-1.5 text-xs">
          {depts.map((d) => {
            const ts = tasks.filter((t) => d.teams.includes(PEOPLE.find((p) => p.name === t.assignee)?.team as RoleId));
            const b = ts.filter((t) => t.status === "blocked").length, o = ts.filter(isOverdue).length;
            const c = b ? HEALTH_COLOR.risk : o ? HEALTH_COLOR.warn : HEALTH_COLOR.ok;
            return (
              <li key={d.name} className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${b ? "animate-pulse" : ""}`} style={{ background: c, boxShadow: `0 0 8px ${c}` }} />
                <span className="flex-1 text-slate-200">{d.name}</span>
                <span className="text-[10px] text-slate-500">{b ? `卡關 ${b}` : o ? `逾期 ${o}` : "順暢"}</span>
              </li>
            );
          })}
        </ul>
      </Card>
      <button onClick={onOpenRelease} className="w-full rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200 hover:bg-emerald-500/20">
        發版 {RELEASE.version}：{approved ? "已核准 ✓" : "開啟跨工具聚合卡片 →"}
      </button>
    </div>
  );
}

function PmPanel({ onOpenRelease }: { onOpenRelease: () => void }) {
  const { tasks } = useStore();
  const overall = useOverall();
  const due = tasks.filter((t) => isThisWeek(t) && t.status !== "done");
  return (
    <div className="space-y-3">
      <Card title="產品完成度">
        <div className="flex items-center gap-3"><Ring pct={overall} size={56} stroke={5} textClass="text-white" /><div className="text-xs text-slate-400">本週到期未完成 <b className="text-amber-300">{due.length}</b> 張</div></div>
      </Card>
      <Card title="v2.4 驗收標準" right={<ToolTag tool="Confluence" />}>
        <ul className="space-y-1.5 text-[11px]">
          {RELEASE.ac.map((a) => <li key={a.text} className="flex gap-1.5"><span className={a.done ? "text-emerald-400" : "text-amber-300"}>{a.done ? "✓" : "○"}</span><span className="text-slate-300">{a.text}</span></li>)}
        </ul>
      </Card>
      <button onClick={onOpenRelease} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-slate-200 hover:bg-white/10">檢視跨工具聚合卡片 →</button>
    </div>
  );
}

function TechLeadPanel({ onOpenRelease }: { onOpenRelease: () => void }) {
  const { approved } = useStore();
  const mrs = RELEASE.mrs.map((m) => ({ ...m, risk: mrRisk(m) })).sort((a, b) => b.risk - a.risk);
  return (
    <div className="space-y-3">
      <Card title={`發版 ${RELEASE.version}`} right={<span className={approved ? "text-emerald-300" : "text-amber-300"}>{approved ? "已核准" : "待核准"}</span>}>
        <ul className="space-y-1.5 text-[11px]">
          {mrs.map((m) => (
            <li key={m.id} className="flex items-center gap-2">
              <span className="font-mono text-orange-300">{m.id}</span><span className="flex-1 truncate text-slate-300">{m.title}</span>
              <span className="font-semibold" style={{ color: m.risk >= 70 ? "#ef4444" : m.risk >= 40 ? "#f59e0b" : "#22c55e" }}>{m.risk}</span>
            </li>
          ))}
        </ul>
      </Card>
      <button onClick={onOpenRelease} className="w-full rounded-xl bg-emerald-500 px-3 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-400">
        開啟聚合卡片 → 核准發版
      </button>
    </div>
  );
}

// ---------- 研發：聚焦自己的模組、PIR 事故警告、IDE MCP ----------
function DevPanel({ onSelect }: { onSelect: (m: ModuleId) => void }) {
  const { tasks, log } = useStore();
  const me = identityOf("dev")!;
  const mine = tasks.filter((t) => t.assignee === me.name && t.status !== "done");
  return (
    <div className="space-y-3">
      <Card title="我負責的模組">
        <div className="grid grid-cols-2 gap-2">
          {me.focus!.map((m) => {
            const h = moduleHealth(tasks, m);
            return (
              <button key={m} onClick={() => onSelect(m)} className="flex items-center gap-2 rounded-xl bg-white/5 p-2 text-left text-[11px] hover:bg-white/10">
                <Ring pct={h.pct} size={30} stroke={3} color={HEALTH_COLOR[h.level]} textClass="text-white" />
                <span className="text-slate-200">{moduleName(m)}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <Card title="我的任務 · 一鍵開啟 IDE" right={<span className="text-[10px] font-normal text-slate-500">IDE MCP</span>}>
        <ul className="space-y-2">
          {mine.map((t) => (
            <li key={t.key} className="rounded-xl bg-white/[0.03] p-2 text-[11px]">
              <div className="flex items-center gap-1.5"><span className="font-mono text-slate-500">{t.key}</span><StatusPill status={t.status} /></div>
              <div className="mt-0.5 text-slate-200">{t.title}</div>
              <button
                onClick={() => log({ tool: "GitLab", kind: "auto", text: `IDE MCP：已在本機 IDE 開啟 ${REPOS[t.module] ?? "ev/platform"}，切換到 feature/${t.key}，並載入 Jira 驗收標準${PIRS.some((p) => p.module === t.module) ? " 與相關 PIR" : ""} 作為上下文` })}
                className="mt-1.5 w-full rounded-lg bg-indigo-500/20 px-2 py-1 text-indigo-200 hover:bg-indigo-500/30"
              >
                ⌘ 在 IDE 開啟 {REPOS[t.module] ?? "ev/platform"}
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="歷史 PIR 事故警告">
        <ul className="space-y-2 text-[11px]">
          {PIRS.filter((p) => me.focus!.includes(p.module)).map((p) => (
            <li key={p.id} className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2">
              <div className="flex items-center gap-1.5"><span className="font-mono text-amber-300">{p.id}</span><span className="rounded bg-red-500/20 px-1 text-[9px] text-red-300">{p.sev}</span><span className="text-slate-500">{moduleName(p.module)}</span></div>
              <div className="mt-0.5 text-slate-200">{p.title}</div>
              <div className="text-[10px] text-slate-400">教訓：{p.lesson}</div>
            </li>
          ))}
        </ul>
      </Card>
      <p className="px-1 text-[10px] text-slate-600">已依 token scope 隱藏：財務、採購、預算</p>
    </div>
  );
}

// ---------- 外部稽核 / 客戶代表：僅脫敏後的合規與測試數據 ----------
function ExternalPanel() {
  const tests = [
    { name: "整車功能測試", pass: 1284, total: 1390 },
    { name: "充電樁 IEC 61851 測試", pass: 214, total: 243 },
    { name: "資安滲透測試（ISO 21434）", pass: 57, total: 60 },
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">🔒 外部檢視 · 已脫敏，不含任何內部任務、人員或程式碼資訊</div>
      <Card title="合規進度">
        <ul className="space-y-2.5 text-[11px]">
          {AUDIT_CHECKS.map((a) => (
            <li key={a.name}><div className="mb-1 flex justify-between"><span className="text-slate-200">{a.name}</span><span className="text-slate-400">{a.pct}%</span></div><Bar pct={a.pct} color={a.pct === 100 ? "#22c55e" : "#38bdf8"} /></li>
          ))}
        </ul>
      </Card>
      <Card title="測試通過率">
        <ul className="space-y-2.5 text-[11px]">
          {tests.map((t) => {
            const p = Math.round((t.pass / t.total) * 1000) / 10;
            return <li key={t.name}><div className="mb-1 flex justify-between"><span className="text-slate-200">{t.name}</span><span className="text-slate-300">{p}%</span></div><Bar pct={p} color="#22c55e" /></li>;
          })}
        </ul>
      </Card>
    </div>
  );
}

export const roleTitle = (id: RoleId) => ROLES.find((r) => r.id === id)?.title;
