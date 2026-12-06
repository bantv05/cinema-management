# CHƯƠNG 3: THIẾT KẾ HỆ THỐNG

## 3.1. Thiết kế kiến trúc tổng thể

Hệ thống **Cinemê** được thiết kế theo mô hình **Client–Server tách biệt**, trong đó Frontend (Next.js App Router) và Backend (Spring Boot) giao tiếp qua **RESTful API (JSON)** và **WebSocket (STOMP)**.

```mermaid
flowchart TB
    Browser["Trình duyệt người dùng (Khách hàng & Quản trị viên)"]

    subgraph FE["Frontend — Next.js 16.3.6 (Port 3000)"]
        Proxy["proxy.ts & serverSession.ts (Bảo vệ /admin/**)"]
        ClientUI["Phân hệ Khách hàng (app/(client))"]
        AdminUI["Phân hệ Quản trị (app/admin)"]
        Axios["apiClient (Axios + Bearer JWT)"]
        WSClient["useSeatWebSocket (Native WebSocket STOMP)"]
        UploadAPI["Route Handler POST /api/upload"]
    end

    subgraph BE["Backend — Spring Boot 4.1.1 / Java 17 (Port 8080)"]
        Security["Spring Security + Nimbus JWT (HS256)"]
        Controllers["REST Controllers (auth, movie, cinema, showtime, booking, dashboard)"]
        WSBroker["WebSocket STOMP Broker (/ws -> /topic/showtime/{id}/seats)"]
        Services["Tầng Service (@Transactional + Pessimistic Lock)"]
        Schedulers["Spring @Scheduled (BookingExpiryScheduler, MovieStatusScheduler)"]
        AsyncMail["@Async EmailTicketService + ZXing QR"]
        Repos["Spring Data JPA Repositories"]
    end

    DB[("PostgreSQL (cinema_booking_db — 19 bảng)")]
    VNPay["Cổng thanh toán VNPay Sandbox"]
    SMTP["Gmail SMTP Server (TLS 587)"]
    GoogleJWK["Google OAuth2 JWK Endpoint"]

    Browser --> Proxy
    Browser --> ClientUI
    Browser --> AdminUI
    ClientUI --> Axios
    AdminUI --> Axios
    AdminUI --> UploadAPI
    ClientUI --> WSClient

    Axios -- "HTTP REST / JSON" --> Security
    WSClient -- "WS STOMP /ws" --> WSBroker
    Security --> Controllers
    Controllers --> Services
    Services --> WSBroker
    Services --> AsyncMail
    Services --> Repos
    Schedulers --> Services
    Repos --> DB

    Services -- "HMAC-SHA512 URL / Callback" --> VNPay
    VNPay -- "Return URL & IPN" --> Controllers
    AsyncMail -- "MIME Inline CID QR" --> SMTP
    Services -- "Verify ID Token" --> GoogleJWK
```

### Tổ chức phân tầng tại Backend (Modular Monolith)
Thay vì tách nhiều dịch vụ phân tán gây phức tạp vận hành ở quy mô đồ án, em tổ chức Backend theo kiến trúc **Modular Monolith** trong gói `com.example.cinemabooking`:

- **`common/`**: chứa các thành phần dùng chung gồm cấu hình (`JpaAuditingConfig`, `SchedulingConfig`, `WebSocketConfig`), lớp thực thể nền (`BaseEntity`), 14 `enum`, phản hồi chuẩn (`ApiResponse`, `PageResponse`), xử lý ngoại lệ tập trung (`GlobalExceptionHandler`, `ResourceNotFoundException`, `DuplicateResourceException`, `BadRequestException`, `ServiceUnavailableException`) và tầng bảo mật (`SecurityConfig`, `JwtTokenProvider`, `JwtProperties`, `TokenUtils`, `SecurityExceptionHandler`).
- **`modules/`**: chia theo miền nghiệp vụ (`auth`, `movie`, `cinema`, `showtime`, `booking`, `dashboard`, cùng 2 gói thực thể dự phòng `notification` và `schedule`). Mỗi module đang hoạt động tách rõ 6 lớp: `entity`, `repository`, `dto`, `mapper`, `service` (interface + `impl`) và `controller`.
- **`service/EmailService.java`**: dịch vụ dùng chung tạo ảnh QR bằng ZXing và gửi email HTML qua `JavaMailSender`.

