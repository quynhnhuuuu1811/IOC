# Quy ước màu phân hệ sát hạch (dành cho agent)

Phạm vi: `src/features/exam`. Nhiệm vụ của agent: tìm chỗ dùng màu sai quy ước rồi sửa cho đúng.
File này là bản chuẩn. `docs/exam-color-system.html` chỉ để xem màu bằng mắt; nếu hai file khác nhau thì theo file này.

## 1. Cách làm

1. Đọc `git status` và code hiện tại. Giữ nguyên các thay đổi chưa commit của người khác, chỉ sửa đè lên phần màu.
2. Chạy các lệnh quét ở mục 8 và đọc cả các map màu dùng chung ở mục 4.
3. Với mỗi chỗ có màu, xác định màu đó **đang nói lên điều gì** rồi tra mục 2, 4, 5. Không đổi màu chỉ vì khớp lệnh quét.
4. Sửa ở map hoặc component dùng chung trước, sau đó mới sửa từng màn.
5. Kiểm tra theo mục 9 và báo cáo theo mục 10.

Không được:
- Đổi logic, dữ liệu, câu chữ, bố cục, kích thước, khoảng cách.
- Đổi khóa trạng thái hoặc cách gộp, đếm số liệu.
- Thêm màu, token hoặc thư viện mới.
- Sửa ngoài phạm vi, kể cả `tailwind.config.js` và `src/styles/index.css`.
- Đoán. Trường hợp không có trong file này thì giữ nguyên và ghi vào báo cáo.

## 2. Chọn nhóm màu

Hỏi lần lượt, dừng ở câu đầu tiên trả lời "có":

| Thứ tự | Câu hỏi | Nhóm (`tone`) | Họ màu |
|---|---|---|---|
| 1 | Có sai, lỗi, bất thường, mất kết nối, hoặc là hành động xóa? | `danger` | rose |
| 2 | Có đang chờ, còn thiếu, chưa chắc chắn, hoặc tạm ngừng có chủ đích? | `warning` | amber |
| 3 | Có cán bộ đang xử lý hoặc đã can thiệp thủ công? | `brand` | sky |
| 4 | Có đạt, xong việc, hoặc đang hoạt động tốt? | `success` | emerald |
| 5 | Không thuộc câu nào ở trên | `neutral` | slate |

Bảng ở mục 4 được ưu tiên hơn các câu hỏi này.

## 3. Class cho từng vai trò

| Vai trò | success | brand | warning | danger | neutral |
|---|---|---|---|---|---|
| Nền nhạt | `bg-emerald-50 dark:bg-emerald-950/60` | `bg-sky-50 dark:bg-sky-950/60` | `bg-amber-50 dark:bg-amber-950/60` | `bg-rose-50 dark:bg-rose-950/60` | `bg-slate-100 dark:bg-slate-800` |
| Chữ trong nhãn, chữ trên nền card | `text-emerald-700 dark:text-emerald-300` | `text-sky-700 dark:text-sky-300` | `text-amber-700 dark:text-amber-300` | `text-rose-700 dark:text-rose-300` | `text-slate-600 dark:text-slate-300` |
| Chữ trong khối thông báo | `text-emerald-900 dark:text-emerald-100` | `text-sky-900 dark:text-sky-100` | `text-amber-900 dark:text-amber-100` | `text-rose-900 dark:text-rose-100` | `text-slate-900 dark:text-ioc-text` |
| Biểu tượng | `text-emerald-600 dark:text-emerald-300` | `text-sky-600 dark:text-sky-300` | `text-amber-600 dark:text-amber-300` | `text-rose-600 dark:text-rose-300` | `text-slate-600 dark:text-slate-300` |
| Viền | `border-emerald-200 dark:border-emerald-800` | `border-sky-200 dark:border-sky-800` | `border-amber-200 dark:border-amber-800` | `border-rose-200 dark:border-rose-800` | `border-slate-200 dark:border-slate-700` |
| Chấm, vạch nhấn | `bg-emerald-500` | `bg-sky-500` | `bg-amber-500` | `bg-rose-500` | `bg-slate-400` |
| Mã cho biểu đồ | `#10b981` | `#0ea5e9` | `#f59e0b` | `#f43f5e` | `#94a3b8` |

