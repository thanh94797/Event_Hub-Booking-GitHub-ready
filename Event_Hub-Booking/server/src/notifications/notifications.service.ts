import { HttpStatus, Injectable } from '@nestjs/common';

import { AppError } from '../common/errors.js';
import { asLText } from '../common/ltext.js';
import type { NotificationKind } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';

const include = { actor: true, event: true } as const;

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rt: RealtimeService,
  ) {}

  private map(n: Awaited<ReturnType<typeof this.find>>[number]) {
    return {
      id: n.id,
      actorId: n.actorId,
      name: n.actor.name,
      avatar: n.actor.avatar,
      kind: n.kind,
      eventId: n.eventId ?? undefined,
      eventTitle: n.event ? asLText(n.event.title) : undefined,
      time: n.createdAt.toISOString(),
      status: n.status ?? undefined,
    };
  }

  private find(userId: string) {
    return this.prisma.notification.findMany({ where: { userId, hidden: false }, include, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  async list(userId: string) {
    return (await this.find(userId)).map((n) => this.map(n));
  }

  /** Tạo thông báo và đẩy realtime tới người nhận. Bỏ qua khi tự tác động lên chính mình. */
  async create(userId: string, actorId: string, kind: NotificationKind, eventId?: string) {
    if (userId === actorId) return null;
    const n = await this.prisma.notification.create({
      data: { userId, actorId, kind, eventId, status: kind === 'invite' ? 'pending' : null },
      include,
    });
    const dto = this.map(n);
    this.rt.toUser(userId, 'notification:new', dto);
    return dto;
  }

  private async own(userId: string, id: string) {
    const n = await this.prisma.notification.findUnique({ where: { id } });
    if (!n || n.userId !== userId) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    return n;
  }

  /** Chấp nhận / từ chối lời mời tham gia sự kiện. */
  async respond(userId: string, id: string, accept: boolean) {
    const n = await this.own(userId, id);
    if (n.kind !== 'invite') throw new AppError('errors.badRequest');
    const updated = await this.prisma.notification.update({
      where: { id },
      data: { status: accept ? 'accepted' : 'rejected' },
      include,
    });
    return this.map(updated);
  }

  async hide(userId: string, id: string) {
    await this.own(userId, id);
    await this.prisma.notification.update({ where: { id }, data: { hidden: true } });
    return { ok: true };
  }

  async clear(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, hidden: false }, data: { hidden: true } });
    return { ok: true };
  }

  /** Khôi phục các thông báo đã xóa (nút "Khôi phục" ở màn thông báo trống). */
  async restore(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, hidden: true }, data: { hidden: false } });
    return this.list(userId);
  }
}
