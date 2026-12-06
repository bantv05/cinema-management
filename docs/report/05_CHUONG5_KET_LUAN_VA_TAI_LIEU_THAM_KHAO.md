# CHƯƠNG 5: KẾT LUẬN, HẠN CHẾ VÀ HƯỚNG PHÁT TRIỂN

## 5.1. Kết quả đạt được

Qua quá trình phân tích yêu cầu, thiết kế cơ sở dữ liệu, lập trình và kiểm chứng sản phẩm, đồ án đã xây dựng hoàn chỉnh hệ thống **Quản lý rạp chiếu phim và đặt vé trực tuyến (Cinemê)** đáp ứng các mục tiêu đề ra ban đầu:

- **Về mặt kiến trúc và cơ sở dữ liệu:** Xây dựng cơ sở dữ liệu quan hệ trên PostgreSQL gồm 19 bảng (16 bảng đang vận hành chính và 3 bảng thiết kế sẵn cho hướng mở rộng), tách rõ các module nghiệp vụ ở Backend Spring Boot 4.1.1 và phân hệ giao diện ở Frontend Next.js 16.3.6.
- **Về nghiệp vụ khách hàng:** Hoàn thiện luồng trải nghiệm khép kín từ tra cứu phim, xem trailer trực tiếp, lọc lịch chiếu theo rạp/ngày, chọn ghế theo sơ đồ phòng thực tế (Thường, VIP, Couple, lối đi), thanh toán trực tuyến qua cổng VNPay Sandbox có xác thực `HMAC-SHA512`, nhận vé điện tử kèm mã QR qua Gmail và tra cứu lịch sử vé tại `/portfolio`.
- **Về xử lý bài toán đồng thời và thời gian thực:** Giải quyết tình huống nhiều người cùng chọn chung ghế bằng khóa bi quan `PESSIMISTIC_WRITE` sắp xếp theo ID tăng dần kết hợp cơ chế *thanh toán trước nhận ghế trước*, tự động hủy các đơn `PENDING` bị trùng ghế và đẩy cập nhật qua WebSocket STOMP để thông báo, chuyển hướng khách thanh toán sau về chọn ghế khác. Đồng thời, khóa bản ghi phòng chiếu khi tạo/sửa suất chiếu giúp tránh phát sinh lịch chiếu chồng lấn.
- **Về nghiệp vụ quản trị:** Xây dựng đầy đủ các công cụ vận hành cốt lõi cho quản trị viên gồm Dashboard thống kê doanh thu/vé/lấp đầy ghế, quản lý phim và thể loại, quản lý cụm rạp và phòng chiếu, trình thiết kế sơ đồ ghế trực quan, công cụ lập lịch suất chiếu (thủ công và đề xuất tự động xen kẽ né giờ đã kín), quản lý đơn đặt vé và quản lý phân quyền người dùng.

---

## 5.2. Hạn chế còn tồn tại

Đối chiếu thẳng thắn với mã nguồn hiện tại, hệ thống vẫn còn một số hạn chế cần tiếp tục khắc phục trong giai đoạn phát triển tiếp theo:

1. **Chưa tích hợp Message Queue / Cache phân tán (RabbitMQ, Redis):** Tác vụ hủy đơn quá hạn và đồng bộ trạng thái đang chạy bằng Spring `@Scheduled` trên một tiến trình duy nhất. Khi triển khai nhiều bản sao Backend (horizontal scaling), cần cơ chế khóa phân tán (như ShedLock) hoặc hàng đợi tin nhắn (RabbitMQ) để tránh chạy trùng tác vụ.
2. **Một số chức năng mới dừng ở tầng Backend hoặc trang khung (Placeholder):**
   - API đăng nhập Google (`POST /auth/google`) và làm mới phiên (`POST /auth/refresh`) đã cài đặt đầy đủ ở Backend nhưng chưa nối hoàn chỉnh vào nút bấm đăng nhập Google và bộ chặn tự động làm mới token (`401 interceptor`) phía Frontend.
   - Các đường dẫn `/admin/revenue`, `/admin/scheduling`, `/admin/payments` và `/admin/roles` trên Frontend hiện là trang khung (`AdminPlaceholder`); các tính năng tương ứng hiện đang tích hợp gọn trong `/admin`, `/admin/showtimes` và `/admin/bookings`.
   - Tính năng gửi đánh giá phim (`POST /movies/{id}/reviews`), hiển thị bình luận trên trang chi tiết phim, và quản trị CRUD loại ghế (`/seat-types`) trên giao diện Admin chưa được bổ sung.
