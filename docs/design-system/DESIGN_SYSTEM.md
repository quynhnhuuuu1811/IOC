# ATIN AIOC Design System (v1.0.0)

Bộ chuẩn giao diện thống nhất cho toàn bộ ứng dụng **AIOC / VMS / HRM / Giám sát thông minh** (Dashboard, Báo cáo, Lưu trữ, Mô-đun AI, Nhật ký hệ thống, Quản trị).  
Tài liệu này đi kèm 3 file export sẵn sàng tái sử dụng cho bất kỳ dự án hoặc cấu hình mới nào:

- `tokens.json` — Token chuẩn JSON (màu light/dark, typography, radius, shadow, chart, snackbar) dùng cho code, Figma/Tokens Studio hoặc làm context cho AI agent.
- `tokens.css` — Biến CSS `:root` + `.dark`, base rules (`html`, `th`, `tabular-nums`), animation snackbar.
- `tailwind.preset.js` — Preset Tailwind CSS 3.x cài đặt 1 dòng.

---

## 1. Cách áp dụng cho cấu hình / dự án mới

1. Copy thư mục `docs/design-system/` vào dự án đích.
2. Import `tokens.css` ở đầu file CSS chính (sau `@tailwind utilities;` hoặc ở `main.jsx`):
   ```css
   @import './docs/design-system/tokens.css';
   ```
3. Nạp preset trong `tailwind.config.js`:
   ```js
   import aiocPreset from './docs/design-system/tailwind.preset.js';

   export default {
     presets: [aiocPreset],
     content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
   };
   ```
4. (Khuyến nghị) Copy 2 component dùng chung từ repo gốc nếu dự án dùng React:
   - `src/components/ui/DonutChart.jsx`
   - `src/components/ui/Snackbar.jsx`
5. Khi yêu cầu AI tạo màn hình mới ở dự án khác, chỉ cần đính kèm `DESIGN_SYSTEM.md` + `tokens.json` để AI tuân thủ đúng 100% style.

---

## 2. Nền tảng thị giác (Foundations)

### 2.1 Bảng màu chính (Light & Dark)
- **Brand Primary**: `#0284c7` (`blue-600` / `--brand`), Hover `#0274b3` / `#0369a1`, Dark Accent `#38bdf8`.
  > Lưu ý: Preset ánh xạ toàn bộ thang `blue-*` sang `tailwindcss/colors.sky`, và ghi đè `emerald-600` / `green-500` về `#0f8540`.
- **Semantic Status**:
  - **Success / Online**: `#0f8540` (bg nhạt `#f0fdf4`, viền `#86efac`)
  - **Warning**: `#f59e0b` (text `#b45309`, bg nhạt `#fffbeb`)
  - **Danger / Offline / Critical**: `#ef4444` / `#e11d48` (text `#c81e1e`, bg nhạt `#fff1f2`)
  - **AI / Face / Purple**: `#8b5cf6` (`purple-500/600`)
  - **Neutral / Off**: `#64748b` (`slate-500`) / `#94a3b8` (`slate-400`)
- **Surface & Border**:
  - Light: Page `#f1f5f9`, Card `#ffffff`, Muted `#f8fafc`, Border `#e2e8f0` (80% opacity cho card: `border-slate-200/80`).
  - Dark: Page `#0a0f1d`, Card `#0f172a`, Muted `#1e293b`, Border `#1e293b`.

