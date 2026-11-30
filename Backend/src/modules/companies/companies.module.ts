import { Module } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { R2Service } from '@/shared/services/r2/r2.service';
import { NotificationsModule } from '@/jobs/notifications/notifications.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [PrismaModule, PermissionsModule, NotificationsModule],
  controllers: [CompaniesController],
  providers: [CompaniesService, R2Service, JwtService],
})
export class CompaniesModule {}
