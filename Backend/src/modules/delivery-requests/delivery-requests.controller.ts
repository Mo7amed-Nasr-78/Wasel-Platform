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
import { RejectDeliveryRequestDto } from './dto/reject-delivery-request.dto';
import { DeliveryRequestsService } from './delivery-requests.service';

@Controller('delivery-requests')
export class DeliveryRequestsController {
  constructor(
    private readonly deliveryRequestsService: DeliveryRequestsService,
  ) {}

  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.CONFIRM_SHIPMENT_DELIVERY)
  @Get('pending')
  getPendingRequests(@Request() req) {
    return this.deliveryRequestsService.getPendingForOwner(req.user);
  }

  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.CONFIRM_SHIPMENT_DELIVERY)
  @Post(':id/confirm')
  confirmRequest(@Param('id') requestId: string, @Request() req) {
    return this.deliveryRequestsService.confirmDelivery(req.user, requestId);
  }

  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.CONFIRM_SHIPMENT_DELIVERY)
  @Post(':id/reject')
  rejectRequest(
    @Param('id') requestId: string,
    @Body() body: RejectDeliveryRequestDto,
    @Request() req,
  ) {
    return this.deliveryRequestsService.rejectDelivery(
      req.user,
      requestId,
      body.rejectReason,
    );
  }
}
