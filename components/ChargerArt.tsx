// 充電樁向量圖：每個零件共用 200×400 座標系，疊在一起 = 組裝好的充電樁，分開位移 = 爆炸圖

const defs = (
  <defs>
    <linearGradient id="cg-shell" x1="0" x2="1">
      <stop offset="0" stopColor="#cbd5e1" />
      <stop offset="0.45" stopColor="#f1f5f9" />
      <stop offset="1" stopColor="#94a3b8" />
    </linearGradient>
    <linearGradient id="cg-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1e293b" />
      <stop offset="1" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="cg-base" x1="0" x2="1">
      <stop offset="0" stopColor="#334155" />
      <stop offset="0.5" stopColor="#64748b" />
      <stop offset="1" stopColor="#334155" />
    </linearGradient>
    <filter id="cg-glow"><feGaussianBlur stdDeviation="2.5" /></filter>
  </defs>
);

export const CHARGER_LAYERS: Record<string, React.ReactNode> = {
  // 底座
  c8: (
    <g>
      <ellipse cx="100" cy="388" rx="78" ry="8" fill="#000" opacity="0.25" />
      <rect x="38" y="360" width="124" height="26" rx="5" fill="url(#cg-base)" />
      <rect x="38" y="360" width="124" height="4" rx="2" fill="#94a3b8" />
      {[52, 148].map((x) => <circle key={x} cx={x} cy="374" r="3" fill="#1e293b" />)}
    </g>
  ),
  // 功率模組
  c4: (
    <g>
      <rect x="62" y="218" width="76" height="132" rx="4" fill="#1f2937" stroke="#475569" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="68" y={224 + i * 31} width="64" height="26" rx="2" fill="#334155" />
          {[0, 1, 2, 3, 4, 5].map((j) => <rect key={j} x={72 + j * 9} y={228 + i * 31} width="5" height="18" fill="#475569" />)}
          <rect x="124" y={230 + i * 31} width="5" height="12" rx="1" fill="#f97316" />
        </g>
      ))}
    </g>
  ),
  // 液冷散熱
  c5: (
    <g>
      <rect x="64" y="182" width="72" height="30" rx="4" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={70 + i * 10} y1="186" x2={70 + i * 10} y2="208" stroke="#7dd3fc" strokeWidth="2" />)}
      <circle cx="58" cy="197" r="8" fill="#0369a1" stroke="#38bdf8" />
      <path d="M58 205 V340 M142 197 V340" stroke="#38bdf8" strokeWidth="3" fill="none" opacity="0.7" />
    </g>
  ),
  // 計量電表
  c6: (
    <g>
      <rect x="72" y="150" width="56" height="26" rx="3" fill="#e2e8f0" stroke="#64748b" />
      <rect x="77" y="155" width="34" height="11" fill="#14532d" />
      <text x="94" y="164" textAnchor="middle" fontSize="8" fill="#4ade80" fontFamily="monospace">0042.7</text>
      <circle cx="120" cy="163" r="3" fill="#ef4444" />
    </g>
  ),
  // 控制主板
  c3: (
    <g>
      <rect x="64" y="96" width="72" height="48" rx="3" fill="#065f46" stroke="#10b981" />
      <rect x="86" y="108" width="24" height="24" fill="#111827" />
      <rect x="70" y="102" width="10" height="7" fill="#d4d4d8" />
      <rect x="118" y="104" width="12" height="16" fill="#1f2937" />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="70" y1={118 + i * 5} x2="84" y2={118 + i * 5} stroke="#fbbf24" strokeWidth="0.8" />)}
      {[0, 1, 2].map((i) => <circle key={i} cx={120 + i * 5} cy="134" r="1.6" fill="#facc15" />)}
    </g>
  ),
  // 外殼（不透明，蓋住內部）
  c1: (
    <g>
      <path d="M52 60 Q52 36 76 36 H124 Q148 36 148 60 V362 H52 Z" fill="url(#cg-shell)" stroke="#94a3b8" />
      <path d="M60 64 Q60 44 78 44 H122 Q140 44 140 64 V150 H60 Z" fill="url(#cg-glass)" />
      <rect x="144" y="70" width="3" height="270" rx="1.5" fill="#38bdf8" filter="url(#cg-glow)" />
      <rect x="144.5" y="70" width="2" height="270" rx="1" fill="#bae6fd" />
      <rect x="70" y="330" width="60" height="4" rx="2" fill="#38bdf8" opacity="0.8" />
      <text x="100" y="318" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600" letterSpacing="1.5">CC-CHARGE</text>
    </g>
  ),
  // 觸控顯示 HMI
  c2: (
    <g>
      <rect x="66" y="56" width="68" height="84" rx="5" fill="#020617" stroke="#334155" />
      <rect x="70" y="60" width="60" height="76" rx="3" fill="#0b1b34" />
      <text x="100" y="80" textAnchor="middle" fontSize="7" fill="#7dd3fc">充電中</text>
      <circle cx="100" cy="102" r="15" fill="none" stroke="#1e3a8a" strokeWidth="4" />
      <circle cx="100" cy="102" r="15" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="94" strokeDashoffset="30" transform="rotate(-90 100 102)" />
      <text x="100" y="105" textAnchor="middle" fontSize="8" fill="#e0f2fe" fontWeight="700">68%</text>
      <text x="100" y="129" textAnchor="middle" fontSize="6" fill="#94a3b8">120 kW · 18 分</text>
    </g>
  ),
  // 充電槍與線纜
  c7: (
    <g>
      <path d="M152 168 C 190 180, 192 260, 168 300 S 150 360, 120 372" stroke="#111827" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M152 168 C 190 180, 192 260, 168 300 S 150 360, 120 372" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="146" y="150" width="16" height="44" rx="5" fill="#1f2937" />
      <path d="M150 150 L 166 128 Q170 122 176 126 L 178 130 Q 172 140 164 152 Z" fill="#111827" />
      <circle cx="173" cy="128" r="3" fill="#38bdf8" />
    </g>
  ),
};

// 堆疊順序：先畫的在下面
export const CHARGER_ORDER = ["c8", "c4", "c5", "c6", "c3", "c1", "c2", "c7"];

export function ChargerSvg({ className, only }: { className?: string; only?: string }) {
  const ids = only ? [only] : CHARGER_ORDER;
  return (
    <svg viewBox="0 0 200 400" className={className}>
      {defs}
      {ids.map((id) => <g key={id}>{CHARGER_LAYERS[id]}</g>)}
    </svg>
  );
}
