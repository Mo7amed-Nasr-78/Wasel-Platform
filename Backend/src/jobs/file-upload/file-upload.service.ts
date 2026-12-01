import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';
import type {
  UploadedFileResult,
  UploadFileInput,
  UploadFileJobData,
} from './file-upload.types';

export type UploadCompletion = {
  handler: string;
  data: unknown;
};

@Injectable()
export class FileUploadService {
  constructor(
    @InjectQueue('file-upload')
    private readonly fileUploadQueue: Queue<
      UploadFileJobData,
      UploadedFileResult[]
    >,
  ) {}

  private createJobData(
    files: UploadFileInput[],
    completion?: UploadCompletion,
  ): UploadFileJobData {
    if (files.length === 0) {
      throw new Error('At least one file is required for an upload job');
    }

    return {
      files: files.map(({ file, type, folder, key }) => {
        const normalizedFolder = folder.replace(/^\/+|\/+$/g, '');

        if (!type.trim() || !normalizedFolder) {
          throw new Error('Each uploaded file requires a type and folder');
        }

        return {
          type: type.trim(),
          folder: normalizedFolder,
          key: key?.trim() || randomUUID(),
          mimetype: file.mimetype,
          buffer: file.buffer.toString('base64'),
        };
      }),
      completion,
    };
  }

  enqueueUploads(files: UploadFileInput[], completion?: UploadCompletion) {
    return this.fileUploadQueue.add(
      'upload-files',
      this.createJobData(files, completion),
      {
        attempts: 1,
        removeOnComplete: {
          age: 3600,
          count: 1000,
        },
        removeOnFail: {
          age: 24 * 3600,
        },
      },
    );
  }

  async getUploadJob(jobId: string) {
    const job = await this.fileUploadQueue.getJob(jobId);

    if (!job) {
      return null;
    }

    return {
      jobId: job.id,
      state: await job.getState(),
      result: job.returnvalue,
      failedReason: job.failedReason,
    };
  }
}
