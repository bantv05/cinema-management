# CHƯƠNG 2: PHÂN TÍCH YÊU CẦU HỆ THỐNG

## 2.1. Phân tích các tác nhân (Actors)

Dựa trên phân quyền thực tế trong `UserRole` (`CUSTOMER`, `STAFF`, `ADMIN`) và `SecurityConfig.java`, hệ thống có các nhóm tác nhân chính sau:

1. **Khách vãng lai (Guest):** Người dùng chưa đăng nhập vào hệ thống. Có thể truy cập các API công khai (`GET /movies/**`, `/categories/**`, `/cinemas/**`, `/seat-types/**`, `/showtimes/**`) để xem trang chủ, tìm kiếm phim, xem chi tiết phim, xem trailer, xem lịch chiếu theo rạp/ngày, xem sơ đồ ghế trống của suất chiếu và đăng ký hoặc đăng nhập tài khoản.
2. **Khách hàng (Customer — `ROLE_CUSTOMER`):** Người dùng đã đăng ký và đăng nhập vào hệ thống. Ngoài các quyền của Khách vãng lai, Khách hàng có thể tạo đơn đặt vé (`POST /bookings`), thanh toán trực tuyến qua VNPay, hủy đơn đang chờ thanh toán (`POST /bookings/{id}/cancel`), nhận email vé điện tử kèm mã QR, xem thông tin tài khoản và tra cứu lịch sử đặt vé tại `/portfolio`.
3. **Quản trị viên (Admin — `ROLE_ADMIN`):** Người vận hành hệ thống rạp chiếu phim, đăng nhập tại `/admin/login`. Có quyền truy cập khu vực `/admin/**`, `/rooms/**` và toàn bộ thao tác thêm/sửa/xóa đối với phim, thể loại phim, cụm rạp, phòng chiếu, sơ đồ ghế, loại ghế, suất chiếu, đồng thời xem thống kê Dashboard, theo dõi đơn đặt vé và quản lý tài khoản người dùng (khóa/mở khóa, phân quyền).
4. **Cổng thanh toán VNPay (External System):** Tác nhân hệ thống bên ngoài chịu trách nhiệm tiếp nhận yêu cầu thanh toán từ trình duyệt khách hàng, xác thực thông tin thẻ/OTP và gửi kết quả giao dịch kèm chữ ký `HMAC-SHA512` về Backend thông qua Return URL và IPN URL.

> **Ghi chú về vai trò `STAFF`:** Trong `UserRole` và giao diện phân quyền người dùng của Admin đã định nghĩa vai trò `STAFF` (Nhân viên rạp) để mở rộng về sau (ví dụ check-in soát vé tại quầy); tuy nhiên ở phiên bản hiện tại, khu vực quản trị `/admin/**` chỉ cấp quyền cho `ADMIN` (`isAdminSession` kiểm tra `role === "ADMIN"`).

---

## 2.2. Yêu cầu chức năng

### 2.2.1. Phân hệ Khách hàng

| Mã YC | Nhóm chức năng | Mô tả chi tiết yêu cầu (đối chiếu mã nguồn) |
|---|---|---|
| RF-01 | Tài khoản & Xác thực | Đăng ký tài khoản mới (`LOCAL`, mặc định `CUSTOMER`), đăng nhập bằng email/mật khẩu, đăng xuất thu hồi Refresh Token, xem thông tin cá nhân (`GET /auth/me`). |
| RF-02 | Khám phá phim | Hiển thị banner phim đang chiếu, danh sách phim nổi bật theo điểm đánh giá, phim đang chiếu, phim sắp chiếu; tìm kiếm phim theo từ khóa và lọc theo trạng thái, thể loại. |
| RF-03 | Chi tiết phim & Trailer | Xem đầy đủ mô tả, thời lượng, phân loại độ tuổi, đạo diễn, danh sách diễn viên, thể loại; xem trailer YouTube trực tiếp qua cửa sổ nổi trên trang; xem lịch chiếu của phim theo ngày và rạp. |
| RF-04 | Tra cứu lịch chiếu & Rạp | Xem lịch chiếu tổng hợp theo ngày và cụm rạp (`/showtimes`); xem danh sách rạp chiếu kèm địa chỉ, hotline và vị trí trên bản đồ Google Maps (`/cinemas`). |
| RF-05 | Chọn ghế thời gian thực | Hiển thị sơ đồ phòng chiếu đúng theo cấu trúc thực tế (ghế Thường, VIP, Couple rộng 2 ô, lối đi), cho phép phóng to/thu nhỏ, chọn tối đa 8 ghế/đơn, tự tính tổng tiền và cập nhật trạng thái ghế đã bán qua WebSocket mà không cần tải lại trang. |
| RF-06 | Tạo đơn & Thanh toán VNPay | Xác nhận độ tuổi trước khi tạo đơn `PENDING` (hạn thanh toán 5 phút); chuyển sang cổng thanh toán VNPay Sandbox; xác thực kết quả trả về và hiển thị trạng thái thành công/thất bại. |
| RF-07 | Xử lý trùng ghế & Quá hạn | Nếu hai khách cùng giữ đơn cho cùng vị trí ghế, người hoàn tất thanh toán trước nhận ghế; khách thanh toán sau nhận thông báo ngay tại màn hình thanh toán (qua WebSocket/polling) và tự động quay về sơ đồ chọn ghế khác. Đơn không thanh toán sau thời hạn sẽ tự động chuyển sang `EXPIRED`. |
| RF-08 | Vé điện tử & Lịch sử vé | Tự động gửi email xác nhận vé kèm mã QR về Gmail sau khi thanh toán thành công; cho phép xem lịch sử đặt vé tại `/portfolio`, lọc theo trạng thái (`PAID`, `PENDING`, `CANCELLED`, `EXPIRED`), hủy đơn `PENDING` và mở lại mã QR của vé đã mua. |

