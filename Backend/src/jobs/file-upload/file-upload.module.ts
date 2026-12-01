import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { R2Service } from '@/shared/services/r2/r2.service';
import { FileUploadProcessor } from './file-upload.processor';
import { FileUploadService } from './file-upload.service';
import { UploadCompletionRegistry } from './upload-completion.registry';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'file-upload',
    }),
  ],
  providers: [
    FileUploadService,
    FileUploadProcessor,
    UploadCompletionRegistry,
    R2Service,
  ],
  exports: [FileUploadService, R2Service, UploadCompletionRegistry],
})
export class FileUploadModule {}