3. **Một số điểm cần tăng cường bảo mật khi đưa vào vận hành thực tế:**
   - Endpoint `POST /api/v1/payment/create-vnpay-url` hiện đang mở `permitAll()` trong `SecurityConfig` và cho phép đọc `userId` từ body; cần siết lại chỉ cho vai trò `CUSTOMER` và chỉ lấy định danh người dùng từ JWT.
   - Route Handler `POST /api/upload` trên Next.js hiện lưu ảnh poster trực tiếp vào thư mục cục bộ `public/image/poster/` và chưa kiểm tra quyền `ADMIN`, định dạng MIME hay giới hạn dung lượng tệp.
4. **Chưa có bộ kiểm thử tự động đầy đủ:** Hệ thống mới kiểm chứng qua biên dịch (`mvnw test-compile`, `tsc --noEmit`) và kiểm thử thủ công theo kịch bản; chưa viết bộ Unit Test và Integration Test tự động bao phủ toàn bộ các tầng Service/Controller.

---

## 5.3. Hướng phát triển trong tương lai

Để hoàn thiện hệ thống theo hướng triển khai thực tế tại cụm rạp, em đề xuất các hướng mở rộng sau:

- **Hoàn thiện bảo mật và trải nghiệm xác thực:** Gắn hoàn chỉnh Google Sign-In và cơ chế tự động gia hạn Access Token qua `POST /auth/refresh` phía Frontend; siết chặt quyền truy cập cho `POST /api/v1/payment/create-vnpay-url`; chuyển lưu trữ ảnh poster sang dịch vụ đám mây (Cloudinary hoặc S3) có kiểm tra quyền `ADMIN` và định dạng tệp.
- **Mở rộng nghiệp vụ rạp chiếu phim:** Xây dựng màn hình quét mã QR check-in vé tại quầy dành cho vai trò `STAFF` (cập nhật `is_checked_in` và `checked_in_at` trên bảng `tickets`); bổ sung đặt combo bắp nước, mã giảm giá (voucher) và chức năng đánh giá phim sau khi xem.
- **Hoàn thiện các trang quản trị chuyên sâu:** Xây dựng báo cáo doanh thu chi tiết xuất Excel/PDF tại `/admin/revenue`, tận dụng hai bảng `golden_hour_configs` và `schedule_generation_logs` để phát triển thuật toán gợi ý lịch chiếu theo trọng số giờ vàng tại `/admin/scheduling`, và ghi nhận lịch sử gửi thông báo vào bảng `notifications`.
- **Nâng cấp hạ tầng triển khai và kiểm thử:** Viết bộ kiểm thử tự động (JUnit 5, Testcontainers PostgreSQL), đóng gói Docker Compose (Backend + Frontend + PostgreSQL) và thiết lập pipeline CI/CD kiểm tra tự động trước khi triển khai.

---

## TÀI LIỆU THAM KHẢO

[1] Spring Projects, *Spring Boot Reference Documentation*, https://docs.spring.io/spring-boot/index.html (truy cập 2026).

[2] Spring Projects, *Spring Security Reference — OAuth 2.0 Resource Server & JWT*, https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html (truy cập 2026).

[3] Spring Projects, *Spring Framework Documentation — WebSocket & STOMP Support*, https://docs.spring.io/spring-framework/reference/web/websocket/stomp.html (truy cập 2026).

[4] Spring Projects, *Spring Data JPA Reference Documentation*, https://docs.spring.io/spring-data/jpa/reference/ (truy cập 2026).

[5] PostgreSQL Global Development Group, *PostgreSQL Documentation — Explicit Locking & Concurrency Control*, https://www.postgresql.org/docs/current/mvcc.html (truy cập 2026).

[6] Vercel, *Next.js Documentation (App Router)*, https://nextjs.org/docs (truy cập 2026).

[7] Meta Open Source, *React Documentation*, https://react.dev/ (truy cập 2026).

[8] VNPay, *Tài liệu tích hợp Cổng thanh toán VNPAY (Phiên bản 2.1.0)*, https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html (truy cập 2026).

[9] ZXing Project, *ZXing ("Zebra Crossing") Barcode Scanning & QR Code Generation Library*, https://github.com/zxing/zxing (truy cập 2026).

[10] STOMP Protocol Specification, *STOMP Protocol Specification, Version 1.2*, https://stomp.github.io/stomp-specification-1.2.html (truy cập 2026).
