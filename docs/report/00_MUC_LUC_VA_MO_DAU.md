# BÁO CÁO ĐỒ ÁN TỐT NGHIỆP

> **Ghi chú trước khi xuất Word/PDF:** Các trường nằm trong dấu ngoặc vuông `[CẦN ĐIỀN ...]` cần sinh viên điền thông tin cá nhân/trường theo đúng mẫu bìa của khoa.

---

## THÔNG TIN BÌA

- **Trường:** [CẦN ĐIỀN TÊN TRƯỜNG ĐẠI HỌC]
- **Khoa:** [CẦN ĐIỀN TÊN KHOA]
- **Ngành:** Công nghệ thông tin
- **Đề tài:** **XÂY DỰNG HỆ THỐNG QUẢN LÝ RẠP CHIẾU PHIM VÀ ĐẶT VÉ TRỰC TUYẾN**
- **Tên hệ thống triển khai:** Cinemê (Cinema Booking Management System)
- **Giảng viên hướng dẫn:** [CẦN ĐIỀN HỌC HÀM / HỌC VỊ + HỌ TÊN GVHD]
- **Sinh viên thực hiện:** Trịnh Văn Bản
- **Lớp:** 22CT3
- **Mã số sinh viên:** [CẦN ĐIỀN MSSV]
- **Địa điểm, thời gian:** [CẦN ĐIỀN THÀNH PHỐ], tháng 12 năm 2026

---

## LỜI CAM ĐOAN

Em xin cam đoan toàn bộ nội dung trong báo cáo đồ án tốt nghiệp với đề tài **"Xây dựng hệ thống quản lý rạp chiếu phim và đặt vé trực tuyến"** cùng mã nguồn của hệ thống là kết quả nghiên cứu, thiết kế và thực hiện của bản thân em dưới sự hướng dẫn của giảng viên hướng dẫn.

Các công cụ, thư viện mã nguồn mở và tài liệu kỹ thuật được sử dụng trong quá trình xây dựng hệ thống đều được trích dẫn rõ ràng ở mục Tài liệu tham khảo. Những kết quả trình bày trong báo cáo phản ánh đúng chức năng thực tế đã cài đặt trên mã nguồn dự án. Em xin chịu hoàn toàn trách nhiệm về lời cam đoan này.

*Sinh viên thực hiện*  
**Trịnh Văn Bản**

---

## LỜI CẢM ƠN

Trong suốt thời gian học tập tại trường và thực hiện đồ án tốt nghiệp, em đã nhận được sự giảng dạy, hướng dẫn và hỗ trợ từ quý thầy cô cùng bạn bè.

Trước hết, em xin gửi lời cảm ơn chân thành đến giảng viên hướng dẫn [CẦN ĐIỀN TÊN GVHD], người đã định hướng đề tài, góp ý chi tiết về mặt phân tích nghiệp vụ, cấu trúc hệ thống cũng như cách trình bày báo cáo trong suốt quá trình em thực hiện đồ án.

Em cũng xin cảm ơn quý thầy cô trong Khoa [CẦN ĐIỀN TÊN KHOA] đã trang bị cho em những kiến thức nền tảng về lập trình, cơ sở dữ liệu, kỹ thuật phần mềm và phát triển ứng dụng web để em có thể vận dụng vào sản phẩm thực tế này.

Do thời gian thực hiện có hạn và kinh nghiệm thực tế còn chưa nhiều, báo cáo và hệ thống chắc chắn không tránh khỏi những thiếu sót. Em rất mong nhận được ý kiến đóng góp từ quý thầy cô trong hội đồng để em tiếp tục hoàn thiện sản phẩm và nâng cao kỹ năng chuyên môn sau này.

---

## TÓM TẮT ĐỒ ÁN

Trong hoạt động kinh doanh rạp chiếu phim hiện nay, việc tra cứu lịch chiếu, chọn vị trí ghế ngồi và thanh toán vé trực tuyến giúp giảm tải cho quầy bán vé truyền thống và rút ngắn thời gian chờ đợi của khán giả. Ở phía vận hành, người quản trị cũng cần một công cụ tập trung để quản lý danh mục phim, cụm rạp, phòng chiếu, sơ đồ ghế, lịch chiếu và theo dõi doanh thu theo từng giai đoạn.

Trong đồ án này, em xây dựng hệ thống **Quản lý rạp chiếu phim và đặt vé trực tuyến (Cinemê)** theo mô hình Client–Server tách biệt giữa Frontend và Backend:

