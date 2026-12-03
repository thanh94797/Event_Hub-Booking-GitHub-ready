# EventHub Server

Backend cho app EventHub: **NestJS 12 + Prisma 7 + PostgreSQL 17 + Socket.IO**.

## Chạy lần đầu

Cần: Node.js ≥ 20, Docker Desktop (để chạy PostgreSQL).

```bash
cd server
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
npm run db:up                 # bật PostgreSQL (Docker)
npm run db:deploy             # tạo bảng
npm run db:seed               # nạp dữ liệu mẫu (xóa sạch dữ liệu cũ của app)
npm run start:dev             # chạy server, tự khởi động lại khi sửa code
```

Server lắng nghe cổng **4000** trên mọi địa chỉ mạng và in ra các địa chỉ LAN khi khởi động.
App (Expo) tự dùng IP của máy đang chạy Metro, nên chỉ cần **điện thoại và máy tính chung Wi-Fi**.

> Nếu điện thoại không gọi được API: cho phép Node.js qua Windows Firewall (mạng Private),
> hoặc đặt `EXPO_PUBLIC_API_URL` trong `.env` ở thư mục gốc app.

Tài khoản demo: **demo@eventhub.com / eventhub123**. Mọi tài khoản mẫu khác là "bot":
nhắn tin cho họ sẽ thấy "đã xem" → "đang soạn tin…" → trả lời tự động (tắt bằng `DEMO_AUTOREPLY=false`).

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run start:dev` | Chạy server (watch) |
| `npm run build` → `npm run start:prod` | Build và chạy bản production |
| `npm run db:migrate` | Sửa `prisma/schema.prisma` xong thì tạo migration mới |
| `npm run db:seed` | Nạp lại dữ liệu mẫu |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run db:test:create` | Tạo database test `eventhub_test` (một lần) |
| `npm test` | Test e2e (24 test) trên `eventhub_test` |

## Cấu hình (`.env`)

| Biến | Ý nghĩa |
|---|---|
| `PORT` | Cổng HTTP + Socket.IO (mặc định 4000) |
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | **Đổi thành chuỗi ngẫu nhiên dài khi chạy thật** |
| `JWT_ACCESS_TTL` | Thời hạn access token (giây, mặc định 900) |
| `JWT_REFRESH_TTL_DAYS` | Thời hạn refresh token (ngày, mặc định 30) |
| `EXPOSE_OTP` | `true`: trả mã OTP trong response để app hiển thị (chưa có dịch vụ gửi email). **Tắt khi chạy thật** |
| `DEMO_AUTOREPLY` | Tài khoản mẫu tự trả lời tin nhắn |
| `UPLOAD_DIR` | Thư mục lưu tệp tải lên |
| `PUBLIC_URL` | Địa chỉ công khai để tạo URL tệp; để trống thì lấy theo request |

## API (REST, JSON)

Đăng nhập bằng header `Authorization: Bearer <accessToken>`. Lỗi trả về `{ statusCode, message }`,
trong đó `message` là khóa i18n của app (vd. `errors.noAccount`) để app dịch theo ngôn ngữ.
🔓 = không cần đăng nhập (nếu có token thì trả thêm `isBookmarked`, `isFollowing`).