### 2.2.2. Phân hệ Quản trị viên

| Mã YC | Nhóm chức năng | Mô tả chi tiết yêu cầu (đối chiếu mã nguồn) |
|---|---|---|
| RA-01 | Đăng nhập & Bảo vệ trang quản trị | Đăng nhập riêng tại `/admin/login`, từ chối tài khoản không có vai trò `ADMIN`, kiểm tra phiên trên cả Next.js Proxy và Server Layout trước khi tải trang quản trị. |
| RA-02 | Dashboard thống kê | Thống kê tổng doanh thu, số vé bán ra, tổng số khách hàng, tỷ lệ lấp đầy ghế, số phim đang/sắp chiếu, biểu đồ doanh thu – lượng vé theo ngày/tháng, top phim bán chạy và danh sách hoạt động gần đây (lọc theo 7 ngày, tháng này, năm nay). |
| RA-03 | Quản lý Phim & Thể loại | Thêm, sửa, tìm kiếm, lọc theo trạng thái, tải ảnh poster, ngừng chiếu mềm phim (`ENDED`) và quản lý danh mục thể loại (chặn xóa thể loại đang được sử dụng). |
| RA-04 | Quản lý Cụm rạp & Phòng chiếu | Thêm, sửa, xóa cụm rạp (chặn xóa khi còn phòng) và phòng chiếu (chặn đổi rạp/kích thước khi đã có ghế, chặn xóa khi còn ghế hoặc suất chiếu). |
| RA-05 | Thiết kế sơ đồ ghế | Trình thiết kế lưới trực quan cho từng phòng (tối đa 26 hàng × 30 cột), gán ghế Thường, VIP, Couple (chiếm 2 ô), lối đi hoặc xóa ô; tự động cập nhật tổng sức chứa phòng và chặn sửa sơ đồ nếu phòng đã có suất chiếu. |
| RA-06 | Quản lý & Lập lịch suất chiếu | Lọc danh sách suất chiếu theo phim, rạp, phòng, ngôn ngữ, khoảng ngày, trạng thái; tạo suất thủ công hoặc dùng công cụ **Tạo đề xuất tự động** xếp xen kẽ các phim đã chọn (tự chừa 15 phút dọn phòng, né các suất đã có trong CSDL và lọc theo ngày khởi chiếu/ngừng chiếu); tự động sinh danh sách ghế và giá ghế theo hệ số; chặn trùng giờ trong cùng phòng. |
| RA-07 | Quản lý Đơn đặt vé | Tra cứu, lọc toàn bộ đơn đặt vé theo từ khóa, trạng thái, rạp và khoảng ngày; xem chi tiết đơn gồm khách hàng, ghế, mã vé và giao dịch thanh toán. |
| RA-08 | Quản lý Người dùng | Tìm kiếm, lọc tài khoản theo vai trò và trạng thái; xem chi tiết tài khoản; khóa/mở khóa và thay đổi vai trò người dùng (ngăn tự khóa bản thân và ngăn mất tài khoản `ADMIN` cuối cùng). |

---

## 2.3. Yêu cầu phi chức năng

- **Bảo mật và toàn vẹn dữ liệu:**
  - Mật khẩu người dùng phải được băm bằng BCrypt trước khi lưu; không lưu mật khẩu dạng văn bản rõ.
  - Refresh Token chỉ lưu giá trị băm `SHA-256` (64 ký tự hex) trong cơ sở dữ liệu và áp dụng xoay vòng token (Rotation) ở mỗi lần cấp mới.
  - Mọi yêu cầu ghi dữ liệu quản trị đều phải đi qua kiểm tra JWT và vai trò `ROLE_ADMIN` tại `SecurityConfig`; dữ liệu giao dịch VNPay bắt buộc phải xác thực chữ ký `HMAC-SHA512` và đối chiếu số tiền trước khi chốt đơn.
