import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { IsBoolean } from 'class-validator';

import type { AuthUser } from '../common/current-user.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { NotificationsService } from './notifications.service.js';

class RespondDto {
  @IsBoolean() accept: boolean;
}

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifs: NotificationsService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.notifs.list(u.id);
  }

  @Post('restore')
  restore(@CurrentUser() u: AuthUser) {
    return this.notifs.restore(u.id);
  }

  @Post(':id/respond')
  respond(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: RespondDto) {
    return this.notifs.respond(u.id, id, b.accept);
  }

  @Delete(':id')
  hide(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.notifs.hide(u.id, id);
  }

  @Delete()
  clear(@CurrentUser() u: AuthUser) {
    return this.notifs.clear(u.id);
  }
}
