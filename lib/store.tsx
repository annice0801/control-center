"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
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
  openCard: (key: string, by: string) => void;
  closeCard: () => void;
};

// 從文字中解析 @姓名
export const parseMentions = (text: string) => PEOPLE.map((p) => p.name).filter((n) => text.includes("@" + n));

const noop = () => () => {};
const Ctx = createContext<Store | null>(null);
let seq = 1;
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
  const [events, setEvents] = useState<EventItem[]>([
    { id: 0, time: "08:30", tool: "Jira", text: "Automation 已同步 5 條流轉規則", kind: "auto" },
  ]);
  const [approved, setApproved] = useState<Store["approved"]>(null);
  const [identity, setIdentity] = useState<IdentityId | null>(null);
  const addTask = useCallback((t: Task) => setTasks((ts) => [t, ...ts]), []);
  // 示範資料的時間相對「現在」；伺服器預渲染時不取時間（畫面只在瀏覽器端渲染）
  const [seed] = useState(() => seedCollab(typeof window === "undefined" ? 0 : Date.now()));
  const [flags, setFlags] = useState(seed.flags);
  const [comments, setComments] = useState(seed.comments);
  const [incidents, setIncidents] = useState(seed.incidents);
  const [card, setCard] = useState<Store["card"]>(null);
  const openCard = useCallback((key: string, by: string) => setCard({ key, by }), []);
  const closeCard = useCallback(() => setCard(null), []);

  const pushComment = useCallback((c: { key: string; author: string; text: string; images?: string[]; kind?: CommentKind }) => {
    setComments((cs) => [...cs, { id: 1000 + seq++, at: Date.now(), images: [], kind: "comment", mentions: parseMentions(c.text), ...c }]);
  }, []);
  const history = useCallback((key: string, text: string) => pushComment({ key, author: "系統", text, kind: "system" }), [pushComment]);

  const log = useCallback((e: Omit<EventItem, "id" | "time">) => {
    setEvents((list) => [{ ...e, id: seq++, time: now() }, ...list].slice(0, 80));
  }, []);

  const moveTask = useCallback((key: string, to: StatusId, by: string) => {
    let from: StatusId | undefined;
    setTasks((ts) => ts.map((t) => (t.key === key ? ((from = t.status), { ...t, status: to }) : t)));
    log({ tool: "Jira", kind: "manual", text: `${by} 手動將 ${key} 改為 ${statusOf(to).label}${from ? `（原 ${statusOf(from).label}）` : ""}` });
    history(key, `${by} 將狀態改為 ${statusOf(to).label}`);
  }, [log, history]);

  const simulate = useCallback((key: string, ev: GitEvent) => {
    const g = GIT_EVENTS[ev];
    const rule = rules.find((r) => r.id === g.rule);
    const task = tasks.find((t) => t.key === key);
    if (!task) return;
    const ref = task.mr ?? (task.source === "GitHub" ? "#" : "!") + (500 + (seq % 90));
    if (!rule?.enabled) {
      log({ tool: g.tool, kind: "warn", text: `${task.assignee} 在 ${g.tool} ${g.label}（${ref}），但自動化未啟用：${key} 仍停在 ${statusOf(task.status).label}，PM 看到的進度落後` });
      return;
    }
    setTasks((ts) => ts.map((t) => (t.key === key ? { ...t, status: g.to, mr: t.mr ?? ref } : t)));
    log({ tool: g.tool, kind: "auto", text: `Webhook：${task.assignee} ${g.label}（${ref}）→ Jira ${key} 自動從 ${statusOf(task.status).label} 轉為 ${statusOf(g.to).label}` });
    history(key, `${g.tool} ${g.label}（${ref}）→ 自動轉為 ${statusOf(g.to).label}`);
  }, [rules, tasks, log, history]);

  const toggleRule = useCallback((id: string) => {
    setRules((rs) => rs.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
    const r = rules.find((x) => x.id === id);
    if (r) log({ tool: "Jira Automation", kind: "manual", text: `規則「${r.when} → ${r.then}」已${r.enabled ? "停用" : "啟用"}` });
  }, [rules, log]);

  const approveRelease = useCallback((version: string, by: string) => {
    setApproved({ version, by, time: now() });
    log({ tool: "Release", kind: "release", text: `${by} 核准發版 ${version}（已寫入稽核軌跡，觸發 GitLab 部署 pipeline）` });
  }, [log]);

  const setFlag = useCallback((key: string, f: Omit<Flag, "at">) => {
    setFlags((fs) => ({ ...fs, [key]: { ...f, at: Date.now() } }));
    const r = reasonOf(f.reason);
    const v = vendorOf(f.vendorId);
    const at = f.mention.map((m) => "@" + m).join(" ");
    history(key, `${f.by} 標記 🚩 阻塞（${r.label}${v ? "：" + v.name : ""}）並 ${at}`);
    pushComment({ key, author: f.by, text: `${at} ${f.note}`.trim() });
    log({ tool: "Jira", kind: "warn", text: `🚩 ${f.by} 將 ${key} 標記為阻塞（${r.label}），已通知 ${f.mention.join("、")}（Teams + Email）` });
  }, [history, pushComment, log]);

  const clearFlag = useCallback((key: string, by: string, resolution: string) => {
    setFlags((fs) => { const n = { ...fs }; delete n[key]; return n; });
    history(key, `${by} 解除 🚩 阻塞：${resolution}`);
    log({ tool: "Jira", kind: "manual", text: `${by} 解除 ${key} 的阻塞旗標：${resolution}` });
  }, [history, log]);

  const toggleDecision = useCallback((id: number, by: string) => {
    const c = comments.find((x) => x.id === id);
    if (!c) return;
    const becomes: CommentKind = c.kind === "decision" ? "comment" : "decision";
    setComments((cs) => cs.map((x) => (x.id === id ? { ...x, kind: becomes } : x)));
    history(c.key, `${by} ${becomes === "decision" ? `將 ${c.author} 的留言標記為決策` : "取消決策標記"}`);
  }, [comments, history]);

  const openIncident = useCallback((i: { title: string; severity: Severity; vendorId?: string; taskKey?: string; by: string }) => {
    const id = `INC-${String(40 + (seq++ % 50)).padStart(3, "0")}`;
    const v = vendorOf(i.vendorId);
    const sev = SEVERITY[i.severity];
    setIncidents((list) => [{
      id, title: i.title, severity: i.severity, vendorId: i.vendorId, taskKey: i.taskKey, openedAt: Date.now(), openedBy: i.by, step: 1,
      timeline: [{ at: Date.now(), by: i.by, text: `啟動緊急處理（${sev.label}）${i.taskKey ? `，來源卡片 ${i.taskKey}` : ""}；自動通知：${sev.notify}${v ? `；廠商緊急窗口 ${v.hotline}` : ""}` }],
    }, ...list]);
    if (i.taskKey) {
      setFlags((fs) => (fs[i.taskKey!] ? { ...fs, [i.taskKey!]: { ...fs[i.taskKey!], incidentId: id } } : fs));
      history(i.taskKey, `已啟動緊急處理流程 ${id}（${sev.label}）`);
    }
    log({ tool: "Teams", kind: "warn", text: `🚨 ${id} ${sev.label}：${i.title}。已通知 ${sev.notify}，SLA ${sev.respond} 內回應` });
    return id;
  }, [history, log]);

  const advanceIncident = useCallback((id: string, by: string, note: string) => {
    const inc = incidents.find((x) => x.id === id);
    if (!inc) return;
    const done = inc.step >= IR_STEPS.length - 1;
    const stepTitle = IR_STEPS[inc.step].title;
    setIncidents((list) => list.map((x) => x.id !== id ? x : {
      ...x, step: done ? x.step : x.step + 1, closedAt: done ? Date.now() : undefined,
      timeline: [...x.timeline, { at: Date.now(), by, text: `完成「${stepTitle}」：${note}` }],
    }));
    if (inc.taskKey) history(inc.taskKey, `${id} 完成「${stepTitle}」：${note}`);
    log({ tool: "Jira", kind: done ? "release" : "manual", text: `${id} ${done ? "已結案" : `完成「${stepTitle}」`}（${by}）` });
  }, [incidents, history, log]);

  const value = useMemo(
    () => ({
      booted, setBooted, tasks, rules, events, approved, moveTask, simulate, toggleRule, approveRelease, identity, setIdentity, addTask, log,
      flags, comments, incidents, setFlag, clearFlag, addComment: pushComment, toggleDecision, openIncident, advanceIncident, card, openCard, closeCard,
    }),
    [booted, tasks, rules, events, approved, moveTask, simulate, toggleRule, approveRelease, identity, addTask, log,
      flags, comments, incidents, setFlag, clearFlag, pushComment, toggleDecision, openIncident, advanceIncident, card, openCard, closeCard],
  );
  // 全部是瀏覽器端模擬（依「今天」計算到期日），只在客戶端渲染，避免伺服器/瀏覽器日期不一致
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return <Ctx.Provider value={value}>{mounted ? children : <div className="h-screen bg-slate-950" />}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore 必須在 StoreProvider 內使用");
  return s;
}
