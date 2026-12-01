import { Injectable } from '@nestjs/common';
import type {
  UploadCompletionHandler,
  UploadedFileResult,
} from './file-upload.types';

@Injectable()
export class UploadCompletionRegistry {
  private readonly handlers = new Map<string, UploadCompletionHandler>();

  register(handler: UploadCompletionHandler) {
    if (this.handlers.has(handler.type)) {
      throw new Error(`Upload completion handler already registered: ${handler.type}`);
    }

    this.handlers.set(handler.type, handler);
  }

  has(type: string) {
    return this.handlers.has(type);
  }

  async handle(
    type: string,
    data: unknown,
    uploadedFiles: UploadedFileResult[],
  ) {
    const handler = this.handlers.get(type);

    if (!handler) {
      throw new Error(`Unsupported upload completion handler: ${type}`);
    }

    return handler.handle(data, uploadedFiles);
  }
}
