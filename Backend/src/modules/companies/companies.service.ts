import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DocumentType,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import type { VerificationDocument } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/database/prisma/prisma.service';
import { R2Service } from '@/shared/services/r2/r2.service';
import { NotificationsService } from '@/jobs/notifications/notifications.service';
import { ReviewVerificationDocumentDto } from './dto/review-verification-document.dto';
import { buildVerificationOrderFilter } from '@/shared/filters';
import type { VerificationOrderQueryParams } from '@/shared/filters';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
    private readonly notificationsService: NotificationsService,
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
    const documentFiles = Object.values(DocumentType).flatMap(
      (documentType) =>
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

    const order = await this.prisma.verificationOrder.create({
      data: {
        companyId: company.id,
      },
      select: {
        id: true,
      },
    });

    const uploadedKeys: string[] = [];
    let documents: VerificationDocument[];

    try {
      const documentsToCreate: {
        companyId: string;
        verificationOrderId: string;
        documentType: DocumentType;
        fileUrl: string;
      }[] = [];

      for (const { documentType, file } of documentFiles) {
        const key = `companies/${company.id}/verification-orders/${order.id}/${documentType}/${randomUUID()}`;
        const fileUrl = await this.r2.uploadFile(file, key);
        uploadedKeys.push(key);

        documentsToCreate.push({
          companyId: company.id,
          verificationOrderId: order.id,
          documentType,
          fileUrl,
        });
      }

      console.log(documentsToCreate);

      documents = await this.prisma.$transaction(
        documentsToCreate.map((data) =>
          this.prisma.verificationDocument.create({
            data: {
              documentType: data.documentType,
              fileUrl: data.fileUrl,
              company: {
                connect: {
                  id: data.companyId
                }
              },
              verificationOrder: {
                connect: {
                  id: data.verificationOrderId
                }
              }
            }
          }),
        ),
      );
    } catch (error) {
      const cleanupResults = await Promise.allSettled(
        [
          ...uploadedKeys.map((key) => this.r2.deleteFile(key)),
          this.prisma.verificationOrder.delete({
            where: {
              id: order.id,
            },
          }),
        ],
      );
      const cleanupErrors = cleanupResults
        .filter((result) => result.status === 'rejected')
        .map((result) => result.reason);

      if (cleanupErrors.length > 0) {
        throw new AggregateError(
          [error, ...cleanupErrors],
          'Failed to create verification order and clean up related data',
        );
      }

      throw error;
    }

    await Promise.all(
      adminUsers.map((admin) =>
        this.notificationsService.sendNotificationToUser(admin.id, {
          title: 'New company verification request',
          message: `${company.companyName ?? 'A company'} submitted documents for verification.`,
          type: 'COMPANY_VERIFICATION_ORDER_CREATED',
          verificationOrderId: order.id,
          companyId: company.id,
        }),
      ),
    );

    return {
      verificationOrderId: order.id,
      documents,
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
