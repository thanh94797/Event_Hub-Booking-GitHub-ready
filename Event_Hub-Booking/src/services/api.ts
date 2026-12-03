import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type {
  AppNotification,
  Conversation,
  EventItem,
  Friend,
  Message,
  Organizer,
  Review,
  Ticket,
  User,
} from '../types/models';

/** Cổng mặc định của server (server/.env → PORT). */
const API_PORT = 4000;

/**
 * Địa chỉ API:
 * 1. EXPO_PUBLIC_API_URL nếu có (vd. khi deploy server thật)
 * 2. Cùng máy đang chạy Metro (Expo Go quét QR) — lấy từ hostUri, đổi cổng sang 4000
 * 3. Web: cùng hostname với trang
 */
function resolveBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.protocol}//${window.location.hostname}:${API_PORT}`;
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.platform?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${API_PORT}`;
  // Android emulator: máy tính là 10.0.2.2
  return Platform.OS === 'android' ? `http://10.0.2.2:${API_PORT}` : `http://localhost:${API_PORT}`;
}

export const API_URL = resolveBaseUrl();

// ---------------------------------------------------------------- Lưu token
const REFRESH_KEY = 'eventhub.refresh';
const secure = {
  get: (k: string) => (Platform.OS === 'web' ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  del: (k: string) => (Platform.OS === 'web' ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

let accessToken: string | null = null;
let refreshToken: string | null = null;
/** Có lưu phiên đăng nhập sang lần mở app sau không (nút "Remember me"). */
let persist = true;
let onSessionEnd: (() => void) | null = null;

export const session = {
  get accessToken() {
    return accessToken;
  },
  async load() {
    refreshToken = await secure.get(REFRESH_KEY).catch(() => null);
    return !!refreshToken;
  },
  async save(t: { accessToken: string; refreshToken: string }, remember = persist) {
    persist = remember;
    accessToken = t.accessToken;
    refreshToken = t.refreshToken;
    if (remember) await secure.set(REFRESH_KEY, t.refreshToken).catch(() => {});
    else await secure.del(REFRESH_KEY).catch(() => {});
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await secure.del(REFRESH_KEY).catch(() => {});
  },
  /** Gọi khi refresh token hết hạn → app quay về màn đăng nhập. */
  onEnd(fn: (() => void) | null) {
    onSessionEnd = fn;
  },
};

// ---------------------------------------------------------------- Lỗi
/** Lỗi API: message là khóa i18n (vd. "errors.noAccount") để app dịch. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public params?: Record<string, string | number>,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------- Gọi API
let refreshing: Promise<boolean> | null = null;

async function refresh(): Promise<boolean> {
  if (!refreshToken) return false;
  refreshing ??= (async () => {
    try {
      const r = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!r.ok) {
        await session.clear();
        onSessionEnd?.();
        return false;
      }
      const t = (await r.json()) as AuthResponse;
      await session.save(t);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Bảo đảm có access token hợp lệ (dùng trước khi mở Socket.IO). */
export async function ensureAccessToken() {
  if (!accessToken) await refresh();
  return accessToken;
}

type Query = Record<string, string | number | boolean | undefined | null | string[]>;

async function request<T>(method: string, path: string, opts: { body?: unknown; query?: Query; form?: FormData; retry?: boolean } = {}): Promise<T> {
  const qs = opts.query
    ? Object.entries(opts.query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length))
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : String(v))}`)
        .join('&')
    : '';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}${qs ? `?${qs}` : ''}`, {
      method,
      headers,
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch {
    throw new ApiError('errors.network', 0);
  }

  if (res.status === 401 && opts.retry !== false && refreshToken && !path.startsWith('/auth/')) {
    if (await refresh()) return request<T>(method, path, { ...opts, retry: false });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const msg = typeof data?.message === 'string' && /^[a-z]+\.[a-zA-Z]+$/.test(data.message) ? data.message : 'errors.generic';
    throw new ApiError(msg, res.status, data?.params);
  }
  return data as T;
}

const get = <T>(p: string, query?: Query) => request<T>('GET', p, { query });
const post = <T>(p: string, body: unknown = {}) => request<T>('POST', p, { body });
const put = <T>(p: string, body: unknown = {}) => request<T>('PUT', p, { body });
const patch = <T>(p: string, body: unknown) => request<T>('PATCH', p, { body });
const del = <T>(p: string) => request<T>('DELETE', p);

// ---------------------------------------------------------------- Kiểu dữ liệu trả về
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  message?: string;
  params?: Record<string, string | number>;
}

export interface OtpResponse {
  email: string;
  /** Chỉ có khi server bật EXPOSE_OTP (chưa có dịch vụ gửi email) */
  otp?: string;
  message?: string;
  params?: Record<string, string | number>;
}

