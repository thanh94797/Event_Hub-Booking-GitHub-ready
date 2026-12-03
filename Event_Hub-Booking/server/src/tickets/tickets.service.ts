import { HttpStatus, Injectable } from '@nestjs/common';

import { AppError } from '../common/errors.js';
import { toTicket } from '../common/mappers.js';
import { ticketCode } from '../common/util.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentsService } from './payments.service.js';

const include = { event: { include: { organizer: true } }, payment: true } as const;

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly notifs: NotificationsService,
  ) {}

  async mine(userId: string) {
    const rows = await this.prisma.ticket.findMany({ where: { userId, status: 'paid' }, include, orderBy: { createdAt: 'desc' } });
    return rows.map(toTicket);
  }

  async get(userId: string, id: string) {
    const t = await this.prisma.ticket.findUnique({ where: { id }, include });
    if (!t || t.userId !== userId) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    return toTicket(t);
  }

  /** Đặt vé: giữ chỗ (kiểm tra sức chứa trong transaction) → thanh toán → xác nhận. */
  async book(userId: string, eventId: string, quantity: number, provider = 'mock') {
    const ticket = await this.prisma.$transaction(async (tx) => {
      const e = await tx.event.findUnique({ where: { id: eventId } });
      if (!e) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
      if (e.endsAt < new Date()) throw new AppError('errors.eventEnded', HttpStatus.CONFLICT);
      if (e.capacity !== null) {
        const sold = await tx.ticket.aggregate({ where: { eventId, status: { in: ['paid', 'pending'] } }, _sum: { quantity: true } });
        if ((sold._sum.quantity ?? 0) + quantity > e.capacity) throw new AppError('errors.soldOut', HttpStatus.CONFLICT);
      }
      const total = e.price * quantity;
      return tx.ticket.create({
        data: {
          code: ticketCode(),
          eventId,
          userId,
          quantity,
          unitPrice: e.price,
          total,
          payment: { create: { provider, amount: total } },
        },
        include: { event: true },
      });
    });

    const charge = await this.payments.charge(provider, ticket.total);
    if (!charge.ok) {
      await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'cancelled', cancelledAt: new Date(), payment: { update: { status: 'failed' } } },
      });
      throw new AppError('errors.paymentFailed', HttpStatus.PAYMENT_REQUIRED);
    }
    return this.markPaid(ticket.id, charge.providerTxnId);
  }

  /** Xác nhận đã thanh toán (gọi trực tiếp với mock, hoặc từ webhook cổng thanh toán). */
  async markPaid(ticketId: string, providerTxnId?: string) {
    const t = await this.prisma.$transaction(async (tx) => {
      const cur = await tx.ticket.findUniqueOrThrow({ where: { id: ticketId } });
      if (cur.status === 'paid') return cur;
      const updated = await tx.ticket.update({
        where: { id: ticketId },
        data: { status: 'paid', payment: { update: { status: 'succeeded', providerTxnId } } },
      });
      await tx.event.update({ where: { id: cur.eventId }, data: { going: { increment: cur.quantity } } });
      return updated;
    });
    const full = await this.prisma.ticket.findUniqueOrThrow({ where: { id: t.id }, include });
    await this.notifs.create(full.event.organizerId, full.userId, 'join', full.eventId);
    return toTicket(full);
  }

  async cancel(userId: string, id: string) {
    const t = await this.prisma.ticket.findUnique({ where: { id }, include: { event: true, payment: true } });
    if (!t || t.userId !== userId) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    if (t.status === 'cancelled') return { ok: true };
    if (t.event.endsAt < new Date()) throw new AppError('errors.eventEnded', HttpStatus.CONFLICT);
    const wasPaid = t.status === 'paid';
    if (wasPaid && t.payment) await this.payments.refund(t.payment.provider, t.payment.providerTxnId, t.total);
    await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id },
        data: { status: 'cancelled', cancelledAt: new Date(), payment: t.payment ? { update: { status: wasPaid ? 'refunded' : 'failed' } } : undefined },
      }),
      ...(wasPaid ? [this.prisma.event.update({ where: { id: t.eventId }, data: { going: { decrement: t.quantity } } })] : []),
    ]);
    return { ok: true };
  }
}
