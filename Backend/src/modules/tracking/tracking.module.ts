import { Module } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { PermissionsModule } from '@/modules/permissions/permissions.module';
import { TrackingController } from './tracking.controller';
import { TrackingGateway } from './tracking.gateway';
import { TrackingService } from './tracking.service';

@Module({
  imports: [JwtModule, PermissionsModule, PrismaModule],
  controllers: [TrackingController],
  providers: [TrackingGateway, TrackingService, JwtService],
})
export class TrackingModule {}
