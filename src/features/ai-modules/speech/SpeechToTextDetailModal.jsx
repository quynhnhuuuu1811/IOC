// Chi tiết bản ghi Speech-to-Text (bản gốc: SpeechToTextDetailModal): 4 tab Thông tin, Transcript, Phân tích, Chấm điểm.
import { useState } from 'react';
import clsx from 'clsx';
import { X, FileAudio, Info, MessageSquareText, Sparkles, ClipboardCheck, Volume2 } from 'lucide-react';
import { Pill } from '../components/kit';
import { dDate, dTime } from '../components/history';
import { STATUS_LABEL, statusPill, fmtDuration, SENTIMENT } from './stt';

const TABS = [
  { id: 'info', label: 'Thông tin', icon: Info },
  { id: 'transcript', label: 'Transcript', icon: MessageSquareText },
  { id: 'analysis', label: 'Phân tích', icon: Sparkles },
  { id: 'scoring', label: 'Chấm điểm', icon: ClipboardCheck },
];

const fmtBytes = (b) => {
  const n = Number(b || 0);
  if (!n) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), u.length - 1);
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
};

export default function SpeechToTextDetailModal({ item, onClose }) {
  const [tab, setTab] = useState('info');
  if (!item) return null;

  const segments = item.segments ?? item.transcript_segments ?? [];
  const transcriptText = item.transcript ?? item.transcript_text ?? '';
  const analysis = item.analysis ?? item.ai_analysis ?? {};
  const scores = item.scores ?? item.criteria_scores ?? analysis.scores ?? [];
  const totalScore = item.total_score ?? analysis.total_score;
  const maxScore = item.max_score ?? analysis.max_score ?? 100;
  const sentiment = item.sentiment ?? analysis.sentiment;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-sky-700 dark:text-sky-400"><FileAudio size={18} /></div>
            <div className="min-w-0">
              <h3 className="m-0 truncate text-lg font-bold text-slate-900 dark:text-slate-100">{item.title || item.file_name || item.original_filename || 'Chi tiết audio'}</h3>
              <p className="m-0 text-xs text-slate-500 dark:text-slate-400">{item.staff_name || 'Chưa rõ nhân viên'} · {item.branch_name || 'Chưa rõ cửa hàng'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Pill tone={statusPill(item.status)}>{STATUS_LABEL[item.status] ?? item.status ?? '—'}</Pill>
            <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"><X size={18} /></button>
          </div>
        </div>

        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50/70 px-5 py-2 dark:border-slate-800 dark:bg-slate-900/60">
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setTab(t.id)}
                className={clsx('flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  on ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800')}>
                <t.icon size={14} />{t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'info' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <Volume2 size={18} className="shrink-0 text-brand" />
                <span>Bản mirror không phát tệp âm thanh gốc từ VoiceHub. Thời lượng ghi nhận: <strong className="font-mono">{fmtDuration(item.duration_seconds ?? item.duration)}</strong>.</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  ['Tên file', item.file_name || item.original_filename || '—'],
                  ['Tiêu đề', item.title || '—'],
                  ['Nhân viên', item.staff_name || '—'],
                  ['Cửa hàng / Chi nhánh', item.branch_name || '—'],
                  ['Thời lượng', fmtDuration(item.duration_seconds ?? item.duration)],
                  ['Kích thước', fmtBytes(item.file_size)],
                  ['Ngôn ngữ', item.language_code || 'auto'],
                  ['Thời gian tạo', item.created_at ? `${dDate(item.created_at)} ${dTime(item.created_at)}` : '—'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="text-2xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{k}</div>
                    <div className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'transcript' && (
            segments.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {segments.map((seg, i) => (
                  <div key={i} className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-700 dark:text-sky-400">{seg.speaker || `SPEAKER ${i % 2 + 1}`}</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">{fmtDuration(seg.start)} – {fmtDuration(seg.end)}</span>
                    </div>
                    <p className="m-0 text-sm leading-relaxed text-slate-600 dark:text-slate-100">{seg.text}</p>
                  </div>
                ))}
              </div>
            ) : transcriptText ? (
              <div className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-100">{transcriptText}</div>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có nội dung transcript cho bản ghi này.</div>
            )
          )}

          {tab === 'analysis' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cảm xúc chung</div>
                  <div className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">{SENTIMENT[sentiment] ?? sentiment ?? 'Chưa đánh giá'}</div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tổng điểm chất lượng</div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-700 dark:text-sky-400">{totalScore != null ? `${totalScore} / ${maxScore}` : 'Chưa chấm'}</div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Tóm tắt hội thoại</div>
                <p className="m-0 text-sm leading-relaxed text-slate-600 dark:text-slate-100">{analysis.summary || item.summary || 'Chưa có tóm tắt phân tích AI.'}</p>
              </div>
            </div>
          )}

          {tab === 'scoring' && (
            scores.length > 0 ? (
              <div className="flex flex-col gap-2">
                {scores.map((sc, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{sc.name || sc.criteria_name || `Tiêu chí ${i + 1}`}</div>
                      {sc.note && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sc.note}</div>}
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-sky-700 dark:text-sky-400">{sc.score ?? 0} / {sc.max_score ?? '—'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có bảng điểm chi tiết cho bản ghi này.</div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
