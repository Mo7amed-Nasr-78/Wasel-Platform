import { Module } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { BullModule } from '@nestjs/bullmq';
import { JwtService } from '@nestjs/jwt';
import { NotificationProcessor } from './notifications.processor';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '@/database/prisma/prisma.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'notification',
    }),
  ],
  providers: [
    NotificationsGateway,
    NotificationsService,
    JwtService,
    NotificationProcessor,
    PrismaService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
