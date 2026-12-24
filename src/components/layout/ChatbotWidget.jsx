// Trợ lý ảo AIOC (clone widget nổi góc dưới phải + khung chat 410×630 của https://aioc-stg.atin.vn/dashboard)
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Clock, PencilLine, X, MessageSquare, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { buildDemoCameras, buildDemoEvents } from '@/features/dashboard/demoMockData';
import { CATEGORY_SHORT, areaHealth, computeMetrics, executiveSummary, normalizeEvent } from '@/features/dashboard/psUtils';
import { EXAM_MODULES, HOURS, SECTORS } from '@/features/dashboard/sectors';
import { readSector } from '@/features/dashboard/sectorChoice';
import { useDemoState } from '@/features/dashboard/demoState';
import { useCameras } from '@/features/dashboard/CameraStatus';
import { buildCenters, countCenters, countStatus, groupRegions } from '@/features/dashboard/exam/centers';

const QUICK_PROMPTS = [
  'Tổng hợp số liệu hoạt động hôm nay?',
  'Thống kê các sự kiện và cảnh báo nhiều nhất',
  'Vẽ biểu đồ xu hướng dữ liệu theo khung giờ',
  'Khu vực nào đang có lưu lượng hoạt động cao nhất?',
  'So sánh số liệu hôm nay với hôm qua',
];

const EXAM_QUICK_PROMPTS = [
  'Tổng hợp tình trạng 12 trung tâm sát hạch hôm nay',
  'Danh sách camera mất kết nối và đang tắt',
  'Vẽ biểu đồ lượng thí sinh qua cổng theo khung giờ',
  'Thống kê chi tiết 3 khu vực sát hạch',
  'Trạng thái 4 mô-đun AI và dung lượng lưu trữ',
];

const EXAM_SECTOR = SECTORS.find((s) => s.id === 'sat-hach');
const EXAM_ONLY = EXAM_SECTOR ? [EXAM_SECTOR] : [];

const DEMO_AREAS = [
  { id: '81', name: 'Giáo dục' },
  { id: '82', name: 'Giao thông' },
  { id: '83', name: 'Chính phủ' },
  { id: '84', name: 'Nhà máy' },
  { id: '85', name: 'Vỉa hè' },
];

/** Biểu tượng robot dễ thương kèm bong bóng chat xanh (khớp nút nổi & avatar bản staging). */
function BotAvatar({ size = 38, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Ăng-ten trái */}
      <line x1="15" y1="36" x2="15" y2="23" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="15" cy="21" r="3.4" fill="#6374a8" stroke="#e2e8f0" strokeWidth="1" />
      {/* Tai hai bên */}
      <rect x="10" y="34" width="7" height="12" rx="3.5" fill="#5b6ca3" />
      <rect x="47" y="34" width="7" height="12" rx="3.5" fill="#5b6ca3" />
      {/* Đầu robot */}
      <rect x="14" y="25" width="36" height="30" rx="15" fill="#6273ab" />
      <path d="M21 26.5c6-1.5 16-1.5 22 0" stroke="#7c8dc4" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      {/* Khuôn mặt trắng */}
      <rect x="19" y="32" width="26" height="17" rx="8.5" fill="#f8fafc" />
      {/* Mắt cười ^ ^ */}
      <path d="M24.2 39.8c0.8-1.9 3.1-1.9 3.9 0" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M35.9 39.8c0.8-1.9 3.1-1.9 3.9 0" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
      {/* Má hồng */}
      <ellipse cx="24" cy="43.4" rx="2.7" ry="1.8" fill="#fda4af" />
      <ellipse cx="40" cy="43.4" rx="2.7" ry="1.8" fill="#fda4af" />
      {/* Miệng cười */}
      <path d="M29 41.2h6c0 2.6-1.3 4.3-3 4.3s-3-1.7-3-4.3Z" fill="#475569" />
      {/* Bong bóng chat xanh nhạt phía trên phải */}
      <path d="M30 8h22a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H41l-5.5 5.2c-.6.5-1.5.1-1.5-.7V28h-4a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5Z" fill="#a5f3fc" />
      <path d="M40 8h12a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H41l-2.5 2.4V8Z" fill="#cffafe" opacity="0.55" />
      {/* 3 dấu chấm trong bong bóng */}
      <circle cx="34.5" cy="18" r="2.3" fill="#64749c" />
      <circle cx="41.5" cy="18" r="2.3" fill="#64749c" />
      <circle cx="48.5" cy="18" r="2.3" fill="#64749c" />
    </svg>
  );
}

