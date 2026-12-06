-- =====================================================================
-- FULL DEMO DATA (PostgreSQL) - TOAN BO 19 BANG
-- Sinh tu dong bang script, dam bao khoa ngoai nhat quan giua cac bang.
-- Chay SAU khi da chay cinema_booking_schema_postgres.sql (tao bang truoc).
-- =====================================================================

-- PostgreSQL kiem tra RANG BUOC khoa ngoai (khong phai so dong du lieu) khi TRUNCATE,
-- nen phai liet ke TAT CA bang can xoa trong CUNG 1 cau lenh + CASCADE,
-- khac voi MySQL co the tat SET FOREIGN_KEY_CHECKS=0 roi TRUNCATE tung bang rieng le.
select * from movies;
TRUNCATE TABLE
    notifications, tickets, payments, booking_seats, bookings, showtime_seats,
    schedule_generation_logs, showtimes, seats, seat_types, rooms, cinemas,
    reviews, movie_categories, movies, categories, golden_hour_configs, refresh_tokens, users
RESTART IDENTITY CASCADE;

ALTER TABLE seats
ADD COLUMN seat_span INTEGER NOT NULL DEFAULT 1;

SELECT id, seat_row, seat_column, seat_span
FROM seats
ORDER BY seat_row, seat_column;

-- B. Kiểm tra các ô được đánh dấu là Lối đi (Cột 3 và Cột 6)
SELECT 
    s.id AS seat_id,
    s.seat_row AS hang,
    s.seat_column AS cot,
    -- Tên hiển thị của ghế: Lối đi thì ghi rõ 'LỐI ĐI', ghế ngồi thì ghép Hàng + Cột (vd: A1, E1)
    CASE 
        WHEN s.is_aisle = true THEN 'LỐI ĐI'
        ELSE CONCAT(s.seat_row, s.seat_column)
    END AS ten_ghe,
    s.seat_span AS do_rong_o,
    st.name AS loai_ghe,
    st.price_multiplier AS he_so_gia,
    s.is_aisle,
    s.status
FROM seats s
LEFT JOIN seat_types st ON s.seat_type_id = st.id
WHERE s.room_id = 7
ORDER BY s.seat_row ASC, s.seat_column ASC;

select * from cinemas;

SELECT
    ss.id AS showtime_seat_id,
    ss.showtime_id,
    s.id AS seat_id,
    s.seat_row,
    s.seat_column,
    st.name AS seat_type,
    ss.price,
    ss.status,
    ss.locked_by_user_id,
    ss.locked_at,
    ss.lock_expire_at
FROM showtime_seats ss
JOIN seats s ON ss.seat_id = s.id
JOIN seat_types st ON s.seat_type_id = st.id
WHERE ss.showtime_id = 135
ORDER BY s.seat_row, s.seat_column;

SELECT
    id,
    start_time,
    end_time,
    status,
    NOW() AS database_time,
    CASE
        WHEN start_time <= NOW() THEN 'DA BAT DAU'
        ELSE 'CHUA BAT DAU'
    END AS time_status
FROM showtimes
WHERE id = 8;

UPDATE showtimes
SET
    start_time = NOW() + INTERVAL '1 day',
    end_time = NOW() + INTERVAL '1 day 1 hour 50 minutes',
    status = 'SCHEDULED'
WHERE id = 8;


-- ==================== 1. categories ====================

INSERT INTO categories (id, name) VALUES
(1, 'Kinh dị'),
(2, 'Giật gân'),
(3, 'Tâm linh'),
(4, 'Hành động'),
(5, 'Tâm lý'),
(6, 'Hài'),
(7, 'Trinh thám'),
(8, 'Võ thuật'),
(9, 'Hoạt hình'),
(10, 'Gia đình'),
(11, 'Lịch sử'),
(12, 'Chính kịch');

-- ==================== 2. MOVIES ====================

INSERT INTO movies (id, title, description, duration_minutes, release_date, end_date, poster_url, trailer_url, director, cast_list, language, subtitle, age_rating, average_rating, status) VALUES
(1, 'Heo Nam Mong', 'Mot nha sang tao noi dung tam linh lieu linh kham pha mieu Ong Ta va danh thuc bi mat kinh hoang ve Co Nam Hoi.', 103, '2026-04-24', '2026-06-15', 'https://placehold.co/300x450?text=Heo+Nam+Mong', 'https://youtube.com/watch?v=demo1', 'Luu Thanh Luan', 'Vo Tan Phat, Tran Ngoc Vang, NSUT Oc Thanh Van, Nghe si Thanh Thuy', 'Tieng Viet', NULL, 'T18', 4.5, 'ENDED'),
(2, 'Trai Buon Nguoi', 'Hanh trinh sinh ton cua nhung nan nhan bi giam giu trong mot khu trai buon nguoi khep kin.', 110, '2026-09-02', NULL, 'https://placehold.co/300x450?text=Trai+Buon+Nguoi', 'https://youtube.com/watch?v=demo2', NULL, NULL, 'Tieng Viet', NULL, 'T18', 3.7, 'NOW_SHOWING'),
(3, 'Digger', 'Cau chuyen hai huoc pha trinh tham xoay quanh Rockwell - mot ong trum quyen luc.', 118, '2026-10-02', NULL, 'https://placehold.co/300x450?text=Digger', 'https://youtube.com/watch?v=demo3', NULL, NULL, 'Tieng Anh', 'Phu de Viet', 'T16', 0.0, 'COMING_SOON'),
(4, 'An Mang Karaoke', 'Mot vu an mang bi an xay ra trong quan karaoke, ket hop dieu tra pha an voi hai huoc.', 100, '2026-10-02', NULL, 'https://placehold.co/300x450?text=An+Mang+Karaoke', 'https://youtube.com/watch?v=demo4', NULL, NULL, 'Tieng Viet', NULL, 'T16', 0.0, 'COMING_SOON'),
(5, 'An Mang Xem Hoan Hao', 'Mot ke hoach gay an tuong chung hoan hao dan lo ra so ho, day nhan vat vao cuoc pha an nghet tho.', 105, '2026-10-09', NULL, 'https://placehold.co/300x450?text=An+Mang+Xem+Hoan+Hao', 'https://youtube.com/watch?v=demo5', NULL, NULL, 'Tieng Viet', NULL, 'T16', 0.0, 'COMING_SOON'),
(6, 'Street Fighter', 'Chuyen the dien anh tu tua game doi khang kinh dien Street Fighter.', 115, '2026-10-16', NULL, 'https://placehold.co/300x450?text=Street+Fighter', 'https://youtube.com/watch?v=demo6', NULL, NULL, 'Tieng Anh', 'Phu de Viet', 'T13', 0.0, 'COMING_SOON'),
(7, 'Chi Chi Em Em 3', 'Phan tiep theo khai thac moi quan he phuc tap giua phu nu, tinh yeu, tham vong.', 112, '2026-10-16', NULL, 'https://placehold.co/300x450?text=Chi+Chi+Em+Em+3', 'https://youtube.com/watch?v=demo7', NULL, NULL, 'Tieng Viet', NULL, 'T18', 0.0, 'COMING_SOON'),
(8, 'Shaun the Sheep: The Beast of Mossy Bottom', 'Chu cuu Shaun cung bay dan nong trai Mossy Bottom doi mat mot sinh vat bi an.', 90, '2026-10-21', NULL, 'https://placehold.co/300x450?text=Shaun+the+Sheep', 'https://youtube.com/watch?v=demo8', NULL, NULL, 'Tieng Anh', 'Long tieng Viet', 'P', 0.0, 'COMING_SOON'),
(9, 'Me Min', 'Cau chuyen giat gan tam ly xoay quanh nhung bi an dang sau hanh vi bat coc tre em.', 108, '2026-10-23', NULL, 'https://placehold.co/300x450?text=Me+Min', 'https://youtube.com/watch?v=demo9', NULL, NULL, 'Tieng Viet', NULL, 'T18', 0.0, 'COMING_SOON'),
(10, 'Huyet Thong', 'Bo phim kinh di tam linh ra mat dung dip Halloween, khai thac bi mat dong toc.', 100, '2026-10-30', NULL, 'https://placehold.co/300x450?text=Huyet+Thong', 'https://youtube.com/watch?v=demo10', NULL, NULL, 'Tieng Viet', NULL, 'T18', 0.0, 'COMING_SOON'),
(11, 'Cong Nu Ngoc Hoa', 'Phim lich su - chinh kich tai hien cau chuyen ve Cong nu Ngoc Hoa thoi ky phong kien.', 130, '2026-10-30', NULL, 'https://placehold.co/300x450?text=Cong+Nu+Ngoc+Hoa', 'https://youtube.com/watch?v=demo11', 'Luk Van', NULL, 'Tieng Viet', NULL, 'T13', 0.0, 'COMING_SOON');

