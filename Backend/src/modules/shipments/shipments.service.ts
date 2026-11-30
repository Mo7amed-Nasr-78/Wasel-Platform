import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import {
  Offer,
  Shipment,
  ShipmentStatus,
  DriverStatus,
  TruckStatus,
  VerificationStatus,
  CompanyType,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { R2Service } from '@/shared/services/r2/r2.service';
import { ShipmentAttachments } from '@/shared/interfaces/interfaces';
import { buildShipmentFilter } from '@/shared/filters';
import { NotificationsService } from '@/jobs/notifications/notifications.service';
import { Decimal } from '@prisma/client/runtime/library';
import { uploadDocuments } from '@/shared/utils/document-upload.util';

type CompanyProfile = {
  id: string;
  companyName: string | null;
  userId: string;
  user: {
    profile: {
      id: string;
      username: string;
      first_name: string | null;
      last_name: string | null;
      picture: string | null;
    } | null;
  };
};

function profileFromCompany(company: CompanyProfile | null) {
  if (!company?.user.profile) return null;

  return {
    ...company.user.profile,
    userId: company.userId,
    companyId: company.id,
    company_name: company.companyName,
  };
}

@Injectable()
export class ShipmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly R2Service: R2Service,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getShipment(shipmentId: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: {
        id: shipmentId,
      },
      include: {
        company: {
          select: {
            id: true,
            companyName: true,
            userId: true,
            user: {
              select: {
                profile: {
                  select: {
                    id: true,
                    username: true,
                    first_name: true,
                    last_name: true,
                    picture: true,
                  },
                },
              },
            },
          },
        },
        attachments: true,
        acceptedOffer: {
          include: {
            company: {
              select: {
                id: true,
                companyName: true,
                userId: true,
                user: {
                  select: {
                    profile: {
                      select: {
                        id: true,
                        username: true,
                        first_name: true,
                        last_name: true,
                        picture: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        assignedDriver: {
          select: {
            first_name: true,
            last_name: true,
          },
        },
        assignedTruck: {
          select: {
            truck_num: true,
            truck_type: true,
            truck_model: true,
          },
        },
      },
    });

    if (!shipment) {
      throw new HttpException('Shipment not found', HttpStatus.NO_CONTENT);
    }

    return {
      ...shipment,
      profile: profileFromCompany(shipment.company),
      acceptedOffer: shipment.acceptedOffer
        ? {
            ...shipment.acceptedOffer,
            profile: profileFromCompany(shipment.acceptedOffer.company),
          }
        : null,
    };
  }

  async getShipments(query) {
    const { where, orderBy, skip, take } = buildShipmentFilter(query);

    const [shipments, total] = await this.prisma.$transaction([
      this.prisma.shipment.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          attachments: {
            select: {
              attachmentType: true,
              url: true,
            },
          },
          company: {
            select: {
              id: true,
              companyName: true,
              userId: true,
              user: {
                select: {
                  profile: {
                    select: {
                      id: true,
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.shipment.count({ where }),
    ]);

    if (shipments.length < 1) {
      throw new HttpException('Shipments not found', HttpStatus.NO_CONTENT);
    }

    return {
      total,
      shipments: shipments.map((shipment) => ({
        ...shipment,
        profile: profileFromCompany(shipment.company),
      })),
    };
  }

  async getShipmentOffers(user, shipmentId): Promise<Offer[]> {
    const { sub: userId, role, companyType } = user;

    let offers = [];

    if (companyType === CompanyType.TRANSPORTATION) {
      const res = await this.prisma.offer.findMany({
        where: {
          shipmentId,
          company: {
            userId,
          },
        },
        include: {
          company: {
            select: {
              id: true,
              companyName: true,
              userId: true,
              user: {
                select: {
                  profile: {
                    select: {
                      id: true,
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            },
          },
          shipment: true,
        },
      });

      offers = res;
    }

    if (companyType === CompanyType.MANUFACTURER || role === UserRole.ADMIN) {
      const res = await this.prisma.offer.findMany({
        where: {
          shipmentId,
        },
        include: {
          company: {
            select: {
              id: true,
              companyName: true,
              userId: true,
              user: {
                select: {
                  profile: {
                    select: {
                      id: true,
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            },
          },
          shipment: true,
        },
      });

      offers = res;
    }

    if (offers.length < 1) {
      throw new HttpException(
        'Shipment has no offers yet',
        HttpStatus.NO_CONTENT,
      );
    }

    return offers.map((offer) => ({
      ...offer,
      profile: profileFromCompany(offer.company),
    }));
  }

  async createShipment(
    user,
    data: CreateShipmentDto,
    shipmentAttachments: ShipmentAttachments,
  ) {
    const { sub, companyVerificationStatus, companyType } = user;

    const company = await this.prisma.company.findUnique({
      where: {
        userId: sub,
      },
    });

    if (!company) {
      throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
    }

    if (!companyVerificationStatus)
      throw new HttpException(
        'You need to verify your account first',
        HttpStatus.BAD_REQUEST,
      );

    if (!CompanyType.MANUFACTURER.includes(companyType)) {
      throw new HttpException(
        "You can't post a new shipment",
        HttpStatus.NOT_ACCEPTABLE,
      );
    }

    const { shipmentImgs, shipmentDocs } = shipmentAttachments;
    if (shipmentImgs.length < 1 || shipmentDocs.length < 1) {
      throw new HttpException(
        "Shipment's docs or imgs are not found",
        HttpStatus.BAD_REQUEST,
      );
    }

    const shipmentId =
      'load#' + (Math.floor(Math.random() * 1000000000) + 1000000000);

    const {
      origin,
      origin_lat,
      origin_lng,
      destination,
      destination_lat,
      destination_lng,
      goodsType,
      shipmentType,
      description,
      packaging,
      width,
      length,
      height,
      weight,
      pickupAt,
      deliveryAt,
      stacking,
      urgent,
      twoDrivers,
      additionalInsurance,
      noFriday,
      budgetType,
      paymentType,
      suggestedBudget,
      ETA,
      distance,
    } = data;

    const newShipment = await this.prisma.shipment.create({
      data: {
        shipmentId,
        origin,
        origin_lat: origin_lat ? origin_lat : 0,
        origin_lng: origin_lng ? origin_lng : 0,
        destination,
        destination_lat: destination_lat ? destination_lat : 0,
        destination_lng: destination_lng ? destination_lng : 0,
        goodsType,
        shipmentType,
        description,
        packaging,
        width,
        length,
        height,
        weight,
        pickupAt,
        deliveryAt,
        stacking,
        urgent,
        twoDrivers,
        additionalInsurance,
        noFriday,
        budgetType,
        ...(paymentType ? { paymentType } : { paymentType: 'ON_DELIVER' }),
        suggestedBudget,
        offerCount: 0,
        ETA,
        distance: +distance,
        company: {
          connect: {
            id: company.id,
          },
        },
      },
    });

    const uploadedImages = await uploadDocuments(
      this.R2Service,
      shipmentAttachments.shipmentImgs,
      `users/${sub}/shipments/images`,
    );
    for (const image of uploadedImages) {
      await this.prisma.shipmentAttachment.create({
        data: {
          attachmentType: image.attachmentType,
          url: image.url,
          name: image.name,
          extension: image.extension,
          size: image.size,
          shipment: {
            connect: {
              id: newShipment.id,
            },
          },
        },
      });
    }

    const uploadedDocuments = await uploadDocuments(
      this.R2Service,
      shipmentAttachments.shipmentDocs,
      `users/${sub}/shipments/docs`,
    );
    for (const document of uploadedDocuments) {
      await this.prisma.shipmentAttachment.create({
        data: {
          attachmentType: document.attachmentType,
          url: document.url,
          name: document.name,
          extension: document.extension,
          size: document.size,
          shipment: {
            connect: {
              id: newShipment.id,
            },
          },
        },
      });
    }

    return {
      status: 201,
      message: 'Shipment posted successfully',
    };
  }

  async deleteShipment(
    shipmentId: string,
    userId: string,
    role: UserRole,
    companyType: CompanyType
  ): Promise<{
    status: HttpStatus;
    message: string;
    deletedShipment: Shipment;
  }> {
    let deletedShipment: Shipment | null = null;

    const shipment = await this.prisma.shipment.findUnique({
      where: {
        id: shipmentId,
        status: "PENDING"
      },
    });

    if (!shipment)
      throw new HttpException(
        "No shipment found",
        HttpStatus.BAD_REQUEST,
      );

    const deleteShipmentTransaction = async () => {
      return this.prisma.$transaction(async (tx) => {
        const attachments = await tx.shipmentAttachment.findMany({
          where: {
            shipmentId,
          },
          select: {
            url: true,
          },
        });

        await Promise.all(
          attachments.map(async (attachment) => {
            const key = attachment.url.includes('r2.dev/')
              ? attachment.url.split('r2.dev/')[1]
              : null;

            if (key) {
              await this.R2Service.deleteFile(key);
            }
          }),
        );

        await tx.offer.deleteMany({
          where: {
            shipmentId,
          },
        });

        await tx.shipmentAttachment.deleteMany({
          where: {
            shipmentId,
          },
        });

        await tx.invoice.deleteMany({
          where: {
            shipmentId,
          },
        });

        await tx.shipmentPayment.deleteMany({
          where: {
            shipmentId,
          },
        });

        return tx.shipment.delete({
          where: {
            id: shipmentId,
          },
        });
      });
    };

    if (CompanyType.MANUFACTURER.includes(companyType)) {
      const shipment = await this.prisma.shipment.findUnique({
        where: {
          id: shipmentId,
          company: {
            userId,
          },
        },
      });

      if (!shipment) {
        throw new HttpException('Shipment not found', HttpStatus.BAD_REQUEST);
      }

      deletedShipment = await deleteShipmentTransaction();
    }

    if (UserRole.ADMIN.includes(role)) {
      deletedShipment = await deleteShipmentTransaction();
    }

    if (!deletedShipment) {
      throw new HttpException(
        'Failed to delete the shipment',
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      status: 200,
      message: 'Shipment deleted successfully',
      deletedShipment,
    };
  }

  async updateShipment(
    shipmentId: string,
    body: UpdateShipmentDto,
  ): Promise<{
    status: HttpStatus;
    message: string;
    updatedShipment: Shipment;
  }> {
    const updateObject = {};
    for (const [key, value] of Object.entries(body)) {
      if (!value) continue;
      updateObject[key] = value;
    }

    if (body.status && !ShipmentStatus[body.status]) {
      throw new HttpException(
        'Invalid shipment status',
        HttpStatus.BAD_REQUEST,
      );
    }

    const updateShipment = await this.prisma.shipment.update({
      where: {
        id: shipmentId,
      },
      data: updateObject,
    });

    if (!updateShipment) {
      throw new HttpException('Shipment not found', HttpStatus.BAD_REQUEST);
    }

    return {
      status: 200,
      message: 'Shipment updated successfully',
      updatedShipment: updateShipment,
    };
  }

  async deliverShipment(user, shipmentId: string) {
    const userId = user.sub;

    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        acceptedOffer: {
          include: { company: { select: { id: true, userId: true } } },
        },
      },
    });

    if (!shipment) {
      throw new HttpException('Shipment not found', HttpStatus.NOT_FOUND);
    }

    if (shipment.status !== ShipmentStatus.IN_TRANSIT) {
      throw new HttpException(
        'Shipment is not in transit',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!shipment.acceptedOffer) {
      throw new HttpException(
        'No accepted offer for this shipment',
        HttpStatus.BAD_REQUEST,
      );
    }

    const acceptedOfferUserId = shipment.acceptedOffer.company.userId;
    if (acceptedOfferUserId !== userId) {
      throw new HttpException(
        'You are not authorized to confirm this shipment delivering',
        HttpStatus.FORBIDDEN,
      );
    }

    const { updatedShipment, invoice } = await this.prisma.$transaction(
      async (tx) => {
        const updatedShipment = await tx.shipment.update({
          where: { id: shipmentId },
          data: { status: ShipmentStatus.DELIVERED },
        });

        if (shipment.assignedDriverId) {
          await tx.driver.update({
            where: { id: shipment.assignedDriverId },
            data: { status: DriverStatus.AVAILABLE },
          });
        }

        if (shipment.assignedTruckId) {
          await tx.truck.update({
            where: { id: shipment.assignedTruckId },
            data: { status: TruckStatus.AVAILABLE },
          });
        }

        const amount = shipment.acceptedOffer.price;
        const platformFee = amount.mul(0.2);

        const invoice = await tx.invoice.create({
          data: {
            shipmentId: updatedShipment.id,
            companyId: updatedShipment.companyId,
            carrierId: shipment.acceptedOffer.company.id,
            amount,
            platformFee,
            carrierAmount: amount.sub(platformFee),
            paymentMethod: updatedShipment.paymentType,
          },
        });

        return { updatedShipment, invoice };
      },
    );

    return {
      status: 200,
      message: 'Shipment delivered successfully',
      shipment: updatedShipment,
      invoice,
    };
  }

  async assignDriverAndTruck(
    user,
    shipmentId: string,
    driverId: string,
    truckId: string,
  ) {
    // const userId = user.sub;
    const userId = user.sub;

    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        acceptedOffer: {
          include: { company: { select: { id: true, userId: true } } },
        },
      },
    });

    if (!shipment) {
      throw new HttpException('Shipment not found', HttpStatus.NOT_FOUND);
    }

    if (shipment.status !== ShipmentStatus.IN_PROGRESS) {
      throw new HttpException(
        'Shipment is not in progress',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!shipment.acceptedOffer) {
      throw new HttpException(
        'No accepted offer for this shipment',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Ensure the caller is the carrier whose offer was accepted
    const acceptedOfferCompanyId = shipment.acceptedOffer.company.id;
    if (shipment.acceptedOffer.company.userId !== userId) {
      throw new HttpException(
        'You are not authorized to assign assets to this shipment',
        HttpStatus.FORBIDDEN,
      );
    }

    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new HttpException('Driver not found', HttpStatus.NOT_FOUND);
    }

    if (driver.companyId !== acceptedOfferCompanyId) {
      throw new HttpException(
        'Driver does not belong to your company',
        HttpStatus.FORBIDDEN,
      );
    }

    if (driver.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new HttpException('Driver is not verified', HttpStatus.BAD_REQUEST);
    }

    if (driver.status !== DriverStatus.AVAILABLE) {
      throw new HttpException(
        'Driver is not available',
        HttpStatus.BAD_REQUEST,
      );
    }

    const truck = await this.prisma.truck.findUnique({
      where: { id: truckId },
    });

    if (!truck) {
      throw new HttpException('Truck not found', HttpStatus.NOT_FOUND);
    }

    if (truck.companyId !== acceptedOfferCompanyId) {
      throw new HttpException(
        'Truck does not belong to your company',
        HttpStatus.FORBIDDEN,
      );
    }

    if (truck.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new HttpException('Truck is not verified', HttpStatus.BAD_REQUEST);
    }

    if (truck.status !== TruckStatus.AVAILABLE) {
      throw new HttpException('Truck is not available', HttpStatus.BAD_REQUEST);
    }

    // Perform updates in a transaction
    const [updatedShipment] = await this.prisma.$transaction([
      this.prisma.shipment.update({
        where: { id: shipmentId },
        data: {
          assignedDriver: { connect: { id: driverId } },
          assignedTruck: { connect: { id: truckId } },
          status: ShipmentStatus.IN_TRANSIT,
        },
      }),
      this.prisma.driver.update({
        where: { id: driverId },
        data: { status: DriverStatus.IN_WORK },
      }),
      this.prisma.truck.update({
        where: { id: truckId },
        data: { status: TruckStatus.IN_WORK },
      }),
    ]);

    await this.notificationsService.sendNotificationToUser(
      shipment.acceptedOffer.company.userId,
      {
        title: 'Shipment in transit',
        message: 'Your accepted offer shipment is now in transit.',
        type: 'SHIPMENT_IN_TRANSIT',
        shipmentId,
      },
    );

    return {
      status: 200,
      message: 'Driver and truck assigned, shipment moved to in_transit',
      shipment: updatedShipment,
    };
  }
}
