export type UploadFileInput = {
  file: Pick<Express.Multer.File, 'buffer' | 'mimetype'>;
  type: string;
  folder: string;
  key?: string;
};

export type UploadFileJobData = {
  files: {
    type: string;
    folder: string;
    key: string;
    mimetype: string;
    buffer: string;
  }[];
  completion?: {
    handler: string;
    data: unknown;
  };
};

export type UploadedFileResult = {
  type: string;
  folder: string;
  key: string;
  storageKey: string;
  url: string;
};

export interface UploadCompletionHandler {
  readonly type: string;
  handle(data: unknown, uploadedFiles: UploadedFileResult[]): Promise<unknown>;
}