-- ==================== 3. MOVIE_categories ====================

INSERT INTO movie_categories (id, movie_id, category_id) VALUES
(1, 1, 1),
(2, 1, 2),
(3, 1, 3),
(4, 2, 4),
(5, 2, 5),
(6, 3, 6),
(7, 3, 4),
(8, 4, 6),
(9, 4, 7),
(10, 5, 7),
(11, 5, 2),
(12, 6, 4),
(13, 6, 8),
(14, 7, 5),
(15, 7, 12),
(16, 8, 9),
(17, 8, 10),
(18, 9, 2),
(19, 9, 5),
(20, 10, 1),
(21, 10, 3),
(22, 11, 11),
(23, 11, 12);

-- ==================== 4. USERS ====================
-- password demo: 'password123' da hash BCrypt (dung chung cho tai khoan LOCAL)

INSERT INTO users (id, full_name, email, password, phone, avatar_url, google_id, provider, role, status) VALUES
(1, 'Nguyen Quan Tri', 'admin@cinestar.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0901111111', NULL, NULL, 'LOCAL', 'ADMIN', 'ACTIVE'),
(2, 'Tran Thu Ngan', 'staff@cinestar.vn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0902222222', NULL, NULL, 'LOCAL', 'STAFF', 'ACTIVE'),
(3, 'Nguyen Van A', 'nguyenvana@gmail.com', NULL, '0903333333', 'https://placehold.co/100x100?text=A', '104521398765432101', 'GOOGLE', 'CUSTOMER', 'ACTIVE'),
(4, 'Tran Thi B', 'tranthib@gmail.com', NULL, '0904444444', 'https://placehold.co/100x100?text=B', '104521398765432102', 'GOOGLE', 'CUSTOMER', 'ACTIVE'),
(5, 'Le Van C', 'levanc@yahoo.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0905555555', NULL, NULL, 'LOCAL', 'CUSTOMER', 'ACTIVE'),
(6, 'Pham Thi D', 'phamthid@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0906666666', NULL, NULL, 'LOCAL', 'CUSTOMER', 'LOCKED');

UPDATE users
SET password = '$2a$12$DWTIg7z/ZNtWDeRsjdXg..RtppnG0iqH7GKc5EUI2Vhlu87geHx66'
WHERE email = 'levanc@yahoo.com'
  AND provider = 'LOCAL';

SELECT setval(
    pg_get_serial_sequence('public.movie_categories', 'id')::regclass,
    (SELECT MAX(id) FROM public.movie_categories),
    true
);
-- ==================== 5. REFRESH_TOKENS ====================

INSERT INTO refresh_tokens (id, user_id, token, expiry_date) VALUES
(1, 1, 'rt_demo_admin_9f8a7b6c5d4e', '2026-10-07 00:00:00'),
(2, 3, 'rt_demo_customerA_1a2b3c4d5e', '2026-10-07 00:00:00');

-- ==================== 6. REVIEWS ====================

INSERT INTO reviews (id, movie_id, user_id, rating, comment) VALUES
(1, 1, 3, 5, 'Kich ban chac tay, hu hon dung muc, khong lam dung jumpscare.'),
(2, 1, 4, 4, 'Dien xuat tot, nhac phim ho tro rat manh cho khong khi ma mi.'),
(3, 1, 5, 5, 'Mot trong nhung phim kinh di Viet hay nhat nam nay.'),
(4, 1, 6, 4, 'On, xem 1 lan cho biet, hop voi hoi thich phim tam linh.'),
(5, 2, 3, 4, 'Cau chuyen day cam xuc, dien vien chinh dien tot.'),
(6, 2, 4, 3, 'Nhip phim hoi cham o giua nhung ket phim on.'),
(7, 2, 5, 4, 'Chu de xa hoi nhay cam duoc khai thac kha sau sac.');

-- ==================== 7. CINEMAS ====================

INSERT INTO cinemas (id, name, address, city, hotline, status) VALUES
(1, 'CineStar Landmark', '208 Nguyen Huu Canh, Binh Thanh', 'TP. Ho Chi Minh', '1900 6017', 'ACTIVE'),
(2, 'CineStar Quang Trung', '319 Quang Trung, Go Vap', 'TP. Ho Chi Minh', '1900 6017', 'ACTIVE');

-- ==================== 8. ROOMS ====================

INSERT INTO rooms (id, cinema_id, name, total_rows, total_columns, total_seats, status) VALUES
(1, 1, 'Phong 1', 6, 9, 48, 'ACTIVE'),
(2, 1, 'Phong 2', 5, 8, 40, 'ACTIVE'),
(3, 2, 'Phong 1', 6, 8, 48, 'ACTIVE');

-- ==================== 9. SEAT_TYPES ====================

INSERT INTO seat_types (id, name, price_multiplier, color_code) VALUES
(1, 'Thuong', 1.0, '#8BC34A'),
(2, 'VIP', 1.3, '#FFC107'),
(3, 'Doi', 1.8, '#E91E63');

-- ==================== 10. SEATS ====================

