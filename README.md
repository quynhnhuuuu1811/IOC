# AIOC web

Giao diện Trung tâm Điều hành Thông minh (IOC), viết lại bằng React từ bản build gốc của aioc-stg.atin.vn.

**Công nghệ:** React 18.2 · Vite 7.3 · Tailwind CSS 3.4 · TanStack Query 5.62 · MapLibre GL 6.15 · XYFlow 12.11 · Recharts 2.10 · MSW 2 (API giả)

## Chạy

Yêu cầu Node.js 22.12 trở lên.

    npm install
    npm run dev          # http://127.0.0.1:5173

Mở `/login` rồi chọn vai trò:
- **Superadmin**: trang quản trị nền tảng (`/admin/overview`)
- **Demo**: bảng điều hành ATIN HCM (`/dashboard`)
- **Quản lý nhân sự (HRM)**: chọn 1 trong 5 vai trò RBAC (`/chon-vai-tro` — Quản trị hệ thống, Giám đốc, Trưởng phòng, HR, CBNV) với dữ liệu chấm công & duyệt đơn giả lập trong `src/mocks/hrmMock.js`.

## Docker

    docker build -t aioc-web .
    docker run -p 8080:80 aioc-web      # http://localhost:8080

Ảnh được build qua hai bước: `node:22.24.0-alpine3.25` build mã, rồi `nginx:1.30.9-alpine3.24-slim` phục vụ file tĩnh.
Muốn nối backend thật thì build với `--build-arg VITE_ENABLE_MOCKS=false` và thêm `location /api/` proxy vào `nginx.conf`.

## API giả

Mặc định mọi request `/api/*` được MSW chặn ngay trong trình duyệt, rồi trả lại phản hồi đã ghi trong `capture/api.json`.
Thao tác thêm/sửa/xóa chỉ giữ trong bộ nhớ, tải lại trang sẽ về dữ liệu ban đầu.
Logic nằm ở `src/mocks/` (chuyển từ `legacy/server.mjs`).

## Cấu trúc

    src/
      app/            định tuyến (routes.jsx), menu (navigation.js), App
      components/ui/  component dùng chung: DataTable, Card, Tabs, Modal, StatCard, Badge…
      components/     layout (sidebar, topbar), map (MapLibre)
      features/       mỗi màn hình một thư mục
      lib/            gọi API + TanStack Query, xác thực, định dạng, theme
      mocks/          MSW: kho dữ liệu ghi + handler
    capture/          dữ liệu API đã ghi
    legacy/           bản build gốc + server cũ, dùng để đối chiếu khi viết lại (`npm run legacy`)

## Tiến độ chuyển đổi

Đã chuyển sang React + Tailwind CSS toàn bộ 37 tuyến của bản mirror (danh sách trong `src/app/routes.jsx`):
- 22 tuyến Tổ chức: dashboard, giám sát, phát lại, sự kiện, báo cáo, thiết bị, IoT, SOP, hệ thống… và 4 tuyến HRM
- 18 dịch vụ AI qua `/ai-modules/:code` (FACE, PLATE, ZONE, FIRE, PPE, FOOTFALL, SPEECH_TO_TEXT và 11 module phát hiện hành vi)
- 15 tuyến Quản trị nền tảng (Superadmin)

Không chuyển: các màn của bản gốc mà tổ chức demo không dùng (dashboard ngành Retail/Bank/Mobifone/Traffic…, DevPortal, ThermalApp, nhóm Retail/Staff/Customer).

Nhập thiết bị IoT nhận file `.csv` cùng cột với file "Xuất Excel" (bản gốc nhận `.xlsx`).

## Giới hạn
- Không có video trực tiếp hay phát lại thật, cũng không có WebSocket realtime.
- Ảnh snapshot được thay bằng ảnh minh họa.
- Nền bản đồ (OpenStreetMap) cần Internet.
