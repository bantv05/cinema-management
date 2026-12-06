# CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI VÀ CƠ SỞ CÔNG NGHỆ

## 1.1. Lý do chọn đề tài và tính cần thiết

Trong những năm gần đây, nhu cầu giải trí tại rạp chiếu phim của khán giả ngày càng tăng cao, đặc biệt vào các dịp cuối tuần, ngày lễ hoặc thời điểm ra mắt những bộ phim thu hút lượng lớn người xem. Tuy nhiên, nếu rạp chiếu phim chỉ vận hành theo cách bán vé trực tiếp tại quầy sẽ phát sinh nhiều hạn chế rõ rệt: khách hàng phải xếp hàng chờ đợi, khó chủ động biết trước vị trí ghế còn trống, còn nhân viên vận hành tốn nhiều công sức xử lý lịch chiếu, sắp xếp phòng chiếu và tổng hợp doanh thu thủ công.

Từ góc độ kỹ thuật phần mềm, bài toán quản lý rạp chiếu phim và đặt vé trực tuyến không chỉ dừng lại ở các thao tác quản lý danh mục thông thường (CRUD) mà còn chứa đựng nhiều bài toán nghiệp vụ thực tế đáng quan tâm:

- **Bài toán dữ liệu đồng thời (Concurrency):** Tại các suất chiếu đông khách, nhiều người dùng có thể cùng truy cập và chọn chung một vị trí ghế tại cùng một thời điểm. Nếu hệ thống không có cơ chế kiểm soát khóa dữ liệu và đồng bộ trạng thái hợp lý, tình trạng bán trùng một ghế cho hai khách hàng khác nhau rất dễ xảy ra.
- **Bài toán ràng buộc nghiệp vụ liên kết chặt chẽ:** Một suất chiếu phụ thuộc vào thời hạn công chiếu của phim, tình trạng hoạt động và sơ đồ ghế thực tế của phòng chiếu, đồng thời không được chồng lấn thời gian với suất chiếu khác trong cùng phòng.
- **Bài toán tích hợp hệ thống bên ngoài và xử lý bất đồng bộ:** Quy trình đặt vé trực tuyến đòi hỏi tích hợp cổng thanh toán (như VNPay) có xác thực chữ ký giao dịch, đồng bộ trạng thái ghế ngay lập tức tới các trình duyệt khác (WebSocket), gửi email xác nhận kèm mã QR mà không làm chậm phản hồi thanh toán, và tự động dọn dẹp các đơn hàng quá hạn không thanh toán.

Vì những lý do trên, em lựa chọn đề tài **"Xây dựng hệ thống quản lý rạp chiếu phim và đặt vé trực tuyến"** nhằm vận dụng các kiến thức đã học về phân tích thiết kế hệ thống, cơ sở dữ liệu quan hệ, lập trình Backend với Spring Boot và phát triển giao diện Frontend với Next.js để xây dựng một sản phẩm hoàn chỉnh, sát với nhu cầu thực tế.

---

## 1.2. Mục tiêu đề tài

Đề tài hướng tới các mục tiêu cụ thể sau:

1. **Phân tích và thiết kế cơ sở dữ liệu quan hệ chặt chẽ** trên PostgreSQL, thể hiện đầy đủ các thực thể phục vụ nghiệp vụ rạp chiếu phim từ phim, thể loại, cụm rạp, phòng chiếu, loại ghế, sơ đồ ghế cho đến suất chiếu, đơn đặt vé, thanh toán và vé điện tử.
2. **Xây dựng hệ thống Backend RESTful API an toàn và nhất quán** bằng Spring Boot, áp dụng xác thực phi trạng thái bằng JWT, phân quyền theo vai trò (`ADMIN`, `CUSTOMER`), xử lý ngoại lệ tập trung và bảo đảm toàn vẹn dữ liệu trong các giao dịch đồng thời.
3. **Hoàn thiện luồng đặt vé trực tuyến khép kín cho khách hàng:** từ tìm kiếm phim, xem thông tin chi tiết và trailer, chọn suất chiếu, chọn vị trí ghế trực quan theo thời gian thực (WebSocket), thanh toán qua cổng VNPay Sandbox, nhận vé điện tử kèm mã QR qua Gmail đến quản lý lịch sử đặt vé cá nhân.
4. **Xây dựng phân hệ Quản trị viên (Admin)** hỗ trợ quản lý danh mục phim, thể loại, cụm rạp, phòng chiếu, thiết kế sơ đồ phòng chiếu trực quan (hỗ trợ ghế Thường, VIP, Couple và lối đi), tạo suất chiếu thủ công hoặc xếp lịch tự động xen kẽ tránh trùng giờ, quản lý đơn đặt vé, quản lý người dùng và xem thống kê Dashboard.