INSERT INTO seats (id, room_id, seat_row, seat_column, seat_type_id, is_aisle, status) VALUES
(1, 1, 'A', 1, 1, FALSE, 'ACTIVE'),
(2, 1, 'A', 2, 1, FALSE, 'ACTIVE'),
(3, 1, 'A', 3, 1, FALSE, 'ACTIVE'),
(4, 1, 'A', 4, 1, FALSE, 'ACTIVE'),
(5, 1, 'A', 5, 1, TRUE, 'ACTIVE'),
(6, 1, 'A', 6, 1, FALSE, 'ACTIVE'),
(7, 1, 'A', 7, 1, FALSE, 'ACTIVE'),
(8, 1, 'A', 8, 1, FALSE, 'ACTIVE'),
(9, 1, 'A', 9, 1, FALSE, 'ACTIVE'),
(10, 1, 'B', 1, 1, FALSE, 'ACTIVE'),
(11, 1, 'B', 2, 1, FALSE, 'ACTIVE'),
(12, 1, 'B', 3, 1, FALSE, 'ACTIVE'),
(13, 1, 'B', 4, 1, FALSE, 'ACTIVE'),
(14, 1, 'B', 5, 1, TRUE, 'ACTIVE'),
(15, 1, 'B', 6, 1, FALSE, 'ACTIVE'),
(16, 1, 'B', 7, 1, FALSE, 'ACTIVE'),
(17, 1, 'B', 8, 1, FALSE, 'ACTIVE'),
(18, 1, 'B', 9, 1, FALSE, 'ACTIVE'),
(19, 1, 'C', 1, 1, FALSE, 'ACTIVE'),
(20, 1, 'C', 2, 1, FALSE, 'ACTIVE'),
(21, 1, 'C', 3, 1, FALSE, 'ACTIVE'),
(22, 1, 'C', 4, 1, FALSE, 'ACTIVE'),
(23, 1, 'C', 5, 1, TRUE, 'ACTIVE'),
(24, 1, 'C', 6, 1, FALSE, 'ACTIVE'),
(25, 1, 'C', 7, 1, FALSE, 'ACTIVE'),
(26, 1, 'C', 8, 1, FALSE, 'ACTIVE'),
(27, 1, 'C', 9, 1, FALSE, 'ACTIVE'),
(28, 1, 'D', 1, 1, FALSE, 'ACTIVE'),
(29, 1, 'D', 2, 1, FALSE, 'ACTIVE'),
(30, 1, 'D', 3, 1, FALSE, 'ACTIVE'),
(31, 1, 'D', 4, 1, FALSE, 'ACTIVE'),
(32, 1, 'D', 5, 1, TRUE, 'ACTIVE'),
(33, 1, 'D', 6, 1, FALSE, 'ACTIVE'),
(34, 1, 'D', 7, 1, FALSE, 'ACTIVE'),
(35, 1, 'D', 8, 1, FALSE, 'ACTIVE'),
(36, 1, 'D', 9, 1, FALSE, 'ACTIVE'),
(37, 1, 'E', 1, 2, FALSE, 'ACTIVE'),
(38, 1, 'E', 2, 2, FALSE, 'ACTIVE'),
(39, 1, 'E', 3, 2, FALSE, 'ACTIVE'),
(40, 1, 'E', 4, 2, FALSE, 'ACTIVE'),
(41, 1, 'E', 5, 2, TRUE, 'ACTIVE'),
(42, 1, 'E', 6, 2, FALSE, 'ACTIVE'),
(43, 1, 'E', 7, 2, FALSE, 'ACTIVE'),
(44, 1, 'E', 8, 2, FALSE, 'ACTIVE'),
(45, 1, 'E', 9, 2, FALSE, 'ACTIVE'),
(46, 1, 'F', 1, 3, FALSE, 'ACTIVE'),
(47, 1, 'F', 2, 3, FALSE, 'ACTIVE'),
(48, 1, 'F', 3, 3, FALSE, 'ACTIVE'),
(49, 1, 'F', 4, 3, FALSE, 'ACTIVE'),
(50, 1, 'F', 5, 3, TRUE, 'ACTIVE'),
(51, 1, 'F', 6, 3, FALSE, 'ACTIVE'),
(52, 1, 'F', 7, 3, FALSE, 'ACTIVE'),
(53, 1, 'F', 8, 3, FALSE, 'ACTIVE'),
(54, 1, 'F', 9, 3, FALSE, 'ACTIVE'),
(55, 2, 'A', 1, 1, FALSE, 'ACTIVE'),
(56, 2, 'A', 2, 1, FALSE, 'ACTIVE'),
(57, 2, 'A', 3, 1, FALSE, 'ACTIVE'),
(58, 2, 'A', 4, 1, FALSE, 'ACTIVE'),
(59, 2, 'A', 5, 1, FALSE, 'ACTIVE'),
(60, 2, 'A', 6, 1, FALSE, 'ACTIVE'),
(61, 2, 'A', 7, 1, FALSE, 'ACTIVE'),
(62, 2, 'A', 8, 1, FALSE, 'ACTIVE'),
(63, 2, 'B', 1, 1, FALSE, 'ACTIVE'),
(64, 2, 'B', 2, 1, FALSE, 'ACTIVE'),
(65, 2, 'B', 3, 1, FALSE, 'ACTIVE'),
(66, 2, 'B', 4, 1, FALSE, 'ACTIVE'),
(67, 2, 'B', 5, 1, FALSE, 'ACTIVE'),
(68, 2, 'B', 6, 1, FALSE, 'ACTIVE'),
(69, 2, 'B', 7, 1, FALSE, 'ACTIVE'),
(70, 2, 'B', 8, 1, FALSE, 'ACTIVE'),
(71, 2, 'C', 1, 1, FALSE, 'ACTIVE'),
(72, 2, 'C', 2, 1, FALSE, 'ACTIVE'),
(73, 2, 'C', 3, 1, FALSE, 'ACTIVE'),
(74, 2, 'C', 4, 1, FALSE, 'ACTIVE'),
(75, 2, 'C', 5, 1, FALSE, 'ACTIVE'),
(76, 2, 'C', 6, 1, FALSE, 'ACTIVE'),
(77, 2, 'C', 7, 1, FALSE, 'ACTIVE'),
(78, 2, 'C', 8, 1, FALSE, 'ACTIVE'),
(79, 2, 'D', 1, 2, FALSE, 'ACTIVE'),
(80, 2, 'D', 2, 2, FALSE, 'ACTIVE'),
(81, 2, 'D', 3, 2, FALSE, 'ACTIVE'),
(82, 2, 'D', 4, 2, FALSE, 'ACTIVE'),
(83, 2, 'D', 5, 2, FALSE, 'ACTIVE'),
(84, 2, 'D', 6, 2, FALSE, 'ACTIVE'),
(85, 2, 'D', 7, 2, FALSE, 'ACTIVE'),
(86, 2, 'D', 8, 2, FALSE, 'ACTIVE'),
(87, 2, 'E', 1, 3, FALSE, 'ACTIVE'),
(88, 2, 'E', 2, 3, FALSE, 'ACTIVE'),
(89, 2, 'E', 3, 3, FALSE, 'ACTIVE'),
(90, 2, 'E', 4, 3, FALSE, 'ACTIVE'),
(91, 2, 'E', 5, 3, FALSE, 'ACTIVE'),
(92, 2, 'E', 6, 3, FALSE, 'ACTIVE'),
(93, 2, 'E', 7, 3, FALSE, 'ACTIVE'),
(94, 2, 'E', 8, 3, FALSE, 'ACTIVE'),
(95, 3, 'A', 1, 1, FALSE, 'ACTIVE'),
(96, 3, 'A', 2, 1, FALSE, 'ACTIVE'),
(97, 3, 'A', 3, 1, FALSE, 'ACTIVE'),
(98, 3, 'A', 4, 1, FALSE, 'ACTIVE'),
(99, 3, 'A', 5, 1, FALSE, 'ACTIVE'),
(100, 3, 'A', 6, 1, FALSE, 'ACTIVE'),
(101, 3, 'A', 7, 1, FALSE, 'ACTIVE'),
(102, 3, 'A', 8, 1, FALSE, 'ACTIVE'),
(103, 3, 'B', 1, 1, FALSE, 'ACTIVE'),
(104, 3, 'B', 2, 1, FALSE, 'ACTIVE'),
(105, 3, 'B', 3, 1, FALSE, 'ACTIVE'),
(106, 3, 'B', 4, 1, FALSE, 'ACTIVE'),
(107, 3, 'B', 5, 1, FALSE, 'ACTIVE'),
(108, 3, 'B', 6, 1, FALSE, 'ACTIVE'),
(109, 3, 'B', 7, 1, FALSE, 'ACTIVE'),
(110, 3, 'B', 8, 1, FALSE, 'ACTIVE'),
(111, 3, 'C', 1, 1, FALSE, 'ACTIVE'),
(112, 3, 'C', 2, 1, FALSE, 'ACTIVE'),
(113, 3, 'C', 3, 1, FALSE, 'ACTIVE'),
(114, 3, 'C', 4, 1, FALSE, 'ACTIVE'),
(115, 3, 'C', 5, 1, FALSE, 'ACTIVE'),
(116, 3, 'C', 6, 1, FALSE, 'ACTIVE'),
(117, 3, 'C', 7, 1, FALSE, 'ACTIVE'),
(118, 3, 'C', 8, 1, FALSE, 'ACTIVE'),
(119, 3, 'D', 1, 1, FALSE, 'ACTIVE'),
(120, 3, 'D', 2, 1, FALSE, 'ACTIVE'),
(121, 3, 'D', 3, 1, FALSE, 'ACTIVE'),
(122, 3, 'D', 4, 1, FALSE, 'ACTIVE'),
(123, 3, 'D', 5, 1, FALSE, 'ACTIVE'),
(124, 3, 'D', 6, 1, FALSE, 'ACTIVE'),
(125, 3, 'D', 7, 1, FALSE, 'ACTIVE'),
(126, 3, 'D', 8, 1, FALSE, 'ACTIVE'),
(127, 3, 'E', 1, 2, FALSE, 'ACTIVE'),
(128, 3, 'E', 2, 2, FALSE, 'ACTIVE'),
(129, 3, 'E', 3, 2, FALSE, 'ACTIVE'),
(130, 3, 'E', 4, 2, FALSE, 'ACTIVE'),
(131, 3, 'E', 5, 2, FALSE, 'ACTIVE'),
(132, 3, 'E', 6, 2, FALSE, 'ACTIVE'),
(133, 3, 'E', 7, 2, FALSE, 'ACTIVE'),
(134, 3, 'E', 8, 2, FALSE, 'ACTIVE'),
(135, 3, 'F', 1, 3, FALSE, 'ACTIVE'),
(136, 3, 'F', 2, 3, FALSE, 'ACTIVE'),
(137, 3, 'F', 3, 3, FALSE, 'ACTIVE'),
(138, 3, 'F', 4, 3, FALSE, 'ACTIVE'),
(139, 3, 'F', 5, 3, FALSE, 'ACTIVE'),
(140, 3, 'F', 6, 3, FALSE, 'ACTIVE'),
(141, 3, 'F', 7, 3, FALSE, 'ACTIVE'),
(142, 3, 'F', 8, 3, FALSE, 'ACTIVE');

