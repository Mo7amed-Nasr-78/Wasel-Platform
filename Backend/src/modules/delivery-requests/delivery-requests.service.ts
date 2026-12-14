import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import {
  DeliveryRequestStatus,
  DriverStatus,
  InvoiceStatus,
  ShipmentPaymentStatus,
  ShipmentStatus,
  TransactionStatus,
  TransactionType,
  TruckStatus,
  UserRole,
} from '@prisma/client';
import { Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '@/database/prisma/prisma.service';
import { NotificationsService } from '@/jobs/notifications/notifications.service';
import { CreateDeliveryRequestDto } from './dto/create-delivery-request.dto';

const DELIVERY_REQUEST_SELECT = {
  id: true,
  shipmentId: true,
  driverId: true,
  ownerId: true,
  status: true,
  proofUrl: true,
  note: true,
  rejectReason: true,
  requestedAt: true,
  reviewedAt: true,
} as const;

@Injectable()
export class DeliveryRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private fail(
    statusCode: HttpStatus,
    error: string,
    message: string,
  ): never {
    throw new HttpException(
      { statusCode, error, message },
      statusCode,
    );
  }

  async requestDelivery(
    user,
    shipmentId: string,
    dto: CreateDeliveryRequestDto,
  ) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        acceptedOffer: {
          include: {
            company: { select: { id: true, userId: true } },
          },
        },
        assignedDriver: { select: { id: true, companyId: true } },
        company: { select: { userId: true } },
      },
    });

    if (!shipment) {
      this.fail(HttpStatus.NOT_FOUND, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
    }
    if (shipment.status === ShipmentStatus.DELIVERY_REQUESTED) {
      this.fail(
        HttpStatus.CONFLICT,
        'ALREADY_PENDING',
        'A delivery request is already pending for this shipment',
      );
    }
    if (shipment.status !== ShipmentStatus.IN_TRANSIT) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'INVALID_SHIPMENT_STATUS',
        'A delivery request can only be submitted for an in-transit shipment',
      );
    }
    if (!shipment.acceptedOffer) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'INVALID_SHIPMENT',
        'Shipment has no accepted transportation offer',
      );
    }
    if (shipment.acceptedOffer.company.userId !== user.sub) {
      this.fail(
        HttpStatus.FORBIDDEN,
        'NOT_ALLOWED',
        'Only the assigned transportation company can submit this request',
      );
    }
    if (
      !shipment.assignedDriver ||
      shipment.assignedDriver.companyId !== shipment.acceptedOffer.company.id
    ) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'DRIVER_NOT_ASSIGNED',
        'An assigned driver from the transportation company is required',
      );
    }

    let deliveryRequest;
    try {
      deliveryRequest = await this.prisma.$transaction(async (tx) => {
        const shipmentUpdate = await tx.shipment.updateMany({
          where: {
            id: shipmentId,
            status: ShipmentStatus.IN_TRANSIT,
          },
          data: { status: ShipmentStatus.DELIVERY_REQUESTED },
        });
        if (shipmentUpdate.count !== 1) {
          this.fail(
            HttpStatus.CONFLICT,
            'ALREADY_PENDING',
            'A delivery request is already pending for this shipment',
          );
        }

        return tx.deliveryRequest.create({
          data: {
            shipmentId,
            driverId: shipment.assignedDriver!.id,
            ownerId: shipment.company.userId,
            pendingShipmentId: shipmentId,
            note: dto.note,
            proofUrl: dto.proofUrl,
          },
          select: DELIVERY_REQUEST_SELECT,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.fail(
          HttpStatus.CONFLICT,
          'ALREADY_PENDING',
          'A delivery request is already pending for this shipment',
        );
      }
      throw error;
    }

    await this.notificationsService.sendNotificationToUser(
      shipment.company.userId,
      {
        title: 'Delivery confirmation requested',
        message: 'The transportation company submitted a delivery request.',
        type: 'SHIPMENT_DELIVERY_REQUESTED',
        shipmentId,
        deliveryRequestId: deliveryRequest.id,
      },
    );

    return deliveryRequest;
  }

  async confirmDelivery(user, requestId: string) {
    const request = await this.prisma.deliveryRequest.findUnique({
      where: { id: requestId },
      include: {
        shipment: {
          include: {
            acceptedOffer: {
              include: { company: { select: { id: true, userId: true } } },
            },
            assignedDriver: { select: { id: true } },
            assignedTruck: { select: { id: true } },
          },
        },
      },
    });
    if (!request) {
      this.fail(
        HttpStatus.NOT_FOUND,
        'DELIVERY_REQUEST_NOT_FOUND',
        'Delivery request not found',
      );
    }
    if (request.ownerId !== user.sub) {
      this.fail(
        HttpStatus.FORBIDDEN,
        'NOT_ALLOWED',
        'Only the shipment owner can confirm delivery',
      );
    }
    if (request.status !== DeliveryRequestStatus.PENDING) {
      this.fail(
        HttpStatus.CONFLICT,
        'ALREADY_REVIEWED',
        'This delivery request has already been reviewed',
      );
    }
    if (!request.shipment.acceptedOffer) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'INVALID_SHIPMENT',
        'Shipment has no accepted transportation offer',
      );
    }

    const carrierUserId = request.shipment.acceptedOffer.company.userId;
    const amount = request.shipment.acceptedOffer.price.toDecimalPlaces(4);
    if (amount.isNegative() || amount.isZero()) {
      this.fail(
        HttpStatus.BAD_REQUEST,
        'INVALID_AMOUNT',
        'The agreed shipment amount must be positive',
      );
    }

    const confirmedRequest = await this.prisma.$transaction(async (tx) => {
      const requestUpdate = await tx.deliveryRequest.updateMany({
        where: {
          id: requestId,
          status: DeliveryRequestStatus.PENDING,
          pendingShipmentId: request.shipmentId,
        },
        data: {
          status: DeliveryRequestStatus.CONFIRMED,
          pendingShipmentId: null,
          reviewedAt: new Date(),
        },
      });
      if (requestUpdate.count !== 1) {
        this.fail(
          HttpStatus.CONFLICT,
          'ALREADY_REVIEWED',
          'This delivery request has already been reviewed',
        );
      }

      const shipmentUpdate = await tx.shipment.updateMany({
        where: {
          id: request.shipmentId,
          status: ShipmentStatus.DELIVERY_REQUESTED,
        },
        data: { status: ShipmentStatus.DELIVERED },
      });
      if (shipmentUpdate.count !== 1) {
        this.fail(
          HttpStatus.CONFLICT,
          'ALREADY_REVIEWED',
          'Shipment is no longer awaiting delivery confirmation',
        );
      }

      const ownerWallet = await tx.wallet.findUnique({
        where: { userId: request.ownerId },
      });
      if (!ownerWallet) {
        this.fail(
          HttpStatus.NOT_FOUND,
          'WALLET_NOT_FOUND',
          'Shipment owner wallet was not found',
        );
      }

      const carrierWallet = await tx.wallet.findUnique({
        where: { userId: carrierUserId },
      });
      if (!carrierWallet) {
        this.fail(
          HttpStatus.NOT_FOUND,
          'WALLET_NOT_FOUND',
          'Transportation company wallet was not found',
        );
      }
      if (ownerWallet.currency.toLowerCase() !== carrierWallet.currency.toLowerCase()) {
        this.fail(
          HttpStatus.BAD_REQUEST,
          'CURRENCY_MISMATCH',
          'Shipment owner and transportation company wallets must use the same currency',
        );
      }

      const debit = await tx.wallet.updateMany({
        where: {
          id: ownerWallet.id,
          balance: { gte: amount },
          availableBalance: { gte: amount },
        },
        data: {
          balance: { decrement: amount },
          availableBalance: { decrement: amount },
        },
      });
      if (debit.count !== 1) {
        this.fail(
          HttpStatus.PAYMENT_REQUIRED,
          'INSUFFICIENT_BALANCE',
          'Owner wallet has insufficient available balance for this shipment',
        );
      }

      await tx.wallet.update({
        where: { id: carrierWallet.id },
        data: {
          balance: { increment: amount },
          availableBalance: { increment: amount },
        },
      });

      if (request.shipment.assignedDriver) {
        await tx.driver.update({
          where: { id: request.shipment.assignedDriver.id },
          data: { status: DriverStatus.AVAILABLE },
        });
      }
      if (request.shipment.assignedTruck) {
        await tx.truck.update({
          where: { id: request.shipment.assignedTruck.id },
          data: { status: TruckStatus.AVAILABLE },
        });
      }

      const invoice = await tx.invoice.create({
        data: {
          shipmentId: request.shipmentId,
          companyId: request.shipment.companyId,
          carrierId: request.shipment.acceptedOffer!.company.id,
          amount,
          platformFee: new Decimal(0),
          carrierAmount: amount,
          paymentMethod: request.shipment.paymentType,
          status: InvoiceStatus.RELEASED,
          paidAt: new Date(),
          releasedAt: new Date(),
        },
      });

      const ownerTransaction = await tx.transaction.create({
        data: {
          type: TransactionType.SHIPMENT_PAYMENT,
          amount: amount.negated(),
          status: TransactionStatus.COMPLETED,
          walletId: ownerWallet.id,
          deliveryRequestId: request.id,
          referenceType: 'shipment_payment',
          referenceId: invoice.id,
          description: `Payment for shipment ${request.shipmentId}`,
        },
      });

      await tx.transaction.create({
        data: {
          type: TransactionType.SHIPMENT_PAYMENT,
          amount,
          status: TransactionStatus.COMPLETED,
          walletId: carrierWallet.id,
          deliveryRequestId: request.id,
          referenceType: 'shipment_earning',
          referenceId: invoice.id,
          description: `Carrier earnings for shipment ${request.shipmentId}`,
        },
      });

      await tx.shipmentPayment.create({
        data: {
          amount,
          status: ShipmentPaymentStatus.COMPLETED,
          paidAt: new Date(),
          shipmentId: request.shipmentId,
          walletId: ownerWallet.id,
          transactionId: ownerTransaction.id,
        },
      });

      return tx.deliveryRequest.findUniqueOrThrow({
        where: { id: requestId },
        select: DELIVERY_REQUEST_SELECT,
      });
    });

    await this.notificationsService.sendNotificationToUser(carrierUserId, {
      title: 'Delivery request confirmed',
      message: 'The shipment owner confirmed the delivery request.',
      type: 'SHIPMENT_DELIVERY_CONFIRMED',
      shipmentId: request.shipmentId,
      deliveryRequestId: request.id,
    });

    return confirmedRequest;
  }

  async rejectDelivery(user, requestId: string, rejectReason: string) {
    const request = await this.prisma.deliveryRequest.findUnique({
      where: { id: requestId },
      include: {
        shipment: {
          include: {
            acceptedOffer: {
              include: { company: { select: { userId: true } } },
            },
          },
        },
      },
    });
    if (!request) {
      this.fail(
        HttpStatus.NOT_FOUND,
        'DELIVERY_REQUEST_NOT_FOUND',
        'Delivery request not found',
      );
    }
    if (request.ownerId !== user.sub) {
      this.fail(
        HttpStatus.FORBIDDEN,
        'NOT_ALLOWED',
        'Only the shipment owner can reject delivery',
      );
    }
    if (request.status !== DeliveryRequestStatus.PENDING) {
      this.fail(
        HttpStatus.CONFLICT,
        'ALREADY_REVIEWED',
        'This delivery request has already been reviewed',
      );
    }

    const rejectedRequest = await this.prisma.$transaction(async (tx) => {
      const requestUpdate = await tx.deliveryRequest.updateMany({
        where: {
          id: requestId,
          status: DeliveryRequestStatus.PENDING,
          pendingShipmentId: request.shipmentId,
        },
        data: {
          status: DeliveryRequestStatus.REJECTED,
          pendingShipmentId: null,
          rejectReason,
          reviewedAt: new Date(),
        },
      });
      if (requestUpdate.count !== 1) {
        this.fail(
          HttpStatus.CONFLICT,
          'ALREADY_REVIEWED',
          'This delivery request has already been reviewed',
        );
      }

      const shipmentUpdate = await tx.shipment.updateMany({
        where: {
          id: request.shipmentId,
          status: ShipmentStatus.DELIVERY_REQUESTED,
        },
        data: { status: ShipmentStatus.IN_TRANSIT },
      });
      if (shipmentUpdate.count !== 1) {
        this.fail(
          HttpStatus.CONFLICT,
          'ALREADY_REVIEWED',
          'Shipment is no longer awaiting delivery confirmation',
        );
      }

      return tx.deliveryRequest.findUniqueOrThrow({
        where: { id: requestId },
        select: DELIVERY_REQUEST_SELECT,
      });
    });

    if (request.shipment.acceptedOffer) {
      await this.notificationsService.sendNotificationToUser(
        request.shipment.acceptedOffer.company.userId,
        {
          title: 'Delivery request rejected',
          message: rejectReason,
          type: 'SHIPMENT_DELIVERY_REJECTED',
          shipmentId: request.shipmentId,
          deliveryRequestId: request.id,
        },
      );
    }

    return rejectedRequest;
  }

  async getHistory(user, shipmentId: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        company: { select: { userId: true } },
        acceptedOffer: {
          include: { company: { select: { userId: true } } },
        },
      },
    });
    if (!shipment) {
      this.fail(HttpStatus.NOT_FOUND, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
    }

    const isAdmin = user.role === UserRole.ADMIN;
    const isOwner = shipment.company.userId === user.sub;
    const isAssignedCarrier =
      shipment.acceptedOffer?.company.userId === user.sub;
    if (!isAdmin && !isOwner && !isAssignedCarrier) {
      this.fail(
        HttpStatus.FORBIDDEN,
        'NOT_ALLOWED',
        'Only the shipment owner, assigned transportation company, or an admin can view delivery history',
      );
    }

    return this.prisma.deliveryRequest.findMany({
      where: { shipmentId },
      orderBy: { requestedAt: 'desc' },
      select: {
        ...DELIVERY_REQUEST_SELECT,
        driver: {
          select: {
            id: true,
            driverId: true,
            first_name: true,
            last_name: true,
          },
        },
      },
    });
  }

  async getPendingForOwner(user) {
    return this.prisma.deliveryRequest.findMany({
      where: {
        ownerId: user.sub,
        status: DeliveryRequestStatus.PENDING,
      },
      orderBy: { requestedAt: 'desc' },
      select: {
        ...DELIVERY_REQUEST_SELECT,
        driver: {
          select: {
            id: true,
            driverId: true,
            first_name: true,
            last_name: true,
          },
        },
        shipment: {
          select: {
            id: true,
            shipmentId: true,
            origin: true,
            destination: true,
            status: true,
            deliveryAt: true,
          },
        },
      },
    });
  }
}
