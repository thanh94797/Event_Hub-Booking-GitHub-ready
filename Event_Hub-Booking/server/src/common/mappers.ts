import type { Event, Message, Ticket, User } from '../generated/prisma/client.js';
import { asLText } from './ltext.js';

/** Thông tin người dùng công khai (dùng cho người tổ chức, bạn bè, người gửi…). */
export function toPublicUser(u: User, counts: { followers: number; following: number }, extra: { isFollowing?: boolean } = {}) {
  return {
    id: u.id,
    name: u.name,
    avatar: u.avatar,
    about: asLText(u.about),
    followers: u.followersBase + counts.followers,
    following: u.followingBase + counts.following,
    ...extra,
  };
}

/** Hồ sơ của chính mình (thêm email, sở thích). */
export function toMe(u: User, counts: { followers: number; following: number }) {
  return {
    ...toPublicUser(u, counts),
    email: u.email,
    interests: u.interests,
    provider: u.provider,
  };
}

type EventWithOrg = Event & { organizer?: Pick<User, 'id' | 'name' | 'avatar'> };

/** Sự kiện theo đúng kiểu EventItem của app. */
export function toEvent(e: EventWithOrg, extra: { isBookmarked?: boolean } = {}) {
  return {
    id: e.id,
    title: asLText(e.title),
    description: asLText(e.description),
    category: e.category,
    start: e.startsAt.toISOString(),
    end: e.endsAt.toISOString(),
    venue: asLText(e.venue),
    address: asLText(e.address),
    city: e.city,
    price: e.price,
    thumb: e.thumb,
    cover: e.cover,
    organizerId: e.organizerId,
    organizer: e.organizer ? { id: e.organizer.id, name: e.organizer.name, avatar: e.organizer.avatar } : undefined,
    going: e.going,
    capacity: e.capacity,
    mapX: e.mapX,
    mapY: e.mapY,
    lat: e.lat,
    lng: e.lng,
    createdByUser: e.createdByUser,
    ...extra,
  };
}

/** Vé theo kiểu Ticket của app (id hiển thị = mã vé). */
export function toTicket(t: Ticket & { event?: EventWithOrg; payment?: { provider: string; status: string } | null }) {
  return {
    id: t.id,
    code: t.code,
    eventId: t.eventId,
    quantity: t.quantity,
    unitPrice: t.unitPrice,
    total: t.total,
    status: t.status,
    bookedAt: t.createdAt.toISOString(),
    payment: t.payment ? { provider: t.payment.provider, status: t.payment.status } : undefined,
    event: t.event ? toEvent(t.event) : undefined,
  };
}

/**
 * Tin nhắn theo kiểu Message của app. "from" là id người gửi; app tự đổi thành "me" khi là mình.
 * status: "seen" khi người kia đã đọc tới thời điểm tin nhắn.
 */
export function toMessage(m: Message, peerReadAt?: Date | null, viewerId?: string) {
  const mine = viewerId !== undefined && m.senderId === viewerId;
  return {
    id: m.id,
    conversationId: m.conversationId,
    from: m.senderId,
    kind: m.kind,
    text: m.text === null ? undefined : asLText(m.text),
    uri: m.mediaUrl ?? undefined,
    fileName: m.fileName ?? undefined,
    fileSize: m.fileSize ?? undefined,
    mimeType: m.mimeType ?? undefined,
    width: m.width ?? undefined,
    height: m.height ?? undefined,
    duration: m.duration ?? undefined,
    callType: (m.callType as 'voice' | 'video' | null) ?? undefined,
    missed: m.missed ?? undefined,
    replyTo: m.replyToId ? { id: m.replyToId, from: m.replyFromId ?? '', preview: m.replyPreview ?? '' } : undefined,
    createdAt: m.createdAt.toISOString(),
    status: !mine ? 'seen' : peerReadAt && peerReadAt >= m.createdAt ? 'seen' : 'sent',
  };
}
