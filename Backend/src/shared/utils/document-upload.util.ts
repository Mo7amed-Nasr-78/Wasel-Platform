import { R2Service } from '@/shared/services/r2/r2.service';

export type UploadedDocument = {
  url: string;
  attachmentType: 'Image' | 'File';
  name: string;
  extension: string;
  size: string;
};

type FileNameFactory = (file: Express.Multer.File) => string;

export async function uploadDocument(
  r2: R2Service,
  file: Express.Multer.File,
  directory: string,
  fileName = file.originalname,
): Promise<UploadedDocument> {
  const fileNameParts = file.originalname.split('.');
  const extension = fileNameParts.pop() ?? '';
  const name = fileNameParts.join('.');
  const type = file.mimetype.split('/')[0];

  const url = await r2.uploadFile(
    file,
    `${directory}/${Date.now()}-${fileName}`,
  );

  return {
    url,
    attachmentType: type === 'image' ? 'Image' : 'File',
    name,
    extension,
    size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
  };
}

export function uploadDocuments(
  r2: R2Service,
  files: Express.Multer.File[],
  directory: string,
  fileName?: FileNameFactory,
): Promise<UploadedDocument[]> {
  return Promise.all(
    files.map((file) =>
      uploadDocument(r2, file, directory, fileName?.(file) ?? file.originalname),
    ),
  );
}