- **Xử lý đồng thời (Concurrency):**
  - Hai khách hàng thanh toán cùng một vị trí ghế tại cùng thời điểm không được phép cùng tạo vé thành công; sử dụng khóa bi quan `PESSIMISTIC_WRITE` theo thứ tự ID ghế tăng dần để tránh deadlock.
  - Hai yêu cầu tạo suất chiếu song song trong cùng một phòng chiếu phải được tuần tự hóa bằng khóa trên bản ghi `Room` (`lockRoomById`) để không phát sinh suất chiếu chồng lấn.
- **Thời gian thực và trải nghiệm phản hồi:**
  - Trạng thái ghế đã bán phải được cập nhật qua WebSocket STOMP tới các phiên đang mở sơ đồ ghế hoặc trang thanh toán mà không yêu cầu tải lại trang.
  - Tác vụ gửi email kèm tạo ảnh QR chạy bất đồng bộ (`@Async`) để không làm chậm thời gian trả về sau khi thanh toán thành công.
- **Khả năng bảo trì và mở rộng:**
  - Mã nguồn Backend chia module theo miền nghiệp vụ, tách rõ tầng Controller – Service – Repository – Mapper – DTO; sử dụng `GlobalExceptionHandler` chuẩn hóa cấu trúc lỗi `ApiResponse`.
  - Mã nguồn Frontend dùng TypeScript chặt chẽ, tách riêng tầng gọi API (`frontend/services/`), cấu hình xác thực (`frontend/lib/auth/`) và phân hệ giao diện `(client)` / `admin`.

---

## 2.4. Sơ đồ Use Case tổng quát

```mermaid
flowchart LR
    Guest([Khách vãng lai])
    Customer([Khách hàng])
    Admin([Quản trị viên])
    VNPay([Cổng VNPay])

    subgraph Client["Phân hệ Khách hàng"]
        UC1["Xem phim, tìm kiếm & xem Trailer"]
        UC2["Xem lịch chiếu & cụm rạp"]
        UC3["Đăng ký / Đăng nhập"]
        UC4["Chọn ghế thời gian thực"]
        UC5["Đặt vé & thanh toán VNPay"]
        UC6["Nhận vé QR qua Email & xem /portfolio"]
        UC7["Hủy đơn chờ thanh toán"]
    end

    subgraph Manage["Phân hệ Quản trị"]
        UC8["Xem Dashboard thống kê"]
        UC9["Quản lý Phim & Thể loại"]
        UC10["Quản lý Rạp & Phòng chiếu"]
        UC11["Thiết kế sơ đồ ghế phòng chiếu"]
        UC12["Tạo & quản lý Suất chiếu (Tự động / Thủ công)"]
        UC13["Quản lý Đơn đặt vé"]
        UC14["Quản lý Người dùng & Phân quyền"]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Customer --> UC1
    Customer --> UC2
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Customer --> UC7
    UC5 --> VNPay

    Admin --> UC8
    Admin --> UC9
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
```

---

## 2.5. Đặc tả các Use Case chính

### 2.5.1. Use Case: Đặt vé xem phim và thanh toán VNPay (UC-05)
- **Tác nhân chính:** Khách hàng (`CUSTOMER`). Tác nhân phụ: Cổng thanh toán VNPay.
- **Tiền điều kiện:** Khách hàng đã đăng nhập bằng tài khoản `ACTIVE`; suất chiếu ở trạng thái `SCHEDULED`, chưa bắt đầu và còn ghế `AVAILABLE`.
- **Luồng sự kiện chính:**
  1. Khách hàng chọn từ 1 đến 8 ghế trên sơ đồ phòng chiếu (`/booking/[showtimeId]`) và nhấn **Tiếp tục**.
  2. Hệ thống hiển thị hộp thoại xác nhận độ tuổi của phim; sau khi khách xác nhận, Frontend gọi `POST /bookings`.
  3. Backend hủy các đơn `PENDING` cũ (nếu có) của cùng khách hàng trên suất chiếu này, kiểm tra ghế chưa `BOOKED`, tạo đơn `PENDING` (hạn 5 phút) và trả về `bookingId`.
  4. Khách hàng được chuyển tới `/payment/[bookingId]` để kiểm tra lại thông tin ghế, tổng tiền và đồng hồ đếm ngược.
  5. Khách hàng nhấn **Thanh toán VNPay**; Frontend gọi `POST /api/v1/payment/create-vnpay-url`. Backend kiểm tra lại trạng thái đơn/ghế, tạo bản ghi `Payment` (`PENDING`) và trả về URL thanh toán VNPay đã ký `HMAC-SHA512`.
  6. Khách hàng hoàn tất nhập thông tin thẻ/OTP trên VNPay Sandbox; VNPay chuyển hướng về `/payment-result` và gửi callback xác thực về Backend.
  7. Backend kiểm tra chữ ký, khóa danh sách ghế theo ID tăng dần, cập nhật ghế sang `BOOKED`, đơn sang `PAID`, giao dịch sang `SUCCESS`, sinh mã vé `Ticket`, hủy các đơn `PENDING` khác bị trùng ghế, phát sự kiện WebSocket `SEAT_BOOKED` và gửi email vé kèm mã QR.
