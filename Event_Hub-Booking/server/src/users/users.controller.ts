import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import type { AuthUser } from '../common/current-user.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { Public } from '../common/public.decorator.js';
import { UsersService } from './users.service.js';

class UpdateMeDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) about?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) interests?: string[];
  @IsOptional() @IsString() @MaxLength(500) avatar?: string;
}

@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUser() u: AuthUser) {
    return this.users.me(u.id);
  }

  @Patch()
  update(@CurrentUser() u: AuthUser, @Body() b: UpdateMeDto) {
    return this.users.updateMe(u.id, b);
  }
}

/** /users/:id và /organizers/:id là cùng một tài nguyên: người tổ chức là một người dùng. */
@Controller(['users', 'organizers'])
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query('q') q?: string) {
    return this.users.list(u.id, q);
  }

  @Public() @Get(':id')
  profile(@Param('id') id: string, @CurrentUser() u?: AuthUser) {
    return this.users.profile(id, u?.id);
  }

  @Public() @Get(':id/events')
  events(@Param('id') id: string, @CurrentUser() u?: AuthUser) {
    return this.users.events(id, u?.id);
  }

  @Public() @Get(':id/reviews')
  reviews(@Param('id') id: string) {
    return this.users.reviews(id);
  }

  @Post(':id/follow')
  follow(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.users.follow(u.id, id);
  }

  @Delete(':id/follow')
  unfollow(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.users.unfollow(u.id, id);
  }
}