Được chấp nhận, **không cần sửa**:
- Khác độ trong suốt (`/40`, `/50`, `/60`, `/70`, `/80`) hoặc nền tối dùng `900/40` thay cho `950/60`.
- Chữ trong khối thông báo đậm 800 thay cho 900; bản tối 200 thay cho 100.
- Vạch nhấn viết dạng `border-l-*-500`.
- `#0284c7` cho nền nút chính, biểu tượng, vạch nhấn, mục đang chọn: đây là màu chính của AIOC, trùng `sky-600`.

Lưu ý ở chế độ tối:
- Không thêm độ trong suốt cho màu `ioc-*` (ví dụ `dark:border-ioc-border/70`). Tailwind không sinh ra class này nên màu của chế độ sáng vẫn hiện.
- Tiêu đề bảng phải dùng `TABLE_HEAD`. `src/styles/index.css` ép màu chữ `th` bằng `!important`, nên class màu đặt thẳng lên `thead` không có tác dụng.

Màu chữ thường:

| Dùng cho | Class |
|---|---|
| Tiêu đề, nội dung, con số | `text-slate-900 dark:text-ioc-text` hoặc `text-ink` |
| Nhãn, chú thích | `text-slate-600 dark:text-ioc-muted` hoặc `text-ink-soft`. `text-slate-500` chỉ dùng trên nền trắng |
| Liên kết | `text-sky-700 dark:text-ioc-accent`. Không dùng `#0284c7` cho chữ vì hơi nhạt trên nền trắng |
| Biểu tượng trang trí, chữ gợi ý trong ô nhập | `text-ink-mute` |

Mặc định chữ là màu thường. Chỉ tô màu phần chữ nói về trạng thái, không tô cả dòng.

## 4. Màu của từng trạng thái

Cùng một trạng thái phải cùng màu ở bảng, thẻ số liệu, thông báo, biểu đồ, báo cáo.

| Đối tượng | Khóa trong code | Nhãn | Tone |
|---|---|---|---|
| Lượt thi | `tu_dong` | Xác thực tự động | `success` |
| | `thu_cong` | Xác nhận thủ công | `brand` |
| | `valid` (gộp hai loại trên) | Hợp lệ | `success` |
| | `cho`, `waiting` | Chờ nhận diện | `warning` |
| | `hau_kiem`, `review` | Cần hậu kiểm | `danger` |
| | `chua_du`, `unclear` | Chưa đủ căn cứ | `warning` |
| | `vang`, `absent` | Vắng mặt | `neutral` |
| Tổng hợp lượt của một thí sinh | có lượt `hau_kiem` | Cần hậu kiểm | `danger` |
| | đủ lượt | Đã xác thực | `success` |
| | mới xác thực một phần | Xác thực 1/2, Xác thực 2/3 | `warning` (còn thiếu) |
| | chưa có lượt nào | Chưa xác thực | `neutral` |
| Hồ sơ hậu kiểm | `cho_xu_ly` | Chờ xử lý | `warning` |
| | `dang_xu_ly` | Đang xử lý | `brand` |
| | `da_ket_luan` | Đã kết luận | `success` |
| Kỳ thi | `dang_dien_ra` | Đang diễn ra | `success` |
| | `cho_thi` | Chờ tới ngày thi | `warning` |
| | `hoan_thanh` | Đã hoàn thành | `neutral` |
| Camera | `online` | Trực tuyến | `success` |
| | `offline` | Mất kết nối | `danger` |
| | `bao_tri` | Bảo trì | `warning` |
| Ảnh nhận diện | có ảnh | Đã có ảnh | `success` |
| | thiếu ảnh | Chưa có ảnh | `warning` |
| Lịch thi | chưa chọn ngày | Chưa chọn ngày thi | `warning` |
| Cơ sở, khu vực | đang hoạt động / ngừng | | `success` / `neutral` |
| Phiên đăng nhập | đang hoạt động / đã đăng xuất | | `success` / `neutral` |
| Nhập file | tất cả hợp lệ / có dòng lỗi / không dòng nào hợp lệ | | `success` / `warning` / `danger` |

