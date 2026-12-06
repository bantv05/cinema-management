# 🎬 Cinemê — Cinema Management & Online Ticket Booking System

> **Graduation Thesis Project (Đồ án tốt nghiệp CNTT)** — Fullstack Cinema Management & Online Ticket Booking Platform built with **Spring Boot 4 (Java 17)**, **Next.js 16 (React 19, TypeScript)**, **PostgreSQL**, **WebSocket STOMP**, and **VNPay Sandbox**.
>
> - **Author:** Trịnh Văn Bản (`2251220134` — Class `22CT3`)
> - **API Documentation:** [docs/api/API_DOCUMENTATION.md](./docs/api/API_DOCUMENTATION.md)
> - **Thesis Report (Markdown):** [docs/report/00_MUC_LUC_VA_MO_DAU.md](./docs/report/00_MUC_LUC_VA_MO_DAU.md)

![Cinemê Home Page](./docs/screenshots/client-home.png)

---

## 🚀 Tech Stack

### Frontend
- **Next.js 16.3.6 (App Router)** — Modern React framework with server-side layout guards, API rewrites, and nested route groups (`(client)` & `admin`)
- **React 19.2.8** — Component-driven UI with modern hooks
- **TypeScript 5** — End-to-end type safety across DTOs, services, and components
- **Tailwind CSS v4** — Utility-first styling for the dark-themed client portal and responsive seat grid
- **Material UI (MUI v9)** — Structured data forms, dialogs, inputs, and controls for the Admin portal
- **Lucide React** — Clean, consistent icon library
- **Sonner** — Lightweight toast notifications
- **Axios** — Centralized HTTP client with Bearer JWT request interceptor
- **Native WebSocket (STOMP 1.2)** — Custom `useSeatWebSocket` hook for real-time seat status synchronization
- **qrcode** — Client-side QR code rendering for e-tickets in `/portfolio`

### Backend & Database
- **Java 17 & Spring Boot 4.1.1** — Modular Monolith RESTful API architecture
- **Spring Data JPA / Hibernate** — ORM mapping for 19 entities with dynamic `Specification` filtering and `@Lock(PESSIMISTIC_WRITE)`
- **PostgreSQL** — ACID-compliant relational database (`cinema_booking_db`)
- **Spring Security & OAuth2 Resource Server (Nimbus JWT)** — Stateless `HS256` Access Tokens, `SHA-256` hashed Refresh Token Rotation, BCrypt password hashing, and Role-Based Access Control (`CUSTOMER`, `STAFF`, `ADMIN`)
- **Spring WebSocket & Spring Messaging (`7.0.9`)** — STOMP broker (`/ws`, `/ws-sockjs` → `/topic/showtime/{showtimeId}/seats`)
- **VNPay Sandbox (v2.1.0)** — Online payment gateway integration with `HMAC-SHA512` signature generation/verification and IPN/Return callbacks
- **Google ZXing (`3.5.3`) & Spring Mail** — Asynchronous (`@Async`) e-ticket confirmation emails via Gmail SMTP with inline PNG QR attachments (`cid:qrCodeImage`)
- **Spring `@Scheduled`** — Automated cleanup of overdue `PENDING` bookings (`BookingExpiryScheduler`) and daily movie status synchronization (`MovieStatusScheduler`)
- **SpringDoc OpenAPI (`3.1.1`)** — Auto-generated OpenAPI 3 specification & Swagger UI (`/swagger-ui.html`)

---

## 📁 Project Structure

