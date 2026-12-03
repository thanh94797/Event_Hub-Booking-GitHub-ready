import { HttpStatus, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

import { AppError } from '../common/errors.js';
import { toMessage } from '../common/mappers.js';
import { config } from '../config.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { CallLogDto, SendMessageDto } from './chat.dto.js';

const L = (en: string, vi: string) => ({ en, vi });
/** Câu trả lời tự động của tài khoản mẫu (khớp bản demo của app). */
export const AUTO_REPLIES = [
  L('Okay, got it 👍', 'Ok bạn, mình hiểu rồi 👍'),
  L('Awesome! See you there.', 'Tuyệt vời! Hẹn gặp bạn nhé.'),
  L('Let me check and get back to you right away.', 'Để mình kiểm tra rồi báo lại bạn ngay.'),
  L('Haha, sounds fun 😄', 'Haha, nghe vui đấy 😄'),
  L('Thanks for messaging me!', 'Cảm ơn bạn đã nhắn tin cho mình!'),
  L('Have you booked your ticket yet? I already did.', 'Bạn đặt vé chưa? Mình đặt rồi nè.'),
];

@Injectable()
export class ChatService implements OnModuleDestroy {
  private readonly log = new Logger('Chat');
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly rt: RealtimeService,
  ) {}

  onModuleDestroy() {
    this.timers.forEach(clearTimeout);
  }

  private later(fn: () => Promise<void>, ms: number) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn().catch((e) => this.log.warn(`auto-reply: ${String(e)}`));
    }, ms);
    this.timers.add(t);
  }

  /** Tài khoản mẫu: "trực tuyến" khi chưa có lastSeenAt. Người thật: đang có kết nối Socket.IO. */
  private online(u: { id: string; isBot: boolean; lastSeenAt: Date | null }) {
    return this.rt.isOnline(u.id) || (u.isBot && !u.lastSeenAt);
  }

  private async member(userId: string, conversationId: string) {
    const m = await this.prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      include: { conversation: { include: { members: { include: { user: true } } } } },
    });
    if (!m) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    return m;
  }

  private visible(userId: string): Prisma.MessageWhereInput {
    return { deletedAt: null, hiddenFor: { none: { userId } } };
  }

  // ---------------------------------------------------------------- Hội thoại
  async conversations(userId: string) {
    const rows = await this.prisma.conversationMember.findMany({
      where: { userId },
      include: { conversation: { include: { members: { include: { user: true } } } } },
      orderBy: { conversation: { lastMessageAt: 'desc' } },
    });
    return Promise.all(rows.map((m) => this.conversationDto(userId, m)));
  }

  private async conversationDto(
    userId: string,
    m: Awaited<ReturnType<typeof this.member>>,
  ) {
    const c = m.conversation;
    const peerM = c.members.find((x) => x.userId !== userId) ?? c.members[0];
    const peer = peerM.user;
    const [last, unread] = await Promise.all([
      this.prisma.message.findFirst({ where: { conversationId: c.id, ...this.visible(userId) }, orderBy: { createdAt: 'desc' } }),
      this.prisma.message.count({
        where: { conversationId: c.id, senderId: { not: userId }, createdAt: { gt: m.lastReadAt }, ...this.visible(userId) },
      }),
    ]);
    const online = this.online(peer);
    return {
      id: c.id,
      peerId: peer.id,
      name: peer.name,
      avatar: peer.avatar,
      online,
      lastSeen: online ? undefined : (peer.lastSeenAt ?? peer.createdAt).toISOString(),
      unread,
      lastMessage: last ? toMessage(last, peerM.lastReadAt, userId) : undefined,
      lastMessageAt: c.lastMessageAt.toISOString(),
    };
  }

  async conversation(userId: string, conversationId: string) {
    return this.conversationDto(userId, await this.member(userId, conversationId));
  }

  /** Mở (hoặc tạo) hội thoại 1-1 với một người. */
  async open(userId: string, peerId: string) {
    if (peerId === userId) throw new AppError('errors.badRequest');
    const peer = await this.prisma.user.findUnique({ where: { id: peerId } });
    if (!peer) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    const existing = await this.prisma.conversation.findFirst({
      where: { AND: [{ members: { some: { userId } } }, { members: { some: { userId: peerId } } }], members: { every: { userId: { in: [userId, peerId] } } } },
    });
    const id =
      existing?.id ??
      (await this.prisma.conversation.create({ data: { members: { create: [{ userId }, { userId: peerId }] } } })).id;
    return this.conversation(userId, id);
  }

  // ---------------------------------------------------------------- Tin nhắn
  async messages(userId: string, conversationId: string, before?: string, limit = 50) {
    const m = await this.member(userId, conversationId);
    const peerReadAt = m.conversation.members.find((x) => x.userId !== userId)?.lastReadAt;
    const rows = await this.prisma.message.findMany({
      where: { conversationId, ...this.visible(userId), createdAt: before ? { lt: new Date(before) } : undefined },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 200),
    });
    return rows.reverse().map((r) => toMessage(r, peerReadAt, userId));
  }

  /** Lưu tin nhắn và phát "message:new" cho mọi thành viên. */
  private async publish(conversationId: string, data: Prisma.MessageUncheckedCreateInput, clientId?: string) {
    const msg = await this.prisma.$transaction(async (tx) => {
      const created = await tx.message.create({ data });
      await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: created.createdAt } });
      // Người gửi coi như đã đọc tới tin của chính mình
      await tx.conversationMember.update({
        where: { conversationId_userId: { conversationId, userId: data.senderId } },
        data: { lastReadAt: created.createdAt },
      });
      return created;
    });
    const members = await this.prisma.conversationMember.findMany({ where: { conversationId } });
    for (const mem of members) {
      const peerReadAt = members.find((x) => x.userId !== mem.userId)?.lastReadAt;
      this.rt.toUser(mem.userId, 'message:new', { ...toMessage(msg, peerReadAt, mem.userId), clientId: mem.userId === data.senderId ? clientId : undefined });
    }
    return msg;
  }

  async send(userId: string, conversationId: string, d: SendMessageDto) {
    const m = await this.member(userId, conversationId);
    if (d.kind === 'text' && !d.text?.trim()) throw new AppError('errors.badRequest');
    if (d.kind !== 'text' && !d.uri) throw new AppError('errors.badRequest');
    let replyFromId: string | undefined;
    if (d.replyToId) {
      const r = await this.prisma.message.findFirst({ where: { id: d.replyToId, conversationId } });
      replyFromId = r?.senderId;
    }
    const msg = await this.publish(
      conversationId,
      {
        conversationId,
        senderId: userId,
        kind: d.kind,
        text: d.text?.trim() || undefined,
        mediaUrl: d.uri,
        fileName: d.fileName,
        fileSize: d.fileSize,
        mimeType: d.mimeType,
        width: d.width,
        height: d.height,
        duration: d.duration,
        replyToId: replyFromId ? d.replyToId : undefined,
        replyFromId,
        replyPreview: replyFromId ? d.replyPreview : undefined,
      },
      d.clientId,
    );
    const peer = m.conversation.members.find((x) => x.userId !== userId)?.user;
    if (peer?.isBot && config.demoAutoReply) this.autoReply(conversationId, peer.id, userId);
    return { ...toMessage(msg, null, userId), clientId: d.clientId };
  }

  /** Nhật ký cuộc gọi (sau khi kết thúc). duration = 0 là cuộc gọi nhỡ. */
  async callLog(userId: string, conversationId: string, d: CallLogDto) {
    await this.member(userId, conversationId);
    const msg = await this.publish(conversationId, {
      conversationId,
      senderId: userId,
      kind: 'call',
      callType: d.callType,
      duration: d.duration,
      missed: d.duration === 0,
    });
    return toMessage(msg, null, userId);
  }

  async markRead(userId: string, conversationId: string) {
    const m = await this.member(userId, conversationId);
    const readAt = new Date();
    await this.prisma.conversationMember.update({ where: { conversationId_userId: { conversationId, userId } }, data: { lastReadAt: readAt } });
    const others = m.conversation.members.filter((x) => x.userId !== userId).map((x) => x.userId);
    this.rt.toUsers(others, 'message:read', { conversationId, readerId: userId, readAt: readAt.toISOString() });
    return { ok: true, readAt: readAt.toISOString() };
  }

  /** Người gửi: thu hồi với mọi người. Người nhận: chỉ ẩn ở phía mình. */
  async remove(userId: string, messageId: string) {
    const msg = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!msg) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    const m = await this.member(userId, msg.conversationId);
    if (msg.senderId === userId) {
      await this.prisma.message.update({ where: { id: messageId }, data: { deletedAt: new Date() } });
      this.rt.toUsers(m.conversation.members.map((x) => x.userId), 'message:deleted', { id: messageId, conversationId: msg.conversationId });
    } else {
      await this.prisma.messageHidden.upsert({
        where: { messageId_userId: { messageId, userId } },
        create: { messageId, userId },
        update: {},
      });
      this.rt.toUser(userId, 'message:deleted', { id: messageId, conversationId: msg.conversationId });
    }
    return { ok: true };
  }

  /** Thành viên khác trong hội thoại (để chuyển tiếp typing / tín hiệu cuộc gọi). */
  async peers(userId: string, conversationId: string) {
    const m = await this.member(userId, conversationId);
    return m.conversation.members.filter((x) => x.userId !== userId).map((x) => x.userId);
  }

  /** Những người có hội thoại chung (để báo trạng thái trực tuyến). */
  async contacts(userId: string) {
    const rows = await this.prisma.conversationMember.findMany({
      where: { conversation: { members: { some: { userId } } }, userId: { not: userId } },
      select: { userId: true },
      distinct: ['userId'],
    });
    return rows.map((r) => r.userId);
  }

  // ---------------------------------------------------------------- Tài khoản mẫu tự trả lời
  private autoReply(conversationId: string, botId: string, userId: string) {
    const { seen, reply } = config.autoReplyDelays;
    this.later(async () => {
      const readAt = new Date();
      await this.prisma.conversationMember.update({ where: { conversationId_userId: { conversationId, userId: botId } }, data: { lastReadAt: readAt } });
      this.rt.toUser(userId, 'message:read', { conversationId, readerId: botId, readAt: readAt.toISOString() });
      this.rt.toUser(userId, 'typing', { conversationId, userId: botId, typing: true });
    }, seen);
    this.later(async () => {
      this.rt.toUser(userId, 'typing', { conversationId, userId: botId, typing: false });
      const text = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
      await this.publish(conversationId, { conversationId, senderId: botId, kind: 'text', text });
    }, reply);
  }
}