/** Tính dữ liệu phân tích trực tiếp để Trợ lý ảo trả lời chính xác theo số liệu dashboard. */
function useLiveSnapshot() {
  return useMemo(() => {
    const now = Date.now();
    const cams = buildDemoCameras(51);
    const lookup = new Map(cams.map((c) => [c.id, { camera: c, areaId: c.area_id, areaName: c.area_name }]));
    const evs = buildDemoEvents(cams, now).map((e, i) => normalizeEvent(e, i, { name: 'Chi nhánh HCM' }, lookup));
    const { metrics } = computeMetrics(evs, 'today');
    const dayEvs = evs.filter((e) => e.timestampMs >= now - 864e5);
    const summary = executiveSummary(metrics, dayEvs, cams, DEMO_AREAS);
    const { hotspots } = areaHealth(DEMO_AREAS, cams, dayEvs);

    const labels = ['02:00', '06:00', '10:00', '14:00', '18:00', '22:00'];
    const hourly = labels.map((label) => ({ label, value: 0 }));
    dayEvs.forEach((e) => {
      const idx = Math.min(5, Math.max(0, Math.floor(new Date(e.timestampMs).getHours() / 4)));
      hourly[idx].value += 1;
    });
    return { cams, metrics, summary, hotspots, hourly };
  }, []);
}

function buildExamReply(question, examSnap) {
  const q = question.toLowerCase();
  const { centers, regions, camCounts, centerCounts, modules, hourly, kpiCur, kpiPrev, tasks } = examSnap;
  const activeMods = modules.filter((m) => m.on);
  const pct = camCounts.total ? Math.round((camCounts.active / camCounts.total) * 100) : 0;

  if (q.includes('biểu đồ') || q.includes('khung giờ') || q.includes('thí sinh') || q.includes('xu hướng')) {
    const peak = hourly.reduce((a, b) => (b.value > a.value ? b : a), hourly[0]);
    const diff = kpiCur - kpiPrev;
    const diffPct = kpiPrev ? Math.round((diff / kpiPrev) * 100) : 0;
    return {
      text: `Lượng **thí sinh qua cổng** hôm nay đạt **${kpiCur} lượt** (hôm qua ${kpiPrev} · ${diff >= 0 ? `+${diffPct}%` : `${diffPct}%`}). Cao điểm vào khung **${peak.label}** với **${peak.value} lượt**:`,
      chart: hourly,
    };
  }

  if (q.includes('mất kết nối') || q.includes('đang tắt') || q.includes('camera') || q.includes('ngoại tuyến')) {
    const discCenters = centers.filter((c) => c.n.disconnected > 0);
    const offCenters = centers.filter((c) => c.n.off > 0);
    const discLines = discCenters.length
      ? discCenters.map((c) => `• **${c.name}** (${c.regionName}): **${c.n.disconnected}/${c.n.total} camera** mất kết nối (> 7 ngày)`).join('\n')
      : '• Không có camera mất kết nối > 7 ngày.';
    const offLines = offCenters.length
      ? offCenters.map((c) => `• **${c.name}**: **${c.n.off} camera** đang tắt (< 7 ngày)`).join('\n')
      : '• Không có camera đang tắt.';
    return {
      text: `Hiện trạng **${camCounts.total} camera** tại 12 trung tâm sát hạch:\n• Hoạt động: **${camCounts.active}** (${pct}%) · Đang tắt: **${camCounts.off}** · Mất kết nối: **${camCounts.disconnected}**\n\n**Mất kết nối (> 7 ngày):**\n${discLines}\n\n**Đang tắt (< 7 ngày):**\n${offLines}`,
    };
  }

  if (q.includes('khu vực') || q.includes('vùng') || q.includes('3 khu vực')) {
    const lines = regions.map((r) => {
      const n = countStatus(r.centers.flatMap((c) => c.cams));
      const cSum = countCenters(r.centers);
      return `• **${r.name}** (${r.centers.length} trung tâm): **${n.active}/${n.total} camera** hoạt động · ${cSum.active} TT hoạt động, ${cSum.resting} đang tắt, ${cSum.disconnected} mất kết nối`;
    }).join('\n');
    return {
      text: `Phân bổ **${centers.length} trung tâm sát hạch** theo **${regions.length} khu vực**:\n${lines}`,
    };
  }

  if (q.includes('mô-đun') || q.includes('module') || q.includes('ai') || q.includes('lưu trữ') || q.includes('ổ đĩa') || q.includes('hệ thống')) {
    const lines = modules.map((m) => `• **${m.name}**: ${m.on ? 'Đang chạy' : 'Tạm dừng'} — ${m.desc}`).join('\n');
    return {
      text: `**Hệ thống AI Giám sát sát hạch** (${activeMods.length}/${modules.length} mô-đun đang hoạt động):\n${lines}\n\n**Hạ tầng lưu trữ & máy chủ:**\n• Ổ đĩa NVR: **5.1 TB / 8.2 TB (62%)** · CPU 34% · RAM 58% · Độ trễ luồng 118 ms`,
    };
  }

  const taskLines = tasks.map((t) => `• **${t.title}** (${t.owner || 'Chưa phân công'})`).join('\n');
  return {
    text: `Tổng quan **Giám sát sát hạch** hôm nay:\n• **Trung tâm sát hạch**: **${centerCounts.total} trung tâm** / 3 khu vực (**${centerCounts.active}** đang hoạt động · **${centerCounts.resting}** đang tắt · **${centerCounts.disconnected}** mất kết nối)\n• **Camera giám sát**: **${camCounts.active}/${camCounts.total}** hoạt động (${pct}%) · ${camCounts.off} đang tắt · ${camCounts.disconnected} mất kết nối\n• **Thí sinh qua cổng**: **${kpiCur} lượt** (hôm qua ${kpiPrev})\n• **Hệ thống AI**: **${activeMods.length}/${modules.length} mô-đun** đang chạy · Lưu trữ **5.1 / 8.2 TB (62%)**\n\n**Cần chú ý:**\n${taskLines}`,
  };
}

