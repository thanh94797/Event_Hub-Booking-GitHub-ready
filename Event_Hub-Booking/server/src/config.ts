import 'dotenv/config';

const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);
const bool = (v: string | undefined, d: boolean) => (v === undefined || v === '' ? d : v === 'true' || v === '1');

/** Cấu hình đọc từ biến môi trường (.env). */
export const config = {
  port: num(process.env.PORT, 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  accessTtlSec: num(process.env.JWT_ACCESS_TTL, 900),
  refreshTtlDays: num(process.env.JWT_REFRESH_TTL_DAYS, 30),
  exposeOtp: bool(process.env.EXPOSE_OTP, process.env.NODE_ENV !== 'production'),
  demoAutoReply: bool(process.env.DEMO_AUTOREPLY, true),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/$/, ''),
  /** Thời gian chờ của tài khoản mẫu khi tự trả lời (ms). Test đặt nhỏ để chạy nhanh. */
  autoReplyDelays: { seen: num(process.env.AUTOREPLY_SEEN_MS, 1200), reply: num(process.env.AUTOREPLY_REPLY_MS, 3200) },
  otpTtlMin: 10,
  otpMaxAttempts: 5,
  maxUploadMb: 25,
};