- **Backend** sử dụng **Java 17** và **Spring Boot 4.1.1**, tổ chức theo kiến trúc Modular Monolith với các module rõ ràng (`auth`, `movie`, `cinema`, `showtime`, `booking`, `dashboard`, cùng các thực thể mở rộng `notification`, `schedule`). Hệ thống dùng **PostgreSQL** làm hệ quản trị cơ sở dữ liệu, **Spring Security + Nimbus JWT (HS256)** để xác thực và phân quyền theo vai trò, **Spring WebSocket (STOMP)** để đồng bộ trạng thái ghế theo thời gian thực, tích hợp cổng **VNPay Sandbox** (ký và kiểm tra chữ ký `HMAC-SHA512`), tạo mã QR bằng **Google ZXing** để gửi vé điện tử qua **SMTP Gmail** theo cơ chế bất đồng bộ (`@Async`), và dùng **Spring `@Scheduled`** để tự động hủy các đơn quá hạn thanh toán cũng như cập nhật trạng thái phim và suất chiếu.
- **Frontend** sử dụng **Next.js 16.3.6 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4** và **Material UI (MUI 9)**, gồm hai phân hệ chính: giao diện dành cho Khách hàng (xem phim, xem trailer, tra cứu lịch chiếu, chọn ghế thời gian thực, thanh toán VNPay, quản lý lịch sử vé và mã QR cá nhân) và giao diện Quản trị viên (Dashboard thống kê, quản lý phim, thể loại, cụm rạp, phòng chiếu, thiết kế sơ đồ ghế trực quan, tạo suất chiếu thủ công và xếp lịch tự động xen kẽ, quản lý đơn đặt vé và quản lý người dùng).

Điểm trọng tâm kỹ thuật mà em tập trung giải quyết trong hệ thống là **bài toán đồng thời khi nhiều khách hàng cùng chọn chung vị trí ghế trên một suất chiếu** (sử dụng khóa bi quan `PESSIMISTIC_WRITE` theo thứ tự ID tăng dần kết hợp cơ chế *thanh toán trước nhận ghế trước*, tự động hủy đơn `PENDING` bị trùng ghế và thông báo chuyển hướng khách thanh toán sau qua WebSocket) cùng **bài toán chống trùng lịch chiếu trong cùng phòng** khi quản trị viên tạo hoặc cập nhật suất chiếu.

---

## DANH MỤC TỪ VIẾT TẮT

| Từ viết tắt | Tiếng Anh | Giải thích |
|---|---|---|
| API | Application Programming Interface | Giao diện lập trình ứng dụng |
| ACID | Atomicity, Consistency, Isolation, Durability | Bốn tính chất đảm bảo tính toàn vẹn giao dịch cơ sở dữ liệu |
| CID | Content-ID | Định danh tài nguyên nhúng nội tuyến trong email MIME |
| CORS | Cross-Origin Resource Sharing | Cơ chế chia sẻ tài nguyên khác nguồn giữa trình duyệt và máy chủ |
| CRUD | Create, Read, Update, Delete | Bốn thao tác dữ liệu cơ bản: tạo, đọc, cập nhật, xóa |
| CSDL | Cơ sở dữ liệu | Database |
| DTO | Data Transfer Object | Đối tượng truyền tải dữ liệu giữa các tầng hoặc qua API |
| ERD | Entity Relationship Diagram | Sơ đồ thực thể liên kết |
| HMAC | Hash-based Message Authentication Code | Mã xác thực thông điệp dựa trên hàm băm |
| HTTP | HyperText Transfer Protocol | Giao thức truyền tải siêu văn bản |
| IPN | Instant Payment Notification | Thông báo kết quả thanh toán tức thời giữa máy chủ cổng thanh toán và hệ thống |
| JPA | Jakarta Persistence API | Đặc tả ánh xạ đối tượng – quan hệ trong Java |
| JSON | JavaScript Object Notation | Định dạng trao đổi dữ liệu văn bản |
| JWK | JSON Web Key | Chuẩn biểu diễn khóa mật mã dạng JSON |
| JWT | JSON Web Token | Chuỗi mã thông báo chuẩn JSON dùng cho xác thực phi trạng thái |
| ORM | Object-Relational Mapping | Ánh xạ đối tượng – quan hệ |
| QR | Quick Response Code | Mã vạch hai chiều dùng cho vé điện tử |
| RBAC | Role-Based Access Control | Kiểm soát truy cập dựa trên vai trò |
| REST | Representational State Transfer | Kiểu kiến trúc thiết kế dịch vụ web qua HTTP |
| SMTP | Simple Mail Transfer Protocol | Giao thức gửi thư điện tử |
| STOMP | Simple Text Oriented Messaging Protocol | Giao thức nhắn tin văn bản chạy trên nền WebSocket |
| UI / UX | User Interface / User Experience | Giao diện người dùng / Trải nghiệm người dùng |

---

## CẤU TRÚC BỘ BÁO CÁO

1. [Mục lục và Phần mở đầu](./00_MUC_LUC_VA_MO_DAU.md)
2. [Chương 1: Tổng quan đề tài và cơ sở công nghệ](./01_CHUONG1_TONG_QUAN.md)
3. [Chương 2: Phân tích yêu cầu hệ thống](./02_CHUONG2_PHAN_TICH_YEU_CAU.md)
4. [Chương 3: Thiết kế hệ thống](./03_CHUONG3_THIET_KE_HE_THONG.md)
5. [Chương 4: Triển khai hệ thống và kiểm thử](./04_CHUONG4_TRIEN_KHAI_VA_KIEM_THU.md)
6. [Chương 5: Kết luận, hạn chế, hướng phát triển và Tài liệu tham khảo](./05_CHUONG5_KET_LUAN_VA_TAI_LIEU_THAM_KHAO.md)
7. [Phụ lục — Tài liệu đặc tả API đầy đủ](../api/API_DOCUMENTATION.md)
