// Tab "Cấu hình Cảnh báo" của /system (bản gốc: chunk Alerts — hàm Fl). Sub-tab đồng bộ với ?subtab=.
import { useSearchParams } from 'react-router-dom';
import { FileText, ShieldCheck, SlidersVertical, Volume2 } from 'lucide-react';
import PreferencesPanel from './PreferencesPanel';
import RulesPanel from './RulesPanel';
import LogsPanel from './LogsPanel';
import SpeakerPanel from './SpeakerPanel';

const SUBTABS = [
  { id: 'preferences', label: 'Kênh nhận (Email/Telegram)', icon: SlidersVertical },
  { id: 'rules', label: 'Quy tắc cảnh báo', icon: ShieldCheck },
  { id: 'ip_speaker', label: 'Loa thông báo IP', icon: Volume2 },
  { id: 'logs', label: 'Nhật ký & Thống kê', icon: FileText },
];

export default function AlertsTab() {
  const [sp, setSp] = useSearchParams();
  const raw = sp.get('subtab');
  const active = raw === 'stats' ? 'logs' : SUBTABS.some((t) => t.id === raw) ? raw : 'preferences';
  const go = (id) => {
    const next = new URLSearchParams(sp);
    next.set('subtab', id);
    setSp(next, { replace: true });
  };
  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col gap-4 min-w-0 max-w-full">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-slate-200 dark:border-slate-800 scrollbar-thin">
        {SUBTABS.map((t) => {
          const on = active === t.id;
          return (
            <button key={t.id} type="button" onClick={() => go(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-all duration-150 cursor-pointer select-none ${on ? 'bg-blue-600 text-white shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}>
              <t.icon size={16} className={on ? 'text-white' : 'text-slate-500 dark:text-slate-400'} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      <div className="min-w-0 pt-1">
        {active === 'preferences' && <PreferencesPanel />}
        {active === 'rules' && <RulesPanel />}
        {active === 'ip_speaker' && <SpeakerPanel />}
        {active === 'logs' && <LogsPanel initialView={raw === 'stats' ? 'stats' : 'logs'} />}
      </div>
    </div>
  );
}