| Nhóm | Endpoint | Màn hình app |
|---|---|---|
| Auth 🔓 | `POST /auth/register` `{name,email,password}` → gửi OTP | Sign up |
| | `POST /auth/verify-otp` `{email,code}` → token | Verification |
| | `POST /auth/resend-otp` `{email,purpose?}` | Verification |
| | `POST /auth/login` `{email,password}` → token | Sign in |
| | `POST /auth/social` `{provider:'google'\|'facebook'}` (mô phỏng) | Sign in / Sign up |
| | `POST /auth/forgot-password` `{email}` → gửi mã | Reset password |
| | `POST /auth/reset-password` `{email,code,password}` | Reset password |
| | `POST /auth/refresh` `{refreshToken}` (xoay vòng), `POST /auth/logout` | — |
| Hồ sơ | `GET /me`, `PATCH /me` `{name?,about?,interests?,avatar?}` | My Profile |
| Người dùng | `GET /users?q=` (bạn bè để mời) | Invite Friend |
| | 🔓 `GET /users/:id` (= `/organizers/:id`), `/:id/events`, `/:id/reviews` | Organizer Profile |
| | `POST` / `DELETE /users/:id/follow` | Follow |
| Sự kiện | 🔓 `GET /events?q=&categories=&from=&to=&priceMin=&priceMax=&city=&organizerId=&upcoming=&sort=` | Home, Search, Filter, Map, See All |
| | 🔓 `GET /events/:id` | Event Details |
| | `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` (chủ sự kiện) | Create Event |
| | `PUT` / `DELETE /events/:id/bookmark`, `GET /me/bookmarks` | Bookmark |
| | `POST /events/:id/invites` `{userIds}` | Invite Friend |
| | `POST /events/:id/reviews` `{rating,content}` (cần có vé) | Reviews |
| Vé | `POST /tickets` `{eventId,quantity}` → thanh toán mô phỏng | Booking |
| | `GET /me/tickets`, `GET /tickets/:id`, `DELETE /tickets/:id` (hủy + hoàn tiền) | Events tab |
| Thông báo | `GET /notifications`, `POST /notifications/:id/respond` `{accept}` | Notification |
| | `DELETE /notifications/:id`, `DELETE /notifications`, `POST /notifications/restore` | Notification |
| Chat | `GET /conversations`, `POST /conversations` `{userId}` (mở/tạo), `GET /conversations/:id` | Messages |
| | `GET /conversations/:id/messages?before=&limit=`, `POST /conversations/:id/messages` | Chat |
| | `POST /conversations/:id/read`, `POST /conversations/:id/calls` `{callType,duration}` | Chat, Call |
| | `DELETE /messages/:id` (người gửi: thu hồi; người nhận: ẩn phía mình) | Chat |
| Tệp | `POST /uploads` (multipart, trường `file`, ≤ 25 MB) → `{url,...}`; tệp phục vụ ở `/uploads/*` | Chat (ảnh, tệp, ghi âm) |
| Khác 🔓 | `GET /health`, `GET /meta` (thành phố, sở thích, liên hệ) | Contact |

Tìm kiếm không phân biệt dấu và tìm được cả tiếng Việt lẫn tiếng Anh ("ha noi" khớp "Hà Nội").

## Realtime (Socket.IO, cùng cổng 4000)

Kết nối: `io(API_URL, { auth: { token: accessToken } })`.

| Chiều | Sự kiện | Dữ liệu |
|---|---|---|
| server → app | `message:new` | Tin nhắn (kèm `clientId` cho người gửi) |
| | `message:read` | `{conversationId, readerId, readAt}`: tin trước `readAt` đã xem |
| | `message:deleted` | `{id, conversationId}` |
| | `typing` | `{conversationId, userId, typing}` |
| | `presence` | `{userId, online, lastSeen?}` |
| | `notification:new` | Thông báo mới (follow, like, invite, join) |
| app → server | `typing` | `{conversationId, typing}` |
| hai chiều | `call:invite`, `call:accept`, `call:reject`, `call:end`, `call:signal` | `{conversationId, callId, ...}`: server chuyển tiếp nguyên vẹn cho người kia (signaling WebRTC) |

## Phần đang mô phỏng (cần tài khoản/dịch vụ bên ngoài để làm thật)

- **Thanh toán**: `src/tickets/payments.service.ts` chỉ có cổng `mock` (luôn thành công). Tích hợp MoMo/VNPay/ZaloPay:
  tạo link thanh toán trong `charge()`, nhận webhook rồi gọi `TicketsService.markPaid()`.
- **Gửi OTP qua email**: chưa có dịch vụ email, mã được trả về khi `EXPOSE_OTP=true`.
- **Đăng nhập Google/Facebook**: `POST /auth/social` chưa kiểm tra token của nhà cung cấp.
- **Gọi thoại/video**: server đã có signaling, nhưng app vẫn mô phỏng kết nối. Gọi thật cần `react-native-webrtc` + TURN
  và **development build** (Expo Go không có module này).
- **Lưu tệp**: lưu trên ổ đĩa server; chạy nhiều máy chủ thì chuyển sang S3/MinIO.

## Cấu trúc

```
server/
├── prisma/            schema.prisma, migrations/, seed.ts
├── src/
│   ├── auth/          đăng ký, OTP, đăng nhập, refresh token, quên mật khẩu
│   ├── users/         hồ sơ, người tổ chức, theo dõi, bạn bè
│   ├── events/        sự kiện, tìm kiếm/lọc, lưu, mời, đánh giá
│   ├── tickets/       đặt vé, hủy vé, thanh toán (mock)
│   ├── notifications/ thông báo + đẩy realtime
│   ├── chat/          hội thoại, tin nhắn, Socket.IO gateway, bot trả lời
│   ├── uploads/       tải tệp
│   ├── realtime/      gửi sự kiện tới người dùng, theo dõi trực tuyến
│   └── common/        guard JWT, lỗi i18n, chuyển đổi dữ liệu
└── test/              test e2e (Vitest + Supertest + socket.io-client)
```
