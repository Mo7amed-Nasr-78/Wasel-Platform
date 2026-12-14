import { Module } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { ShipmentsController } from './shipments.controller';
import { PrismaService } from '@/database/prisma/prisma.service';
import { R2Service } from '@/shared/services/r2/r2.service';
import { NotificationsModule } from '@/jobs/notifications/notifications.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [NotificationsModule, PermissionsModule],
  controllers: [ShipmentsController],
  providers: [
    ShipmentsService,
    PrismaService,
    R2Service,
    JwtService,
  ],
})
export class ShipmentsModule {}
