import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './modules/user/user.module';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './modules/auth/auth.module';
import { AuthGuard } from './common/guards/jwtAuth.guard';
import { ShipmentsModule } from './modules/shipments/shipments.module';
import { OffersModule } from './modules/offers/offers.module';
import { AddressController } from './modules/address/address.controller';
import { AddressService } from './modules/address/address.service';
import { AddressModule } from './modules/address/address.module';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { PrismaModule } from './database/prisma/prisma.module';
import { R2Controller } from './shared/services/r2/r2.controller';
import { R2Service } from './shared/services/r2/r2.service';
import { DashboardController } from './modules/dashboard/dashboard.controller';
import { DashboardService } from './modules/dashboard/dashboard.service';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { WalletModule } from './modules/wallet';
import { TrucksModule } from './modules/trucks/trucks.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { StripeModule } from './modules/stripe';
import { BullModule } from '@nestjs/bullmq';
import { QueueOptions } from 'bullmq';
import { ConfigModule } from '@nestjs/config';
import { EmailModule } from './jobs/email/email.module';
import { NotificationsModule } from './jobs/notifications/notifications.module';
import { UserNotificationsModule } from './modules/notifications/notifications.module';
import { RedisModule } from './shared/services/redis/redis.module';
import { REDIS_CLIENT } from './shared/services/redis/redis.constants';
import Redis from 'ioredis';
import { CompaniesModule } from './modules/companies/companies.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { DeliveryRequestsModule } from './modules/delivery-requests/delivery-requests.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    RedisModule,
    UserModule,
    AuthModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: '1d',
      },
    }),
    BullModule.forRootAsync({
      imports: [RedisModule],

      inject: [REDIS_CLIENT],

      useFactory: (redis: Redis): QueueOptions => ({
        connection: redis as unknown as QueueOptions['connection'],
      }),
    }),
    ShipmentsModule,
    OffersModule,
    AddressModule,
    InvoiceModule,
    PrismaModule,
    DashboardModule,
    WalletModule,
    TrucksModule,
    DriversModule,
    CompaniesModule,
    TrackingModule,
    DeliveryRequestsModule,
    StripeModule,
    EmailModule,
    NotificationsModule,
    UserNotificationsModule,
  ],
  controllers: [
    AppController,
    AddressController,
    R2Controller,
    DashboardController,
  ],
  providers: [
    AppService,
    AuthGuard,
    AddressService,
    R2Service,
    DashboardService,
  ],
})
export class AppModule {}
