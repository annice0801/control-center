import "server-only";
import { MongoClient, type Db } from "mongodb";
import { INITIAL_RULES, INITIAL_TASKS } from "./data";
import { seedCollab } from "./collab";

/** 開發模式熱更新時沿用同一條連線，避免連線數暴增 */
const g = globalThis as unknown as { _ccMongo?: Promise<MongoClient> };

/** 本專案使用獨立資料庫，避免與同一個 Atlas cluster 上的其他專案混用 */
export const DB_NAME = "control-center";

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI 未設定（請放在 .env.local）");
  g._ccMongo ??= new MongoClient(uri).connect().catch((e) => { g._ccMongo = undefined; throw e; });
  const client = await g._ccMongo;
  return client.db(DB_NAME);
}

/** 可由前端寫入的集合（白名單） */
export const COLLECTIONS = ["tasks", "rules", "events", "flags", "comments", "incidents", "meta"] as const;
export type CollName = (typeof COLLECTIONS)[number];
export const isColl = (c: string): c is CollName => (COLLECTIONS as readonly string[]).includes(c);

type Doc = Record<string, unknown> & { _id: string | number };

/** 第一次使用時寫入示範資料；reset=true 時清空後重建 */
export async function ensureSeeded(db: Db, reset = false) {
  const meta = db.collection<Doc>("meta");
  if (!reset && (await meta.findOne({ _id: "seeded" }))) return;
  await Promise.all(COLLECTIONS.map((c) => db.collection(c).deleteMany({})));
  const now = Date.now();
  const { flags, comments, incidents } = seedCollab(now);
  const ins = <T extends object>(c: CollName, docs: (T & { _id: string | number })[]) =>
    docs.length ? db.collection<Doc>(c).insertMany(docs as unknown as Doc[]) : Promise.resolve();
  await Promise.all([
    ins("tasks", INITIAL_TASKS.map((t) => ({ _id: t.key, ...t }))),
    ins("rules", INITIAL_RULES.map((r) => ({ _id: r.id, ...r }))),
    ins("events", [{ _id: now * 100, id: now * 100, time: "08:30", tool: "Jira", text: "Automation 已同步 5 條流轉規則", kind: "auto" }]),
    ins("flags", Object.entries(flags).map(([key, f]) => ({ _id: key, ...f }))),
    ins("comments", comments.map((c) => ({ _id: c.id, ...c }))),
    ins("incidents", incidents.map((i) => ({ _id: i.id, ...i }))),
  ]);
  await meta.insertOne({ _id: "seeded", at: now });
}

const omitId = (d: Doc) => { const rest: Record<string, unknown> = { ...d }; delete rest._id; return rest; };
const strip = <T,>(docs: Doc[]) => docs.map((d) => omitId(d) as T);
const keyed = <T,>(docs: Doc[]) => Object.fromEntries(docs.map((d) => [String(d._id), omitId(d)])) as Record<string, T>;

export async function loadState(db: Db) {
  const [tasks, rules, events, flags, comments, incidents, approval] = await Promise.all([
    db.collection<Doc>("tasks").find().sort({ _id: 1 }).toArray(),
    db.collection<Doc>("rules").find().toArray(),
    db.collection<Doc>("events").find().sort({ _id: -1 }).limit(80).toArray(),
    db.collection<Doc>("flags").find().toArray(),
    db.collection<Doc>("comments").find().sort({ at: 1 }).toArray(),
    db.collection<Doc>("incidents").find().sort({ openedAt: -1 }).toArray(),
    db.collection<Doc>("meta").findOne({ _id: "approval" }),
  ]);
  // 新建立的任務（MCP 建單）排在最前面
  const order = (k: string) => (k.startsWith("CC-9") ? 0 : 1);
  return {
    tasks: strip(tasks).sort((a, b) => order((a as { key: string }).key) - order((b as { key: string }).key)),
    rules: strip(rules), events: strip(events), flags: keyed(flags), comments: strip(comments), incidents: strip(incidents),
    approved: approval ? omitId(approval) : null,
  };
}
