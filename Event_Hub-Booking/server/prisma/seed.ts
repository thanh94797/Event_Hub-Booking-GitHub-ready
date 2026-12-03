/**
 * Dữ liệu mẫu EventHub — chuyển nguyên từ src/mocks/data.ts của app vào PostgreSQL.
 * Chạy: npm run db:seed (xóa sạch dữ liệu cũ rồi nạp lại). Ngày sự kiện tính tương đối theo thời điểm seed.
 *
 * Tài khoản demo: demo@eventhub.com / eventhub123
 * Mọi tài khoản mẫu khác là "bot" (isBot) và tự trả lời tin nhắn khi DEMO_AUTOREPLY=true.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

import { PrismaClient, type Category } from '../src/generated/prisma/client.js';
import { eventSearchText } from '../src/events/search-text.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const L = (en: string, vi: string) => ({ en, vi });
const day = (offset: number, h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
const ago = (min: number) => new Date(Date.now() - min * 60000);

export const DEMO = { email: 'demo@eventhub.com', password: 'eventhub123' };

const DESC = L(
  'Come and enjoy a vibrant atmosphere with friends and family. The food court with local food trucks is open throughout the event. An outdoor stage, professional sound and lighting, and plenty of exciting gifts are waiting for you.',
  'Hãy đến và tận hưởng không khí sôi động cùng bạn bè, gia đình. Khu ẩm thực với các xe đồ ăn địa phương mở cửa suốt sự kiện. Sân khấu ngoài trời, âm thanh ánh sáng chuyên nghiệp và rất nhiều phần quà hấp dẫn đang chờ bạn.',
);

interface SeedUser {
  id: string;
  name: string;
  avatar: string;
  followers?: number;
  following?: number;
  about?: { en: string; vi: string };
  /** Phút trước; undefined = đang trực tuyến */
  lastSeenMin?: number;
}

const ORGANIZERS: SeedUser[] = [
  {
    id: 'o1',
    name: 'Ashfak Sayem',
    avatar: 'avatarOrganizer',
    following: 120,
    followers: 2450,
    lastSeenMin: 35,
    about: L(
      'We organize international music nights and festivals across Vietnam. Every month we bring top bands to the stage with world-class sound and lighting.',
      'Đơn vị tổ chức các đêm nhạc và lễ hội âm nhạc quốc tế tại Việt Nam. Mỗi tháng chúng tôi mang đến những ban nhạc hàng đầu cùng sân khấu, âm thanh và ánh sáng chuẩn quốc tế.',
    ),
  },
  {
    id: 'o2',
    name: 'David Silbia',
    avatar: 'avatarDavid',
    following: 350,
    followers: 346,
    about: L(
      'Enjoy your favorite dishes with friends and family in a cosy atmosphere. Local food trucks will be serving throughout the event.',
      'Hãy đến và tận hưởng những món ăn yêu thích cùng bạn bè, gia đình trong không gian ấm cúng. Các xe đồ ăn địa phương sẽ phục vụ suốt sự kiện.',
    ),
  },
];

/** Bạn bè (màn Mời bạn bè). "David Silbia" và "Ashfak Sayem" trùng với hai người tổ chức nên dùng chung tài khoản. */
const FRIENDS: SeedUser[] = [
  { id: 'f1', name: 'Alex Lee', avatar: 'u7', followers: 2000 },
  { id: 'f2', name: 'Micheal Ulasi', avatar: 'u8', followers: 56, lastSeenMin: 600 },
  { id: 'f3', name: 'Cristofer', avatar: 'u9', followers: 300, lastSeenMin: 180 },
  { id: 'f6', name: 'Rocks Velkeinjen', avatar: 'u12', followers: 893, lastSeenMin: 90 },
  { id: 'f7', name: 'Roman Kutepov', avatar: 'u13', followers: 225, lastSeenMin: 1440 },
  { id: 'f8', name: 'Cristofer Nolan', avatar: 'u14', followers: 322, lastSeenMin: 300 },
  { id: 'f9', name: 'Zenifero Bolex', avatar: 'u15', followers: 1100 },
  { id: 'f10', name: 'Angelina Zolly', avatar: 'u16', followers: 760, lastSeenMin: 45 },
];