Dễ nhầm:
- **"Cần hậu kiểm" và "Chờ xử lý"**: số lượng hoặc lượt thi bất thường là `danger`. Tiến độ của hồ sơ là `warning`.
- **Khối kết luận hồ sơ** (`file.result` trong `ReviewDetail.jsx`): không cố định xanh lá. Tìm mục trong `DECISIONS` có `label` trùng `file.result`, lấy `turn` của mục đó rồi tra `ATTEMPT_TONE`.

Các map phải khớp bảng trên: `EXAM_TONE`, `CAMERA_TONE`, `CASE_TONE`, `ATTEMPT_TONE` (`components/parts.jsx`), `TURN_STATE` (`data/turns.js`), `TURN_CARDS` (`components/StatCards.jsx`), `STATUS_COLOR` (`components/ReportPreview.jsx`), `CAMERA_COLOR` (`components/DashboardCharts.jsx`), `CAMERA_DOT` và `KPI_TONE` (`screens/Dashboard.jsx`), `DOT` và `INK` (`components/CameraPicker.jsx`), `DOT` (`components/LiveCell.jsx`), danh sách thông báo (`components/HeaderTools.jsx`).

Tên khóa trong các map màu (`red`, `emerald`, `violet`...) được giữ nguyên, chỉ cần màu hiện ra đúng: `red` → rose.

## 5. Quy ước theo thành phần

| Thành phần | Quy ước |
|---|---|
| Nhãn trạng thái | Dùng `<Pill tone>`, không tự ghép class |
| Thẻ số liệu | Màu nằm ở ô biểu tượng và vạch nhấn. Con số dùng màu chữ thường; riêng số "Cần hậu kiểm" lớn hơn 0 dùng màu danger |
| Thẻ chỉ đếm số, không nói trạng thái (Tổng lượt thi, Người dùng, Thao tác, Phiên làm việc) | `sky` hoặc `slate`. Không dùng amber, emerald, rose |
| Ô trong bảng | Màu chữ thường. Chỉ ô chứa lỗi hoặc bất thường dùng danger |
| Nút chính, một nút mỗi nhóm | Nền `#0284c7`, chữ trắng |
| Cặp nút Sửa và Xóa ở đầu trang chi tiết (kỳ thi, cơ sở, khu vực) | `Action` với tone `softBrand` cho Sửa, `softDanger` cho Xóa: nền nhạt, chữ bậc 700 |
| Nút xóa khác | Chữ rose. Nút xác nhận xóa: nền `bg-rose-600`, chữ trắng |
| Nút khác (Làm mới, Xuất Excel, Đóng, Hủy) | Nền, viền, chữ trung tính. Biểu tượng slate; riêng biểu tượng xuất file và Gán camera dùng `text-[#0284c7] dark:text-ioc-accent` |
| Mục đang chọn, bộ lọc đang bật, focus | brand, kể cả khi mục đó tên là "Đang diễn ra" |
| Lỗi nhập liệu, dấu `*` bắt buộc | Dùng `FieldError`, `INVALID`, `REQUIRED`. Giữ `ioc-danger` ở các chỗ này |
| Thanh tiến độ | brand khi chưa đủ, success khi đủ 100%. Không đổi màu ở mốc 80% |
| Nhóm nhật ký (`LOG_GROUPS`) | Cả 5 nhóm `neutral`, vì là loại thao tác chứ không phải trạng thái |
| Chấm, biểu đồ | Luôn có chữ hoặc chú giải đi kèm |

## 6. Màu phân loại

Dùng cho ô biểu tượng để phân biệt loại, không nói tốt xấu: `ICON_TONE`, `STAGE_TONE`, `KIND_TONE`, `VEHICLE_TONE`.

| Loại | Họ màu |
|---|---|
| Đơn vị, cơ sở, kỳ thi, ô tô | sky |
| Sân, bài sa hình, bài thực hành, xe máy | teal |
| Xe tập lái, bài đường trường | purple |
| Phòng, bài lý thuyết | slate |

Không dùng emerald, amber, rose, red cho phân loại. Khóa `teal` trong `ICON_TONE` phải ra màu teal, không phải emerald. Purple không dùng cho trạng thái.

## 7. Ngoại lệ, không sửa

