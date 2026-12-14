import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { Permission } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { CreateDeliveryRequestDto } from './dto/create-delivery-request.dto';
import { DeliveryRequestsService } from './delivery-requests.service';

@Controller('shipments')
export class ShipmentDeliveryRequestsController {
  constructor(
    private readonly deliveryRequestsService: DeliveryRequestsService,
  ) {}

  @Post(':id/delivery-request')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.DELIVER_SHIPMENTS)
  requestShipmentDelivery(
    @Param('id') shipmentId: string,
    @Body() body: CreateDeliveryRequestDto,
    @Request() req,
  ) {
    return this.deliveryRequestsService.requestDelivery(
      req.user,
      shipmentId,
      body,
    );
  }

  @Get(':id/delivery-requests')
  @UseGuards(AuthGuard)
  getDeliveryRequestHistory(
    @Param('id') shipmentId: string,
    @Request() req,
  ) {
    return this.deliveryRequestsService.getHistory(req.user, shipmentId);
  }
}
