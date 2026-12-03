import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DEFAULT_FILTER } from '../mocks/data';
import { api, ApiError, NewEvent, session } from '../services/api';
import { realtime } from '../services/socket';
import { AppNotification, EventItem, Filter, Organizer, Ticket, User } from '../types/models';
import { dateRange } from '../utils/filter';

/** Cài đặt cục bộ trên máy (không cần lưu trên server). */
const PREFS_KEY = 'eventhub-prefs-v1';
interface Prefs {
  onboardingSeen: boolean;
  remember: boolean;
}

/** message: khóa i18n dạng 'errors.noAccount' / 'success.signUp', hoặc dữ liệu (mã OTP). */
export interface Result {
  ok: boolean;
  message?: string;
  params?: Record<string, string | number>;
}

const fail = (e: unknown): Result =>
  e instanceof ApiError ? { ok: false, message: e.message, params: e.params } : { ok: false, message: 'errors.generic' };

/** Người tổ chức rút gọn khi chưa tải hồ sơ đầy đủ. */
const orgFallback = (e: EventItem): Organizer => ({
  id: e.organizerId,
  name: e.organizer?.name ?? '',
  avatar: e.organizer?.avatar ?? 'avatarOrganizer',
  following: 0,
  followers: 0,
  about: '',
});

