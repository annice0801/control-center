import { connection } from "next/server";
import { ensureSeeded, getDb, loadState } from "@/lib/mongo";

// 讀取整個看板的狀態（第一次使用會自動寫入示範資料）
export async function GET() {
  await connection();
  try {
    const db = await getDb();
    await ensureSeeded(db);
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
    const db = await getDb();
    await ensureSeeded(db, true);
    return Response.json(await loadState(db));
  } catch (e) {
    console.error("[api/state reset]", e);
    return Response.json({ error: "資料庫連線失敗" }, { status: 503 });
  }
}
