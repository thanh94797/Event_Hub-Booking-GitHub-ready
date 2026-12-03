import { HttpStatus, Injectable } from '@nestjs/common';

import { AppError } from '../common/errors.js';
import { asLText, fold } from '../common/ltext.js';
import { toEvent, toMe, toPublicUser } from '../common/mappers.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifs: NotificationsService,
  ) {}

  private async counts(id: string) {
    const [followers, following] = await Promise.all([
      this.prisma.follow.count({ where: { followeeId: id } }),
      this.prisma.follow.count({ where: { followerId: id } }),
    ]);
    return { followers, following };
  }

  private async get(id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new AppError('errors.notFound', HttpStatus.NOT_FOUND);
    return u;
  }

  async me(id: string) {
    const u = await this.get(id);
    const [counts, followingIds, bookmarkIds] = await Promise.all([
      this.counts(id),
      this.prisma.follow.findMany({ where: { followerId: id }, select: { followeeId: true } }),
      this.prisma.bookmark.findMany({ where: { userId: id }, select: { eventId: true }, orderBy: { createdAt: 'desc' } }),
    ]);
    return {
      ...toMe(u, counts),
      followingIds: followingIds.map((f) => f.followeeId),
      bookmarkIds: bookmarkIds.map((b) => b.eventId),
    };
  }

  async updateMe(id: string, p: { name?: string; about?: string; interests?: string[]; avatar?: string }) {
    await this.prisma.user.update({
      where: { id },
      data: {
        name: p.name?.trim() || undefined,
        about: p.about !== undefined ? p.about.trim() : undefined,
        interests: p.interests,
        avatar: p.avatar,
      },
    });
    return this.me(id);
  }

  /** Hồ sơ công khai (màn Organizer Profile). */
  async profile(id: string, viewerId?: string) {
    const u = await this.get(id);
    const [counts, f] = await Promise.all([
      this.counts(id),
      viewerId ? this.prisma.follow.findUnique({ where: { followerId_followeeId: { followerId: viewerId, followeeId: id } } }) : null,
    ]);
    return toPublicUser(u, counts, { isFollowing: !!f });
  }

  /** Danh sách người dùng khác (bạn bè để mời), người mình theo dõi lên trước. */
  async list(viewerId: string, q = '') {
    const [users, follows, grouped] = await Promise.all([
      this.prisma.user.findMany({ where: { id: { not: viewerId }, verified: true }, orderBy: { name: 'asc' }, take: 200 }),
      this.prisma.follow.findMany({ where: { followerId: viewerId }, select: { followeeId: true } }),
      this.prisma.follow.groupBy({ by: ['followeeId'], _count: { _all: true } }),
    ]);
    const followed = new Set(follows.map((f) => f.followeeId));
    const fc = new Map(grouped.map((g) => [g.followeeId, g._count._all]));
    const needle = fold(q.trim());
    return users
      .filter((u) => !needle || fold(u.name).includes(needle))
      .map((u) => ({
        id: u.id,
        name: u.name,
        avatar: u.avatar,
        followers: u.followersBase + (fc.get(u.id) ?? 0),
        isFollowing: followed.has(u.id),
      }))
      .sort((a, b) => Number(b.isFollowing) - Number(a.isFollowing));
  }

  async follow(viewerId: string, id: string) {
    if (viewerId === id) throw new AppError('errors.badRequest');
    await this.get(id);
    const created = await this.prisma.follow
      .create({ data: { followerId: viewerId, followeeId: id } })
      .then(() => true)
      .catch(() => false); // đã theo dõi rồi
    if (created) await this.notifs.create(id, viewerId, 'follow');
    return this.profile(id, viewerId);
  }

  async unfollow(viewerId: string, id: string) {
    await this.prisma.follow.deleteMany({ where: { followerId: viewerId, followeeId: id } });
    return this.profile(id, viewerId);
  }

  async events(id: string, viewerId?: string) {
    const [events, marks] = await Promise.all([
      this.prisma.event.findMany({ where: { organizerId: id }, include: { organizer: true }, orderBy: { startsAt: 'asc' } }),
      viewerId ? this.prisma.bookmark.findMany({ where: { userId: viewerId }, select: { eventId: true } }) : [],
    ]);
    const set = new Set(marks.map((m) => m.eventId));
    return events.map((e) => toEvent(e, { isBookmarked: set.has(e.id) }));
  }

  /** Đánh giá các sự kiện do người này tổ chức (tab Reviews). */
  async reviews(id: string) {
    const rows = await this.prisma.review.findMany({
      where: { event: { organizerId: id } },
      include: { user: true, event: { select: { id: true, title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      name: r.user.name,
      avatar: r.user.avatar,
      rating: r.rating,
      date: r.createdAt.toISOString(),
      content: asLText(r.content),
      eventId: r.eventId,
      eventTitle: asLText(r.event.title),
    }));
  }
}
