import { PrismaService } from '@/database/prisma/prisma.service';
import { NotificationsService } from '@/jobs/notifications/notifications.service';
import type {
  UploadedFileResult,
  UploadCompletionHandler,
} from '@/jobs/file-upload/file-upload.types';
import { UploadCompletionRegistry } from '@/jobs/file-upload/upload-completion.registry';
import { R2Service } from '@/shared/services/r2/r2.service';
import { Injectable } from '@nestjs/common';
import { DocumentType } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import type { VerificationUploadCompletionData } from './verification-upload-completion.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseCompletionData(
  value: unknown,
): VerificationUploadCompletionData {
  const companyName = isRecord(value) ? value.companyName : undefined;

  if (
    !isRecord(value) ||
    typeof value.companyId !== 'string' ||
    (typeof companyName !== 'string' && companyName !== null) ||
    typeof value.verificationOrderId !== 'string' ||
    !Array.isArray(value.adminUserIds) ||
    value.adminUserIds.length === 0 ||
    !value.adminUserIds.every((id) => typeof id === 'string') ||
    !Array.isArray(value.files) ||
    value.files.length === 0
  ) {
    throw new Error('Invalid verification upload completion data');
  }

  const normalizedCompanyName: string | null =
    typeof companyName === 'string' ? companyName : null;

  const files = value.files.map((file) => {
    if (
      !isRecord(file) ||
      typeof file.documentType !== 'string' ||
      !Object.values(DocumentType).includes(file.documentType as DocumentType) ||
      typeof file.key !== 'string' ||
      !file.key
    ) {
      throw new Error('Invalid verification document upload metadata');
    }

    return {
      documentType: file.documentType as DocumentType,
      key: file.key,
    };
  });

  return {
    companyId: value.companyId,
    companyName: normalizedCompanyName,
    verificationOrderId: value.verificationOrderId,
    adminUserIds: value.adminUserIds,
    files,
  };
}

@Injectable()
export class VerificationUploadCompletionHandler
  implements UploadCompletionHandler
{
  readonly type = 'company-verification-documents';

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
    private readonly notificationsService: NotificationsService,
    registry: UploadCompletionRegistry,
  ) {
    registry.register(this);
  }

  async handle(data: unknown, uploadedFiles: UploadedFileResult[]) {
    let completionData: VerificationUploadCompletionData;

    try {
      completionData = parseCompletionData(data);
    } catch (error) {
      return this.cleanupUploadedFiles(uploadedFiles, error);
    }

    const existingOrder: { id: string } | null =
      await this.prisma.verificationOrder.findUnique({
        where: {
          id: completionData.verificationOrderId,
        },
        select: {
          id: true,
        },
      });

    if (!existingOrder) {
      try {
        const uploadsByKey = new Map(
          uploadedFiles.map((uploadedFile) => [uploadedFile.key, uploadedFile]),
        );
        const documentsToCreate: Prisma.VerificationDocumentCreateInput[] =
          completionData.files.map(({ documentType, key }) => {
            const uploadedFile = uploadsByKey.get(key);

            if (!uploadedFile) {
              throw new Error(`Upload result is missing for file key: ${key}`);
            }

            return {
              documentType,
              fileUrl: uploadedFile.url,
              company: {
                connect: {
                  id: completionData.companyId,
                },
              },
              verificationOrder: {
                connect: {
                  id: completionData.verificationOrderId,
                },
              },
            };
          });

        await this.prisma.$transaction([
          this.prisma.verificationOrder.create({
            data: {
              id: completionData.verificationOrderId,
              companyId: completionData.companyId,
            },
          }),
          ...documentsToCreate.map((document) =>
            this.prisma.verificationDocument.create({ data: document }),
          ),
        ]);
      } catch (error) {
        let orderAfterFailure: { id: string } | null;
        try {
          orderAfterFailure = await this.prisma.verificationOrder.findUnique({
            where: {
              id: completionData.verificationOrderId,
            },
            select: {
              id: true,
            },
          });
        } catch (checkError) {
          throw new AggregateError(
            [error, checkError],
            'Failed to determine whether verification records were committed',
          );
        }

        if (!orderAfterFailure) {
          return this.cleanupUploadedFiles(uploadedFiles, error);
        }
      }
    }

    await Promise.all(
      completionData.adminUserIds.map((adminId) =>
        this.notificationsService.sendNotificationToUser(adminId, {
          title: 'New company verification request',
          message: `${completionData.companyName ?? 'A company'} submitted documents for verification.`,
          type: 'COMPANY_VERIFICATION_ORDER_CREATED',
          verificationOrderId: completionData.verificationOrderId,
          companyId: completionData.companyId,
        }),
      ),
    );

    return { verificationOrderId: completionData.verificationOrderId };
  }

  private async cleanupUploadedFiles(
    uploadedFiles: UploadedFileResult[],
    originalError: unknown,
  ): Promise<never> {
    const cleanupResults = await Promise.allSettled(
      uploadedFiles.map(({ storageKey }) => this.r2.deleteFile(storageKey)),
    );
    const cleanupErrors = cleanupResults
      .filter((result) => result.status === 'rejected')
      .map((result) => result.reason);

    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [originalError, ...cleanupErrors],
        'Verification upload completion failed and uploaded files could not all be cleaned up',
      );
    }

    throw originalError;
  }
}
