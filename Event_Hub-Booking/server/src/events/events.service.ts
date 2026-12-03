import { HttpStatus, Injectable } from '@nestjs/common';

import { AppError } from '../common/errors.js';
import { fold } from '../common/ltext.js';
import { toEvent } from '../common/mappers.js';
import type { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto, ListEventsQuery, ReviewDto, UpdateEventDto } from './events.dto.js';
import { eventSearchText } from './search-text.js';

/** Ảnh nhỏ mặc định theo danh mục (giống màn tạo sự kiện của app). */
/** Toạ độ trung tâm thành phố (khớp src/constants/geo.ts của app). */
const CITY_CENTER: Record<string, [number, number]> = {
  hanoi: [21.0285, 105.8542],
  hcm: [10.7769, 106.7009],
  danang: [16.0544, 108.2022],
  haiphong: [20.8449, 106.6881],
  cantho: [10.0452, 105.7469],
  hue: [16.4637, 107.5909],
  nhatrang: [12.2388, 109.1967],
};
/** Điểm ngẫu nhiên trong bán kính ~3 km quanh trung tâm thành phố. */
const nearCity = (city?: string) => {
  const [lat, lng] = CITY_CENTER[city ?? ''] ?? CITY_CENTER.hanoi;
  return { lat: lat + (Math.random() - 0.5) * 0.05, lng: lng + (Math.random() - 0.5) * 0.05 };
};

const THUMB: Record<string, string> = { sports: 'evSneakers', music: 'evGuitar', food: 'evCollage', art: 'evLeadership' };


