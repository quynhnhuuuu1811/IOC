# AIOC web

Giao diện Trung tâm Điều hành Thông minh (IOC), viết lại bằng React từ bản build gốc của aioc-stg.atin.vn.

**Công nghệ:** React 18.2 · Vite 7.3 · Tailwind CSS 3.4 · TanStack Query 5.62 · MapLibre GL 6.15 · XYFlow 12.11 · Recharts 2.10 · MSW 2 (API giả)

## Chạy

Yêu cầu Node.js 22.12 trở lên.

    npm install
    npm run dev          # http://127.0.0.1:5173

Mở `/login` rồi chọn vai trò:
- **Superadmin**: trang quản trị nền tảng (`/admin/overview`)
- **Demo**: bảng điều hành ATIN HCM (`/dashboard`), giao diện theo https://aioc-stg.atin.vn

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

Đã chuyển đổi hoàn tất toàn bộ 33 màn hình (18 màn hình Tổ chức & Dịch vụ AI + 15 màn hình Quản trị nền tảng Superadmin) sang React + Tailwind CSS. Danh sách tuyến nằm trong `src/app/routes.jsx`.

## Giới hạn
- Không có video trực tiếp hay phát lại thật, cũng không có WebSocket realtime.
- Ảnh snapshot được thay bằng ảnh minh họa.
- Nền bản đồ (OpenStreetMap) cần Internet.
