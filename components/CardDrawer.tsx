"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { parseMentions, useStore } from "@/lib/store";
import { PEOPLE, roleOf, dueDate, fmtDate, isOverdue, moduleName } from "@/lib/data";
import {
  FLAG_REASONS, SEVERITY, VENDORS, fmtAgo, fmtTime, reasonOf, vendorOf,
  type Comment, type FlagReason, type Severity,
} from "@/lib/collab";
import { StatusPill, ToolTag } from "./ui";
import RelatedDocs from "./RelatedDocs";
import Icon from "./Icon";

const MAX_IMG = 3 * 1024 * 1024;
// 常用 @ 對象：PM、專案經理、Tech Lead 與研發成員
const quickMention = () => PEOPLE.filter((p) => ["pm", "projm", "release", "sw", "hw"].includes(p.team)).map((p) => p.name).slice(0, 8);

// Jira 卡片詳情：Flag 阻塞 + @PM、留言 / 截圖 / 決策、完整歷程
export default function CardDrawer() {
  const { card, closeCard, tasks, theme } = useStore();
  const task = tasks.find((t) => t.key === card?.key);
  if (!card || !task) return null;
  return (
    <div data-theme={theme} className="fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-[2px]" onClick={closeCard}>
      <aside
        key={card.key}
        onClick={(e) => e.stopPropagation()}
        className="cc-fade-up flex h-full w-full max-w-[560px] flex-col border-l border-white/10 bg-slate-950/95 text-white shadow-2xl"
      >
        <header className="border-b border-white/10 p-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-slate-400">{task.key}</span>
            <ToolTag tool={task.source} />
            <StatusPill status={task.status} />
            {task.mr && <span className="font-mono text-orange-300">{task.mr}</span>}
            <button onClick={closeCard} className="ml-auto rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="關閉">✕</button>
          </div>
          <h2 className="mt-2 text-lg font-semibold">{task.title}</h2>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>負責人 <b className="font-medium text-slate-200">{task.assignee}</b></span>
            <span>模組 {moduleName(task.module)}</span>
            <span className={isOverdue(task) ? "text-red-300" : ""}>到期 {fmtDate(dueDate(task))}</span>
            <span>優先 {task.priority}</span>
            <span className="ml-auto text-slate-500">目前身分：{card.by}</span>
          </div>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <FlagSection taskKey={task.key} by={card.by} />
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3"><RelatedDocs module={task.module} compact /></div>
          <Thread taskKey={task.key} by={card.by} />
        </div>
      </aside>
    </div>
  );
}