/** Người xuất hiện trong thông báo mẫu. */
const ACTORS: SeedUser[] = [
  { id: 'a-adnan', name: 'Adnan Safi', avatar: 'u2', followers: 120, lastSeenMin: 20 },
  { id: 'a-joan', name: 'Joan Baker', avatar: 'u3', followers: 87, lastSeenMin: 240 },
  { id: 'a-ronald', name: 'Ronald C. Kinch', avatar: 'u4', followers: 64, lastSeenMin: 75 },
  { id: 'a-clara', name: 'Clara Tolson', avatar: 'u5', followers: 410, lastSeenMin: 15 },
  { id: 'a-jennifer', name: 'Jennifer Fritz', avatar: 'u6', followers: 230, lastSeenMin: 500 },
  { id: 'a-eric', name: 'Eric G. Prickett', avatar: 'u1', followers: 51, lastSeenMin: 2000 },
];

interface SeedEvent {
  id: string;
  title: { en: string; vi: string };
  category: Category;
  start: Date;
  end: Date;
  venue: { en: string; vi: string };
  address: { en: string; vi: string };
  city: string;
  price: number;
  thumb: string;
  organizerId: string;
  going: number;
  mapX: number;
  mapY: number;
  /** Toạ độ thật của địa điểm (Google Maps) */
  lat: number;
  lng: number;
}

