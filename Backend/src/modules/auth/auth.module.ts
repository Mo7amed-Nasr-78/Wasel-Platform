import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaService } from '@/database/prisma/prisma.service';
import { JwtModule } from '@nestjs/jwt';
import { WalletService } from '../wallet';
import { StripeService } from '../stripe';
import { EmailModule } from '@/jobs/email/email.module';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
    EmailModule
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PrismaService,
    WalletService,
    StripeService,
  ],
})
export class AuthModule {}
