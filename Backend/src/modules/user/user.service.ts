import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import {
  CompanyType,
  Invoice,
  Offer,
  Profile,
  Shipment,
  ShipmentStatus,
  User,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import {
  Permission,
  permissionsFor,
} from '../permissions/permissions.constants';
import {
  buildShipmentFilter,
  ShipmentQueryParams,
  buildUserFilter,
  UserQueryParams,
} from '@/shared/filters';
import { R2Service } from '@/shared/services/r2/r2.service';
import { UpdateUserDto } from './dto/updateUserDto';
import * as path from 'path';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
  ) {}

  private getR2KeyFromUrl(url: string): string {
    try {
      const pathname = new URL(url).pathname;
      return pathname.replace(/^\/+/, '');
    } catch {
      return '';
    }
  }

  async getUsers(query: UserQueryParams): Promise<User[]> {
    const { where, orderBy, skip, take } = buildUserFilter(query);

    const users = await this.prisma.user.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        profile: true,
        company: true,
      },
    });

    if (users.length < 1) {
      throw new HttpException('No Users Found', HttpStatus.NO_CONTENT);
    }

    return users;
  }

  // async verifyProfile(userId: string): Promise<Profile> {
  //   const user = await this.prisma.user.findUnique({
  //     where: {
  //       id: userId,
  //     },
  //     include: {
  //       profile: true,
  //     },
  //   });

  //   if (!user?.profile) {
  //     throw new HttpException('Account not found', HttpStatus.NO_CONTENT);
  //   }

  //   return this.prisma.profile.update({
  //     where: {
  //       id: user.profile.id,
  //     },
  //     data: {
  //       verify: true
  //     },
  //   });
  // }

  async updateUser(
    userId: string,
    data: UpdateUserDto,
    picture?: Express.Multer.File,
  ): Promise<{
    status: HttpStatus.OK,
    message: string,
    profile: Profile & {
      company_name: string | null;
      companyType: CompanyType | null;
      companyVerificationStatus: VerificationStatus;
    },
  }> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        profile: true,
        company: true,
      },
    });

    if (!user?.profile) {
      throw new HttpException('Account not found', HttpStatus.NOT_FOUND);
    }

    const { company_name, ...profileData } = data;

    let pictureUrl: string | undefined;
    let pictureOldKey: string | undefined;

    if (picture) {
      const ext = path.extname(picture.originalname);
      pictureUrl = await this.r2.uploadFile(
        picture,
        `users/${userId}/profile/${Date.now()}-picture${ext}`,
      );
      pictureOldKey = this.getR2KeyFromUrl(user.profile.picture);
    }

    const updatedProfile = await this.prisma.profile.update({
      where: {
        id: user.profile.id,
      },
      data: {
        ...profileData,
        ...(pictureUrl ? { picture: pictureUrl } : {}),
      },
    });

    let updatedCompany = user.company;
    if (company_name !== undefined) {
      const companyData = {
        ...(company_name !== undefined
          ? { companyName: company_name.trim() || null }
          : {}),
      };

      if (updatedCompany) {
        updatedCompany = await this.prisma.company.update({
          where: { id: updatedCompany.id },
          data: companyData,
        });
      }
    }

    if (pictureOldKey) {
      await this.r2.deleteFile(pictureOldKey);
    }

    return {
      status: HttpStatus.OK,
      message: "Profile has been updated successfully",
      profile: {
        ...updatedProfile,
        company_name: updatedCompany?.companyName ?? null,
        companyType: updatedCompany?.companyType ?? null,
        companyVerificationStatus:
          updatedCompany?.companyVerificationStatus ??
          VerificationStatus.PENDING,
      },
    };
  }

  async getUser(username: string, includePermissions = false): Promise<
    Profile & {
      company_name: string | null;
      companyType: CompanyType | null;
      companyVerificationStatus: VerificationStatus;
      permissions?: Permission[];
      stats: {
        total_shipments: number;
        pending_shipments: number;
        completed_shipments: number;
        rate: number;
      };
    }
  > {
    const profile = await this.prisma.profile.findUnique({
      where: {
        username,
      },
      include: {
        user: {
          select: {
            company: {
              select: {
                companyName: true,
                companyType: true,
                companyVerificationStatus: true,
              },
            },
          },
        },
      },
    });

    if (!profile) {
      throw new HttpException('Account not found', HttpStatus.NOT_FOUND);
    }

    const shipmentsCount = await this.prisma.shipment.count();
    const pendingShipmentsCount = await this.prisma.shipment.count({
      where: {
        status: ShipmentStatus.PENDING,
      },
    });
    const comShipmentsCount = await this.prisma.shipment.count({
      where: {
        status: ShipmentStatus.DELAYED,
      },
    });
    const { user, ...profileData } = profile;
    const company = user.company;

    const userData = {
      ...profileData,
      company_name: company?.companyName ?? null,
      companyType: company?.companyType ?? null,
      companyVerificationStatus:
        company?.companyVerificationStatus ?? VerificationStatus.PENDING,
      stats: {
        total_shipments: shipmentsCount,
        pending_shipments: pendingShipmentsCount,
        completed_shipments: comShipmentsCount,
        rate: 0,
      },
    };

    return includePermissions
      ? {
          ...userData,
          permissions: permissionsFor(
            profileData.role,
            company?.companyType ?? undefined,
          ),
        }
      : userData;
  }

  async getUserShipments(
    userId: string,
    role: UserRole,
    companyType: CompanyType,
    query?: ShipmentQueryParams,
  ): Promise<Shipment[] | HttpException> {
    const {
      where: baseWhere,
      orderBy,
      skip,
      take,
    } = buildShipmentFilter(query || {});

    let res = [];

    if (CompanyType.MANUFACTURER.includes(companyType)) {
      const shipments = await this.prisma.shipment.findMany({
        where: { ...baseWhere, company: { userId } },
        orderBy,
        skip,
        take,
      });

      res = shipments;
    }

    if (
      CompanyType.TRANSPORTATION.includes(companyType)
    ) {
      const shipments = await this.prisma.shipment.findMany({
        where: { ...baseWhere, acceptedOffer: { company: { userId } } },
        orderBy,
        skip,
        take,
        include: {
          acceptedOffer: {
            select: {
              id: true,
              price: true,
              proposal: true,
              createdAt: true,
            },
          },
        },
      });

      res = shipments;
    }

    if (UserRole.ADMIN.includes(role)) {
      const shipments = await this.prisma.shipment.findMany({
        where: baseWhere,
        orderBy,
        skip,
        take,
      });

      res = shipments;
    }

    if (res.length === 0) {
      throw new HttpException('No shipments found', HttpStatus.NO_CONTENT);
    }

    return res;
  }

  async getUserOffers(
    userId: string,
    role: UserRole,
    companyType: CompanyType
  ): Promise<Offer[] | HttpException> {
    // "ADMIN" | "MANUFACTURER" | "CARRIER_COMPANY" | "INDEPENDENT_CARRIER"
    let res = [];

    if (CompanyType.TRANSPORTATION.includes(companyType)) {
      const offers = await this.prisma.offer.findMany({
        where: {
          company: {
            userId,
          },
        },
      });

      if (offers.length < 1) {
        throw new HttpException('Offers not found', HttpStatus.NO_CONTENT);
      }

      res = offers;
    }

    if (CompanyType.MANUFACTURER.includes(companyType)) {
      const offers = await this.prisma.offer.findMany({
        where: {
          shipment: {
            company: {
              userId,
            },
          },
        },
      });

      if (offers.length < 1) {
        throw new HttpException('Offers not found', HttpStatus.NO_CONTENT);
      }

      res = offers;
    }

    if (UserRole.ADMIN.includes(role)) {
      const offers = await this.prisma.offer.findMany({});

      if (offers.length < 1) {
        throw new HttpException('Offers not found', HttpStatus.NO_CONTENT);
      }

      res = offers;
    }

    return res;
  }

  async getUserInvoices(username: string, companyType: CompanyType): Promise<Invoice[]> {
    const profile = await this.prisma.profile.findUnique({
      where: {
        username,
      },
      select: {
        userId: true,
      },
    });

    if (!profile) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    const company = await this.prisma.company.findUnique({
      where: {
        userId: profile.userId,
      },
      select: {
        id: true,
      },
    });

    if (!company) {
      throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
    }

    const invoices = await this.prisma.invoice.findMany({
      where: {
        ...(CompanyType.TRANSPORTATION.includes(companyType)
          ? { carrierId: company.id }
          : {}),
        ...(CompanyType.MANUFACTURER.includes(companyType)
          ? { companyId: company.id }
          : {}),
      },
      include: {
        shipment: true,
      },
    });

    if (!invoices.length) {
      throw new HttpException('Invoices not found', HttpStatus.NOT_FOUND);
    }

    return invoices;
  }

  async deleteUser(userId: string): Promise<{
    statusCode: number;
    message: string;
  }> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new HttpException('Account not found', HttpStatus.NOT_FOUND);
    }

    await this.prisma.user.delete({
      where: {
        id: userId,
      },
      include: {
        company: {
          include: {
            offers: true,
            shipments: true,
          },
        },
      },
    });

    return {
      statusCode: 200,
      message: 'account deleted successfully',
    };
  }
}
