import { InvoiceStatus } from '@prisma/client';
import { Decimal } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { StripeService } from '@/modules/stripe/stripe.service';
import { WalletService } from './wallet.service';

describe('WalletService shipment payouts', () => {
  const invoice = {
    id: 'invoice-1',
    shipmentId: 'shipment-1',
    carrierId: 'carrier-company',
    carrierAmount: new Decimal('80.00'),
    status: InvoiceStatus.PAID,
    carrier: {
      user: {
        id: 'carrier-user',
        stripeAccountId: 'acct_carrier',
        wallet: {
          id: 'carrier-wallet',
          currency: 'USD',
        },
      },
    },
  };

  const transactionClient = {
    invoice: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: jest.fn().mockResolvedValue({
        ...invoice,
        status: InvoiceStatus.RELEASED,
        stripeTransferId: 'tr_1',
      }),
    },
    wallet: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    transaction: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prismaMock = {
    invoice: {
      findUnique: jest.fn().mockResolvedValue(invoice),
    },
    $transaction: jest.fn(
      async (callback: (client: typeof transactionClient) => Promise<unknown>) =>
        callback(transactionClient),
    ),
  };
  const stripeMock = {
    createTransfer: jest.fn().mockResolvedValue({ id: 'tr_1' }),
  };
  const service = new WalletService(
    prismaMock as unknown as PrismaService,
    stripeMock as unknown as StripeService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('moves carrier earnings to available only after Stripe accepts the transfer', async () => {
    const result = await service.releaseCarrierPayout('invoice-1');

    expect(stripeMock.createTransfer).toHaveBeenCalledWith(
      80,
      'acct_carrier',
      'usd',
      { invoiceId: 'invoice-1', shipmentId: 'shipment-1' },
      'shipment-invoice-invoice-1',
    );
    expect(transactionClient.wallet.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'carrier-wallet',
        pendingBalance: { gte: new Decimal('80.00') },
      },
      data: {
        pendingBalance: { decrement: new Decimal('80.00') },
        availableBalance: { increment: new Decimal('80.00') },
        balance: { increment: new Decimal('80.00') },
      },
    });
    expect(result.transferId).toBe('tr_1');
  });
});
