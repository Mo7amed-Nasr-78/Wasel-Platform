import { Module } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { NotificationsModule } from '@/jobs/notifications/notifications.module';
import { FileUploadModule } from '@/jobs/file-upload/file-upload.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { JwtService } from '@nestjs/jwt';
import { VerificationUploadCompletionHandler } from './verification-upload-completion.handler';
import { R2Service } from '@/shared/services/r2/r2.service';

@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    PermissionsModule,
    FileUploadModule,
  ],
  controllers: [CompaniesController],
  providers: [
    CompaniesService,
    VerificationUploadCompletionHandler,
    R2Service,
    JwtService,
  ],
})
export class CompaniesModule {}
