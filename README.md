# Mini Trip Booking

Ứng dụng đặt vé chuyến xe tối giản dùng Node.js, Express (in-memory) và HTML/CSS/JS.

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

## Kê khai sử dụng AI

- **Phần AI hỗ trợ:** Gợi ý khung cấu trúc thư mục, template giao diện HTML/CSS tối giản và khung test `node:test`.