-- ==================== 11. SHOWTIMES ====================

INSERT INTO showtimes (id, movie_id, room_id, start_time, end_time, base_price, priority_score, is_auto_generated, status) VALUES
(1, 1, 1, '2026-09-20 19:00:00', '2026-09-20 20:43:00', 75000, NULL, FALSE, 'FINISHED'),
(2, 2, 1, '2026-09-30 20:00:00', '2026-09-30 21:50:00', 80000, NULL, FALSE, 'SCHEDULED'),
(3, 2, 2, '2026-09-30 20:30:00', '2026-09-30 22:20:00', 80000, NULL, FALSE, 'SCHEDULED'),
(4, 3, 1, '2026-10-02 19:00:00', '2026-10-02 21:00:00', 85000, 67.0, TRUE, 'SCHEDULED'),
(5, 7, 3, '2026-10-16 20:00:00', '2026-10-16 21:52:00', 90000, 75.0, TRUE, 'SCHEDULED'),
(6, 6, 3, '2026-10-16 20:15:00', '2026-10-16 22:10:00', 90000, NULL, FALSE, 'SCHEDULED');

-- ==================== 12. SHOWTIME_SEATS ====================

INSERT INTO showtime_seats (id, showtime_id, seat_id, price, status, locked_by_user_id, locked_at, lock_expire_at) VALUES
(1, 1, 1, 75000, 'AVAILABLE', NULL, NULL, NULL),
(2, 1, 2, 75000, 'AVAILABLE', NULL, NULL, NULL),
(3, 1, 3, 75000, 'AVAILABLE', NULL, NULL, NULL),
(4, 1, 4, 75000, 'AVAILABLE', NULL, NULL, NULL),
(5, 1, 5, 75000, 'AVAILABLE', NULL, NULL, NULL),
(6, 1, 6, 75000, 'AVAILABLE', NULL, NULL, NULL),
(7, 1, 7, 75000, 'AVAILABLE', NULL, NULL, NULL),
(8, 1, 8, 75000, 'AVAILABLE', NULL, NULL, NULL),
(9, 1, 9, 75000, 'AVAILABLE', NULL, NULL, NULL),
(10, 1, 10, 75000, 'AVAILABLE', NULL, NULL, NULL),
(11, 1, 11, 75000, 'AVAILABLE', NULL, NULL, NULL),
(12, 1, 12, 75000, 'AVAILABLE', NULL, NULL, NULL),
(13, 1, 13, 75000, 'AVAILABLE', NULL, NULL, NULL),
(14, 1, 14, 75000, 'AVAILABLE', NULL, NULL, NULL),
(15, 1, 15, 75000, 'AVAILABLE', NULL, NULL, NULL),
(16, 1, 16, 75000, 'AVAILABLE', NULL, NULL, NULL),
(17, 1, 17, 75000, 'AVAILABLE', NULL, NULL, NULL),
(18, 1, 18, 75000, 'AVAILABLE', NULL, NULL, NULL),
(19, 1, 19, 75000, 'AVAILABLE', NULL, NULL, NULL),
(20, 1, 20, 75000, 'AVAILABLE', NULL, NULL, NULL),
(21, 1, 21, 75000, 'AVAILABLE', NULL, NULL, NULL),
(22, 1, 22, 75000, 'BOOKED', NULL, NULL, NULL),
(23, 1, 23, 75000, 'AVAILABLE', NULL, NULL, NULL),
(24, 1, 24, 75000, 'BOOKED', NULL, NULL, NULL),
(25, 1, 25, 75000, 'AVAILABLE', NULL, NULL, NULL),
(26, 1, 26, 75000, 'AVAILABLE', NULL, NULL, NULL),
(27, 1, 27, 75000, 'AVAILABLE', NULL, NULL, NULL),
(28, 1, 28, 75000, 'AVAILABLE', NULL, NULL, NULL),
(29, 1, 29, 75000, 'AVAILABLE', NULL, NULL, NULL),
(30, 1, 30, 75000, 'AVAILABLE', NULL, NULL, NULL),
(31, 1, 31, 75000, 'BOOKED', NULL, NULL, NULL),
(32, 1, 32, 75000, 'BOOKED', NULL, NULL, NULL),
(33, 1, 33, 75000, 'BOOKED', NULL, NULL, NULL),
(34, 1, 34, 75000, 'AVAILABLE', NULL, NULL, NULL),
(35, 1, 35, 75000, 'AVAILABLE', NULL, NULL, NULL),
(36, 1, 36, 75000, 'AVAILABLE', NULL, NULL, NULL),
(37, 1, 37, 97500, 'AVAILABLE', NULL, NULL, NULL),
(38, 1, 38, 97500, 'AVAILABLE', NULL, NULL, NULL),
(39, 1, 39, 97500, 'AVAILABLE', NULL, NULL, NULL),
(40, 1, 40, 97500, 'BOOKED', NULL, NULL, NULL),
(41, 1, 41, 97500, 'AVAILABLE', NULL, NULL, NULL),
(42, 1, 42, 97500, 'BOOKED', NULL, NULL, NULL),
(43, 1, 43, 97500, 'AVAILABLE', NULL, NULL, NULL),
(44, 1, 44, 97500, 'AVAILABLE', NULL, NULL, NULL),
(45, 1, 45, 97500, 'AVAILABLE', NULL, NULL, NULL),
(46, 1, 46, 135000, 'AVAILABLE', NULL, NULL, NULL),
(47, 1, 47, 135000, 'AVAILABLE', NULL, NULL, NULL),
(48, 1, 48, 135000, 'AVAILABLE', NULL, NULL, NULL),
(49, 1, 49, 135000, 'AVAILABLE', NULL, NULL, NULL),
(50, 1, 50, 135000, 'BOOKED', NULL, NULL, NULL),
(51, 1, 51, 135000, 'AVAILABLE', NULL, NULL, NULL),
(52, 1, 52, 135000, 'AVAILABLE', NULL, NULL, NULL),
(53, 1, 53, 135000, 'AVAILABLE', NULL, NULL, NULL),
(54, 1, 54, 135000, 'AVAILABLE', NULL, NULL, NULL),
(55, 2, 1, 80000, 'AVAILABLE', NULL, NULL, NULL),
(56, 2, 2, 80000, 'AVAILABLE', NULL, NULL, NULL),
(57, 2, 3, 80000, 'AVAILABLE', NULL, NULL, NULL),
(58, 2, 4, 80000, 'AVAILABLE', NULL, NULL, NULL),
(59, 2, 5, 80000, 'AVAILABLE', NULL, NULL, NULL),
(60, 2, 6, 80000, 'AVAILABLE', NULL, NULL, NULL),
(61, 2, 7, 80000, 'AVAILABLE', NULL, NULL, NULL),
(62, 2, 8, 80000, 'AVAILABLE', NULL, NULL, NULL),
(63, 2, 9, 80000, 'AVAILABLE', NULL, NULL, NULL),
(64, 2, 10, 80000, 'AVAILABLE', NULL, NULL, NULL),
(65, 2, 11, 80000, 'AVAILABLE', NULL, NULL, NULL),
(66, 2, 12, 80000, 'AVAILABLE', NULL, NULL, NULL),
(67, 2, 13, 80000, 'AVAILABLE', NULL, NULL, NULL),
(68, 2, 14, 80000, 'AVAILABLE', NULL, NULL, NULL),
(69, 2, 15, 80000, 'AVAILABLE', NULL, NULL, NULL),
(70, 2, 16, 80000, 'AVAILABLE', NULL, NULL, NULL),
(71, 2, 17, 80000, 'AVAILABLE', NULL, NULL, NULL),
(72, 2, 18, 80000, 'AVAILABLE', NULL, NULL, NULL),
(73, 2, 19, 80000, 'AVAILABLE', NULL, NULL, NULL),
(74, 2, 20, 80000, 'AVAILABLE', NULL, NULL, NULL),
(75, 2, 21, 80000, 'AVAILABLE', NULL, NULL, NULL),
(76, 2, 22, 80000, 'BOOKED', NULL, NULL, NULL),
(77, 2, 23, 80000, 'AVAILABLE', NULL, NULL, NULL),
(78, 2, 24, 80000, 'BOOKED', NULL, NULL, NULL),
(79, 2, 25, 80000, 'AVAILABLE', NULL, NULL, NULL),
(80, 2, 26, 80000, 'AVAILABLE', NULL, NULL, NULL),
(81, 2, 27, 80000, 'AVAILABLE', NULL, NULL, NULL),
(82, 2, 28, 80000, 'AVAILABLE', NULL, NULL, NULL),
(83, 2, 29, 80000, 'AVAILABLE', NULL, NULL, NULL),
(84, 2, 30, 80000, 'AVAILABLE', NULL, NULL, NULL),
(85, 2, 31, 80000, 'BOOKED', NULL, NULL, NULL),
(86, 2, 32, 80000, 'AVAILABLE', NULL, NULL, NULL),
(87, 2, 33, 80000, 'BOOKED', NULL, NULL, NULL),
(88, 2, 34, 80000, 'BOOKED', NULL, NULL, NULL),
(89, 2, 35, 80000, 'AVAILABLE', NULL, NULL, NULL),
(90, 2, 36, 80000, 'AVAILABLE', NULL, NULL, NULL),
(91, 2, 37, 104000, 'AVAILABLE', NULL, NULL, NULL),
(92, 2, 38, 104000, 'AVAILABLE', NULL, NULL, NULL),
(93, 2, 39, 104000, 'AVAILABLE', NULL, NULL, NULL),
(94, 2, 40, 104000, 'LOCKED', 5, '2026-09-30 19:52:00', '2026-09-30 20:02:00'),
(95, 2, 41, 104000, 'AVAILABLE', NULL, NULL, NULL),
(96, 2, 42, 104000, 'LOCKED', 5, '2026-09-30 19:52:00', '2026-09-30 20:02:00'),
(97, 2, 43, 104000, 'AVAILABLE', NULL, NULL, NULL),
(98, 2, 44, 104000, 'AVAILABLE', NULL, NULL, NULL),
(99, 2, 45, 104000, 'AVAILABLE', NULL, NULL, NULL),
(100, 2, 46, 144000, 'AVAILABLE', NULL, NULL, NULL),
(101, 2, 47, 144000, 'AVAILABLE', NULL, NULL, NULL),
(102, 2, 48, 144000, 'AVAILABLE', NULL, NULL, NULL),
(103, 2, 49, 144000, 'AVAILABLE', NULL, NULL, NULL),
(104, 2, 50, 144000, 'AVAILABLE', NULL, NULL, NULL),
(105, 2, 51, 144000, 'AVAILABLE', NULL, NULL, NULL),
(106, 2, 52, 144000, 'AVAILABLE', NULL, NULL, NULL),
(107, 2, 53, 144000, 'AVAILABLE', NULL, NULL, NULL),
(108, 2, 54, 144000, 'AVAILABLE', NULL, NULL, NULL),
(109, 3, 55, 80000, 'AVAILABLE', NULL, NULL, NULL),
(110, 3, 56, 80000, 'AVAILABLE', NULL, NULL, NULL),
(111, 3, 57, 80000, 'AVAILABLE', NULL, NULL, NULL),
(112, 3, 58, 80000, 'AVAILABLE', NULL, NULL, NULL),
(113, 3, 59, 80000, 'AVAILABLE', NULL, NULL, NULL),
(114, 3, 60, 80000, 'AVAILABLE', NULL, NULL, NULL),
(115, 3, 61, 80000, 'AVAILABLE', NULL, NULL, NULL),
(116, 3, 62, 80000, 'AVAILABLE', NULL, NULL, NULL),
(117, 3, 63, 80000, 'AVAILABLE', NULL, NULL, NULL),
(118, 3, 64, 80000, 'AVAILABLE', NULL, NULL, NULL),
(119, 3, 65, 80000, 'AVAILABLE', NULL, NULL, NULL),
(120, 3, 66, 80000, 'AVAILABLE', NULL, NULL, NULL),
(121, 3, 67, 80000, 'AVAILABLE', NULL, NULL, NULL),
(122, 3, 68, 80000, 'AVAILABLE', NULL, NULL, NULL),
(123, 3, 69, 80000, 'AVAILABLE', NULL, NULL, NULL),
(124, 3, 70, 80000, 'AVAILABLE', NULL, NULL, NULL),
(125, 3, 71, 80000, 'AVAILABLE', NULL, NULL, NULL),
(126, 3, 72, 80000, 'AVAILABLE', NULL, NULL, NULL),
(127, 3, 73, 80000, 'AVAILABLE', NULL, NULL, NULL),
(128, 3, 74, 80000, 'AVAILABLE', NULL, NULL, NULL),
(129, 3, 75, 80000, 'AVAILABLE', NULL, NULL, NULL),
(130, 3, 76, 80000, 'AVAILABLE', NULL, NULL, NULL),
(131, 3, 77, 80000, 'AVAILABLE', NULL, NULL, NULL),
(132, 3, 78, 80000, 'AVAILABLE', NULL, NULL, NULL),
(133, 3, 79, 104000, 'AVAILABLE', NULL, NULL, NULL),
(134, 3, 80, 104000, 'AVAILABLE', NULL, NULL, NULL),
(135, 3, 81, 104000, 'AVAILABLE', NULL, NULL, NULL),
(136, 3, 82, 104000, 'AVAILABLE', NULL, NULL, NULL),
(137, 3, 83, 104000, 'AVAILABLE', NULL, NULL, NULL),
(138, 3, 84, 104000, 'AVAILABLE', NULL, NULL, NULL),
(139, 3, 85, 104000, 'AVAILABLE', NULL, NULL, NULL),
(140, 3, 86, 104000, 'AVAILABLE', NULL, NULL, NULL),
(141, 3, 87, 144000, 'AVAILABLE', NULL, NULL, NULL),
(142, 3, 88, 144000, 'AVAILABLE', NULL, NULL, NULL),
(143, 3, 89, 144000, 'AVAILABLE', NULL, NULL, NULL),
(144, 3, 90, 144000, 'AVAILABLE', NULL, NULL, NULL),
(145, 3, 91, 144000, 'AVAILABLE', NULL, NULL, NULL),
(146, 3, 92, 144000, 'AVAILABLE', NULL, NULL, NULL),
(147, 3, 93, 144000, 'AVAILABLE', NULL, NULL, NULL),
(148, 3, 94, 144000, 'AVAILABLE', NULL, NULL, NULL),
(149, 4, 1, 85000, 'AVAILABLE', NULL, NULL, NULL),
(150, 4, 2, 85000, 'AVAILABLE', NULL, NULL, NULL),
(151, 4, 3, 85000, 'AVAILABLE', NULL, NULL, NULL),
(152, 4, 4, 85000, 'AVAILABLE', NULL, NULL, NULL),
(153, 4, 5, 85000, 'AVAILABLE', NULL, NULL, NULL),
(154, 4, 6, 85000, 'AVAILABLE', NULL, NULL, NULL),
(155, 4, 7, 85000, 'AVAILABLE', NULL, NULL, NULL),
(156, 4, 8, 85000, 'AVAILABLE', NULL, NULL, NULL),
(157, 4, 9, 85000, 'AVAILABLE', NULL, NULL, NULL),
(158, 4, 10, 85000, 'AVAILABLE', NULL, NULL, NULL),
(159, 4, 11, 85000, 'AVAILABLE', NULL, NULL, NULL),
(160, 4, 12, 85000, 'AVAILABLE', NULL, NULL, NULL),
(161, 4, 13, 85000, 'AVAILABLE', NULL, NULL, NULL),
(162, 4, 14, 85000, 'AVAILABLE', NULL, NULL, NULL),
(163, 4, 15, 85000, 'AVAILABLE', NULL, NULL, NULL),
(164, 4, 16, 85000, 'AVAILABLE', NULL, NULL, NULL),
(165, 4, 17, 85000, 'AVAILABLE', NULL, NULL, NULL),
(166, 4, 18, 85000, 'AVAILABLE', NULL, NULL, NULL),
(167, 4, 19, 85000, 'AVAILABLE', NULL, NULL, NULL),
(168, 4, 20, 85000, 'AVAILABLE', NULL, NULL, NULL),
(169, 4, 21, 85000, 'AVAILABLE', NULL, NULL, NULL),
(170, 4, 22, 85000, 'AVAILABLE', NULL, NULL, NULL),
(171, 4, 23, 85000, 'AVAILABLE', NULL, NULL, NULL),
(172, 4, 24, 85000, 'AVAILABLE', NULL, NULL, NULL),
(173, 4, 25, 85000, 'AVAILABLE', NULL, NULL, NULL),
(174, 4, 26, 85000, 'AVAILABLE', NULL, NULL, NULL),
(175, 4, 27, 85000, 'AVAILABLE', NULL, NULL, NULL),
(176, 4, 28, 85000, 'AVAILABLE', NULL, NULL, NULL),
(177, 4, 29, 85000, 'AVAILABLE', NULL, NULL, NULL),
(178, 4, 30, 85000, 'AVAILABLE', NULL, NULL, NULL),
(179, 4, 31, 85000, 'AVAILABLE', NULL, NULL, NULL),
(180, 4, 32, 85000, 'AVAILABLE', NULL, NULL, NULL),
(181, 4, 33, 85000, 'AVAILABLE', NULL, NULL, NULL),
(182, 4, 34, 85000, 'AVAILABLE', NULL, NULL, NULL),
(183, 4, 35, 85000, 'AVAILABLE', NULL, NULL, NULL),
(184, 4, 36, 85000, 'AVAILABLE', NULL, NULL, NULL),
(185, 4, 37, 110500, 'AVAILABLE', NULL, NULL, NULL),
(186, 4, 38, 110500, 'AVAILABLE', NULL, NULL, NULL),
(187, 4, 39, 110500, 'AVAILABLE', NULL, NULL, NULL),
(188, 4, 40, 110500, 'AVAILABLE', NULL, NULL, NULL),
(189, 4, 41, 110500, 'AVAILABLE', NULL, NULL, NULL),
(190, 4, 42, 110500, 'AVAILABLE', NULL, NULL, NULL),
(191, 4, 43, 110500, 'AVAILABLE', NULL, NULL, NULL),
(192, 4, 44, 110500, 'AVAILABLE', NULL, NULL, NULL),
(193, 4, 45, 110500, 'AVAILABLE', NULL, NULL, NULL),
(194, 4, 46, 153000, 'AVAILABLE', NULL, NULL, NULL),
(195, 4, 47, 153000, 'AVAILABLE', NULL, NULL, NULL),
(196, 4, 48, 153000, 'AVAILABLE', NULL, NULL, NULL),
(197, 4, 49, 153000, 'AVAILABLE', NULL, NULL, NULL),
(198, 4, 50, 153000, 'AVAILABLE', NULL, NULL, NULL),
(199, 4, 51, 153000, 'AVAILABLE', NULL, NULL, NULL),
(200, 4, 52, 153000, 'AVAILABLE', NULL, NULL, NULL),
(201, 4, 53, 153000, 'AVAILABLE', NULL, NULL, NULL),
(202, 4, 54, 153000, 'AVAILABLE', NULL, NULL, NULL),
(203, 5, 95, 90000, 'AVAILABLE', NULL, NULL, NULL),
(204, 5, 96, 90000, 'AVAILABLE', NULL, NULL, NULL),
(205, 5, 97, 90000, 'AVAILABLE', NULL, NULL, NULL),
(206, 5, 98, 90000, 'AVAILABLE', NULL, NULL, NULL),
(207, 5, 99, 90000, 'AVAILABLE', NULL, NULL, NULL),
(208, 5, 100, 90000, 'AVAILABLE', NULL, NULL, NULL),
(209, 5, 101, 90000, 'AVAILABLE', NULL, NULL, NULL),
(210, 5, 102, 90000, 'AVAILABLE', NULL, NULL, NULL),
(211, 5, 103, 90000, 'AVAILABLE', NULL, NULL, NULL),
(212, 5, 104, 90000, 'AVAILABLE', NULL, NULL, NULL),
(213, 5, 105, 90000, 'AVAILABLE', NULL, NULL, NULL),
(214, 5, 106, 90000, 'AVAILABLE', NULL, NULL, NULL),
(215, 5, 107, 90000, 'AVAILABLE', NULL, NULL, NULL),
(216, 5, 108, 90000, 'AVAILABLE', NULL, NULL, NULL),
(217, 5, 109, 90000, 'AVAILABLE', NULL, NULL, NULL),
(218, 5, 110, 90000, 'AVAILABLE', NULL, NULL, NULL),
(219, 5, 111, 90000, 'AVAILABLE', NULL, NULL, NULL),
(220, 5, 112, 90000, 'AVAILABLE', NULL, NULL, NULL),
(221, 5, 113, 90000, 'AVAILABLE', NULL, NULL, NULL),
(222, 5, 114, 90000, 'AVAILABLE', NULL, NULL, NULL),
(223, 5, 115, 90000, 'AVAILABLE', NULL, NULL, NULL),
(224, 5, 116, 90000, 'AVAILABLE', NULL, NULL, NULL),
(225, 5, 117, 90000, 'AVAILABLE', NULL, NULL, NULL),
(226, 5, 118, 90000, 'AVAILABLE', NULL, NULL, NULL),
(227, 5, 119, 90000, 'AVAILABLE', NULL, NULL, NULL),
(228, 5, 120, 90000, 'AVAILABLE', NULL, NULL, NULL),
(229, 5, 121, 90000, 'AVAILABLE', NULL, NULL, NULL),
(230, 5, 122, 90000, 'AVAILABLE', NULL, NULL, NULL),
(231, 5, 123, 90000, 'AVAILABLE', NULL, NULL, NULL),
(232, 5, 124, 90000, 'AVAILABLE', NULL, NULL, NULL),
(233, 5, 125, 90000, 'AVAILABLE', NULL, NULL, NULL),
(234, 5, 126, 90000, 'AVAILABLE', NULL, NULL, NULL),
(235, 5, 127, 117000, 'AVAILABLE', NULL, NULL, NULL),
(236, 5, 128, 117000, 'AVAILABLE', NULL, NULL, NULL),
(237, 5, 129, 117000, 'AVAILABLE', NULL, NULL, NULL),
(238, 5, 130, 117000, 'AVAILABLE', NULL, NULL, NULL),
(239, 5, 131, 117000, 'AVAILABLE', NULL, NULL, NULL),
(240, 5, 132, 117000, 'AVAILABLE', NULL, NULL, NULL),
(241, 5, 133, 117000, 'AVAILABLE', NULL, NULL, NULL),
(242, 5, 134, 117000, 'AVAILABLE', NULL, NULL, NULL),
(243, 5, 135, 162000, 'AVAILABLE', NULL, NULL, NULL),
(244, 5, 136, 162000, 'AVAILABLE', NULL, NULL, NULL),
(245, 5, 137, 162000, 'AVAILABLE', NULL, NULL, NULL),
(246, 5, 138, 162000, 'AVAILABLE', NULL, NULL, NULL),
(247, 5, 139, 162000, 'AVAILABLE', NULL, NULL, NULL),
(248, 5, 140, 162000, 'AVAILABLE', NULL, NULL, NULL),
(249, 5, 141, 162000, 'AVAILABLE', NULL, NULL, NULL),
(250, 5, 142, 162000, 'AVAILABLE', NULL, NULL, NULL),
(251, 6, 95, 90000, 'AVAILABLE', NULL, NULL, NULL),
(252, 6, 96, 90000, 'AVAILABLE', NULL, NULL, NULL),
(253, 6, 97, 90000, 'AVAILABLE', NULL, NULL, NULL),
(254, 6, 98, 90000, 'AVAILABLE', NULL, NULL, NULL),
(255, 6, 99, 90000, 'AVAILABLE', NULL, NULL, NULL),
(256, 6, 100, 90000, 'AVAILABLE', NULL, NULL, NULL),
(257, 6, 101, 90000, 'AVAILABLE', NULL, NULL, NULL),
(258, 6, 102, 90000, 'AVAILABLE', NULL, NULL, NULL),
(259, 6, 103, 90000, 'AVAILABLE', NULL, NULL, NULL),
(260, 6, 104, 90000, 'AVAILABLE', NULL, NULL, NULL),
(261, 6, 105, 90000, 'AVAILABLE', NULL, NULL, NULL),
(262, 6, 106, 90000, 'AVAILABLE', NULL, NULL, NULL),
(263, 6, 107, 90000, 'AVAILABLE', NULL, NULL, NULL),
(264, 6, 108, 90000, 'AVAILABLE', NULL, NULL, NULL),
(265, 6, 109, 90000, 'AVAILABLE', NULL, NULL, NULL),
(266, 6, 110, 90000, 'AVAILABLE', NULL, NULL, NULL),
(267, 6, 111, 90000, 'AVAILABLE', NULL, NULL, NULL),
(268, 6, 112, 90000, 'AVAILABLE', NULL, NULL, NULL),
(269, 6, 113, 90000, 'AVAILABLE', NULL, NULL, NULL),
(270, 6, 114, 90000, 'AVAILABLE', NULL, NULL, NULL),
(271, 6, 115, 90000, 'AVAILABLE', NULL, NULL, NULL),
(272, 6, 116, 90000, 'AVAILABLE', NULL, NULL, NULL),
(273, 6, 117, 90000, 'AVAILABLE', NULL, NULL, NULL),
(274, 6, 118, 90000, 'AVAILABLE', NULL, NULL, NULL),
(275, 6, 119, 90000, 'AVAILABLE', NULL, NULL, NULL),
(276, 6, 120, 90000, 'AVAILABLE', NULL, NULL, NULL),
(277, 6, 121, 90000, 'AVAILABLE', NULL, NULL, NULL),
(278, 6, 122, 90000, 'AVAILABLE', NULL, NULL, NULL),
(279, 6, 123, 90000, 'AVAILABLE', NULL, NULL, NULL),
(280, 6, 124, 90000, 'AVAILABLE', NULL, NULL, NULL),
(281, 6, 125, 90000, 'AVAILABLE', NULL, NULL, NULL),
(282, 6, 126, 90000, 'AVAILABLE', NULL, NULL, NULL),
(283, 6, 127, 117000, 'AVAILABLE', NULL, NULL, NULL),
(284, 6, 128, 117000, 'AVAILABLE', NULL, NULL, NULL),
(285, 6, 129, 117000, 'AVAILABLE', NULL, NULL, NULL),
(286, 6, 130, 117000, 'AVAILABLE', NULL, NULL, NULL),
(287, 6, 131, 117000, 'AVAILABLE', NULL, NULL, NULL),
(288, 6, 132, 117000, 'AVAILABLE', NULL, NULL, NULL),
(289, 6, 133, 117000, 'AVAILABLE', NULL, NULL, NULL),
(290, 6, 134, 117000, 'AVAILABLE', NULL, NULL, NULL),
(291, 6, 135, 162000, 'AVAILABLE', NULL, NULL, NULL),
(292, 6, 136, 162000, 'AVAILABLE', NULL, NULL, NULL),
(293, 6, 137, 162000, 'AVAILABLE', NULL, NULL, NULL),
(294, 6, 138, 162000, 'AVAILABLE', NULL, NULL, NULL),
(295, 6, 139, 162000, 'AVAILABLE', NULL, NULL, NULL),
(296, 6, 140, 162000, 'AVAILABLE', NULL, NULL, NULL),
(297, 6, 141, 162000, 'AVAILABLE', NULL, NULL, NULL),
(298, 6, 142, 162000, 'AVAILABLE', NULL, NULL, NULL);

