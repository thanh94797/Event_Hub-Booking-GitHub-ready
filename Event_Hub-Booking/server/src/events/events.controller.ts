import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';

import type { AuthUser } from '../common/current-user.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { Public } from '../common/public.decorator.js';
import { CreateEventDto, InviteDto, ListEventsQuery, ReviewDto, UpdateEventDto } from './events.dto.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Public() @Get()
  list(@Query() q: ListEventsQuery, @CurrentUser() u?: AuthUser) {
    return this.events.list(q, u?.id);
  }

  @Public() @Get(':id')
  get(@Param('id') id: string, @CurrentUser() u?: AuthUser) {
    return this.events.get(id, u?.id);
  }

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() b: CreateEventDto) {
    return this.events.create(u.id, b);
  }

  @Patch(':id')
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: UpdateEventDto) {
    return this.events.update(u.id, id, b);
  }

  @Delete(':id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.events.remove(u.id, id);
  }

  @Put(':id/bookmark')
  bookmark(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.events.bookmark(u.id, id);
  }

  @Delete(':id/bookmark')
  unbookmark(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.events.unbookmark(u.id, id);
  }

  @Post(':id/invites')
  invite(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: InviteDto) {
    return this.events.invite(u.id, id, b.userIds);
  }

  @Post(':id/reviews')
  review(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() b: ReviewDto) {
    return this.events.review(u.id, id, b);
  }
}

@Controller('me/bookmarks')
export class BookmarksController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.events.bookmarks(u.id);
  }
}
