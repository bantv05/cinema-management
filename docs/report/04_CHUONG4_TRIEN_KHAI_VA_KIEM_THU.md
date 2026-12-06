# CHƯƠNG 4: TRIỂN KHAI HỆ THỐNG VÀ KIỂM THỬ

## 4.1. Tổ chức mã nguồn thực tế

Toàn bộ mã nguồn dự án được quản lý trong thư mục gốc `DATN_TrinhVanBan_22CT3`, chia làm 3 phần chính:

```text
DATN_TrinhVanBan_22CT3/
├── backend/cinema-booking/                  # Spring Boot 4.1.1 (Java 17, Maven)
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/example/cinemabooking/
│       │   ├── CinemaBookingApplication.java
│       │   ├── common/                      # config, dto, entity, enums, exception, security
│       │   ├── config/                      # VNPayConfig (helper lấy IP)
│       │   ├── service/                     # EmailService (ZXing QR + SMTP MIME CID)
│       │   └── modules/
│       │       ├── auth/                    # AuthController, AdminUserController, JWT, Google
│       │       ├── movie/                   # MovieController, CategoryController, MovieStatusScheduler
│       │       ├── cinema/                  # CinemaController, RoomController, SeatController, SeatTypeController
│       │       ├── showtime/                # ShowtimeController, ShowtimeService (room lock + sinh ghế)
│       │       ├── booking/                 # BookingController, SeatHoldController, PaymentController,
│       │       │                            # AdminBookingController, SeatWebSocketPublisher, BookingExpiryScheduler
│       │       ├── dashboard/               # DashboardController, DashboardService
│       │       ├── notification/            # Entity Notification (dự phòng mở rộng)
│       │       └── schedule/                # Entity GoldenHourConfig, ScheduleGenerationLog (dự phòng mở rộng)
│       └── resources/
│           ├── application.properties
│           └── templates/ticket-template.html
├── frontend/                                # Next.js 16.3.6 (App Router, React 19, TypeScript)
│   ├── next.config.ts                       # Rewrite /api/v1/:path* -> ${BACKEND_URL}/:path*
│   ├── proxy.ts                             # Bảo vệ tuyến /admin/**
│   ├── hooks/useSeatWebSocket.ts            # STOMP WebSocket thuần
│   ├── lib/                                 # apiClient.ts, upload.ts, auth/{session,tokenStorage,serverSession}.ts
│   ├── services/                            # 11 tệp gọi API (auth, booking, movie, showtime, cinema, room, ...)
│   └── app/
│       ├── (client)/                        # Các tuyến giao diện Khách hàng
│       ├── admin/                           # Đăng nhập Admin và phân hệ Quản trị
│       ├── api/upload/route.ts              # Route Handler tải poster phim
│       └── modules/{client,admin}/          # Các component và trang chức năng
└── docs/
    ├── api/                                 # API_DOCUMENTATION.md, Postman Collection
    ├── database/                            # data.sql, erd.pgerd
    └── report/                              # Bộ tài liệu báo cáo đồ án
```

---

## 4.2. Triển khai các chức năng chính

### 4.2.1. Phân hệ Khách hàng (Client)

Giao diện khách hàng sử dụng tông nền tối kết hợp sắc cam nhận diện của Cinemê, áp dụng phông chữ `Poppins` và bố cục tương thích trên cả màn hình máy tính lẫn thiết bị di động (`ClientHeader`, `ClientNavigation`, `ClientFooter`).

1. **Trang chủ (`/`) và Khám phá phim (`/movies`):**
   - Banner lớn (`HeroBanner`) tự động chuyển giữa tối đa 5 phim đang chiếu, cho phép mở trực tiếp cửa sổ xem trailer YouTube (`TrailerModal`) ngay trên trang.
   - Hiển thị danh mục *Phim Nổi Bật* (xếp hạng theo điểm đánh giá), *Phim Đang Chiếu*, *Phim Sắp Chiếu* và thanh tìm kiếm phim theo tên, đạo diễn hoặc diễn viên.
   - Trang `/movies` hỗ trợ chuyển tab trạng thái, tìm kiếm phía máy chủ có phân trang và lọc nhanh theo thể loại (`GET /categories`).
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.1 — Giao diện Trang chủ Cinemê]*
2. **Chi tiết phim (`/movies/[id]`), Lịch chiếu (`/showtimes`) và Cụm rạp (`/cinemas`):**
   - Trang chi tiết hiển thị poster, độ tuổi, thời lượng, đạo diễn, danh sách diễn viên rõ ràng, nút mở trailer popup và danh sách suất chiếu theo 10 ngày sắp tới chia theo cụm rạp.
   - Trang `/showtimes` hiển thị bảng lịch chiếu theo ngày gom theo từng phim và rạp, tự động vô hiệu hóa các suất đã quá giờ hoặc hết ghế.
   - Trang `/cinemas` liệt kê danh sách cụm rạp kèm bản đồ Google Maps trực quan.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.2 — Trang Chi tiết phim & Popup xem Trailer]*
