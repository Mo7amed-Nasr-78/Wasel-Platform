import {
  ConflictException,
  Injectable,
  Logger,
  Inject,
  forwardRef,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { StripeService } from '@/modules/stripe';
import {
  InvoiceStatus,
  Wallet,
  Transaction,
  TransactionType,
  TransactionStatus,
  Withdrawal,
  WithdrawalStatus,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/client';
import {
  InsufficientFundsException,
  WalletNotFoundException,
  TransactionFailedException,
  InvalidAmountException,
} from './exceptions/wallet.exceptions';

const STRIPE_FEE_RATE = 0.029;
const STRIPE_FIXED_FEE_CENTS = 30;

function centsToDecimal(amountInCents: number): Decimal {
  return new Decimal((amountInCents / 100).toFixed(2));
}

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => StripeService))
    private readonly stripeService: StripeService,
  ) {}

  async initializeWallet(userId: string, currency: string = 'USD'): Promise<Wallet> {
    return this.prisma.wallet.create({
      data: {
        userId,
        currency,
        balance: new Decimal(0),
        availableBalance: new Decimal(0),
        pendingBalance: new Decimal(0),
      },
    });
  }

  async getBalance(userId: string): Promise<{
    status: HttpStatus.OK,
    message: string,
    balance: {
      total: Decimal;
      pending: Decimal;
      available: Decimal;
    }
  }> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new WalletNotFoundException(userId);
    return {
      status: 200,
      message: 'Balance retrieved',
      balance: {
        total: wallet.balance.add(wallet.pendingBalance),
        available: wallet.availableBalance,
        pending: wallet.pendingBalance,
      }
    };
  }

  async getWallet(userId: string): Promise<Wallet> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new WalletNotFoundException(userId);
    return wallet;
  }

  async getWalletById(walletId: string): Promise<Wallet> {
    const wallet = await this.prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) throw new WalletNotFoundException(walletId);
    return wallet;
  }

  // ──────────────────────────────────────────────
  //  TOP-UP / CHARGE
  // ──────────────────────────────────────────────

  async topUp(userId: string, amount: number, currency: string = 'usd') {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new InvalidAmountException('Top-up amount must be positive');
    }

    const netAmountInCents = Math.round(amount * 100);
    if (!Number.isSafeInteger(netAmountInCents) || netAmountInCents <= 0) {
      throw new InvalidAmountException('Top-up amount must be at least one cent');
    }

    const feeAmountInCents =
      Math.round(netAmountInCents * STRIPE_FEE_RATE) +
      STRIPE_FIXED_FEE_CENTS;
    const totalAmountInCents = netAmountInCents + feeAmountInCents;
    if (!Number.isSafeInteger(totalAmountInCents)) {
      throw new InvalidAmountException('Top-up amount is too large');
    }

    const wallet = await this.getWallet(userId);

    const paymentIntent = await this.stripeService.createPaymentIntent(
      totalAmountInCents / 100,
      currency.toLowerCase(),
      {
        userId,
        walletId: wallet.id,
        netAmountInCents: String(netAmountInCents),
        feeAmountInCents: String(feeAmountInCents),
      },
    );

    this.logger.log(`Top-up PaymentIntent created: ${paymentIntent.id} for user ${userId}`);

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      netAmount: Number(centsToDecimal(netAmountInCents).toString()),
      feeAmount: Number(centsToDecimal(feeAmountInCents).toString()),
      totalAmount: Number(centsToDecimal(totalAmountInCents).toString()),
      currency: currency.toUpperCase(),
    };
  }

  async handlePaymentIntentSucceeded(pi: any): Promise<void> {
    const { userId, walletId } = pi.metadata || {};
    if (!userId || !walletId) {
      this.logger.warn(`Missing metadata on PaymentIntent ${pi.id}`);
      return;
    }

    const amountReceivedInCents = pi.amount_received;
    if (!Number.isSafeInteger(amountReceivedInCents) || amountReceivedInCents <= 0) {
      throw new Error(`Invalid received amount on PaymentIntent ${pi.id}`);
    }

    const metadataNetAmount = pi.metadata?.netAmountInCents;
    const metadataFeeAmount = pi.metadata?.feeAmountInCents;
    let netAmountInCents = amountReceivedInCents;
    let feeAmountInCents = 0;

    if (metadataNetAmount !== undefined || metadataFeeAmount !== undefined) {
      if (
        typeof metadataNetAmount !== 'string' ||
        !/^\d+$/.test(metadataNetAmount) ||
        typeof metadataFeeAmount !== 'string' ||
        !/^\d+$/.test(metadataFeeAmount)
      ) {
        throw new Error(`Invalid amount metadata on PaymentIntent ${pi.id}`);
      }

      netAmountInCents = Number(metadataNetAmount);
      feeAmountInCents = Number(metadataFeeAmount);
      const expectedAmountInCents = netAmountInCents + feeAmountInCents;

      if (
        !Number.isSafeInteger(netAmountInCents) ||
        netAmountInCents <= 0 ||
        !Number.isSafeInteger(feeAmountInCents) ||
        feeAmountInCents < 0 ||
        !Number.isSafeInteger(expectedAmountInCents) ||
        expectedAmountInCents !== amountReceivedInCents
      ) {
        throw new Error(`PaymentIntent amount metadata does not match ${pi.id}`);
      }
    }

    const netAmount = centsToDecimal(netAmountInCents);
    const feeAmount = centsToDecimal(feeAmountInCents);
    const grossAmount = centsToDecimal(amountReceivedInCents);

    try {
      await this.prisma.$transaction(async (tx) => {
        const existing = await tx.transaction.findUnique({
          where: { externalTransactionId: pi.id },
        });
        if (existing) {
          this.logger.log(`PaymentIntent ${pi.id} already processed`);
          return;
        }

        await tx.wallet.update({
          where: { id: walletId },
          data: {
            balance: { increment: netAmount },
            availableBalance: { increment: netAmount },
          },
        });

        await tx.transaction.create({
          data: {
            type: TransactionType.RECHARGE,
            amount: grossAmount,
            status: TransactionStatus.COMPLETED,
            walletId,
            externalTransactionId: pi.id,
            paymentMethod: 'stripe',
            description: `Wallet top-up via Stripe (${pi.id})`,
          },
        });

        if (feeAmountInCents > 0) {
          await tx.transaction.create({
            data: {
              type: TransactionType.FEE,
              amount: feeAmount.negated(),
              status: TransactionStatus.COMPLETED,
              walletId,
              referenceType: 'stripe_payment_intent',
              referenceId: pi.id,
              paymentMethod: 'stripe',
              description: `Stripe processing fee for wallet top-up (${pi.id})`,
            },
          });
        }
      });

      this.logger.log(
        `Wallet ${walletId} credited ${netAmount} after ${feeAmount} fee from PaymentIntent ${pi.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process PaymentIntent ${pi.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  // ──────────────────────────────────────────────
  //  TRANSFER (peer-to-peer)
  // ──────────────────────────────────────────────

  async transfer(
    senderUserId: string,
    receiverUserId: string,
    amount: number,
  ): Promise<{ senderTransaction: Transaction; receiverTransaction: Transaction }> {
    const decimalAmount = new Decimal(amount);
    if (decimalAmount.isNegative() || decimalAmount.isZero()) {
      throw new InvalidAmountException('Transfer amount must be positive');
    }

    return this.prisma.$transaction(async (tx) => {
      const senderWallet = await tx.wallet.findUnique({
        where: { userId: senderUserId },
      });
      if (!senderWallet) throw new WalletNotFoundException(senderUserId);

      const receiverWallet = await tx.wallet.findUnique({
        where: { userId: receiverUserId },
      });
      if (!receiverWallet) throw new WalletNotFoundException(receiverUserId);

      if (senderWallet.balance.lessThan(decimalAmount)) {
        throw new InsufficientFundsException(
          senderWallet.balance.toNumber(),
          decimalAmount.toNumber(),
        );
      }

      const debit = await tx.wallet.updateMany({
        where: {
          id: senderWallet.id,
          balance: { gte: decimalAmount },
          availableBalance: { gte: decimalAmount },
        },
        data: {
          balance: { decrement: decimalAmount },
          availableBalance: { decrement: decimalAmount },
        },
      });
      if (debit.count !== 1) {
        throw new InsufficientFundsException(
          senderWallet.availableBalance.toNumber(),
          decimalAmount.toNumber(),
        );
      }

      await tx.wallet.update({
        where: { id: receiverWallet.id },
        data: {
          balance: { increment: decimalAmount },
          availableBalance: { increment: decimalAmount },
        },
      });

      const senderTransaction = await tx.transaction.create({
        data: {
          type: TransactionType.TRANSFER,
          amount: decimalAmount.negated(),
          status: TransactionStatus.COMPLETED,
          walletId: senderWallet.id,
          referenceType: 'user',
          referenceId: receiverUserId,
          description: `Transfer to user ${receiverUserId}`,
        },
      });

      const receiverTransaction = await tx.transaction.create({
        data: {
          type: TransactionType.TRANSFER,
          amount: decimalAmount,
          status: TransactionStatus.COMPLETED,
          walletId: receiverWallet.id,
          referenceType: 'user',
          referenceId: senderUserId,
          description: `Transfer from user ${senderUserId}`,
        },
      });

      // If receiver has a Stripe Connect account, create a Transfer
      const receiverUser = await tx.user.findUnique({
        where: { id: receiverUserId },
        select: { stripeAccountId: true },
      });

      if (receiverUser?.stripeAccountId) {
        await this.stripeService
          .createTransfer(amount, receiverUser.stripeAccountId, 'usd', {
            senderUserId,
            receiverUserId,
          })
          .catch((err) => {
            this.logger.error(`Stripe transfer failed: ${err.message}`);
          });
      }

      return { senderTransaction, receiverTransaction };
    });
  }

  // ──────────────────────────────────────────────
  //  WITHDRAW
  // ──────────────────────────────────────────────

  async withdraw(userId: string, amount: number): Promise<{ withdrawal: Withdrawal; transaction: Transaction }> {
    const decimalAmount = new Decimal(amount);
    if (decimalAmount.isNegative() || decimalAmount.isZero()) {
      throw new InvalidAmountException('Withdrawal amount must be positive');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { stripeAccountId: true, wallet: true },
    });

    if (!user?.stripeAccountId) {
      throw new TransactionFailedException(
        'User does not have a Stripe Connect account. Please set up your account first.',
      );
    }

    if (!user.wallet) throw new WalletNotFoundException(userId);

    if (user.wallet.balance.lessThan(decimalAmount)) {
      throw new InsufficientFundsException(
        user.wallet.balance.toNumber(),
        decimalAmount.toNumber(),
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const debit = await tx.wallet.updateMany({
        where: {
          userId,
          balance: { gte: decimalAmount },
          availableBalance: { gte: decimalAmount },
        },
        data: {
          balance: { decrement: decimalAmount },
          availableBalance: { decrement: decimalAmount },
        },
      });
      if (debit.count !== 1) {
        throw new InsufficientFundsException(
          user.wallet!.availableBalance.toNumber(),
          decimalAmount.toNumber(),
        );
      }

      const withdrawal = await tx.withdrawal.create({
        data: {
          walletId: user.wallet!.id,
          amount: decimalAmount,
          status: WithdrawalStatus.PROCESSING,
          bankAccount: {},
        },
      });

      const transaction = await tx.transaction.create({
        data: {
          type: TransactionType.WITHDRAW,
          amount: decimalAmount.negated(),
          status: TransactionStatus.PENDING,
          walletId: user.wallet!.id,
          referenceType: 'withdrawal',
          referenceId: withdrawal.id,
          description: `Withdrawal to bank via Stripe`,
        },
      });

      // Create Stripe Payout on the user's Connect account
      this.stripeService
        .createPayout(amount, user.stripeAccountId!, 'usd', {
          userId,
          withdrawalId: withdrawal.id,
        })
        .then((payout) => {
          this.logger.log(`Payout created: ${payout.id} for user ${userId}`);
        })
        .catch(async (err) => {
          this.logger.error(`Payout creation failed: ${err.message}`);
          // Reverse the debit
          await this.prisma.wallet.update({
            where: { userId },
            data: {
              balance: { increment: decimalAmount },
              availableBalance: { increment: decimalAmount },
            },
          });
          await this.prisma.withdrawal.update({
            where: { id: withdrawal.id },
            data: { status: WithdrawalStatus.FAILED },
          });
          await this.prisma.transaction.update({
            where: { id: transaction.id },
            data: { status: TransactionStatus.FAILED },
          });
        });

      return { withdrawal, transaction };
    });
  }

  async handlePayoutPaid(payout: any): Promise<void> {
    const { withdrawalId } = payout.metadata || {};
    if (!withdrawalId) return;

    await this.prisma.withdrawal.update({
      where: { id: withdrawalId },
      data: { status: WithdrawalStatus.COMPLETED, processedAt: new Date() },
    });

    await this.prisma.transaction.updateMany({
      where: { referenceType: 'withdrawal', referenceId: withdrawalId },
      data: { status: TransactionStatus.COMPLETED },
    });

    this.logger.log(`Withdrawal ${withdrawalId} completed via payout ${payout.id}`);
  }

  async handlePayoutFailed(payout: any): Promise<void> {
    const { withdrawalId, userId } = payout.metadata || {};
    if (!withdrawalId) return;

    const withdrawal = await this.prisma.withdrawal.findUnique({
      where: { id: withdrawalId },
    });

    if (!withdrawal) return;

    // Reverse the debit
    await this.prisma.wallet.update({
      where: { id: withdrawal.walletId },
      data: {
        balance: { increment: withdrawal.amount },
        availableBalance: { increment: withdrawal.amount },
      },
    });

    await this.prisma.withdrawal.update({
      where: { id: withdrawalId },
      data: { status: WithdrawalStatus.FAILED },
    });

    await this.prisma.transaction.updateMany({
      where: { referenceType: 'withdrawal', referenceId: withdrawalId },
      data: { status: TransactionStatus.FAILED },
    });

    this.logger.warn(`Withdrawal ${withdrawalId} reversed due to payout failure`);
  }

  // ──────────────────────────────────────────────
  //  STRIPE CONNECT
  // ──────────────────────────────────────────────

  async getPendingCarrierPayouts() {
    return this.prisma.invoice.findMany({
      where: { status: InvoiceStatus.PAID },
      include: {
        shipment: { select: { shipmentId: true } },
        carrier: {
          select: {
            id: true,
            companyName: true,
            user: {
              select: {
                wallet: {
                  select: { pendingBalance: true, currency: true },
                },
              },
            },
          },
        },
      },
      orderBy: { paidAt: 'asc' },
    });
  }

  async releaseCarrierPayout(invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        carrier: {
          select: {
            user: {
              select: {
                id: true,
                stripeAccountId: true,
                wallet: {
                  select: { id: true, currency: true, pendingBalance: true },
                },
              },
            },
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    if (invoice.status !== InvoiceStatus.PAID) {
      throw new ConflictException(
        'Invoice is not awaiting carrier payout',
      );
    }

    const carrierUser = invoice.carrier.user;
    if (!carrierUser.wallet) {
      throw new WalletNotFoundException(carrierUser.id);
    }
    if (!carrierUser.stripeAccountId) {
      throw new TransactionFailedException(
        'Carrier does not have a Stripe Connect account',
      );
    }

    const transfer = await this.stripeService.createTransfer(
      invoice.carrierAmount.toNumber(),
      carrierUser.stripeAccountId,
      carrierUser.wallet.currency.toLowerCase(),
      { invoiceId: invoice.id, shipmentId: invoice.shipmentId },
      `shipment-invoice-${invoice.id}`,
    );

    const releasedInvoice = await this.prisma.$transaction(async (tx) => {
      const invoiceUpdate = await tx.invoice.updateMany({
        where: {
          id: invoice.id,
          status: InvoiceStatus.PAID,
          stripeTransferId: null,
        },
        data: {
          status: InvoiceStatus.RELEASED,
          stripeTransferId: transfer.id,
          releasedAt: new Date(),
        },
      });
      if (invoiceUpdate.count !== 1) {
        throw new ConflictException(
          'Carrier payout has already been released',
        );
      }

      const walletUpdate = await tx.wallet.updateMany({
        where: {
          id: carrierUser.wallet!.id,
          pendingBalance: { gte: invoice.carrierAmount },
        },
        data: {
          pendingBalance: { decrement: invoice.carrierAmount },
          availableBalance: { increment: invoice.carrierAmount },
          balance: { increment: invoice.carrierAmount },
        },
      });
      if (walletUpdate.count !== 1) {
        throw new TransactionFailedException(
          'Carrier pending balance does not cover this payout',
        );
      }

      const earningUpdate = await tx.transaction.updateMany({
        where: {
          walletId: carrierUser.wallet.id,
          referenceType: 'shipment_earning',
          referenceId: invoice.id,
          status: TransactionStatus.PENDING,
        },
        data: {
          status: TransactionStatus.COMPLETED,
          externalTransactionId: transfer.id,
        },
      });
      if (earningUpdate.count !== 1) {
        throw new TransactionFailedException(
          'Pending carrier earning transaction was not found',
        );
      }

      return tx.invoice.findUniqueOrThrow({ where: { id: invoice.id } });
    });

    return { invoice: releasedInvoice, transferId: transfer.id };
  }

  async createConnectAccount(userId: string, email: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new TransactionFailedException('User not found');

    if ((user as any).stripeAccountId) {
      throw new TransactionFailedException('User already has a Stripe Connect account');
    }

    const account = await this.stripeService.createConnectedAccount(email);

    await this.prisma.user.update({
      where: { id: userId },
      data: { stripeAccountId: account.id } as any,
    });

    this.logger.log(`Stripe Connect account created: ${account.id} for user ${userId}`);

    return { accountId: account.id };
  }

  async getConnectAccountLink(userId: string, refreshUrl: string, returnUrl: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new TransactionFailedException('User not found');

    const accountId = (user as any).stripeAccountId;
    if (!accountId) {
      throw new TransactionFailedException('User does not have a Stripe Connect account');
    }

    const accountLink = await this.stripeService.createAccountLink(accountId, refreshUrl, returnUrl);

    return { url: accountLink.url, expiresAt: accountLink.expires_at };
  }

  // ──────────────────────────────────────────────
  //  TRANSACTIONS
  // ──────────────────────────────────────────────

  async getTransactions(userId: string, limit = 20, offset = 0) {
    const wallet = await this.getWallet(userId);

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.transaction.count({ where: { walletId: wallet.id } }),
    ]);

    return { transactions, total };
  }
}
