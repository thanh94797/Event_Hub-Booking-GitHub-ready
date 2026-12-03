import { createHash, randomBytes, randomInt } from 'node:crypto';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const randomToken = () => randomBytes(32).toString('base64url');
/** Mã OTP 4 chữ số (khớp ô nhập 4 số của màn Verification). */
export const otpCode = () => String(randomInt(1000, 10000));
/** Mã vé hiển thị: T + thời gian + 3 số ngẫu nhiên. */
export const ticketCode = () => `T${Date.now()}${randomInt(100, 1000)}`;
export const normEmail = (e: string) => e.trim().toLowerCase();
