import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/notifications.module.js';
import { PaymentsService } from './payments.service.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

@Module({ imports: [NotificationsModule], controllers: [TicketsController], providers: [TicketsService, PaymentsService] })
export class TicketsModule {}
