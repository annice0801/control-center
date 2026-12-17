"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { MODULES, PEOPLE, moduleName, roleOf, type ModuleId } from "@/lib/data";
import {
  IR_STEPS, SEVERITY, VENDORS, fmtAgo, fmtTime, reasonOf, vendorOf,
  type Incident, type Severity, type Vendor,
} from "@/lib/collab";
import { Panel, ToolTag } from "./ui";
import Icon from "./Icon";

const STATUS_STYLE = {
  ok: { label: "正常", cls: "bg-emerald-500/15 text-emerald-300" },
  watch: { label: "觀察", cls: "bg-amber-500/15 text-amber-300" },
  risk: { label: "高風險", cls: "bg-red-500/15 text-red-300" },
};

// 每 30 秒更新一次「現在」，供 SLA 倒數使用
function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export default function VendorsPage() {
  const ACTORS = PEOPLE.map((p) => p.name);
  const [actor, setActor] = useState(roleOf("projm")!.person);
  const [tab, setTab] = useState<"incidents" | "process" | "vendors">("incidents");
  const { incidents } = useStore();
  const open = incidents.filter((i) => !i.closedAt).length;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-red-600 "><Icon name="factory" className="h-7 w-7 text-white" /></span>
        <div>
          <div className="text-xs text-slate-400">External Vendors & Incident Response</div>
          <h1 className="text-2xl font-semibold">外部廠商與緊急處理</h1>
          <p className="text-sm text-slate-400">廠商窗口、合約 SLA、評分，以及從卡片 Flag 一路到結案 PIR 的緊急處理流程</p>
        </div>
        <label className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          以此身分操作
          <select value={actor} onChange={(e) => setActor(e.target.value)} className="rounded-lg bg-slate-900 px-2 py-1.5 text-slate-200">
            {ACTORS.map((a) => <option key={a} value={a}>{a}・{PEOPLE.find((p) => p.name === a)?.title}</option>)}
          </select>
        </label>
      </header>

      <nav className="flex gap-1">
        {([["incidents", `緊急事件（${open} 進行中）`], ["process", "緊急處理流程"], ["vendors", `廠商名錄（${VENDORS.length}）`]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${tab === id ? "bg-sky-500/20 text-sky-200" : "text-slate-400 hover:bg-white/5"}`}>{label}</button>
        ))}
      </nav>

      {tab === "incidents" && <Incidents actor={actor} />}
      {tab === "process" && <Process />}
      {tab === "vendors" && <Directory actor={actor} onOpened={() => setTab("incidents")} />}
    </div>
  );
}

// ---------- 緊急事件看板 ----------
function Incidents({ actor }: { actor: string }) {
  const { incidents } = useStore();
  const sorted = [...incidents].sort((a, b) => Number(!!a.closedAt) - Number(!!b.closedAt) || a.severity.localeCompare(b.severity));
  return (
    <div className="space-y-4">
      <NewIncident actor={actor} />
      {sorted.map((i) => <IncidentCard key={i.id} inc={i} actor={actor} />)}
    </div>
  );
}

function NewIncident({ actor }: { actor: string }) {
  const { openIncident } = useStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [sev, setSev] = useState<Severity>("P2");
  const [vendor, setVendor] = useState("");
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full rounded-2xl border border-dashed border-amber-400/40 bg-amber-500/5 p-3 text-left text-sm text-amber-200 hover:bg-amber-500/10">
        ＋ 手動建立緊急事件（RD 也可以直接在 Jira 卡片舉旗標後一鍵啟動）
      </button>
    );
  }
  return (
    <Panel title="建立緊急事件">
      <div className="grid gap-2 sm:grid-cols-[1fr_140px_220px_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="事件描述（例：電芯第 3 批到料檢驗不合格）"
          className="rounded-lg bg-slate-950 px-3 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-amber-400/60" />
        <select value={sev} onChange={(e) => setSev(e.target.value as Severity)} className="rounded-lg bg-slate-950 px-2 text-sm">
          {(Object.keys(SEVERITY) as Severity[]).map((s) => <option key={s} value={s}>{SEVERITY[s].label}</option>)}
        </select>
        <select value={vendor} onChange={(e) => setVendor(e.target.value)} className="rounded-lg bg-slate-950 px-2 text-sm">
          <option value="">（非廠商事件）</option>
          {VENDORS.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <button disabled={!title.trim()}
          onClick={() => { openIncident({ title: title.trim(), severity: sev, vendorId: vendor || undefined, by: actor }); setOpen(false); setTitle(""); }}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-950 disabled:opacity-40"><Icon name="siren" className="h-3.5 w-3.5 align-[-2px]" /> 啟動</button>
      </div>
      <p className="mt-2 text-xs text-slate-500">{SEVERITY[sev].when}・自動通知：{SEVERITY[sev].notify}・SLA {SEVERITY[sev].respond} 內回應</p>
    </Panel>
  );
}

function IncidentCard({ inc, actor }: { inc: Incident; actor: string }) {
  const { advanceIncident, openCard, flags } = useStore();
  const now = useNow();
  const [note, setNote] = useState("");
  const sev = SEVERITY[inc.severity];
  const v = vendorOf(inc.vendorId);
  const deadline = inc.openedAt + sev.respondMin * 60000;
  const responded = inc.step >= 3;
  const left = Math.round((deadline - now) / 60000);
  const flag = inc.taskKey ? flags[inc.taskKey] : undefined;
  const last = inc.step >= IR_STEPS.length - 1;

  return (
    <section id={inc.id} className={`rounded-2xl border bg-slate-900/60 p-4 ${inc.closedAt ? "border-white/10 opacity-70" : ""}`} style={inc.closedAt ? undefined : { borderColor: sev.color + "80" }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md px-2 py-0.5 text-xs font-semibold text-slate-950" style={{ background: sev.color }}>{inc.severity}</span>
        <span className="font-mono text-xs text-slate-400">{inc.id}</span>
        <h3 className="text-sm font-semibold">{inc.title}</h3>
        <span className="ml-auto text-xs">
          {inc.closedAt ? <span className="text-emerald-300">✓ 已結案（{fmtTime(inc.closedAt)}）</span>
            : responded ? <span className="text-emerald-300">✓ 廠商已在 SLA 內回應</span>
            : left >= 0 ? <span className="text-amber-200"><Icon name="timer" className="h-3.5 w-3.5 align-[-2px]" /> SLA 回應倒數 {left} 分鐘</span>
            : <span className="text-red-300"><Icon name="alert" className="h-3.5 w-3.5 align-[-2px]" /> 已逾 SLA {-left} 分鐘 → 自動升級至 {v?.escalation ?? "主管"}</span>}
        </span>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-400">
        <span>啟動：{inc.openedBy}・{fmtAgo(inc.openedAt, now)}</span>
        <span>通知：{sev.notify}</span>
        {inc.taskKey && (
          <button onClick={() => openCard(inc.taskKey!, actor)} className="text-sky-300 hover:underline">
            來源卡片 {inc.taskKey}{flag ? `（旗標：${reasonOf(flag.reason).label}）` : ""} →
          </button>
        )}
      </div>

      {/* 流程進度 */}
      <ol className="mt-3 grid grid-cols-3 gap-1.5 lg:grid-cols-6">
        {IR_STEPS.map((s, i) => {
          const done = inc.closedAt ? true : i < inc.step;
          const cur = !inc.closedAt && i === inc.step;
          return (
            <li key={s.title} className={`rounded-lg p-2 text-xs ${done ? "bg-emerald-500/15 text-emerald-200" : cur ? "bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/60" : "bg-white/[0.03] text-slate-500"}`}>
              <div className="font-semibold">{done ? "✓ " : `${i + 1}. `}{s.title}</div>
              <div className="mt-0.5 text-xs opacity-80">{s.owner}</div>
            </li>
          );
        })}
      </ol>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="mb-1 text-xs text-slate-500">處理歷程</div>
          <ul className="space-y-1.5 border-l border-white/10 pl-3">
            {inc.timeline.map((t, i) => (
              <li key={i} className="text-xs">
                <span className="font-mono text-xs text-slate-500">{fmtTime(t.at)}</span>
                <span className="ml-2 text-slate-300">{t.by}</span>
                <span className="ml-2 text-slate-200">{t.text}</span>
              </li>
            ))}
          </ul>
          {!inc.closedAt && (
            <div className="mt-3 flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={`「${IR_STEPS[inc.step].title}」的處理說明：${IR_STEPS[inc.step].desc}`}
                className="flex-1 rounded-lg bg-slate-950 px-3 py-2 text-xs outline-none ring-1 ring-white/10 focus:ring-amber-400/60" />
              <button disabled={!note.trim()} onClick={() => { advanceIncident(inc.id, actor, note.trim()); setNote(""); }}
                className="whitespace-nowrap rounded-lg bg-amber-500 px-3 py-2 text-xs font-medium text-slate-950 disabled:opacity-40">
                {last ? "✓ 結案（寫入 PIR）" : `完成「${IR_STEPS[inc.step].title}」→`}
              </button>
            </div>
          )}
        </div>
        {v ? <VendorMini v={v} /> : <div className="rounded-xl bg-white/[0.03] p-3 text-xs text-slate-500">內部事件（無外部廠商）</div>}
      </div>
    </section>
  );
}

function VendorMini({ v }: { v: Vendor }) {
  const backup = vendorOf(v.backup);
  return (
    <div className="rounded-xl bg-slate-950/60 p-3 text-xs">
      <div className="flex items-center gap-2">
        <span className="font-semibold"><Icon name="factory" className="h-3.5 w-3.5 align-[-2px]" /> {v.name}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[v.status].cls}`}>{STATUS_STYLE[v.status].label}</span>
      </div>
      <dl className="mt-2 space-y-1 text-slate-300">
        <div>窗口：{v.contact.name}（{v.contact.title}）</div>
        <div>電話：<a className="text-sky-300" href={`tel:${v.contact.phone}`}>{v.contact.phone}</a></div>
        <div className="truncate">Email：{v.contact.email}</div>
        <div className="text-amber-200">24h 緊急：{v.hotline}</div>
        <div className="text-slate-400">升級窗口：{v.escalation}</div>
        {backup && <div className="text-emerald-300">備援廠商：{backup.name}</div>}
      </dl>
    </div>
  );
}

// ---------- 緊急處理流程（SOP） ----------
function Process() {
  return (
    <div className="space-y-4">
      <Panel title="處理流程：從卡片旗標到結案 PIR">
        <ol className="grid gap-2 md:grid-cols-3 xl:grid-cols-6">
          {IR_STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-xl bg-white/[0.04] p-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/20 text-sm font-semibold text-amber-200">{i + 1}</span>
                <span className="text-sm font-semibold">{s.title}</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5"><ToolTag tool={s.tool} /><span className="text-xs text-slate-400">{s.owner}</span></div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{s.desc}</p>
              {i < IR_STEPS.length - 1 && <span className="absolute -right-2 top-1/2 hidden -translate-y-1/2 text-slate-600 xl:block">▶</span>}
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title="事件分級與時限">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500">
            <tr><th className="py-2">等級</th><th>判定條件</th><th>回應時限</th><th>暫行對策時限</th><th>自動通知</th></tr>
          </thead>
          <tbody>
            {(Object.keys(SEVERITY) as Severity[]).map((k) => {
              const s = SEVERITY[k];
              return (
                <tr key={k} className="border-t border-white/5">
                  <td className="py-2"><span className="rounded-md px-2 py-0.5 font-semibold text-slate-950" style={{ background: s.color }}>{s.label}</span></td>
                  <td className="text-slate-300">{s.when}</td>
                  <td className="text-slate-200">{s.respond}</td>
                  <td className="text-slate-200">{s.workaround}</td>
                  <td className="text-slate-400">{s.notify}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ul className="mt-3 grid gap-1 text-xs text-slate-400 md:grid-cols-2">
          <li>• 廠商未在合約 SLA 內回應 → 系統自動升級到廠商主管與我方採購主管</li>
          <li>• 影響關鍵路徑時，PM 可用 What-If 沙盤試算延誤並套用對策</li>
          <li>• 所有處理紀錄同步寫回 Jira 卡片 Comments，不在 LINE 群組散落</li>
          <li>• 結案後 7 天內完成 Confluence PIR，並更新廠商評分</li>
        </ul>
      </Panel>
    </div>
  );
}

// ---------- 廠商名錄 ----------
function Directory({ actor, onOpened }: { actor: string; onOpened: () => void }) {
  const { flags, openIncident, openCard } = useStore();
  const [mod, setMod] = useState<ModuleId | "all">("all");
  const [st, setSt] = useState<Vendor["status"] | "all">("all");
  const list = VENDORS.filter((v) => (mod === "all" || v.modules.includes(mod)) && (st === "all" || v.status === st));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <select value={mod} onChange={(e) => setMod(e.target.value as ModuleId | "all")} className="rounded-lg bg-slate-900 px-2 py-1.5">
          <option value="all">全部模組</option>
          {MODULES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select value={st} onChange={(e) => setSt(e.target.value as Vendor["status"] | "all")} className="rounded-lg bg-slate-900 px-2 py-1.5">
          <option value="all">全部狀態</option>
          <option value="risk">高風險</option><option value="watch">觀察</option><option value="ok">正常</option>
        </select>
        <span className="self-center text-slate-500">廠商名稱與聯絡資料皆為模擬示範</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((v) => {
          const blocked = Object.entries(flags).filter(([, f]) => f.vendorId === v.id);
          return (
            <section key={v.id} className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">{v.name}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[v.status].cls}`}>{STATUS_STYLE[v.status].label}</span>
                    {v.nda && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">NDA</span>}
                  </div>
                  <div className="text-xs text-slate-400">{v.category}・{v.modules.map(moduleName).join("、")}</div>
                </div>
                <div className="text-center">
                  <div className={`text-2xl font-bold ${v.score.grade === "A" ? "text-emerald-300" : v.score.grade === "B" ? "text-amber-300" : "text-red-300"}`}>{v.score.grade}</div>
                  <div className="text-xs text-slate-500">廠商評等</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-300">
                <span>窗口：{v.contact.name}（{v.contact.title}）</span>
                <span>電話：{v.contact.phone}</span>
                <span className="col-span-2 truncate">Email：{v.contact.email}</span>
                <span className="col-span-2 text-amber-200">24h 緊急：{v.hotline}</span>
                <span className="col-span-2 text-slate-400">升級：{v.escalation}</span>
                <span>合約：{v.contract}（至 {v.until}）</span>
                <span>準交率 {v.score.otd}%・不良 {v.score.ppm} ppm</span>
                <span className="col-span-2 text-slate-400">SLA：P1 {v.sla.p1}・P2 {v.sla.p2}・P3 {v.sla.p3}</span>
                {v.backup && <span className="col-span-2 text-emerald-300">備援廠商：{vendorOf(v.backup)?.name}</span>}
              </div>
              <p className="mt-2 rounded-lg bg-white/[0.04] px-3 py-2 text-xs text-slate-300"><Icon name="note" className="h-3.5 w-3.5 align-[-2px]" /> {v.note}</p>
              {blocked.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {blocked.map(([key]) => (
                    <button key={key} onClick={() => openCard(key, actor)} className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-200 hover:bg-red-500/25"><Icon name="flag" className="h-3.5 w-3.5 align-[-2px]" /> {key} 等待此廠商</button>
                  ))}
                </div>
              )}
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => { openIncident({ title: `${v.name}：請描述問題`, severity: v.status === "risk" ? "P1" : "P2", vendorId: v.id, by: actor }); onOpened(); }}
                  className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/30"
                >
                  <Icon name="siren" className="h-3.5 w-3.5 align-[-2px]" /> 對此廠商啟動緊急處理
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