function useAppState() {
  const [prefs, setPrefs] = useState<Prefs>({ onboardingSeen: false, remember: true });
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>(DEFAULT_FILTER);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<EventItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [homeCategory, setHomeCategory] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState('');
  const prefsLoaded = useRef(false);

  const savePrefs = useCallback((p: Partial<Prefs>) => {
    setPrefs((cur) => {
      const next = { ...cur, ...p };
      if (prefsLoaded.current) AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // ---------------- Tải dữ liệu
  const loadEvents = useCallback(async () => {
    try {
      setEvents(await api.events.list({ limit: 500 }));
    } catch {
      /* giữ dữ liệu cũ khi mất mạng */
    }
  }, []);

  const loadPrivate = useCallback(async () => {
    const [me, t, n] = await Promise.all([api.me.get(), api.me.tickets(), api.notifications.list()]);
    setUser(me);
    setBookmarks(me.bookmarkIds ?? []);
    setFollowing(me.followingIds ?? []);
    setTickets(t);
    setNotifications(n);
  }, []);

  /** Gọi sau khi đăng nhập / mở app có phiên cũ. */
  const startSession = useCallback(async () => {
    await Promise.all([loadPrivate(), loadEvents()]);
    realtime.connect().catch(() => {});
  }, [loadPrivate, loadEvents]);

  const endSession = useCallback(() => {
    realtime.disconnect();
    setUser(null);
    setTickets([]);
    setNotifications([]);
    setBookmarks([]);
    setFollowing([]);
  }, []);

  // Khởi động: nạp cài đặt, khôi phục phiên đăng nhập (refresh token) nếu có
  useEffect(() => {
    session.onEnd(endSession);
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PREFS_KEY);
        if (raw) setPrefs((p) => ({ ...p, ...(JSON.parse(raw) as Partial<Prefs>) }));
      } catch {
        /* bỏ qua */
      }
      prefsLoaded.current = true;
      loadEvents();
      if (await session.load()) {
        try {
          await startSession();
        } catch {
          /* hết phiên hoặc mất mạng → màn đăng nhập */
        }
      }
      setReady(true);
    })();
    return () => session.onEnd(null);
  }, [endSession, loadEvents, startSession]);

  // Thông báo realtime
  useEffect(
    () =>
      realtime.on<AppNotification>('notification:new', (n) =>
        setNotifications((list) => (list.some((x) => x.id === n.id) ? list : [n, ...list])),
      ),
    [],
  );

  // Kết nối lại sau khi mất mạng → tải lại dữ liệu riêng
  useEffect(
    () =>
      realtime.onConnection((connected) => {
        if (connected) loadPrivate().catch(() => {});
      }),
    [loadPrivate],
  );

  // ---------------- Auth
  const afterAuth = useCallback(
    async (r: { accessToken: string; refreshToken: string; user: User }) => {
      await session.save(r, prefs.remember);
      setUser(r.user);
      await startSession().catch(() => {});
    },
    [prefs.remember, startSession],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<Result> => {
      try {
        await afterAuth(await api.auth.login(email.trim(), password));
        return { ok: true };
      } catch (e) {
        return fail(e);
      }
    },
    [afterAuth],
  );

  const socialSignIn = useCallback(
    async (provider: 'Google' | 'Facebook'): Promise<Result> => {
      try {
        const r = await api.auth.social(provider === 'Google' ? 'google' : 'facebook');
        await afterAuth(r);
        return { ok: true, message: 'auth.socialOk', params: { p: provider } };
      } catch (e) {
        return fail(e);
      }
    },
    [afterAuth],
  );

  /** Đăng ký: server gửi OTP. message = mã OTP (khi server bật EXPOSE_OTP, chưa có dịch vụ email). */
  const signUp = useCallback(async (name: string, email: string, password: string): Promise<Result> => {
    try {
      const r = await api.auth.register(name.trim(), email.trim(), password);
      setPendingEmail(r.email);
      return { ok: true, message: r.otp ?? '••••' };
    } catch (e) {
      return fail(e);
    }
  }, []);

  /** Gửi lại mã OTP; trả về mã (bản phát triển) hoặc chuỗi rỗng. */
  const sendOtp = useCallback(async (): Promise<Result> => {
    try {
      const r = await api.auth.resendOtp(pendingEmail);
      return { ok: true, message: r.otp ?? '••••' };
    } catch (e) {
      return fail(e);
    }
  }, [pendingEmail]);

  const verifyOtp = useCallback(
    async (code: string): Promise<Result> => {
      if (!pendingEmail) return { ok: false, message: 'errors.sessionExpired' };
      try {
        await afterAuth(await api.auth.verifyOtp(pendingEmail, code));
        setPendingEmail('');
        return { ok: true, message: 'success.signUp' };
      } catch (e) {
        return fail(e);
      }
    },
    [pendingEmail, afterAuth],
  );

  /** Quên mật khẩu: server gửi mã đặt lại. message = khóa i18n; params.code = mã (bản phát triển). */
  const resetPassword = useCallback(async (email: string): Promise<Result> => {
    try {
      const r = await api.auth.forgotPassword(email.trim());
      return { ok: true, message: 'success.resetSent', params: { email: r.email, code: r.otp ?? '' } };
    } catch (e) {
      return fail(e);
    }
  }, []);

  const confirmResetPassword = useCallback(async (email: string, code: string, password: string): Promise<Result> => {
    try {
      await api.auth.resetPassword(email.trim(), code, password);
      return { ok: true, message: 'success.passwordChanged' };
    } catch (e) {
      return fail(e);
    }
  }, []);

  const signOut = useCallback(() => {
    api.auth.logout().finally(() => session.clear());
    endSession();
  }, [endSession]);

  const updateProfile = useCallback(async (p: Partial<{ name: string; about: string; interests: string[] }>): Promise<Result> => {
    // Cập nhật ngay trên giao diện, đồng bộ với server sau
    setUser((u) => (u ? { ...u, ...p } : u));
    try {
      setUser(await api.me.update(p));
      return { ok: true };
    } catch (e) {
      api.me.get().then(setUser).catch(() => {});
      return fail(e);
    }
  }, []);

  // ---------------- Events
  const upcoming = useMemo(
    () => events.filter((e) => new Date(e.end) > new Date()).sort((a, b) => a.start.localeCompare(b.start)),
    [events],
  );
  const byId = useCallback(
    (id: string) => events.find((e) => e.id === id) ?? tickets.find((t) => t.eventId === id)?.event,
    [events, tickets],
  );
  const organizerOf = useCallback((e: EventItem): Organizer => orgFallback(e), []);

  // Tìm kiếm + bộ lọc trên server (chờ 300ms sau lần gõ cuối)
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await api.events.list({
          q: query.trim() || undefined,
          categories: filter.categories,
          ...dateRange(filter),
          priceMin: filter.priceMin || undefined,
          priceMax: filter.priceMax,
          upcoming: true,
        });
        if (!cancelled) setSearchResults(r);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, filter]);

  const addEvent = useCallback(async (e: NewEvent): Promise<Result & { event?: EventItem }> => {
    try {
      const created = await api.events.create(e);
      setEvents((list) => [...list, created]);
      return { ok: true, event: created };
    } catch (err) {
      return fail(err);
    }
  }, []);

  /** Bật/tắt lưu sự kiện: đổi ngay trên giao diện, hoàn tác nếu server báo lỗi. */
  const toggleBookmark = useCallback(
    (id: string) => {
      const on = !bookmarks.includes(id);
      setBookmarks((b) => (on ? [...b, id] : b.filter((x) => x !== id)));
      (on ? api.events.bookmark(id) : api.events.unbookmark(id)).catch(() =>
        setBookmarks((b) => (on ? b.filter((x) => x !== id) : [...b, id])),
      );
    },
    [bookmarks],
  );

  const toggleFollow = useCallback(
    async (id: string): Promise<Organizer | null> => {
      const on = !following.includes(id);
      setFollowing((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
      try {
        const org = await (on ? api.users.follow(id) : api.users.unfollow(id));
        api.me.get().then(setUser).catch(() => {});
        return org;
      } catch {
        setFollowing((f) => (on ? f.filter((x) => x !== id) : [...f, id]));
        return null;
      }
    },
    [following],
  );

  // ---------------- Vé
  const bookTicket = useCallback(
    async (e: EventItem, quantity: number): Promise<Result & { ticket?: Ticket }> => {
      try {
        const t = await api.tickets.book(e.id, quantity);
        setTickets((list) => [t, ...list]);
        setEvents((list) => list.map((x) => (x.id === e.id ? { ...x, going: x.going + quantity } : x)));
        return { ok: true, ticket: t };
      } catch (err) {
        return fail(err);
      }
    },
    [],
  );

  const cancelTicket = useCallback(
    async (id: string): Promise<Result> => {
      const t = tickets.find((x) => x.id === id);
      try {
        await api.tickets.cancel(id);
        setTickets((list) => list.filter((x) => x.id !== id));
        if (t) setEvents((list) => list.map((x) => (x.id === t.eventId ? { ...x, going: Math.max(0, x.going - t.quantity) } : x)));
        return { ok: true };
      } catch (err) {
        return fail(err);
      }
    },
    [tickets],
  );

  // ---------------- Thông báo
  const respondInvite = useCallback((id: string, accept: boolean) => {
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, status: accept ? 'accepted' : 'rejected' } : n)));
    api.notifications.respond(id, accept).catch(() => api.notifications.list().then(setNotifications).catch(() => {}));
  }, []);
  const removeNotification = useCallback((id: string) => {
    setNotifications((list) => list.filter((n) => n.id !== id));
    api.notifications.remove(id).catch(() => {});
  }, []);
  const clearNotifications = useCallback(() => {
    setNotifications([]);
    api.notifications.clear().catch(() => {});
  }, []);
  const restoreNotifications = useCallback(() => {
    api.notifications.restore().then(setNotifications).catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadEvents(), user ? loadPrivate().catch(() => {}) : null]);
  }, [loadEvents, loadPrivate, user]);

  return {
    ready,
    user,
    isLoggedIn: !!user,
    onboardingSeen: prefs.onboardingSeen,
    completeOnboarding: () => savePrefs({ onboardingSeen: true }),
    remember: prefs.remember,
    setRemember: (v: boolean) => savePrefs({ remember: v }),
    signIn,
    socialSignIn,
    signUp,
    sendOtp,
    verifyOtp,
    pendingEmail: () => pendingEmail,
    resetPassword,
    confirmResetPassword,
    signOut,
    updateProfile,
    refresh,
    events,
    upcoming,
    byId,
    organizerOf,
    addEvent,
    query,
    setQuery,
    filter,
    setFilter,
    resetFilter: () => setFilter(DEFAULT_FILTER),
    searchResults,
    searching,
    homeCategory,
    setHomeCategory: (c: string | null) => setHomeCategory((cur) => (cur === c ? null : c)),
    bookmarks,
    isBookmarked: (id: string) => bookmarks.includes(id),
    toggleBookmark,
    following,
    isFollowing: (id: string) => following.includes(id),
    toggleFollow,
    tickets,
    bookTicket,
    cancelTicket,
    notifications,
    unread: notifications.filter((n) => n.status === 'pending').length,
    respondInvite,
    removeNotification,
    clearNotifications,
    restoreNotifications,
  };
}

export type AppStore = ReturnType<typeof useAppState>;
const Ctx = createContext<AppStore | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const store = useAppState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