// ---------- Flag 阻塞 ----------
function FlagSection({ taskKey, by }: { taskKey: string; by: string }) {
  const { flags, setFlag, clearFlag, openIncident, incidents } = useStore();
  const flag = flags[taskKey];
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState<FlagReason>("spec");
  const [mention, setMention] = useState<string[]>([roleOf("pm")!.person]);
  const [vendorId, setVendorId] = useState(VENDORS[0].id);
  const [note, setNote] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolution, setResolution] = useState("");
  const [sev, setSev] = useState<Severity>("P2");

  if (flag) {
    const r = reasonOf(flag.reason);
    const v = vendorOf(flag.vendorId);
    const inc = incidents.find((i) => i.id === flag.incidentId);
    return (
      <section className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4">
        <div className="flex items-center gap-2">
          <Icon name="flag" className="h-6 w-6 text-red-400" />
          <div>
            <div className="text-sm font-semibold text-red-200">阻塞中・<Icon name={r.icon} className="mr-1 h-3.5 w-3.5 align-[-2px]" />{r.label}</div>
            <div className="text-xs text-red-200/70">{flag.by} 標記於 {fmtTime(flag.at)}（{fmtAgo(flag.at)}）</div>
          </div>
          <div className="ml-auto flex flex-wrap justify-end gap-1">
            {flag.mention.map((m) => <span key={m} className="rounded-full bg-sky-500/20 px-2 py-0.5 text-xs text-sky-200">@{m}</span>)}
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-100">{flag.note}</p>

        {v && (
          <div className="mt-3 rounded-xl bg-slate-950/60 p-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-100"><Icon name="factory" className="h-3.5 w-3.5 align-[-2px]" /> {v.name}</span>
              <span className="text-slate-500">{v.category}</span>
              <Link href="/vendors" className="ml-auto text-sky-300 hover:underline">廠商資訊 →</Link>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1 text-slate-300">
              <span>窗口：{v.contact.name}（{v.contact.title}）</span>
              <span>電話：{v.contact.phone}</span>
              <span className="col-span-2">24h 緊急：<b className="text-amber-200">{v.hotline}</b></span>
              <span className="col-span-2 text-slate-400">SLA：P1 {v.sla.p1}・P2 {v.sla.p2}</span>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {inc ? (
            <Link href="/vendors" className="rounded-lg bg-amber-500/20 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/30">
              <Icon name="siren" className="h-3.5 w-3.5 align-[-2px]" /> {inc.id}・{SEVERITY[inc.severity].label}・進行中 →
            </Link>
          ) : (
            <span className="flex items-center gap-1.5">
              <select value={sev} onChange={(e) => setSev(e.target.value as Severity)} className="rounded-lg bg-slate-900 px-2 py-1.5 text-xs text-slate-200">
                {(Object.keys(SEVERITY) as Severity[]).map((s) => <option key={s} value={s}>{SEVERITY[s].label}</option>)}
              </select>
              <button
                onClick={() => openIncident({ title: `${taskKey} ${r.label}：${flag.note.slice(0, 30)}`, severity: sev, vendorId: flag.vendorId, taskKey, by })}
                className="rounded-lg bg-amber-500/80 px-3 py-1.5 text-xs font-medium text-slate-950 hover:bg-amber-400"
              >
                <Icon name="siren" className="h-3.5 w-3.5 align-[-2px]" /> 啟動緊急處理流程
              </button>
            </span>
          )}
          {!resolving ? (
            <button onClick={() => setResolving(true)} className="ml-auto rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"><Icon name="check" className="h-3.5 w-3.5 align-[-2px]" /> 解除 Flag</button>
          ) : (
            <span className="flex w-full gap-2">
              <input
                autoFocus value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="說明如何解除（會寫入歷程）"
                className="flex-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs outline-none ring-1 ring-white/10 focus:ring-emerald-400/60"
              />
              <button
                disabled={!resolution.trim()}
                onClick={() => { clearFlag(taskKey, by, resolution.trim()); setResolving(false); setResolution(""); }}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-slate-950 disabled:opacity-40"
              >
                確認解除
              </button>
            </span>
          )}
        </div>
      </section>
    );
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-red-400/40 bg-red-500/5 p-3 text-left hover:bg-red-500/10"
      >
        <Icon name="flag" className="h-6 w-6 text-red-400" />
        <span>
          <span className="block text-sm font-semibold text-red-200">標記阻塞 Flag</span>
          <span className="block text-xs text-slate-400">規格不清、等別組 API、環境異常、等外部廠商時，直接在卡片上舉紅旗並 @PM</span>
        </span>
      </button>
    );
  }

  const toggle = (n: string) => setMention((m) => (m.includes(n) ? m.filter((x) => x !== n) : [...m, n]));
  return (
    <section className="rounded-2xl border border-red-500/40 bg-red-500/5 p-4">
      <div className="mb-2 text-sm font-semibold text-red-200"><Icon name="flag" className="h-3.5 w-3.5 align-[-2px]" /> 標記阻塞</div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {FLAG_REASONS.map((r) => (
          <button
            key={r.id} onClick={() => setReason(r.id)} title={r.hint}
            className={`rounded-lg px-2 py-2 text-left text-xs ${reason === r.id ? "bg-red-500/30 text-white ring-1 ring-red-400" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
          >
            <Icon name={r.icon} className="mr-1 h-3.5 w-3.5 align-[-2px]" />{r.label}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{reasonOf(reason).hint}</p>

      {reason === "vendor" && (
        <label className="mt-3 block text-xs text-slate-400">
          外部廠商
          <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="mt-1 w-full rounded-lg bg-slate-900 px-2 py-1.5 text-slate-200">
            {VENDORS.map((v) => <option key={v.id} value={v.id}>{v.name}・{v.category}</option>)}
          </select>
        </label>
      )}

      <div className="mt-3 text-xs text-slate-400">通知（@ 提及）</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {quickMention().filter((n) => n !== by).map((n) => (
          <button
            key={n} onClick={() => toggle(n)}
            className={`rounded-full px-2.5 py-1 text-xs ${mention.includes(n) ? "bg-sky-500/30 text-sky-100 ring-1 ring-sky-400" : "bg-white/5 text-slate-400 hover:bg-white/10"}`}
          >
            @{n}<span className="ml-1 text-xs text-slate-500">{PEOPLE.find((p) => p.name === n)?.title.split("・")[0]}</span>
          </button>
        ))}
      </div>

      <textarea
        value={note} onChange={(e) => setNote(e.target.value)} rows={3}
        placeholder="說明阻塞原因、影響範圍、需要誰在何時前提供什麼"
        className="mt-3 w-full resize-none rounded-xl bg-slate-900 p-3 text-sm outline-none ring-1 ring-white/10 focus:ring-red-400/60"
      />
      <div className="mt-2 flex justify-end gap-2">
        <button onClick={() => setEditing(false)} className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:bg-white/10">取消</button>
        <button
          disabled={!note.trim() || mention.length === 0}
          onClick={() => { setFlag(taskKey, { reason, note: note.trim(), by, mention, vendorId: reason === "vendor" ? vendorId : undefined }); setEditing(false); setNote(""); }}
          className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-400 disabled:opacity-40"
        >
          <Icon name="flag" className="h-3.5 w-3.5 align-[-2px]" /> 標記並通知 {mention.map((m) => "@" + m).join(" ")}
        </button>
      </div>
    </section>
  );
}

// ---------- 留言串：討論、截圖、決策、系統歷程 ----------
type Tab = "all" | "comment" | "decision" | "image" | "system";
const TABS: { id: Tab; label: string; icon?: string }[] = [
  { id: "all", label: "全部" }, { id: "comment", label: "討論", icon: "chat" }, { id: "decision", label: "決策", icon: "check" },
  { id: "image", label: "截圖", icon: "image" }, { id: "system", label: "歷程", icon: "history" },
];

function Thread({ taskKey, by }: { taskKey: string; by: string }) {
  const { comments, addComment, toggleDecision } = useStore();
  const [tab, setTab] = useState<Tab>("all");
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [decision, setDecision] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const mine = useMemo(() => comments.filter((c) => c.key === taskKey), [comments, taskKey]);
  const list = mine.filter((c) =>
    tab === "all" ? true : tab === "image" ? c.images.length > 0 : c.kind === tab,
  );
  const count = (t: Tab) => (t === "all" ? mine.length : t === "image" ? mine.filter((c) => c.images.length).length : mine.filter((c) => c.kind === t).length);

  const addFiles = (files: FileList | File[]) => {
    setErr("");
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) continue;
      if (f.size > MAX_IMG) { setErr(`${f.name} 超過 3 MB`); continue; }
      const r = new FileReader();
      r.onload = () => setImages((im) => [...im, String(r.result)]);
      r.readAsDataURL(f);
    }
  };
  const send = () => {
    if (!text.trim() && images.length === 0) return;
    addComment({ key: taskKey, author: by, text: text.trim(), images, kind: decision ? "decision" : "comment" });
    setText(""); setImages([]); setDecision(false);
  };
  const mentions = parseMentions(text);

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">Comments・討論與決策</h3>
        <span className="text-xs text-slate-500">共 {mine.length} 則（含系統歷程）</span>
      </div>
      <div className="mt-2 flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs ${tab === t.id ? "bg-sky-500/20 text-sky-200" : "text-slate-400 hover:bg-white/5"}`}>
            {t.icon && <Icon name={t.icon} className="mr-1 h-3.5 w-3.5 align-[-2px]" />}{t.label} <span className="text-slate-500">{count(t.id)}</span>
          </button>
        ))}
      </div>

      <ol className="mt-3 space-y-2.5">
        {list.length === 0 && <li className="py-6 text-center text-xs text-slate-500">還沒有內容</li>}
        {list.map((c) => <Item key={c.id} c={c} onZoom={setZoom} onDecision={() => toggleDecision(c.id, by)} />)}
      </ol>

      {/* 撰寫留言 */}
      <div className="mt-4 rounded-xl bg-slate-950/70 p-3 ring-1 ring-white/10 focus-within:ring-sky-400/50">
        <textarea
          value={text} onChange={(e) => setText(e.target.value)} rows={3}
          onPaste={(e) => { const fs = Array.from(e.clipboardData.files); if (fs.length) { e.preventDefault(); addFiles(fs); } }}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }}
          placeholder="輸入留言，@ 提及成員；可直接貼上截圖（⌘V）。⌘Enter 送出"
          className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-slate-600"
        />
        {images.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {images.map((src, i) => (
              <span key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="附件預覽" className="h-16 w-24 rounded-lg object-cover ring-1 ring-white/10" />
                <button onClick={() => setImages((im) => im.filter((_, j) => j !== i))} className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-slate-700 text-xs">✕</button>
              </span>
            ))}
          </div>
        )}
        {err && <p className="mb-2 text-xs text-red-300">{err}</p>}
        <div className="flex flex-wrap items-center gap-1.5">
          {quickMention().filter((n) => n !== by).slice(0, 4).map((n) => (
            <button key={n} onClick={() => setText((t) => (t.includes("@" + n) ? t : `${t}${t && !t.endsWith(" ") ? " " : ""}@${n} `))}
              className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400 hover:bg-white/10">@{n}</button>
          ))}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
          <button onClick={() => fileRef.current?.click()} className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-300 hover:bg-white/10"><Icon name="image" className="h-3.5 w-3.5 align-[-2px]" /> 附加截圖</button>
          <label className="ml-auto flex items-center gap-1 text-xs text-amber-200">
            <input type="checkbox" checked={decision} onChange={(e) => setDecision(e.target.checked)} className="accent-amber-400" />
            標記為決策
          </label>
          <button onClick={send} disabled={!text.trim() && images.length === 0}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-400 disabled:opacity-40">
            送出{mentions.length > 0 && `並通知 ${mentions.length} 人`}
          </button>
        </div>
      </div>
      <p className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200/90">
        討論、截圖與決策都留在這張卡片，不會像在 LINE 群組那樣被洗掉；狀態變更、旗標與緊急處理也會自動寫入歷程，方便日後追溯與稽核。
      </p>

      {zoom && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-6" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="截圖" className="max-h-full max-w-full rounded-xl" />
        </div>
      )}
    </section>
  );
}

