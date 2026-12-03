import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/setup.js';

let app: NestExpressApplication;
let base: string;
let demo: string; // access token tài khoản demo
const http = () => request(app.getHttpServer());
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

const waitFor = <T>(s: Socket, event: string, pred: (p: T) => boolean = () => true, ms = 5000) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${event}`)), ms);
    const h = (p: T) => {
      if (!pred(p)) return;
      clearTimeout(timer);
      s.off(event, h);
      resolve(p);
    };
    s.on(event, h);
  });

const connect = (token: string) =>
  new Promise<Socket>((resolve, reject) => {
    const s = io(base, { auth: { token }, transports: ['websocket'], forceNew: true });
    s.on('connect', () => resolve(s));
    s.on('connect_error', reject);
  });

/** Đăng ký + xác thực OTP một tài khoản mới, trả về token. */
async function signUp(name: string, email: string) {
  const r = await http().post('/auth/register').send({ name, email, password: 'secret123' }).expect(201);
  const v = await http().post('/auth/verify-otp').send({ email, code: r.body.otp }).expect(200);
  return v.body as { accessToken: string; refreshToken: string; user: { id: string } };
}

beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = setupApp(mod.createNestApplication<NestExpressApplication>());
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  const r = await http().post('/auth/login').send({ email: 'demo@eventhub.com', password: 'eventhub123' }).expect(200);
  demo = r.body.accessToken;
});

afterAll(async () => {
  await app?.close();
});

describe('Auth', () => {
  it('đăng nhập: sai tài khoản / sai mật khẩu trả khóa i18n', async () => {
    const a = await http().post('/auth/login').send({ email: 'nobody@x.com', password: 'abcdef' }).expect(404);
    expect(a.body.message).toBe('errors.noAccount');
    const b = await http().post('/auth/login').send({ email: 'DEMO@eventhub.com ', password: 'wrong!!' });
    expect(b.status).toBe(400); // email có khoảng trắng → không hợp lệ
    const c = await http().post('/auth/login').send({ email: 'DEMO@eventhub.com', password: 'wrong!!' }).expect(401);
    expect(c.body.message).toBe('errors.wrongPassword');
  });

  it('đăng ký → OTP sai → OTP đúng → đăng nhập; email đã dùng', async () => {
    const r = await http().post('/auth/register').send({ name: 'An', email: 'an@test.vn', password: 'secret123' }).expect(201);
    expect(r.body.otp).toMatch(/^\d{4}$/);
    const wrong = r.body.otp === '0000' ? '1111' : '0000';
    const bad = await http().post('/auth/verify-otp').send({ email: 'an@test.vn', code: wrong }).expect(400);
    expect(bad.body.message).toBe('errors.wrongOtp');
    // Gửi lại mã: mã cũ hết hiệu lực
    const re = await http().post('/auth/resend-otp').send({ email: 'an@test.vn' }).expect(200);
    await http().post('/auth/verify-otp').send({ email: 'an@test.vn', code: re.body.otp }).expect(200);
    const used = await http().post('/auth/register').send({ name: 'An', email: 'an@test.vn', password: 'secret123' }).expect(409);
    expect(used.body.message).toBe('errors.emailUsed');
    await http().post('/auth/login').send({ email: 'an@test.vn', password: 'secret123' }).expect(200);
  });

  it('refresh token xoay vòng, logout thu hồi', async () => {
    const r = await http().post('/auth/login').send({ email: 'an@test.vn', password: 'secret123' }).expect(200);
    const n = await http().post('/auth/refresh').send({ refreshToken: r.body.refreshToken }).expect(200);
    await http().post('/auth/refresh').send({ refreshToken: r.body.refreshToken }).expect(401); // token cũ đã bị thu hồi
    await http().post('/auth/logout').send({ refreshToken: n.body.refreshToken }).expect(200);
    await http().post('/auth/refresh').send({ refreshToken: n.body.refreshToken }).expect(401);
  });

  it('quên mật khẩu → đặt lại bằng mã', async () => {
    const nf = await http().post('/auth/forgot-password').send({ email: 'none@x.vn' }).expect(404);
    expect(nf.body.message).toBe('errors.resetNotFound');
    const f = await http().post('/auth/forgot-password').send({ email: 'an@test.vn' }).expect(200);
    expect(f.body.message).toBe('success.resetSent');
    await http().post('/auth/reset-password').send({ email: 'an@test.vn', code: f.body.otp, password: 'newpass1' }).expect(200);
    await http().post('/auth/login').send({ email: 'an@test.vn', password: 'newpass1' }).expect(200);
  });

  it('đăng nhập mạng xã hội (mô phỏng) và route cần đăng nhập', async () => {
    const s = await http().post('/auth/social').send({ provider: 'google' }).expect(200);
    expect(s.body.user.name).toBe('Google User');
    await http().get('/me').expect(401);
    await http().get('/me').set(auth('garbage')).expect(401);
  });
});

describe('Hồ sơ', () => {
  it('xem và sửa hồ sơ của mình', async () => {
    const me = await http().get('/me').set(auth(demo)).expect(200);
    expect(me.body).toMatchObject({ email: 'demo@eventhub.com', followers: 346, following: 350 });
    const u = await http().patch('/me').set(auth(demo)).send({ name: 'Demo Mới', about: 'Xin chào', interests: ['Music'] }).expect(200);
    expect(u.body).toMatchObject({ name: 'Demo Mới', about: 'Xin chào', interests: ['Music'] });
  });

  it('theo dõi người tổ chức + thông báo realtime cho người được theo dõi', async () => {
    const before = await http().get('/organizers/o1').set(auth(demo)).expect(200);
    const f = await http().post('/organizers/o1/follow').set(auth(demo)).expect(201);
    expect(f.body.followers).toBe(before.body.followers + 1);
    expect(f.body.isFollowing).toBe(true);
    await http().post('/organizers/o1/follow').set(auth(demo)).expect(201); // lặp lại không cộng thêm
    const again = await http().get('/organizers/o1').set(auth(demo)).expect(200);
    expect(again.body.followers).toBe(before.body.followers + 1);
    const me = await http().get('/me').set(auth(demo)).expect(200);
    expect(me.body.followingIds).toContain('o1');
    const un = await http().delete('/organizers/o1/follow').set(auth(demo)).expect(200);
    expect(un.body.isFollowing).toBe(false);

    const b = await signUp('Bình', 'binh@test.vn');
    const sock = await connect(demo);
    const got = waitFor<{ kind: string; name: string }>(sock, 'notification:new');
    await http().post(`/users/demo/follow`).set(auth(b.accessToken)).expect(201);
    expect(await got).toMatchObject({ kind: 'follow', name: 'Bình' });
    sock.disconnect();
  });

  it('sự kiện và đánh giá của người tổ chức', async () => {
    const ev = await http().get('/organizers/o2/events').expect(200);
    expect(ev.body.map((e: { id: string }) => e.id)).toEqual(expect.arrayContaining(['e2', 'e3', 'e10']));
    const rv = await http().get('/organizers/o2/reviews').expect(200);
    expect(rv.body).toHaveLength(3);
    expect(rv.body[0]).toHaveProperty('content.vi');
  });

  it('danh sách bạn bè để mời, có tìm kiếm không dấu', async () => {
    const all = await http().get('/users').set(auth(demo)).expect(200);
    expect(all.body.find((u: { id: string }) => u.id === 'demo')).toBeUndefined();
    const q = await http().get('/users?q=angelina').set(auth(demo)).expect(200);
    expect(q.body.map((u: { name: string }) => u.name)).toEqual(['Angelina Zolly']);
  });
});

describe('Sự kiện', () => {
  it('lọc: từ khóa không dấu, danh mục, giá, thời gian, sắp tới', async () => {
    const q = await http().get('/events?q=ha%20noi&upcoming=true').expect(200);
    expect(q.body.map((e: { id: string }) => e.id).sort()).toEqual(['e1', 'e3', 'e5', 'e8']);
    const vi = await http().get('/events?q=' + encodeURIComponent('nhạc')).expect(200);
    expect(vi.body.length).toBeGreaterThan(0);
    const cat = await http().get('/events?categories=food,sports').expect(200);
    expect(new Set(cat.body.map((e: { category: string }) => e.category))).toEqual(new Set(['food', 'sports']));
    const price = await http().get('/events?priceMin=300000&priceMax=500000').expect(200);
    expect(price.body.every((e: { price: number }) => e.price >= 300000 && e.price <= 500000)).toBe(true);
    const from = new Date(Date.now() + 86400000 * 11).toISOString();
    const late = await http().get(`/events?from=${from}`).expect(200);
    expect(late.body.map((e: { id: string }) => e.id).sort()).toEqual(['e6', 'e7']);
    const past = await http().get('/events?upcoming=true').expect(200);
    expect(past.body.find((e: { id: string }) => e.id === 'e10')).toBeUndefined();
    await http().get('/events?categories=bogus').expect(400);
  });

  it('chi tiết sự kiện có người tổ chức; 404 khi không tồn tại', async () => {
    const e = await http().get('/events/e1').expect(200);
    expect(e.body).toMatchObject({ id: 'e1', organizer: { id: 'o1', name: 'Ashfak Sayem' }, title: { vi: 'Đại nhạc hội International Band' } });
    expect(e.body).toMatchObject({ lat: 21.0062, lng: 105.786 }); // toạ độ thật cho Google Maps
    const nf = await http().get('/events/nope').expect(404);
    expect(nf.body.message).toBe('errors.notFound');
  });

  it('tạo / sửa / xóa sự kiện của mình', async () => {
    const start = new Date(Date.now() + 5 * 86400000).toISOString();
    const c = await http()
      .post('/events')
      .set(auth(demo))
      .send({ title: 'Đêm nhạc thử nghiệm', category: 'music', start, venue: 'Nhà hát Lớn', address: 'Hoàn Kiếm, Hà Nội', price: 250000 })
      .expect(201);
    expect(c.body).toMatchObject({ organizerId: 'demo', createdByUser: true, thumb: 'evGuitar', going: 0 });
    expect(new Date(c.body.end).getTime() - new Date(c.body.start).getTime()).toBe(3 * 3600000);
    // Không gửi toạ độ: đặt gần trung tâm Hà Nội để vẫn hiện trên bản đồ
    expect(Math.abs(c.body.lat - 21.0285)).toBeLessThan(0.05);
    expect(Math.abs(c.body.lng - 105.8542)).toBeLessThan(0.05);
    const found = await http().get('/events?q=dem%20nhac%20thu').expect(200);
    expect(found.body.map((e: { id: string }) => e.id)).toContain(c.body.id);
    await http().post('/events').set(auth(demo)).send({ title: 'x', category: 'music', start, venue: 'a', address: 'b', price: -1 }).expect(400);
    const other = await signUp('Chi', 'chi@test.vn');
    await http().patch(`/events/${c.body.id}`).set(auth(other.accessToken)).send({ price: 1 }).expect(403);
    const u = await http().patch(`/events/${c.body.id}`).set(auth(demo)).send({ price: 300000 }).expect(200);
    expect(u.body.price).toBe(300000);
    await http().delete(`/events/${c.body.id}`).set(auth(demo)).expect(200);
    await http().get(`/events/${c.body.id}`).expect(404);
  });

  it('lưu / bỏ lưu sự kiện', async () => {
    await http().put('/events/e3/bookmark').set(auth(demo)).expect(200);
    await http().put('/events/e3/bookmark').set(auth(demo)).expect(200);
    const list = await http().get('/me/bookmarks').set(auth(demo)).expect(200);
    expect(list.body.map((e: { id: string }) => e.id)).toEqual(['e3']);
    const e = await http().get('/events/e3').set(auth(demo)).expect(200);
    expect(e.body.isBookmarked).toBe(true);
    await http().delete('/events/e3/bookmark').set(auth(demo)).expect(200);
    expect((await http().get('/me/bookmarks').set(auth(demo))).body).toEqual([]);
  });

  it('mời bạn bè → người được mời nhận thông báo, đồng ý lời mời', async () => {
    const d = await signUp('Dũng', 'dung@test.vn');
    const r = await http().post('/events/e1/invites').set(auth(demo)).send({ userIds: [d.user.id, 'demo'] }).expect(201);
    expect(r.body.sent).toBe(1); // không tự mời mình
    const n = await http().get('/notifications').set(auth(d.accessToken)).expect(200);
    expect(n.body[0]).toMatchObject({ kind: 'invite', status: 'pending', eventId: 'e1', eventTitle: { en: 'International Band Music Concert' } });
    const a = await http().post(`/notifications/${n.body[0].id}/respond`).set(auth(d.accessToken)).send({ accept: true }).expect(201);
    expect(a.body.status).toBe('accepted');
    // Không được trả lời thông báo của người khác
    await http().post(`/notifications/${n.body[0].id}/respond`).set(auth(demo)).send({ accept: true }).expect(404);
  });
});

describe('Vé', () => {
  it('đặt vé → thanh toán mô phỏng → tăng số người tham gia → hủy vé', async () => {
    const before = (await http().get('/events/e9')).body.going;
    const t = await http().post('/tickets').set(auth(demo)).send({ eventId: 'e9', quantity: 3 }).expect(201);
    expect(t.body).toMatchObject({ eventId: 'e9', quantity: 3, total: 150000, status: 'paid', payment: { provider: 'mock', status: 'succeeded' } });
    expect(t.body.code).toMatch(/^T\d+/);
    expect((await http().get('/events/e9')).body.going).toBe(before + 3);
    const mine = await http().get('/me/tickets').set(auth(demo)).expect(200);
    expect(mine.body.map((x: { id: string }) => x.id)).toContain(t.body.id);
    expect(mine.body[0].event).toHaveProperty('title');
    await http().delete(`/tickets/${t.body.id}`).set(auth(demo)).expect(200);
    expect((await http().get('/events/e9')).body.going).toBe(before);
    expect((await http().get('/me/tickets').set(auth(demo))).body.map((x: { id: string }) => x.id)).not.toContain(t.body.id);
  });

  it('không đặt được vé sự kiện đã qua, quá 10 vé, hoặc vượt sức chứa', async () => {
    const past = await http().post('/tickets').set(auth(demo)).send({ eventId: 'e10', quantity: 1 }).expect(409);
    expect(past.body.message).toBe('errors.eventEnded');
    await http().post('/tickets').set(auth(demo)).send({ eventId: 'e1', quantity: 11 }).expect(400);
    const start = new Date(Date.now() + 86400000).toISOString();
    const ev = await http().post('/events').set(auth(demo)).send({ title: 'Sự kiện nhỏ', category: 'art', start, venue: 'A', address: 'B', price: 0, capacity: 2 }).expect(201);
    await http().post('/tickets').set(auth(demo)).send({ eventId: ev.body.id, quantity: 2 }).expect(201);
    const full = await http().post('/tickets').set(auth(demo)).send({ eventId: ev.body.id, quantity: 1 }).expect(409);
    expect(full.body.message).toBe('errors.soldOut');
    const del = await http().delete(`/events/${ev.body.id}`).set(auth(demo)).expect(409);
    expect(del.body.message).toBe('errors.eventHasTickets');
  });

  it('chỉ người có vé mới được đánh giá', async () => {
    const e = await signUp('Hà', 'ha@test.vn');
    const no = await http().post('/events/e1/reviews').set(auth(e.accessToken)).send({ rating: 5, content: 'Tuyệt' }).expect(403);
    expect(no.body.message).toBe('errors.reviewNeedsTicket');
    await http().post('/tickets').set(auth(e.accessToken)).send({ eventId: 'e1', quantity: 1 }).expect(201);
    await http().post('/events/e1/reviews').set(auth(e.accessToken)).send({ rating: 5, content: 'Tuyệt' }).expect(201);
    const rv = await http().get('/organizers/o1/reviews').expect(200);
    expect(rv.body[0]).toMatchObject({ name: 'Hà', rating: 5, content: 'Tuyệt' });
    // Người tổ chức nhận thông báo "join"
  });
});

describe('Thông báo', () => {
  it('danh sách, xóa một, xóa tất cả, khôi phục', async () => {
    const list = await http().get('/notifications').set(auth(demo)).expect(200);
    expect(list.body.length).toBeGreaterThanOrEqual(7);
    await http().delete(`/notifications/${list.body[0].id}`).set(auth(demo)).expect(200);
    expect((await http().get('/notifications').set(auth(demo))).body).toHaveLength(list.body.length - 1);
    await http().delete('/notifications').set(auth(demo)).expect(200);
    expect((await http().get('/notifications').set(auth(demo))).body).toHaveLength(0);
    const r = await http().post('/notifications/restore').set(auth(demo)).expect(201);
    expect(r.body).toHaveLength(list.body.length);
  });
});

describe('Chat realtime', () => {
  it('danh sách hội thoại có tin chưa đọc và trạng thái trực tuyến', async () => {
    const c = await http().get('/conversations').set(auth(demo)).expect(200);
    const byId = Object.fromEntries(c.body.map((x: { id: string }) => [x.id, x]));
    expect(byId['c-o2']).toMatchObject({ name: 'David Silbia', unread: 2, online: true, peerId: 'o2' });
    expect(byId['c-f1'].unread).toBe(1);
    expect(byId['c-o1'].online).toBe(false);
    expect(byId['c-o1'].lastSeen).toBeTruthy();
    const m = await http().get('/conversations/c-o2/messages').set(auth(demo)).expect(200);
    expect(m.body.map((x: { id: string }) => x.id)).toEqual(['m1', 'm2', 'm3', 'm3b', 'm4', 'm5']);
    await http().post('/conversations/c-o2/read').set(auth(demo)).expect(201);
    const after = await http().get('/conversations/c-o2').set(auth(demo)).expect(200);
    expect(after.body.unread).toBe(0);
  });

  it('gửi tin cho tài khoản mẫu: đã xem → đang soạn → trả lời tự động', async () => {
    const sock = await connect(demo);
    const seen = waitFor<{ conversationId: string }>(sock, 'message:read', (p) => p.conversationId === 'c-f9');
    const typing = waitFor<{ typing: boolean }>(sock, 'typing', (p) => p.typing);
    const reply = waitFor<{ from: string; text: { vi: string } }>(sock, 'message:new', (p) => p.from === 'f9');
    const s = await http().post('/conversations/c-f9/messages').set(auth(demo)).send({ kind: 'text', text: 'Chào bạn', clientId: 'tmp1' }).expect(201);
    expect(s.body).toMatchObject({ from: 'demo', status: 'sent', clientId: 'tmp1' });
    await seen;
    await typing;
    expect((await reply).text.vi).toBeTruthy();
    const msgs = await http().get('/conversations/c-f9/messages').set(auth(demo)).expect(200);
    expect(msgs.body.find((x: { id: string }) => x.id === s.body.id).status).toBe('seen');
    sock.disconnect();
  });

  it('hai người thật nhắn tin: realtime, typing, trả lời trích dẫn, thu hồi, presence', async () => {
    const a = await signUp('Khoa', 'khoa@test.vn');
    const b = await signUp('Lan', 'lan@test.vn');
    const conv = await http().post('/conversations').set(auth(a.accessToken)).send({ userId: b.user.id }).expect(201);
    const again = await http().post('/conversations').set(auth(b.accessToken)).send({ userId: a.user.id }).expect(201);
    expect(again.body.id).toBe(conv.body.id); // cùng một hội thoại
    expect(conv.body.online).toBe(false);

    const sb = await connect(b.accessToken);
    const sa = await connect(a.accessToken);
    expect((await http().get(`/conversations/${conv.body.id}`).set(auth(a.accessToken))).body.online).toBe(true);

    const typing = waitFor<{ userId: string; typing: boolean }>(sb, 'typing');
    sa.emit('typing', { conversationId: conv.body.id, typing: true });
    expect(await typing).toMatchObject({ userId: a.user.id, typing: true });

    const incoming = waitFor<{ id: string; text: string }>(sb, 'message:new');
    const sent = await http().post(`/conversations/${conv.body.id}/messages`).set(auth(a.accessToken)).send({ kind: 'text', text: 'Hi Lan' }).expect(201);
    expect((await incoming).text).toBe('Hi Lan');
    expect((await http().get(`/conversations/${conv.body.id}`).set(auth(b.accessToken))).body.unread).toBe(1);

    const read = waitFor<{ readerId: string }>(sa, 'message:read');
    await http().post(`/conversations/${conv.body.id}/read`).set(auth(b.accessToken)).expect(201);
    expect((await read).readerId).toBe(b.user.id);

    const r = await http()
      .post(`/conversations/${conv.body.id}/messages`)
      .set(auth(b.accessToken))
      .send({ kind: 'text', text: 'Chào Khoa', replyToId: sent.body.id, replyPreview: 'Hi Lan' })
      .expect(201);
    expect(r.body.replyTo).toEqual({ id: sent.body.id, from: a.user.id, preview: 'Hi Lan' });

    // Không phải thành viên thì không đọc được
    const c = await signUp('Minh', 'minh@test.vn');
    await http().get(`/conversations/${conv.body.id}/messages`).set(auth(c.accessToken)).expect(404);

    // Thu hồi tin của mình: biến mất ở cả hai phía
    const gone = waitFor<{ id: string }>(sb, 'message:deleted');
    await http().delete(`/messages/${sent.body.id}`).set(auth(a.accessToken)).expect(200);
    expect((await gone).id).toBe(sent.body.id);
    const bm = await http().get(`/conversations/${conv.body.id}/messages`).set(auth(b.accessToken)).expect(200);
    expect(bm.body.map((x: { id: string }) => x.id)).toEqual([r.body.id]);
    // Xóa tin của người khác: chỉ ẩn ở phía mình
    await http().delete(`/messages/${r.body.id}`).set(auth(a.accessToken)).expect(200);
    expect((await http().get(`/conversations/${conv.body.id}/messages`).set(auth(a.accessToken))).body).toHaveLength(0);
    expect((await http().get(`/conversations/${conv.body.id}/messages`).set(auth(b.accessToken))).body).toHaveLength(1);

    // Tín hiệu cuộc gọi được chuyển tiếp, nhật ký cuộc gọi lưu thành tin nhắn
    const ring = waitFor<{ callId: string; from: string }>(sb, 'call:invite');
    const ack = await sa.timeout(3000).emitWithAck('call:invite', { conversationId: conv.body.id, callId: 'call1', callType: 'video' });
    expect(ack).toMatchObject({ ok: true, online: true });
    expect(await ring).toMatchObject({ callId: 'call1', from: a.user.id });
    const log = await http().post(`/conversations/${conv.body.id}/calls`).set(auth(a.accessToken)).send({ callType: 'video', duration: 0 }).expect(201);
    expect(log.body).toMatchObject({ kind: 'call', callType: 'video', missed: true });

    const off = waitFor<{ userId: string; online: boolean }>(sa, 'presence', (p) => p.userId === b.user.id);
    sb.disconnect();
    expect(await off).toMatchObject({ online: false });
    sa.disconnect();
  });

  it('socket không có token bị ngắt', async () => {
    const s = io(base, { transports: ['websocket'], forceNew: true });
    await new Promise<void>((resolve) => s.on('disconnect', () => resolve()));
    s.close();
  });
});

describe('Tải tệp', () => {
  it('tải lên rồi tải về được qua URL công khai', async () => {
    const up = await http().post('/uploads').set(auth(demo)).attach('file', Buffer.from('xin chao'), 'note.txt').expect(201);
    expect(up.body).toMatchObject({ fileName: 'note.txt', fileSize: 8 });
    const path = new URL(up.body.url).pathname;
    const got = await http().get(path).expect(200);
    expect(got.text ?? got.body.toString()).toBe('xin chao');
    await http().post('/uploads').attach('file', Buffer.from('x'), 'a.txt').expect(401);
  });
});

describe('Meta', () => {
  it('health và dữ liệu tĩnh', async () => {
    await http().get('/health').expect(200);
    const m = await http().get('/meta').expect(200);
    expect(m.body.cities).toHaveLength(7);
  });
});
