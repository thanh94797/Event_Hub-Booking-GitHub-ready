import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';

import type { AuthUser } from '../common/current-user.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { CallLogDto, OpenConversationDto, SendMessageDto } from './chat.dto.js';
import { ChatService } from './chat.service.js';

@Controller()
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('conversations')
  list(@CurrentUser() u: AuthUser) {
    return this.chat.conversations(u.id);
  }

  @Post('conversations')
  open(@CurrentUser() u: AuthUser, @Body() b: OpenConversationDto) {
    return this.chat.open(u.id, b.userId);
  }

  @Get('conversations/:id')
  get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.chat.conversation(u.id, id);
  }

  @Get('conversations/:id/messages')
  messages(@CurrentUser() u: AuthUser, @Param('id') id: string, @Query('before') before?: string, @Query('limit') limit?: string) {
    return this.chat.messages(u.id, id, before, limit ? Number(limit) : undefined);
  }

  @Post('conversations/:id/messages')
  send(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: SendMessageDto) {
    return this.chat.send(u.id, id, b);
  }

  @Post('conversations/:id/read')
  read(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.chat.markRead(u.id, id);
  }

  @Post('conversations/:id/calls')
  call(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: CallLogDto) {
    return this.chat.callLog(u.id, id, b);
  }

  @Delete('messages/:id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.chat.remove(u.id, id);
  }
}