-- ==================== 13. BOOKINGS ====================

INSERT INTO bookings (id, booking_code, user_id, showtime_id, total_amount, status, expired_at, paid_at) VALUES
(1, 'BK202609200001', 3, 1, 150000, 'PAID', NULL, '2026-09-20 18:40:00'),
(2, 'BK202609200002', 4, 1, 225000, 'PAID', NULL, '2026-09-20 18:45:00'),
(3, 'BK202609200003', 5, 1, 330000, 'PAID', NULL, '2026-09-20 18:50:00'),
(4, 'BK202609300001', 3, 2, 160000, 'PAID', NULL, '2026-09-30 19:30:00'),
(5, 'BK202609300002', 4, 2, 240000, 'PAID', NULL, '2026-09-30 19:45:00'),
(6, 'BK202609300003', 5, 2, 208000, 'PENDING', '2026-09-30 20:02:00', NULL),
(7, 'BK202609300004', 6, 3, 160000, 'EXPIRED', '2026-09-30 15:40:00', NULL),
(8, 'BK202610020001', 4, 4, 85000, 'CANCELLED', NULL, NULL);

-- ==================== 14. BOOKING_SEATS ====================

INSERT INTO booking_seats (id, booking_id, showtime_seat_id, price) VALUES
(1, 1, 22, 75000),
(2, 1, 24, 75000),
(3, 2, 31, 75000),
(4, 2, 32, 75000),
(5, 2, 33, 75000),
(6, 3, 40, 97500),
(7, 3, 42, 97500),
(8, 3, 50, 135000),
(9, 4, 76, 80000),
(10, 4, 78, 80000),
(11, 5, 85, 80000),
(12, 5, 87, 80000),
(13, 5, 88, 80000),
(14, 6, 94, 104000),
(15, 6, 96, 104000),
(16, 7, 119, 80000),
(17, 7, 120, 80000),
(18, 8, 150, 85000);