@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifs: NotificationsService,
  ) {}

  private async bookmarkSet(userId?: string) {
    if (!userId) return new Set<string>();
    const rows = await this.prisma.bookmark.findMany({ where: { userId }, select: { eventId: true } });
    return new Set(rows.map((r) => r.eventId));
  }

  async list(q: ListEventsQuery, viewerId?: string) {
    const where: Prisma.EventWhereInput = {};
    const and: Prisma.EventWhereInput[] = [];
    if (q.q?.trim()) for (const w of fold(q.q.trim()).split(/\s+/)) and.push({ searchText: { contains: w } });
    if (q.categories?.length) where.category = { in: q.categories };
    if (q.from || q.to) where.startsAt = { gte: q.from ? new Date(q.from) : undefined, lt: q.to ? new Date(q.to) : undefined };
    if (q.priceMin !== undefined || q.priceMax !== undefined) where.price = { gte: q.priceMin, lte: q.priceMax };
    if (q.city) where.city = q.city;
    if (q.organizerId) where.organizerId = q.organizerId;
    if (q.upcoming) where.endsAt = { gt: new Date() };
    if (and.length) where.AND = and;

    const orderBy: Prisma.EventOrderByWithRelationInput =
      q.sort === 'price' ? { price: 'asc' } : q.sort === 'popular' ? { going: 'desc' } : q.sort === 'newest' ? { createdAt: 'desc' } : { startsAt: 'asc' };

    const [rows, marks] = await Promise.all([
      this.prisma.event.findMany({ where, orderBy, include: { organizer: true }, take: q.limit ?? 200, skip: q.offset ?? 0 }),
      this.bookmarkSet(viewerId),
    ]);
    return rows.map((e) => toEvent(e, { isBookmarked: marks.has(e.id) }));
  }

  async get(id: string, viewerId?: string) {
    const e = await this.prisma.event.findUnique({ where: { id }, include: { organizer: true } });
    if (!e) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    const marks = await this.bookmarkSet(viewerId);
    return toEvent(e, { isBookmarked: marks.has(e.id) });
  }

  async create(userId: string, d: CreateEventDto) {
    const start = new Date(d.start);
    const end = d.end ? new Date(d.end) : new Date(start.getTime() + 3 * 3600000);
    if (end <= start) throw new AppError('errors.badRequest');
    const data = {
      title: d.title.trim(),
      description: d.description?.trim() || { vi: 'Sự kiện do người dùng tạo trên EventHub.', en: 'An event created by an EventHub user.' },
      category: d.category,
      startsAt: start,
      endsAt: end,
      venue: d.venue.trim(),
      address: d.address.trim(),
      city: d.city,
      price: d.price,
      thumb: d.thumb ?? THUMB[d.category],
      cover: d.cover ?? 'concert',
      capacity: d.capacity,
      // Không có toạ độ: ghim ngẫu nhiên trong vùng bản đồ của app (giống bản demo)
      mapX: d.mapX ?? 680 + Math.round(Math.random() * 260),
      mapY: d.mapY ?? 260 + Math.round(Math.random() * 420),
      // Chưa chọn vị trí trên bản đồ: đặt gần trung tâm thành phố (mặc định Hà Nội) để vẫn hiện trên Google Maps
      ...(d.lat !== undefined && d.lng !== undefined ? { lat: d.lat, lng: d.lng } : nearCity(d.city)),
      organizerId: userId,
      createdByUser: true,
    };
    const e = await this.prisma.event.create({ data: { ...data, searchText: eventSearchText(data) }, include: { organizer: true } });
    return toEvent(e, { isBookmarked: false });
  }

  private async own(userId: string, id: string) {
    const e = await this.prisma.event.findUnique({ where: { id } });
    if (!e) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    if (e.organizerId !== userId) throw new AppError('errors.forbidden', HttpStatus.FORBIDDEN);
    return e;
  }

  async update(userId: string, id: string, d: UpdateEventDto) {
    const cur = await this.own(userId, id);
    const data: Prisma.EventUpdateInput = {
      title: d.title?.trim(),
      description: d.description?.trim(),
      category: d.category,
      startsAt: d.start ? new Date(d.start) : undefined,
      endsAt: d.end ? new Date(d.end) : undefined,
      venue: d.venue?.trim(),
      address: d.address?.trim(),
      price: d.price,
      city: d.city,
      thumb: d.thumb,
      cover: d.cover,
      capacity: d.capacity,
    };
    data.searchText = eventSearchText({
      title: d.title ?? cur.title,
      venue: d.venue ?? cur.venue,
      address: d.address ?? cur.address,
      category: d.category ?? cur.category,
    });
    const e = await this.prisma.event.update({ where: { id }, data, include: { organizer: true } });
    if (e.endsAt <= e.startsAt) throw new AppError('errors.badRequest');
    return toEvent(e);
  }

  async remove(userId: string, id: string) {
    await this.own(userId, id);
    const paid = await this.prisma.ticket.count({ where: { eventId: id, status: 'paid' } });
    if (paid > 0) throw new AppError('errors.eventHasTickets', HttpStatus.CONFLICT);
    await this.prisma.event.delete({ where: { id } });
    return { ok: true };
  }

  // ---------------------------------------------------------------- Đã lưu
  async bookmarks(userId: string) {
    const rows = await this.prisma.bookmark.findMany({ where: { userId }, include: { event: { include: { organizer: true } } }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => toEvent(r.event, { isBookmarked: true }));
  }

  async bookmark(userId: string, id: string) {
    const e = await this.prisma.event.findUnique({ where: { id } });
    if (!e) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    const created = await this.prisma.bookmark
      .create({ data: { userId, eventId: id } })
      .then(() => true)
      .catch(() => false);
    if (created) await this.notifs.create(e.organizerId, userId, 'like', id);
    return { eventId: id, bookmarked: true };
  }

  async unbookmark(userId: string, id: string) {
    await this.prisma.bookmark.deleteMany({ where: { userId, eventId: id } });
    return { eventId: id, bookmarked: false };
  }

  // ---------------------------------------------------------------- Mời bạn bè
  async invite(userId: string, id: string, userIds: string[]) {
    await this.get(id);
    const targets = await this.prisma.user.findMany({ where: { id: { in: [...new Set(userIds)].filter((u) => u !== userId) } }, select: { id: true } });
    for (const t of targets) await this.notifs.create(t.id, userId, 'invite', id);
    return { sent: targets.length };
  }

  // ---------------------------------------------------------------- Đánh giá
  /** Chỉ người đã có vé (đã thanh toán) mới được đánh giá; mỗi người một đánh giá/sự kiện (gửi lại = sửa). */
  async review(userId: string, id: string, d: ReviewDto) {
    await this.get(id);
    const has = await this.prisma.ticket.count({ where: { userId, eventId: id, status: 'paid' } });
    if (!has) throw new AppError('errors.reviewNeedsTicket', HttpStatus.FORBIDDEN);
    const r = await this.prisma.review.upsert({
      where: { eventId_userId: { eventId: id, userId } },
      create: { eventId: id, userId, rating: d.rating, content: d.content.trim() },
      update: { rating: d.rating, content: d.content.trim() },
      include: { user: true },
    });
    return { id: r.id, userId, name: r.user.name, avatar: r.user.avatar, rating: r.rating, date: r.createdAt.toISOString(), content: d.content.trim(), eventId: id };
  }
}
