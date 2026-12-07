# Mini Trip Booking

Ứng dụng đặt vé chuyến xe tối giản dùng Node.js, Express (in-memory) và Vanilla HTML/CSS/JS.

## Lệnh chạy nhanh

```bash
npm install
npm start
npm test
```

Sau khi chạy `npm start`, truy cập `http://localhost:3000`.

## Kiến trúc & Tách lớp

- `src/data/store.js`: Lưu dữ liệu mẫu in-memory (`rides`, `bookings`, `idempotencyMap`) và hàm `resetData()` phục vụ unit test.
- `src/services/bookingService.js`: Chứa toàn bộ logic nghiệp vụ thuần túy, hoàn toàn không phụ thuộc `req`/`res`, dùng `AppError` (kèm `statusCode`) để báo lỗi nghiệp vụ chuẩn xác.
- `src/server.js`: Lớp HTTP chỉ nhận request, gọi `bookingService`, trả status/JSON, serve thư mục tĩnh `public/` và xử lý lỗi tập trung qua error middleware.
- `public/index.html` & `public/app.js`: Giao diện người dùng gọi API qua `fetch`, render DOM an toàn bằng `textContent`.

## Chống gửi trùng & Xử lý Concurrency

- **Chống gửi trùng (Duplicate Submission):**
  - **Frontend:** Khóa nút `Đặt ghế` (`disabled`) kèm cờ `isSubmitting` ngay khi gửi request; đồng thời gắn header `Idempotency-Key` cho mỗi lần thao tác.
  - **Backend:** Lưu `Idempotency-Key` vào `idempotencyMap` sau khi đặt thành công; nếu client gửi lại cùng key và cùng payload (ví dụ retry do rớt mạng), server trả lại đơn cũ (`201`) mà không trừ ghế lần hai.
- **Chống tranh chấp ghế (Race Condition) khi lên Database thực tế:**
  - Với in-memory single-thread hiện tại, kiểm tra `availableSeats >= seats` và trừ ghế diễn ra đồng bộ nên không bị xen ngang.
  - Khi mở rộng lên PostgreSQL/MySQL với nhiều request song song, cần bọc trong Database Transaction và áp dụng một trong hai cách:
    1. **Atomic Update (khuyên dùng):** `UPDATE rides SET available_seats = available_seats - $seats WHERE id = $rideId AND available_seats >= $seats RETURNING *;` — nếu số dòng ảnh hưởng bằng 0 thì trả `409 Conflict`.
    2. **Pessimistic Locking:** `SELECT available_seats FROM rides WHERE id = $rideId FOR UPDATE;` trong transaction để khóa dòng chuyến xe đến khi commit xong.

## Kê khai sử dụng AI

- **Phần AI hỗ trợ:** Gợi ý khung cấu trúc thư mục, boilerplate Express server, template giao diện HTML/CSS tối giản và khung test `node:test`.
- **Phần ứng viên trực tiếp kiểm tra & điều chỉnh:** Rà soát chặt chẽ toàn bộ điều kiện validation (`Number.isInteger`, khoảng ghế `1..4`, lọc đúng phần điểm đến sau dấu `-`), thứ tự kiểm tra `Idempotency-Key` trước bước kiểm tra số ghế còn lại, cơ chế hoàn ghế không trùng lặp khi hủy đơn, và chạy kiểm chứng đủ 6 kịch bản unit test cùng API thực tế.