function buildBotReply(question, snap, orgName) {
  const q = question.toLowerCase();
  const { summary, metrics, hotspots, hourly } = snap;
  const catRows = Object.entries(metrics)
    .map(([k, v]) => ({ key: k, label: CATEGORY_SHORT[k] || k, ...v }))
    .sort((a, b) => b.current - a.current);

  if (q.includes('biểu đồ') || q.includes('khung giờ') || q.includes('xu hướng')) {
    const peak = hourly.reduce((a, b) => (b.value > a.value ? b : a), hourly[0]);
    return {
      text: `Xu hướng sự kiện AI theo khung giờ trong 24h qua tại **${orgName}** (tổng **${summary.totalEventsCurrent}** sự kiện). Đỉnh điểm rơi vào khung **${peak.label}** với **${peak.value} sự kiện**:`,
      chart: hourly,
    };
  }

  if (q.includes('khu vực') || q.includes('điểm nóng') || q.includes('cao nhất')) {
    const top = hotspots[0];
    const lines = hotspots.map((h, i) => `${i + 1}. **${h.name}**: **${h.totalEvents} vụ** (${h.onlineCameras}/${h.totalCameras} camera · ${h.pendingEvents} chờ xử lý)`).join('\n');
    return {
      text: `Khu vực đang có lưu lượng & sự kiện cao nhất là **${top?.name || 'Giao thông'}** (**${top?.totalEvents || 0} vụ**).\n\nXếp hạng 5 khu vực trong 24h qua:\n${lines}`,
    };
  }

  if (q.includes('so sánh') || q.includes('hôm qua')) {
    const lines = catRows.map((c) => {
      const arrow = c.diff > 0 ? `↗ +${c.percent}%` : c.diff < 0 ? `↘ ${c.percent}%` : '— 0%';
      return `• **${c.label}**: **${c.current}** (hôm qua: ${c.previous} · ${arrow})`;
    }).join('\n');
    return {
      text: `So sánh số liệu 24h qua với kỳ liền trước tại **${orgName}**:\n• Tổng sự kiện AI: **${summary.totalEventsCurrent}** (${summary.totalEventsDiff >= 0 ? `+${summary.totalEventsPercent}%` : `${summary.totalEventsPercent}%`})\n• Cảnh báo ANTT: **${summary.securityAlertsCurrent}** (${summary.securityAlertsDiff >= 0 ? `+${summary.securityAlertsPercent}%` : `${summary.securityAlertsPercent}%`})\n\nChi tiết từng chuyên đề:\n${lines}`,
    };
  }

  if (q.includes('nhiều nhất') || q.includes('cảnh báo') || q.includes('chuyên đề') || q.includes('thống kê')) {
    const lines = catRows.map((c, i) => `${i + 1}. **${c.label}**: **${c.current}** sự kiện (${summary.totalEventsCurrent ? Math.round((c.current / summary.totalEventsCurrent) * 100) : 0}%)`).join('\n');
    return {
      text: `Thống kê các chuyên đề AI nổi bật trong 24h qua tại **${orgName}**:\n${lines}\n\nTrong đó có **${summary.criticalCount}** cảnh báo mức cao / khẩn cấp và **${summary.pendingCount}** vụ đang chờ tiếp nhận xử lý.`,
    };
  }

  if (q.includes('camera') || q.includes('thiết bị') || q.includes('trực tuyến')) {
    return {
      text: `Hạ tầng camera tại **${orgName}** hiện ghi nhận **${summary.onlineCameras}/${summary.totalCameras}** camera đang **trực tuyến (${summary.cameraUptimeRate}%)**, phân bổ đều trên **5 khu vực** (Giao thông 4, Vỉa hè 4, Nhà máy 2, Giáo dục 1, Chính phủ 1).`,
    };
  }

  return {
    text: `Báo cáo nhanh hoạt động 24h qua tại **${orgName}**:\n• **Tổng sự kiện AI**: **${summary.totalEventsCurrent}** (${summary.trafficFlowCurrent} lưu lượng · ${summary.securityAlertsCurrent} cảnh báo ANTT)\n• **Tiến độ xử lý**: **${summary.resolutionRate}%** (Đã xử lý: ${summary.resolvedCount} · Xác minh: ${summary.verifyingCount} · Chờ xử lý: ${summary.pendingCount})\n• **Hạ tầng camera**: **${summary.onlineCameras}/${summary.totalCameras}** trực tuyến (**${summary.cameraUptimeRate}% ổn định**)\n• **Điểm nóng số 1**: **${hotspots[0]?.name || 'Giao thông'}** (${hotspots[0]?.totalEvents || 0} vụ)`,
  };
}