function Item({ c, onZoom, onDecision }: { c: Comment; onZoom: (s: string) => void; onDecision: () => void }) {
  if (c.kind === "system") {
    return (
      <li className="flex items-start gap-2 pl-1 text-xs text-slate-500">
        <Icon name="history" className="mt-0.5 h-3.5 w-3.5" />
        <span className="flex-1">{c.text}</span>
        <span className="shrink-0 font-mono" title={fmtTime(c.at)}>{fmtAgo(c.at)}</span>
      </li>
    );
  }
  const decision = c.kind === "decision";
  return (
    <li className={`rounded-xl p-3 ${decision ? "border border-amber-400/50 bg-amber-400/10" : "bg-white/[0.04]"}`}>
      <div className="flex items-center gap-2 text-xs">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-semibold text-white">{c.author.slice(0, 1)}</span>
        <span className="font-medium text-slate-200">{c.author}</span>
        <span className="text-slate-500">{PEOPLE.find((p) => p.name === c.author)?.title}</span>
        {decision && <span className="rounded-full bg-amber-400/90 px-2 py-0.5 text-xs font-semibold text-slate-950">決策</span>}
        <span className="ml-auto font-mono text-slate-500" title={fmtTime(c.at)}>{fmtAgo(c.at)}</span>
      </div>
      {c.text && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-200"><Mentioned text={c.text} /></p>}
      {c.images.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {c.images.map((src, i) => (
            <button key={i} onClick={() => onZoom(src)} className="overflow-hidden rounded-lg ring-1 ring-white/10 hover:ring-sky-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="截圖" className="h-24 w-40 object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="mt-1.5 flex justify-end">
        <button onClick={onDecision} className="text-xs text-slate-500 hover:text-amber-200">{decision ? "取消決策" : "標記為決策"}</button>
      </div>
    </li>
  );
}

function Mentioned({ text }: { text: string }) {
  const names = PEOPLE.map((p) => p.name);
  const parts = text.split(new RegExp(`(@(?:${names.join("|")}))`, "g"));
  return <>{parts.map((p, i) => (p.startsWith("@") && names.includes(p.slice(1)) ? <b key={i} className="font-medium text-sky-300">{p}</b> : p))}</>;
}