```text
DATN_TrinhVanBan_22CT3/
├── backend/
│   └── cinema-booking/                    # Spring Boot 4.1.1 (Java 17, Maven)
│       ├── pom.xml
│       └── src/main/
│           ├── java/com/example/cinemabooking/
│           │   ├── common/                # config, dto, entity, enums, exception, security
│           │   ├── service/               # EmailService (ZXing QR + MIME CID)
│           │   └── modules/
│           │       ├── auth/              # Authentication, JWT, Refresh Token, Admin Users
│           │       ├── movie/             # Movies, Categories, Reviews, MovieStatusScheduler
│           │       ├── cinema/            # Cinemas, Rooms, Seats (Seat Map), SeatTypes
│           │       ├── showtime/          # Showtimes, Daily Schedule, Room Locking, Seat Pricing
│           │       ├── booking/           # Bookings, Seat Holds, VNPay Payment, WebSocket, Scheduler
│           │       ├── dashboard/         # Revenue, Tickets, Occupancy, Top Movies, Recent Activities
│           │       ├── notification/      # Notification entity (extensible)
│           │       └── schedule/          # GoldenHourConfig & ScheduleGenerationLog entities
│           └── resources/
│               ├── application.properties
│               └── templates/ticket-template.html
│
├── frontend/                              # Next.js 16.3.6 (App Router, TypeScript)
│   ├── app/
│   │   ├── (client)/                      # Customer routes (/, /movies, /showtimes, /cinemas, /booking, /payment, /portfolio)
│   │   ├── admin/                         # Admin routes (/admin/login, /admin, /admin/movies, /admin/showtimes, /admin/rooms, ...)
│   │   ├── api/upload/route.ts            # Local poster upload route handler
│   │   └── modules/
│   │       ├── client/                    # Client layouts, components, pages
│   │       └── admin/                     # Admin sidebar, header, management pages & dialogs
│   ├── hooks/useSeatWebSocket.ts          # STOMP WebSocket hook
│   ├── lib/                               # apiClient.ts, upload.ts, auth/ (session, tokenStorage, serverSession)
│   ├── services/                          # 11 typed API service modules
│   ├── next.config.ts                     # /api/v1/:path* -> ${BACKEND_URL}/:path* rewrite
│   ├── proxy.ts                           # Route protection for /admin/**
│   └── package.json
│
├── docs/
│   ├── api/                               # API_DOCUMENTATION.md & Postman collection
│   ├── database/                          # data.sql & erd.pgerd
│   ├── report/                            # Graduation thesis chapters (Markdown)
│   └── screenshots/                       # Application screenshots
└── README.md
```

---

## ✨ Key Features

### 🎥 Client Features

#### 1. Movie Browsing & Discovery
![Movie Listing & Filters](./docs/screenshots/client-movies.png)
- **Dynamic Hero Banner:** Auto-sliding showcase of up to 5 currently showing movies with direct YouTube trailer triggers
- **Structured Discovery Sections:** Featured movies ranked by rating, *Now Showing*, and *Coming Soon* sections on the home page
- **Search & Multi-Filter (`/movies`):** Tab switching (*Đang chiếu*, *Sắp chiếu*, *Tất cả*), server-side keyword search with pagination (10 movies/page), and category chip filtering

#### 2. Movie Details & YouTube Trailer Modal
![Movie Detail Page](./docs/screenshots/client-movie-detail.png)
![YouTube Trailer Popup](./docs/screenshots/client-trailer-modal.png)
- Full movie metadata: poster, backdrop, age rating badge (`P`, `T13`, `T16`, `T18`), runtime, release date, director, cast list, and categories
- Embedded **YouTube Trailer Modal** playing directly on the page without leaving the site
- Integrated 10-day showtime picker grouped by cinema directly below the movie details

#### 3. Daily Showtimes & Theater Locations
![Daily Showtimes](./docs/screenshots/client-showtimes.png)
![Cinema Locations & Map](./docs/screenshots/client-cinemas.png)
- **Daily Schedule (`/showtimes`):** Filter by cinema and 10 upcoming dates; automatically disables started, finished, or sold-out slots
- **Theater Directory (`/cinemas`):** Active cinema branches with addresses, hotlines, and interactive Google Maps embeds

#### 4. Real-Time Seat Selection (`/booking/[showtimeId]`)
![Real-Time Seat Selection](./docs/screenshots/client-seat-selection.png)
- Visual curved-screen layout supporting **Standard**, **VIP**, **Couple (`seatSpan = 2`)** seats, and **Aisles**
- Zoom controls (`70%` – `130%`), live price calculation by seat type multiplier, and a maximum limit of **8 seats per booking**
- **Real-Time WebSocket Sync (`/topic/showtime/{showtimeId}/seats`):** Immediately updates newly sold seats across all open browsers without page refresh and deselects conflicted seats with a warning toast
- Age-rating confirmation modal before creating a `PENDING` booking

#### 5. VNPay Payment, Concurrency Handling & E-Ticket QR
![VNPay Payment Page](./docs/screenshots/client-payment.png)
![E-Ticket Email with Inline QR](./docs/screenshots/client-email-qr.png)
- **VNPay Sandbox Integration:** Generates `HMAC-SHA512` signed payment URLs and verifies callback signatures + amounts on both Return URL and IPN endpoints
- **First-to-Pay-Wins Concurrency Control:**
  - Uses database `PESSIMISTIC_WRITE` row locks ordered by seat ID ascending (`ORDER BY ss.id ASC`) to prevent deadlocks and guarantee zero double-booking
  - When Customer A completes payment first, Customer B's competing `PENDING` booking is automatically cancelled, and Customer B's `/payment/[bookingId]` screen receives an instant WebSocket `SEAT_BOOKED` alert and auto-redirects back to `/booking/[showtimeId]` to select different seats