/** Hiển thị văn bản có in đậm **...** và xuống dòng gọn gàng. */
function RichText({ text }) {
  return (
    <div className="space-y-1.5 whitespace-pre-line">
      {String(text || '').split('\n').map((line, i) => (
        <p key={i} className="m-0 leading-[1.6]">
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (
            part.startsWith('**') && part.endsWith('**')
              ? <strong key={j} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>
              : <span key={j}>{part}</span>
          ))}
        </p>
      ))}
    </div>
  );
}

function MiniBarChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="mt-2.5 rounded-xl border border-slate-200/80 dark:border-ioc-border bg-white dark:bg-ioc-panel p-3">
      <div className="flex items-end gap-2 h-[108px] pt-3">
        {data.map((d) => {
          const pct = Math.max(6, Math.round((d.value / max) * 100));
          return (
            <div key={d.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 tabular-nums">{d.value}</span>
              <div className="w-full max-w-[30px] rounded-t-md bg-gradient-to-t from-sky-600 to-sky-400 transition-all" style={{ height: `${pct}%` }} />
              <span className="text-[10px] font-medium text-slate-500 dark:text-ioc-dim tabular-nums">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChatbotWidget() {
  const { user, organizationId } = useAuth();
  const location = useLocation();
  const demoState = useDemoState();
  const examCams = useCameras(demoState, EXAM_ONLY);
  const orgName = user?.organizations?.find((o) => Number(o.id) === Number(organizationId))?.name || 'ATIN_HCM';

  const isExam = useMemo(() => {
    const lv = new URLSearchParams(location.search).get('linhvuc');
    return lv ? lv === 'sat-hach' : readSector() === 'sat-hach';
  }, [location.search]);

  const snap = useLiveSnapshot();
  const examSnap = useMemo(() => {
    if (!EXAM_SECTOR) return null;
    const centers = buildCenters(EXAM_SECTOR.places, examCams, EXAM_SECTOR.regions);
    const regions = groupRegions(EXAM_SECTOR.regions, centers);
    const camCounts = countStatus(centers.flatMap((c) => c.cams));
    const centerCounts = countCenters(centers);
    const mods = demoState[EXAM_SECTOR.id]?.mods || {};
    const modules = EXAM_MODULES.map(([code, name, desc]) => ({ code, name, desc, on: !!mods[code] }));
    // Gộp 12 giờ (06:00–17:00) thành 6 mốc 2 giờ cho mini chart gọn đẹp
    const rawH = EXAM_SECTOR.hourly || [];
    const hourly = [0, 2, 4, 6, 8, 10].map((idx) => ({
      label: HOURS[idx] || `${6 + idx}:00`,
      value: (rawH[idx] || 0) + (rawH[idx + 1] || 0),
    }));
    const kpi = EXAM_SECTOR.kpis?.[0];
    return {
      centers,
      regions,
      camCounts,
      centerCounts,
      modules,
      hourly,
      kpiCur: kpi?.cur ?? 486,
      kpiPrev: kpi?.prev ?? 462,
      tasks: EXAM_SECTOR.tasks || [],
    };
  }, [examCams, demoState]);

  const welcomeMsg = useMemo(() => ({
    id: isExam ? 'welcome-exam' : 'welcome',
    role: 'bot',
    text: isExam
      ? 'Xin chào! Trợ lý ảo hệ thống **Giám sát sát hạch** (12 trung tâm · 3 khu vực · 48 camera) đã sẵn sàng. Bạn muốn xem tình trạng trung tâm, camera ngoại tuyến, lưu lượng thí sinh hay trạng thái 4 mô-đun AI?'
      : `Xin chào! Trợ lý thông minh của **${orgName}** đã sẵn sàng. Bạn muốn kiểm tra báo cáo tổng quan, xu hướng lưu lượng, cảnh báo hệ thống hay vẽ biểu đồ phân tích hôm nay?`,
  }), [isExam, orgName]);

  const activePrompts = isExam ? EXAM_QUICK_PROMPTS : QUICK_PROMPTS;

  const [open, setOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [messages, setMessages] = useState(() => [welcomeMsg]);
  const [sessions, setSessions] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  // Đồng bộ lời chào khi chuyển qua/lại giữa Giám sát sát hạch và lĩnh vực khác
  useEffect(() => {
    setMessages((prev) => (prev.length <= 1 ? [welcomeMsg] : prev));
  }, [welcomeMsg]);

  // Vị trí nút nổi có thể kéo thả (mặc định bottom: 24px, right: 24px)
  const [pos, setPos] = useState(null); // { left, top } khi người dùng kéo
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origLeft: 0, origTop: 0 });
  const btnRef = useRef(null);
  const logRef = useRef(null);
  const taRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, typing, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = { active: true, moved: false, startX: e.clientX, startY: e.clientY, origLeft: rect.left, origTop: rect.top };
    btnRef.current?.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 5) d.moved = true;
    if (d.moved) {
      const left = Math.min(window.innerWidth - 72, Math.max(12, d.origLeft + dx));
      const top = Math.min(window.innerHeight - 72, Math.max(12, d.origTop + dy));
      setPos({ left, top });
    }
  };
  const onPointerUp = (e) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    btnRef.current?.releasePointerCapture?.(e.pointerId);
    if (!d.moved) setOpen(true);
  };

  const send = (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || typing) return;
    setInput('');
    setHistoryOpen(false);
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);
    setTimeout(() => {
      const reply = isExam && examSnap ? buildExamReply(text, examSnap) : buildBotReply(text, snap, orgName);
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, role: 'bot', ...reply }]);
      setTyping(false);
    }, 320);
  };

  const startNewChat = () => {
    if (messages.length > 1) {
      const firstUser = messages.find((m) => m.role === 'user');
      setSessions((prev) => [
        { id: `s-${Date.now()}`, title: firstUser?.text || 'Cuộc trò chuyện trước', at: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), messages },
        ...prev.slice(0, 9),
      ]);
    }
    setMessages([welcomeMsg]);
    setHistoryOpen(false);
    setTyping(false);
    setTimeout(() => taRef.current?.focus(), 40);
  };

  const showChips = messages.length === 1 && !typing;

  // Neo khung chat 410×630 theo vị trí nút nổi (luôn nằm gọn trong màn hình)
  const panelStyle = useMemo(() => {
    if (!pos || typeof window === 'undefined') return { right: 24, bottom: 24 };
    const W = Math.min(410, window.innerWidth - 32);
    const H = Math.min(630, window.innerHeight - 32);
    const left = Math.min(window.innerWidth - W - 16, Math.max(16, pos.left + 60 - W));
    const top = Math.min(window.innerHeight - H - 16, Math.max(16, pos.top + 60 - H));
    return { left, top };
  }, [pos]);

  const ui = (
    <div id="kcn-chat-embed" className="fixed left-0 top-0 w-0 h-0 z-[200000] pointer-events-none">
      {!open ? (
        <button
          ref={btnRef}
          type="button"
          aria-label="Mở trợ lý"
          title="Mở Trợ lý ảo (kéo để di chuyển)"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          style={pos ? { left: pos.left, top: pos.top } : { right: 24, bottom: 24 }}
          className="fixed pointer-events-auto w-[60px] h-[60px] rounded-full grid place-items-center cursor-grab active:cursor-grabbing select-none touch-none border border-[#0284c7]/35 bg-gradient-to-br from-[#0369a1] to-[#38bdf8] shadow-[0_8px_32px_-4px_rgba(2,132,199,.42),0_0_0_4px_rgba(2,132,199,.18)] transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] hover:scale-[1.08] hover:shadow-[0_12px_36px_-4px_rgba(2,132,199,.52),0_0_0_5px_rgba(56,189,248,.28)]"
        >
          <BotAvatar size={42} className="pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,.3)]" />
        </button>
      ) : (
        <section
          role="dialog"
          aria-label="Trợ lý ảo"
          style={panelStyle}
          className="fixed pointer-events-auto w-[min(410px,calc(100vw-2rem))] h-[min(630px,calc(100dvh-2rem))] rounded-[18px] bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border shadow-[0_20px_48px_-10px_rgba(0,0,0,.18),0_0_0_1px_rgba(226,232,240,.9)] dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,.6)] flex flex-col overflow-hidden"
        >
          {/* Header 58px */}
          <header className="h-[58px] px-[15px] bg-white dark:bg-ioc-panel border-b border-slate-200 dark:border-ioc-border flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[9px] border border-slate-300/90 dark:border-ioc-border2 bg-slate-50 dark:bg-ioc-panel2 flex items-center justify-center shrink-0">
                <BotAvatar size={26} />
              </div>
              <h2 className="text-[15px] font-semibold text-slate-900 dark:text-ioc-text m-0 truncate">Trợ lý ảo</h2>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                title="Lịch sử trò chuyện"
                aria-label="Lịch sử trò chuyện"
                onClick={() => setHistoryOpen((v) => !v)}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${historyOpen ? 'bg-sky-50 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent' : 'text-slate-500 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text'}`}
              >
                <Clock size={16} />
              </button>
              <button
                type="button"
                title="Cuộc trò chuyện mới"
                aria-label="Cuộc trò chuyện mới"
                onClick={startNewChat}
                className="p-2 rounded-lg text-slate-500 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text transition-colors cursor-pointer"
              >
                <PencilLine size={16} />
              </button>
              <button
                type="button"
                title="Đóng"
                aria-label="Đóng"
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg text-slate-500 dark:text-ioc-muted hover:bg-slate-100 dark:hover:bg-ioc-panel2 hover:text-slate-900 dark:hover:text-ioc-text transition-colors cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* Ngăn kéo Lịch sử trò chuyện */}
          {historyOpen && (
            <div className="border-b border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel px-3.5 py-2.5 max-h-[210px] overflow-y-auto shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-600 dark:text-ioc-muted uppercase tracking-wide">Lịch sử trò chuyện</span>
                {sessions.length > 0 && (
                  <button type="button" onClick={() => setSessions([])} className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer">
                    <Trash2 size={11} /><span>Xóa tất cả</span>
                  </button>
                )}
              </div>
              {sessions.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-ioc-dim py-3 text-center m-0">Chưa có lịch sử phiên trước đó</p>
              ) : (
                <div className="space-y-1">
                  {sessions.map((s) => (
                    <button key={s.id} type="button" onClick={() => { setMessages(s.messages); setHistoryOpen(false); }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-slate-100 dark:hover:bg-ioc-panel2 transition-colors cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 min-w-0 text-slate-700 dark:text-ioc-text font-medium">
                        <MessageSquare size={12} className="text-sky-600 shrink-0" />
                        <span className="truncate">{s.title}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0">{s.at}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Vùng hội thoại */}
          <div ref={logRef} className="flex-1 overflow-y-auto px-[14px] py-[16px] bg-[#f8fafc] dark:bg-ioc-bg space-y-3.5">
            {messages.map((m) => (
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-2xl rounded-br-md px-3.5 py-2 text-[13.5px] leading-[1.55] text-slate-900 dark:text-ioc-text bg-[#0284c7]/[0.09] border border-[#0284c7]/25 dark:bg-sky-500/15 dark:border-sky-400/30 font-medium">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-[10px]">
                  <div className="w-[28px] h-[28px] rounded-[8px] bg-white dark:bg-ioc-panel border border-slate-300/90 dark:border-ioc-border2 flex items-center justify-center shrink-0 mt-0.5">
                    <BotAvatar size={22} />
                  </div>
                  <div className="min-w-0 flex-1 text-[13.5px] text-slate-900 dark:text-ioc-text">
                    <RichText text={m.text} />
                    {m.chart && <MiniBarChart data={m.chart} />}
                  </div>
                </div>
              )
            ))}

            {showChips && (
              <div className="flex flex-wrap gap-[7px] pl-[38px] pt-1">
                {activePrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="text-left bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border text-slate-600 dark:text-ioc-muted px-3 py-[6px] rounded-[16px] text-[12.5px] leading-snug transition-colors cursor-pointer hover:border-[#0284c7] hover:text-slate-900 dark:hover:text-white hover:bg-[#0284c7]/[0.08]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {typing && (
              <div className="flex items-center gap-[10px]">
                <div className="w-[28px] h-[28px] rounded-[8px] bg-white dark:bg-ioc-panel border border-slate-300/90 dark:border-ioc-border2 flex items-center justify-center shrink-0">
                  <BotAvatar size={22} />
                </div>
                <div className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Footer nhập câu hỏi */}
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="px-[13px] py-[11px] bg-white dark:bg-ioc-panel border-t border-slate-200 dark:border-ioc-border flex items-end gap-2 shrink-0"
          >
            <textarea
              ref={taRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Nhập câu hỏi… (Enter để gửi)"
              className="flex-1 resize-none min-h-[40px] max-h-[112px] bg-[#f8fafc] dark:bg-ioc-panel2 text-slate-900 dark:text-ioc-text placeholder:text-slate-400 dark:placeholder:text-ioc-dim border border-slate-200 dark:border-ioc-border rounded-[10px] px-3 py-[9px] text-[13.5px] leading-[1.4] outline-none focus:border-[#0284c7] focus:shadow-[0_0_0_2px_rgba(2,132,199,.2)]"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="h-[40px] px-4 rounded-[10px] font-semibold text-[13.5px] text-white border border-sky-700/30 bg-gradient-to-br from-[#0369a1] to-[#0284c7] hover:brightness-105 disabled:opacity-55 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
            >
              Gửi
            </button>
          </form>
        </section>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(ui, document.body) : ui;
}
