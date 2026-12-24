/** Khung thẻ dùng chung của dashboard sát hạch. */
export function CardShell({ title, icon: Icon, iconClass = 'text-blue-600 dark:text-blue-400', actions, minHeight = 'min-h-[380px]', children }) {
  return (
    <div className={`flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 sm:px-4 sm:py-3.5 shadow-xs ${minHeight}`}>
      <div className="flex justify-between items-center pb-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0 mb-2.5 gap-2">
        <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 min-w-0"><Icon size={15} className={`shrink-0 ${iconClass}`} aria-hidden /><span className="truncate">{title}</span></h3>
        {actions}
      </div>
      {children}
    </div>
  );
}