const EVENTS: SeedEvent[] = [
  { id: 'e1', title: L('International Band Music Concert', 'Đại nhạc hội International Band'), category: 'music', start: day(3, 19), end: day(3, 22, 30), venue: L('National Convention Center', 'Trung tâm Hội nghị Quốc gia'), address: L('Me Tri, Nam Tu Liem, Hanoi', 'Mễ Trì, Nam Từ Liêm, Hà Nội'), city: 'hanoi', price: 1_200_000, thumb: 'evJomalone', organizerId: 'o1', going: 20, mapX: 704, mapY: 344, lat: 21.0062, lng: 105.786 },
  { id: 'e2', title: L("Jo Malone London's Mother's Day Presents", 'Quà tặng Ngày của Mẹ – Jo Malone London'), category: 'art', start: day(4, 17, 30), end: day(4, 20), venue: L('Fine Arts Museum', 'Bảo tàng Mỹ thuật'), address: L('97A Pho Duc Chinh, District 1, HCMC', '97A Phó Đức Chính, Quận 1, TP.HCM'), city: 'hcm', price: 450_000, thumb: 'evJomalone', organizerId: 'o2', going: 34, mapX: 880, mapY: 414, lat: 10.7699, lng: 106.6993 },
  { id: 'e3', title: L('A Virtual Evening of Smooth Jazz', 'Đêm nhạc Jazz lãng mạn'), category: 'music', start: day(5, 20), end: day(5, 22), venue: L('Polygon Musik', 'Polygon Musik'), address: L('Hoan Kiem, Hanoi', 'Hoàn Kiếm, Hà Nội'), city: 'hanoi', price: 300_000, thumb: 'evGuitar', organizerId: 'o2', going: 52, mapX: 760, mapY: 580, lat: 21.0287, lng: 105.8524 },
  { id: 'e4', title: L("Women's Leadership Conference 2026", 'Hội nghị Phụ nữ Lãnh đạo 2026'), category: 'art', start: day(7, 8, 30), end: day(7, 17), venue: L('GEM Center', 'GEM Center'), address: L('8 Nguyen Binh Khiem, District 1, HCMC', '8 Nguyễn Bỉnh Khiêm, Quận 1, TP.HCM'), city: 'hcm', price: 800_000, thumb: 'evLeadership', organizerId: 'o2', going: 120, mapX: 668, mapY: 660, lat: 10.7875, lng: 106.7055 },
  { id: 'e5', title: L('International Kids Safe Parents Night Out', 'Đêm hội gia đình – Vui chơi an toàn cho bé'), category: 'food', start: day(9, 17), end: day(9, 21), venue: L('Thong Nhat Park', 'Công viên Thống Nhất'), address: L('Hai Ba Trung, Hanoi', 'Hai Bà Trưng, Hà Nội'), city: 'hanoi', price: 150_000, thumb: 'evKids', organizerId: 'o1', going: 18, mapX: 848, mapY: 270, lat: 21.0158, lng: 105.8434 },
  { id: 'e6', title: L('Collectivity Plays the Music of Jimi', 'Collectivity – Tri ân Jimi Hendrix'), category: 'music', start: day(12, 21), end: day(12, 23, 30), venue: L('Hard Rock Cafe', 'Hard Rock Cafe'), address: L('District 1, HCMC', 'Quận 1, TP.HCM'), city: 'hcm', price: 350_000, thumb: 'evSneakers', organizerId: 'o1', going: 64, mapX: 930, mapY: 540, lat: 10.779, lng: 106.702 },
  { id: 'e7', title: L('International Gala Music Festival', 'Lễ hội Âm nhạc Gala Quốc tế'), category: 'music', start: day(15, 16), end: day(15, 23), venue: L('Nguyen Hue Walking Street', 'Phố đi bộ Nguyễn Huệ'), address: L('District 1, HCMC', 'Quận 1, TP.HCM'), city: 'hcm', price: 1_500_000, thumb: 'evJazzband', organizerId: 'o1', going: 300, mapX: 640, mapY: 470, lat: 10.774, lng: 106.7038 },
  { id: 'e8', title: L('Night Match: Hanoi FC vs CAHN', 'Trận cầu đêm: Hà Nội FC vs Công an HN'), category: 'sports', start: day(1, 19, 15), end: day(1, 21, 30), venue: L('Hang Day Stadium', 'Sân vận động Hàng Đẫy'), address: L('Dong Da, Hanoi', 'Đống Đa, Hà Nội'), city: 'hanoi', price: 200_000, thumb: 'evSneakers', organizerId: 'o1', going: 210, mapX: 746, mapY: 493, lat: 21.0297, lng: 105.827 },
  { id: 'e9', title: L('Street Food & Music Fair', 'Lễ hội Ẩm thực đường phố & Âm nhạc'), category: 'food', start: day(2, 16), end: day(2, 22), venue: L('Ho Thi Ky Food Street', 'Phố ẩm thực Hồ Thị Kỷ'), address: L('District 10, HCMC', 'Quận 10, TP.HCM'), city: 'hcm', price: 50_000, thumb: 'evCollage', organizerId: 'o2', going: 80, mapX: 900, mapY: 700, lat: 10.7646, lng: 106.68 },
  { id: 'e10', title: L('Contemporary Art Exhibition', 'Triển lãm Nghệ thuật Đương đại'), category: 'art', start: day(-10, 9), end: day(-10, 18), venue: L('Heritage Space', 'Heritage Space'), address: L('Dong Da, Hanoi', 'Đống Đa, Hà Nội'), city: 'hanoi', price: 100_000, thumb: 'evLeadership', organizerId: 'o2', going: 45, mapX: 800, mapY: 230, lat: 21.0181, lng: 105.8155 },
];

const REVIEWS = [
  { userId: 'f6', rating: 4, daysAgo: 3, content: L('A very professional event with amazing sound and lighting. I will definitely come back next time!', 'Sự kiện tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Nhất định sẽ quay lại lần sau!') },
  { userId: 'f10', rating: 5, daysAgo: 6, content: L('Quick check-in, friendly staff and a great variety of food. Totally worth it.', 'Check-in nhanh, nhân viên thân thiện, khu ẩm thực đa dạng. Rất đáng tiền.') },
  { userId: 'f9', rating: 4, daysAgo: 12, content: L('Great vibe, just a bit crowded when leaving. Very satisfied overall.', 'Không khí sôi động, chỉ hơi đông lúc ra về. Nhìn chung rất hài lòng.') },
];

