import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import type { AuthUser } from '../common/current-user.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { TicketsService } from './tickets.service.js';

class BookDto {
  @IsString() eventId: string;
  /** Tối đa 10 vé mỗi lần (giống BookingSheet) */
  @IsInt() @Min(1) @Max(10) quantity: number;
  @IsOptional() @IsIn(['mock']) provider?: 'mock';
}

@Controller()
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get('me/tickets')
  mine(@CurrentUser() u: AuthUser) {
    return this.tickets.mine(u.id);
  }

  @Post('tickets')
  book(@CurrentUser() u: AuthUser, @Body() b: BookDto) {
    return this.tickets.book(u.id, b.eventId, b.quantity, b.provider);
  }

  @Get('tickets/:id')
  get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.tickets.get(u.id, id);
  }

  @Delete('tickets/:id')
  cancel(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.tickets.cancel(u.id, id);
  }
}
