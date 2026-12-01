import type { DocumentType } from '@prisma/client';

export type VerificationUploadCompletionData = {
  companyId: string;
  companyName: string | null;
  verificationOrderId: string;
  adminUserIds: string[];
  files: {
    documentType: DocumentType;
    key: string;
  }[];
};
