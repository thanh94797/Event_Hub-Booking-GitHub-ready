import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';

import { AppError } from '../common/errors.js';
import { normEmail, otpCode, randomToken, sha256 } from '../common/util.js';
import { config } from '../config.js';
import type { OtpPurpose, User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';

const DEFAULT_ABOUT = {
  vi: 'Mình yêu thích các sự kiện âm nhạc, nghệ thuật và ẩm thực.',
  en: 'I love music, art and food events.',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  // ---------------------------------------------------------------- Token
  private async issueTokens(user: User) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      { secret: config.jwtSecret, expiresIn: config.accessTtlSec },
    );
    const refreshToken = randomToken();
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + config.refreshTtlDays * 86400000),
      },
    });
    return { accessToken, refreshToken, expiresIn: config.accessTtlSec, user: await this.users.me(user.id) };
  }

  async refresh(refreshToken: string) {
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) }, include: { user: true } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) throw new AppError('errors.sessionEnded', HttpStatus.UNAUTHORIZED);
    // Xoay vòng: thu hồi token cũ, cấp token mới
    await this.prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
    return this.issueTokens(row.user);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
    return { ok: true };
  }

  // ---------------------------------------------------------------- OTP
  private async createOtp(email: string, purpose: OtpPurpose) {
    const code = otpCode();
    await this.prisma.otpCode.updateMany({ where: { email, purpose, usedAt: null }, data: { usedAt: new Date() } });
    await this.prisma.otpCode.create({
      data: { email, purpose, codeHash: sha256(code), expiresAt: new Date(Date.now() + config.otpTtlMin * 60000) },
    });
    // Chưa có dịch vụ gửi email: khi EXPOSE_OTP=true trả mã về cho app hiển thị (giống bản demo).
    return config.exposeOtp ? code : undefined;
  }

  private async consumeOtp(email: string, purpose: OtpPurpose, code: string) {
    const otp = await this.prisma.otpCode.findFirst({ where: { email, purpose, usedAt: null }, orderBy: { createdAt: 'desc' } });
    if (!otp || otp.expiresAt < new Date() || otp.attempts >= config.otpMaxAttempts) {
      throw new AppError('errors.sessionExpired', HttpStatus.GONE);
    }
    if (otp.codeHash !== sha256(code)) {
      await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new AppError('errors.wrongOtp');
    }
    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } });
  }

  // ---------------------------------------------------------------- Đăng ký / đăng nhập
  /** Tạo tài khoản chưa xác thực và gửi OTP. Gọi lại khi chưa xác thực sẽ cập nhật thông tin. */
  async register(name: string, rawEmail: string, password: string) {
    const email = normEmail(rawEmail);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing?.verified) throw new AppError('errors.emailUsed', HttpStatus.CONFLICT);
    const passwordHash = await bcrypt.hash(password, 10);
    await this.prisma.user.upsert({
      where: { email },
      create: { email, name: name.trim(), passwordHash, about: DEFAULT_ABOUT, interests: ['Music', 'Concert', 'Art'] },
      update: { name: name.trim(), passwordHash },
    });
    return { email, otp: await this.createOtp(email, 'signup') };
  }

  async resendOtp(rawEmail: string, purpose: OtpPurpose = 'signup') {
    const email = normEmail(rawEmail);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || (purpose === 'signup' && user.verified)) throw new AppError('errors.sessionExpired', HttpStatus.GONE);
    return { email, otp: await this.createOtp(email, purpose) };
  }

  async verifySignup(rawEmail: string, code: string) {
    const email = normEmail(rawEmail);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.verified) throw new AppError('errors.sessionExpired', HttpStatus.GONE);
    await this.consumeOtp(email, 'signup', code);
    const verified = await this.prisma.user.update({ where: { id: user.id }, data: { verified: true } });
    return { ...(await this.issueTokens(verified)), message: 'success.signUp' };
  }

  async login(rawEmail: string, password: string) {
    const email = normEmail(rawEmail);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.verified) throw new AppError('errors.noAccount', HttpStatus.NOT_FOUND);
    if (!user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError('errors.wrongPassword', HttpStatus.UNAUTHORIZED);
    }
    return this.issueTokens(user);
  }

  /**
   * Đăng nhập Google / Facebook (mô phỏng): tạo hoặc dùng lại tài khoản theo nhà cung cấp.
   * Khi tích hợp thật: xác minh `token` với Google/Facebook rồi lấy email từ đó.
   */
  async social(provider: 'google' | 'facebook') {
    const label = provider === 'google' ? 'Google' : 'Facebook';
    const email = `${provider}.user@eventhub.com`;
    const user = await this.prisma.user.upsert({
      where: { email },
      create: { email, name: `${label} User`, provider, verified: true, about: DEFAULT_ABOUT, interests: ['Music', 'Concert'] },
      update: {},
    });
    return { ...(await this.issueTokens(user)), message: 'auth.socialOk', params: { p: label } };
  }

  // ---------------------------------------------------------------- Quên mật khẩu
  async forgotPassword(rawEmail: string) {
    const email = normEmail(rawEmail);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.verified) throw new AppError('errors.resetNotFound', HttpStatus.NOT_FOUND);
    return { email, otp: await this.createOtp(email, 'reset'), message: 'success.resetSent', params: { email } };
  }

  async resetPassword(rawEmail: string, code: string, password: string) {
    const email = normEmail(rawEmail);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppError('errors.resetNotFound', HttpStatus.NOT_FOUND);
    await this.consumeOtp(email, 'reset', code);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10) } }),
      this.prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return { ok: true, message: 'success.passwordChanged' };
  }
}