- **Automated Expiry:** Unpaid `PENDING` bookings display a 5-minute countdown and are automatically transitioned to `EXPIRED` by `BookingExpiryScheduler`
- **Async E-Ticket Email:** Immediately sends an HTML ticket email via Gmail SMTP with a crisp ZXing-generated QR PNG embedded inline (`cid:qrCodeImage`)
- **Personal Ticket Portfolio (`/portfolio`):** View account info, filter ticket history (`PAID`, `PENDING`, `CANCELLED`, `EXPIRED`), cancel unpaid orders, and reopen ticket QR modals anytime

---

### 🛠️ Admin Features

#### 1. Dashboard & Analytics (`/admin`)
![Admin Dashboard](./docs/screenshots/admin-dashboard.png)
- Switchable reporting periods: **7 days**, **This month**, and **This year**
- KPI cards: Total Revenue, Tickets Sold, Total Customers, Occupancy Rate, and Now Showing / Coming Soon movie counts
- Daily/monthly revenue & ticket charts, Top 5 best-selling movies, and live Recent Activities feed

#### 2. Content & Facility Management
![Admin Movie Management](./docs/screenshots/admin-movies.png)
![Admin Cinema Management](./docs/screenshots/admin-cinemas.png)
![Admin Room Management](./docs/screenshots/admin-rooms.png)
- **Movies (`/admin/movies`) & Categories (`/admin/movie-config`):** Full CRUD, local poster upload (`POST /api/upload`), trailer links, soft-end (`ENDED`), and automated daily status transitions (`MovieStatusScheduler`)
- **Cinemas (`/admin/cinemas`) & Rooms (`/admin/rooms`):** Multi-cinema & hall CRUD with referential safety guards (blocks deletion when dependent rooms, seats, or showtimes exist)

#### 3. Visual Seat Map Designer (`/admin/rooms/[roomId]/seat-map`)
![Visual Seat Map Designer](./docs/screenshots/admin-seat-map.png)
- Interactive grid editor supporting up to **26 rows × 30 columns**
- Paint cells as **Standard**, **VIP**, **Couple (2-column span)**, **Aisle**, or erase cells, with automatic boundary & overlap validation
- Automatically recalculates room capacity (`totalSeats`) and locks editing once the room has active showtimes

#### 4. Showtime Management & Auto-Scheduling (`/admin/showtimes`)
![Admin Showtime List](./docs/screenshots/admin-showtimes.png)
![Auto-Scheduling Preview Modal](./docs/screenshots/admin-showtime-auto.png)
![Overlap Conflict Warning](./docs/screenshots/admin-showtime-conflict.png)
- **Interleaved Auto-Scheduling (`Tạo tự động`):**
  - Admin selects desired movies (unchecked by default), date range, operating hours, cinema, and base price
  - Fetches existing non-cancelled showtimes from the database to automatically skip occupied room slots
  - Filters movies by `releaseDate` / `endDate`, skips past times for today, and **interleaves selected movies** across slots and rooms with a **15-minute cleanup buffer** between screenings
  - Interactive preview grid by date & room allowing slot edits or removal before batch saving
- **Manual Scheduling & Strict Overlap Prevention:**
  - Instant UI conflict highlighting + Backend `PESSIMISTIC_WRITE` lock on `Room` (`lockRoomById`) guaranteeing no two showtimes overlap in the same room
  - Automatically generates `ShowtimeSeat` records for every bookable seat using `price = basePrice × seatType.priceMultiplier`

#### 5. User & Booking Management (`/admin/users`, `/admin/bookings`)
![Admin User Management](./docs/screenshots/admin-users.png)
- **Users (`/admin/users`):** Search and filter by role/status, lock/unlock accounts, and change roles with guards preventing self-lockout or removing the last active `ADMIN`
- **Bookings (`/admin/bookings`):** Search by booking code/customer, filter by status/cinema/date range, and inspect full seat, ticket code, and VNPay transaction details

---

## 🗄️ Database Architecture

PostgreSQL database (`cinema_booking_db`) with **19 entities** (all extending `BaseEntity` with `id`, `created_at`, `updated_at`) and **14 string-stored enums**:

![Database ERD](./docs/screenshots/erd-database.png)

- **Core Active Tables (16):** `users`, `refresh_tokens`, `categories`, `movies`, `movie_categories`, `reviews`, `cinemas`, `rooms`, `seat_types`, `seats`, `showtimes`, `showtime_seats`, `bookings`, `booking_seats`, `payments`, `tickets`
- **Extensible Tables (3):** `notifications`, `golden_hour_configs`, `schedule_generation_logs`

