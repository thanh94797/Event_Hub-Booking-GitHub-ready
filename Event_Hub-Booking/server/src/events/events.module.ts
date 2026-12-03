import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { BookmarksController, EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({ imports: [NotificationsModule], controllers: [BookmarksController, EventsController], providers: [EventsService], exports: [EventsService] })
export class EventsModule {}
