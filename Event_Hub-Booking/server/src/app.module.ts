import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';

import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { JwtAuthGuard } from './common/jwt-auth.guard.js';
import { config } from './config.js';
import { EventsModule } from './events/events.module.js';
import { MetaController } from './meta/meta.controller.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { UploadsController } from './uploads/uploads.controller.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    JwtModule.register({ global: true, secret: config.jwtSecret }),
    PrismaModule,
    RealtimeModule,
    AuthModule,
    UsersModule,
    EventsModule,
    TicketsModule,
    NotificationsModule,
    ChatModule,
  ],
  controllers: [MetaController, UploadsController],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