export interface EventQuery {
  q?: string;
  categories?: string[];
  from?: string;
  to?: string;
  priceMin?: number;
  priceMax?: number;
  city?: string;
  organizerId?: string;
  upcoming?: boolean;
  sort?: 'date' | 'price' | 'popular' | 'newest';
  limit?: number;
}

export interface NewEvent {
  title: string;
  description?: string;
  category: string;
  start: string;
  end?: string;
  venue: string;
  address: string;
  price: number;
  city?: string;
  thumb?: string;
}

export interface NewMessage {
  kind: 'text' | 'image' | 'file' | 'voice';
  text?: string;
  uri?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  width?: number;
  height?: number;
  duration?: number;
  replyToId?: string;
  replyPreview?: string;
  clientId?: string;
}

export interface Upload {
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

// ---------------------------------------------------------------- Các API
export const api = {
  auth: {
    login: (email: string, password: string) => post<AuthResponse>('/auth/login', { email, password }),
    register: (name: string, email: string, password: string) => post<OtpResponse>('/auth/register', { name, email, password }),
    verifyOtp: (email: string, code: string) => post<AuthResponse>('/auth/verify-otp', { email, code }),
    resendOtp: (email: string, purpose: 'signup' | 'reset' = 'signup') => post<OtpResponse>('/auth/resend-otp', { email, purpose }),
    social: (provider: 'google' | 'facebook') => post<AuthResponse>('/auth/social', { provider }),
    forgotPassword: (email: string) => post<OtpResponse>('/auth/forgot-password', { email }),
    resetPassword: (email: string, code: string, password: string) => post<{ ok: boolean; message: string }>('/auth/reset-password', { email, code, password }),
    logout: () => (refreshToken ? post('/auth/logout', { refreshToken }).catch(() => null) : Promise.resolve(null)),
  },
  me: {
    get: () => get<User>('/me'),
    update: (p: Partial<Pick<User, 'name' | 'interests' | 'avatar'>> & { about?: string }) => patch<User>('/me', p),
    tickets: () => get<Ticket[]>('/me/tickets'),
    bookmarks: () => get<EventItem[]>('/me/bookmarks'),
  },
  users: {
    list: (q?: string) => get<Friend[]>('/users', { q }),
    get: (id: string) => get<Organizer>(`/users/${id}`),
    events: (id: string) => get<EventItem[]>(`/users/${id}/events`),
    reviews: (id: string) => get<Review[]>(`/users/${id}/reviews`),
    follow: (id: string) => post<Organizer>(`/users/${id}/follow`),
    unfollow: (id: string) => del<Organizer>(`/users/${id}/follow`),
  },
  events: {
    list: (q: EventQuery = {}) => get<EventItem[]>('/events', q as Query),
    get: (id: string) => get<EventItem>(`/events/${id}`),
    create: (e: NewEvent) => post<EventItem>('/events', e),
    bookmark: (id: string) => put(`/events/${id}/bookmark`),
    unbookmark: (id: string) => del(`/events/${id}/bookmark`),
    invite: (id: string, userIds: string[]) => post<{ sent: number }>(`/events/${id}/invites`, { userIds }),
    review: (id: string, rating: number, content: string) => post<Review>(`/events/${id}/reviews`, { rating, content }),
  },
  tickets: {
    book: (eventId: string, quantity: number) => post<Ticket>('/tickets', { eventId, quantity }),
    cancel: (id: string) => del(`/tickets/${id}`),
  },
  notifications: {
    list: () => get<AppNotification[]>('/notifications'),
    respond: (id: string, accept: boolean) => post<AppNotification>(`/notifications/${id}/respond`, { accept }),
    remove: (id: string) => del(`/notifications/${id}`),
    clear: () => del('/notifications'),
    restore: () => post<AppNotification[]>('/notifications/restore'),
  },
  chat: {
    conversations: () => get<Conversation[]>('/conversations'),
    open: (userId: string) => post<Conversation>('/conversations', { userId }),
    messages: (id: string, before?: string) => get<Message[]>(`/conversations/${id}/messages`, { before, limit: 100 }),
    send: (id: string, m: NewMessage) => post<Message & { clientId?: string }>(`/conversations/${id}/messages`, m),
    read: (id: string) => post(`/conversations/${id}/read`),
    callLog: (id: string, callType: 'voice' | 'video', duration: number) => post<Message>(`/conversations/${id}/calls`, { callType, duration }),
    remove: (messageId: string) => del(`/messages/${messageId}`),
  },
  /** Tải tệp cục bộ (file://, content://, blob: trên web) lên server, trả về URL công khai. */
  async upload(uri: string, name: string, type = 'application/octet-stream') {
    const form = new FormData();
    if (Platform.OS === 'web') {
      const blob = await (await fetch(uri)).blob();
      form.append('file', blob, name);
    } else {
      // React Native: FormData nhận đối tượng { uri, name, type } cho tệp cục bộ
      form.append('file', { uri, name, type } as unknown as Blob);
    }
    return request<Upload>('POST', '/uploads', { form });
  },
};
