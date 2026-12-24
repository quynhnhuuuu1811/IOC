// Xem trước tin nhắn cảnh báo (bản gốc: hàm ta trong chunk Alerts).
import { useState } from 'react';
import { Bell, Bot, Eye, Send } from 'lucide-react';
import { assetUrl } from '@/lib/api';
import { SAMPLE_EVENTS, SEVERITY_HEADLINE } from './constants';

const SNAPSHOT = assetUrl('images/samples/ai-bbox-sample.svg');
const pad = (n) => String(n).padStart(2, '0');

export default function MessagePreview({ template = {}, includeSnapshot = true, organizationName = '', telegramEnabled = true, zaloEnabled = true }) {
  const channels = [telegramEnabled && 'telegram', zaloEnabled && 'zalo'].filter(Boolean);
  const [channel, setChannel] = useState(channels[0] || 'web');
  const [idx, setIdx] = useState(0);
  const ch = channels.length === 0 ? 'web' : channels.includes(channel) ? channel : channels[0];
  const ev = SAMPLE_EVENTS[idx] || SAMPLE_EVENTS[0];
  const basic = ev.category === 'basic';
  const org = (template?.company_brand_title || organizationName || '').trim();
  const showSev = template?.show_severity !== false;
  const showTime = template?.show_time !== false;
  const showModule = template?.show_module !== false;
  const showCamera = template?.show_camera !== false;
  const showZone = template?.show_zone !== false;
  const showMsg = template?.show_message !== false;
  const header = (template?.custom_header || '').trim();
  const footer = (template?.custom_footer || '').trim();
  const now = new Date();
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
  const headline = SEVERITY_HEADLINE[ev.severity] || '🔔 [CẢNH BÁO]';
  const label = ch === 'telegram' ? 'Telegram Preview' : ch === 'zalo' ? 'Zalo Chat Preview' : 'Web Preview';
  const row = 'flex items-start gap-1.5 min-w-0';
  const key = 'font-semibold text-slate-500 shrink-0';

  return (
    <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-3.5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400"><Eye size={16} /></div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-1.5"><span>Xem trước Tin nhắn Cảnh báo</span></h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">Mô phỏng tin nhắn hiển thị trên ứng dụng người nhận</p>
          </div>
        </div>
        {channels.length > 1 && (
          <div className="flex items-center p-0.5 bg-slate-200 dark:bg-slate-800 rounded-lg border border-slate-300/60 dark:border-slate-700">
            <button type="button" onClick={() => setChannel('telegram')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${ch === 'telegram' ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
              <Send size={12} className="text-sky-500" /><span>Telegram</span>
            </button>
            <button type="button" onClick={() => setChannel('zalo')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${ch === 'zalo' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
              <Bot size={12} className="text-blue-500" /><span>Zalo Bot</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">Sự kiện mẫu:</span>
        {SAMPLE_EVENTS.map((s, i) => {
          const Icon = s.icon;
          const on = idx === i;
          return (
            <button key={s.id} type="button" onClick={() => setIdx(i)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border transition-all cursor-pointer select-none ${on ? 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)] shadow-2xs' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/60'}`}>
              <Icon size={11} className={on ? 'text-white' : s.iconColor} /><span>{s.module}</span>
            </button>
          );
        })}
      </div>

      <div className="relative min-w-0 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-3 sm:p-4">
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${ch === 'telegram' ? 'bg-sky-500' : ch === 'zalo' ? 'bg-blue-600' : 'bg-emerald-600'}`}>
              {ch === 'telegram' ? <Send size={12} /> : ch === 'zalo' ? <Bot size={12} /> : <Bell size={12} />}
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>{org ? `${org} Bot` : 'Smart VMS Bot'}</span>
                <span className="text-[9px] px-1 py-0.5 rounded bg-blue-500/20 text-blue-600 dark:text-blue-300 font-mono font-normal">bot</span>
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400">Trực tuyến</div>
            </div>
          </div>
          <div className="text-[10px] text-slate-500 font-mono">{label}</div>
        </div>
        <div className="flex flex-col gap-2 max-w-md w-full min-w-0 mx-auto sm:mx-0">
          <div className={`min-w-0 max-w-full overflow-hidden break-words rounded-2xl p-3 sm:p-3.5 shadow-sm border text-xs leading-relaxed transition-all bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${ch === 'telegram' ? 'border-sky-200/60 dark:border-sky-900/40' : 'border-blue-200/60 dark:border-blue-900/40'}`}>
            {includeSnapshot && ev.hasSnapshot !== false && (
              <div className="relative rounded-lg overflow-hidden mb-2.5 border border-slate-200 dark:border-slate-800 group bg-slate-950">
                <img src={SNAPSHOT} alt={`AI BBox Snapshot — ${ev.bboxLabel || ev.id}`} className="w-full h-44 object-cover object-center transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                {ev.bboxLabel && <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600/90 text-[10px] font-mono font-bold text-white shadow-xs">{ev.bboxLabel}</div>}
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[10px] font-mono text-emerald-400 border border-ioc-border">{ev.camera}</div>
              </div>
            )}
            {header && (
              <div className="pb-1 mb-1.5 border-b border-dashed border-slate-200 dark:border-slate-800 text-xs font-bold text-sky-600 dark:text-sky-400 flex items-start gap-1.5 min-w-0">
                <span className="shrink-0">📣</span><span className="min-w-0 break-all break-words">[{header}]</span>
              </div>
            )}
            <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap min-w-0 break-words">
              {ch !== 'zalo' ? (showSev ? <span className="text-amber-600 dark:text-amber-400 shrink-0">{headline}</span> : <span className="shrink-0">🔔</span>) : <span className="shrink-0 select-none">🔴</span>}
              {org && <span className="text-sky-600 dark:text-sky-400 font-extrabold min-w-0 break-all break-words">[{org}]</span>}
              <span className="min-w-0 break-all break-words">{ev.title}</span>
            </div>
            <div className="mt-2 flex flex-col gap-1 text-[11px] text-slate-700 dark:text-slate-300 min-w-0">
              {ch !== 'zalo' && org && (
                <div className={row}><span className={key}>🏢 Doanh nghiệp:</span><span className="font-bold text-slate-900 dark:text-slate-100 min-w-0 break-all break-words">{org}</span></div>
              )}
              {showTime && (
                <div className={row}><span className={key}>🕒 Thời gian phát hiện (Giờ VN):</span><code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-[10px] min-w-0 break-all break-words">{stamp}</code></div>
              )}
              {showModule && !basic && (
                <div className={row}>
                  <span className={key}>{ev.category === 'iot' ? '📡 Cảm biến:' : '🤖 Chức năng AI:'}</span>
                  <code className="px-1 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-mono text-[10px] font-bold min-w-0 break-all break-words">{ev.module}</code>
                </div>
              )}
              {showZone && (
                <div className={row}><span className={key}>📍 Vị trí / Khu vực:</span><span className="font-medium text-slate-800 dark:text-slate-200 min-w-0 break-all break-words">{ev.zone}</span></div>
              )}
              {showCamera && (
                <div className={row}><span className={key}>📹 Camera:</span><span className="font-medium text-slate-800 dark:text-slate-200 min-w-0 break-all break-words">{ev.camera}</span></div>
              )}
              {ch !== 'zalo' && showMsg && (
                <div className="flex items-start gap-1.5 mt-0.5 pt-1 border-t border-dashed border-slate-200 dark:border-slate-800 min-w-0">
                  <span className={key}>📝 Nội dung mô tả chi tiết:</span>
                  <span className="text-slate-800 dark:text-slate-200 leading-normal min-w-0 break-all break-words">{ev.message}</span>
                </div>
              )}
            </div>
            {footer && <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] italic text-slate-500 dark:text-slate-400 min-w-0 break-all break-words">{footer}</div>}
            <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-slate-400 font-mono">
              <span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span>✓✓</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