---

## 1.3. Phạm vi thực hiện của đề tài

Để phản ánh chính xác mức độ hoàn thiện của mã nguồn hiện tại, phạm vi đề tài được xác định rõ thành hai phần:

### 1.3.1. Các chức năng đã hoàn thiện trong hệ thống
- **Xác thực và phân quyền:** Đăng ký, đăng nhập bằng email/mật khẩu, mã hóa BCrypt, cấp Access Token JWT (HS256) và Refresh Token lưu dạng băm SHA-256 có cơ chế xoay vòng (Rotation) ở Backend; đăng xuất; kiểm soát truy cập theo vai trò `ADMIN` và `CUSTOMER`; bảo vệ toàn bộ khu vực `/admin/**` trên cả Next.js Proxy và Server Layout.
- **Phân hệ Khách hàng (Client):**
  - Trang chủ với banner phim đang chiếu, danh sách phim nổi bật, phim đang chiếu, phim sắp chiếu và thanh tìm kiếm nhanh.
  - Danh sách phim có lọc theo trạng thái/thể loại/từ khóa; trang chi tiết phim kèm danh sách diễn viên, xem trailer YouTube trực tiếp trong popup và chọn suất chiếu theo rạp/ngày.
  - Trang tra cứu lịch chiếu tổng hợp theo cụm rạp và ngày; trang danh sách cụm rạp kèm bản đồ Google Maps.
  - Màn hình chọn ghế theo sơ đồ thực tế (phân biệt ghế Thường, VIP, Couple rộng 2 ô, lối đi), giới hạn tối đa 8 ghế/đơn, đồng bộ trạng thái ghế qua WebSocket STOMP.
  - Luồng thanh toán qua VNPay Sandbox (tạo URL ký HMAC-SHA512, xử lý callback IPN/Return), chống bán trùng ghế bằng khóa bi quan (`PESSIMISTIC_WRITE`), tự động hủy đơn `PENDING` bị trùng ghế và thông báo chuyển khách thanh toán sau về màn hình chọn ghế khác.
  - Tự động gửi email xác nhận vé điện tử kèm mã QR (PNG nhúng inline CID) qua Gmail và tự động hủy đơn quá hạn thanh toán bằng tác vụ định kỳ (`BookingExpiryScheduler`).
  - Trang cá nhân `/portfolio` cho phép xem thông tin tài khoản, lọc lịch sử đơn theo trạng thái, hủy đơn đang chờ thanh toán và mở lại vé điện tử kèm mã QR.