---

## 3.2. Thiết kế cơ sở dữ liệu

Cơ sở dữ liệu `cinema_booking_db` trên PostgreSQL gồm **19 bảng**, tất cả các thực thể đều kế thừa `BaseEntity` có 3 cột chung: `id` (`BIGSERIAL`, khóa chính), `created_at` (`TIMESTAMP`, tự sinh bởi `@CreatedDate`) và `updated_at` (`TIMESTAMP`, tự cập nhật bởi `@LastModifiedDate`).

### 3.2.1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "sở hữu"
    users ||--o{ reviews : "viết"
    users ||--o{ bookings : "tạo"
    users ||--o{ showtime_seats : "khóa/đặt"
    users ||--o{ notifications : "nhận"

    movies ||--o{ movie_categories : "thuộc"
    categories ||--o{ movie_categories : "gắn với"
    movies ||--o{ reviews : "có"
    movies ||--o{ showtimes : "được chiếu"
    movies ||--o{ schedule_generation_logs : "đề xuất"

    cinemas ||--o{ rooms : "chứa"
    rooms ||--o{ seats : "gồm"
    seat_types ||--o{ seats : "phân loại"
    rooms ||--o{ showtimes : "tổ chức"
    rooms ||--o{ schedule_generation_logs : "đề xuất"

    showtimes ||--o{ showtime_seats : "sinh ghế"
    seats ||--o{ showtime_seats : "ánh xạ"
    showtimes ||--o{ bookings : "có đơn"

    bookings ||--o{ booking_seats : "chứa ghế"
    showtime_seats ||--o{ booking_seats : "tham chiếu"
    booking_seats ||--o| tickets : "phát hành"
    bookings ||--o{ payments : "thanh toán"
    bookings ||--o{ notifications : "thông báo"
```

### 3.2.2. Mô tả chi tiết 19 bảng dữ liệu

#### A. Nhóm 16 bảng đang vận hành chính trong ứng dụng

| STT | Tên bảng | Khóa ngoại / Ràng buộc quan trọng | Mục đích lưu trữ |
|---|---|---|---|
| 1 | `users` | `UNIQUE(email)`, `UNIQUE(google_id)` | Lưu tài khoản người dùng (`full_name`, `email`, `password` BCrypt, `phone`, `avatar_url`, `provider`, `role`, `status`). |
| 2 | `refresh_tokens` | FK `user_id → users(id)`, `UNIQUE(token)` (64 ký tự) | Lưu giá trị băm `SHA-256` của Refresh Token và thời điểm hết hạn `expiry_date`. |
| 3 | `categories` | `UNIQUE(name)` | Danh mục thể loại phim (Kinh dị, Hành động, Hài...). |
| 4 | `movies` | — | Thông tin phim (`title`, `description` TEXT, `duration_minutes`, `release_date`, `end_date`, `poster_url`, `trailer_url`, `director`, `cast_list` TEXT, `language`, `subtitle`, `age_rating`, `average_rating`, `status`). |
| 5 | `movie_categories` | FK `movie_id`, `category_id`; `UNIQUE(movie_id, category_id)` | Bảng trung gian liên kết nhiều–nhiều giữa phim và thể loại. |
| 6 | `reviews` | FK `movie_id`, `user_id`; `UNIQUE(movie_id, user_id)`, `rating` 1–5 | Lưu đánh giá của người dùng cho từng phim (mỗi user tối đa 1 đánh giá/phim). |
| 7 | `cinemas` | — | Thông tin cụm rạp (`name`, `address`, `city`, `hotline`, `latitude`, `longitude`, `status`). |
| 8 | `rooms` | FK `cinema_id → cinemas(id)` | Thông tin phòng chiếu (`name`, `total_rows`, `total_columns`, `total_seats`, `status`). |
| 9 | `seat_types` | — | Loại ghế và hệ số giá (`name`, `price_multiplier` `DECIMAL(4,2)`, `color_code`). |
| 10 | `seats` | FK `room_id`, `seat_type_id` (nullable); `UNIQUE(room_id, seat_row, seat_column)` | Sơ đồ ghế vật lý của phòng (`seat_row`, `seat_column`, `seat_span` 1 hoặc 2 cho ghế Couple, `is_aisle`, `status`). |
| 11 | `showtimes` | FK `movie_id`, `room_id`; `INDEX idx_room_time(room_id, start_time, end_time)` | Lịch chiếu phim (`start_time`, `end_time`, `base_price`, `priority_score`, `is_auto_generated`, `status`). |
| 12 | `showtime_seats` | FK `showtime_id`, `seat_id`, `locked_by_user_id`; `UNIQUE(showtime_id, seat_id)` | Bản sao ghế theo từng suất chiếu kèm giá đã nhân hệ số (`price`), `status` (`AVAILABLE`/`LOCKED`/`BOOKED`) và thông tin giữ ghế. |
| 13 | `bookings` | FK `user_id`, `showtime_id`; `UNIQUE(booking_code)` | Đơn đặt vé (`booking_code`, `total_amount`, `status`, `expired_at`, `paid_at`). |
| 14 | `booking_seats` | FK `booking_id`, `showtime_seat_id`; `UNIQUE(booking_id, showtime_seat_id)` | Danh sách ghế trong một đơn đặt vé và giá từng ghế. Ràng buộc `UNIQUE` theo cặp `(booking_id, showtime_seat_id)` cho phép nhiều đơn `PENDING` cùng chọn ghế trước khi thanh toán. |
| 15 | `payments` | FK `booking_id`; `UNIQUE(txn_ref)` | Lịch sử giao dịch thanh toán (`amount`, `method`, `txn_ref`, `transaction_id`, `status`, `paid_at`). |
| 16 | `tickets` | FK `booking_seat_id` (`UNIQUE`, 1–1); `UNIQUE(ticket_code)` | Vé điện tử phát hành cho từng ghế sau khi thanh toán thành công (`ticket_code`, `qr_code_url`, `issued_at`, `is_checked_in`, `checked_in_at`). |

#### B. Nhóm 3 bảng dự phòng mở rộng (đã tạo Entity trong CSDL, chưa có API riêng)

| STT | Tên bảng | Khóa ngoại | Mục đích thiết kế |
|---|---|---|---|
| 17 | `notifications` | FK `user_id`, `booking_id` | Lưu nhật ký thông báo gửi tới người dùng (hiện email vé được gửi trực tiếp qua `EmailService` mà chưa ghi lịch sử vào bảng này). |
| 18 | `golden_hour_configs` | — | Cấu hình khung giờ vàng và trọng số theo loại ngày (`WEEKDAY`, `WEEKEND`, `HOLIDAY`) cho bài toán tối ưu lịch chiếu nâng cao. |
| 19 | `schedule_generation_logs` | FK `movie_id`, `room_id` | Lưu điểm chấm và trạng thái xung đột khi mở rộng thuật toán chấm điểm lịch chiếu phía Backend. |

### 3.2.3. Danh mục các kiểu liệt kê (`common/enums/`)

Hệ thống sử dụng 14 `Enum` lưu dưới dạng chuỗi (`EnumType.STRING`) để dễ đọc và an toàn khi thêm giá trị mới: `ActiveStatus` (`ACTIVE`, `INACTIVE`), `BookingStatus` (`PENDING`, `PAID`, `EXPIRED`, `CANCELLED`), `DayType` (`WEEKDAY`, `WEEKEND`, `HOLIDAY`), `MovieStatus` (`COMING_SOON`, `NOW_SHOWING`, `ENDED`, `INACTIVE`), `NotificationStatus` (`SENT`, `FAILED`), `NotificationType` (`TICKET_EMAIL`, `BOOKING_EXPIRED`, `PROMOTION`), `PaymentMethod` (`VNPAY`, `CASH`), `PaymentStatus` (`PENDING`, `SUCCESS`, `FAILED`), `RoomStatus` (`ACTIVE`, `MAINTENANCE`), `ShowtimeSeatStatus` (`AVAILABLE`, `LOCKED`, `BOOKED`), `ShowtimeStatus` (`SCHEDULED`, `CANCELLED`, `FINISHED`), `UserProvider` (`LOCAL`, `GOOGLE`), `UserRole` (`CUSTOMER`, `STAFF`, `ADMIN`), `UserStatus` (`ACTIVE`, `LOCKED`).

---

## 3.3. Thiết kế API và luồng xử lý các nghiệp vụ trọng tâm

Danh mục chi tiết toàn bộ endpoint, tham số, DTO và mã HTTP được tổng hợp đầy đủ tại tài liệu phụ lục [docs/api/API_DOCUMENTATION.md](../api/API_DOCUMENTATION.md). Dưới đây trình bày thiết kế luồng xử lý của 5 nghiệp vụ cốt lõi trong hệ thống.

### 3.3.1. Nghiệp vụ 1: Đăng nhập, xác thực JWT và phân quyền

1. **Mục đích nghiệp vụ:** Xác minh danh tính người dùng, cấp mã phiên phi trạng thái (JWT) để truy cập API theo đúng vai trò (`CUSTOMER` hoặc `ADMIN`) và bảo vệ khu vực quản trị khỏi truy cập trái phép.
2. **Thành phần tham gia:** Giao diện `/login`, `/admin/login`, `proxy.ts`, `serverSession.ts`, `AuthController`, `AuthService`, `JwtTokenProvider`, `SecurityConfig`, bảng `users` và `refresh_tokens`.
3. **Luồng xử lý chính:**
   - Người dùng gửi `email` và `password` tới `POST /auth/login`.
   - `AuthService` chuẩn hóa email, tìm bản ghi trong `users`, xác nhận `provider == LOCAL`, so sánh mật khẩu bằng `BCryptPasswordEncoder` và kiểm tra `status == ACTIVE`.
   - Hệ thống dọn các refresh token đã hết hạn của user, sinh Access Token JWT ký `HS256` (hạn 30 phút, chứa claim `sub = userId`, `email`, `role`) và sinh Refresh Token ngẫu nhiên 32 byte rồi lưu bản băm `SHA-256` vào `refresh_tokens` (hạn 7 ngày).
   - Phía Frontend lưu Access Token vào cookie `cb_access_token`; mỗi request qua `apiClient` tự gắn header `Authorization: Bearer <token>`.
   - Khi gọi API, Spring Security giải mã JWT bằng `NimbusJwtDecoder`, trích claim `role` thành `ROLE_<role>` và đối chiếu với danh sách quy tắc trong `SecurityConfig`.
   - Riêng với các đường dẫn `/admin/**`, Next.js kiểm tra hai lớp: `proxy.ts` đọc nhanh payload cookie và `app/admin/(dashboard)/layout.tsx` gọi `GET /auth/me` phía server để xác nhận chắc chắn người dùng có vai trò `ADMIN`.
   - Khi làm mới phiên (`POST /auth/refresh`), `AuthService` băm token gửi lên, xóa bản ghi cũ ngay lập tức (Rotation) và cấp cặp token mới.
4. **Dữ liệu đầu vào và đầu ra:**
   - *Đầu vào:* `{ email, password }` (hoặc `{ refreshToken }` khi làm mới).
   - *Đầu ra:* `ApiResponse<AuthResponse>` gồm `accessToken`, `refreshToken`, `tokenType: "Bearer"`, `expiresIn: 1800` và đối tượng `user` (`id`, `fullName`, `email`, `phone`, `avatarUrl`, `provider`, `role`).
5. **Kết quả sau khi thực hiện:** Người dùng được xác thực hợp lệ, hệ thống lưu bản băm Refresh Token mới trong `refresh_tokens` và mở đúng phạm vi tính năng tương ứng với vai trò.

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant FE as Frontend (Next.js)
    participant Auth as AuthController / AuthService
    participant DB as PostgreSQL

    User->>FE: Nhập email, mật khẩu
    FE->>Auth: POST /auth/login
    Auth->>DB: Tìm User theo email
    Auth->>Auth: Kiểm tra BCrypt & status == ACTIVE
    Auth->>DB: Xóa refresh token hết hạn & lưu SHA-256(refreshToken)
    Auth-->>FE: 200 OK { accessToken (30m), refreshToken (7d), user }
    FE->>FE: Lưu cookie cb_access_token
    FE->>Auth: Request API kèm Authorization: Bearer <accessToken>
    Auth->>Auth: NimbusJwtDecoder verify HS256 & kiểm tra SecurityConfig
```

---

### 3.3.2. Nghiệp vụ 2: Thiết kế sơ đồ ghế và tạo suất chiếu chống trùng lịch

1. **Mục đích nghiệp vụ:** Cho phép quản trị viên cấu hình bố cục ghế linh hoạt cho từng phòng chiếu và tạo suất chiếu mới mà không bao giờ xảy ra trùng giờ trong cùng phòng, đồng thời tự động sinh danh sách ghế mở bán theo suất chiếu.
2. **Thành phần tham gia:** `SeatMapEditor`, `CreateShowtimeModal`, `SeatController`/`SeatService`, `ShowtimeController`/`ShowtimeService`, bảng `rooms`, `seat_types`, `seats`, `showtimes`, `showtime_seats`.
3. **Luồng xử lý chính:**
   - *Thiết kế sơ đồ ghế (`PUT /rooms/{roomId}/seats`):* `SeatService` kiểm tra phòng chưa có suất chiếu nào tham chiếu; kiểm tra tính hợp lệ của tọa độ hàng (`A..Z`), cột (`1..30`), độ rộng ô (`seatSpan` = 1 hoặc 2 cho ghế Couple), chống tràn biên và chống chồng ô; xóa lưới cũ, lưu lưới mới và tự tính lại `room.totalSeats`.
   - *Tạo suất chiếu (`POST /showtimes`):* `ShowtimeService` gọi `lockRoomById(roomId)` với `@Lock(PESSIMISTIC_WRITE)` để khóa bản ghi phòng chiếu trong giao dịch hiện tại; xác thực phim chưa `ENDED`, ngày chiếu nằm trong `[releaseDate, endDate]`, `startTime` ở tương lai và phòng đang `ACTIVE`.
   - Tính `endTime = startTime + movie.durationMinutes` và truy vấn `existsOverlapping` (chỉ tính suất khác `CANCELLED`). Nếu trùng giờ thì ném `BadRequestException` (400).
   - Lưu `Showtime`, sau đó truy vấn các ghế vật lý đặt được (`!isAisle && status == ACTIVE`) và sinh hàng loạt bản ghi `ShowtimeSeat` với `price = basePrice * seatType.priceMultiplier` (làm tròn `HALF_UP` 2 chữ số thập phân), trạng thái `AVAILABLE`.
   - Trên giao diện `CreateShowtimeModal`, công cụ **Tạo đề xuất tự động** hỗ trợ admin chọn nhiều phim, tải trước các suất đã có trong CSDL của rạp để tự né giờ kín và xếp xen kẽ các phim cách nhau 15 phút dọn phòng trước khi gọi `POST /showtimes` lưu hàng loạt.
4. **Dữ liệu đầu vào và đầu ra:**
   - *Đầu vào:* `SeatBatchRequest` (`totalRows`, `totalColumns`, danh sách `seats`) và `ShowtimeRequest` (`movieId`, `roomId`, `startTime`, `basePrice`, `status`).
   - *Đầu ra:* `SeatMapResponse` (gồm sức chứa mới) và `ShowtimeResponse` (kèm `endTime`, `totalSeats`, `availableSeats`).
5. **Kết quả sau khi thực hiện:** Suất chiếu mới ở trạng thái `SCHEDULED` sẵn sàng mở bán trên giao diện khách hàng cùng đầy đủ bản ghi `showtime_seats` với giá ghế chính xác.

---

### 3.3.3. Nghiệp vụ 3: Đặt vé, xử lý đồng thời và thanh toán VNPay

1. **Mục đích nghiệp vụ:** Cho phép khách hàng chọn ghế và thanh toán trực tuyến qua VNPay một cách thuận tiện, đồng thời đảm bảo tuyệt đối không bán trùng một ghế cho hai khách hàng khi có nhiều người cùng chọn chung ghế.
2. **Thành phần tham gia:** `SeatSelectionPage`, `PaymentPage`, `/payment-result`, `BookingController`/`BookingService`, `PaymentController`/`PaymentService`, `VnpayClient`, Cổng VNPay Sandbox, bảng `bookings`, `booking_seats`, `payments`, `showtime_seats`, `tickets`.
3. **Luồng xử lý chính:**
   - *Tạo đơn đặt vé (`POST /bookings`):* Khách hàng chọn tối đa 8 ghế và xác nhận độ tuổi. `BookingService` hủy đơn `PENDING` cũ (nếu có) của cùng user trên suất chiếu này, kiểm tra ghế chưa `BOOKED`, tạo đơn `Booking` (`PENDING`, `expiredAt = now + 5 phút`) và các dòng `BookingSeat` mà **chưa khóa `ShowtimeSeat`** (nhiều khách vẫn có thể tạo đơn `PENDING` cùng ghế — cơ chế *First-to-Pay-Wins*).
   - *Tạo link VNPay (`POST /api/v1/payment/create-vnpay-url`):* `PaymentService` khóa bản ghi `Booking` bằng `PESSIMISTIC_WRITE`, kiểm tra đơn còn `PENDING`, chưa quá hạn và không có ghế nào đã `BOOKED`; sinh bản ghi `Payment` (`PENDING`, `txnRef`), tạo URL VNPay sắp xếp tham số theo `TreeMap` và ký `HMAC-SHA512`.
   - *Xác thực kết quả VNPay (`GET /payments/vnpay/return` và `GET /payments/vnpay/ipn`):*
     1. Kiểm tra chữ ký `vnp_SecureHash` bằng `MessageDigest.isEqual` (hằng thời gian) và kiểm tra số tiền `vnp_Amount == amount * 100`.
     2. Khóa `Booking` bằng `PESSIMISTIC_WRITE` để tránh xử lý trùng giữa IPN và Return URL; kiểm tra tính lũy đẳng nếu giao dịch đã xử lý.
     3. Nếu VNPay báo thanh toán thành công (`00`/`00`), hệ thống khóa toàn bộ `ShowtimeSeat` theo thứ tự ID tăng dần (`lockByIds ... ORDER BY ss.id ASC`) nhằm triệt tiêu nguy cơ deadlock.
     4. Nếu bất kỳ ghế nào đã mang trạng thái `BOOKED` (người khác đã thanh toán xong trước): đánh dấu giao dịch `FAILED`, hủy đơn hiện tại (`CANCELLED`) và trả mã lỗi `"09"` báo ghế đã có người mua.
     5. Nếu toàn bộ ghế đều còn trống: chuyển ghế sang `BOOKED`, đơn sang `PAID`, giao dịch sang `SUCCESS`, phát hành bản ghi `Ticket` (`TK` + 10 ký tự ngẫu nhiên), gọi `cancelCompetingPendingBookings` để hủy lập tức các đơn `PENDING` khác đang giữ cùng ghế, phát WebSocket `SEAT_BOOKED` và gọi `@Async` gửi email vé QR.
4. **Dữ liệu đầu vào và đầu ra:**
   - *Đầu vào:* `CreateBookingRequest` (`showtimeId`, `showtimeSeatIds`), `CreateVnpayUrlRequest` (`bookingId`), tham số callback `vnp_*` từ VNPay.
   - *Đầu ra:* `BookingResponse`, `PaymentUrlResponse` (`paymentUrl`, `expiredAt`), `PaymentResultResponse` (`bookingId`, `bookingCode`, `showtimeId`, `bookingStatus`, `paymentStatus`).
5. **Kết quả sau khi thực hiện:** Người thanh toán trước sở hữu ghế (`BOOKED`) và nhận vé điện tử; các đơn `PENDING` cạnh tranh bị chuyển thành `CANCELLED` và không thể tiếp tục thanh toán.

```mermaid
sequenceDiagram
    actor A as Khách A (Thanh toán trước)
    actor B as Khách B (Thanh toán sau)
    participant FE_B as Trình duyệt B (/payment/77)
    participant BE as PaymentService (Spring Boot)
    participant DB as PostgreSQL
    participant WS as WebSocket STOMP
    participant VNPay as VNPay Sandbox

    Note over A,B: Cả A và B đều tạo đơn PENDING cho ghế D08, D09
    A->>VNPay: Hoàn tất nhập thẻ & OTP
    VNPay->>BE: Return / IPN (vnp_ResponseCode=00, vnp_SecureHash)
    BE->>BE: Xác thực HMAC-SHA512 & đối chiếu số tiền
    BE->>DB: lockById(bookingA) & lockByIds([D08, D09] ORDER BY id ASC)
    BE->>DB: Cập nhật D08, D09 = BOOKED; bookingA = PAID; tạo Tickets
    BE->>DB: cancelCompetingPendingBookings -> bookingB = CANCELLED
    BE->>WS: Publish SEAT_BOOKED (/topic/showtime/{id}/seats)
    BE-->>A: 200 OK / Redirect Thanh toán thành công (+ @Async gửi Email QR)
    WS-->>FE_B: Nhận SEAT_BOOKED (D08, D09)
    FE_B->>B: Hiện thông báo "Ghế D08, D09 đã có người đặt" & tự chuyển về /booking/{showtimeId}
```

---

### 3.3.4. Nghiệp vụ 4: Cập nhật trạng thái ghế thời gian thực (WebSocket STOMP)

1. **Mục đích nghiệp vụ:** Đảm bảo người dùng đang xem sơ đồ ghế hoặc đang ở màn hình thanh toán nhận biết ngay lập tức khi ghế vừa được người khác mua mà không cần tải lại trang.
2. **Thành phần tham gia:** `WebSocketConfig`, `SeatWebSocketPublisher`, hook `useSeatWebSocket.ts`, `SeatSelectionPage.tsx`, `PaymentPage.tsx`.
3. **Luồng xử lý chính:**
   - Khi mở `/booking/[showtimeId]` hoặc `/payment/[bookingId]`, hook `useSeatWebSocket` mở kết nối WebSocket tới `ws://localhost:8080/ws`, gửi khung STOMP `CONNECT` và đăng ký (`SUBSCRIBE`) vào kênh `/topic/showtime/{showtimeId}/seats` (tự kết nối lại sau 3 giây nếu mất mạng).
   - Khi có giao dịch thanh toán thành công, `SeatWebSocketPublisher.publishSeatBooked` gửi đối tượng `SeatStatusEvent` (`eventType = SEAT_BOOKED`) tới kênh trên.
   - Tại `SeatSelectionPage`: trình duyệt tự đổi màu các ghế nhận được sang **Đã bán**; nếu khách đang chọn trùng các ghế đó thì tự bỏ chọn và hiển thị cảnh báo kèm mã ghế cụ thể.
   - Tại `PaymentPage`: nếu khách B đang giữ đơn `PENDING` chứa ghế vừa bị khách A thanh toán, hệ thống lập tức khóa nút **Thanh toán VNPay**, hiển thị hộp thoại và toast báo ghế đã có người mua, rồi tự động chuyển hướng sang `/booking/{showtimeId}` sau 2,5 giây (kết hợp polling dự phòng mỗi 3 giây qua `GET /payments/booking/{bookingId}/status`).
4. **Dữ liệu đầu vào và đầu ra:**
   - *Đầu vào:* Sự kiện chốt ghế từ `PaymentService` / `SeatHoldService`.
   - *Đầu ra:* Bản tin JSON `SeatStatusEvent` (`eventType`, `showtimeId`, `userId`, danh sách `seats`, `timestamp`).
5. **Kết quả sau khi thực hiện:** Mọi trình duyệt đang theo dõi cùng một suất chiếu luôn đồng bộ trạng thái ghế theo thời gian thực.

---

### 3.3.5. Nghiệp vụ 5: Gửi vé điện tử QR bất đồng bộ và tác vụ dọn đơn tự động

1. **Mục đích nghiệp vụ:** Gửi vé điện tử có mã QR tới email khách hàng mà không chặn luồng phản hồi thanh toán, đồng thời tự động chuyển trạng thái các đơn quá hạn, suất chiếu đã kết thúc và phim hết thời gian công chiếu.
2. **Thành phần tham gia:** `EmailTicketService`, `EmailService` (ZXing + `JavaMailSender`), `templates/ticket-template.html`, `BookingExpiryScheduler`, `MovieStatusScheduler`.
3. **Luồng xử lý chính:**
   - *Gửi email vé (`@Async`):* Sau khi `PaymentService` lưu đơn `PAID`, gọi `emailTicketService.sendTicketConfirmationEmail(bookingId, txnRef)` chạy trên luồng riêng. Dịch vụ nạp thông tin suất chiếu, danh sách ghế, tạo chuỗi nội dung QR (`CINEME:<bookingCode>:<txnRef>`), dùng **Google ZXing** dựng ảnh PNG 240×240 px, nạp mẫu HTML `ticket-template.html` và gửi email đa phần (`MULTIPART_MODE_MIXED_RELATED`) với ảnh QR đính kèm nội tuyến `cid:qrCodeImage` qua SMTP Gmail (STARTTLS cổng 587) để Gmail hiển thị ảnh QR ổn định không bị chặn như ảnh Base64.
   - *Tác vụ nền định kỳ (`BookingExpiryScheduler`):* Chạy mỗi **30 giây** (`app.booking.cleanup-interval-ms=30000`), lần lượt gọi: (a) `expireOverdueBookings()` khóa và chuyển các đơn `PENDING` quá hạn (`expiredAt < now - 2 phút ân hạn`) sang `EXPIRED`; (b) `releaseExpiredHolds()` giải phóng các ghế `LOCKED` quá hạn (nếu có) và phát `SEAT_EXPIRED`; (c) `syncFinishedShowtimes()` cập nhật các suất chiếu có `endTime <= now` sang `FINISHED`.
   - *Cập nhật trạng thái phim (`MovieStatusScheduler`):* Chạy hằng ngày lúc `00:01` (`Asia/Ho_Chi_Minh`) gọi `movieService.syncMovieStatuses()` để tự chuyển phim sang `NOW_SHOWING` hoặc `ENDED`.
4. **Dữ liệu đầu vào và đầu ra:**
   - *Đầu vào:* `bookingId`, `txnRef`, mốc thời gian hệ thống hiện tại.
   - *Đầu ra:* Email HTML có mã QR trong hộp thư khách hàng; trạng thái cập nhật trong bảng `bookings`, `showtime_seats`, `showtimes`, `movies`.
5. **Kết quả sau khi thực hiện:** Khách hàng nhận được vé điện tử ngay sau thanh toán; dữ liệu đơn hết hạn và lịch chiếu luôn được duy trì chính xác tự động.
