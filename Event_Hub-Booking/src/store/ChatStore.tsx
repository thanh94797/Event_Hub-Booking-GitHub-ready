import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { api, NewMessage } from '../services/api';
import { realtime } from '../services/socket';
import { Conversation, Message } from '../types/models';
import { useApp } from './AppStore';

type Outgoing = Omit<Message, 'id' | 'conversationId' | 'from' | 'createdAt' | 'status'>;

const tempId = () => `tmp${Date.now()}${Math.floor(Math.random() * 1000)}`;
const isLocal = (uri?: string) => !!uri && !/^https?:\/\//.test(uri);
const text = (v: Message['text']) => (v === undefined ? undefined : typeof v === 'string' ? v : v.vi);

/**
 * Store tin nhắn: danh sách cuộc trò chuyện, tin nhắn, trạng thái "đang soạn tin", trực tuyến.
 * Dữ liệu từ server (REST) + cập nhật realtime qua Socket.IO.
 * Tách riêng khỏi AppStore để gõ/nhận tin nhắn không làm render lại toàn app.
 */
function useChatState() {
  const app = useApp();
  const myId = app.user?.id;
  const myIdRef = useRef(myId);
  // useLayoutEffect: chạy trước mọi useEffect (kể cả của màn con) nên ref luôn đúng khi gọi API
  useLayoutEffect(() => {
    myIdRef.current = myId;
  });
  // Dữ liệu gắn với người dùng sở hữu: đăng xuất / đổi tài khoản thì dữ liệu cũ không còn hiển thị
  const [convState, setConvState] = useState<{ owner?: string; list: Conversation[] }>({ list: [] });
  const [msgState, setMsgState] = useState<{ owner?: string; map: Record<string, Message[]> }>({ map: {} });
  const conversations = useMemo(() => (convState.owner === myId ? convState.list : []), [convState, myId]);
  const messages = useMemo(() => (msgState.owner === myId ? msgState.map : {}), [msgState, myId]);
  const setConversations = useCallback(
    (fn: Conversation[] | ((list: Conversation[]) => Conversation[])) =>
      setConvState((s) => {
        const owner = myIdRef.current;
        const cur = s.owner === owner ? s.list : [];
        return { owner, list: typeof fn === 'function' ? fn(cur) : fn };
      }),
    [],
  );
  const setMessages = useCallback(
    (fn: (map: Record<string, Message[]>) => Record<string, Message[]>) =>
      setMsgState((s) => {
        const owner = myIdRef.current;
        return { owner, map: fn(s.owner === owner ? s.map : {}) };
      }),
    [],
  );
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const typingTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const convRef = useRef(conversations);
  useLayoutEffect(() => {
    convRef.current = conversations;
  });

  /** Server trả "from" là id người gửi; app dùng "me" cho tin của mình. */
  const norm = useCallback((m: Message): Message => (m.from === myIdRef.current ? { ...m, from: 'me' } : m), []);

  const loadConversations = useCallback(async () => {
    try {
      const list = await api.chat.conversations();
      setConversations(list.map((c) => ({ ...c, lastMessage: c.lastMessage && norm(c.lastMessage) })));
    } catch {
      /* giữ danh sách cũ khi mất mạng */
    }
  }, [norm, setConversations]);

  // Tải danh sách khi đăng nhập / đổi tài khoản
  useEffect(() => {
    if (!myId) return;
    let alive = true;
    api.chat
      .conversations()
      .then((list) => {
        const fix = (m?: Message) => (m && m.from === myId ? { ...m, from: 'me' } : m);
        if (alive) setConvState({ owner: myId, list: list.map((c) => ({ ...c, lastMessage: fix(c.lastMessage) })) });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [myId]);

  const upsertMessage = useCallback((m: Message) => {
    setMessages((all) => {
      const list = all[m.conversationId] ?? [];
      const i = list.findIndex((x) => x.id === m.id || (!!m.clientId && x.clientId === m.clientId));
      const next = i >= 0 ? list.map((x, k) => (k === i ? { ...m, uri: m.uri ?? x.uri } : x)) : [...list, m];
      return { ...all, [m.conversationId]: next };
    });
  }, [setMessages]);

  // ---------------- Realtime
  useEffect(() => {
    const offs = [
      realtime.on<Message & { clientId?: string }>('message:new', (raw) => {
        const m = norm(raw);
        upsertMessage(m);
        setConversations((list) => {
          if (!list.some((c) => c.id === m.conversationId)) {
            loadConversations();
            return list;
          }
          return list.map((c) =>
            c.id === m.conversationId
              ? { ...c, lastMessage: m, lastMessageAt: m.createdAt, unread: m.from === 'me' ? c.unread : c.unread + 1 }
              : c,
          );
        });
        if (m.from !== 'me') setTyping((t) => ({ ...t, [m.conversationId]: false }));
      }),
      realtime.on<{ conversationId: string; readAt: string }>('message:read', ({ conversationId, readAt }) => {
        setMessages((all) => {
          const list = all[conversationId];
          if (!list) return all;
          return {
            ...all,
            [conversationId]: list.map((m) => (m.from === 'me' && m.status === 'sent' && m.createdAt <= readAt ? { ...m, status: 'seen' } : m)),
          };
        });
      }),
      realtime.on<{ id: string; conversationId: string }>('message:deleted', ({ id, conversationId }) => {
        setMessages((all) => ({ ...all, [conversationId]: (all[conversationId] ?? []).filter((m) => m.id !== id) }));
        setConversations((list) => list.map((c) => (c.id === conversationId && c.lastMessage?.id === id ? { ...c, lastMessage: undefined } : c)));
      }),
      realtime.on<{ conversationId: string; typing: boolean }>('typing', ({ conversationId, typing: on }) => {
        setTyping((t) => ({ ...t, [conversationId]: on }));
        clearTimeout(typingTimers.current[conversationId]);
        // Tự tắt nếu không nhận được tín hiệu dừng
        if (on) typingTimers.current[conversationId] = setTimeout(() => setTyping((t) => ({ ...t, [conversationId]: false })), 6000);
      }),
      realtime.on<{ userId: string; online: boolean; lastSeen?: string }>('presence', ({ userId, online, lastSeen }) => {
        setConversations((list) => list.map((c) => (c.peerId === userId ? { ...c, online, lastSeen: lastSeen ?? c.lastSeen } : c)));
      }),
      realtime.onConnection((connected) => {
        if (connected && myIdRef.current) loadConversations();
      }),
    ];
    const timers = typingTimers.current;
    return () => {
      offs.forEach((off) => off());
      Object.values(timers).forEach(clearTimeout);
    };
  }, [norm, upsertMessage, loadConversations, setConversations, setMessages]);

  // ---------------- Tin nhắn
  /** Tải tin nhắn của một cuộc trò chuyện (gọi khi mở màn chat). */
  const load = useCallback(
    async (conversationId: string) => {
      if (!myId) return; // chờ khôi phục phiên đăng nhập; load đổi theo myId nên màn chat sẽ gọi lại
      try {
        const list = (await api.chat.messages(conversationId)).map(norm);
        setMessages((all) => {
          // Giữ các tin đang gửi chưa có trên server
          const pending = (all[conversationId] ?? []).filter((m) => m.status === 'sending' || m.status === 'failed');
          return { ...all, [conversationId]: [...list, ...pending] };
        });
        if (!convRef.current.some((c) => c.id === conversationId)) loadConversations();
      } catch {
        /* giữ tin cũ */
      }
    },
    [myId, norm, loadConversations, setMessages],
  );

  /** Gửi tin nhắn: hiện ngay trạng thái "đang gửi", tải tệp lên (nếu có) rồi gửi lên server. */
  const send = useCallback(
    async (conversationId: string, body: Outgoing) => {
      const clientId = tempId();
      const local: Message = { ...body, id: clientId, clientId, conversationId, from: 'me', createdAt: new Date().toISOString(), status: 'sending' };
      upsertMessage(local);
      try {
        let uri = body.uri;
        let meta: Partial<NewMessage> = {};
        if (isLocal(uri)) {
          const name = body.fileName ?? `${body.kind}-${Date.now()}${body.kind === 'voice' ? '.m4a' : body.kind === 'image' ? '.jpg' : ''}`;
          const type = body.mimeType ?? (body.kind === 'image' ? 'image/jpeg' : body.kind === 'voice' ? 'audio/m4a' : 'application/octet-stream');
          const up = await api.upload(uri!, name, type);
          uri = up.url;
          meta = { fileName: body.fileName ?? up.fileName, fileSize: body.fileSize ?? up.fileSize, mimeType: body.mimeType ?? up.mimeType };
        }
        const sent = await api.chat.send(conversationId, {
          kind: body.kind as NewMessage['kind'],
          text: text(body.text),
          uri,
          fileName: body.fileName,
          fileSize: body.fileSize,
          mimeType: body.mimeType,
          width: body.width,
          height: body.height,
          duration: body.duration,
          replyToId: body.replyTo?.id,
          replyPreview: body.replyTo?.preview,
          clientId,
          ...meta,
        });
        // Giữ đường dẫn cục bộ để hiển thị ngay, không phải tải lại ảnh vừa gửi
        upsertMessage({ ...norm(sent), uri: body.uri ?? sent.uri, clientId });
        setConversations((list) => list.map((c) => (c.id === conversationId ? { ...c, lastMessage: norm(sent), lastMessageAt: sent.createdAt } : c)));
      } catch {
        upsertMessage({ ...local, status: 'failed' });
      }
      return clientId;
    },
    [upsertMessage, norm, setConversations],
  );

  const addCallLog = useCallback(
    (conversationId: string, callType: 'voice' | 'video', durationSec: number) => {
      api.chat
        .callLog(conversationId, callType, durationSec)
        .then((m) => upsertMessage(norm(m)))
        .catch(() => {});
    },
    [upsertMessage, norm],
  );

  const remove = useCallback((id: string) => {
    let conversationId = '';
    setMessages((all) => {
      const next: Record<string, Message[]> = {};
      for (const [cid, list] of Object.entries(all)) {
        if (list.some((m) => m.id === id)) conversationId = cid;
        next[cid] = list.filter((m) => m.id !== id);
      }
      return next;
    });
    if (!id.startsWith('tmp'))
      api.chat.remove(id).catch(() => {
        if (conversationId) load(conversationId);
      });
  }, [load, setMessages]);

  const markRead = useCallback((conversationId: string) => {
    setConversations((list) =>
      list.some((c) => c.id === conversationId && c.unread > 0) ? list.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)) : list,
    );
    api.chat.read(conversationId).catch(() => {});
  }, [setConversations]);

  /** Báo cho người kia biết mình đang soạn tin. */
  const setComposing = useCallback((conversationId: string, on: boolean) => {
    realtime.emit('typing', { conversationId, typing: on });
  }, []);

  /** Mở (hoặc tạo) cuộc trò chuyện với một người; trả về id cuộc trò chuyện. */
  const openWith = useCallback(async (userId: string) => {
    const c = await api.chat.open(userId);
    setConversations((list) => (list.some((x) => x.id === c.id) ? list : [c, ...list]));
    return c.id;
  }, [setConversations]);

  const sorted = useMemo(
    () => [...conversations].sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? '')),
    [conversations],
  );

  const messagesOf = useCallback((id: string) => messages[id] ?? [], [messages]);
  const lastOf = useCallback(
    (id: string) => {
      const list = messages[id];
      return list?.length ? list[list.length - 1] : conversations.find((c) => c.id === id)?.lastMessage;
    },
    [messages, conversations],
  );

  return {
    conversations: sorted,
    byId: (id: string) => conversations.find((c) => c.id === id),
    messagesOf,
    lastOf,
    typing,
    load,
    reload: loadConversations,
    send,
    addCallLog,
    remove,
    markRead,
    setComposing,
    openWith,
    unreadTotal: conversations.reduce((n, c) => n + c.unread, 0),
  };
}

export type ChatStore = ReturnType<typeof useChatState>;
const Ctx = createContext<ChatStore | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const store = useChatState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useChat() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useChat must be used inside ChatProvider');
  return v;
}