-- ==================== 15. TICKETS ====================

INSERT INTO tickets (id, booking_seat_id, ticket_code, qr_code_url, issued_at, is_checked_in, checked_in_at) VALUES
(1, 1, 'TK0010001', 'https://placehold.co/200x200?text=TK0010001', '2026-09-20 18:41:00', TRUE, '2026-09-20 19:41:00'),
(2, 2, 'TK0010002', 'https://placehold.co/200x200?text=TK0010002', '2026-09-20 18:41:00', TRUE, '2026-09-20 19:41:00'),
(3, 3, 'TK0020003', 'https://placehold.co/200x200?text=TK0020003', '2026-09-20 18:46:00', TRUE, '2026-09-20 20:00:00'),
(4, 4, 'TK0020004', 'https://placehold.co/200x200?text=TK0020004', '2026-09-20 18:46:00', TRUE, '2026-09-20 20:00:00'),
(5, 5, 'TK0020005', 'https://placehold.co/200x200?text=TK0020005', '2026-09-20 18:46:00', TRUE, '2026-09-20 20:00:00'),
(6, 6, 'TK0030006', 'https://placehold.co/200x200?text=TK0030006', '2026-09-20 18:51:00', TRUE, '2026-09-20 19:51:00'),
(7, 7, 'TK0030007', 'https://placehold.co/200x200?text=TK0030007', '2026-09-20 18:51:00', TRUE, '2026-09-20 19:51:00'),
(8, 8, 'TK0030008', 'https://placehold.co/200x200?text=TK0030008', '2026-09-20 18:51:00', TRUE, '2026-09-20 19:51:00'),
(9, 9, 'TK0040009', 'https://placehold.co/200x200?text=TK0040009', '2026-09-30 19:31:00', FALSE, NULL),
(10, 10, 'TK0040010', 'https://placehold.co/200x200?text=TK0040010', '2026-09-30 19:31:00', FALSE, NULL),
(11, 11, 'TK0050011', 'https://placehold.co/200x200?text=TK0050011', '2026-09-30 19:46:00', FALSE, NULL),
(12, 12, 'TK0050012', 'https://placehold.co/200x200?text=TK0050012', '2026-09-30 19:46:00', FALSE, NULL),
(13, 13, 'TK0050013', 'https://placehold.co/200x200?text=TK0050013', '2026-09-30 19:46:00', FALSE, NULL);

