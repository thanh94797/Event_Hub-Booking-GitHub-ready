import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { config } from '../config.js';
import { AuthUser } from './current-user.decorator.js';
import { AppError } from './errors.js';
import { IS_PUBLIC } from './public.decorator.js';

/**
 * Guard toàn cục: yêu cầu header "Authorization: Bearer <access token>".
 * Route có @Public() vẫn đọc token nếu có (để trả isBookmarked, isFollowing…), nhưng không bắt buộc.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    // Socket.IO tự xác thực khi kết nối (ChatGateway.handleConnection)
    if (ctx.getType() !== 'http') return true;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: AuthUser }>();
    const header = req.headers['authorization'] ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      try {
        const p = await this.jwt.verifyAsync<{ sub: string; email: string }>(token, { secret: config.jwtSecret });
        req.user = { id: p.sub, email: p.email };
      } catch {
        if (!isPublic) throw new AppError('errors.unauthorized', HttpStatus.UNAUTHORIZED);
      }
    }
    if (!isPublic && !req.user) throw new AppError('errors.unauthorized', HttpStatus.UNAUTHORIZED);
    return true;
  }
}
