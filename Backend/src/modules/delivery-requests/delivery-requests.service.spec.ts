import { HttpStatus } from '@nestjs/common';
import { DeliveryRequestStatus, ShipmentStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { DeliveryRequestsService } from './delivery-requests.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { NotificationsService } from '@/jobs/notifications/notifications.service';

describe('DeliveryRequestsService', () => {
  let service: DeliveryRequestsService;
  let prisma: any;
  let tx: any;
  let notifications: any;

  const pendingRequest = () => ({
    id: 'request-1',
    shipmentId: 'shipment-1',
    driverId: 'driver-1',
    ownerId: 'owner-user',
    pendingShipmentId: 'shipment-1',
    status: DeliveryRequestStatus.PENDING,
    shipment: {
      id: 'shipment-1',
      companyId: 'owner-company',
      paymentType: 'ON_DELIVER',
      status: ShipmentStatus.DELIVERY_REQUESTED,
      acceptedOffer: {
        price: new Decimal('100.00'),
        company: { id: 'carrier-company', userId: 'carrier-user' },
      },
      assignedDriver: { id: 'driver-1' },
      assignedTruck: { id: 'truck-1' },
    },
  });

  const inTransitShipment = () => ({
    id: 'shipment-1',
    status: ShipmentStatus.IN_TRANSIT,
    acceptedOffer: {
      company: { id: 'carrier-company', userId: 'carrier-user' },
    },
    assignedDriver: { id: 'driver-1', companyId: 'carrier-company' },
    company: { userId: 'owner-user' },
  });

  beforeEach(() => {
    tx = {
      deliveryRequest: {
        create: jest.fn().mockResolvedValue({
          id: 'request-1',
          shipmentId: 'shipment-1',
          driverId: 'driver-1',
          ownerId: 'owner-user',
          status: DeliveryRequestStatus.PENDING,
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          ...pendingRequest(),
          status: DeliveryRequestStatus.CONFIRMED,
        }),
      },
      shipment: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      wallet: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({
            id: 'owner-wallet',
            balance: new Decimal('200.00'),
            availableBalance: new Decimal('200.00'),
            currency: 'USD',
          })
          .mockResolvedValueOnce({
            id: 'carrier-wallet',
            balance: new Decimal('0.00'),
            availableBalance: new Decimal('0.00'),
            pendingBalance: new Decimal('0.00'),
            currency: 'USD',
          }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockResolvedValue({}),
      },
      invoice: {
        create: jest.fn().mockResolvedValue({
          id: 'invoice-1',
          amount: new Decimal('100.00'),
          platformFee: new Decimal('0'),
          carrierAmount: new Decimal('100.00'),
          status: 'RELEASED',
        }),
      },
      transaction: {
        create: jest.fn().mockResolvedValue({ id: 'owner-transaction' }),
      },
      shipmentPayment: { create: jest.fn().mockResolvedValue({}) },
      driver: { update: jest.fn().mockResolvedValue({}) },
      truck: { update: jest.fn().mockResolvedValue({}) },
    };
    prisma = {
      shipment: { findUnique: jest.fn().mockResolvedValue(inTransitShipment()) },
      deliveryRequest: {
        findUnique: jest.fn().mockResolvedValue(pendingRequest()),
        findMany: jest.fn().mockResolvedValue([]),
      },
      $transaction: jest.fn((callback) => callback(tx)),
    };
    notifications = { sendNotificationToUser: jest.fn() };
    service = new DeliveryRequestsService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('confirms delivery and credits the full agreed amount as available', async () => {
    await service.confirmDelivery({ sub: 'owner-user' }, 'request-1');

    expect(tx.deliveryRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'request-1',
          status: DeliveryRequestStatus.PENDING,
          pendingShipmentId: 'shipment-1',
        },
        data: expect.objectContaining({
          status: DeliveryRequestStatus.CONFIRMED,
          pendingShipmentId: null,
        }),
      }),
    );
    expect(tx.shipment.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'shipment-1',
        status: ShipmentStatus.DELIVERY_REQUESTED,
      },
      data: { status: ShipmentStatus.DELIVERED },
    });
    expect(tx.wallet.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'owner-wallet',
          balance: { gte: new Decimal('100.0000') },
          availableBalance: { gte: new Decimal('100.0000') },
        }),
        data: {
          balance: { decrement: new Decimal('100.0000') },
          availableBalance: { decrement: new Decimal('100.0000') },
        },
      }),
    );
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { id: 'carrier-wallet' },
      data: {
        balance: { increment: new Decimal('100.0000') },
        availableBalance: { increment: new Decimal('100.0000') },
      },
    });
    expect(tx.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: new Decimal('100.0000'),
          platformFee: new Decimal('0'),
          carrierAmount: new Decimal('100.0000'),
          status: 'RELEASED',
          paidAt: expect.any(Date),
          releasedAt: expect.any(Date),
        }),
      }),
    );
    expect(tx.transaction.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          amount: new Decimal('100.0000'),
          status: 'COMPLETED',
          walletId: 'carrier-wallet',
          referenceType: 'shipment_earning',
        }),
      }),
    );
  });

  it('does not charge twice when a delivery request is confirmed twice', async () => {
    tx.deliveryRequest.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    await service.confirmDelivery({ sub: 'owner-user' }, 'request-1');
    await expect(
      service.confirmDelivery({ sub: 'owner-user' }, 'request-1'),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ error: 'ALREADY_REVIEWED' }),
    });

    expect(tx.wallet.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.invoice.create).toHaveBeenCalledTimes(1);
  });

  it('rolls back settlement when the owner has insufficient balance', async () => {
    tx.wallet.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.confirmDelivery({ sub: 'owner-user' }, 'request-1'),
    ).rejects.toMatchObject({
      status: HttpStatus.PAYMENT_REQUIRED,
      response: expect.objectContaining({ error: 'INSUFFICIENT_BALANCE' }),
    });

    expect(tx.invoice.create).not.toHaveBeenCalled();
  });

  it('rejects confirmation by a user who is not the shipment owner', async () => {
    await expect(
      service.confirmDelivery({ sub: 'other-user' }, 'request-1'),
    ).rejects.toMatchObject({
      status: HttpStatus.FORBIDDEN,
      response: expect.objectContaining({ error: 'NOT_ALLOWED' }),
    });

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('allows a new request after rejection while keeping the rejected request', async () => {
    tx.deliveryRequest.findUniqueOrThrow
      .mockResolvedValueOnce({
        ...pendingRequest(),
        status: DeliveryRequestStatus.REJECTED,
      });

    await service.rejectDelivery(
      { sub: 'owner-user' },
      'request-1',
      'Delivery proof is unclear',
    );
    const newRequest = await service.requestDelivery(
      { sub: 'carrier-user' },
      'shipment-1',
      {},
    );

    expect(tx.deliveryRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: DeliveryRequestStatus.REJECTED,
          pendingShipmentId: null,
          rejectReason: 'Delivery proof is unclear',
        }),
      }),
    );
    expect(tx.deliveryRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          shipmentId: 'shipment-1',
          driverId: 'driver-1',
          pendingShipmentId: 'shipment-1',
        }),
      }),
    );
    expect(newRequest.status).toBe(DeliveryRequestStatus.PENDING);
  });

  it('blocks a second pending request for the same shipment', async () => {
    tx.shipment.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    await service.requestDelivery(
      { sub: 'carrier-user' },
      'shipment-1',
      {},
    );
    await expect(
      service.requestDelivery({ sub: 'carrier-user' }, 'shipment-1', {}),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ error: 'ALREADY_PENDING' }),
    });

    expect(tx.deliveryRequest.create).toHaveBeenCalledTimes(1);
  });
});