-- ==================== 16. PAYMENTS ====================

INSERT INTO payments
    (id, booking_id, amount, method, transaction_id, status, paid_at)
VALUES
(1, 1, 150000, 'VNPAY', 'VNP20260920084001', 'SUCCESS', '2026-09-20 18:41:00'),
(2, 2, 225000, 'VNPAY', 'VNP20260920084501', 'SUCCESS', '2026-09-20 18:46:00'),
(3, 3, 330000, 'VNPAY', 'VNP20260920085001', 'SUCCESS', '2026-09-20 18:51:00'),
(4, 4, 160000, 'VNPAY', 'VNP20260930093001', 'SUCCESS', '2026-09-30 19:31:00'),
(5, 5, 240000, 'VNPAY', 'VNP20260930094501', 'SUCCESS', '2026-09-30 19:46:00'),
(6, 6, 208000, 'VNPAY', NULL, 'PENDING', NULL),
(7, 7, 160000, 'VNPAY', NULL, 'FAILED', NULL);

SELECT
    conname,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'payments'::regclass
  AND conname = 'payments_method_check';

-- ==================== 17. GOLDEN_HOUR_CONFIGS ====================

INSERT INTO golden_hour_configs (id, day_type, start_time, end_time, weight) VALUES
(1, 'WEEKDAY', '18:00:00', '21:00:00', 1.2),
(2, 'WEEKEND', '13:00:00', '22:00:00', 1.5),
(3, 'HOLIDAY', '10:00:00', '23:00:00', 1.8);

