import { R2Service } from '@/shared/services/r2/r2.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import type {
  UploadedFileResult,
  UploadFileJobData,
} from './file-upload.types';
import { UploadCompletionRegistry } from './upload-completion.registry';

@Processor('file-upload')
export class FileUploadProcessor extends WorkerHost {
  constructor(
    private readonly r2: R2Service,
    private readonly completionRegistry: UploadCompletionRegistry,
  ) {
    super();
  }

  async process(job: Job<UploadFileJobData>): Promise<UploadedFileResult[]> {
    if (job.name !== 'upload-files') {
      throw new Error(`Unsupported file upload job: ${job.name}`);
    }

    if (
      job.data.completion &&
      !this.completionRegistry.has(job.data.completion.handler)
    ) {
      throw new Error(
        `Unsupported upload completion handler: ${job.data.completion.handler}`,
      );
    }

    const uploaded: UploadedFileResult[] = [];
    const uploadedKeys: string[] = [];

    try {
      for (const { type, folder, key, mimetype, buffer } of job.data.files) {
        if (!type || !folder || !key) {
          throw new Error('Each uploaded file requires a type, folder, and key');
        }

        const storageKey = `${folder}/${type}/${key}`;
        uploadedKeys.push(storageKey);
        const result: UploadedFileResult = {
          type,
          folder,
          key,
          storageKey,
          url: await this.r2.uploadFile(
            {
              buffer: Buffer.from(buffer, 'base64'),
              mimetype,
            },
            storageKey,
          ),
        };
        uploaded.push(result);
      }

    } catch (error) {
      const cleanupResults = await Promise.allSettled(
        uploadedKeys.map((storageKey) => this.r2.deleteFile(storageKey)),
      );
      const cleanupErrors = cleanupResults
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason);

      if (cleanupErrors.length > 0) {
        throw new AggregateError(
          [error, ...cleanupErrors],
          'File upload failed and uploaded files could not all be cleaned up',
        );
      }

      throw error;
    }

    if (job.data.completion) {
      await this.completionRegistry.handle(
        job.data.completion.handler,
        job.data.completion.data,
        uploaded,
      );
    }

    return uploaded;
  }
}
