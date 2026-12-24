// Hình minh họa ở khối chào (SVG chép nguyên từ dashboard.html).
export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg className="art" viewBox="0 0 280 170">
        <defs>
          <linearGradient id="aDev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#0369a1" /></linearGradient>
          <linearGradient id="aClk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
          <linearGradient id="aOk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4ade80" /><stop offset="1" stopColor="#0f8540" /></linearGradient>
          <linearGradient id="aBad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fb7185" /><stop offset="1" stopColor="#e11d48" /></linearGradient>
          <filter id="aSh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#0369a1" floodOpacity=".22" /></filter>
        </defs>
        <circle className="bg1" cx="168" cy="90" r="72" /><circle className="bg2" cx="240" cy="36" r="26" />
        <g transform="rotate(8 218 100)" filter="url(#aSh)">
          <rect className="paper" x="182" y="54" width="78" height="92" rx="14" />
          <circle cx="198" cy="76" r="7" fill="#dcfce7" /><rect className="ln" x="210" y="72" width="36" height="4" rx="2" /><rect className="ln2" x="210" y="80" width="24" height="4" rx="2" />
          <circle cx="198" cy="100" r="7" fill="#fef3c7" /><rect className="ln" x="210" y="96" width="36" height="4" rx="2" /><rect className="ln2" x="210" y="104" width="24" height="4" rx="2" />
          <circle cx="198" cy="124" r="7" fill="#e0f2fe" /><rect className="ln" x="210" y="120" width="36" height="4" rx="2" /><rect className="ln2" x="210" y="128" width="24" height="4" rx="2" />
        </g>
        <g className="float">
          <g transform="rotate(-6 142 86)" filter="url(#aSh)">
            <rect x="98" y="20" width="92" height="126" rx="18" fill="url(#aDev)" />
            <rect x="106" y="28" width="76" height="82" rx="12" fill="#fff" fillOpacity=".14" />
            <circle cx="144" cy="60" r="13" fill="none" stroke="#fff" strokeWidth="3" />
            <path d="M122 100c4-12 13-18 22-18s18 6 22 18" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <path d="M114 46v-8h8M166 38h8v8M174 94v8h-8M122 102h-8v-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="114" y="68" width="60" height="3" rx="1.5" fill="#bae6fd" />
            <rect x="118" y="122" width="52" height="8" rx="4" fill="#fff" fillOpacity=".35" />
          </g>
          <g><circle cx="190" cy="26" r="15" fill="url(#aOk)" /><path d="m183 26 5 5 9-9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        </g>
        <g className="float d2" filter="url(#aSh)"><circle cx="94" cy="128" r="24" fill="url(#aClk)" /><circle cx="94" cy="128" r="16" fill="#fff" /><path d="M94 120v8l6 4" stroke="#d97706" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        <path d="M52 46l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#7dd3fc" />
        <path d="M262 128l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fbbf24" />
        <circle cx="70" cy="96" r="3" fill="#bae6fd" /><circle cx="246" cy="86" r="2.5" fill="#fde68a" />
      </svg>
    </div>
  );
}

/** Gradient tô nét icon ở thẻ chỉ số (defs #ig-* của trang gốc). */
export function IconGradients() {
  const G = [
    ['ig-blue', '#0284c7', '#0284c7', '#7dd3fc'],
    ['ig-green', '#16a34a', '#16a34a', '#86efac'],
    ['ig-amber', '#d97706', '#d97706', '#fcd34d'],
    ['ig-slate', '#475569', '#64748b', '#cbd5e1'],
    ['ig-rose', '#e11d48', '#e11d48', '#fda4af'],
  ];
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {G.map(([id, a, b, c]) => (
          <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">
            <stop offset="0" stopColor={a} stopOpacity=".9" /><stop offset=".55" stopColor={b} stopOpacity=".6" /><stop offset="1" stopColor={c} stopOpacity=".22" />
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}
