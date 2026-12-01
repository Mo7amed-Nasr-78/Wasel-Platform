import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DocumentType,
  UserRole,
  VerificationOrderStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { randomUUID } from 'node:crypto';
import { FileUploadService } from '@/jobs/file-upload/file-upload.service';
import type { UploadFileInput } from '@/jobs/file-upload/file-upload.types';
import { ReviewVerificationDocumentDto } from './dto/review-verification-document.dto';
import { buildVerificationOrderFilter } from '@/shared/filters';
import type { VerificationOrderQueryParams } from '@/shared/filters';
import { R2Service } from '@/shared/services/r2/r2.service';

type ReplacementUpload = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
};

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
    private readonly r2: R2Service,
  ) {}

  getCompanies() {
    return this.prisma.company.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                username: true,
                first_name: true,
                last_name: true,
                phone: true,
              },
            },
          },
        },
        verificationOrders: {
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            verificationDocuments: true,
          },
        },
      },
    });
  }

  async verifyCompany(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: {
        id: companyId,
      },
      select: {
        id: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return this.prisma.company.update({
      where: {
        id: companyId,
      },
      data: {
        companyVerificationStatus: VerificationStatus.VERIFIED,
      },
    });
  }

  getVerificationOrders(filters: VerificationOrderQueryParams = {}) {
    const { where, orderBy } = buildVerificationOrderFilter(filters);

    return this.prisma.verificationOrder.findMany({
      where,
      orderBy,
      include: {
        company: {
          select: {
            id: true,
            companyName: true,
            companyType: true,
            companyVerificationStatus: true,
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    username: true,
                    first_name: true,
                    last_name: true,
                    phone: true,
                  },
                },
              },
            },
          },
        },
        verificationDocuments: {
          orderBy: {
            uploadedAt: 'desc',
          },
        },
      },
    });
  }

  getCurrentVerificationOrder(userId: string) {
    return this.prisma.verificationOrder.findFirst({
      where: {
        company: {
          userId,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        verificationDocuments: {
          orderBy: {
            uploadedAt: 'desc',
          },
        },
      },
    });
  }

  async replaceRejectedVerificationDocument(
    userId: string,
    documentId: string,
    file: ReplacementUpload,
  ) {
    if (!file) {
      throw new BadRequestException('A replacement document is required');
    }

    const document = await this.prisma.verificationDocument.findUnique({
      where: {
        id: documentId,
      },
      include: {
        company: {
          select: {
            id: true,
            userId: true,
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException('Verification document not found');
    }

    if (document.company.userId !== userId) {
      throw new ForbiddenException(
        'You cannot replace this verification document',
      );
    }

    if (document.status !== VerificationStatus.REJECTED) {
      throw new BadRequestException(
        'Only rejected verification documents can be replaced',
      );
    }

    const oldKey = this.getR2KeyFromUrl(document.fileUrl);
    const extension = file.originalname.split('.').pop();
    const newKey = `companies/${document.companyId}/verification-orders/${document.verificationOrderId}/${document.documentType}-${randomUUID()}${extension ? `.${extension}` : ''}`;

    const newUrl = await this.r2.uploadFile(file, newKey);

    let updatedDocument;

    try {
      updatedDocument = await this.prisma.$transaction(async (transaction) => {
        const updated = await transaction.verificationDocument.update({
          where: {
            id: document.id,
          },
          data: {
            fileUrl: newUrl,
            status: VerificationStatus.PENDING,
            rejectionReason: null,
            verifiedAt: null,
            uploadedAt: new Date(),
          },
        });

        await transaction.verificationOrder.update({
          where: {
            id: document.verificationOrderId,
          },
          data: {
            status: VerificationOrderStatus.PENDING,
          },
        });

        return updated;
      });
    } catch (error) {
      await this.r2.deleteFile(newKey);
      throw error;
    }

    await this.r2.deleteFile(oldKey);
    return updatedDocument;
  }

  private getR2KeyFromUrl(url: string): string {
    try {
      return new URL(url).pathname.replace(/^\/+/, '');
    } catch {
      throw new BadRequestException('Invalid verification document file URL');
    }
  }

  async reviewVerificationDocument(
    documentId: string,
    dto: ReviewVerificationDocumentDto,
  ) {
    const document = await this.prisma.verificationDocument.findUnique({
      where: {
        id: documentId,
      },
      select: {
        id: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Verification document not found');
    }

    return this.prisma.verificationDocument.update({
      where: {
        id: documentId,
      },
      data: {
        status: dto.status,
        rejectionReason:
          dto.status === VerificationStatus.REJECTED
            ? dto.rejectionReason
            : null,
        verifiedAt:
          dto.status === VerificationStatus.VERIFIED ? new Date() : null,
      },
    });
  }

  async createVerificationOrder(
    userId: string,
    files: Partial<Record<DocumentType, Express.Multer.File[]>>,
  ) {
    const documentFiles = Object.values(DocumentType).flatMap((documentType) =>
      (files?.[documentType] ?? []).map((file) => ({
        documentType,
        file,
      })),
    );

    if (documentFiles.length === 0) {
      throw new BadRequestException('At least one document is required');
    }

    const company = await this.findCompany(userId);
    const adminUsers = await this.prisma.user.findMany({
      where: {
        profile: {
          is: {
            role: UserRole.ADMIN,
          },
        },
        company: {
          isNot: null,
        },
      },
      select: {
        id: true,
      },
    });

    if (adminUsers.length === 0) {
      throw new ServiceUnavailableException(
        'No admin account is available to receive verification notifications',
      );
    }

    const verificationOrderId = randomUUID();
    const folder = `companies/${company.id}/verification-orders/${verificationOrderId}`;
    const documentUploads = documentFiles.map(({ documentType, file }) => ({
      documentType,
      file,
      key: randomUUID(),
    }));
    const uploadFiles: UploadFileInput[] = documentUploads.map(
      ({ documentType, file, key }) => ({
        file,
        type: documentType,
        folder,
        key,
      }),
    );
    const job = await this.fileUploadService.enqueueUploads(uploadFiles, {
      handler: 'company-verification-documents',
      data: {
        companyId: company.id,
        companyName: company.companyName,
        verificationOrderId,
        adminUserIds: adminUsers.map((admin) => admin.id),
        files: documentUploads.map(({ documentType, key }) => ({
          documentType,
          key,
        })),
      },
    });

    return {
      verificationOrderId,
      jobId: job.id,
      status: 'PROCESSING',
    };
  }

  private async findCompany(userId: string) {
    const company = await this.prisma.company.findUnique({
      where: {
        userId,
      },
      select: {
        id: true,
        companyName: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found for authenticated user');
    }

    return company;
  }
}
