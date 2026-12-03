import {
  AppNotification,
  City,
  Conversation,
  EventItem,
  Filter,
  Friend,
  LocalizedText,
  Message,
  Organizer,
  Review,
  User,
} from '../types/models';

/**
 * Hằng số dùng chung (thành phố, sở thích, khoảng giá, liên hệ) và dữ liệu mẫu.
 * Dữ liệu thật do server cung cấp (server/prisma/seed.ts nạp cùng bộ dữ liệu này vào PostgreSQL);
 * phần dữ liệu mẫu ở đây còn dùng cho unit test.
 * Mọi nội dung hiển thị đều song ngữ { vi, en } và đổi theo ngôn ngữ đang chọn.
 */
const L = (en: string, vi: string): LocalizedText => ({ en, vi });

/** Tài khoản demo trên server (mật khẩu: eventhub123). */
export const DEMO_USER: User = {
  id: 'demo',
  name: 'Ashfak Sayem',
  email: 'demo@eventhub.com',
  avatar: 'avatarDavid',
  about: L(
    'I love live music, enjoy exploring street food and am always up for weekend concerts with friends.',
    'Mình mê âm nhạc sống, thích khám phá ẩm thực đường phố và luôn sẵn sàng cho những buổi hòa nhạc cuối tuần cùng bạn bè.',
  ),
  interests: ['Games Online', 'Concert', 'Music', 'Art', 'Movie', 'Others'],
  following: 350,
  followers: 346,
};

/** Khóa sở thích (dịch qua i18n.interests) */
export const ALL_INTERESTS = [
  'Games Online', 'Concert', 'Music', 'Art', 'Movie', 'Others',
  'Sports', 'Food', 'Travel', 'Technology', 'Fashion', 'Photography',
];

/** Khoảng giá bộ lọc (VNĐ) */
export const PRICE_MAX = 2_000_000;
export const PRICE_STEP = 50_000;

export const CITIES: City[] = [
  { id: 'hanoi', name: L('Hanoi', 'Hà Nội') },
  { id: 'hcm', name: L('Ho Chi Minh City', 'TP. Hồ Chí Minh') },
  { id: 'danang', name: L('Da Nang', 'Đà Nẵng') },
  { id: 'haiphong', name: L('Hai Phong', 'Hải Phòng') },
  { id: 'cantho', name: L('Can Tho', 'Cần Thơ') },
  { id: 'hue', name: L('Hue', 'Huế') },
  { id: 'nhatrang', name: L('Nha Trang', 'Nha Trang') },
];
export const cityById = (id: string) => CITIES.find((c) => c.id === id) ?? CITIES[0];

export const DEFAULT_FILTER: Filter = {
  categories: [],
  date: 'any',
  location: 'hanoi',
  priceMin: 0,
  priceMax: PRICE_MAX,
};

