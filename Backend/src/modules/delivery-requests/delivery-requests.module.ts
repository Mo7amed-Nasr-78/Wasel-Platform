import { Module } from '@nestjs/common';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { NotificationsModule } from '@/jobs/notifications/notifications.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { DeliveryRequestsController } from './delivery-requests.controller';
import { DeliveryRequestsService } from './delivery-requests.service';
import { ShipmentDeliveryRequestsController } from './shipment-delivery-requests.controller';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [PrismaModule, NotificationsModule, PermissionsModule],
  controllers: [
    DeliveryRequestsController,
    ShipmentDeliveryRequestsController,
  ],
  providers: [DeliveryRequestsService, JwtService],
})
export class DeliveryRequestsModule {}
