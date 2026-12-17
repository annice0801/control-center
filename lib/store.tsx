"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { IdentityId } from "./identity";
import { INITIAL_RULES, INITIAL_TASKS, PEOPLE, statusOf, type Rule, type StatusId, type Task } from "./data";
import { SEVERITY, reasonOf, seedCollab, vendorOf, IR_STEPS, type Comment, type CommentKind, type Flag, type Incident, type Severity } from "./collab";

export type EventItem = { id: number; time: string; tool: string; text: string; kind: "auto" | "manual" | "warn" | "release" };
export type GitEvent = "mr-open" | "mr-merge" | "ci-fail" | "pr-open" | "qa-pass";

type Store = {
  booted: boolean;
  setBooted: (b: boolean) => void;
  tasks: Task[];
  rules: Rule[];
  events: EventItem[];
  approved: { version: string; by: string; time: string } | null;
  moveTask: (key: string, to: StatusId, by: string) => void;
  simulate: (key: string, ev: GitEvent) => void;
  toggleRule: (id: string) => void;
  approveRelease: (version: string, by: string) => void;
  identity: IdentityId | null;
  setIdentity: (id: IdentityId | null) => void;
  addTask: (t: Task) => void;
  log: (e: Omit<EventItem, "id" | "time">) => void;
  // 卡片協作：Flag 阻塞、留言串、決策、緊急處理
  flags: Record<string, Flag>;
  comments: Comment[];
  incidents: Incident[];
  setFlag: (key: string, f: Omit<Flag, "at">) => void;
  clearFlag: (key: string, by: string, resolution: string) => void;
  addComment: (c: { key: string; author: string; text: string; images?: string[]; kind?: CommentKind }) => void;
  toggleDecision: (id: number, by: string) => void;
  openIncident: (i: { title: string; severity: Severity; vendorId?: string; taskKey?: string; by: string }) => string;
  advanceIncident: (id: string, by: string, note: string) => void;
  card: { key: string; by: string } | null;
  db: DbStatus;
  resetDemo: () => Promise<void>;
  // 職位工作台的開燈（淺色）/ 關燈（深色）模式，記在瀏覽器
  theme: Theme;
  setTheme: (t: Theme) => void;
  openCard: (key: string, by: string) => void;
  closeCard: () => void;
};

export type Theme = "dark" | "light";
export type DbStatus = "loading" | "ok" | "error" | "offline";
type DbState = {
  tasks: Task[]; rules: Rule[]; events: EventItem[]; flags: Record<string, Flag>;
  comments: Comment[]; incidents: Incident[]; approved: Store["approved"];
};
// 跨工作階段不重複的數字 id（毫秒時間 × 100 + 亂數）
const uid = () => Date.now() * 100 + Math.floor(Math.random() * 100);

// 從文字中解析 @姓名
export const parseMentions = (text: string) => PEOPLE.map((p) => p.name).filter((n) => text.includes("@" + n));

const noop = () => () => {};
const Ctx = createContext<Store | null>(null);
const now = () => new Date().toLocaleTimeString("zh-TW", { hour12: false });

// 每種 Git 事件：觸發的規則、允許的來源狀態、目標狀態、事件描述
const GIT_EVENTS: Record<GitEvent, { rule: string; from: StatusId[]; to: StatusId; tool: string; label: string }> = {
  "mr-open": { rule: "mr-open", from: ["inprogress", "indev"], to: "review", tool: "GitLab", label: "發出 Merge Request" },
  "pr-open": { rule: "pr-open", from: ["inprogress", "indev"], to: "review", tool: "GitHub", label: "發出 Pull Request" },
  "mr-merge": { rule: "mr-merge", from: ["review"], to: "qa", tool: "GitLab", label: "MR 已合併到 main" },
  "ci-fail": { rule: "ci-fail", from: ["inprogress", "indev", "review", "qa"], to: "blocked", tool: "GitLab CI", label: "Pipeline 失敗" },
  "qa-pass": { rule: "qa-pass", from: ["qa"], to: "done", tool: "Jira", label: "QA 測試全數通過" },
};
export const gitEventsFor = (s: StatusId, source: Task["source"]) =>
  (Object.keys(GIT_EVENTS) as GitEvent[]).filter(
    (e) => GIT_EVENTS[e].from.includes(s) && (source === "GitHub" ? e !== "mr-open" && e !== "mr-merge" : e !== "pr-open"),
  );
