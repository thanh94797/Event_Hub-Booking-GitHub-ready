# Backend EventHub

> **Đã triển khai** trong [`server/`](../server/README.md) theo đúng kiến trúc dưới đây (trừ Redis và S3: bản hiện tại
> chạy một máy chủ, lưu trạng thái trực tuyến trong bộ nhớ và tệp trên ổ đĩa). Danh sách API thực tế, cách chạy
> và những phần còn mô phỏng: xem `server/README.md`. Phần dưới là tài liệu thiết kế ban đầu.

## Kết luận: Node.js + TypeScript (NestJS) + PostgreSQL

App đã viết bằng **TypeScript**, nên backend dùng **TypeScript trên Node.js (framework NestJS)** là hợp lý nhất:

| Tiêu chí | Lý do chọn Node.js/TypeScript |
|---|---|
| Cùng ngôn ngữ | Chia sẻ trực tiếp kiểu dữ liệu (`src/types/models.ts`) giữa app và server, không phải định nghĩa 2 lần. |
| Realtime (chat, gọi) | Socket.IO/WebSocket chạy tự nhiên trên Node; NestJS có sẵn `@nestjs/websockets`. |
| Gọi thoại/video | Máy chủ báo hiệu (signaling) WebRTC viết bằng Socket.IO; media đi qua TURN (coturn) hoặc dịch vụ như LiveKit (có SDK Node). |
| Thanh toán Việt Nam | MoMo, VNPay, ZaloPay đều có SDK/ví dụ Node.js. |
| Nhân lực | Một người làm cả app và server được; JavaScript/TypeScript phổ biến nhất tại Việt Nam. |

Phương án thay thế: **Supabase** (PostgreSQL + Auth + Realtime + Storage có sẵn, ít code server) nếu cần ra mắt nhanh;
**Java Spring Boot** hoặc **Go** nếu đội đã quen và cần chịu tải rất lớn.

## Kiến trúc đề xuất

```
Expo app (React Native + TS)
   │ HTTPS (REST/JSON)          │ WebSocket (Socket.IO)          │ WebRTC (media)
   ▼                            ▼                                ▼
NestJS API ── PostgreSQL (Prisma ORM)        Redis (pub/sub, presence, cache)
   │          S3 / MinIO (ảnh, tệp, ghi âm)  coturn / LiveKit (gọi thoại, video)
   └─ Cổng thanh toán: MoMo · VNPay · ZaloPay      Expo Push Notifications
```

## Các module và API chính

| Module | API | Thay cho phần mock hiện tại |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/verify-otp`, `POST /auth/login`, `POST /auth/google`, `POST /auth/facebook`, `POST /auth/forgot-password`, JWT + refresh token | `AppStore.signIn/signUp/verifyOtp/resetPassword` |
| Events | `GET /events?q=&category=&from=&to=&priceMin=&priceMax=&city=`, `GET /events/:id`, `POST /events`, `GET /events/nearby?lat=&lng=` (PostGIS) | `seedEvents`, `searchResults`, bộ lọc |
| Tickets | `POST /orders` → tạo link thanh toán, `POST /payments/webhook`, `GET /me/tickets`, `DELETE /tickets/:id` | `bookTicket`, `cancelTicket` |
| Social | `POST /organizers/:id/follow`, `GET /organizers/:id`, `GET /organizers/:id/reviews`, `POST /bookmarks/:eventId` | `toggleFollow`, `toggleBookmark` |
| Notifications | `GET /notifications`, `POST /invites/:id/accept|reject` + Expo Push | `notifications`, `respondInvite` |
| Chat | `GET /conversations`, `GET /conversations/:id/messages?before=`, `POST /uploads` (presigned URL S3); sự kiện Socket.IO: `message:new`, `message:seen`, `typing`, `presence` | `ChatStore.send`, trả lời tự động, typing |
| Call | Socket.IO: `call:offer`, `call:answer`, `call:ice`, `call:end` (signaling WebRTC) | Màn `call/[id]` đang mô phỏng |

## Lược đồ dữ liệu (rút gọn)

```
users(id, email unique, password_hash, name, avatar_url, about, interests text[], created_at)
organizers(id, user_id → users, verified)
events(id, organizer_id, title, description, category, starts_at, ends_at, venue, address, city,
       location geography(Point), price_vnd int, cover_url, thumb_url, capacity)
tickets(id, event_id, user_id, quantity, total_vnd, status[pending|paid|cancelled|used], qr_code, created_at)
payments(id, ticket_id, provider[momo|vnpay|zalopay], amount_vnd, status, provider_txn_id)
follows(user_id, organizer_id)            bookmarks(user_id, event_id)
reviews(id, event_id, user_id, rating 1-5, content, created_at)
notifications(id, user_id, kind, actor_id, event_id, status, created_at)
conversations(id, type[direct|group])     conversation_members(conversation_id, user_id, last_read_at)
messages(id, conversation_id, sender_id, kind[text|image|file|voice|call], text, media_url,
         file_name, file_size, duration_sec, reply_to_id, created_at)
```

## Lộ trình tích hợp vào app

1. Tạo `src/services/api.ts` (fetch + JWT) và thay từng hàm trong `AppStore`/`ChatStore` bằng lời gọi API. Giao diện không phải sửa.
2. Thay `AUTO_REPLIES` trong `ChatStore` bằng Socket.IO client (`socket.io-client`).
3. Gọi thoại/video thật: dùng `react-native-webrtc` hoặc LiveKit, cần **development build** (`npx expo run:android`) vì Expo Go không có module này.
4. Thanh toán: mở link MoMo/VNPay bằng `expo-web-browser`, xác nhận qua webhook phía server.
