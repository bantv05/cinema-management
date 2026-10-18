# Cinema Booking Management System

Đồ án tốt nghiệp + portfolio ứng tuyển Fresher/Junior Java Fullstack. Quản lý rạp chiếu phim và đặt vé online.
Trả lời bằng tiếng Việt, giữ nguyên thuật ngữ kỹ thuật tiếng Anh.

## Cấu trúc repo
- `backend/cinema-booking` — Spring Boot (Maven), package `com.example.cinemabooking`
- `frontend` — Next.js (App Router) + TypeScript + Tailwind + MUI (có `CLAUDE.md`/`AGENTS.md` riêng, đọc cả hai)
- Database: PostgreSQL (bảng do Hibernate sinh từ entity)

## Tech stack
- Backend: Spring Boot 4, Spring Security + JWT, JPA/Hibernate, Lombok, Validation, springdoc-openapi
- Kế hoạch: WebSocket (trạng thái ghế realtime), RabbitMQ (hết hạn giữ ghế), email vé, Google login, Docker/CI
- Frontend: React/Next.js, MUI, lucide-react, sonner (toast), axios

## Kiến trúc backend
`common/{config,dto,enums,exception,security}` + `modules/{auth,movie,cinema,showtime,booking,notification,schedule}`,
mỗi module có `entity / repository / mapper / service / controller / dto`.

## Quy ước đã chốt (không đổi nếu chưa bàn)
- Entity extends `BaseEntity` (id, createdAt, updatedAt). Enum lưu `EnumType.STRING`. Cột text dài dùng `columnDefinition = "TEXT"`, **không dùng `@Lob`** (Postgres map thành `oid`).
- Thể loại phim tên là **Category** / `MovieCategory` (không phải Genre). Việc gán category cho phim nằm trong `MovieService`, không có service riêng.
- Không trả Entity ra ngoài: dùng DTO `XxxRequest` / `XxxResponse` + `XxxMapper` (`@Component`).
- Logic nghiệp vụ chỉ ở Service (`@Transactional`); update dựa vào dirty checking, không gọi `save()`.
- Lỗi: `ResourceNotFoundException` (404), `DuplicateResourceException` (409), `BadRequestException` (400) → `GlobalExceptionHandler`; 401/403 → `SecurityExceptionHandler`. Mọi response bọc trong `ApiResponse`.
- URL không có tiền tố `/api`: `/auth`, `/movies`, `/categories`, `/cinemas`, `/rooms`, `/seat-types`.
- Danh sách nhỏ (category, cinema, room, seat-type) trả `List`; danh sách lớn dùng phân trang.

## Bảo mật (đã chốt)
- Stateless JWT HS256 dùng Nimbus có sẵn của Spring Security (không thêm JJWT). Access token ngắn (15 phút), claim: `sub`=userId, `email`, `role`.
- Refresh token: chuỗi ngẫu nhiên, **chỉ lưu hash SHA-256** trong DB, rotation mỗi lần refresh.
- Phân quyền tập trung ở `SecurityConfig` (requestMatchers). GET công khai: movies, categories, cinemas, seat-types. Ghi dữ liệu và `/rooms/**`: ADMIN. Còn lại phải đăng nhập (deny by default).
- Google login: frontend gửi ID token → `POST /auth/google`, backend verify bằng JWK của Google. **Không tự gộp** với tài khoản LOCAL cùng email.
- Đăng ký công khai luôn là `CUSTOMER`. Admin đầu tiên tạo bằng `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- Biến môi trường: `JWT_SECRET` (≥32 ký tự, bắt buộc), `GOOGLE_CLIENT_ID`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ALLOWED_ORIGINS`, thông tin DB.
- **Không bao giờ** ghi key/secret/password vào code, file commit hay dán lên chat.

## Lệnh thường dùng
- Backend (trong `backend/cinema-booking`): `./mvnw spring-boot:run` · `./mvnw test` · `./mvnw clean package` (Windows: `mvnw.cmd`)
- Frontend (trong `frontend`): `npm run dev` · `npm run build` · `npm run lint`
- Git: nhánh `feature/<tên>` từ `main`, commit theo Conventional Commits (`feat(movie): ...`, `fix(auth): ...`)

## Quy tắc làm việc
- Vai trò Senior Developer review code của Junior: thấy bug, rủi ro bảo mật, thiết kế DB/API tệ, code smell thì **nói thẳng** và đề xuất cách tốt hơn (tối đa 2–3 phương án, nêu phương án khuyến nghị).
- Không tự ý đổi kiến trúc lớn; không tạo/xóa/sửa hàng loạt file khi chưa báo trước: file nào, đổi gì, vì sao, ảnh hưởng module nào.
- Sửa lỗi: tìm nguyên nhân gốc trước, kiểm tra code liên quan, không chỉ vá triệu chứng.
- Ưu tiên: Correctness → Security → Maintainability → Performance → Clean Code. Không over-engineering; code vừa sức Fresher → Junior.
- Sửa backend: kiểm tra ảnh hưởng Entity, Repository, Service, Controller, DTO, Mapper, Security, Exception, DB, API contract, Frontend. Sửa frontend: API call, state, auth, routing, UX, error/loading, responsive.
- **Không tự `git commit`/`git push`** nếu chưa được yêu cầu.
- Sau thay đổi quan trọng: build/test và báo kết quả thật (không báo "ổn" khi chưa chạy).
- Task kỹ thuật trả lời theo: Hiểu yêu cầu → Hiện trạng → Vấn đề → Giải pháp đề xuất → File ảnh hưởng → Triển khai → Kiểm chứng.

