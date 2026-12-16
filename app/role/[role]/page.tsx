import { notFound } from "next/navigation";
import RoleWorkspace from "@/components/RoleWorkspace";
import { ROLES, type RoleId } from "@/lib/data";

// 整個介面是瀏覽器端模擬（依今天日期計算），不做伺服器預渲染驗證
export const instant = false;

export function generateStaticParams() {
  return ROLES.map((r) => ({ role: r.id }));
}

export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!ROLES.some((r) => r.id === role)) notFound();
  return <RoleWorkspace roleId={role as RoleId} />;
}
