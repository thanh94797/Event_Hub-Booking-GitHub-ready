import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { config } from '../config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { ChatService } from './chat.service.js';

type Authed = Socket & { data: { userId?: string } };

/** Sự kiện tín hiệu cuộc gọi được chuyển tiếp nguyên vẹn tới người kia (WebRTC signaling). */
const CALL_EVENTS = ['call:invite', 'call:accept', 'call:reject', 'call:end', 'call:signal'] as const;

/**
 * Socket.IO (cùng cổng với HTTP). App kết nối với `auth: { token: <access token> }`.
 *
 * Server → app: message:new, message:read, message:deleted, typing, presence, notification:new,
 *               call:invite, call:accept, call:reject, call:end, call:signal
 * App → server: typing { conversationId, typing }, call:* { conversationId, callId, ... }
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly log = new Logger('Socket');

  constructor(
    private readonly jwt: JwtService,
    private readonly rt: RealtimeService,
    private readonly chat: ChatService,
    private readonly prisma: PrismaService,
  ) {}

  afterInit(server: Server) {
    this.rt.attach(server);
  }

  async handleConnection(client: Authed) {
    const raw = (client.handshake.auth as { token?: string })?.token ?? client.handshake.query.token;
    const token = typeof raw === 'string' ? raw.replace(/^Bearer /, '') : '';
    try {
      const p = await this.jwt.verifyAsync<{ sub: string }>(token, { secret: config.jwtSecret });
      client.data.userId = p.sub;
      await client.join(`user:${p.sub}`);
      if (this.rt.connected(p.sub)) await this.presence(p.sub, true);
    } catch {
      client.emit('error', { message: 'errors.unauthorized' });
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Authed) {
    const id = client.data.userId;
    if (!id || !this.rt.disconnected(id)) return;
    await this.prisma.user.update({ where: { id }, data: { lastSeenAt: new Date() } }).catch(() => {});
    await this.presence(id, false);
  }

  private async presence(userId: string, online: boolean) {
    try {
      const contacts = await this.chat.contacts(userId);
      this.rt.toUsers(contacts, 'presence', { userId, online, lastSeen: online ? undefined : new Date().toISOString() });
    } catch (e) {
      this.log.warn(`presence: ${String(e)}`);
    }
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: Authed, @MessageBody() body: { conversationId?: string; typing?: boolean }) {
    const userId = client.data.userId;
    if (!userId || !body?.conversationId) return;
    const peers = await this.chat.peers(userId, body.conversationId).catch(() => []);
    this.rt.toUsers(peers, 'typing', { conversationId: body.conversationId, userId, typing: !!body.typing });
  }

  /** Chuyển tiếp tín hiệu cuộc gọi tới thành viên còn lại của hội thoại. */
  private async relay(client: Authed, event: (typeof CALL_EVENTS)[number], body: { conversationId?: string } & Record<string, unknown>) {
    const userId = client.data.userId;
    if (!userId || !body?.conversationId) return { ok: false };
    const peers = await this.chat.peers(userId, body.conversationId).catch(() => [] as string[]);
    this.rt.toUsers(peers, event, { ...body, from: userId });
    return { ok: peers.length > 0, online: peers.some((p) => this.rt.isOnline(p)) };
  }

  @SubscribeMessage('call:invite')
  callInvite(@ConnectedSocket() c: Authed, @MessageBody() b: { conversationId?: string }) {
    return this.relay(c, 'call:invite', b);
  }

  @SubscribeMessage('call:accept')
  callAccept(@ConnectedSocket() c: Authed, @MessageBody() b: { conversationId?: string }) {
    return this.relay(c, 'call:accept', b);
  }

  @SubscribeMessage('call:reject')
  callReject(@ConnectedSocket() c: Authed, @MessageBody() b: { conversationId?: string }) {
    return this.relay(c, 'call:reject', b);
  }

  @SubscribeMessage('call:end')
  callEnd(@ConnectedSocket() c: Authed, @MessageBody() b: { conversationId?: string }) {
    return this.relay(c, 'call:end', b);
  }

  @SubscribeMessage('call:signal')
  callSignal(@ConnectedSocket() c: Authed, @MessageBody() b: { conversationId?: string }) {
    return this.relay(c, 'call:signal', b);
  }
}