- `screens/ClassicScreens.jsx`, `exam.css`: màn cũ, không còn dùng.
- `components/ReportPreview.jsx`: tờ giấy luôn nền trắng, không thêm `dark:`. Vệt vàng đánh dấu kết quả tìm kiếm giữ nguyên. Báo cáo đếm `chua_du` ở cột riêng "Chưa đủ căn cứ" màu vàng (amber), không gộp vào `hau_kiem` (rose). Ở bảng tổng hợp chỉ tô màu số lớn hơn 0 của hai cột này.
- `screens/LiveScreen.jsx`, `components/LiveCell.jsx`, phần khung hình của `components/VideoDialog.jsx`: nền luôn tối. Giữ nền; chấm trạng thái vẫn theo mục 4 và được dùng bậc 400 cho rõ.
- Biểu tượng thời tiết, ảnh đại diện, màu bóng đổ.
- Số đếm màu đỏ trên menu (`bg-rose-600`) và chuông (`bg-ioc-badge-crit`).
- `ExamLayout.jsx`: sidebar nền xanh rất nhạt `sky-50` (tối: `ioc-panel`). Không dùng nền xanh đậm phủ kín, không dùng vạch màu bên trái mục đang chọn. Màu theo bảng sau:

  | Phần tử | Sáng | Tối |
  |---|---|---|
  | Mục thường | chữ `slate-700`, biểu tượng `slate-500` | `ioc-muted` |
  | Rê chuột | nền `sky-100`, chữ `slate-900` | nền `ioc-panel2`, chữ `ioc-text` |
  | Đang chọn | nền `sky-200/70`, chữ `sky-800`, biểu tượng `sky-700` | nền `ioc-accent-bg`, chữ và biểu tượng `ioc-accent` |
  | Tên nhóm | `slate-600` | `ioc-muted` |

## 8. Lệnh quét

Chạy từ gốc dự án. Kết quả là danh sách cần xem, không phải danh sách lỗi.

```bash
# Dùng red thay vì rose
grep -rnE '(text|bg|border|ring)-red-[0-9]+' src/features/exam --include='*.jsx' --exclude='ClassicScreens.jsx'
# Mã màu viết thẳng
grep -rnE '#[0-9a-fA-F]{6}' src/features/exam --include='*.jsx' --exclude='ClassicScreens.jsx'
# Token đỏ, xanh lá ngoài ô nhập liệu
grep -rnE 'ioc-(danger|ok|warn)' src/features/exam --include='*.jsx' --exclude='ClassicScreens.jsx'
# Màu có ý nghĩa viết trực tiếp trong màn
grep -rnE '(text|bg|border)-(emerald|green|amber|orange|rose|purple|violet|teal)-[0-9]+' src/features/exam --include='*.jsx' --exclude='ClassicScreens.jsx'
# Nơi gán tone
grep -rnE "tone[:=]|_TONE|TONE\b" src/features/exam --include='*.jsx' --include='*.js' --exclude='ClassicScreens.jsx'
```

Cách đổi thường gặp:
- `red-N` → `rose-N`, giữ nguyên bậc và phần `dark:`.
- `ioc-danger` ngoài ô nhập liệu → `text-rose-700 dark:text-rose-300`. Lỗi của file hoặc dòng nhập cũng tính là lỗi nhập liệu, giữ nguyên.
- `ioc-ok` → `text-emerald-700 dark:text-emerald-300`, vì `ioc-ok` quá tối ở chế độ tối.
- `#0f8540`, `#22c55e`, `#22b573` → class emerald theo vai trò ở mục 3.
- `text-[#0284c7]` trên **chữ** → `text-sky-700`. Trên biểu tượng thì giữ.

## 9. Kiểm tra sau khi sửa

1. `npm run build` chạy qua.
2. Lệnh quét `red` không còn kết quả.
3. Mọi map ở mục 4 khớp bảng. Đọc lại từng map, không chỉ dựa vào grep.
4. `git diff` chỉ có thay đổi về màu.
5. Nếu mở được ứng dụng: xem Dashboard, Kỳ thi, Lịch sử nhận diện, Hậu kiểm, Camera, Báo cáo ở cả chế độ sáng và tối. Không mở được thì nói rõ là chưa xem.

## 10. Báo cáo

- **Đã sửa**: file, màu cũ → màu mới, lý do (dẫn số mục).
- **Giữ nguyên vì chưa rõ**: file, chỗ nào, cần người quyết định điều gì.
- **Chưa kiểm tra được**: nếu có.

Không commit nếu chưa được yêu cầu.
