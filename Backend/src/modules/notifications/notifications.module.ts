import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from '@/database/prisma/prisma.service';
import { NotificationsController } from './notifications.controller';
import { UserNotificationsService } from './notifications.service';

@Module({
  imports: [JwtModule],
  controllers: [NotificationsController],
  providers: [UserNotificationsService, PrismaService],
})
export class UserNotificationsModule {}