- **Phân hệ Quản trị viên (Admin):**
  - Trang Dashboard thống kê doanh thu, số vé bán ra, tổng người dùng, tỷ lệ lấp đầy ghế, biểu đồ theo ngày/tháng, top phim bán chạy và hoạt động gần đây (lọc theo 7 ngày, tháng này, năm nay).
  - Quản lý Phim (thêm/sửa/xem chi tiết, tải ảnh poster, ngừng chiếu mềm) và Thể loại phim.
  - Quản lý Cụm rạp và Phòng chiếu (kiểm tra ràng buộc trước khi sửa/xóa).
  - Thiết kế Sơ đồ ghế phòng chiếu trực quan (tùy chỉnh số hàng/cột tối đa 26×30, gán loại ghế Thường/VIP/Couple/Lối đi, tự tính tổng sức chứa).
  - Quản lý Suất chiếu (lọc đa tiêu chí, thêm thủ công chống trùng phòng, công cụ tạo lịch đề xuất tự động xen kẽ nhiều phim có tính 15 phút dọn phòng và né suất đã tồn tại, sửa/xóa theo ràng buộc ghế đã bán).
  - Quản lý Đơn đặt vé (lọc theo trạng thái/rạp/ngày/từ khóa, xem chi tiết ghế, mã vé và giao dịch thanh toán).
  - Quản lý Người dùng (tìm kiếm, lọc, đổi vai trò, khóa/mở khóa tài khoản có bảo vệ chống tự khóa và chống mất tài khoản Admin cuối cùng).

### 1.3.2. Các hạng mục ngoài phạm vi hoặc chưa triển khai hoàn chỉnh
- **Không triển khai RabbitMQ và Redis:** Ban đầu đề tài có dự kiến dùng message queue (RabbitMQ) cho hàng đợi hết hạn giữ ghế, tuy nhiên ở phiên bản thực tế em lựa chọn dùng **Spring `@Scheduled`** kết hợp truy vấn có khóa trên PostgreSQL để giảm độ phức tạp hạ tầng khi triển khai đơn nút (single instance).
- **Thanh toán thực tế:** Hệ thống tích hợp môi trường **VNPay Sandbox** phục vụ kiểm thử đồ án, chưa đấu nối tài khoản merchant sản xuất thực tế.
- **Một số phần mới hoàn thiện ở mức Backend hoặc trang khung (Placeholder):**
  - Đăng nhập Google (`POST /auth/google`) và gia hạn token tự động (`POST /auth/refresh`) đã cài đặt ở Backend nhưng chưa gắn hoàn chỉnh vào nút bấm/interceptor phía Frontend.
  - Các thực thể `Notification`, `GoldenHourConfig`, `ScheduleGenerationLog` đã có bảng trong CSDL để sẵn sàng mở rộng, chưa có bộ API riêng.
  - Các đường dẫn `/admin/revenue`, `/admin/scheduling`, `/admin/payments`, `/admin/roles` trên Frontend hiện là trang khung (`AdminPlaceholder`); trong đó thống kê doanh thu đang hiển thị tại `/admin`, tạo lịch tự động được tích hợp trực tiếp trong hộp thoại tạo suất chiếu tại `/admin/showtimes`, và thông tin thanh toán được xem trong chi tiết từng đơn tại `/admin/bookings`.
  - Chức năng khách hàng gửi đánh giá phim (`POST /movies/{id}/reviews`), bán bắp nước (combo) và máy quét check-in vé tại quầy chưa nằm trong phạm vi bản nộp hiện tại.

---

## 1.4. Cơ sở công nghệ và lý do lựa chọn

Các công nghệ sử dụng trong đồ án đều được đối chiếu trực tiếp từ tệp cấu hình `backend/cinema-booking/pom.xml` và `frontend/package.json`.

### 1.4.1. Công nghệ phía Backend

