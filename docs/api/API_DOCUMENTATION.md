# TÀI LIỆU ĐẶC TẢ API HỆ THỐNG ĐẶT VÉ XEM PHIM (CINEMÊ)

Tài liệu này mô tả chi tiết các API của hệ thống **Quản lý rạp chiếu phim và đặt vé trực tuyến (Cinemê)**, được đối chiếu trực tiếp từ mã nguồn Backend (`backend/cinema-booking`, Spring Boot 4.1.1 / Java 17) và Frontend (`frontend`, Next.js 16.3.6 / TypeScript).

---

## 1. Thông tin chung

### 1.1. Base URL và định tuyến
- **Backend trực tiếp:** `http://localhost:8080` (không cấu hình `server.servlet.context-path`, các controller dùng đường dẫn gốc như `/auth`, `/movies`, `/cinemas`, `/showtimes`, `/bookings`, `/admin/...`).
- **Next.js API Rewrite (`frontend/next.config.ts`):** các yêu cầu gửi tới `/api/v1/:path*` trên Frontend sẽ được rewrite sang `${BACKEND_URL}/:path*` (mặc định `http://localhost:8080/:path*`).
- **Tài liệu OpenAPI / Swagger UI (SpringDoc 3.1.1):**
  - Swagger UI: `GET http://localhost:8080/swagger-ui.html` hoặc `/swagger-ui/index.html`
  - OpenAPI JSON: `GET http://localhost:8080/v3/api-docs`
- **Postman Collection có sẵn:** [cinema-room-seattype.postman_collection.json](./cinema-room-seattype.postman_collection.json) (kiểm thử nhóm Auth, Cinema, Room, SeatType).

### 1.2. Cấu trúc phản hồi chuẩn

Mọi REST API (trừ endpoint VNPay IPN và redirect trình duyệt) đều trả về JSON theo cấu trúc `ApiResponse<T>`:

```json
{
  "success": true,
  "message": "Thanh cong",
  "data": {},
  "timestamp": "2026-12-08T20:00:00"
}
```

Với các API có phân trang, trường `data` có cấu trúc `PageResponse<T>`:

```json
{
  "content": [],
  "page": 0,
  "size": 10,
  "totalElements": 25,
  "totalPages": 3
}
```

### 1.3. Mã trạng thái HTTP thường gặp

| Mã HTTP | Ý nghĩa | Nguồn xử lý |
|---|---|---|
| `200 OK` | Xử lý yêu cầu thành công (`GET`, `PUT`, `PATCH`, `DELETE`, một số `POST`) | Controller |
| `201 Created` | Tạo mới tài nguyên thành công (`POST /auth/register`, `POST /movies`, `POST /bookings`, ...) | Controller |
| `302 Found` | Chuyển hướng trình duyệt sau callback VNPay Return (khi không gửi header `Accept: application/json`) | `PaymentController` |
| `400 Bad Request` | Dữ liệu đầu vào sai định dạng, vi phạm `@Valid`, hoặc vi phạm ràng buộc nghiệp vụ | `GlobalExceptionHandler` / `AuthExceptionHandler` |
| `401 Unauthorized` | Chưa đăng nhập, thiếu token, token sai chữ ký hoặc đã hết hạn | `SecurityExceptionHandler` / `AuthExceptionHandler` |
| `403 Forbidden` | Đã đăng nhập nhưng không đủ vai trò (ví dụ `CUSTOMER` gọi API `/admin/**`) hoặc tài khoản bị khóa `LOCKED` | `SecurityExceptionHandler` / `AuthExceptionHandler` |
| `404 Not Found` | Không tìm thấy bản ghi theo ID hoặc đường dẫn không tồn tại | `GlobalExceptionHandler` |
| `405 Method Not Allowed` | Phương thức HTTP không được hỗ trợ tại endpoint | `GlobalExceptionHandler` |
| `409 Conflict` | Trùng dữ liệu duy nhất (email, tên rạp, tên thể loại, tên phòng trong cùng rạp...) | `GlobalExceptionHandler` / `AuthExceptionHandler` |
| `500 Internal Server Error` | Lỗi hệ thống chưa lường trước | `GlobalExceptionHandler` |
| `503 Service Unavailable` | Dịch vụ ngoài chưa cấu hình hoặc không kết nối được (Google JWK, VNPay config) | `GlobalExceptionHandler` / `AuthExceptionHandler` |

### 1.4. Xác thực và phân quyền (`SecurityConfig`)

- **Cơ chế xác thực:** Stateless JWT ký bằng thuật toán `HS256` (Nimbus JWT trong Spring Security OAuth2 Resource Server).
  - Header bắt buộc cho API có bảo vệ: `Authorization: Bearer <accessToken>`
  - Claim trong JWT: `iss = "cinema-booking"`, `sub = <userId>`, `email`, `role` (`CUSTOMER` | `STAFF` | `ADMIN`), `iat`, `exp`.
  - Thời hạn cấu hình hiện tại (`application.properties`): Access Token = **30 phút** (`app.jwt.access-token-ttl=30m`), Refresh Token = **7 ngày** (`app.jwt.refresh-token-ttl=7d`).
