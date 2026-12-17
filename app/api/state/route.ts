import { connection } from "next/server";
import { ensureSeeded, getDb, loadState } from "@/lib/mongo";
import { isIndustry, type IndustryId } from "@/lib/industry";

const indOf = (req: Request): IndustryId => { const v = new URL(req.url).searchParams.get("ind"); return isIndustry(v) ? v : "ev"; };

// 讀取整個看板的狀態（第一次使用會自動寫入示範資料）
export async function GET(req: Request) {
  await connection();
  try {
    const ind = indOf(req);
    const db = await getDb(ind);
    await ensureSeeded(db, ind);
    return Response.json(await loadState(db));
  } catch (e) {
    console.error("[api/state]", e);
    return Response.json({ error: "資料庫連線失敗" }, { status: 503 });
  }
}

// 重置為示範資料
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body?.reset !== true) return Response.json({ error: "bad request" }, { status: 400 });
  try {
    const ind = indOf(req);
    const db = await getDb(ind);
    await ensureSeeded(db, ind, true);
    return Response.json(await loadState(db));
  } catch (e) {
    console.error("[api/state reset]", e);
    return Response.json({ error: "資料庫連線失敗" }, { status: 503 });
  }
}