-- ==================== 18. SCHEDULE_GENERATION_LOGS ====================

INSERT INTO schedule_generation_logs (id, movie_id, room_id, proposed_start_time, day_of_week_score, time_slot_score, golden_hour_score, rating_score, genre_score, total_score, is_conflict, is_selected) VALUES
(1, 3, 1, '2026-10-02 19:00:00', 15.0, 18.0, 12.0, 10.0, 12.0, 67.0, FALSE, TRUE),
(2, 3, 1, '2026-10-02 14:00:00', 15.0, 10.0, 0.0, 10.0, 12.0, 47.0, FALSE, FALSE),
(3, 3, 1, '2026-10-02 19:30:00', 15.0, 18.0, 12.0, 10.0, 12.0, 67.0, TRUE, FALSE),
(4, 7, 3, '2026-10-16 20:00:00', 20.0, 18.0, 12.0, 10.0, 15.0, 75.0, FALSE, TRUE),
(5, 7, 3, '2026-10-16 14:00:00', 20.0, 10.0, 0.0, 10.0, 15.0, 55.0, FALSE, FALSE);

-- ==================== 19. NOTIFICATIONS ====================
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'notifications'
ORDER BY ordinal_position;
-- INSERT INTO notifications (id, user_id, booking_id, type, subject, content, status, sent_at) VALUES
-- (1, 3, 1, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban', 'Dinh kem ma ve va QR code.', 'SENT', '2026-09-20 18:41:30'),
-- (2, 4, 2, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban', 'Dinh kem ma ve va QR code.', 'SENT', '2026-09-20 18:46:30'),
-- (3, 5, 3, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban', 'Dinh kem ma ve va QR code.', 'SENT', '2026-09-20 18:51:30'),
-- (4, 3, 4, 'TICKET_EMAIL', 'Ve xem phim Trai Buon Nguoi cua ban', 'Dinh kem ma ve va QR code.', 'SENT', '2026-09-30 19:31:30'),
-- (5, 4, 5, 'TICKET_EMAIL', 'Ve xem phim Trai Buon Nguoi cua ban', 'Dinh kem ma ve va QR code.', 'SENT', '2026-09-30 19:46:30'),
-- (6, 6, 7, 'BOOKING_EXPIRED', 'Don dat ve cua ban da het han', 'Ghe da duoc tra ve trang thai AVAILABLE do qua thoi gian thanh toan.', 'SENT', '2026-09-30 15:50:00');

INSERT INTO notifications
    (id, user_id, booking_id, type, subject, content, status, sent_at)
VALUES
(1, 3, 1, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban',
 lo_from_bytea(0, convert_to('Dinh kem ma ve va QR code.', 'UTF8')),
 'SENT', '2026-09-20 18:41:30'),

(2, 4, 2, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban',
 lo_from_bytea(0, convert_to('Dinh kem ma ve va QR code.', 'UTF8')),
 'SENT', '2026-09-20 18:46:30'),

(3, 5, 3, 'TICKET_EMAIL', 'Ve xem phim Heo Nam Mong cua ban',
 lo_from_bytea(0, convert_to('Dinh kem ma ve va QR code.', 'UTF8')),
 'SENT', '2026-09-20 18:51:30'),

(4, 3, 4, 'TICKET_EMAIL', 'Ve xem phim Trai Buon Nguoi cua ban',
 lo_from_bytea(0, convert_to('Dinh kem ma ve va QR code.', 'UTF8')),
 'SENT', '2026-09-30 19:31:30'),

(5, 4, 5, 'TICKET_EMAIL', 'Ve xem phim Trai Buon Nguoi cua ban',
 lo_from_bytea(0, convert_to('Dinh kem ma ve va QR code.', 'UTF8')),
 'SENT', '2026-09-30 19:46:30'),

(6, 6, 7, 'BOOKING_EXPIRED', 'Don dat ve cua ban da het han',
 lo_from_bytea(0, convert_to(
     'Ghe da duoc tra ve trang thai AVAILABLE do qua thoi gian thanh toan.',
     'UTF8'
 )),
 'SENT', '2026-09-30 15:50:00');
 
-- ==================== RESET SEQUENCE (tuong duong AUTO_INCREMENT cua MySQL) ====================
-- pg_get_serial_sequence tu tim dung ten sequence gan voi cot id cua tung bang.
-- setval(..., n, false) nghia la: gia tri KE TIEP se la n (chua 'da dung' n).
SELECT setval(pg_get_serial_sequence('categories', 'id'), 13, false);
SELECT setval(pg_get_serial_sequence('movies', 'id'), 12, false);
SELECT setval(pg_get_serial_sequence('movie_categories', 'id'), 24, false);
SELECT setval(pg_get_serial_sequence('users', 'id'), 7, false);
SELECT setval(pg_get_serial_sequence('refresh_tokens', 'id'), 3, false);
SELECT setval(pg_get_serial_sequence('reviews', 'id'), 8, false);
SELECT setval(pg_get_serial_sequence('cinemas', 'id'), 3, false);
SELECT setval(pg_get_serial_sequence('rooms', 'id'), 4, false);
SELECT setval(pg_get_serial_sequence('seat_types', 'id'), 4, false);
SELECT setval(pg_get_serial_sequence('seats', 'id'), 143, false);
SELECT setval(pg_get_serial_sequence('showtimes', 'id'), 7, false);
SELECT setval(pg_get_serial_sequence('showtime_seats', 'id'), 299, false);
SELECT setval(pg_get_serial_sequence('bookings', 'id'), 9, false);
SELECT setval(pg_get_serial_sequence('booking_seats', 'id'), 19, false);
SELECT setval(pg_get_serial_sequence('tickets', 'id'), 14, false);
SELECT setval(pg_get_serial_sequence('payments', 'id'), 8, false);
SELECT setval(pg_get_serial_sequence('golden_hour_configs', 'id'), 4, false);
SELECT setval(pg_get_serial_sequence('schedule_generation_logs', 'id'), 6, false);
SELECT setval(pg_get_serial_sequence('notifications', 'id'), 7, false);
-- ==================== 20. SUAT CHIEU TUONG LAI (de test giu ghe / dat ve) ====================
-- Cac suat o muc 11 deu da qua, API giu ghe se bao "Suat chieu da bat dau".
-- Gio chieu tinh theo now() nen moi lan nap lai data.sql deu co suat trong 7 ngay toi.
-- Khong ghi id cung: dat sau RESET SEQUENCE de lay id tu sequence.
INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, priority_score, is_auto_generated, status, created_at, updated_at)
SELECT v.movie_id, v.room_id, v.start_time, v.start_time + make_interval(mins => m.duration_minutes), v.base_price, NULL, FALSE, 'SCHEDULED', now(), now()
FROM (VALUES
    (3, 1, date_trunc('day', now()) + interval '1 day 19 hours', 85000),
    (4, 2, date_trunc('day', now()) + interval '2 days 20 hours', 80000),
    (3, 3, date_trunc('day', now()) + interval '7 days 19 hours 30 minutes', 90000)
) AS v(movie_id, room_id, start_time, base_price)
JOIN movies m ON m.id = v.movie_id;

-- Sinh ghe cho cac suat vua tao (giong ShowtimeService: bo loi di + ghe INACTIVE, gia = base_price x he so loai ghe)
INSERT INTO showtime_seats (showtime_id, seat_id, price, status, created_at, updated_at)
SELECT st.id, s.id, st.base_price * t.price_multiplier, 'AVAILABLE', now(), now()
FROM showtimes st
JOIN seats s ON s.room_id = st.room_id AND s.is_aisle = FALSE AND s.status = 'ACTIVE'
JOIN seat_types t ON t.id = s.seat_type_id
WHERE st.start_time > now()
  AND NOT EXISTS (SELECT 1 FROM showtime_seats x WHERE x.showtime_id = st.id);
