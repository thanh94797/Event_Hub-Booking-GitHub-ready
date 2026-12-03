import { io, type Socket } from 'socket.io-client';

import { API_URL, ensureAccessToken } from './api';

/**
 * Một kết nối Socket.IO dùng chung cho cả app (chat, thông báo, trạng thái trực tuyến, cuộc gọi).
 * Các store đăng ký sự kiện qua `on()`; trình nghe vẫn giữ khi kết nối lại.
 */
let socket: Socket | null = null;
const listeners = new Map<string, Set<(payload: never) => void>>();
const connectionListeners = new Set<(connected: boolean) => void>();

function bind(s: Socket) {
  listeners.forEach((set, event) => set.forEach((fn) => s.on(event, fn as (...a: unknown[]) => void)));
}

export const realtime = {
  async connect() {
    if (socket) return;
    const token = await ensureAccessToken();
    if (!token) return;
    socket = io(API_URL, {
      transports: ['websocket'],
      // Lấy token mới mỗi lần kết nối lại (access token ngắn hạn)
      auth: (cb) => {
        ensureAccessToken().then((t) => cb({ token: t ?? '' }));
      },
      reconnectionDelayMax: 10_000,
    });
    bind(socket);
    socket.on('connect', () => connectionListeners.forEach((fn) => fn(true)));
    socket.on('disconnect', () => connectionListeners.forEach((fn) => fn(false)));
  },

  disconnect() {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
    connectionListeners.forEach((fn) => fn(false));
  },

  emit(event: string, payload: unknown) {
    socket?.emit(event, payload);
  },

  /** Đăng ký sự kiện từ server; trả về hàm hủy đăng ký. */
  on<T>(event: string, fn: (payload: T) => void) {
    const set = listeners.get(event) ?? new Set();
    set.add(fn as (payload: never) => void);
    listeners.set(event, set);
    socket?.on(event, fn as (...a: unknown[]) => void);
    return () => {
      set.delete(fn as (payload: never) => void);
      socket?.off(event, fn as (...a: unknown[]) => void);
    };
  },

  /** Theo dõi trạng thái kết nối (để tải lại dữ liệu khi vừa kết nối lại). */
  onConnection(fn: (connected: boolean) => void) {
    connectionListeners.add(fn);
    return () => {
      connectionListeners.delete(fn);
    };
  },
};