3. **Chọn ghế thời gian thực (`/booking/[showtimeId]`):**
   - Hiển thị sơ đồ ghế trực quan đúng theo cấu trúc từng phòng (ghế Thường, ghế VIP, ghế Couple rộng 2 ô với `seatSpan = 2` và các khoảng lối đi), hỗ trợ phóng to/thu nhỏ từ 70% đến 130%, giới hạn chọn tối đa 8 ghế mỗi đơn và tự động cộng tổng tiền.
   - Lắng nghe WebSocket STOMP (`/topic/showtime/{showtimeId}/seats`) và polling dự phòng 10 giây; nếu ghế đang chọn vừa bị khách khác mua, hệ thống tự bỏ chọn và thông báo rõ tên ghế.
   - Khi nhấn **Tiếp tục**, hộp thoại xác nhận độ tuổi xuất hiện; nếu khách chưa đăng nhập thì mở `AuthModal` ngay tại chỗ, sau đó gọi `POST /bookings` và chuyển sang màn hình thanh toán.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.3 — Màn hình Chọn ghế theo sơ đồ phòng chiếu]*
4. **Thanh toán VNPay (`/payment/[bookingId]`, `/payment-result`) và Xử lý trùng ghế song song:**
   - Hiển thị thông tin suất chiếu, chi tiết giá từng ghế, mã đơn và đồng hồ đếm ngược 5 phút theo trường `expiredAt` từ Backend.
   - Khi nhấn **Thanh toán VNPay**, hệ thống gọi `POST /api/v1/payment/create-vnpay-url` để kiểm tra ghế lần cuối và chuyển hướng sang cổng VNPay Sandbox (kiểm thử với thẻ NCB mẫu `9704198526191432198`, OTP `123456`).
   - Trường hợp hai khách hàng cùng đang mở màn hình thanh toán cho chung một cặp ghế: ngay khi khách A hoàn tất thanh toán, khách B lập tức nhận sự kiện WebSocket `SEAT_BOOKED` (hoặc polling trạng thái `CANCELLED`), hiển thị thông báo **"Ghế đã có người đặt"** và tự động quay về `/booking/[showtimeId]` sau 2,5 giây để chọn ghế khác.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.4 — Demo 2 cửa sổ song song: Khách A thanh toán thành công và Khách B nhận thông báo trùng ghế]*
5. **Email vé điện tử QR và Trang cá nhân (`/portfolio`):**
   - Ngay sau khi thanh toán thành công, khách hàng nhận email `[Cinemê] Xác Nhận Vé Điện Tử Xem Phim` qua Gmail với đầy đủ thông tin vé và ảnh mã QR rõ nét (`cid:qrCodeImage`).
   - Tại `/portfolio`, khách hàng xem thông tin tài khoản, lọc lịch sử đặt vé theo trạng thái (*Tất cả*, *Đã thanh toán*, *Chờ thanh toán*, *Đã hủy*, *Hết hạn*), hủy nhanh đơn đang chờ thanh toán hoặc bấm **Xem vé** để mở hộp thoại chứa mã QR.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.5 — Email vé điện tử kèm mã QR và trang Quản lý vé cá nhân `/portfolio`]*

### 4.2.2. Phân hệ Quản trị viên (Admin)

1. **Đăng nhập quản trị (`/admin/login`) và Dashboard (`/admin`):**
   - Trang đăng nhập thiết kế gọn gàng, chỉ chấp nhận tài khoản `ADMIN`.
   - Trang Dashboard hiển thị 4 thẻ chỉ số KPI (Tổng doanh thu, Vé đã bán, Tổng khách hàng, Tỷ lệ lấp đầy), số lượng phim đang/sắp chiếu, biểu đồ doanh thu – vé theo ngày/tháng, top 5 phim bán chạy và danh sách hoạt động gần đây, hỗ trợ chuyển nhanh khoảng thời gian `7 ngày` / `Tháng này` / `Năm nay`.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.6 — Giao diện Đăng nhập Admin và Dashboard thống kê]*
