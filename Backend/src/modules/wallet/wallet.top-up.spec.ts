import { Decimal } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { StripeService } from '@/modules/stripe/stripe.service';
import { WalletService } from './wallet.service';

describe('WalletService Stripe top-ups', () => {
  const transactionClient = {
    wallet: {
      update: jest.fn(),
    },
    transaction: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const prismaMock = {
    wallet: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(
      async (
        callback: (client: typeof transactionClient) => Promise<unknown>,
      ) => callback(transactionClient),
    ),
  };
  const stripeMock = {
    createPaymentIntent: jest.fn(),
  };
  const service = new WalletService(
    prismaMock as unknown as PrismaService,
    stripeMock as unknown as StripeService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.wallet.findUnique.mockResolvedValue({
      id: 'wallet-1',
      userId: 'user-1',
    });
    transactionClient.transaction.findUnique.mockResolvedValue(null);
    transactionClient.wallet.update.mockResolvedValue({});
    transactionClient.transaction.create.mockResolvedValue({});
  });

  it('creates a PaymentIntent for the net amount plus Stripe fees', async () => {
    stripeMock.createPaymentIntent.mockResolvedValue({
      id: 'pi_test',
      client_secret: 'pi_test_secret',
    });

    const result = await service.topUp('user-1', 300, 'USD');

    expect(stripeMock.createPaymentIntent).toHaveBeenCalledWith(
      309,
      'usd',
      {
        userId: 'user-1',
        walletId: 'wallet-1',
        netAmountInCents: '30000',
        feeAmountInCents: '900',
      },
    );
    expect(result).toMatchObject({
      netAmount: 300,
      feeAmount: 9,
      totalAmount: 309,
      currency: 'USD',
    });
  });

  it('credits the net amount and records gross recharge and fee transactions', async () => {
    await service.handlePaymentIntentSucceeded({
      id: 'pi_test',
      amount_received: 30900,
      metadata: {
        userId: 'user-1',
        walletId: 'wallet-1',
        netAmountInCents: '30000',
        feeAmountInCents: '900',
      },
    });

    expect(transactionClient.wallet.update).toHaveBeenCalledWith({
      where: { id: 'wallet-1' },
      data: {
        balance: { increment: new Decimal('300.00') },
        availableBalance: { increment: new Decimal('300.00') },
      },
    });
    expect(transactionClient.transaction.create).toHaveBeenCalledTimes(2);

    const recharge =
      transactionClient.transaction.create.mock.calls[0][0].data;
    expect(recharge).toMatchObject({
      type: 'RECHARGE',
      walletId: 'wallet-1',
      externalTransactionId: 'pi_test',
    });
    expect(recharge.amount.toString()).toBe('309');

    const fee = transactionClient.transaction.create.mock.calls[1][0].data;
    expect(fee).toMatchObject({
      type: 'FEE',
      walletId: 'wallet-1',
      referenceType: 'stripe_payment_intent',
      referenceId: 'pi_test',
    });
    expect(fee.amount.toString()).toBe('-9');
  });

  it('rejects a succeeded intent when its metadata does not match the received amount', async () => {
    await expect(
      service.handlePaymentIntentSucceeded({
        id: 'pi_test',
        amount_received: 30899,
        metadata: {
          userId: 'user-1',
          walletId: 'wallet-1',
          netAmountInCents: '30000',
          feeAmountInCents: '900',
        },
      }),
    ).rejects.toThrow('PaymentIntent amount metadata does not match pi_test');

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});