---

## 🎨 Design System

### Color Palette (Client Portal)
```css
--color-text: #fefdfc;        /* Primary light text */
--color-muted: #b8b3ab;       /* Secondary text */
--color-background: #1e1c18;  /* Main dark canvas */
--color-surface: #24221e;     /* Card / panel surface */
--color-border: #3d3933;      /* Subtle warm border */
--color-primary: #ff7218;     /* Cinemê signature orange CTA */
--color-primary-dark: #ea580c;/* Hover / gradient accent */
```
- **Typography:** Google Fonts `Poppins` (weights `100–900`) on the Client portal
- **Responsive Breakpoints:** Mobile `< 640px` · Tablet `640px – 1024px` · Desktop `> 1024px`

---

## 🔐 Security Features

- **Stateless JWT Authentication:** HS256 signed via Nimbus JWT (`30m` Access Token + `7d` Refresh Token stored exclusively as a `SHA-256` hash with rotation on refresh)
- **Role-Based Access Control (RBAC):** Centralized rules in `SecurityConfig.java` separating public reads, `CUSTOMER` booking/payment APIs, and `ADMIN` management APIs
- **Two-Layer Admin Route Protection:** Next.js `proxy.ts` fast cookie validation + server-side `GET /auth/me` verification in `app/admin/(dashboard)/layout.tsx`
- **Payment Integrity:** `HMAC-SHA512` signature verification with constant-time comparison (`MessageDigest.isEqual`) and server-side amount verification (`vnp_Amount`)

---

## 🌐 API & WebSocket Integration

- **Backend Base URL:** `http://localhost:8080`
- **Frontend API Rewrite:** `/api/v1/:path*` → `${BACKEND_URL}/:path*`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`
- **WebSocket STOMP Endpoint:** `ws://localhost:8080/ws` (SockJS fallback: `/ws-sockjs`)
- **Seat Updates Topic:** `/topic/showtime/{showtimeId}/seats`
- **Full Endpoint Reference:** See [docs/api/API_DOCUMENTATION.md](./docs/api/API_DOCUMENTATION.md)

---

## 🚀 Getting Started

### Prerequisites
- **Java 17 (JDK 17+)** & Maven Wrapper (`mvnw` / `mvnw.cmd`)
- **Node.js 18+** & npm
- **PostgreSQL 14+** (create database `cinema_booking_db`)

### 1. Start Backend (`http://localhost:8080`)
Configure environment variables (or local `application.properties` overrides — never commit real secrets):
```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/cinema_booking_db
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=<your_db_password>
JWT_SECRET=<at_least_32_character_secret>
ADMIN_EMAIL=admin@cinestar.vn
ADMIN_PASSWORD=<your_admin_password>
VNPAY_TMN_CODE=<vnpay_sandbox_tmn_code>
VNPAY_HASH_SECRET=<vnpay_sandbox_hash_secret>
MAIL_USERNAME=<your_gmail>
MAIL_PASSWORD=<your_gmail_app_password>
```
Run the Spring Boot server:
```bash
cd backend/cinema-booking
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run
```

### 2. Start Frontend (`http://localhost:3000`)
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8080
BACKEND_URL=http://localhost:8080
```
Install dependencies and run:
```bash
cd frontend
npm install
npm run dev
```

### 3. Build & Verification Commands
```bash
# Backend compile check
cd backend/cinema-booking && ./mvnw test-compile

# Frontend typecheck & production build
cd frontend && npx tsc --noEmit && npm run build
```

---

## 📱 Key User Flows

### Client Flow
`Browse Movies (/)` → `Filter & Search (/movies)` → `View Details & Watch Trailer (/movies/[id])` → `Pick Showtime (/showtimes)` → `Select Seats Real-Time (/booking/[showtimeId])` → `Pay via VNPay Sandbox (/payment/[bookingId])` → `Receive E-Ticket QR via Gmail & Manage Tickets (/portfolio)`

### Admin Flow
`Admin Login (/admin/login)` → `Monitor KPIs (/admin)` → `Manage Movies & Categories (/admin/movies)` → `Configure Cinemas, Rooms & Visual Seat Map (/admin/rooms/[id]/seat-map)` → `Create Showtimes Auto/Manual (/admin/showtimes)` → `Track Bookings (/admin/bookings) & Manage Users (/admin/users)`

---

## 📄 License

This project is developed as a Graduation Thesis Project (Đồ án tốt nghiệp ngành Công nghệ thông tin) and is licensed under the MIT License for educational and portfolio purposes.