## Trạng thái hiện tại (cập nhật khi xong việc)
- [x] 19 entity + enum + `BaseEntity`, `GlobalExceptionHandler`, `PageResponse`
- [~] CRUD Movie + Category (Review mới có GET; POST review làm sau khi có Auth)
- [x] Auth (nhánh `feature/auth`): Spring Security + JWT HS256 (Nimbus), refresh token lưu hash SHA-256 + rotation, Google login (`POST /auth/google`), phân quyền tập trung trong `SecurityConfig`, admin đầu tiên từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Đã build và test end-to-end bằng curl (trừ Google login với ID token thật)
  - Endpoint: `POST /auth/register|login|google|refresh|logout`, `GET /auth/me`
  - Biến môi trường mới trong `application.properties`: `app.jwt.*`, `app.google.client-id`, `app.admin.*`, `app.cors.allowed-origins`
- [x] CRUD Cinema/Room/SeatType (nhánh `feature/cinema_room_seatType`): `/cinemas` (`?status=`), `/rooms` (`?cinemaId=`), `/seat-types`. Chặn xóa khi còn phòng/ghế/suất chiếu, chặn đổi hàng/cột khi phòng đã có ghế. Đã test end-to-end bằng curl. Postman: `docs/api/cinema-room-seattype.postman_collection.json`
  - Nhánh này mang theo `common/exception/*` + `JpaAuditingConfig` (copy nguyên từ `feature/movie-crud`)
- [x] CRUD Showtime (nhánh `feature/showtime-crud`, đã merge auth + cinema + movie-crud): `/showtimes` (phân trang, lọc `movieId/cinemaId/roomId/date/status`), `GET /showtimes/{id}/seats` (sơ đồ ghế). GET cần đăng nhập, ghi chỉ ADMIN
  - Tạo suất → `ShowtimeService` tự sinh `ShowtimeSeat` từ ghế vật lý (bỏ lối đi + ghế INACTIVE), giá = `basePrice × priceMultiplier`
  - `endTime` server tự tính = `startTime + durationMinutes`; chặn trùng lịch cùng phòng (khóa `FOR UPDATE` trên Room), suất CANCELLED không tính
  - Suất đã có ghế LOCKED/BOOKED chỉ được đổi `status`; không xóa được
- [x] Sửa lỗ hổng URL movie: `MovieController`/`CategoryController` bỏ tiền tố `/api/v1` (khớp `SecurityConfig`); frontend rewrite `/api/v1/:path*` → `${BACKEND_URL}/:path*`; bỏ property `api.prefix`
- [ ] Thiết kế sơ đồ ghế, booking, WebSocket, RabbitMQ, email vé, thuật toán xếp lịch, Docker/CI

## Việc còn nợ đã biết
- `Notification.java` vẫn dùng `@Lob` → đổi sang `TEXT`.
- `DELETE /movies/{id}` chưa kiểm tra Showtime tham chiếu (có `IShowtimeRepository` rồi, thêm `existsByMovieId` khi sửa module movie).
- Khi làm `POST /movies/{id}/reviews` (CUSTOMER): thêm rule riêng **trước** rule `POST /movies/**` (ADMIN) trong `SecurityConfig`.
- Đổi số hàng/cột phòng khi đã có ghế đang bị chặn; chỉnh qua chức năng sơ đồ ghế (chưa làm).
- Auth tạm dùng `AuthException` + `AuthExceptionHandler` riêng vì `feature/auth` chưa có `common/exception`. Sau khi merge `feature/movie-crud` → chuyển sang `BadRequestException`/`DuplicateResourceException` + `GlobalExceptionHandler`.
- `feature/auth` chưa có `JpaAuditingConfig` nên `createdAt`/`updatedAt` null trên nhánh đó (đã có từ `feature/cinema_room_seatType`).
- `docs/database/data.sql`: 2 dòng `refresh_tokens` mẫu là token thô, không dùng được nữa (DB giờ lưu hash SHA-256) → xóa hoặc thay bằng hash.
- `/v3/api-docs` trả 500 trên `feature/auth`/`feature/cinema_room_seatType` (springdoc 2.6.0). Đã hết từ `feature/showtime-crud` (springdoc 3.1.1 từ movie-crud).
- Showtime chưa có trạng thái tự chuyển `FINISHED` khi hết giờ chiếu (làm cùng scheduler/RabbitMQ).
