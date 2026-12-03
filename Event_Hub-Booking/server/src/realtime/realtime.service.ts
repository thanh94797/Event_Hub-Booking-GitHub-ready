import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

/**
 * Cầu nối giữa các service và Socket.IO: gửi sự kiện tới một người dùng (room "user:<id>"),
 * theo dõi ai đang trực tuyến (có ít nhất một kết nối).
 */
@Injectable()
export class RealtimeService {
  private server: Server | null = null;
  private readonly sockets = new Map<string, number>();

  attach(server: Server) {
    this.server = server;
  }

  /** Trả về true nếu đây là kết nối đầu tiên của người dùng (vừa trực tuyến). */
  connected(userId: string) {
    const n = (this.sockets.get(userId) ?? 0) + 1;
    this.sockets.set(userId, n);
    return n === 1;
  }

  /** Trả về true nếu người dùng vừa ngắt kết nối cuối cùng (vừa ngoại tuyến). */
  disconnected(userId: string) {
    const n = (this.sockets.get(userId) ?? 1) - 1;
    if (n <= 0) this.sockets.delete(userId);
    else this.sockets.set(userId, n);
    return n <= 0;
  }

  isOnline(userId: string) {
    return this.sockets.has(userId);
  }

  toUser(userId: string, event: string, payload: unknown) {
    this.server?.to(`user:${userId}`).emit(event, payload);
  }

  toUsers(userIds: string[], event: string, payload: unknown) {
    if (!this.server || !userIds.length) return;
    this.server.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
  }
}