2. **Quản lý Phim (`/admin/movies`) và Thể loại (`/admin/movie-config`):**
   - Hỗ trợ tìm kiếm, lọc theo trạng thái, thêm/sửa phim kèm tải ảnh poster trực tiếp qua `POST /api/upload`, nhập link trailer YouTube, danh sách diễn viên và ngừng chiếu mềm (`ENDED`).
   - Trang cấu hình thể loại cho phép thêm, đổi tên trực tiếp và xóa thể loại khi chưa gắn vào phim nào.
3. **Quản lý Rạp (`/admin/cinemas`), Phòng chiếu (`/admin/rooms`) và Thiết kế Sơ đồ ghế (`/admin/rooms/[roomId]/seat-map`):**
   - Quản lý thông tin cụm rạp (địa chỉ, hotline, tọa độ) và danh sách phòng chiếu theo từng rạp.
   - Trình thiết kế sơ đồ ghế trực quan (`SeatMapEditor`) cho phép tùy chỉnh kích thước hàng/cột, vẽ trực tiếp ghế Thường, VIP, Couple (tự chiếm 2 ô), lối đi hoặc xóa ô; cảnh báo nếu rời trang khi chưa lưu và tự cập nhật sức chứa phòng sau khi lưu.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.7 — Trình Thiết kế sơ đồ ghế phòng chiếu]*
4. **Quản lý Suất chiếu (`/admin/showtimes`):**
   - Lọc suất chiếu theo từ khóa, cụm rạp, phòng, ngôn ngữ, khoảng ngày và trạng thái.
   - Hộp thoại **Tạo suất chiếu** (`CreateShowtimeModal`) hỗ trợ hai chế độ:
     - *Tạo tự động:* quản trị viên tự tích chọn các phim muốn xếp lịch, chọn khoảng ngày và khung giờ hoạt động; khi nhấn **Tạo đề xuất**, hệ thống tải các suất chiếu đã tồn tại trong CSDL của rạp để tránh trùng giờ, tự lọc theo ngày khởi chiếu/ngừng chiếu và sắp xếp **xen kẽ** các phim giữa các suất (cách nhau 15 phút dọn phòng).
     - *Tạo thủ công:* thêm từng suất theo phòng/ngày/giờ, tự kiểm tra trùng lịch ngay trên lưới xem trước và tại Backend trước khi lưu.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.8 — Giao diện Tạo suất chiếu tự động xen kẽ và cảnh báo trùng giờ]*
5. **Quản lý Đơn đặt vé (`/admin/bookings`) và Người dùng (`/admin/users`):**
   - Tra cứu đơn đặt vé theo mã đơn, thông tin khách, trạng thái, cụm rạp, khoảng ngày và xem chi tiết ghế, mã vé, trạng thái giao dịch VNPay trong `BookingDetailModal`.
   - Quản lý tài khoản người dùng với các bộ lọc vai trò/trạng thái, hỗ trợ khóa/mở khóa và thay đổi vai trò có kiểm tra bảo vệ tài khoản quản trị cuối cùng.
   - *[CẦN CHÈN ẢNH CHỤP MÀN HÌNH: Hình 4.9 — Quản lý Đơn đặt vé và Quản lý Người dùng]*

---

## 4.3. Kiểm thử hệ thống

### 4.3.1. Kiểm chứng biên dịch và kiểm tra kiểu tĩnh

Trong quá trình hoàn thiện mã nguồn, em đã thực hiện kiểm tra biên dịch trên cả hai phân hệ:

| Hạng mục kiểm chứng | Lệnh thực thi | Kết quả thực tế |
|---|---|---|
| Biên dịch Backend Java 17 / Spring Boot | `.\mvnw.cmd test-compile` (trong `backend/cinema-booking`) | **BUILD SUCCESS** — biên dịch thành công 186 tệp nguồn, 0 lỗi biên dịch. |
| Kiểm tra kiểu TypeScript Frontend | `npx tsc --noEmit` (trong `frontend`) | **Pass (exit code 0)** — 0 lỗi kiểu dữ liệu. |

> **Lưu ý trung thực:** Dự án hiện chưa xây dựng bộ Unit Test / Integration Test tự động bằng JUnit/MockMvc cho toàn bộ nghiệp vụ; các chức năng chính được kiểm thử theo kịch bản thực tế (Manual End-to-End Testing) trên môi trường cục bộ với PostgreSQL, VNPay Sandbox và Gmail SMTP.

