/* Áp kiểu "thẻ chỉ số" của trang Tổng quan cho các ô số trong app HRM gốc (Bảng công ngày, Thống kê).
   App gốc là bản build React/Tailwind: không sửa bản build, chỉ gắn data-kx lên ô rồi để CSS lo phần còn lại.
   React không đụng tới thuộc tính data-kx nên kiểu được giữ khi app vẽ lại. */
(() => {
  const ICONS = {"clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>","clock-alert":"<path d=\"M12 6v6l4 2\"/><path d=\"M16 21.16a10 10 0 1 1 5-13.516\"/><path d=\"M20 11.5v6\"/><path d=\"M20 21.5h.01\"/>","log-out":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><polyline points=\"16 17 21 12 16 7\"/><line x1=\"21\" x2=\"9\" y1=\"12\" y2=\"12\"/>","timer":"<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>","user-x":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"17\" x2=\"22\" y1=\"8\" y2=\"13\"/><line x1=\"22\" x2=\"17\" y1=\"8\" y2=\"13\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","scan-face":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M8 14s1.5 2 4 2 4-2 4-2\"/><path d=\"M9 9h.01\"/><path d=\"M15 9h.01\"/>","activity":"<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>","user-check":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><polyline points=\"16 11 18 13 22 9\"/>"};
  // tên ô → [tông màu, icon]
  const MAP = {
    'Đúng giờ': ['green', 'clock'], 'Đi muộn': ['amber', 'clock-alert'], 'Về sớm': ['teal', 'log-out'],
    'Ngoài giờ': ['slate', 'timer'], 'Vắng mặt': ['rose', 'user-x'],
    // ô tổng quan không phải trạng thái: không có chấm màu
    'Tổng nhân viên': ['blue', 'users', 1], 'Đã đăng ký khuôn mặt': ['green', 'scan-face', 1], 'Lượt nhận diện trong tháng': ['slate', 'activity', 1],
  };
  const G = { blue: ['#0284c7', '#7dd3fc'], green: ['#16a34a', '#86efac'], amber: ['#d97706', '#fcd34d'], rose: ['#e11d48', '#fda4af'], teal: ['#0d9488', '#5eead4'], slate: ['#475569', '#cbd5e1'] };
  const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  const css = `
  /* Vòng cơ cấu ở trang Thống kê: dùng đúng thông số vòng "Cơ cấu ngày công" trên dashboard */
  [data-kx-stats] .kx-ring-host > :not(.kx-ring){display:none!important}
  .kx-ring{display:grid;grid-template-columns:168px minmax(0,1fr);gap:28px;align-items:center;height:230px;padding:0 14px}
  .kx-ring .rg{position:relative;width:168px;height:168px}
  .kx-ring svg{width:100%;height:100%;display:block;overflow:visible;filter:drop-shadow(0 8px 14px rgba(2,62,108,.10))}
  .kx-ring .inner{fill:none;stroke:#e6ebf2;stroke-width:1}
  .kx-ring .sg{stroke-linejoin:round;stroke-linecap:round;cursor:pointer;transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .15s}
  .kx-ring .sg.on{transform:translate(var(--dx),var(--dy))}
  .kx-ring .gs1{stop-color:color-mix(in srgb,var(--c) 86%,#fff)}
  .kx-ring .gs2{stop-color:var(--c)}
  .kx-ring .dim{opacity:.35}
  .kx-ring .rc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center}
  .kx-ring .rc span{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:#64748b}
  .kx-ring .rc span i{width:7px;height:7px;border-radius:50%}
  .kx-ring .rc b{font-size:27px;line-height:30px;font-weight:700;letter-spacing:-.03em;color:#0f172a;margin:2px 0;font-variant-numeric:tabular-nums}
  .kx-ring .rc small{font-size:11.5px;font-weight:500;color:#64748b;font-variant-numeric:tabular-nums}
  .kx-ring .lh{display:flex;align-items:baseline;gap:8px;margin-top:6px;padding:8px 8px 2px;border-top:1px solid #e6ebf2;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#64748b}
  .kx-ring .lh b{margin-left:auto;font-weight:600;letter-spacing:0;text-transform:none;font-variant-numeric:tabular-nums}
  .kx-ring .lh.first{margin-top:0;padding-top:0;border-top:0}
  .kx-ring ul{list-style:none;margin:0;padding:0}
  .kx-ring li{display:grid;grid-template-columns:9px minmax(0,1fr) auto 44px;gap:10px;align-items:center;padding:5px 8px;border-radius:8px;transition:opacity .15s,background .15s;cursor:default}
  .kx-ring li:hover{background:#f6f8fb}
  .kx-ring li > i{width:9px;height:9px;border-radius:3px}
  .kx-ring li .nm{font-size:13px;line-height:20px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .kx-ring li b{font-size:14px;line-height:20px;font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums}
  .kx-ring li b em{font-style:normal;font-size:11.5px;font-weight:500;color:#64748b;margin-left:3px}
  .kx-ring li .pc{text-align:right;font-size:12px;font-weight:600;color:#64748b;font-variant-numeric:tabular-nums}
  @media (max-width:700px){ .kx-ring{grid-template-columns:1fr;height:auto;justify-items:center} }
  /* Biểu đồ cột kiểu mới: gradient nhạt dần, cột đang rê chuột tô đậm; lưới mảnh; tooltip dạng thẻ */
  main .recharts-bar-rectangle path[fill="#0f8540"]{fill:url(#kxb-green)}
  main .recharts-bar-rectangle:hover path[fill="#0f8540"]{fill:#10b981}
  main .recharts-bar-rectangle path[fill="#f59e0b"]{fill:url(#kxb-amber)}
  main .recharts-bar-rectangle:hover path[fill="#f59e0b"]{fill:#f59e0b}
  main .recharts-bar-rectangle path[fill="#ef4444"]{fill:url(#kxb-teal)}
  main .recharts-bar-rectangle:hover path[fill="#ef4444"]{fill:#0d9488}
  main .recharts-bar-rectangle path[fill="#64748b"]{fill:url(#kxb-rose)}
  main .recharts-bar-rectangle:hover path[fill="#64748b"]{fill:#f43f5e}
  main .recharts-bar-rectangle path[fill="#78716c"]{fill:url(#kxb-slate)}
  main .recharts-bar-rectangle:hover path[fill="#78716c"]{fill:#64748b}
  main .recharts-bar-rectangle path{transition:fill .15s}
  main .recharts-tooltip-cursor{fill:rgba(148,163,184,.08)!important;stroke:none!important}
  main .recharts-cartesian-grid line{stroke:#eef2f7!important;stroke-dasharray:4 4}
  main .recharts-cartesian-axis-line{display:none}
  main .recharts-cartesian-axis-tick-line{display:none}
  main .recharts-cartesian-axis-tick text{fill:#94a3b8!important;font-size:12px}
  main .recharts-xAxis .recharts-cartesian-axis-tick text{fill:#64748b!important;font-weight:500}
  main .recharts-pie-sector path{stroke:#fff;stroke-width:2px;transition:opacity .15s}
  main .recharts-pie:hover .recharts-pie-sector path{opacity:.45}
  main .recharts-pie:hover .recharts-pie-sector:hover path{opacity:1}
  .face-chart-tooltip{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:8px;row-gap:2px;min-width:120px;padding:9px 12px 10px;background:#fff;border-radius:12px;
    box-shadow:0 10px 30px -8px rgba(15,23,42,.28),0 0 0 1px rgba(15,23,42,.06);font-family:inherit}
  .face-chart-tooltip::before{content:"";grid-row:1;width:4px;height:14px;border-radius:3px;background:var(--kt-c,#94a3b8)}
  .face-chart-tooltip-label{grid-row:1;grid-column:2;font-size:12px;font-weight:600;color:#64748b}
  .face-chart-tooltip-value{grid-row:2;grid-column:2;font-size:17px;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .face-chart-tooltip-value::after{content:" người";font-size:12px;font-weight:500;color:#94a3b8}

  /* Biểu đồ của app gốc: dùng đúng màu trạng thái như các ô số (Về sớm teal, Vắng mặt đỏ hồng) */
  main .recharts-pie-sector [fill="#0f8540"],main .recharts-pie-label-text[fill="#0f8540"]{fill:#16a34a}
  main .recharts-pie-label-line[stroke="#0f8540"],main .recharts-pie-sector [stroke="#0f8540"]{stroke:#16a34a}
  main .recharts-pie-sector [fill="#f59e0b"],main .recharts-pie-label-text[fill="#f59e0b"]{fill:#d97706}
  main .recharts-pie-label-line[stroke="#f59e0b"],main .recharts-pie-sector [stroke="#f59e0b"]{stroke:#d97706}
  main .recharts-pie-sector [fill="#ef4444"],main .recharts-pie-label-text[fill="#ef4444"]{fill:#0d9488}
  main .recharts-pie-label-line[stroke="#ef4444"],main .recharts-pie-sector [stroke="#ef4444"]{stroke:#0d9488}
  main .recharts-pie-sector [fill="#64748b"],main .recharts-pie-label-text[fill="#64748b"]{fill:#e11d48}
  main .recharts-pie-label-line[stroke="#64748b"],main .recharts-pie-sector [stroke="#64748b"]{stroke:#e11d48}

  /* Trang Thống kê Smart Face: gọn lại — đầu trang thấp, 8 ô số trên một hàng (Tổng quan | Chấm công hôm nay), biểu đồ thấp hơn, bỏ khoảng trống thừa */
  [data-kx-stats]{display:grid!important;grid-template-columns:1fr 1.32fr;gap:14px 16px;padding-bottom:8px!important}
  [data-kx-stats] > header{grid-column:1/-1;margin:0!important;padding:12px 16px!important;border-radius:14px!important;gap:12px!important}
  [data-kx-stats] > header > div:first-child{width:38px!important;height:38px!important;border-radius:11px!important;box-shadow:none!important}
  [data-kx-stats] > header > div:first-child svg{width:20px;height:20px}
  [data-kx-stats] > header h2{font-size:17px!important;line-height:22px!important}
  [data-kx-stats] > header p{font-size:12.5px!important}
  [data-kx-stats] > section{margin:0!important;padding:0!important;border:0!important;min-width:0}
  [data-kx-stats] > section > h3{display:flex!important;font-size:11.5px!important;font-weight:700!important;text-transform:uppercase;letter-spacing:.05em;color:var(--color-text-muted,#64748b)!important;margin:0 0 8px!important;gap:6px!important}
  [data-kx-stats] > section > h3 svg{width:14px;height:14px}
  [data-kx-stats] > section > .grid{gap:10px!important}
  [data-kx-stats] > section:nth-of-type(1) > .grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}
  [data-kx-stats] > section:nth-of-type(2) > .grid{grid-template-columns:repeat(5,minmax(0,1fr))!important}
  [data-kx-stats] [data-kx]{padding:12px 14px!important;min-height:0!important;border-radius:14px!important}
  [data-kx-stats] [data-kx] > div:not(.kx-ic) > span:first-child,[data-kx-stats] [data-kx] > span:first-of-type{font-size:24px!important;line-height:30px!important;margin-top:2px}
  [data-kx-stats] [data-kx] > div:not(.kx-ic) > span:last-child,[data-kx-stats] [data-kx] > span:nth-of-type(2){font-size:12.5px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 30px)}
  [data-kx-stats] [data-kx] > div.kx-ic{top:10px;right:10px;width:30px!important;height:30px!important}
  [data-kx-stats] [data-kx] .kx-ic svg{width:26px;height:26px}
  [data-kx-stats] > section:nth-of-type(3){grid-column:1/-1}
  [data-kx-stats] > section:nth-of-type(3) > h3{display:none!important}
  [data-kx-stats] > section:nth-of-type(3) > .grid{margin:0!important;gap:14px!important}
  [data-kx-stats] > section:nth-of-type(3) > .grid > div{min-height:0!important;padding:12px 14px!important;border-radius:14px!important}
  [data-kx-stats] > section:nth-of-type(3) > .grid > div > div:first-child{margin-bottom:6px!important;padding-bottom:8px!important}
  [data-kx-stats] > section:nth-of-type(3) .h-\[280px\]{height:230px!important}
  [data-kx-stats] > div:last-child{grid-column:1/-1;margin:0!important;padding:0 4px!important;background:none!important;border:0!important;font-size:12px!important;color:var(--color-text-muted,#94a3b8)!important}
  [data-kx-stats] > div:last-child svg{width:13px;height:13px}
  @media (max-width:1100px){ [data-kx-stats]{grid-template-columns:1fr} [data-kx-stats] > section:nth-of-type(2) > .grid{grid-template-columns:repeat(3,minmax(0,1fr))!important} }

  /* nhóm nút Ngày / Tuần / Tháng / Khoảng thời gian: bỏ thanh cuộn (khung cao cố định + overflow auto) */
  main div.inline-flex.overflow-x-auto.rounded-xl:has(> button){height:auto!important;overflow:visible!important;flex-wrap:wrap;scrollbar-width:none}
  main div.inline-flex.overflow-x-auto.rounded-xl:has(> button)::-webkit-scrollbar{display:none}

  /* lịch chấm công nhân viên */
  [data-kcal] main .grid.grid-cols-7 > [data-kc]{border:1px solid color-mix(in srgb,var(--sc) 30%,transparent)!important;background:color-mix(in srgb,var(--sc) 7%,#fff)!important;padding:8px 10px!important;min-height:96px;box-shadow:none}
  [data-kcal] main .grid.grid-cols-7 > [data-kc]:hover{border-color:color-mix(in srgb,var(--sc) 65%,transparent)!important;box-shadow:0 6px 16px -10px rgba(15,23,42,.35)}
  [data-kcal] main .grid.grid-cols-7 > [data-kc="X"],[data-kcal] main .grid.grid-cols-7 > [data-kc="WO"]{background:#fff!important;border-style:dashed!important;border-color:#e2e8f0!important}
  [data-kcal] main .grid.grid-cols-7 > [data-kc] > :not(.kc-x){display:none!important}
  [data-kcal] .kc-x{display:flex;flex-direction:column;gap:4px;height:100%}
  [data-kcal] .kc-d{font-size:15px;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums;line-height:18px}
  [data-kcal] [data-kc="X"] .kc-d,[data-kcal] [data-kc="WO"] .kc-d{color:#94a3b8;font-weight:600}
  [data-kcal] .kc-l{position:absolute;top:8px;right:8px;display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 7px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;
    color:color-mix(in srgb,var(--sc) 82%,#0f172a);background:color-mix(in srgb,var(--sc) 14%,#fff)}
  [data-kcal] .kc-l i{width:6px;height:6px;border-radius:50%;background:var(--sc)}
  [data-kcal] .kc-t{margin-top:auto;font-size:13px;font-weight:600;color:#334155;font-variant-numeric:tabular-nums;white-space:nowrap}
  [data-kcal] .kc-t > span{display:flex;align-items:baseline;gap:5px;white-space:nowrap}
  [data-kcal] .kc-t em{font-style:normal;font-size:10.5px;font-weight:600;color:#94a3b8;width:28px;flex:none}
  [data-kcal] .kc-t b{font-size:11px;font-weight:700;color:color-mix(in srgb,var(--sc) 88%,#0f172a)}
  [data-kcal] .kc-t .w{margin-top:2px;padding-top:3px;border-top:1px solid color-mix(in srgb,var(--sc) 18%,transparent);font-weight:700;color:#0f172a}
  [data-kcal] .kc-n{margin:auto 0 2px;font-size:12px;font-weight:600;color:color-mix(in srgb,var(--sc) 70%,#475569)}
  [data-kcal] [data-kc="X"] .kc-n,[data-kcal] [data-kc="WO"] .kc-n{color:#94a3b8;font-weight:500}
  @media (max-width:1100px){ [data-kcal] .kc-l{font-size:0;padding:0;width:10px;height:10px;background:none} [data-kcal] .kc-t em{display:none} }
  [data-kcal] aside [data-kc]{position:relative;display:grid!important;grid-template-columns:auto 1fr auto;padding:8px 10px 12px!important}
  [data-kcal] aside [data-kc] > span:first-child{background:color-mix(in srgb,var(--sc) 14%,#fff)!important;color:color-mix(in srgb,var(--sc) 85%,#0f172a)!important;box-shadow:none}
  [data-kcal] aside [data-kc]::before{content:"";position:absolute;left:48px;right:10px;bottom:5px;height:4px;border-radius:4px;background:#f1f5f9}
  [data-kcal] aside [data-kc]::after{content:"";position:absolute;left:48px;bottom:5px;height:4px;border-radius:4px;background:var(--sc);width:calc((100% - 58px) * var(--pct-n, 0));max-width:calc(100% - 58px)}
  [data-kcal] aside [data-kc][data-zero]{opacity:.55}

  [data-kx],[data-kt]{--td:#0369a1;--tc:#0284c7;--tb1:#f0f9ff;--tl:rgba(2,132,199,.16)}
  [data-kx="green"],[data-kt="green"]{--td:#0c7237;--tc:#0f8540;--tb1:#f0fdf4;--tl:rgba(15,133,64,.16)}
  [data-kx="amber"],[data-kt="amber"]{--td:#b45309;--tc:#d97706;--tb1:#fffbeb;--tl:rgba(217,119,6,.18)}
  [data-kx="rose"],[data-kt="rose"]{--td:#be123c;--tc:#e11d48;--tb1:#fff1f2;--tl:rgba(225,29,72,.15)}
  [data-kx="teal"],[data-kt="teal"]{--td:#0f766e;--tc:#0d9488;--tb1:#f0fdfa;--tl:rgba(13,148,136,.15)}
  [data-kx="slate"],[data-kt="slate"]{--td:#475569;--tc:#64748b;--tb1:#f8fafc;--tl:rgba(100,116,139,.18)}
  .dark [data-kx]{--tb1:rgba(148,163,184,.08)}
  [data-kx]{position:relative!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;
    text-align:left!important;gap:0!important;min-height:112px;padding:16px 84px 16px 18px!important;border-radius:16px!important;
    border:1px solid var(--tl)!important;background:linear-gradient(160deg,var(--tb1) 0%,var(--color-bg-card,#fff) 72%)!important;
    box-shadow:0 1px 2px rgba(15,23,42,.04)!important;overflow:hidden}
  [data-kx]::before{display:none!important}
  /* Tông chuyên nghiệp: nền trắng, viền trung tính, icon xám; màu trạng thái chỉ còn ở chấm nhỏ cạnh tên ô */
  [data-kx]{background:linear-gradient(160deg,color-mix(in srgb,var(--tc) 7%,var(--color-bg-card,#fff)) 0%,color-mix(in srgb,var(--tc) 3%,var(--color-bg-card,#fff)) 100%)!important;border-color:color-mix(in srgb,var(--tc) 30%,transparent)!important}
  [data-kx]:hover{border-color:color-mix(in srgb,var(--tc) 55%,transparent)!important;box-shadow:0 12px 24px -18px var(--tc)!important}
  [data-kx].ring-2{border-color:var(--tc)!important;box-shadow:0 0 0 3px var(--tl)!important}
  [data-kx] > span:nth-of-type(2)::before,[data-kx] > div:not(.kx-ic) > span:last-child::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--tc);margin-right:8px;vertical-align:1px}
  [data-kx-nodot] span::before{display:none!important}
  [data-kx]:hover{box-shadow:0 14px 28px -18px var(--tc)!important}
  [data-kx].ring-2{border-color:var(--tc)!important;box-shadow:0 0 0 3px var(--tl),0 12px 24px -18px var(--tc)!important;transform:none!important}
  /* ô ở Bảng công ngày: <số><nhãn> → nhãn lên trên */
  [data-kx] > span:first-of-type{order:2;font-size:30px!important;line-height:36px!important;font-weight:800!important;letter-spacing:-.03em;color:var(--color-text,#0f172a)!important;margin-top:6px}
  [data-kx] > span:nth-of-type(2){order:1;font-size:14px!important;font-weight:600!important;color:var(--color-text-secondary,#475569)!important}
  /* ô ở Thống kê: <icon><cột số + nhãn> */
  [data-kx] > div:not(.kx-ic){display:contents!important}
  [data-kx] > div:not(.kx-ic) > span:first-child{order:2;font-size:30px!important;line-height:36px!important;font-weight:800!important;letter-spacing:-.03em;margin-top:6px}
  [data-kx] > div:not(.kx-ic) > span:last-child{order:1;font-size:14px!important;font-weight:600!important}
  [data-kx] > div.kx-ic{position:absolute!important;top:12px;right:14px;width:60px!important;height:60px!important;background:none!important;border-radius:0!important;display:flex;align-items:center;justify-content:center}
  [data-kx] .kx-ic svg{width:54px;height:54px}
  /* ===== Bảng công ngày: gọn diện tích ===== */
  /* Khung lọc 2 hàng: [tiêu đề | khung thời gian + Xuất Excel + Tải lại] / [4 ô lọc] */
  [data-kx-flt]{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px 16px!important;padding:14px 16px!important}
  [data-kx-flt] > :nth-child(1){grid-column:1;grid-row:1;padding:0!important;border:0!important}
  [data-kx-flt] > :nth-child(3){grid-column:2;grid-row:1;padding:0!important;border:0!important;flex-wrap:nowrap!important;gap:10px!important}
  [data-kx-flt] > :nth-child(3) > div:first-child > label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  [data-kx-flt] > :nth-child(2){grid-column:1 / -1;grid-row:2;padding-top:12px;border-top:1px solid var(--color-border,#e2e8f0)}
  @media (max-width:1100px){ [data-kx-flt]{grid-template-columns:1fr} [data-kx-flt] > :nth-child(3){grid-column:1;grid-row:2;flex-wrap:wrap!important} [data-kx-flt] > :nth-child(2){grid-row:3} }
  /* Hàng tab trạng thái thay cho 5 ô số (Bảng công ngày) */
  [data-kx-grid]{display:block!important}
  [data-kx-grid] > [data-kx]{display:none!important}
  [data-kx-stfld]{display:none!important}
  html[data-kx-ro] main button:has(> svg.lucide-pencil, > svg.lucide-square-pen, > svg.lucide-pen, > svg.lucide-trash-2, > svg.lucide-trash, > svg.lucide-plus, > svg.lucide-upload, > svg.lucide-file-up, > svg.lucide-file-spreadsheet){display:none!important}
  [data-kx-flt] > :nth-child(2):has([data-kx-stfld]){grid-template-columns:repeat(3,minmax(0,1fr))!important}
  .kx-st{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px;background:var(--color-bg-card,#fff);border:1px solid var(--color-border,#e2e8f0);border-radius:14px;box-shadow:0 1px 2px rgba(15,23,42,.04),0 4px 14px -8px rgba(15,23,42,.10)}
  .kx-st button{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:10px;cursor:pointer;
    border:1px solid color-mix(in srgb,var(--tc) 22%,transparent);background:color-mix(in srgb,var(--tc) 5%,var(--color-bg-card,#fff));
    color:var(--color-text-secondary,#475569);font-family:inherit;font-size:14px;font-weight:600;line-height:1;transition:background .15s,border-color .15s,box-shadow .15s}
  .kx-st button:hover{border-color:color-mix(in srgb,var(--tc) 45%,transparent);background:color-mix(in srgb,var(--tc) 9%,var(--color-bg-card,#fff));color:var(--color-text,#0f172a)}
  .kx-st button i{width:8px;height:8px;border-radius:50%;background:var(--tc);flex:none}
  .kx-st button b{font-size:17px;font-weight:800;color:var(--color-text,#0f172a);font-variant-numeric:tabular-nums}
  .kx-st button[aria-selected="true"]{background:color-mix(in srgb,var(--tc) 13%,var(--color-bg-card,#fff));border-color:var(--tc);color:var(--td);box-shadow:0 0 0 3px color-mix(in srgb,var(--tc) 14%,transparent)}
  .kx-st button[aria-selected="true"] b{color:var(--td)}
  .kx-st button[data-kt="all"]{--tc:#0284c7;--td:#0369a1}
  .kx-st button[data-kt="all"] i{display:none}
  .kx-st .sep{width:1px;height:20px;background:var(--color-border,#e2e8f0);margin:0 4px}
  /* Ô số thấp hơn */
  html[data-kx-tab="attendance"] [data-kx]{min-height:0;padding:12px 64px 12px 16px!important}
  html[data-kx-tab="attendance"] [data-kx] > span:first-of-type{font-size:26px!important;line-height:30px!important;margin-top:2px}
  html[data-kx-tab="attendance"] [data-kx] > div.kx-ic{top:50%;transform:translateY(-50%);width:46px!important;height:46px!important}
  html[data-kx-tab="attendance"] [data-kx] .kx-ic svg{width:40px;height:40px}
  /* Bảng: dòng thấp hơn */
  html[data-kx-tab="attendance"] main tbody td{padding-top:8px!important;padding-bottom:8px!important}
  html[data-kx-tab="attendance"] main thead th{padding-top:10px!important;padding-bottom:10px!important;font-size:12px!important}
  `;
  const defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    Object.entries(G).map(([k, [a, b]]) => `<linearGradient id="kx-${k}" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stop-color="${a}" stop-opacity=".9"/><stop offset=".55" stop-color="${a}" stop-opacity=".6"/><stop offset="1" stop-color="${b}" stop-opacity=".22"/></linearGradient>`).join('') +
    '</defs></svg>';
  const gradCss = Object.keys(G).map((k) => `[data-kx="${k}"] .kx-ic svg{stroke:url(#kx-${k})}`).join('');

  function decorate(root) {
    for (const el of root.querySelectorAll('span,div')) {
      if (el.children.length) continue;
      const m = MAP[el.textContent.trim()]; if (!m) continue;
      const card = el.closest('.face-stat-card, [class*="border-l-4"]');
      if (!card || !card.closest('main')) continue;
      if (card.dataset.kx !== m[0]) card.dataset.kx = m[0];
      if (m[2]) card.dataset.kxNodot = '';
      let ic = card.querySelector(':scope > .kx-ic');
      if (!ic) {
        // Thống kê có sẵn ô icon: dùng lại; Bảng công ngày chưa có: thêm mới
        ic = card.querySelector(':scope > div:first-child:has(> svg)');
        if (ic) ic.classList.add('kx-ic'); else { ic = document.createElement('div'); ic.className = 'kx-ic'; card.appendChild(ic); }
      }
      if (ic.dataset.i !== m[1]) { ic.dataset.i = m[1]; ic.innerHTML = svg(m[1]); }
      if (!ic.classList.contains('kx-ic')) ic.classList.add('kx-ic');
    }
  }
  // Thanh điều hướng của bản build không có "Cần xử lý" (trang làm lại): chèn ngay sau "Tổng quan".
  // Link thường (không qua router của app) nên bấm vào sẽ tải trang /can-xu-ly từ server.
  const TRI = "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>";
  function addNav(root) {
    for (const a of root.querySelectorAll('li > a[href="/dashboard"]')) {
      const li = a.parentElement;
      if (li.parentElement.querySelector(':scope > li > a[href="/can-xu-ly"]')) continue;
      const n = li.cloneNode(true), l = n.querySelector('a');
      l.href = '/can-xu-ly'; l.title = 'Cần xử lý'; l.removeAttribute('data-discover');
      const ic = l.querySelector('svg'); if (ic) { ic.setAttribute('class', 'lucide'); ic.innerHTML = TRI; }
      const txt = [...l.querySelectorAll('span')].find((s) => !s.querySelector('svg') && s.textContent.trim() === 'Tổng quan');
      if (txt) txt.textContent = 'Cần xử lý';
      li.after(n);
    }
  }
  // RBAC: menu, tab và nút thao tác theo vai trò (server gắn window.HRM_ROLE; quyền + phạm vi dữ liệu kiểm tra lại ở API).
  const RB = window.HRM_ROLE;
  const ALLOW = RB && new Set([...RB.menu.flatMap((g) => g.items), ...(RB.foot ? [RB.foot] : [])].map((i) => i.href));
  const show = (el, ok) => { const v = ok ? '' : 'none'; if (el.style.display !== v) el.style.display = v; };
  function rbac(root) {
    if (!RB) return;
    const de = document.documentElement;
    if (de.dataset.role !== RB.key) { de.dataset.role = RB.key; if (!RB.can.edit) de.setAttribute('data-kx-ro', ''); }
    for (const a of root.querySelectorAll('aside a[href^="/"]')) show(a.closest('li') || a, ALLOW.has(a.getAttribute('href')));
    // nhóm menu không còn mục nào → ẩn cả tiêu đề nhóm
    for (const ul of root.querySelectorAll('aside ul')) {
      const any = [...ul.children].some((li) => li.style.display !== 'none'); show(ul, any);
      const h = ul.previousElementSibling; if (h && !h.querySelector('a, ul')) show(h, any);
    }
    if (!RB.can.config) for (const b of root.querySelectorAll('main [role="tab"], main nav button, header nav button, header [role="tab"]')) if (b.textContent.trim() === 'Cấu hình chấm công') show(b, false);
    for (const b of root.querySelectorAll('header [role="tab"], header nav button, main [role="tab"]')) if (b.textContent.trim() === 'Duyệt đơn HR') show(b, RB.can.approve);
  }

  // Menu app gốc phải giống menu các trang thiết kế lại: cùng tên mục (theo HRM_ROLE.menu) và có nhóm còn thiếu (vd. "Cá nhân").
  const NIC = { clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'briefcase-business': '<path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.15 18.15 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    'calendar-off': '<path d="M4.2 4.2A2 2 0 0 0 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 1.82-1.18"/><path d="M21 15.5V6a2 2 0 0 0-2-2H9.5"/><path d="M16 2v4"/><path d="M3 10h7"/><path d="M21 10h-5.5"/><path d="m2 2 20 20"/><path d="M8 2v4"/>' };
  function syncNav(root) {
    if (!RB) return;
    const nav = root.querySelector('aside nav'); if (!nav) return;
    const byHref = new Map([...RB.menu.flatMap((g) => g.items), ...(RB.foot ? [RB.foot] : [])].map((i) => [i.href, i]));
    // tên mục theo vai trò
    for (const a of nav.querySelectorAll('a[href^="/"]')) {
      const it = byHref.get(a.getAttribute('href')); if (!it) continue;
      const t = [...a.querySelectorAll('span')].find((x) => !x.querySelector('svg') && x.textContent.trim());
      if (t && t.textContent !== it.label) t.textContent = it.label;
      if (a.title && a.title !== it.label) a.title = it.label;
    }
    // nhóm còn thiếu: dựng từ nhóm đầu tiên làm khuôn
    const tpl = nav.querySelector('ul')?.closest('div'); const tli = tpl?.querySelector('li'); if (!tli) return;
    const here = location.pathname + location.search;
    for (const g of RB.menu) {
      if (g.items.some((i) => nav.querySelector(`a[href="${i.href}"]`))) continue;
      const grp = tpl.cloneNode(false); grp.setAttribute('data-kx-grp', g.h);
      const h = tpl.querySelector(':scope > div')?.cloneNode(true); if (h) { h.style.display = ''; h.textContent = g.h; grp.appendChild(h); }
      const ul = tpl.querySelector('ul').cloneNode(false); ul.style.display = '';
      for (const it of g.items) {
        const li = tli.cloneNode(true); li.style.display = ''; const a = li.querySelector('a');
        a.setAttribute('href', it.href); a.title = it.label; a.removeAttribute('data-discover'); a.removeAttribute('aria-current');
        const t = [...a.querySelectorAll('span')].find((x) => !x.querySelector('svg') && x.textContent.trim()); if (t) t.textContent = it.label;
        const ic = a.querySelector('svg'); if (ic && NIC[it.icon]) { ic.setAttribute('class', 'lucide'); ic.innerHTML = NIC[it.icon]; }
        if (here === it.href) a.setAttribute('aria-current', 'page');
        ul.appendChild(li);
      }
      grp.appendChild(ul); tpl.parentElement.appendChild(grp);
    }
  }
  // Gắn mốc cho trang đang xem + khung lọc; mặc định 20 dòng/trang ở bảng công (bản gốc 8 dòng, phải cuộn và lật trang nhiều).
  const setSel = (el, v) => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('change', { bubbles: true })); };
  function layout(root) {
    const tab = new URLSearchParams(location.search).get('tab') || '';
    if (document.documentElement.dataset.kxTab !== tab) document.documentElement.dataset.kxTab = tab;
    for (const h of root.querySelectorAll('main h2')) {
      if (h.textContent.trim() !== 'Bảng công ngày') continue;
      const card = h.closest('.rounded-xl'); if (card && card.children.length === 3 && !card.hasAttribute('data-kx-flt')) card.setAttribute('data-kx-flt', '');
    }
    if (tab === 'attendance') for (const sel of root.querySelectorAll('main select')) {
      const opts = [...sel.options].map((o) => o.value).join('/');
      if (/^\d+\/10\/20\/50\/100$/.test(opts) && !sel.dataset.kxSet) { sel.dataset.kxSet = '1'; if (+sel.value < 20) setSel(sel, '20'); }
    }
  }
  // Tổng theo trạng thái lấy từ chính phản hồi /attendance/summary của app (để có số Nghỉ phép, Tất cả).
  let SUM = null;
  // Bản gốc chỉ hỏi tổng của ngày (kể cả khi xem Tuần / Tháng). Hàng tab hỏi lại tổng theo đúng kỳ + bộ lọc của bảng đang hiện.
  let lastQ = '';
  const grab = (url) => {
    const u = new URL(url, location.href);
    if (!/\/smart-face\/attendance$/.test(u.pathname)) return;
    for (const k of ['status', 'page', 'page_size', 'limit', 'offset', 'skip']) u.searchParams.delete(k);
    const q = u.searchParams.toString(); if (q === lastQ) return; lastQ = q;
    F('/api/v1/smart-face/attendance/summary?' + q, { credentials: 'same-origin' }).then((r) => r.json()).then((j) => { if (q === lastQ) { SUM = j.data || j; statusTabs(document.body); } }).catch(() => {});
  };
  const XO = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { try { grab(String(u)); } catch (e) {} return XO.apply(this, arguments); };
  const F = window.fetch.bind(window); window.fetch = function (i) { try { grab(typeof i === 'string' ? i : i.url); } catch (e) {} return F.apply(null, arguments); };

  const ST = [['all', 'Tất cả', 'all'], ['ontime', 'Đúng giờ', 'green'], ['late', 'Đi muộn', 'amber'], ['early', 'Về sớm', 'teal'], ['off_hours', 'Ngoài giờ', 'slate'], ['absent', 'Vắng mặt', 'rose'], ['leave', 'Nghỉ phép', 'blue'], ['off', 'Nghỉ tuần', 'slate'], ['holiday', 'Ngày lễ', 'slate']];
  function statusTabs(root) {
    const sel = [...root.querySelectorAll('main select')].find((x) => [...x.options].some((o) => o.value === 'off_hours'));
    const cards = [...root.querySelectorAll('main [data-kx]')].filter((c) => c.closest('[class*="grid-cols-5"]'));
    if (document.documentElement.dataset.kxTab !== 'attendance' || !sel || cards.length < 5) return;
    const grid = cards[0].parentElement; grid.setAttribute('data-kx-grid', '');
    const fld = sel.closest('.flex.flex-col.min-w-0'); if (fld) fld.setAttribute('data-kx-stfld', '');
    const num = (l) => { const c = cards.find((x) => x.innerText.includes(l)); return c ? c.querySelector('span')?.textContent.trim() : ''; };
    const n = { ontime: num('Đúng giờ'), late: num('Đi muộn'), early: num('Về sớm'), off_hours: num('Ngoài giờ'), absent: num('Vắng mặt') };
    if (SUM) Object.assign(n, { ontime: SUM.ontime, late: (SUM.late ?? 0) + (SUM.late_and_early ?? 0), early: SUM.early, off_hours: SUM.off_hours, absent: SUM.absent,
      leave: SUM.leave, off: SUM.weekoff || 0, holiday: SUM.holiday || 0,
      all: (SUM.present ?? 0) + (SUM.absent ?? 0) + (SUM.leave ?? 0) + (SUM.business_trip ?? 0) + (SUM.weekoff || 0) + (SUM.holiday || 0) });
    let bar = grid.querySelector(':scope > .kx-st');
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'kx-st'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Lọc theo trạng thái');
      bar.addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) setSel(sel.isConnected ? sel : document.querySelector('main select:has(option[value="off_hours"])'), b.dataset.v); });
      grid.appendChild(bar);
    }
    const html = ST.filter(([v]) => !['off', 'holiday'].includes(v) || +n[v] > 0 || sel.value === v).map(([v, l, t], i) => `${i === 1 ? '<span class="sep"></span>' : ''}<button type="button" role="tab" data-v="${v}" data-kt="${t}" aria-selected="${sel.value === v}"><i></i>${l}${n[v] !== undefined && n[v] !== '' ? ` <b>${n[v]}</b>` : ''}</button>`).join('');
    if (bar.dataset.h !== html) { bar.dataset.h = html; bar.innerHTML = html; }
  }

  /* Modal "Xem lịch chấm công" của một nhân viên: tô màu ô theo trạng thái, hiện nhãn trạng thái, giờ vào/ra, số phút muộn/sớm, tổng giờ.
     Đọc số liệu từ các span React đã vẽ (ẩn chúng đi), vẽ phần hiển thị vào một span riêng .kc-x gắn cuối ô. */
  const KC = { P: ['Đúng giờ', '#16a34a'], L: ['Đi muộn', '#d97706'], E: ['Về sớm', '#0d9488'], B: ['Muộn & sớm', '#ea580c'], O: ['Ngoài giờ', '#64748b'],
    A: ['Vắng mặt', '#e11d48'], W: ['Nghỉ tuần', '#94a3b8'], N: ['Nghỉ phép', '#8b5cf6'], H: ['Ngày lễ', '#64748b'], T: ['Công tác', '#0284c7'] };
  const SHIFT = ['08:00', '17:00'];
  const mn = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  function calModal(root) {
    const dlg = [...root.querySelectorAll('.modal-dialog-smooth')].find((d) => /Thống kê Smart Face/i.test(d.querySelector('aside h4')?.textContent || ''));
    if (!dlg) return;
    dlg.setAttribute('data-kcal', '');
    // cột thống kê: thanh tỉ lệ theo số ngày
    const rows = [...dlg.querySelectorAll('aside .flex-1 > div')].filter((r) => r.children.length === 3);
    const cnt = rows.map((r) => +r.children[2].textContent || 0), tot = cnt.reduce((a, b) => a + b, 0) || 1;
    rows.forEach((r, i) => { const k = r.children[0].textContent.trim(); r.setAttribute('data-kc', k); r.style.setProperty('--sc', (KC[k] || ['', '#94a3b8'])[1]);
      const pct = String(Math.round(cnt[i] / tot * 100) / 100); if (r.style.getPropertyValue('--pct-n') !== pct) r.style.setProperty('--pct-n', pct); r.toggleAttribute('data-zero', !cnt[i]); });
    // ô ngày
    const grid = dlg.querySelector('main .grid.grid-cols-7'); if (!grid) return;
    [...grid.children].slice(7).forEach((c) => {
      const badge = c.querySelector('span.absolute.bottom-1\\.5'), day = c.querySelector(':scope > span.absolute')?.textContent.trim();
      if (!day) return;
      let k = badge?.textContent.trim() || '', html;
      const body = c.querySelector(':scope > div.flex-col');
      if (body && KC[k]) {
        const [h, i, o] = [...body.children].map((x) => x.textContent.replace(/[^\d:]/g, ''));
        const cin = /\d/.test(i) ? i.slice(0, 5) : '', cout = /\d/.test(o) ? o.slice(0, 5) : '';
        html = `<span class="kc-d">${day}</span><span class="kc-l"><i></i>${KC[k][0]}</span>` + (cin || cout
          ? `<span class="kc-t">${cin || '--:--'} – ${cout || '--:--'}</span>`
          : `<span class="kc-n">${k === 'A' ? 'Không chấm công' : k === 'W' ? 'Ngày nghỉ' : ''}</span>`);
      } else { k = /WO/.test(c.textContent) ? 'WO' : 'X'; html = `<span class="kc-d">${day}</span>${k === 'WO' ? '<span class="kc-n">Nghỉ tuần</span>' : ''}`; }
      c.setAttribute('data-kc', k); c.style.setProperty('--sc', (KC[k] || ['', '#cbd5e1'])[1]);
      let x = c.querySelector(':scope > .kc-x'); if (!x) { x = document.createElement('span'); x.className = 'kc-x'; c.appendChild(x); }
      if (x.dataset.h !== html) { x.dataset.h = html; x.innerHTML = html; }
    });
  }

  function statsPage(root) {
    const h = [...root.querySelectorAll('main h2')].find((x) => x.textContent.trim() === 'Thống kê Smart Face');
    const page = h?.closest('header')?.parentElement; if (page && !page.hasAttribute('data-kx-stats')) page.setAttribute('data-kx-stats', '');
  }

  // gradient cho cột biểu đồ + màu vạch của tooltip theo trạng thái
  const TIPC = { 'Đúng giờ': '#10b981', 'Đi muộn': '#f59e0b', 'Về sớm': '#0d9488', 'Ngoài giờ': '#64748b', 'Vắng mặt': '#f43f5e' };
  function charts(root) {
    if (!document.getElementById('kxBarDefs') && root.querySelector('.recharts-bar-rectangle')) {
      const g = { green: '#10b981', amber: '#f59e0b', teal: '#0d9488', rose: '#f43f5e', slate: '#64748b' };
      document.body.insertAdjacentHTML('beforeend', `<svg id="kxBarDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(g).map(([n, c]) => `<linearGradient id="kxb-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity=".12"/></linearGradient>`).join('')}</defs></svg>`);
    }
    for (const t of root.querySelectorAll('.face-chart-tooltip')) {
      const c = TIPC[t.querySelector('.face-chart-tooltip-label')?.textContent.trim()] || '#94a3b8';
      if (t.style.getPropertyValue('--kt-c') !== c) t.style.setProperty('--kt-c', c);
    }
  }

  // Vòng cơ cấu (giống dashboard) thay cho biểu đồ tròn của app gốc ở trang Thống kê. Số lấy từ các ô "Chấm công hôm nay".
  const RG = { cx: 100, cy: 100, ro: 94, ri: 71, cr: 4, gap: 3.5 }; // giống RING của dashboard
  function sector(a0, a1) {
    const { cx, cy, ro, ri, cr, gap } = RG, o = ro - cr, i = ri + cr, P = (r, t) => `${(cx + r * Math.sin(t)).toFixed(2)} ${(cy - r * Math.cos(t)).toFixed(2)}`;
    if (a1 - a0 <= 1e-6) return '';
    if (a1 - a0 >= 2 * Math.PI - 1e-6) return `M${P(o, 0)}A${o} ${o} 0 1 1 ${P(o, Math.PI)}A${o} ${o} 0 1 1 ${P(o, 0)}ZM${P(i, 0)}A${i} ${i} 0 1 0 ${P(i, Math.PI)}A${i} ${i} 0 1 0 ${P(i, 0)}Z`;
    const io = (gap / 2 + cr) / o, ii = (gap / 2 + cr) / i, o0 = a0 + io, o1 = a1 - io, i0 = a0 + ii, i1 = a1 - ii;
    if (o1 <= o0 || i1 <= i0) { const m = (a0 + a1) / 2; return `M${P(o, m)}L${P(i, m)}`; }
    return `M${P(o, o0)}A${o} ${o} 0 ${o1 - o0 > Math.PI ? 1 : 0} 1 ${P(o, o1)}L${P(i, i1)}A${i} ${i} 0 ${i1 - i0 > Math.PI ? 1 : 0} 0 ${P(i, i0)}Z`;
  }
  const RGS = [['ontime', 'Đúng giờ', '#10b981'], ['late', 'Đi muộn', '#f59e0b'], ['early', 'Về sớm', '#0d9488'], ['off', 'Ngoài giờ', '#64748b'], ['absent', 'Vắng mặt', '#f43f5e']];
  const vn = (x, d = 1) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  function statsRing(root) {
    const page = root.querySelector('[data-kx-stats]'); if (!page) return;
    const card = [...page.querySelectorAll('section .grid > div')].find((c) => /Phân bố trạng thái/.test(c.textContent));
    const host = card?.querySelector('.h-\\[280px\\]'); if (!host) return;
    const cards = [...page.querySelectorAll('section:nth-of-type(2) [data-kx]')];
    const num = (l) => { const c = cards.find((x) => x.textContent.includes(l)); return +(c?.textContent.match(/\d+/g)?.pop() ?? 0); };
    const G = RGS.map(([k, l, c]) => ({ k, l, c, n: num(l) })), tot = G.reduce((a, b) => a + b.n, 0); if (!tot) return;
    const sig = G.map((d) => d.n).join(',');
    host.classList.add('kx-ring-host');
    let w = host.querySelector(':scope > .kx-ring');
    if (w && w.dataset.sig === sig) return;
    if (!w) { w = document.createElement('div'); w.className = 'kx-ring'; host.appendChild(w); }
    w.dataset.sig = sig;
    const pres = tot - G[4].n, u = 'lượt';
    // Phần nhỏ được nới tối thiểu để vẫn thấy (lấy bớt từ phần lớn nhất), như dashboard
    const on = G.filter((g) => g.n > 0), TAU = 2 * Math.PI, rMid = (RG.ro + RG.ri) / 2, minA = (2 * RG.cr + RG.gap + 3) / rMid;
    const sl = on.map((g) => on.length > 1 ? Math.max(g.n / tot * TAU, minA) : TAU);
    const big = sl.indexOf(Math.max(...sl)); sl[big] -= sl.reduce((a, b) => a + b, 0) - TAU;
    let a = 0; const seg = {};
    for (const g of G) { const i = on.indexOf(g); seg[g.k] = i < 0 ? [a, a] : [a, a += sl[i]]; }
    const pc = (n) => vn(n / tot * 100) + '%';
    const li = (g) => `<li data-g="${g.k}"><i style="background:${g.c}"></i><span class="nm">${g.l}</span><b>${g.n}<em>${u}</em></b><span class="pc">${pc(g.n)}</span></li>`;
    w.innerHTML = `<div class="rg"><svg viewBox="0 0 200 200" role="img" aria-label="${on.map((g) => `${g.l} ${g.n} (${pc(g.n)})`).join(', ')}"><defs>${G.map((g) => `<linearGradient id="kxr-${g.k}" gradientUnits="userSpaceOnUse" x1="30" y1="10" x2="170" y2="190" style="--c:${g.c}"><stop offset="0" class="gs1"/><stop offset="1" class="gs2"/></linearGradient>`).join('')}</defs>
      <circle class="inner" cx="100" cy="100" r="${RG.ri - 9}"/>
      ${G.map((g) => { const [a0, a1] = seg[g.k], m = (a0 + a1) / 2; return `<path class="sg" data-g="${g.k}" d="${sector(a0, a1)}" fill="url(#kxr-${g.k})" stroke="url(#kxr-${g.k})" stroke-width="${2 * RG.cr}" style="--dx:${(Math.sin(m) * 4).toFixed(2)}px;--dy:${(-Math.cos(m) * 4).toFixed(2)}px"/>`; }).join('')}
      </svg><div class="rc"><span></span><b></b><small></small></div></div>
      <div><div class="lh first"><span>Có mặt</span><b>${pres} ${u} · ${pc(pres)}</b></div><ul>${G.slice(0, 4).map(li).join('')}</ul>
      <div class="lh"><span>Không có mặt</span><b>${G[4].n} ${u} · ${pc(G[4].n)}</b></div><ul>${li(G[4])}</ul></div>`;
    const set = (k) => {
      const g = G.find((x) => x.k === k && x.n);
      w.querySelector('.rc span').innerHTML = g ? `<i style="background:${g.c}"></i>${g.l}` : 'Có mặt';
      w.querySelector('.rc b').textContent = pc(g ? g.n : pres);
      w.querySelector('.rc small').textContent = `${g ? g.n : pres}/${tot} ${u}`;
      w.querySelectorAll('[data-g]').forEach((el) => { el.classList.toggle('dim', !!g && el.dataset.g !== k); el.classList.toggle('on', !!g && el.dataset.g === k); });
    };
    w.onmouseover = (e) => set(e.target.closest('[data-g]')?.dataset.g);
    w.onmouseleave = () => set(null);
    set(null);
  }
  function boot() {
    const st = document.createElement('style'); st.textContent = css + gradCss; document.head.appendChild(st);
    document.body.insertAdjacentHTML('afterbegin', defs);
    let q = 0; const run = () => { q = 0; decorate(document.body); addNav(document.body); rbac(document.body); syncNav(document.body); layout(document.body); statusTabs(document.body); calModal(document.body); statsPage(document.body); charts(document.body); statsRing(document.body); };
    new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    run();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
