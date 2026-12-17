"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { CHANGE, INCIDENT, RELEASE_NOTES, TEST_SUMMARY, XRAY, ZTR } from "@/lib/delivery";
import { RELEASE } from "@/lib/data";
import { download } from "@/lib/audit";
import { Panel, ToolTag } from "./ui";
import { DemoBadge } from "./Delivery";
import Icon from "./Icon";

// 發版證據包：測試結果、CVE、變更單、Confluence 發版說明 —— 稽核一鍵檢視與匯出
export default function Evidence() {
  const { pipeline, approved, audit } = useStore();
  const fixed = pipeline.status === "passed";
  const applicable = XRAY.filter((x) => x.applicable);
  const pack = {
    release: RELEASE.version, generatedAt: new Date().toISOString(), dataSource: "回放模式（示範資料）",
    tests: TEST_SUMMARY.map((t) => ({ ...t, passed: t.needFix && !fixed ? 0 : t.passed })),
    pipeline: fixed ? `#${INCIDENT.fixRun} passed` : `#${INCIDENT.failedRun} failed`,
    cve: { applicable, notApplicable: XRAY.filter((x) => !x.applicable) },
    change: CHANGE, releaseNotes: RELEASE_NOTES, approval: approved,
    aiActions: audit.filter((a) => a.ref?.includes(RELEASE.version) || a.ref?.includes("Pipeline") || a.ref?.includes("發版") || a.ref?.includes("上線")),
  };

  return (
    <Panel
      title={<span className="flex items-center gap-2"><Icon name="shield" className="h-4 w-4 text-emerald-300" />發版證據包 · {RELEASE.version}</span>}
      right={
        <div className="flex items-center gap-2">
          <DemoBadge />
          <button onClick={() => download(`evidence-${RELEASE.version}.json`, JSON.stringify(pack, null, 2), "application/json")}
            className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-sm text-slate-200 hover:bg-white/10"><Icon name="download" className="h-3.5 w-3.5" />匯出證據包</button>
          <Link href="/audit" className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-sm text-sky-200 hover:bg-sky-500/25">稽核軌跡 →</Link>
        </div>
      }
    >
      <div className="grid gap-3 lg:grid-cols-4">
        <Card icon="checkCircle" title="測試結果" tool="GitLab CI">
          {TEST_SUMMARY.map((t) => {
            const ok = !(t.needFix && !fixed);
            return (
              <div key={t.suite} className="flex items-center justify-between py-0.5 text-sm">
                <span className="text-slate-200">{t.suite}</span>
                <span className={ok ? "text-emerald-300" : "text-red-300"}>{ok ? `${t.passed.toLocaleString()} / ${t.total.toLocaleString()}` : `0 / ${t.total}`}</span>
              </div>
            );
          })}
          <div className="mt-1 text-xs text-slate-400">來源 Pipeline #{fixed ? `${INCIDENT.fixRun}（通過）` : `${INCIDENT.failedRun}（失敗）`}</div>
        </Card>
        <Card icon="alert" title="CVE（Xray 適用）" tool="JFrog">
          {applicable.map((x) => (
            <div key={x.cve} className="text-sm"><span className="font-mono text-orange-200">{x.cve}</span> <span className="text-slate-300">{x.pkg}</span>
              <div className="text-xs text-slate-400">修補：MR {ZTR[0].mr} 升級至 {x.fixed}（Zero-Touch Remediation）</div></div>
          ))}
          <div className="mt-1 text-xs text-slate-400">另有 {XRAY.length - applicable.length} 項經情境分析判定不適用</div>
        </Card>
        <Card icon="clipboard" title="變更單" tool="Jira">
          <div className="font-mono text-sm text-sky-200">{CHANGE.id}</div>
          <Row k="系統" v={CHANGE.system} /><Row k="風險" v={CHANGE.risk} /><Row k="CAB" v={CHANGE.cab} />
          <Row k="窗口" v={CHANGE.window} /><Row k="回滾" v={CHANGE.rollback} />
        </Card>
        <Card icon="doc" title="發版說明" tool="Confluence">
          <div className="text-sm text-slate-100">{RELEASE_NOTES.title}</div>
          <div className="text-xs text-slate-400">{RELEASE_NOTES.space} · v{RELEASE_NOTES.version} · {RELEASE_NOTES.updated} · {RELEASE_NOTES.author}</div>
          <div className="mt-1.5 rounded-lg bg-violet-500/10 p-2 text-sm text-violet-100"><Icon name="sparkles" className="mr-1 h-3.5 w-3.5 text-violet-300" />Rovo 摘要：{RELEASE_NOTES.rovo}</div>
        </Card>
      </div>
    </Panel>
  );
}

function Card({ icon, title, tool, children }: { icon: string; title: string; tool: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/[0.04] p-3">
      <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-100"><Icon name={icon} className="h-4 w-4 text-slate-300" />{title}<span className="ml-auto"><ToolTag tool={tool} /></span></div>
      {children}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex gap-2 text-sm"><span className="w-10 shrink-0 text-slate-400">{k}</span><span className="text-slate-200">{v}</span></div>;
}