### 4.3.2. Bảng kịch bản kiểm thử các chức năng chính

Bảng dưới đây tổng hợp các kịch bản kiểm thử trọng tâm phục vụ đánh giá hệ thống. Sinh viên cần thực hiện chạy lại từng kịch bản trên bản chạy cuối cùng và lưu ảnh minh chứng vào phụ lục khi nộp báo cáo.

| Mã TC | Chức năng | Các bước thực hiện | Kết quả mong đợi | Ghi chú xác minh |
|---|---|---|---|---|
| TC-01 | Đăng ký & Đăng nhập | Đăng ký tài khoản mới tại `/register`, sau đó đăng nhập lại tại `/login`. | Trả về `201`/`200`, lưu cookie `cb_access_token`, hiển thị tên người dùng trên header. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-02 | Phân quyền truy cập Admin | Đăng nhập bằng tài khoản `CUSTOMER`, truy cập trực tiếp `/admin` hoặc gọi `POST /movies`. | Frontend chuyển hướng về `/admin/login?error=forbidden`; Backend trả `403 Forbidden`. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-03 | Thiết kế sơ đồ ghế | Tạo phòng mới tại `/admin/rooms`, mở `/admin/rooms/{id}/seat-map`, vẽ ghế Thường/VIP/Couple (2 ô) và lối đi, nhấn Lưu. | Lưu thành công (`200 OK`), `totalSeats` tự cập nhật đúng số ghế đặt được (không đếm lối đi). | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-04 | Chặn sửa sơ đồ phòng đã có suất | Mở phòng đã có suất chiếu và thử gọi `PUT /rooms/{id}/seats`. | Hệ thống từ chối (`400 Bad Request`) để bảo toàn dữ liệu suất chiếu. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-05 | Tạo suất chiếu tự động & chống trùng giờ | Tại `/admin/showtimes`, chọn 2–3 phim và nhấn **Tạo đề xuất**, sau đó nhấn **Lưu**; thử thêm thủ công 1 suất trùng khung giờ trong cùng phòng. | Tạo tự động xếp xen kẽ các phim không trùng suất đã có và lưu thành công; tạo thủ công trùng giờ bị chặn và báo lỗi ngắn gọn. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-06 | Đặt vé & Thanh toán VNPay Sandbox | Chọn 2 ghế tại `/booking/{showtimeId}`, bấm **Tiếp tục**, xác nhận độ tuổi, thanh toán qua VNPay Sandbox bằng thẻ NCB test + OTP `123456`. | Trang `/payment-result` báo thành công, đơn chuyển `PAID`, ghế chuyển `BOOKED`, Dashboard cập nhật doanh thu. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-07 | Xử lý 2 khách đặt trùng ghế song song | Mở 2 cửa sổ (Khách A và Khách B) cùng chọn 2 ghế `D08, D09` và cùng sang `/payment/{bookingId}`. Khách A hoàn tất thanh toán VNPay trước. | Khách A nhận vé thành công; Khách B lập tức nhận thông báo ghế đã có người đặt (qua WebSocket) và tự quay về `/booking/{showtimeId}` thấy `D08, D09` đã chuyển màu Đã bán. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-08 | Tự động hủy đơn quá hạn | Tạo đơn `PENDING` tại `/payment/{bookingId}` và không thanh toán cho tới khi đồng hồ 5 phút về `00:00` (sau chu kỳ `BookingExpiryScheduler`). | Giao diện báo hết hạn thanh toán, khóa nút thanh toán; đơn trong `/portfolio` chuyển sang mục **Hết hạn** (`EXPIRED`). | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-09 | Nhận Email vé QR & xem `/portfolio` | Kiểm tra hộp thư Gmail của Khách A sau TC-06 và mở `/portfolio` → bấm **Xem vé**. | Gmail nhận email HTML hiển thị rõ mã QR (`cid:qrCodeImage`); hộp thoại **Xem vé** tại `/portfolio` hiển thị đầy đủ thông tin vé và mã QR. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
| TC-10 | Khóa tài khoản người dùng | Admin khóa tài khoản Khách B tại `/admin/users`, sau đó Khách B thử đăng nhập lại. | Hệ thống từ chối đăng nhập (`403 Forbidden`) với thông báo tài khoản bị khóa. | `[CẦN CHẠY & CHỤP MINH CHỨNG]` |