async function main() {
  // Xóa theo thứ tự phụ thuộc (bảng con trước)
  await prisma.$transaction([
    prisma.messageHidden.deleteMany(),
    prisma.message.deleteMany(),
    prisma.conversationMember.deleteMany(),
    prisma.conversation.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.review.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.ticket.deleteMany(),
    prisma.bookmark.deleteMany(),
    prisma.follow.deleteMany(),
    prisma.event.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.otpCode.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // ---------------- Người dùng
  await prisma.user.create({
    data: {
      id: 'demo',
      email: DEMO.email,
      passwordHash: await bcrypt.hash(DEMO.password, 10),
      name: 'Ashfak Sayem',
      avatar: 'avatarDavid',
      verified: true,
      about: L(
        'I love live music, enjoy exploring street food and am always up for weekend concerts with friends.',
        'Mình mê âm nhạc sống, thích khám phá ẩm thực đường phố và luôn sẵn sàng cho những buổi hòa nhạc cuối tuần cùng bạn bè.',
      ),
      interests: ['Games Online', 'Concert', 'Music', 'Art', 'Movie', 'Others'],
      followersBase: 346,
      followingBase: 350,
    },
  });
  const botAbout = L('EventHub member who loves live events.', 'Thành viên EventHub yêu thích các sự kiện.');
  for (const u of [...ORGANIZERS, ...FRIENDS, ...ACTORS]) {
    await prisma.user.create({
      data: {
        id: u.id,
        email: `${u.id}@seed.eventhub.vn`,
        name: u.name,
        avatar: u.avatar,
        verified: true,
        isBot: true,
        about: u.about ?? botAbout,
        interests: ['Music', 'Concert'],
        followersBase: u.followers ?? 0,
        followingBase: u.following ?? 0,
        lastSeenAt: u.lastSeenMin === undefined ? null : ago(u.lastSeenMin),
      },
    });
  }

  // ---------------- Sự kiện
  for (const e of EVENTS) {
    await prisma.event.create({
      data: {
        id: e.id,
        title: e.title,
        description: DESC,
        category: e.category,
        startsAt: e.start,
        endsAt: e.end,
        venue: e.venue,
        address: e.address,
        city: e.city,
        price: e.price,
        thumb: e.thumb,
        cover: 'concert',
        organizerId: e.organizerId,
        going: e.going,
        mapX: e.mapX,
        mapY: e.mapY,
        lat: e.lat,
        lng: e.lng,
        searchText: eventSearchText(e),
      },
    });
  }

  // ---------------- Đánh giá: sự kiện đã qua của o2 (e10) và một sự kiện của o1 (e5)
  for (const eventId of ['e10', 'e5']) {
    for (const r of REVIEWS) {
      await prisma.review.create({ data: { eventId, userId: r.userId, rating: r.rating, content: r.content, createdAt: ago(r.daysAgo * 1440) } });
    }
  }

  // ---------------- Thông báo của tài khoản demo
  const notifs = [
    { actorId: 'o2', kind: 'invite', eventId: 'e2', min: 0 },
    { actorId: 'a-adnan', kind: 'follow', min: 5 },
    { actorId: 'a-joan', kind: 'invite', eventId: 'e3', min: 20 },
    { actorId: 'a-ronald', kind: 'like', min: 60 },
    { actorId: 'a-clara', kind: 'join', eventId: 'e7', min: 540 },
    { actorId: 'a-jennifer', kind: 'invite', eventId: 'e5', min: 1500 },
    { actorId: 'a-eric', kind: 'follow', min: 2900 },
  ] as const;
  for (const n of notifs) {
    await prisma.notification.create({
      data: {
        userId: 'demo',
        actorId: n.actorId,
        kind: n.kind,
        eventId: 'eventId' in n ? n.eventId : undefined,
        status: n.kind === 'invite' ? 'pending' : null,
        createdAt: ago(n.min),
      },
    });
  }

  // ---------------- Tin nhắn
  const conv = async (id: string, peerId: string, demoReadMin: number | null) => {
    await prisma.conversation.create({
      data: {
        id,
        members: {
          create: [
            { userId: 'demo', lastReadAt: demoReadMin === null ? new Date() : ago(demoReadMin) },
            { userId: peerId, lastReadAt: new Date() },
          ],
        },
      },
    });
  };
  await conv('c-o2', 'o2', 9); // 2 tin chưa đọc
  await conv('c-f1', 'f1', 30); // 1 tin chưa đọc
  await conv('c-o1', 'o1', null);
  await conv('c-f3', 'f3', null);
  await conv('c-f9', 'f9', null);

  type M = { id: string; c: string; from: string; text?: { en: string; vi: string }; min: number; call?: { type: string; duration: number } };
  const msgs: M[] = [
    { id: 'm1', c: 'c-o2', from: 'o2', text: L("Hi! Thanks for your interest in the Mother's Day event 🎁", 'Chào bạn! Cảm ơn bạn đã quan tâm đến sự kiện Ngày của Mẹ 🎁'), min: 70 },
    { id: 'm2', c: 'c-o2', from: 'demo', text: L('Hello! Is there parking at the event?', 'Dạ chào anh, sự kiện có chỗ gửi xe không ạ?'), min: 65 },
    { id: 'm3', c: 'c-o2', from: 'o2', text: L("Yes, there's a parking lot right at the museum gate, free for ticket holders.", 'Có nhé, bãi xe ngay cổng bảo tàng, miễn phí cho khách có vé.'), min: 60 },
    { id: 'm3b', c: 'c-o2', from: 'o2', min: 40, call: { type: 'voice', duration: 94 } },
    { id: 'm4', c: 'c-o2', from: 'o2', text: L('Remember to bring your ticket code for a faster check-in.', 'Bạn nhớ mang mã vé để check-in nhanh hơn nha.'), min: 8 },
    { id: 'm5', c: 'c-o2', from: 'o2', text: L('See you at the event!', 'Hẹn gặp bạn tại sự kiện!'), min: 7 },
    { id: 'm6', c: 'c-f1', from: 'f1', text: L('Going to the International Band concert on Saturday night? 🎸', 'Tối thứ 7 đi concert International Band không? 🎸'), min: 25 },
    { id: 'm7', c: 'c-o1', from: 'demo', text: L('Are there any VIP tickets left?', 'Cho mình hỏi vé VIP còn không ạ?'), min: 300 },
    { id: 'm8', c: 'c-o1', from: 'o1', text: L('There are 12 VIP tickets left, book soon!', 'Vé VIP còn 12 vé, bạn đặt sớm nhé!'), min: 290 },
    { id: 'm9', c: 'c-f3', from: 'f3', text: L("Thanks for the invite, I'll be there 🎉", 'Cảm ơn lời mời nha, mình sẽ đến 🎉'), min: 1500 },
    { id: 'm10', c: 'c-f9', from: 'demo', text: L('Sending you photos from the last event', 'Gửi bạn ảnh sự kiện hôm trước nè'), min: 3000 },
  ];
  for (const m of msgs) {
    await prisma.message.create({
      data: {
        id: m.id,
        conversationId: m.c,
        senderId: m.from,
        kind: m.call ? 'call' : 'text',
        text: m.text,
        callType: m.call?.type,
        duration: m.call?.duration,
        missed: m.call ? m.call.duration === 0 : undefined,
        createdAt: ago(m.min),
      },
    });
  }
  for (const c of ['c-o2', 'c-f1', 'c-o1', 'c-f3', 'c-f9']) {
    const last = await prisma.message.findFirst({ where: { conversationId: c }, orderBy: { createdAt: 'desc' } });
    if (last) await prisma.conversation.update({ where: { id: c }, data: { lastMessageAt: last.createdAt } });
  }

  const counts = { users: await prisma.user.count(), events: await prisma.event.count(), messages: await prisma.message.count() };
  console.log(`Seed xong: ${counts.users} người dùng, ${counts.events} sự kiện, ${counts.messages} tin nhắn. Demo: ${DEMO.email} / ${DEMO.password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