export const gitEventLabel = (e: GitEvent) => `${GIT_EVENTS[e].tool}：${GIT_EVENTS[e].label}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [booted, setBooted] = useState(false);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [rules, setRules] = useState(INITIAL_RULES);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [approved, setApproved] = useState<Store["approved"]>(null);
  const [identity, setIdentity] = useState<IdentityId | null>(null);
  const [flags, setFlags] = useState<Record<string, Flag>>({});
  const [comments, setComments] = useState<Comment[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [card, setCard] = useState<Store["card"]>(null);
  const [db, setDb] = useState<DbStatus>("loading");
  const [theme, setThemeState] = useState<Theme>(() =>
    typeof window !== "undefined" && localStorage.getItem("cc-theme") === "light" ? "light" : "dark");
  const setTheme = useCallback((t: Theme) => { setThemeState(t); localStorage.setItem("cc-theme", t); }, []);
  const openCard = useCallback((key: string, by: string) => setCard({ key, by }), []);
  const closeCard = useCallback(() => setCard(null), []);

  // ---------- 資料庫：開啟時讀取，之後每次操作即時寫回 MongoDB ----------
  const apply = useCallback((s: DbState) => {
    setTasks(s.tasks); setRules(s.rules); setEvents(s.events); setFlags(s.flags);
    setComments(s.comments); setIncidents(s.incidents); setApproved(s.approved);
  }, []);
  useEffect(() => {
    let alive = true;
    fetch("/api/state", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((s: DbState) => { if (alive) { apply(s); setDb("ok"); } })
      .catch(() => {
        if (!alive) return;
        // 連不上資料庫時退回本機示範資料，畫面仍可操作（不會存檔）
        const s = seedCollab(Date.now());
        setFlags(s.flags); setComments(s.comments); setIncidents(s.incidents);
        setEvents([{ id: 1, time: now(), tool: "MongoDB", kind: "warn", text: "資料庫連線失敗，目前使用本機示範資料，變更不會存檔" }]);
        setDb("offline");
      });
    return () => { alive = false; };
  }, [apply]);

  const save = useCallback((coll: string, id: string | number, doc: object | null) => {
    fetch(`/api/db/${coll}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(doc ? { op: "upsert", id, doc } : { op: "delete", id }),
    }).then((r) => { if (!r.ok) throw new Error(String(r.status)); setDb((d) => (d === "error" ? "ok" : d)); })
      .catch(() => setDb((d) => (d === "offline" ? d : "error")));
  }, []);

  const resetDemo = useCallback(async () => {
    const r = await fetch("/api/state", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reset: true }) });
    if (r.ok) { apply(await r.json()); setDb("ok"); }
  }, [apply]);

  const addTask = useCallback((t: Task) => { setTasks((ts) => [t, ...ts]); save("tasks", t.key, t); }, [save]);
  const putTask = useCallback((t: Task) => { setTasks((ts) => ts.map((x) => (x.key === t.key ? t : x))); save("tasks", t.key, t); }, [save]);

  const pushComment = useCallback((c: { key: string; author: string; text: string; images?: string[]; kind?: CommentKind }) => {
    const doc: Comment = { id: uid(), at: Date.now(), images: [], kind: "comment", mentions: parseMentions(c.text), ...c };
    setComments((cs) => [...cs, doc]);
    save("comments", doc.id, doc);
  }, [save]);
  const history = useCallback((key: string, text: string) => pushComment({ key, author: "系統", text, kind: "system" }), [pushComment]);

  const log = useCallback((e: Omit<EventItem, "id" | "time">) => {
    const doc: EventItem = { ...e, id: uid(), time: now() };
    setEvents((list) => [doc, ...list].slice(0, 80));
    save("events", doc.id, doc);
  }, [save]);

  const moveTask = useCallback((key: string, to: StatusId, by: string) => {
    const t = tasks.find((x) => x.key === key);
    if (!t) return;
    putTask({ ...t, status: to });
    log({ tool: "Jira", kind: "manual", text: `${by} 手動將 ${key} 改為 ${statusOf(to).label}（原 ${statusOf(t.status).label}）` });
    history(key, `${by} 將狀態改為 ${statusOf(to).label}`);
  }, [tasks, putTask, log, history]);

  const simulate = useCallback((key: string, ev: GitEvent) => {
    const g = GIT_EVENTS[ev];
    const rule = rules.find((r) => r.id === g.rule);
    const task = tasks.find((t) => t.key === key);
    if (!task) return;
    const ref = task.mr ?? (task.source === "GitHub" ? "#" : "!") + (500 + Math.floor(Math.random() * 90));
    if (!rule?.enabled) {
      log({ tool: g.tool, kind: "warn", text: `${task.assignee} 在 ${g.tool} ${g.label}（${ref}），但自動化未啟用：${key} 仍停在 ${statusOf(task.status).label}，PM 看到的進度落後` });
      return;
    }
    putTask({ ...task, status: g.to, mr: task.mr ?? ref });
    log({ tool: g.tool, kind: "auto", text: `Webhook：${task.assignee} ${g.label}（${ref}）→ Jira ${key} 自動從 ${statusOf(task.status).label} 轉為 ${statusOf(g.to).label}` });
    history(key, `${g.tool} ${g.label}（${ref}）→ 自動轉為 ${statusOf(g.to).label}`);
  }, [rules, tasks, putTask, log, history]);

  const toggleRule = useCallback((id: string) => {
    const r = rules.find((x) => x.id === id);
    if (!r) return;
    const next = { ...r, enabled: !r.enabled };
    setRules((rs) => rs.map((x) => (x.id === id ? next : x)));
    save("rules", id, next);
    log({ tool: "Jira Automation", kind: "manual", text: `規則「${r.when} → ${r.then}」已${r.enabled ? "停用" : "啟用"}` });
  }, [rules, save, log]);

  const approveRelease = useCallback((version: string, by: string) => {
    const doc = { version, by, time: now() };
    setApproved(doc);
    save("meta", "approval", doc);
    log({ tool: "Release", kind: "release", text: `${by} 核准發版 ${version}（已寫入稽核軌跡，觸發 GitLab 部署 pipeline）` });
  }, [save, log]);

  const setFlag = useCallback((key: string, f: Omit<Flag, "at">) => {
    const doc: Flag = { ...f, at: Date.now() };
    setFlags((fs) => ({ ...fs, [key]: doc }));
    save("flags", key, doc);
    const r = reasonOf(f.reason);
    const v = vendorOf(f.vendorId);
    const at = f.mention.map((m) => "@" + m).join(" ");
    history(key, `${f.by} 標記 🚩 阻塞（${r.label}${v ? "：" + v.name : ""}）並 ${at}`);
    pushComment({ key, author: f.by, text: `${at} ${f.note}`.trim() });
    log({ tool: "Jira", kind: "warn", text: `🚩 ${f.by} 將 ${key} 標記為阻塞（${r.label}），已通知 ${f.mention.join("、")}（Teams + Email）` });
  }, [save, history, pushComment, log]);

  const clearFlag = useCallback((key: string, by: string, resolution: string) => {
    setFlags((fs) => { const n = { ...fs }; delete n[key]; return n; });
    save("flags", key, null);
    history(key, `${by} 解除 🚩 阻塞：${resolution}`);
    log({ tool: "Jira", kind: "manual", text: `${by} 解除 ${key} 的阻塞旗標：${resolution}` });
  }, [save, history, log]);

  const toggleDecision = useCallback((id: number, by: string) => {
    const c = comments.find((x) => x.id === id);
    if (!c) return;
    const next: Comment = { ...c, kind: c.kind === "decision" ? "comment" : "decision" };
    setComments((cs) => cs.map((x) => (x.id === id ? next : x)));
    save("comments", id, next);
    history(c.key, `${by} ${next.kind === "decision" ? `將 ${c.author} 的留言標記為決策` : "取消決策標記"}`);
  }, [comments, save, history]);

  const openIncident = useCallback((i: { title: string; severity: Severity; vendorId?: string; taskKey?: string; by: string }) => {
    const n = incidents.reduce((m, x) => Math.max(m, Number(x.id.slice(4)) || 0), 30) + 1;
    const id = `INC-${String(n).padStart(3, "0")}`;
    const v = vendorOf(i.vendorId);
    const sev = SEVERITY[i.severity];
    const doc: Incident = {
      id, title: i.title, severity: i.severity, vendorId: i.vendorId, taskKey: i.taskKey, openedAt: Date.now(), openedBy: i.by, step: 1,
      timeline: [{ at: Date.now(), by: i.by, text: `啟動緊急處理（${sev.label}）${i.taskKey ? `，來源卡片 ${i.taskKey}` : ""}；自動通知：${sev.notify}${v ? `；廠商緊急窗口 ${v.hotline}` : ""}` }],
    };
    setIncidents((list) => [doc, ...list]);
    save("incidents", id, doc);
    if (i.taskKey) {
      const f = flags[i.taskKey];
      if (f) {
        const nf = { ...f, incidentId: id };
        setFlags((fs) => ({ ...fs, [i.taskKey!]: nf }));
        save("flags", i.taskKey, nf);
      }
      history(i.taskKey, `已啟動緊急處理流程 ${id}（${sev.label}）`);
    }
    log({ tool: "Teams", kind: "warn", text: `🚨 ${id} ${sev.label}：${i.title}。已通知 ${sev.notify}，SLA ${sev.respond} 內回應` });
    return id;
  }, [incidents, flags, save, history, log]);

  const advanceIncident = useCallback((id: string, by: string, note: string) => {
    const inc = incidents.find((x) => x.id === id);
    if (!inc) return;
    const done = inc.step >= IR_STEPS.length - 1;
    const stepTitle = IR_STEPS[inc.step].title;
    const next: Incident = {
      ...inc, step: done ? inc.step : inc.step + 1, closedAt: done ? Date.now() : undefined,
      timeline: [...inc.timeline, { at: Date.now(), by, text: `完成「${stepTitle}」：${note}` }],
    };
    setIncidents((list) => list.map((x) => (x.id === id ? next : x)));
    save("incidents", id, next);
    if (inc.taskKey) history(inc.taskKey, `${id} 完成「${stepTitle}」：${note}`);
    log({ tool: "Jira", kind: done ? "release" : "manual", text: `${id} ${done ? "已結案" : `完成「${stepTitle}」`}（${by}）` });
  }, [incidents, save, history, log]);

  const value = useMemo(
    () => ({
      booted, setBooted, tasks, rules, events, approved, moveTask, simulate, toggleRule, approveRelease, identity, setIdentity, addTask, log,
      flags, comments, incidents, setFlag, clearFlag, addComment: pushComment, toggleDecision, openIncident, advanceIncident, card, openCard, closeCard,
      db, resetDemo, theme, setTheme,
    }),
    [booted, tasks, rules, events, approved, moveTask, simulate, toggleRule, approveRelease, identity, addTask, log,
      flags, comments, incidents, setFlag, clearFlag, pushComment, toggleDecision, openIncident, advanceIncident, card, openCard, closeCard, db, resetDemo, theme, setTheme],
  );
  // 全部是瀏覽器端模擬（依「今天」計算到期日），只在客戶端渲染，避免伺服器/瀏覽器日期不一致
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return (
    <Ctx.Provider value={value}>
      {mounted && db !== "loading" ? children : (
        <div className="flex h-screen items-center justify-center bg-slate-950 text-xs text-slate-500">
          <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-sky-400" />連線資料庫…
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore 必須在 StoreProvider 內使用");
  return s;
}