- **Thứ tự quy tắc phân quyền trong `SecurityConfig.java`:**
  1. Công khai (`permitAll`): `OPTIONS /**`, `/error`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`, `/ws/**`, `/ws-sockjs/**`.
  2. Công khai Auth: `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/google`, `/auth/logout`.
  3. Công khai đọc dữ liệu: `GET` trên `/movies/**`, `/categories/**`, `/cinemas/**`, `/seat-types/**`, `/showtimes/**`.
  4. Công khai VNPay callback & tạo URL: `GET` `/payments/vnpay/ipn`, `/payments/vnpay/return`, `/api/v1/payment/vnpay-ipn`, `/api/v1/payment/vnpay-return`, `/payment/vnpay-ipn`, `/payment/vnpay-return`, `/payment-result`; `POST` `/api/v1/payment/create-vnpay-url`, `/payments/create-vnpay-url`, `/payment/create-vnpay-url`.
  5. Chỉ `ADMIN`: toàn bộ `/rooms/**`, toàn bộ `/admin/**`, và các phương thức ghi (`POST`, `PUT`, `PATCH`, `DELETE`) trên `/movies/**`, `/categories/**`, `/cinemas/**`, `/seat-types/**`, `/showtimes/**`.
  6. Chỉ `CUSTOMER`: các endpoint còn lại thuộc `/bookings/**`, `/payments/**`, `/api/v1/payment/**`, `/payment/**`.
  7. Mặc định còn lại (`anyRequest`): yêu cầu đã đăng nhập (`authenticated`, áp dụng cho `GET /auth/me`).

---

## 2. Nhóm API Xác thực (`AuthController` — `/auth`)

| Method | Endpoint | Quyền | Mã thành công | Mô tả |
|---|---|---|---|---|
| `POST` | `/auth/register` | Công khai | `201 Created` | Đăng ký tài khoản mới (luôn gán vai trò `CUSTOMER`, provider `LOCAL`) |
| `POST` | `/auth/login` | Công khai | `200 OK` | Đăng nhập bằng email và mật khẩu |
| `POST` | `/auth/google` | Công khai | `200 OK` | Đăng nhập bằng Google ID Token (verify qua JWK của Google) |
| `POST` | `/auth/refresh` | Công khai | `200 OK` | Cấp cặp Access Token + Refresh Token mới (Refresh Token Rotation) |
| `POST` | `/auth/logout` | Công khai | `200 OK` | Thu hồi Refresh Token hiện tại |
| `GET` | `/auth/me` | Đã đăng nhập | `200 OK` | Lấy thông tin người dùng hiện tại từ JWT |

### Chi tiết DTO & Nghiệp vụ

- **`POST /auth/register` — Request Body (`RegisterRequest`):**
  ```json
  {
    "fullName": "Nguyen Van A",
    "email": "nguyenvana@gmail.com",
    "password": "Password123",
    "phone": "0905123456"
  }
  ```
  - Ràng buộc: `fullName` (`@NotBlank`, tối đa 100 ký tự), `email` (`@NotBlank`, `@Email`, tối đa 150 ký tự), `password` (`@NotBlank`, 8–72 ký tự), `phone` (tùy chọn, khớp `^$|^0\d{9,10}$`).
  - Nghiệp vụ: chuẩn hóa email về chữ thường, kiểm tra trùng email (`409`), mã hóa mật khẩu bằng `BCryptPasswordEncoder`, tạo `User` với `provider = LOCAL`, `role = CUSTOMER`, `status = ACTIVE`, sinh Access Token + Refresh Token (chỉ lưu hash SHA-256 64 ký tự vào bảng `refresh_tokens`).

- **`POST /auth/login` — Request Body (`LoginRequest`):**
  ```json
  {
    "email": "nguyenvana@gmail.com",
    "password": "Password123"
  }
  ```
  - Nghiệp vụ: kiểm tra tài khoản `LOCAL` và đối chiếu mật khẩu BCrypt (`401` nếu sai), kiểm tra `status == ACTIVE` (`403` nếu `LOCKED`), dọn các refresh token hết hạn của user rồi cấp cặp token mới.

- **`POST /auth/google` — Request Body (`GoogleLoginRequest`):**
  ```json
  {
    "idToken": "<google_id_token>"
  }
  ```
  - Nghiệp vụ: xác thực chữ ký JWT qua JWK URI của Google, kiểm tra `iss`, `aud` khớp `app.google.client-id`, và `email_verified = true`. Không tự gộp tài khoản nếu email đã đăng ký theo kiểu `LOCAL` (`409`).

- **`POST /auth/refresh` và `POST /auth/logout` — Request Body (`RefreshTokenRequest`):**
  ```json
  {
    "refreshToken": "<raw_refresh_token>"
  }
  ```
  - Nghiệp vụ `refresh`: băm SHA-256 token gửi lên, tìm và xóa nguyên tử bản ghi cũ (`deleteByTokenHash`), kiểm tra hạn dùng và trạng thái tài khoản `ACTIVE`, sau đó phát hành cặp Access Token + Refresh Token hoàn toàn mới (Rotation).

- **Response Body (`AuthResponse`):**
  ```json
  {
    "accessToken": "<jwt>",
    "refreshToken": "<random_base64url>",
    "tokenType": "Bearer",
    "expiresIn": 1800,
    "user": {
      "id": 2,
      "fullName": "Nguyen Van A",
      "email": "nguyenvana@gmail.com",
      "phone": "0905123456",
      "avatarUrl": null,
      "provider": "LOCAL",
      "role": "CUSTOMER"
    }
  }
  ```

---

## 3. Nhóm API Quản lý Người dùng (`AdminUserController` — `/admin/users`)

Tất cả endpoint dưới đây yêu cầu vai trò **`ADMIN`**.

| Method | Endpoint | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|
| `GET` | `/admin/users` | Query: `search`, `role`, `status`, `page` (0), `size` (10, tối đa 50) | `200 OK` | Lấy danh sách người dùng phân trang, sắp xếp `createdAt DESC` |
| `GET` | `/admin/users/{id}` | Path: `id` | `200 OK` | Xem chi tiết một tài khoản |
| `PATCH` | `/admin/users/{id}/status` | Body: `{ "status": "ACTIVE" \| "LOCKED" }` | `200 OK` | Khóa hoặc mở khóa tài khoản |
| `PATCH` | `/admin/users/{id}/role` | Body: `{ "role": "CUSTOMER" \| "STAFF" \| "ADMIN" }` | `200 OK` | Thay đổi vai trò tài khoản |

- **Response (`AdminUserResponse`):** `id`, `fullName`, `email`, `phone`, `avatarUrl`, `provider`, `role`, `status`, `createdAt`, `updatedAt`.
- **Ràng buộc nghiệp vụ (`AdminUserService`):**
  - Không cho phép quản trị viên tự khóa hoặc tự đổi vai trò của chính mình (`400`).
  - Không cho phép khóa hoặc hạ quyền tài khoản `ADMIN` đang `ACTIVE` cuối cùng trong hệ thống (`400`).

---

## 4. Nhóm API Phim, Thể loại và Đánh giá (`MovieController`, `CategoryController`)

### 4.1. Phim (`/movies`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/movies` | Công khai | Query: `status`, `keyword`, `page` (0), `size` (10, tối đa 100) | `200 OK` | Danh sách phim phân trang (`createdAt DESC`), trả về `PageResponse<MovieResponse>` |
| `GET` | `/movies/{id}` | Công khai | Path: `id` | `200 OK` | Chi tiết phim kèm danh sách thể loại (`MovieResponse`) |
| `GET` | `/movies/{id}/reviews` | Công khai | Path: `id` | `200 OK` | Danh sách đánh giá của phim (`List<ReviewResponse>`) |
| `POST` | `/movies` | `ADMIN` | Body: `MovieRequest` | `201 Created` | Thêm phim mới và gán danh sách thể loại |
| `PUT` | `/movies/{id}` | `ADMIN` | Path: `id`, Body: `MovieRequest` | `200 OK` | Cập nhật thông tin phim và danh sách thể loại |
| `DELETE` | `/movies/{id}` | `ADMIN` | Path: `id` | `200 OK` | Ngừng chiếu phim (xóa mềm: đặt `status = ENDED`) |

- **`MovieRequest`:**
  - Bắt buộc: `title` (max 255), `durationMinutes` (`@Positive`), `releaseDate` (`LocalDate`), `categoryIds` (`@NotEmpty`).
  - Tùy chọn: `description`, `endDate`, `posterUrl` (max 255), `trailerUrl` (max 255), `director` (max 255), `castList`, `language` (max 255), `subtitle` (max 255), `ageRating` (max 10), `status` (`COMING_SOON` | `NOW_SHOWING` | `ENDED` | `INACTIVE`).
- **`MovieResponse`:** `id`, `title`, `description`, `durationMinutes`, `releaseDate`, `endDate`, `posterUrl`, `trailerUrl`, `director`, `castList`, `language`, `subtitle`, `ageRating`, `averageRating`, `status`, `categories: [{ id, name }]`.
- **`ReviewResponse`:** `id`, `movieId`, `userId`, `userFullName`, `userAvatarUrl`, `rating`, `comment`, `createdAt`.
- **Nghiệp vụ nổi bật (`MovieService`):**
  - Kiểm tra `endDate` không được nhỏ hơn `releaseDate` (`400`) và toàn bộ `categoryIds` phải tồn tại (`400`).
  - Tự động đồng bộ trạng thái phim theo ngày hiện tại (`Asia/Ho_Chi_Minh`) khi truy vấn và qua `MovieStatusScheduler` lúc `00:01` hằng ngày (`endDate < today` → `ENDED`; `releaseDate > today` → `COMING_SOON`; ngược lại → `NOW_SHOWING`).

### 4.2. Thể loại phim (`/categories`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/categories` | Công khai | — | `200 OK` | Lấy tất cả thể loại, sắp xếp `name ASC` |
| `GET` | `/categories/{id}` | Công khai | Path: `id` | `200 OK` | Chi tiết một thể loại |
| `POST` | `/categories` | `ADMIN` | Body: `{ "name": "Hành động" }` (`@NotBlank`, max 50) | `201 Created` | Tạo thể loại mới (chặn trùng tên không phân biệt hoa thường → `409`) |
| `PUT` | `/categories/{id}` | `ADMIN` | Path: `id`, Body: `CategoryRequest` | `200 OK` | Cập nhật tên thể loại (`409` nếu trùng) |
| `DELETE` | `/categories/{id}` | `ADMIN` | Path: `id` | `200 OK` | Xóa thể loại (chặn xóa nếu đang được gán cho phim → `400`) |

---

## 5. Nhóm API Cụm rạp, Phòng chiếu, Sơ đồ ghế và Loại ghế

### 5.1. Cụm rạp (`CinemaController` — `/cinemas`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/cinemas` | Công khai | Query: `status` (`ACTIVE` \| `INACTIVE`) | `200 OK` | Danh sách rạp, sắp xếp `name ASC` |
| `GET` | `/cinemas/{id}` | Công khai | Path: `id` | `200 OK` | Chi tiết cụm rạp |
| `POST` | `/cinemas` | `ADMIN` | Body: `CinemaRequest` | `201 Created` | Tạo cụm rạp (chặn trùng tên → `409`) |
| `PUT` | `/cinemas/{id}` | `ADMIN` | Path: `id`, Body: `CinemaRequest` | `200 OK` | Cập nhật thông tin cụm rạp |
| `DELETE` | `/cinemas/{id}` | `ADMIN` | Path: `id` | `200 OK` | Xóa rạp (chặn xóa nếu còn phòng chiếu → `400`) |

- **`CinemaRequest`:** `name` (`@NotBlank`, max 150), `address` (`@NotBlank`, max 255), `city` (max 100), `hotline` (pattern `^$|^[0-9+()\s.-]{6,20}$`), `status` (`ActiveStatus`), `latitude` (`Double`), `longitude` (`Double`).
- **`CinemaResponse`:** `id`, `name`, `address`, `city`, `hotline`, `status`, `latitude`, `longitude`.

### 5.2. Phòng chiếu (`RoomController` — `/rooms`, toàn bộ chỉ `ADMIN`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/rooms` | `ADMIN` | Query: `cinemaId` (tùy chọn) | `200 OK` | Danh sách phòng chiếu (lọc theo rạp nếu truyền `cinemaId`) |
| `GET` | `/rooms/{id}` | `ADMIN` | Path: `id` | `200 OK` | Chi tiết phòng chiếu |
| `POST` | `/rooms` | `ADMIN` | Body: `RoomRequest` | `201 Created` | Tạo phòng mới (`totalSeats` khởi tạo = 0, chặn trùng tên trong cùng rạp → `409`) |
| `PUT` | `/rooms/{id}` | `ADMIN` | Path: `id`, Body: `RoomRequest` | `200 OK` | Cập nhật phòng (chặn đổi `cinemaId` nếu đã có ghế/suất; chặn đổi số hàng/cột nếu đã có ghế → `400`) |
| `DELETE` | `/rooms/{id}` | `ADMIN` | Path: `id` | `200 OK` | Xóa phòng (chặn nếu còn suất chiếu hoặc ghế → `400`) |

- **`RoomRequest`:** `cinemaId` (`@NotNull`), `name` (`@NotBlank`, max 50), `totalRows` (1–26), `totalColumns` (1–30), `status` (`ACTIVE` | `MAINTENANCE`).
- **`RoomResponse`:** `id`, `cinemaId`, `cinemaName`, `name`, `totalRows`, `totalColumns`, `totalSeats`, `status`.

### 5.3. Sơ đồ ghế phòng chiếu (`SeatController` — `/rooms/{roomId}/seats`, chỉ `ADMIN`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/rooms/{roomId}/seats` *(alias: `/rooms/{roomId}/seat-map`)* | `ADMIN` | Path: `roomId` | `200 OK` | Lấy toàn bộ lưới ghế của phòng (`SeatMapResponse`) |
| `PUT` | `/rooms/{roomId}/seats` *(alias: `/rooms/{roomId}/seat-map`)* | `ADMIN` | Path: `roomId`, Body: `SeatBatchRequest` | `200 OK` | Lưu mới toàn bộ sơ đồ ghế của phòng |

- **`SeatBatchRequest`:**
  ```json
  {
    "totalRows": 6,
    "totalColumns": 10,
    "seats": [
      { "seatRow": "A", "seatColumn": 1, "seatSpan": 1, "seatTypeId": 1, "isAisle": false, "status": "ACTIVE" },
      { "seatRow": "A", "seatColumn": 5, "seatSpan": 1, "seatTypeId": null, "isAisle": true, "status": "ACTIVE" },
      { "seatRow": "F", "seatColumn": 1, "seatSpan": 2, "seatTypeId": 3, "isAisle": false, "status": "ACTIVE" }
    ]
  }
  ```
- **Ràng buộc nghiệp vụ (`SeatService.updateSeatMap`):**
  - Chặn chỉnh sửa sơ đồ nếu phòng đã có suất chiếu (`400`).
  - Kiểm tra hàng thuộc `A..Z` nằm trong `1..totalRows`, cột trong `1..totalColumns`.
  - Lối đi (`isAisle = true`) phải có `seatTypeId = null` và `seatSpan = 1`.
  - Ghế thường/VIP/Couple (`isAisle = false`) bắt buộc có `seatTypeId` tồn tại; `seatSpan` hợp lệ là `1` hoặc `2` (mặc định `2` nếu tên loại ghế chứa `đôi`/`doi`/`couple`/`sweetbox`).
  - Kiểm tra tràn biên (`column + span - 1 <= totalColumns`) và chống chồng ô trên lưới; sau khi lưu tự động cập nhật `room.totalRows`, `room.totalColumns` và `room.totalSeats` (đếm các ghế không phải lối đi và đang `ACTIVE`).

### 5.4. Loại ghế (`SeatTypeController` — `/seat-types`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/seat-types` | Công khai | — | `200 OK` | Danh sách loại ghế sắp xếp theo `priceMultiplier, name` |
| `GET` | `/seat-types/{id}` | Công khai | Path: `id` | `200 OK` | Chi tiết loại ghế |
| `POST` | `/seat-types` | `ADMIN` | Body: `SeatTypeRequest` | `201 Created` | Tạo loại ghế mới (`409` nếu trùng tên) |
| `PUT` | `/seat-types/{id}` | `ADMIN` | Path: `id`, Body: `SeatTypeRequest` | `200 OK` | Cập nhật loại ghế |
| `DELETE` | `/seat-types/{id}` | `ADMIN` | Path: `id` | `200 OK` | Xóa loại ghế (chặn nếu đang có ghế sử dụng → `400`) |

- **`SeatTypeRequest`:** `name` (`@NotBlank`, max 50), `priceMultiplier` (`0.10`–`10.00`, 2 số thập phân), `colorCode` (hex `#RRGGBB` hoặc rỗng).

---

## 6. Nhóm API Suất chiếu (`ShowtimeController` — `/showtimes`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/showtimes` | Công khai | Query: `movieId`, `cinemaId`, `roomId`, `date`, `fromDate`, `toDate`, `keyword`, `language`, `status`, `page` (0), `size` (20, tối đa 100) | `200 OK` | Lọc danh sách suất chiếu phân trang (`startTime ASC`) |
| `GET` | `/showtimes/movie/{movieId}` | Công khai | Path: `movieId`; Query: `date`, `cinemaId` | `200 OK` | Lấy các suất chiếu (trừ `CANCELLED`) của một phim |
| `GET` | `/showtimes/daily` | Công khai | Query: `date` (mặc định hôm nay theo `Asia/Ho_Chi_Minh`), `cinemaId` | `200 OK` | Lịch chiếu theo ngày gom theo cấu trúc Phim → Rạp → Suất chiếu |
| `GET` | `/showtimes/{id}` | Công khai | Path: `id` | `200 OK` | Chi tiết một suất chiếu |
| `GET` | `/showtimes/{id}/seats` | Công khai | Path: `id` | `200 OK` | Sơ đồ ghế kèm giá và trạng thái (`AVAILABLE`/`LOCKED`/`BOOKED`) của suất chiếu |
| `POST` | `/showtimes` | `ADMIN` | Body: `ShowtimeRequest` | `201 Created` | Tạo suất chiếu mới và tự động sinh `showtime_seats` |
| `PUT` | `/showtimes/{id}` | `ADMIN` | Path: `id`, Body: `ShowtimeRequest` | `200 OK` | Cập nhật suất chiếu |
| `DELETE` | `/showtimes/{id}` | `ADMIN` | Path: `id` | `200 OK` | Xóa suất chiếu (chỉ cho xóa khi chưa có booking và mọi ghế đều `AVAILABLE`) |

- **`ShowtimeRequest`:** `movieId` (`@NotNull`), `roomId` (`@NotNull`), `startTime` (`LocalDateTime`, `@NotNull`), `basePrice` (`>= 0.01`), `status` (`SCHEDULED` | `CANCELLED` | `FINISHED`).
- **Quy trình nghiệp vụ (`ShowtimeService`):**
  - Khóa bi quan (`PESSIMISTIC_WRITE`) bản ghi `Room` trước khi kiểm tra trùng giờ để tránh hai yêu cầu song song tạo suất chồng lấn trong cùng phòng.
  - Tự tính `endTime = startTime + movie.durationMinutes`.
  - Xác thực phim chưa `ENDED`, ngày chiếu thuộc khoảng `[releaseDate, endDate]`, `startTime` ở tương lai, phòng/rạp đang `ACTIVE` và phòng đã có sơ đồ ghế.
  - Tự động sinh danh sách `ShowtimeSeat` từ các ghế vật lý (`!isAisle && status == ACTIVE`) với công thức `price = basePrice * seatType.priceMultiplier` (làm tròn `HALF_UP` 2 chữ số thập phân).
  - Nếu suất đã có ghế `LOCKED`/`BOOKED`, khi `PUT` chỉ cho phép đổi `status`, không cho đổi phim/phòng/giờ/giá (`400`).

---

## 7. Nhóm API Giữ ghế, Đặt vé và Quản lý Đơn đặt vé

### 7.1. Giữ ghế (`SeatHoldController` — `/bookings/holds`, vai trò `CUSTOMER`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `POST` | `/bookings/holds` | `CUSTOMER` | Body: `HoldSeatRequest` (`showtimeId`, `showtimeSeatIds` 1–8 ghế) | `200 OK` | Kiểm tra ghế hợp lệ và trả về thông tin ghế kèm `expiresAt` (+5 phút) |
| `DELETE` | `/bookings/holds/{showtimeId}` | `CUSTOMER` | Path: `showtimeId` | `200 OK` | Giải phóng ghế đang ở trạng thái `LOCKED` của user (nếu có) và phát WebSocket `SEAT_RELEASED` |

> **Ghi chú đối chiếu mã nguồn:** Ở phiên bản hiện tại, hệ thống áp dụng cơ chế **ai thanh toán trước nhận ghế trước (First-to-Pay-Wins)**; hàm `SeatHoldService.holdSeats()` chỉ xác thực ghế chưa `BOOKED` và trả về `HoldSeatResponse` mà không ghi khóa `LOCKED` vào bảng `showtime_seats`. Frontend hiện gọi trực tiếp `POST /bookings` khi khách bấm "Tiếp tục".

### 7.2. Đặt vé của khách hàng (`BookingController` — `/bookings`, vai trò `CUSTOMER`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `POST` | `/bookings` | `CUSTOMER` | Body: `CreateBookingRequest` (`showtimeId`, `showtimeSeatIds` tối đa 8 ghế) | `201 Created` | Tạo đơn đặt vé trạng thái `PENDING` |
| `GET` | `/bookings` | `CUSTOMER` | Query: `status` (tùy chọn), `page` (0), `size` (10, tối đa 50) | `200 OK` | Lịch sử đặt vé của khách hàng đang đăng nhập (`createdAt DESC`) |
| `GET` | `/bookings/{id}` | `CUSTOMER` | Path: `id` | `200 OK` | Chi tiết một đơn đặt vé thuộc quyền sở hữu của user |
| `POST` | `/bookings/{id}/cancel` | `CUSTOMER` | Path: `id` | `200 OK` | Hủy đơn đang `PENDING`, xóa `booking_seats` và fail payment đang chờ |
| `POST` | `/bookings/{id}/payments/vnpay` | `CUSTOMER` | Path: `id`, Query: `bankCode` (tùy chọn) | `200 OK` | Tạo URL thanh toán VNPay cho đơn |

- **Quy trình nghiệp vụ `POST /bookings` (`BookingService.createBooking`):**
  - Kiểm tra user `ACTIVE`, suất chiếu `SCHEDULED` và chưa bắt đầu.
  - Tự động hủy các đơn `PENDING` cũ của cùng user trên cùng suất chiếu đó để tránh kẹt đơn khi khách chọn lại ghế.
  - Kiểm tra toàn bộ ghế gửi lên thuộc suất chiếu và chưa có ghế nào ở trạng thái `BOOKED`.
  - Tạo `Booking` với `bookingCode` định dạng `BK<yyMMdd><6 ký tự ngẫu nhiên>`, `status = PENDING`, `expiredAt = now + 5 phút` (`app.booking.payment-minutes=5`), và lưu các bản ghi `BookingSeat` mà chưa khóa ghế (`ShowtimeSeat` vẫn `AVAILABLE` cho tới khi thanh toán thành công).

### 7.3. Quản lý đơn đặt vé (`AdminBookingController` — `/admin/bookings`, vai trò `ADMIN`)

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `GET` | `/admin/bookings` | `ADMIN` | Query: `search`, `status`, `cinemaId`, `startDate`, `endDate`, `page` (0), `size` (10, tối đa 50) | `200 OK` | Lọc & phân trang toàn bộ đơn đặt vé trong hệ thống (`createdAt DESC`) |
| `GET` | `/admin/bookings/{id}` | `ADMIN` | Path: `id` | `200 OK` | Chi tiết đơn gồm thông tin khách, suất chiếu, danh sách ghế + mã vé (`ticketCode`) và giao dịch thanh toán gần nhất |

---

## 8. Nhóm API Thanh toán VNPay (`PaymentController`)

`PaymentController` ánh xạ đồng thời 3 tiền tố: `/payments`, `/api/v1/payment` và `/payment` (ký hiệu `{base}` bên dưới).

| Method | Endpoint | Quyền | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|---|
| `POST` | `{base}/create-vnpay-url` *(alias: `{base}/vnpay/create`, `{base}/vnpay-create`)* | Công khai *(riêng alias cần `CUSTOMER`)* | Body: `CreateVnpayUrlRequest` (`bookingId` hoặc `showtimeId` + `seatIds`, `userId`, `bankCode`) | `200 OK` | Sinh giao dịch `Payment` (`PENDING`) và URL thanh toán VNPay ký HMAC-SHA512 |
| `POST` | `{base}/vnpay/create-by-booking` | `CUSTOMER` | Body: `CreatePaymentRequest` (`bookingId`, `bankCode`) | `200 OK` | Tạo URL thanh toán VNPay theo `bookingId` |
| `POST` | `{base}/qr/confirm` | `CUSTOMER` | Body: `CreatePaymentRequest` (`bookingId`) | `200 OK` | Xác nhận thanh toán QR trực tiếp (dùng chung logic khóa ghế và phát vé) |
| `GET` | `{base}/vnpay/ipn` *(alias: `{base}/vnpay-ipn`)* | Công khai | Query: toàn bộ tham số `vnp_*` từ VNPay | `200 OK` | Callback server-to-server của VNPay; trả về JSON thô `{ "RspCode", "Message" }` |
| `GET` | `{base}/vnpay/return` *(alias: `{base}/vnpay-return`)* | Công khai | Query: tham số `vnp_*`; Header `Accept` | `200 OK` hoặc `302 Found` | Xác thực kết quả VNPay Return: trả `ApiResponse<PaymentResultResponse>` nếu client gửi `Accept: application/json`, ngược lại redirect về `http://localhost:3000/payment-result` |
| `GET` | `{base}/{paymentId}/status` | `CUSTOMER` | Path: `paymentId` | `200 OK` | Tra cứu trạng thái giao dịch theo `paymentId` |
| `GET` | `{base}/booking/{bookingId}/status` | `CUSTOMER` | Path: `bookingId` | `200 OK` | Tra cứu trạng thái đơn và giao dịch mới nhất theo `bookingId` (dùng cho polling trên trang thanh toán) |

### Quy trình xử lý thanh toán & chống bán trùng (`PaymentService.handleVnpayCallback`)
1. Xác thực chữ ký `vnp_SecureHash` bằng HMAC-SHA512 (`VnpayClient.verifySignature`, so sánh hằng thời gian `MessageDigest.isEqual`).
2. Tra cứu `bookingId` từ `vnp_TxnRef` và khóa bản ghi `Booking` bằng `PESSIMISTIC_WRITE` (`lockById`) để chống xử lý trùng giữa IPN và Return URL.
3. Đối chiếu `vnp_Amount` (`amount * 100`) và kiểm tra tính lũy đẳng (nếu `payment.status != PENDING` trả mã `"02"`).
4. Nếu VNPay báo thất bại/hủy: đặt `payment.status = FAILED`, hủy đơn `PENDING` (`CANCELLED`).
5. Nếu VNPay báo thành công (`vnp_ResponseCode = "00"` và `vnp_TransactionStatus = "00"`):
   - Khóa bi quan toàn bộ `ShowtimeSeat` theo thứ tự ID tăng dần (`lockByIds ... ORDER BY ss.id ASC`) để tránh deadlock.
   - Nếu có ghế nào đã `BOOKED` (khách khác thanh toán xong trước): đánh dấu giao dịch `FAILED`, hủy đơn hiện tại (`CANCELLED`) và trả mã `"09"` kèm thông báo ghế đã có người mua.
   - Nếu toàn bộ ghế còn trống: cập nhật `ShowtimeSeat` → `BOOKED`, `Booking` → `PAID`, `Payment` → `SUCCESS`; sinh bản ghi `Ticket` (`TK` + 10 ký tự ngẫu nhiên); **tự động hủy toàn bộ các đơn `PENDING` khác có chứa ghế vừa bán** (`cancelCompetingPendingBookings`); phát sự kiện WebSocket `SEAT_BOOKED`; gọi `@Async` gửi email xác nhận kèm mã QR PNG nhúng inline (`cid:qrCodeImage`).

---

## 9. Nhóm API Thống kê Dashboard (`DashboardController` — `/admin/dashboard`, chỉ `ADMIN`)

Tham số `range` chấp nhận 3 giá trị (không phân biệt hoa thường): `"7d"` (7 ngày gần nhất), `"month"` (từ đầu tháng hiện tại), `"year"` (từ đầu năm hiện tại, gom theo tháng `YYYY-MM`).

| Method | Endpoint | Tham số | Mã thành công | Response `data` |
|---|---|---|---|---|
| `GET` | `/admin/dashboard/summary` | `range` (mặc định `"7d"`) | `200 OK` | `{ totalRevenue, ticketsSold, totalUsers, occupancyRate }` |
| `GET` | `/admin/dashboard/daily` | `range` (mặc định `"7d"`) | `200 OK` | `List<{ date, revenue, tickets }>` (tự điền `0` cho ngày/tháng không có giao dịch) |
| `GET` | `/admin/dashboard/top-movies` | `range` (`"7d"`), `limit` (5, từ 1–20) | `200 OK` | `List<{ movieId, title, ticketsSold, revenue }>` |
| `GET` | `/admin/dashboard/recent-activities` | `limit` (8, từ 1–20) | `200 OK` | `List<{ key, type, description, createdAt }>` (gộp 4 nguồn: `BOOKING_PAID`, `BOOKING_CANCELLED`, `USER_REGISTERED`, `SHOWTIME_CREATED`) |

---

## 10. Giao thức WebSocket STOMP (Trạng thái ghế thời gian thực)

- **Endpoint kết nối (`WebSocketConfig.java`):**
  - Native WebSocket: `ws://localhost:8080/ws` (đang được Frontend sử dụng trong `frontend/hooks/useSeatWebSocket.ts`)
  - SockJS fallback: `http://localhost:8080/ws-sockjs`
- **Cấu hình STOMP:** Broker prefix `/topic`, application prefix `/app`.
- **Kênh đăng ký (Subscribe destination):** `/topic/showtime/{showtimeId}/seats`
- **Cấu trúc bản tin (`SeatStatusEvent`):**
  ```json
  {
    "eventType": "SEAT_BOOKED",
    "showtimeId": 204,
    "userId": 5,
    "seats": [
      {
        "showtimeSeatId": 1024,
        "seatId": 38,
        "seatRow": "D",
        "seatColumn": 8,
        "seatTypeName": "Thường",
        "status": "BOOKED"
      }
    ],
    "lockExpireAt": null,
    "timestamp": "2026-12-08T20:44:01"
  }
  ```
- **Các loại sự kiện (`EventType`):**
  - `SEAT_BOOKED`: phát ngay khi thanh toán thành công (`PaymentService`); cả `SeatSelectionPage` (cập nhật sơ đồ ghế và bỏ chọn ghế trùng) và `PaymentPage` (thông báo và tự chuyển khách thanh toán sau về `/booking/{showtimeId}`) đều đang lắng nghe sự kiện này.
  - `SEAT_RELEASED` / `SEAT_EXPIRED`: phát khi giải phóng hoặc hết hạn giữ ghế trong `SeatHoldService`.
  - `SEAT_HELD` / `SEAT_HOLD_FAILED`: đã khai báo trong enum sự kiện để hỗ trợ mở rộng khi cần cơ chế khóa ghế trước thanh toán.

---

## 11. Next.js Route Handler nội bộ (`frontend/app/api/`)

| Method | Endpoint (Frontend) | Tham số / Body | Mã thành công | Mô tả |
|---|---|---|---|---|
| `POST` | `/api/upload` | `multipart/form-data`, trường `file` | `200 OK` | Lưu tệp ảnh poster phim vào `frontend/public/image/poster/` và trả về `{ "url": "/image/poster/<fileName>" }` |

---

## 12. Ghi chú đối chiếu giữa Backend, Swagger và Frontend

1. **Tính đồng bộ Swagger/OpenAPI:** Dự án tích hợp `springdoc-openapi-starter-webmvc-ui:3.1.1`; các controller REST đều được quét tự động tại `/v3/api-docs` và `/swagger-ui.html`.
2. **Các endpoint Backend đã có nhưng Frontend chưa sử dụng trên giao diện:**
   - `POST /auth/google` (nút Google trên màn hình đăng nhập/đăng ký hiện là thông báo chờ cấu hình).
   - `POST /auth/refresh` (chưa tích hợp interceptor tự động gia hạn token khi gặp `401`).
   - `POST /bookings/holds`, `DELETE /bookings/holds/{showtimeId}` (Frontend chuyển sang luồng gọi thẳng `POST /bookings`).
   - `POST /payments/qr/confirm`, `GET /payments/{paymentId}/status`, `POST /bookings/{id}/payments/vnpay`, `POST /payments/vnpay/create-by-booking`.
   - `POST/PUT/DELETE /seat-types` (quản trị mới đọc `GET /seat-types` trong màn hình thiết kế sơ đồ ghế, chưa có trang CRUD loại ghế riêng).
   - `GET /movies/{id}/reviews` (component `MovieInfoSection` đã viết nhưng chưa hiển thị trên `MovieDetailPage`).
3. **Điểm cần lưu ý về bảo mật để hoàn thiện ở giai đoạn tiếp theo:**
   - Endpoint `POST /api/v1/payment/create-vnpay-url` đang được mở `permitAll()` trong `SecurityConfig` và chấp nhận `userId` từ body; khi triển khai thực tế nên siết về `hasRole("CUSTOMER")` và chỉ lấy `userId` từ JWT.
   - Endpoint `POST /api/upload` trên Next.js hiện chưa kiểm tra quyền `ADMIN`, loại file MIME và giới hạn kích thước ảnh.