| Công nghệ / Thư viện | Phiên bản thực tế | Vai trò và lý do lựa chọn trong đồ án |
|---|---|---|
| **Java & Spring Boot** | Java 17, Spring Boot `4.1.1` | Cung cấp hệ sinh thái hoàn chỉnh cho REST API, bảo mật, quản lý giao dịch `@Transactional` và cấu hình nhanh; phù hợp với mô hình ứng dụng doanh nghiệp và định hướng Java Fullstack của em. |
| **Spring Data JPA / Hibernate** | Quản lý bởi Spring Boot `4.1.1` | Hỗ trợ ánh xạ 19 thực thể sang bảng PostgreSQL, hỗ trợ `Specification` để lọc động (phim, suất chiếu, đơn đặt vé, người dùng) và hỗ trợ khóa bi quan `@Lock(PESSIMISTIC_WRITE)`. |
| **PostgreSQL** | `org.postgresql:postgresql` | Hệ quản trị CSDL quan hệ mã nguồn mở ổn định, tuân thủ ACID, hỗ trợ tốt khóa mức dòng (`SELECT ... FOR UPDATE`), ràng buộc `UNIQUE` đa cột và chỉ mục kết hợp (`idx_room_time`). |
| **Spring Security + OAuth2 Resource Server (Nimbus JWT)** | Quản lý bởi Spring Boot `4.1.1` | Xử lý xác thực JWT phi trạng thái (`HS256`) và xác thực Google ID Token qua JWK trực tiếp bằng thư viện Nimbus tích hợp sẵn của Spring mà không cần thêm thư viện ngoài như JJWT. |
| **Spring WebSocket + STOMP** | `spring-websocket:7.0.9`, `spring-messaging:7.0.9` | Thiết lập kênh publish/subscribe `/topic/showtime/{id}/seats` để đẩy cập nhật ghế đã bán tức thời tới các trình duyệt đang mở sơ đồ ghế hoặc trang thanh toán. |
| **Spring Mail + Google ZXing** | `spring-boot-starter-mail`, `zxing:3.5.3` | Sinh ảnh mã QR PNG (240×240 px) từ mã đơn vé và gửi email HTML qua SMTP Gmail bằng cơ chế đính kèm nội tuyến (`cid:qrCodeImage`) chạy bất đồng bộ với `@Async`. |
| **SpringDoc OpenAPI** | `springdoc-openapi-starter-webmvc-ui:3.1.1` | Tự động sinh tài liệu OpenAPI 3 và giao diện Swagger UI tại `/swagger-ui.html`, hỗ trợ kiểm thử nhanh các endpoint Backend. |
| **Bean Validation & Lombok** | Quản lý bởi Spring Boot | Kiểm tra hợp lệ dữ liệu đầu vào tại tầng DTO (`@Valid`, `@NotBlank`, `@Min`, `@Pattern`...) và giảm mã lặp (getter/setter/constructor). |

### 1.4.2. Công nghệ phía Frontend

| Công nghệ / Thư viện | Phiên bản thực tế | Vai trò và lý do lựa chọn trong đồ án |
|---|---|---|
| **Next.js (App Router) & React** | Next.js `16.3.6`, React `19.2.8` | Tổ chức định tuyến rõ ràng theo nhóm layout `(client)` và `admin/(dashboard)`, hỗ trợ kiểm tra phiên đăng nhập Admin phía server (`serverSession.ts`) và `proxy.ts` bảo vệ đường dẫn quản trị, đồng thời hỗ trợ rewrite `/api/v1/:path*` sang Backend. |
| **TypeScript** | `^5` | Ràng buộc kiểu dữ liệu rõ ràng giữa DTO trả về từ Backend và giao diện Frontend, giúp phát hiện sớm lỗi sai tên trường khi biên dịch (`tsc --noEmit`). |
| **Tailwind CSS & Material UI (MUI)** | Tailwind `^4`, `@mui/material: 9.4.0` | Kết hợp linh hoạt: Tailwind CSS dùng để dựng nhanh bố cục tối hiện đại cho phía Khách hàng và lưới sơ đồ ghế, trong khi MUI hỗ trợ các thành phần biểu mẫu, hộp thoại (`Dialog`), bảng và điều khiển cho phía Quản trị. |
| **Axios, Lucide React, Sonner, qrcode** | `axios: 1.20.0`, `lucide-react: 1.52.0`, `sonner: 2.0.8`, `qrcode: ^1.5.4` | `Axios` gom cấu hình gọi API và tự gắn `Authorization: Bearer` qua interceptor; `Sonner` hiển thị thông báo nổi; `qrcode` sinh ảnh QR trực tiếp trong hộp thoại xem vé tại trang cá nhân `/portfolio`. |
