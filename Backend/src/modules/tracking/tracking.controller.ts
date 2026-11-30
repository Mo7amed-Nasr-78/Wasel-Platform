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
import { Permission } from '@/modules/permissions/permissions.constants';
import { RequirePermission } from '@/modules/permissions/require-permission.decorator';
import { RequirePermissionGuard } from '@/modules/permissions/require-permission.guard';
import { TrackingService } from './tracking.service';
import { TrackingShipmentDto } from './dto/tracking-shipment.dto';

@Controller('tracking')
@UseGuards(AuthGuard, RequirePermissionGuard)
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get()
  @RequirePermission(Permission.VIEW_SHIPMENTS)
  getInTransitShipments() {
    return this.trackingService.getInTransitShipments();
  }

  @Post(':shipmentId')
  @RequirePermission(Permission.TRACK_SHIPMENTS)
  updateShipmentTracking(
    @Param('shipmentId') shipmentId: string,
    @Body() body: TrackingShipmentDto,
    @Request() req,
  ) {
    return this.trackingService.updateShipmentTracking(
      req.user,
      shipmentId,
      body,
    );
  }
}
