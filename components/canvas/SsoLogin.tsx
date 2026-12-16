"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { IDENTITIES, type Identity } from "@/lib/identity";
import { Logo } from "../SplashScreen";

const STEPS = [
  "導向公司 IdP（Authorization Code + PKCE，code_challenge_method=S256）",
  "IdP 驗證身分與 MFA",
  "回傳 authorization code 至 /canvas/callback",
  "以 code_verifier 換取 access token（OAuth 2.1，無 implicit flow）",
  "權限透傳：以使用者身分 on-behalf-of 呼叫 Jira / GitLab / Confluence MCP",
];

export default function SsoLogin() {
  const { setIdentity } = useStore();
  const [picked, setPicked] = useState<Identity | null>(null);
  const [step, setStep] = useState(-1);

  function login(i: Identity) {
    setPicked(i);
    STEPS.forEach((_, k) => setTimeout(() => setStep(k), 220 * (k + 1)));
    setTimeout(() => setIdentity(i.id), 220 * (STEPS.length + 1) + 300);
  }

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-center justify-center bg-[radial-gradient(ellipse_at_center,#15284a_0%,#070b14_65%)] p-4">
      <div className="cc-fade-up w-full max-w-2xl rounded-3xl border border-white/10 bg-slate-900/70 p-8 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600"><Logo className="h-6 w-6 text-white" /></span>
          <div>
            <h1 className="text-lg font-semibold text-white">空間拓撲畫布 · 單一登入</h1>
            <p className="text-xs text-slate-400">同一個網址，依登入身分與 OAuth scope 動態重組畫面（模擬）</p>
          </div>
        </div>

        {!picked ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {IDENTITIES.map((i) => (
              <button key={i.id} onClick={() => login(i)}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-sky-400/50 hover:bg-white/[0.06]">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${i.org === "外部" ? "bg-amber-500/20 text-amber-200" : "bg-sky-500/20 text-sky-200"}`}>{i.avatar}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-white">{i.title}</span>
                  <span className="block text-xs text-slate-400">{i.name} · {i.org}</span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    {i.scopes.slice(0, 4).map((s) => <code key={s} className="rounded bg-slate-950 px-1 text-[9px] text-slate-400">{s}</code>)}
                    {i.scopes.length > 4 && <code className="text-[9px] text-slate-500">+{i.scopes.length - 4}</code>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-2">
            <div className="text-sm text-slate-300">正在以 <b className="text-white">{picked.name}</b>（{picked.title}）登入…</div>
            {STEPS.map((s, k) => (
              <div key={s} className={`flex items-center gap-2 text-xs transition-opacity ${k <= step ? "opacity-100" : "opacity-30"}`}>
                <span className={k <= step ? "text-emerald-400" : "text-slate-500"}>{k <= step ? "✓" : "○"}</span>
                <span className="text-slate-300">{s}</span>
              </div>
            ))}
            {step >= STEPS.length - 1 && (
              <div className="cc-fade-up mt-3 rounded-xl bg-slate-950/70 p-3 font-mono text-[10px] text-sky-300">
                {`{ "sub": "${picked.name}", "org": "${picked.org}", "scope": "${picked.scopes.join(" ")}" }`}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
