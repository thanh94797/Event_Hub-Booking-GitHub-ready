# EventHub – Ứng dụng đặt vé sự kiện

Ứng dụng di động đặt vé sự kiện cho người dùng Việt Nam, code theo thiết kế Figma
[Event Booking App – EventHub (Community)](https://www.figma.com/design/DSlYLncWUR6Va3Wg2eDGl8/Event-Booking-App--EventHub--Community---Community-).

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | **TypeScript** (strict mode) |
| Framework | **React Native 0.88** + **Expo SDK 58** |
| Điều hướng | Expo Router (file-based routing) |
| Trạng thái | React Context (`AppStore`, `ChatStore`) gọi API backend (`src/services/api.ts`) + Socket.IO (`src/services/socket.ts`) |
| Backend | **NestJS + Prisma + PostgreSQL + Socket.IO** trong [`server/`](server/README.md) |
| Đa ngôn ngữ | Tự xây dựng (`src/i18n`): **Tiếng Anh mặc định**, đổi sang Tiếng Việt trong Cài đặt — đổi cả giao diện lẫn toàn bộ nội dung (sự kiện, địa điểm, thông báo, tin nhắn…) |
| Đồ họa | react-native-svg (icon/logo vector cắt từ Figma), expo-image, expo-linear-gradient, expo-blur |
| Nhắn tin & gọi | expo-audio (ghi âm/phát), expo-camera (gọi video), expo-image-picker, expo-document-picker, expo-sharing |
| Kiểm thử | Jest (jest-expo), ESLint, `tsc --noEmit` |

Thiết kế được tái tạo chính xác: kích thước, khoảng cách, màu, cỡ chữ, line-height, bo góc, đổ bóng lấy từ
**Figma → Copy as code → CSS (all layers)**; icon/logo (EventHub, Google, Facebook, mạng xã hội…) là
**vector gốc cắt từ SVG Figma**; ảnh minh họa, avatar là **ảnh gốc trong file Figma**.

## Chạy dự án

Dự án có **2 phần chạy song song**, mỗi phần một cửa sổ terminal:

| Phần | Thư mục | Lệnh chạy | Cổng |
|---|---|---|---|
| Backend (API + Socket.IO + PostgreSQL) | `server/` | `npm run start:dev` | 4000 (DB: 5432) |
| App (Expo / Metro) | thư mục gốc | `npx expo start` | 8081 |

App **không chạy được nếu thiếu backend**: không đăng nhập được, không có sự kiện.

**Tài khoản demo:** `demo@eventhub.com` / `eventhub123`

### 1. Cài đặt cần có

| Công cụ | Dùng để | Ghi chú |
|---|---|---|
| [Node.js](https://nodejs.org) ≥ 20 (khuyên dùng 22 hoặc 24) | Chạy app và server | Kiểm tra: `node -v` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Chạy PostgreSQL | Không muốn dùng Docker: xem [mục 5](#5-không-dùng-docker-cài-postgresql-trực-tiếp) |
| [Git](https://git-scm.com) | Tải mã nguồn | |
| **Expo Go** trên điện thoại ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)) | Chạy app trên máy thật | Phải là bản hỗ trợ **SDK 58** |

Tùy chọn: Android Studio (máy ảo Android, build APK), Xcode (máy ảo iOS, chỉ có trên macOS).

### 2. Lần đầu: cài đặt và nạp dữ liệu

```bash
git clone https://github.com/QuocAnh-205/Event_Hub-Booking.git
cd Event_Hub-Booking

# --- Backend ---
cd server
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run db:up               # bật PostgreSQL trong Docker (Docker Desktop phải đang mở)
npm run db:deploy           # tạo các bảng
npm run db:seed             # nạp dữ liệu mẫu: 17 người dùng, 10 sự kiện, tin nhắn, thông báo
cd ..

# --- App ---
npm install
```

### 3. Mỗi lần chạy

**Terminal 1: backend**

```bash
cd server
npm run db:up               # bật lại PostgreSQL nếu Docker vừa khởi động lại máy
npm run start:dev
```

Chờ dòng `EventHub API: http://localhost:4000  http://192.168.x.x:4000`. Mở `http://localhost:4000/health`
trên trình duyệt, thấy `{"ok":true,...}` là backend đã chạy.

**Terminal 2: app.** Chọn một trong các cách ở mục 4.

### 4. Các cách chạy app

#### 4.1. Điện thoại thật với Expo Go (cách chính)

```bash
npx expo start
```

- **Android:** mở Expo Go → *Scan QR code* → quét mã trong terminal.
- **iOS:** quét mã bằng ứng dụng Camera.

**Điều kiện bắt buộc:**
- **Điện thoại và máy tính dùng chung một mạng Wi-Fi.** App tự gọi API ở IP LAN của máy đang chạy Metro, cổng 4000.
  Điện thoại đang dùng 4G hoặc Wi-Fi khác thì sẽ không kết nối được.
- **Windows Firewall cho phép cổng 4000 và 8081.** Lần đầu chạy, Windows hỏi thì bấm *Allow* cho Node.js
  (tick *Private networks*). Nếu lỡ bấm chặn, mở PowerShell **Run as Administrator** rồi chạy:
  ```powershell
  New-NetFirewallRule -DisplayName "EventHub dev" -Direction Inbound -Protocol TCP -LocalPort 4000,8081 -Action Allow -Profile Private
  ```
- Thử nhanh từ điện thoại: mở trình duyệt, vào `http://<IP-máy-tính>:4000/health`. Thấy `{"ok":true}` là kết nối được.

#### 4.2. Trình duyệt (web)

```bash
npx expo start --web        # hoặc: npm run web
```

Trình duyệt mở `http://localhost:8081`, app hiển thị trong khung điện thoại 375x812 như Figma.
App gọi API ở `http://localhost:4000`. Cách này nhanh nhất để thử, không cần điện thoại hay Wi-Fi.
Camera, ghi âm và chia sẻ tệp hoạt động hạn chế trên web. Màn Bản đồ trên web dùng ảnh bản đồ tĩnh,
vì Google Maps (`react-native-maps`) chỉ chạy trên Android/iOS.

#### 4.3. Máy ảo Android (Android Studio)

1. Android Studio → *Device Manager* → tạo và bật một máy ảo.
2. Chạy `npx expo start --android` (hoặc `npm run android`). Expo tự cài Expo Go vào máy ảo và mở app.

Nếu app không gọi được API, tạo tệp `.env.local` ở thư mục gốc với nội dung sau
(`10.0.2.2` là địa chỉ của máy tính khi nhìn từ máy ảo Android), rồi chạy lại `npx expo start -c`:
```
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000
```

#### 4.4. Máy ảo iOS (chỉ macOS)

Cài Xcode, rồi chạy `npx expo start --ios` (hoặc `npm run ios`). Máy ảo iOS dùng chung mạng với máy Mac,
không cần cấu hình thêm.

#### 4.5. Khác mạng / không chung Wi-Fi (chế độ tunnel)

```bash
npx expo start --tunnel
```

Tunnel chỉ chuyển tiếp **Metro**, không chuyển tiếp backend. Cần đưa cổng 4000 ra Internet bằng một công cụ tunnel,
ví dụ [ngrok](https://ngrok.com) (`ngrok http 4000`) hoặc
[cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/)
(`cloudflared tunnel --url http://localhost:4000`). Sau đó đặt địa chỉ được cấp vào `.env.local`:

```
EXPO_PUBLIC_API_URL=https://xxxx.ngrok-free.app
```

Rồi chạy lại `npx expo start --tunnel -c`.

#### 4.6. Development build (APK riêng, không cần Expo Go)

Cần khi muốn dùng tính năng Expo Go không có: tần số quét 120Hz (`plugins/withHighRefreshRate.js`),
hoặc gọi WebRTC thật sau này.

- **Build trên máy** (cần Android Studio + Android SDK, điện thoại bật *USB debugging* hoặc máy ảo đang chạy):
  ```bash
  npx expo run:android      # hoặc: npm run build:android
  ```
- **Build trên cloud bằng EAS** (không cần Android Studio, cần tài khoản [expo.dev](https://expo.dev)):
  ```bash
  npx eas-cli@latest login
  npx eas-cli@latest build:configure                      # tạo eas.json (lần đầu)
  npx eas-cli@latest build --profile development --platform android
  ```
  Cài APK được tạo ra lên điện thoại, rồi chạy `npx expo start` và mở app vừa cài.

**Google Maps (màn Bản đồ):** Expo Go có sẵn Google Maps nên không cần làm gì. Bản build riêng cần
**Google Maps API key** (Google Cloud → bật *Maps SDK for Android* → tạo key, giới hạn theo package `com.eventhub.app`
và SHA-1). Thêm vào `plugins` trong `app.json` rồi build lại:
```json
["react-native-maps", { "androidGoogleMapsApiKey": "YOUR_KEY" }]
```
Không đưa key thật lên GitHub công khai: dùng `app.config.js` đọc `process.env.GOOGLE_MAPS_API_KEY`.

Bản build release (`--profile production`) không còn Metro để suy ra địa chỉ server. Phải đặt `EXPO_PUBLIC_API_URL`
trỏ tới backend đã deploy dùng **HTTPS**, vì Android chặn HTTP thường trong bản release.

#### 4.7. Chạy nhanh hơn để đo độ mượt

```bash
npx expo start --no-dev --minify
```

Chạy JS đã tối ưu, gần với bản thật hơn chế độ development mặc định.

### 5. Không dùng Docker: cài PostgreSQL trực tiếp

1. Cài [PostgreSQL 17](https://www.postgresql.org/download/) (ghi nhớ mật khẩu của user `postgres`).
2. Mở *SQL Shell (psql)* hoặc pgAdmin, chạy:
   ```sql
   CREATE USER eventhub WITH PASSWORD 'eventhub' CREATEDB;
   CREATE DATABASE eventhub OWNER eventhub;
   ```
3. Giữ nguyên `DATABASE_URL` trong `server/.env`. Đổi user, mật khẩu hoặc cổng thì sửa cho khớp.
4. Bỏ qua `npm run db:up`, chạy tiếp `npm run db:deploy` và `npm run db:seed` như mục 2.

### 6. Cấu hình

| Tệp | Biến | Ý nghĩa |
|---|---|---|
| `server/.env` | `PORT`, `DATABASE_URL`, `JWT_SECRET`… | Cấu hình backend, xem [`server/README.md`](server/README.md#cấu-hình-env) |
| `.env.local` (thư mục gốc, tự tạo, đã nằm trong `.gitignore`) | `EXPO_PUBLIC_API_URL` | Địa chỉ backend cho app. Để trống: app tự dùng `http://<IP máy chạy Metro>:4000` |

Sau khi sửa biến `EXPO_PUBLIC_*`, chạy lại `npx expo start -c` để Metro nạp giá trị mới.
Đổi `PORT` của server khác 4000 thì cũng phải đặt `EXPO_PUBLIC_API_URL` tương ứng.

### 7. Kiểm tra mã nguồn

```bash
# App (thư mục gốc)
npm test                    # 18 unit test
npm run typecheck           # kiểm tra kiểu TypeScript
npm run lint                # ESLint
npx expo-doctor             # kiểm tra phiên bản thư viện so với SDK

# Backend (thư mục server/)
npm run typecheck
npm run db:test:create      # tạo database test eventhub_test (một lần)
npm test                    # 24 test e2e
```

### 8. Lệnh hay dùng

| Việc | Lệnh |
|---|---|
| Nạp lại dữ liệu mẫu (xóa dữ liệu hiện có của app) | `cd server && npm run db:seed` |
| Tắt PostgreSQL | `cd server && npm run db:down` |
| Xóa cache Metro | `npx expo start -c` |
| Sửa phiên bản thư viện lệch SDK | `npx expo install --fix` |
| Xem dữ liệu trong database | `cd server && npx prisma studio` |

### 9. Xử lý lỗi thường gặp

| Hiện tượng | Nguyên nhân / cách sửa |
|---|---|
| Expo Go hiện **"Something went wrong"** | Bấm *View error log* để xem chi tiết. Thường là điện thoại không tới được Metro: kiểm tra chung Wi-Fi, firewall (mục 4.1), hoặc dùng `--tunnel` (mục 4.5). |
| Expo Go báo **SDK không tương thích** | Cập nhật Expo Go lên bản hỗ trợ SDK 58. |
| Đăng nhập báo **"Không kết nối được máy chủ"** | Backend chưa chạy, hoặc điện thoại không tới được cổng 4000. Thử `http://<IP-máy-tính>:4000/health` từ trình duyệt điện thoại. |
| `npm run db:up` lỗi **cannot connect to the Docker daemon** | Mở Docker Desktop và chờ nó khởi động xong. |
| `db:deploy` / server lỗi **Can't reach database server** | PostgreSQL chưa chạy (`npm run db:up`), hoặc `DATABASE_URL` sai. |
| **Port 5432 đã được dùng** | Máy đã có PostgreSQL khác. Tắt nó đi, hoặc dùng luôn nó theo mục 5. |
| **Port 4000 / 8081 đã được dùng** | Tắt tiến trình cũ, hoặc đổi `PORT` trong `server/.env` (kèm `EXPO_PUBLIC_API_URL`). Metro sẽ tự hỏi để dùng cổng khác. |
| Không thấy sự kiện / dữ liệu lạ | Chạy lại `npm run db:seed`. Ngày sự kiện mẫu được tính từ lúc seed. |
| Mã OTP ở đâu? | Chưa có dịch vụ gửi email: mã hiện trong thông báo (toast) của app khi `EXPOSE_OTP=true`. |

## 24/24 màn hình Figma

| # | Figma | File |
|---|---|---|
| 1 | Splash Screen | `src/app/index.tsx` |
| 2–4 | Onboarding 1, 2, 3 | `src/app/onboarding.tsx` |
| 5 | Sign in | `src/app/sign-in.tsx` |
| 6 | Sign up | `src/app/sign-up.tsx` |
| 7 | Verification | `src/app/verification.tsx` |
| 8 | Resset Password | `src/app/reset-password.tsx` |
| 9 | Menu White (drawer) | `src/components/layout/Drawer.tsx` |
| 10 | Home | `src/app/(tabs)/index.tsx` |
| 11 | Event Details | `src/app/event/[id].tsx` |
| 12 | Map View | `src/app/(tabs)/map.tsx` |
| 13 | Search – White Bar | `src/app/search.tsx` |
| 14 | Empty Events | `src/app/(tabs)/events.tsx` |
| 15 | See All Events | `src/app/events-all.tsx` |
| 16 | Filter | `src/components/sheets/FilterSheet.tsx` |
| 17 | My Profile | `src/app/(tabs)/profile.tsx` |
| 18–20 | Organizer Profile – About / Event / Review | `src/app/organizer/[id].tsx` |
| 21–22 | Empty Notification / Notification | `src/app/notifications.tsx` |
| 23 | Invite Friend | `src/components/sheets/InviteSheet.tsx` |
| 24 | Share | `src/components/sheets/ShareSheet.tsx` |

**Bổ sung ngoài Figma:** nhắn tin (`messages.tsx`, `chat/[id].tsx`), gọi thoại/video (`call/[id].tsx`),
mua vé (`BookingSheet`), tạo sự kiện (`create-event.tsx`), Đã lưu, Lịch, Liên hệ, Cài đặt (đổi ngôn ngữ), Trợ giúp.

## Nhắn tin & gọi

- Danh sách hội thoại: tìm kiếm, trạng thái hoạt động, tin chưa đọc, xem trước tin cuối.
- Phòng chat: tin nhắn văn bản, **ảnh** (thư viện/chụp), **tệp** (mở bằng ứng dụng khác), **tin nhắn thoại**
  (ghi âm, phát, sóng âm theo tiến độ), trả lời trích dẫn, sao chép/xóa (nhấn giữ), đã gửi/đã xem,
  "đang soạn tin…", vạch chia theo ngày, xem ảnh toàn màn hình.
- Gọi thoại/video: đổ chuông → kết nối → đếm giờ, tắt tiếng, loa ngoài, bật/tắt và đổi camera (camera thật),
  lưu nhật ký cuộc gọi vào khung chat.
- Tin nhắn, ảnh, tệp, ghi âm đi qua server (Socket.IO realtime). Tài khoản mẫu tự trả lời để demo khi chỉ có một người.
- Cuộc gọi: server đã có signaling, app vẫn **mô phỏng** kết nối. Gọi thật cần WebRTC + development build: xem `server/README.md`.

## Cấu trúc thư mục

```
src/
├── app/            # Màn hình (Expo Router — mỗi file là một route)
│   └── (tabs)/     # 4 tab: Khám phá, Sự kiện, Bản đồ, Cá nhân
├── components/
│   ├── ui/         # Nút, ô nhập, toggle, toast, hộp thoại…
│   ├── layout/     # Drawer, TabBar, khung màn xác thực
│   ├── event/      # Thẻ sự kiện
│   ├── sheets/     # Bottom sheet: Filter, Invite, Share, mua vé, chọn ngày
│   ├── profile/    # Header hồ sơ
│   └── chat/       # Bong bóng tin nhắn, ô soạn tin, tin nhắn thoại
├── i18n/           # en.ts (mặc định), vi.ts, Provider, pick() cho nội dung song ngữ
├── store/          # AppStore (tài khoản, sự kiện, vé…), ChatStore (tin nhắn)
├── icons/          # Icon vector từ Figma + bộ icon chat
├── theme/          # Màu, Text Styles, Shadow Styles của Figma; font
├── types/          # Kiểu dữ liệu dùng chung
├── services/       # api.ts (REST + token), socket.ts (Socket.IO)
├── mocks/          # Hằng số dùng chung + dữ liệu mẫu cho unit test
├── constants/      # Danh sách ảnh
└── utils/          # Định dạng ngày/giờ/VNĐ, bộ lọc, validate, layout
plugins/            # Config plugin: tần số quét cao (120Hz) cho bản build Android
server/             # Backend NestJS (xem server/README.md)
docs/BACKEND.md     # Kiến trúc backend
```

## Hiệu năng & 120Hz

- Icon SVG được **parse một lần và cache**; các tab được dựng sẵn (`lazy: false`) và **đóng băng khi ẩn**
  (`freezeOnBlur`); tab đổi ngay khi chạm (`onPressIn`); animation drawer/sheet chạy trên native driver.
- **Expo Go chạy ở chế độ development** (JS chưa tối ưu) nên chậm hơn bản thật. Để đo độ mượt sát thực tế:
  `npx expo start --no-dev --minify`.
- **120Hz:** Expo Go dùng Activity của chính nó, app không thể ép tần số quét. Trên iQOO: *Cài đặt → Màn hình &
  độ sáng → Tần số làm mới màn hình → Cao/Tùy chỉnh → bật 120Hz cho Expo Go*. Với bản build riêng
  (`npx expo run:android` hoặc EAS Build), plugin `plugins/withHighRefreshRate.js` tự yêu cầu tần số quét cao nhất
  màn hình hỗ trợ.

## Font Airbnb Cereal App

Font gốc của thiết kế là **Airbnb Cereal App** (độc quyền, không phân phối công khai). Mặc định app dùng **DM Sans**.
Nếu có file font hợp lệ: chép `AirbnbCereal_W_Lt/Bk/Md/Bd.otf` vào `assets/fonts/`, mở `src/theme/fonts.ts`,
bỏ comment khối `require` và đặt `USE_CEREAL = true`.

## Backend

**NestJS + Prisma + PostgreSQL + Socket.IO** trong [`server/`](server/README.md): xác thực (OTP, JWT + refresh token),
sự kiện (tìm kiếm không dấu, lọc), vé, lưu, theo dõi, mời bạn, đánh giá, thông báo realtime, chat realtime
(đã xem, đang soạn, trực tuyến, tải tệp), signaling cuộc gọi. Danh sách API đầy đủ: [`server/README.md`](server/README.md).
Thanh toán, gửi email OTP, đăng nhập Google/Facebook và gọi WebRTC vẫn **mô phỏng**, xem phần cuối README của server.
