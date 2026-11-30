import { Module } from '@nestjs/common';
import { OffersService } from './offers.service';
import { OffersController } from './offers.controller';
import { PrismaService } from '@/database/prisma/prisma.service';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsModule } from '@/jobs/notifications/notifications.module';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
  imports: [JwtModule, NotificationsModule, PermissionsModule],
  providers: [OffersService, PrismaService],
  controllers: [OffersController],
})
export class OffersModule {}
