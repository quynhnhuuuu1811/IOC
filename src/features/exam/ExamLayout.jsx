import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import clsx from "clsx";
import { X } from "lucide-react";
import { EXAM_NAV, examPath } from "./examNavigation";
import { Toaster } from "./components/Toast";
import { HeaderTools } from "./components/HeaderTools";
import { pendingCases, useExamData } from "./data/examStore";

const COLLAPSE_KEY = "aioc.exam.sidebar";
const HEADER_BUTTON = '[data-testid="header-menu-toggle-btn"]';

// Kiểu mục menu lấy theo Sidebar của AIOC
const linkCls =
  (collapsed) =>
  ({ isActive }) =>
    clsx(
      "relative flex min-h-[36px] items-center gap-2.5 rounded-lg px-3 py-1.5 no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
      collapsed && "lg:justify-center lg:px-0",
      isActive
        ? "border-l-4 border-brand-primary bg-brand-primary/10 font-bold text-brand-primary dark:bg-brand-primary/15 dark:text-ioc-accent"
        : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-ioc-muted dark:hover:bg-ioc-panel2 dark:hover:text-ioc-text",
    );

/** Khung riêng của phân hệ */
export function ExamLayout({ children }) {
  const db = useExamData();
  const badges = { pendingCases: pendingCases(db).length };
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === "1",
  );
  const [open, setOpen] = useState(false); // ngăn kéo trên màn hình nhỏ

  useEffect(() => {
    const onClick = (e) => {
      if (!e.target.closest?.(HEADER_BUTTON)) return;
      e.preventDefault();
      e.stopPropagation();
      if (window.matchMedia("(min-width: 1024px)").matches)
        setCollapsed((c) => !c);
      else setOpen((o) => !o);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const hideText = collapsed && "lg:hidden";

  return (
    <div
      className={clsx(
        "min-w-0 transition-[padding] duration-200 motion-reduce:transition-none",
        collapsed ? "lg:!pl-20" : "lg:!pl-[264px]",
      )}
    >
      <HeaderTools />
      <Toaster />
      {open && (
        <div
          className="fixed inset-0 z-[155] bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={clsx(
          "fixed bottom-0 left-0 top-0 z-[156] flex w-[280px] flex-col border-r border-slate-200 bg-white transition-[width,transform] duration-200 dark:border-ioc-border dark:bg-ioc-panel motion-reduce:transition-none",
          "lg:visible lg:top-16 lg:z-[140] lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-[248px]",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-ioc-border lg:hidden">
          <span className="text-sm font-semibold">Menu sát hạch</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng menu"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-bg-muted"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-2 py-3"
          aria-label="Phân hệ sát hạch"
        >
          <div className="flex flex-col gap-2.5">
            {EXAM_NAV.map((g, i) => (
              <div key={g.group} className="flex flex-col gap-0.5">
                {collapsed && i > 0 && (
                  <div className="mx-3 mb-1.5 hidden border-t border-slate-200 dark:border-ioc-border lg:block" />
                )}
                <div
                  className={clsx(
                    "select-none px-3 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-ioc-dim",
                    hideText,
                  )}
                >
                  {g.group}
                </div>
                <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                  {g.items.map((it) => {
                    const count = it.badge ? badges[it.badge] : 0;
                    return (
                      <li key={it.key}>
                        <NavLink
                          to={examPath(it.key)}
                          title={it.label}
                          aria-label={
                            count
                              ? `${it.label}, ${count} hồ sơ chờ xử lý`
                              : it.label
                          }
                          onClick={() => setOpen(false)}
                          className={linkCls(collapsed)}
                        >
                          <it.icon size={18} className="shrink-0" aria-hidden />
                          <span
                            className={clsx(
                              "truncate text-xs font-semibold",
                              hideText,
                            )}
                          >
                            {it.label}
                          </span>
                          {count > 0 && (
                            <span
                              className={clsx(
                                "ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ioc-badge-crit px-1 text-[10px] font-bold tabular-nums text-white",
                                collapsed &&
                                  "lg:absolute lg:right-1 lg:top-0.5",
                              )}
                            >
                              {count}
                            </span>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      </aside>

      {children}
    </div>
  );
}
