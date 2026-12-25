import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import clsx from "clsx";
import { ChevronsLeft, ChevronsRight, GitBranch, X } from "lucide-react";
import { EXAM_NAV, examPath } from "./examNavigation";
import { Toaster } from "./components/Toast";
import { HeaderTools } from "./components/HeaderTools";
import { fontCss, useFontSize } from "./components/useFontSize";
import { pendingCases, useExamData } from "./data/examStore";
import logo from "./assets/logo-atin.png";

const COLLAPSE_KEY = "aioc.exam.sidebar";
const HEADER_BUTTON = '[data-testid="header-menu-toggle-btn"]';

const SIDEBAR = { wide: 16.86, narrow: 4 };
const CONTENT = { wide: 17.86, narrow: 5 };

function HeaderSplit({ collapsed }) {
  const [button, setButton] = useState(null);
  useLayoutEffect(() => setButton(document.querySelector(HEADER_BUTTON)), []);
  const key = collapsed ? "narrow" : "wide";
  const width = SIDEBAR[key];
  const left = (collapsed ? (width - 2.25) / 2 : width - 3) - 1;
  const gap = CONTENT[key] - (1 + left + 2.25) - 0.75;
  const Icon = collapsed ? ChevronsRight : ChevronsLeft;
  return (
    <>
      <style>{`@media (min-width: 1024px) {
        header:has(> div > ${HEADER_BUTTON}) {
          --side: #ffffff; --side-line: #e2e8f0;
          background-image: linear-gradient(var(--side-line), var(--side-line)), linear-gradient(var(--side), var(--side));
          background-repeat: no-repeat; background-size: 1px 100%, ${width}rem 100%; background-position: calc(${width}rem - 1px) 0, 0 0;
        }
        .dark header:has(> div > ${HEADER_BUTTON}) { --side: #0f1626; --side-line: #1b2740; }
        ${HEADER_BUTTON} { margin-left: ${left}rem; margin-right: ${gap}rem; }
        ${HEADER_BUTTON} > svg:not([data-exam-toggle]) { display: none; }
      }`}</style>
      {button &&
        createPortal(
          <Icon
            size={18}
            className="hidden lg:block"
            data-exam-toggle
            aria-hidden
          />,
          button,
        )}
    </>
  );
}

const Logo = ({ className }) => (
  <img
    src={logo}
    alt="ATIN"
    className={clsx(
      "w-auto dark:rounded-md dark:bg-white dark:px-1.5 dark:py-1",
      className,
    )}
  />
);

const linkCls =
  (collapsed) =>
  ({ isActive }) =>
    clsx(
      "relative flex min-h-[3.14rem] items-center gap-2.5 rounded-lg px-3 py-1.5 no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 motion-reduce:transition-none lg:min-h-[2.57rem] dark:focus-visible:ring-ioc-accent",
      collapsed && "lg:justify-center lg:px-0",
      isActive
        ? "bg-sky-200/70 text-sky-800 dark:bg-ioc-accent-bg dark:text-ioc-accent"
        : "text-slate-700 hover:bg-sky-100 hover:text-slate-900 active:bg-sky-200/50 dark:text-ioc-muted dark:hover:bg-ioc-panel2 dark:hover:text-ioc-text",
    );

export function ExamLayout({ children }) {
  const db = useExamData();
  const badges = { pendingCases: pendingCases(db).length };
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === "1",
  );
  const [font, setFont] = useFontSize();
  const [open, setOpen] = useState(false);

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
        "flex min-h-[calc(100dvh-4.5rem)] min-w-0 flex-col transition-[padding] duration-200 sm:min-h-[calc(100dvh-5rem)] md:min-h-[calc(100dvh-6rem)] motion-reduce:transition-none",
        collapsed ? "lg:!pl-16" : "lg:!pl-[16.86rem]",
      )}
    >
      <style>{fontCss(font)}</style>
      <HeaderSplit collapsed={collapsed} />
      <HeaderTools font={font} onFont={setFont} />
      <Toaster />
      {!collapsed && (
        <div className="pointer-events-none fixed left-0 top-0 z-[151] hidden h-16 items-center pl-4 lg:flex">
          <Logo className="h-[3.14rem]" />
        </div>
      )}
      {open && (
        <div
          className="fixed inset-0 z-[155] bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={clsx(
          "fixed bottom-0 left-0 top-0 z-[156] flex w-[20rem] max-w-[85vw] flex-col border-r border-slate-200 bg-white text-slate-900 transition-[width,transform] duration-200 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text motion-reduce:transition-none",
          "lg:visible lg:top-16 lg:z-[140] lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-[16.86rem]",
          open ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-ioc-border lg:hidden">
          <Logo className="h-11" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng menu"
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-white text-slate-600 transition-colors before:absolute before:-inset-1.5 hover:bg-sky-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted dark:hover:text-ioc-text"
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
                    "select-none px-3 pb-0.5 pt-2 text-2xs font-bold uppercase tracking-widest text-slate-600 dark:text-ioc-muted",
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
                          {({ isActive }) => (
                            <>
                              <it.icon
                                size={18}
                                className={clsx(
                                  "shrink-0",
                                  isActive
                                    ? "text-sky-700 dark:text-ioc-accent"
                                    : "text-slate-500 dark:text-ioc-muted",
                                )}
                                aria-hidden
                              />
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
                                    "ml-auto flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-2xs font-medium tabular-nums text-white",
                                    collapsed &&
                                      "lg:absolute lg:-right-0.5 lg:-top-1",
                                  )}
                                >
                                  {count}
                                </span>
                              )}
                            </>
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

        <div
          className={clsx(
            "border-t border-slate-200 px-3 py-2.5 dark:border-ioc-border",
            hideText,
          )}
        >
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium tabular-nums text-slate-500 select-none dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted">
            <GitBranch size={12} className="shrink-0 opacity-70" aria-hidden />
            <span className="truncate">v2.0.8</span>
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-[1_0_auto] flex-col">{children}</div>
    </div>
  );
}
