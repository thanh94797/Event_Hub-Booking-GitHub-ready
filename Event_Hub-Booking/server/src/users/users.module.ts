import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { MeController, UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({ imports: [NotificationsModule], controllers: [MeController, UsersController], providers: [UsersService], exports: [UsersService] })
export class UsersModule {}
