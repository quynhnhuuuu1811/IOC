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

export function HeaderTools() {
  const [host, setHost] = useState(null);
  useLayoutEffect(() => {
    const original = document
      .querySelector('[data-testid="user-menu-btn"]')
      ?.closest("header > div");
    if (!original) return undefined; // header đổi cấu trúc thì giữ nguyên cụm gốc
    const box = document.createElement("div");
    box.className = "flex shrink-0 items-center gap-2 sm:gap-3";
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
        <Account />
      </>,
      host,
    )
  );
}

/** Nút mở bảng thả xuống: bấm ra ngoài, bấm Esc hoặc chọn một mục thì đóng */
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
          "relative flex h-10 items-center rounded-full transition-colors hover:bg-bg-muted",
          open && "bg-bg-muted",
          className,
        )}
      >
        {button(open)}
      </button>
      {open && (
        <div
          className={clsx(
            "absolute right-0 top-[calc(100%+10px)] overflow-hidden rounded-xl border border-line bg-bg-card shadow-xl",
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
  return (
    <div
      className="flex items-center gap-2.5 border-r border-line pr-3 sm:pr-4"
      title={`Thời tiết ${data.locationName}`}
    >
      <CloudSun size={24} className="shrink-0 text-amber-500" aria-hidden />
      <span className="leading-tight">
        <span className="block text-[14px] font-semibold tabular-nums text-ink">
          {Math.round(data.temp)}°C
        </span>
        <span className="hidden whitespace-nowrap text-[12px] text-ink-soft sm:block">
          {data.shortName ?? data.locationName}
        </span>
      </span>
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
      tone: "bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300",
      title: `${cases} hồ sơ chờ hậu kiểm`,
      text: "Ảnh nhận diện cần cán bộ xem lại",
      time: "5 phút trước",
      to: "hau-kiem",
    },
    area && {
      id: `camera-${camera.id}`,
      icon: VideoOff,
      tone: "bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
      title: `${camera.id} mất kết nối`,
      text: `${area.name}, ${center.name}`,
      time: "18 phút trước",
      to: "thiet-bi-camera",
      focus: { query: camera.id },
    },
    noPhoto > 0 && {
      id: `photo-${noPhoto}`,
      icon: UserX,
      tone: "bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300",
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
      className="w-10 justify-center text-ink-soft hover:text-ink"
      panelClass="w-[min(380px,calc(100vw-24px))] max-sm:fixed max-sm:!right-3 max-sm:!top-[62px]"
      button={() => (
        <>
          <Bell size={21} aria-hidden />
          {unread.length > 0 && (
            <span className="absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ioc-badge-crit px-1 text-[11px] font-semibold leading-none tabular-nums text-white ring-2 ring-white dark:ring-ioc-panel">
              {unread.length}
            </span>
          )}
        </>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-[15px] font-semibold text-ink">Thông báo</h2>
            {unread.length > 0 && (
              <button
                type="button"
                onClick={() => readNotices(list.map((n) => n.id))}
                className={clsx(
                  FOCUS,
                  "rounded text-[13px] font-medium text-brand-primary hover:underline dark:text-ioc-accent",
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
                      <span className="mt-0.5 block text-[13px] text-ink-soft">
                        {n.text}
                      </span>
                      <span className="mt-1 block text-[12px] text-ink-soft">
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

function Account() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const name = userName(user) || "Tài khoản";
  const avatar = (size) => (
    <span
      className={clsx(
        "grid shrink-0 place-items-center rounded-full bg-brand-primary font-semibold text-white",
        size,
      )}
      aria-hidden
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
  return (
    <Popover
      label={`Tài khoản ${name}`}
      className="gap-2 pl-1 pr-1 sm:pr-2.5"
      panelClass="w-[260px]"
      button={(open) => (
        <>
          {avatar("h-8 w-8 text-[14px]")}
          <span className="hidden max-w-[140px] truncate text-[14px] font-medium text-ink sm:block">
            {name}
          </span>
          <ChevronDown
            size={16}
            className={clsx(
              "hidden text-ink-soft transition-transform motion-reduce:transition-none sm:block",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </>
      )}
    >
      {() => (
        <>
          <div className="flex items-center gap-3 border-b border-line p-4">
            {avatar("h-10 w-10 text-[16px]")}
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold text-ink">
                {name}
              </span>
              <span className="block truncate text-[13px] text-ink-soft">
                {user?.keycloak_email}
              </span>
            </span>
          </div>
          <div className="p-2">
            <button
              type="button"
              role="switch"
              aria-checked={dark}
              onClick={toggle}
              className={clsx(
                FOCUS,
                "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[14px] text-ink hover:bg-bg-muted",
              )}
            >
              {dark ? (
                <Moon size={18} className="text-ink-soft" aria-hidden />
              ) : (
                <Sun size={18} className="text-ink-soft" aria-hidden />
              )}
              Giao diện tối
              <span
                aria-hidden
                className={clsx(
                  "relative ml-auto h-5 w-9 rounded-full transition-colors",
                  dark ? "bg-brand-primary" : "bg-line-strong",
                )}
              >
                <span
                  className={clsx(
                    "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform motion-reduce:transition-none",
                    dark && "translate-x-4",
                  )}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              className={clsx(
                FOCUS,
                "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[14px] text-ioc-danger hover:bg-ioc-danger-bg",
              )}
            >
              <LogOut size={18} aria-hidden />
              Đăng xuất
            </button>
          </div>
        </>
      )}
    </Popover>
  );
}
