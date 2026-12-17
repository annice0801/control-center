import { getDb, isColl } from "@/lib/mongo";
import { isIndustry } from "@/lib/industry";

const MAX_BYTES = 12 * 1024 * 1024; // 留言截圖以 data URL 存放，單筆上限 12 MB（MongoDB 單文件上限 16 MB）

type Body =
  | { op: "upsert"; id: string | number; doc: Record<string, unknown> }
  | { op: "delete"; id: string | number };

// 單筆寫入：{ op: "upsert", id, doc } 或 { op: "delete", id }
export async function POST(req: Request, ctx: RouteContext<"/api/db/[coll]">) {
  const { coll } = await ctx.params;
  if (!isColl(coll)) return Response.json({ error: "unknown collection" }, { status: 404 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: "內容太大" }, { status: 413 });
  let body: Body;
  try { body = JSON.parse(raw); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const okId = typeof body?.id === "string" ? body.id.length > 0 && body.id.length <= 64 : Number.isSafeInteger(body?.id);
  if (!okId) return Response.json({ error: "bad id" }, { status: 400 });

  try {
    const ind = new URL(req.url).searchParams.get("ind");
    const col = (await getDb(isIndustry(ind) ? ind : "ev")).collection<{ _id: string | number }>(coll);
    if (body.op === "delete") {
      await col.deleteOne({ _id: body.id });
    } else if (body.op === "upsert" && body.doc && typeof body.doc === "object" && !Array.isArray(body.doc)) {
      const doc: Record<string, unknown> = { ...body.doc };
      delete doc._id;
      await col.replaceOne({ _id: body.id }, doc, { upsert: true });
    } else {
      return Response.json({ error: "bad op" }, { status: 400 });
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error(`[api/db/${coll}]`, e);
    return Response.json({ error: "資料庫寫入失敗" }, { status: 503 });
  }
}
