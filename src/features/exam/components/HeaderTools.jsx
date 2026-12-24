import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  Bell,
  BellOff,
  ChevronDown,
  ClipboardCheck,
  CloudSun,
  LogOut,
  Monitor,
  Moon,
  Sun,
  UserX,
  VideoOff,
} from "lucide-react";
import clsx from "clsx";
import { useApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { examPath } from "../examNavigation";
import { pendingCases, readNotices, useExamData } from "../data/examStore";
import { FOCUS } from "./parts";
import { DEFAULT_FONT, FONT_SIZES } from "./useFontSize";

/** font, onFont: cỡ chữ đang dùng và hàm đổi, lấy từ useFontSize */
export function HeaderTools({ font, onFont }) {
  const [host, setHost] = useState(null);
  useLayoutEffect(() => {
    const original = document
      .querySelector('[data-testid="user-menu-btn"]')
      ?.closest("header > div");
    if (!original) return undefined; // header đổi cấu trúc thì giữ nguyên cụm gốc
    const box = document.createElement("div");
    box.className = "flex shrink-0 items-center gap-1.5";
    original.style.display = "none";
    original.after(box);
    setHost(box);
    return () => {
      box.remove();
      original.style.display = "";
    };
  }, []);
  return (
    host &&
    createPortal(
      <>
        <Weather />
        <Notifications />
        <Account font={font} onFont={onFont} />
      </>,
      host,
    )
  );
}

/** Nút mở bảng thả xuống đồng bộ style .ioc-hbtn của AIOC */
function Popover({ label, button, className, panelClass, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button").focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={clsx(
          FOCUS,
          "ioc-hbtn relative h-9",
          open && "!border-brand text-brand dark:!border-ioc-accent dark:text-ioc-accent",
          className,
        )}
      >
        {button(open)}
      </button>
      {open && (
        <div
          className={clsx(
            "absolute right-0 top-[calc(100%+6px)] z-[160] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-ioc-border dark:bg-ioc-panel",
            panelClass,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/* ---------- Thời tiết ---------- */

// Cùng tham số với header chung để dùng lại dữ liệu đã tải
const WEATHER = {
  lat: 20.91,
  lon: 106.7,
  organization_id: 112,
  location_name: "Chi nhánh HCM",
  short_name: "Chi nhánh HCM",
};

function Weather() {
  const { data } = useApi("/weather/current", WEATHER, {
    staleTime: 10 * 60e3,
  });
  if (!data) return null;
  const loc = data.shortName ?? data.locationName;
  return (
    <div className="mr-0.5 flex shrink-0 items-center gap-1.5 border-r border-slate-200 pr-2 dark:border-ioc-border sm:pr-2.5">
      <div
        className="ioc-hbtn h-9 shrink-0 cursor-default items-center gap-1.5 px-2 sm:gap-2 sm:px-3"
        title={`Thời tiết ${data.locationName}: ${data.temp}°C`}
      >
        <CloudSun size={16} className="shrink-0 text-amber-500" aria-hidden />
        <span className="inline text-xs font-bold tabular-nums sm:hidden">
          {Math.round(data.temp)}°
        </span>
        <span className="hidden text-xs font-bold tabular-nums sm:inline">
          {data.temp}°C · {loc}
        </span>
      </div>
    </div>
  );
}

/* ---------- Thông báo ---------- */

/** Thông báo mẫu, lấy số từ dữ liệu của phân hệ nên khớp với các màn */
function noticesOf(db) {
  const camera = db.cameras.find((c) => c.status === "offline" && c.areaId);
  const area = db.areas.find((a) => a.id === camera?.areaId);
  const center = db.centers.find((c) => c.id === area?.centerId);
  const cases = pendingCases(db).length;
  const noPhoto = db.candidates.filter((c) => !c.photo).length;
  return [
    cases > 0 && {
      id: `case-${cases}`,
      icon: ClipboardCheck,
      tone: "bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
      title: `${cases} hồ sơ chờ hậu kiểm`,
      text: "Ảnh nhận diện cần cán bộ xem lại",
      time: "5 phút trước",
      to: "hau-kiem",
    },
    area && {
      id: `camera-${camera.id}`,
      icon: VideoOff,
      tone: "bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
      title: `${camera.id} mất kết nối`,
      text: `${area.name}, ${center.name}`,
      time: "18 phút trước",
      to: "thiet-bi-camera",
      focus: { query: camera.id },
    },
    noPhoto > 0 && {
      id: `photo-${noPhoto}`,
      icon: UserX,
      tone: "bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
      title: `${noPhoto} thí sinh chưa có ảnh nhận diện`,
      text: "Cần quét CCCD và chụp ảnh trước khi thi",
      time: "1 giờ trước",
      to: "thi-sinh",
      focus: { status: "all", photo: "chua" },
    },
  ].filter(Boolean);
}

function Notifications() {
  const db = useExamData();
  const list = noticesOf(db);
  const seen = db.seenNotices ?? [];
  const unread = list.filter((n) => !seen.includes(n.id));
  return (
    <Popover
      label={
        unread.length ? `Thông báo, ${unread.length} chưa đọc` : "Thông báo"
      }
      className="w-9 justify-center !p-0"
      panelClass="w-[min(360px,calc(100vw-24px))] max-sm:fixed max-sm:!right-3 max-sm:!top-[62px]"
      button={() => (
        <>
          <Bell size={18} className="shrink-0" aria-hidden />
          {unread.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-[1.21rem] min-w-[1.21rem] items-center justify-center rounded-full bg-ioc-badge-crit px-1 text-[11px] font-bold leading-none tabular-nums text-white shadow-xs">
              {unread.length}
            </span>
          )}
        </>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">Thông báo</h2>
            {unread.length > 0 && (
              <button
                type="button"
                onClick={() => readNotices(list.map((n) => n.id))}
                className={clsx(
                  FOCUS,
                  "rounded-md text-[13px] font-semibold text-brand-primary hover:underline dark:text-ioc-accent",
                )}
              >
                Đánh dấu đã đọc
              </button>
            )}
          </div>
          {!list.length && (
            <p className="flex flex-col items-center gap-2 px-4 py-8 text-[14px] text-ink-soft">
              <BellOff size={22} aria-hidden />
              Không có thông báo nào.
            </p>
          )}
          <ul className="divide-y divide-line">
            {list.map((n) => {
              const isNew = unread.includes(n);
              return (
                <li key={n.id}>
                  <Link
                    to={examPath(n.to)}
                    state={n.focus && { focus: n.focus }}
                    onClick={() => {
                      readNotices([n.id]);
                      close();
                    }}
                    className="flex items-start gap-3 px-4 py-3.5 no-underline transition-colors hover:bg-bg-muted focus-visible:bg-bg-muted focus-visible:outline-none"
                  >
                    <span
                      className={clsx(
                        "grid h-10 w-10 shrink-0 place-items-center rounded-full",
                        n.tone,
                      )}
                    >
                      <n.icon size={19} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={clsx(
                          "block text-[14px] leading-snug text-ink",
                          isNew ? "font-semibold" : "font-medium",
                        )}
                      >
                        {n.title}
                      </span>
                      <span className="mt-0.5 block text-xs font-medium text-ink-soft">
                        {n.text}
                      </span>
                      <span className="mt-1 block text-xs font-medium text-ink-soft">
                        {n.time}
                      </span>
                    </span>
                    {isNew && (
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                        role="img"
                        aria-label="Chưa đọc"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Popover>
  );
}

/* ---------- Tài khoản ---------- */

/** Tên hiển thị của người đang đăng nhập, dùng chung cho header và câu chào ở Dashboard */
export const userName = (user) =>
  user?.display_name || user?.full_name || user?.keycloak_username || "";

function Account({ font, onFont }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const name = userName(user) || "Tài khoản";
  return (
    <Popover
      label={`Tài khoản ${name}`}
      className="gap-2 !px-2"
      panelClass="max-h-[calc(100dvh-5rem)] w-[min(18rem,calc(100vw-24px))] !overflow-y-auto p-2"
      button={(open) => (
        <>
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-sky-200 bg-sky-100 text-xs font-bold text-sky-700 dark:border-ioc-accent dark:bg-ioc-accent-bg dark:text-ioc-accent">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="max-w-[8.57rem] truncate text-xs font-semibold text-slate-700 dark:text-ioc-text max-md:hidden">
            {name}
          </span>
          <ChevronDown
            size={14}
            className={clsx(
              "text-slate-400 transition-transform motion-reduce:transition-none dark:text-ioc-dim",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </>
      )}
    >
      {() => (
        <>
          <div className="mb-1.5 border-b border-slate-100 px-2.5 py-2 dark:border-ioc-border">
            <div className="truncate text-sm font-bold text-slate-900 dark:text-ioc-text">
              {name}
            </div>
            <div className="truncate text-xs font-medium text-slate-500 dark:text-ioc-dim">
              {user?.keycloak_email}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 px-2.5 pb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-ioc-dim">
              Giao diện (Theme)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["dark", "Tối", Moon, "text-amber-400"],
                ["light", "Sáng", Sun, "text-amber-500"],
              ].map(([k, label, Icon, ic]) => {
                const on = (k === "dark") === dark;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => !on && toggle()}
                    className={clsx(
                      "flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] transition-all",
                      on
                        ? "border-sky-500 bg-sky-50 font-semibold text-sky-700 shadow-xs dark:border-ioc-accent dark:bg-ioc-accent-bg dark:text-ioc-accent"
                        : "border-slate-200 bg-slate-50 font-semibold text-slate-700 hover:border-slate-300 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted",
                    )}
                  >
                    <Icon size={14} className={clsx(ic, "shrink-0")} aria-hidden />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mb-1.5 border-y border-slate-100 px-2.5 py-2.5 dark:border-ioc-border">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-ioc-text">
              <Monitor size={14} className="shrink-0 text-slate-500 dark:text-ioc-muted" aria-hidden />
              <span id="font-size-label">Cỡ chữ</span>
              {font === DEFAULT_FONT && (
                <span className="rounded-full border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-xs font-medium leading-none text-sky-700 dark:border-ioc-accent dark:bg-ioc-accent-bg dark:text-ioc-accent">
                  Mặc định
                </span>
              )}
              <span className="ml-auto tabular-nums text-slate-600 dark:text-ioc-muted">
                {FONT_SIZES[font]}px
              </span>
            </div>
            <div
              role="group"
              aria-labelledby="font-size-label"
              className="mt-2 flex gap-1"
            >
              {Object.entries(FONT_SIZES).map(([key, size]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === font}
                  title={`${size}px`}
                  onClick={() => onFont(key)}
                  className={clsx(
                    FOCUS,
                    "h-8 flex-auto cursor-pointer whitespace-nowrap rounded-md border px-1 text-[11px] font-semibold transition-colors",
                    key === font
                      ? "border-[#0284c7] bg-[#0284c7] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-muted dark:hover:text-ioc-text",
                  )}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[13px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
          >
            <LogOut size={15} aria-hidden />
            Đăng xuất
          </button>
        </>
      )}
    </Popover>
  );
}