### 2.2 Typography
- **Font chữ duy nhất**: `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.
- **Root size**: `html { font-size: 14px; }`.
- **Số liệu (`font-mono`)**: Không đổi sang font monospace rời rạc; vẫn dùng `Inter` kết hợp `font-variant-numeric: tabular-nums` để cột số/đồng hồ/tỉ lệ thẳng hàng tuyệt đối.

| Vai trò | Class Tailwind chuẩn |
|---|---|
| Giá trị KPI | `text-xl font-bold tracking-tight font-mono tabular-nums leading-none` |
| Tiêu đề Panel chính (`PanelTitle`) | `text-sm font-bold text-slate-900 dark:text-white truncate` |
| Tiêu đề Section/Chart (`SectionCard`) | `text-xs font-bold text-slate-800 dark:text-slate-100 truncate` |
| Nhãn Filter / Form | `text-xs font-semibold text-slate-600 dark:text-slate-300` |
| Header bảng (`<th>`) | `text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400` |
| Dữ liệu bảng (`<td>`) | `text-xs text-slate-700 dark:text-slate-200 align-middle` |
| Nhãn nhỏ / Badge / Metadata | `text-[11px] font-semibold` hoặc `text-[10px] font-bold` |

### 2.3 Bo góc & Đổ bóng
- **Khung Panel / Card / KPI / TableWrap / Pagination**: `rounded-2xl` (`16px`), `border border-slate-200/80 dark:border-slate-800`, `shadow-xs`.
- **Ô icon KPI / Segmented wrapper**: `rounded-[0.75rem]` (`12px`) hoặc `rounded-xl`.
- **Ô icon trong tiêu đề Panel**: `rounded-[0.625rem]` (`10px`), kích thước `h-8 w-8`.
- **Nút bấm, Input, Select, Item bên trong Segmented**: `rounded-lg` (`8px`).
- **Badge trạng thái / Pill**: `rounded-full` hoặc `rounded-md`.

---

## 3. Cấu trúc Component chuẩn

### 3.1 Layout trang & Khung Section (`Panel` / `SectionCard`)
- Khoảng cách dọc giữa các khối chính: `flex flex-col gap-3` (hoặc `gap-3.5`).
- Khung Panel chuẩn:
  ```jsx
  <div className="box-border flex w-full flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:px-4 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
    {/* Header */}
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.625rem] bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 text-[#0284c7] dark:text-sky-400">
          <Icon size={16} />
        </span>
        <h2 className="m-0 text-sm font-bold text-slate-900 dark:text-white truncate">{title}</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
    {children}
  </div>
  ```
- Grid danh sách card mô-đun / thống kê ngang (màn rộng): dùng `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3` (tránh dồn 2-3 cột rồi để thừa khoảng trống hoặc bị rớt 1 card lẻ).

### 3.2 Thẻ KPI (`border-l-4`)
- Chuẩn đồng nhất toàn app (Dashboard, Storage, Reports, Face Statistics):
  - Viền trái nhấn 4px theo tone: `border-l-4` (`border-l-blue-500`, `border-l-[#0f8540]`, `border-l-amber-500`, `border-l-rose-500`, `border-l-purple-500`, `border-l-indigo-500`).
  - Khung icon bên trái: `w-10 h-10 rounded-[0.75rem] flex items-center justify-center shrink-0` với nền nhạt + màu icon đồng bộ tone.
  - Số liệu lớn `text-xl font-bold font-mono tabular-nums`, nhãn `text-xs font-semibold text-slate-600`.
  - Hiệu ứng hover nhẹ: `transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`.
  - **Quy tắc quan trọng**: **Không** đặt thanh progress bar thừa thãi bên dưới từng thẻ KPI trừ khi đó là chỉ số dung lượng thực sự cần thanh tỷ lệ (như ổ đĩa lưu trữ).

### 3.3 Bảng dữ liệu (`TableWrap`, `Th`, `Tr`, `Td`)
```jsx
<div className="w-full min-w-0 max-w-full overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
  <table className="w-full border-collapse text-left text-xs text-slate-800 dark:text-slate-100">
    <thead>
      <tr>
        <th className="select-none whitespace-nowrap border-b border-slate-200/80 bg-slate-50/90 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-400">
          ...
        </th>
      </tr>
    </thead>
    <tbody>
      <tr className="border-b border-slate-100 last:border-b-0 transition-colors hover:bg-blue-50/50 dark:border-slate-800/80 dark:hover:bg-blue-950/20">
        <td className="px-3 py-2.5 text-xs text-slate-700 dark:text-slate-200 align-middle">...</td>
      </tr>
    </tbody>
  </table>
</div>
```
- **Quy tắc chống lỗi layout bảng**:
  1. **Không** gắn `min-w-max` lên `<table>` (sẽ làm bảng phình vượt màn hình và che khuất cột `Thao tác` ngoài cùng bên phải).
  2. **Không** viết `!important` trong CSS global `th` (phá ghi đè padding/dark-mode của từng cột).
  3. Luôn có cột `STT` căn giữa gọn (`w-10 text-center`), gộp Ngày + Giờ thành 2 dòng trong 1 cột `Thời gian` nếu bảng nhiều cột, cột text dài dùng `truncate max-w-[...]`.
  4. Bảng dữ liệu lớn luôn kèm phân trang (`TablePagination` bo `rounded-2xl`), thanh tìm kiếm và bộ lọc.

### 3.4 Nút bấm & Bộ chọn Khung thời gian (Segmented Control)
- **Nút bấm (`Btn`)**:
  - `primary`: `bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white border-transparent shadow-sm`
  - `secondary`: `bg-slate-50/90 border-slate-300 text-slate-800 hover:bg-slate-100`
  - `soft`: `bg-sky-50 text-[#0369a1] border-sky-300/80 hover:bg-sky-100`
  - `danger`: `bg-red-600 hover:bg-red-700 text-white`
  - Chiều cao chuẩn: `xs` = `h-7`, `sm` = `h-8`, `md` = `h-9`.
- **Segmented `DateRangeSelector` (Ngày / Tuần / Tháng / Khoảng thời gian)**:
  - Container: `inline-flex h-9 max-w-full shrink-0 items-center gap-0.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-xl border border-slate-200/80 bg-slate-100 p-0.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-800`
  - Button bên trong: **bắt buộc dùng `h-full`** (không fix cứng `h-[30px]` vì với root `14px`, `h-9` chỉ ~`31.5px` sẽ sinh thanh cuộn dọc nhỏ bên phải).
  - Trạng thái active: `bg-[#0284c7] text-white`.

### 3.5 Biểu đồ (Charts)
- **Donut Chart (SVG chuẩn `src/components/ui/DonutChart.jsx`)**:
  - `viewBox="0 0 120 120"`, `R = 46`, `strokeWidth = 8.5` (hover: `10`), `strokeLinecap="round"`, vòng nền `stroke-slate-100 dark:stroke-slate-800`.
  - Tương tác: Hover/focus lên cung tròn hoặc nút legend → cung active phóng to `scale(1.07)` + `drop-shadow(0 3px 6px <color>59)`, các cung khác mờ `opacity: 0.35`, tâm vòng cập nhật ngay `%` (`text-lg font-bold font-mono`), tên viết tắt in hoa có màu, và giá trị định dạng.
  - Hỗ trợ 2 bố cục: `layout="column"` (legend ngang bên dưới — Dashboard, Storage) và `layout="row"` (danh sách card bên phải — Reports, Statistics).
- **Area / Bar Chart (Recharts)**:
  - `CartesianGrid`: `strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false}`.
  - Trục `XAxis`/`YAxis`: `tick={{ fill: '#64748b', fontSize: 10, fontWeight: 500 }}`, `tickLine={false}`, `axisLine={false}`.
  - `Tooltip`: nền tối `rgba(15, 23, 42, 0.94)`, viền `1px solid rgba(51, 65, 85, 0.85)`, `borderRadius: 10px`, `labelStyle` trắng đậm, `itemStyle` `#e2e8f0`.
  - Đường giới hạn trong `AreaChart`: dùng `<ReferenceLine stroke="#ef4444" strokeDasharray="4 4" />` (không lồng `<Line>` trong `<AreaChart>`).
  - Cột `BarChart`: bo góc trên `radius={[6, 6, 0, 0]}`.

### 3.6 Timeline & Snackbar
- **Timeline (`SessionEvent`)**:
  - Dùng cột riêng `w-4 shrink-0 relative flex items-center justify-center` chứa chấm tròn `w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-slate-50 dark:ring-slate-950` và 2 đoạn line nối `left-1/2 -translate-x-1/2 w-[2px]` ẩn theo `isFirst` / `isLast` để chấm tròn luôn đồng trục tuyệt đối với đường nối.
- **Snackbar thông báo (`src/components/ui/Snackbar.jsx`)**:
  - Vị trí cố định góc trên phải (`fixed right-[20px] top-[76px] z-[300001]`), trượt từ phải vào (`atin-snackbar`).
  - Có nút đóng (`X`), thanh đếm ngược `3.5px` ở cạnh dưới chạy trong **3 giây** (`atin-snackbar-bar`), tự tạm dừng khi rê chuột vào.
  - Tone mặc định thành công dùng xanh lá (`border-[#34d399] bg-[#f0fdf4] text-[#064e3b]`, thanh `#059669`).

---

## 4. Checklist kiểm tra nhanh trước khi hoàn thành màn hình mới

- [ ] Tất cả card/panel/bảng dùng `rounded-2xl border-slate-200/80 dark:border-slate-800 shadow-xs`.
- [ ] Mọi thẻ KPI dùng `border-l-4`, số liệu `font-mono tabular-nums`, không chèn progress bar thừa.
- [ ] Bảng không dùng `min-w-max`, không che cột cuối, tiêu đề in hoa `11px`, có phân trang nếu dữ liệu nhiều.
- [ ] `DateRangeSelector` dùng `h-full` và `overflow-y-hidden` (không bị thanh cuộn dọc).
- [ ] Biểu đồ tròn dùng `DonutChart` chuẩn, đồng bộ hành vi hover/center-label với Dashboard.
- [ ] Hỗ trợ đầy đủ cả Light mode và Dark mode (`dark:*`).
- [ ] Thông báo thao tác thành công dùng `useSnackbar()` (góc trên phải, xanh lá, 3s countdown).
