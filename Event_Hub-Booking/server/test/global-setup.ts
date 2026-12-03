import { execSync } from 'node:child_process';

export const TEST_DB = 'postgresql://eventhub:eventhub@localhost:5432/eventhub_test?schema=public';

/**
 * Chuẩn bị database test riêng (eventhub_test, tạo một lần bằng `npm run db:test:create`):
 * áp migration (không xóa dữ liệu) rồi chạy seed — seed tự làm sạch các bảng của app và nạp lại dữ liệu mẫu.
 */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? TEST_DB;
  if (!/_test\b/.test(new URL(url).pathname)) throw new Error(`Từ chối chạy e2e trên database không phải *_test: ${url}`);
  const env = { ...process.env, DATABASE_URL: url };
  execSync('npx prisma migrate deploy', { env, stdio: 'inherit' });
  execSync('npx prisma db seed', { env, stdio: 'inherit' });
}