export const organizers: Organizer[] = [
  {
    id: 'o1',
    name: 'Ashfak Sayem',
    avatar: 'avatarOrganizer',
    following: 120,
    followers: 2450,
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

const day = (offset: number, h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString();
};

const DESC = L(
  'Come and enjoy a vibrant atmosphere with friends and family. The food court with local food trucks is open throughout the event. An outdoor stage, professional sound and lighting, and plenty of exciting gifts are waiting for you.',
  'Hãy đến và tận hưởng không khí sôi động cùng bạn bè, gia đình. Khu ẩm thực với các xe đồ ăn địa phương mở cửa suốt sự kiện. Sân khấu ngoài trời, âm thanh ánh sáng chuyên nghiệp và rất nhiều phần quà hấp dẫn đang chờ bạn.',
);

export const seedEvents: EventItem[] = [
  {
    id: 'e1', title: L('International Band Music Concert', 'Đại nhạc hội International Band'), description: DESC, category: 'music',
    start: day(3, 19), end: day(3, 22, 30),
    venue: L('National Convention Center', 'Trung tâm Hội nghị Quốc gia'), address: L('Me Tri, Nam Tu Liem, Hanoi', 'Mễ Trì, Nam Từ Liêm, Hà Nội'),
    price: 1_200_000, thumb: 'evJomalone', cover: 'concert', organizerId: 'o1', going: 20, mapX: 704, mapY: 344,
  },
  {
    id: 'e2', title: L("Jo Malone London's Mother's Day Presents", 'Quà tặng Ngày của Mẹ – Jo Malone London'), description: DESC, category: 'art',
    start: day(4, 17, 30), end: day(4, 20),
    venue: L('Fine Arts Museum', 'Bảo tàng Mỹ thuật'), address: L('97A Pho Duc Chinh, District 1, HCMC', '97A Phó Đức Chính, Quận 1, TP.HCM'),
    price: 450_000, thumb: 'evJomalone', cover: 'concert', organizerId: 'o2', going: 34, mapX: 880, mapY: 414,
  },
  {
    id: 'e3', title: L('A Virtual Evening of Smooth Jazz', 'Đêm nhạc Jazz lãng mạn'), description: DESC, category: 'music',
    start: day(5, 20), end: day(5, 22),
    venue: L('Polygon Musik', 'Polygon Musik'), address: L('Hoan Kiem, Hanoi', 'Hoàn Kiếm, Hà Nội'),
    price: 300_000, thumb: 'evGuitar', cover: 'concert', organizerId: 'o2', going: 52, mapX: 760, mapY: 580,
  },
  {
    id: 'e4', title: L("Women's Leadership Conference 2026", 'Hội nghị Phụ nữ Lãnh đạo 2026'), description: DESC, category: 'art',
    start: day(7, 8, 30), end: day(7, 17),
    venue: L('GEM Center', 'GEM Center'), address: L('8 Nguyen Binh Khiem, District 1, HCMC', '8 Nguyễn Bỉnh Khiêm, Quận 1, TP.HCM'),
    price: 800_000, thumb: 'evLeadership', cover: 'concert', organizerId: 'o2', going: 120, mapX: 668, mapY: 660,
  },
  {
    id: 'e5', title: L('International Kids Safe Parents Night Out', 'Đêm hội gia đình – Vui chơi an toàn cho bé'), description: DESC, category: 'food',
    start: day(9, 17), end: day(9, 21),
    venue: L('Thong Nhat Park', 'Công viên Thống Nhất'), address: L('Hai Ba Trung, Hanoi', 'Hai Bà Trưng, Hà Nội'),
    price: 150_000, thumb: 'evKids', cover: 'concert', organizerId: 'o1', going: 18, mapX: 848, mapY: 270,
  },
  {
    id: 'e6', title: L('Collectivity Plays the Music of Jimi', 'Collectivity – Tri ân Jimi Hendrix'), description: DESC, category: 'music',
    start: day(12, 21), end: day(12, 23, 30),
    venue: L('Hard Rock Cafe', 'Hard Rock Cafe'), address: L('District 1, HCMC', 'Quận 1, TP.HCM'),
    price: 350_000, thumb: 'evSneakers', cover: 'concert', organizerId: 'o1', going: 64, mapX: 930, mapY: 540,
  },
  {
    id: 'e7', title: L('International Gala Music Festival', 'Lễ hội Âm nhạc Gala Quốc tế'), description: DESC, category: 'music',
    start: day(15, 16), end: day(15, 23),
    venue: L('Nguyen Hue Walking Street', 'Phố đi bộ Nguyễn Huệ'), address: L('District 1, HCMC', 'Quận 1, TP.HCM'),
    price: 1_500_000, thumb: 'evJazzband', cover: 'concert', organizerId: 'o1', going: 300, mapX: 640, mapY: 470,
  },
  {
    id: 'e8', title: L('Night Match: Hanoi FC vs CAHN', 'Trận cầu đêm: Hà Nội FC vs Công an HN'), description: DESC, category: 'sports',
    start: day(1, 19, 15), end: day(1, 21, 30),
    venue: L('Hang Day Stadium', 'Sân vận động Hàng Đẫy'), address: L('Dong Da, Hanoi', 'Đống Đa, Hà Nội'),
    price: 200_000, thumb: 'evSneakers', cover: 'concert', organizerId: 'o1', going: 210, mapX: 746, mapY: 493,
  },
  {
    id: 'e9', title: L('Street Food & Music Fair', 'Lễ hội Ẩm thực đường phố & Âm nhạc'), description: DESC, category: 'food',
    start: day(2, 16), end: day(2, 22),
    venue: L('Ho Thi Ky Food Street', 'Phố ẩm thực Hồ Thị Kỷ'), address: L('District 10, HCMC', 'Quận 10, TP.HCM'),
    price: 50_000, thumb: 'evCollage', cover: 'concert', organizerId: 'o2', going: 80, mapX: 900, mapY: 700,
  },
  {
    id: 'e10', title: L('Contemporary Art Exhibition', 'Triển lãm Nghệ thuật Đương đại'), description: DESC, category: 'art',
    start: day(-10, 9), end: day(-10, 18),
    venue: L('Heritage Space', 'Heritage Space'), address: L('Dong Da, Hanoi', 'Đống Đa, Hà Nội'),
    price: 100_000, thumb: 'evLeadership', cover: 'concert', organizerId: 'o2', going: 45, mapX: 800, mapY: 230,
  },
];

const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();

export const reviews: Review[] = [
  {
    id: 'r1', name: 'Rocks Velkeinjen', avatar: 'avatarReviewer', rating: 4, date: ago(60 * 24 * 3),
    content: L('A very professional event with amazing sound and lighting. I will definitely come back next time!', 'Sự kiện tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Nhất định sẽ quay lại lần sau!'),
  },
  {
    id: 'r2', name: 'Angelina Zolly', avatar: 'avatarReviewer', rating: 5, date: ago(60 * 24 * 6),
    content: L('Quick check-in, friendly staff and a great variety of food. Totally worth it.', 'Check-in nhanh, nhân viên thân thiện, khu ẩm thực đa dạng. Rất đáng tiền.'),
  },
  {
    id: 'r3', name: 'Zenifero Bolex', avatar: 'avatarReviewer', rating: 4, date: ago(60 * 24 * 12),
    content: L('Great vibe, just a bit crowded when leaving. Very satisfied overall.', 'Không khí sôi động, chỉ hơi đông lúc ra về. Nhìn chung rất hài lòng.'),
  },
];

export const seedNotifications: AppNotification[] = [
  { id: 'n1', name: 'David Silbia', avatar: 'u1', kind: 'invite', eventTitle: L("Jo Malone London's Mother's Day", 'Quà tặng Ngày của Mẹ'), time: ago(0), status: 'pending' },
  { id: 'n2', name: 'Adnan Safi', avatar: 'u2', kind: 'follow', time: ago(5) },
  { id: 'n3', name: 'Joan Baker', avatar: 'u3', kind: 'invite', eventTitle: L('A Virtual Evening of Smooth Jazz', 'Đêm nhạc Jazz lãng mạn'), time: ago(20), status: 'pending' },
  { id: 'n4', name: 'Ronald C. Kinch', avatar: 'u4', kind: 'like', time: ago(60) },
  { id: 'n5', name: 'Clara Tolson', avatar: 'u5', kind: 'join', eventTitle: L('Gala Music Festival', 'Lễ hội Âm nhạc Gala'), time: ago(540) },
  { id: 'n6', name: 'Jennifer Fritz', avatar: 'u6', kind: 'invite', eventTitle: L('International Kids Safe', 'Đêm hội gia đình'), time: ago(1500), status: 'pending' },
  { id: 'n7', name: 'Eric G. Prickett', avatar: 'u3', kind: 'follow', time: ago(2900) },
];

export const friends: Friend[] = [
  { id: 'f1', name: 'Alex Lee', avatar: 'u7', followers: 2000 },
  { id: 'f2', name: 'Micheal Ulasi', avatar: 'u8', followers: 56 },
  { id: 'f3', name: 'Cristofer', avatar: 'u9', followers: 300 },
  { id: 'f4', name: 'David Silbia', avatar: 'u10', followers: 5000 },
  { id: 'f5', name: 'Ashfak Sayem', avatar: 'u11', followers: 402 },
  { id: 'f6', name: 'Rocks Velkeinjen', avatar: 'u12', followers: 893 },
  { id: 'f7', name: 'Roman Kutepov', avatar: 'u13', followers: 225 },
  { id: 'f8', name: 'Cristofer Nolan', avatar: 'u14', followers: 322 },
  { id: 'f9', name: 'Zenifero Bolex', avatar: 'u15', followers: 1100 },
  { id: 'f10', name: 'Angelina Zolly', avatar: 'u16', followers: 760 },
];

/** Thông tin liên hệ (màn Contact Us) */
export const CONTACT = {
  email: 'support@eventhub.vn',
  phone: '1900 6868',
  address: L('Bitexco Tower, District 1', 'Tòa nhà Bitexco, Quận 1'),
  city: L('Ho Chi Minh City', 'TP. Hồ Chí Minh'),
};

// ---------------------------------------------------------------- Chat
export const seedConversations: Conversation[] = [
  { id: 'c-o2', name: 'David Silbia', avatar: 'avatarDavid', online: true, unread: 2 },
  { id: 'c-f1', name: 'Alex Lee', avatar: 'u7', online: true, unread: 1 },
  { id: 'c-o1', name: 'Ashfak Sayem', avatar: 'avatarOrganizer', online: false, lastSeen: ago(35), unread: 0 },
  { id: 'c-f3', name: 'Cristofer', avatar: 'u9', online: false, lastSeen: ago(180), unread: 0 },
  { id: 'c-f9', name: 'Zenifero Bolex', avatar: 'u15', online: true, unread: 0 },
];

const msg = (id: string, conversationId: string, from: string, text: LocalizedText, min: number): Message => ({
  id, conversationId, from, kind: 'text', text, createdAt: ago(min), status: 'seen',
});

export const seedMessages: Message[] = [
  msg('m1', 'c-o2', 'o2', L("Hi! Thanks for your interest in the Mother's Day event 🎁", 'Chào bạn! Cảm ơn bạn đã quan tâm đến sự kiện Ngày của Mẹ 🎁'), 70),
  msg('m2', 'c-o2', 'me', L('Hello! Is there parking at the event?', 'Dạ chào anh, sự kiện có chỗ gửi xe không ạ?'), 65),
  msg('m3', 'c-o2', 'o2', L("Yes, there's a parking lot right at the museum gate, free for ticket holders.", 'Có nhé, bãi xe ngay cổng bảo tàng, miễn phí cho khách có vé.'), 60),
  { id: 'm3b', conversationId: 'c-o2', from: 'o2', kind: 'call', callType: 'voice', duration: 94, createdAt: ago(40), status: 'seen' },
  msg('m4', 'c-o2', 'o2', L('Remember to bring your ticket code for a faster check-in.', 'Bạn nhớ mang mã vé để check-in nhanh hơn nha.'), 8),
  msg('m5', 'c-o2', 'o2', L('See you at the event!', 'Hẹn gặp bạn tại sự kiện!'), 7),
  msg('m6', 'c-f1', 'f1', L('Going to the International Band concert on Saturday night? 🎸', 'Tối thứ 7 đi concert International Band không? 🎸'), 25),
  msg('m7', 'c-o1', 'me', L('Are there any VIP tickets left?', 'Cho mình hỏi vé VIP còn không ạ?'), 300),
  msg('m8', 'c-o1', 'o1', L('There are 12 VIP tickets left, book soon!', 'Vé VIP còn 12 vé, bạn đặt sớm nhé!'), 290),
  msg('m9', 'c-f3', 'f3', L("Thanks for the invite, I'll be there 🎉", 'Cảm ơn lời mời nha, mình sẽ đến 🎉'), 1500),
  msg('m10', 'c-f9', 'me', L('Sending you photos from the last event', 'Gửi bạn ảnh sự kiện hôm trước nè'), 3000),
];

/** Câu trả lời tự động để demo cuộc trò chuyện (song ngữ). */
export const AUTO_REPLIES: LocalizedText[] = [
  L('Okay, got it 👍', 'Ok bạn, mình hiểu rồi 👍'),
  L('Awesome! See you there.', 'Tuyệt vời! Hẹn gặp bạn nhé.'),
  L("Let me check and get back to you right away.", 'Để mình kiểm tra rồi báo lại bạn ngay.'),
  L('Haha, sounds fun 😄', 'Haha, nghe vui đấy 😄'),
  L('Thanks for messaging me!', 'Cảm ơn bạn đã nhắn tin cho mình!'),
  L('Have you booked your ticket yet? I already did.', 'Bạn đặt vé chưa? Mình đặt rồi nè.'),
];
