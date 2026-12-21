# AIOC mirror: bản mô phỏng giao diện aioc-stg.atin.vn

Thư mục `public/` (AIOC) và `public-hrm/` (HRM chấm công, tải từ hrm.atin.vn) là **chính bản build gốc** (JS/CSS/font/ảnh/âm thanh/chatbot) tải từ aioc-stg.atin.vn.
`capture/api.json` là các phản hồi API thật đã ghi lại khi đi qua từng màn hình (chỉ đọc).
`server.mjs` là backend giả: phục vụ bản build gốc + phát lại dữ liệu đã ghi; thao tác thêm/sửa/xóa được xử lý trong bộ nhớ (khởi động lại server sẽ về dữ liệu ban đầu).

## Chạy
Yêu cầu: Node.js 18+ (không cần `npm install`).

    node server.mjs
    # hoặc Windows: bấm đúp start.bat ; macOS/Linux: ./start.sh

Khi đang sửa code, chạy chế độ tự tải lại:

    npm run dev

- Sửa file trong `public/` hoặc `public-hrm/` → trình duyệt tự tải lại trang.
- Sửa `server.mjs` hoặc `mock-hrm.mjs` → server tự khởi động lại, trình duyệt tự tải lại khi server chạy xong (dữ liệu thêm/sửa trong bộ nhớ sẽ về ban đầu).

Mở http://127.0.0.1:5173/login và chọn một vai trò. Không cần nhập tên tài khoản hay mật khẩu.

- **Superadmin** mở trang quản trị hệ thống (`/admin/overview`).
- **Demo** mở bảng điều hành ATIN HCM (`/dashboard`).
- **Quản lý chấm công** mở giao diện HRM chấm công khuôn mặt (bản build gốc của hrm.atin.vn, nằm trong `public-hrm/`), vào thẳng Bảng công ngày (`/ai-modules/face?tab=attendance`). Vai trò này không phát lại dữ liệu API đã ghi mà dùng dữ liệu giả sinh trong `mock-hrm.mjs` (36 nhân viên, 6 phòng ban, chấm công từng ngày, đơn nghỉ/OT, ngày lễ, camera, máy FaceID). Tên và số liệu đều là giả; thêm/sửa/xóa/duyệt đơn được giữ trong bộ nhớ.

Để đổi vai trò, mở menu tài khoản rồi chọn **Đăng xuất**. Lựa chọn vai trò dùng cho bản mô phỏng trên máy cá nhân và được lưu trong cookie phiên. Máy chủ chỉ lắng nghe trên 127.0.0.1.

## Giới hạn
- Không có video trực tiếp/phát lại thật (luồng WebRTC/HLS cần máy chủ media thật); ảnh snapshot thay bằng ảnh minh họa.
- WebSocket realtime không hoạt động; dữ liệu đứng yên tại thời điểm ghi.
- Màn hình/tab chưa được ghi dữ liệu sẽ hiển thị danh sách rỗng.
- Tên, email, số điện thoại, số giấy tờ của người dùng/nhân viên đã được ẩn danh hóa.
- Nền bản đồ (Google) cần Internet.
- Đổi cổng: `PORT=8080 node server.mjs`.