- **Luồng ngoại lệ:**
  - *Trùng ghế khi thanh toán:* Nếu một khách khác đã thanh toán thành công cho ghế đó trước, khách đến sau nhận thông báo ngay tại `/payment/[bookingId]` (qua WebSocket/polling) hoặc tại `/payment-result` và được tự động chuyển về `/booking/[showtimeId]` để chọn ghế khác.
  - *Quá hạn thanh toán (5 phút):* Đồng hồ đếm ngược về `00:00` sẽ khóa nút thanh toán trên giao diện; tác vụ nền `BookingExpiryScheduler` định kỳ chuyển đơn quá hạn sang `EXPIRED`.
  - *Khách hủy giao dịch:* Nếu khách bấm quay lại hoặc hủy trên VNPay, đơn được chuyển sang `CANCELLED`.

### 2.5.2. Use Case: Thiết kế sơ đồ ghế phòng chiếu (UC-11)
- **Tác nhân chính:** Quản trị viên (`ADMIN`).
- **Tiền điều kiện:** Quản trị viên đã đăng nhập; phòng chiếu đã được tạo và chưa có suất chiếu nào tham chiếu.
- **Luồng sự kiện chính:**
  1. Quản trị viên mở danh sách phòng chiếu (`/admin/rooms`) và chọn **Sơ đồ ghế** (`/admin/rooms/[roomId]/seat-map`).
  2. Hệ thống tải cấu trúc lưới hiện tại (`GET /rooms/{roomId}/seats`) và danh sách loại ghế (`GET /seat-types`).
  3. Quản trị viên điều chỉnh số hàng (1–26), số cột (1–30), chọn cọ loại ghế (Thường, VIP, Couple rộng 2 ô, Lối đi hoặc Xóa ô) và vẽ trực tiếp trên lưới.
  4. Quản trị viên nhấn **Lưu** (`PUT /rooms/{roomId}/seats`). Backend kiểm tra tính hợp lệ (không tràn biên, không đè ô, lối đi không gán loại ghế, phòng chưa có suất chiếu), thay thế danh sách `Seat` và tự động cập nhật `totalRows`, `totalColumns`, `totalSeats` của phòng.
- **Luồng ngoại lệ:** Nếu phòng đã có suất chiếu, Backend từ chối cập nhật (`400 Bad Request`) để bảo toàn tính nhất quán với các suất chiếu và vé đã phát hành.

### 2.5.3. Use Case: Tạo suất chiếu tự động và thủ công (UC-12)
- **Tác nhân chính:** Quản trị viên (`ADMIN`).
- **Tiền điều kiện:** Đã có cụm rạp hoạt động, phòng chiếu đang `ACTIVE` có sơ đồ ghế (`totalSeats > 0`) và phim chưa ở trạng thái `ENDED`.
- **Luồng sự kiện chính (Tạo tự động):**
  1. Quản trị viên mở hộp thoại **Tạo suất chiếu** tại `/admin/showtimes`.
  2. Quản trị viên chọn khoảng ngày, khung giờ hoạt động, cụm rạp, giá vé cơ bản và tích chọn các bộ phim mong muốn (mặc định chưa chọn sẵn phim nào).
  3. Khi nhấn **Tạo đề xuất**, hệ thống tải các suất chiếu đã có trong CSDL của rạp trong khoảng ngày chọn, lọc phim phù hợp theo ngày khởi chiếu/ngừng chiếu, rồi tự động sắp xếp xen kẽ các phim trên từng phòng, chừa 15 phút dọn phòng và bỏ qua khung giờ đã có suất.
  4. Quản trị viên xem trước lưới lịch theo từng ngày, có thể sửa hoặc xóa từng suất đề xuất rồi nhấn **Lưu**. Frontend gọi tuần tự `POST /showtimes`; Backend khóa `Room` bằng `PESSIMISTIC_WRITE`, kiểm tra không chồng lấn giờ, tạo `Showtime` và sinh toàn bộ `ShowtimeSeat`.
- **Luồng ngoại lệ:** Nếu tạo thủ công chọn khung giờ trùng với suất khác trong cùng phòng, giao diện và Backend đều báo lỗi và chặn lưu.
