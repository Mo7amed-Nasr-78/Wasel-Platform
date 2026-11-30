import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpStatus,
  Request,
  UseInterceptors,
  UploadedFiles,
  Query,
} from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { ShipmentQueryParams } from '@/shared/filters';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ShipmentAttachments } from '@/shared/interfaces/interfaces';
import { Permission } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Get(':shipmentId/offers')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.VIEW_SHIPMENT_OFFERS)
  getShipmentsOffers(@Param('shipmentId') shipmentId: string, @Request() req) {
    const user = req.user;
    return this.shipmentsService.getShipmentOffers(user, shipmentId);
  }

  @Get(':id')
  getShipment(@Param('id') shipmentId: string) {
    return this.shipmentsService.getShipment(shipmentId);
  }

  @Get()
  getShipments(@Query() query: ShipmentQueryParams) {
    return this.shipmentsService.getShipments(query);
  }

  @Post('create')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.CREATE_SHIPMENTS)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'shipmentImgs', maxCount: 3 },
        { name: 'shipmentDocs', maxCount: 3 },
      ],
      {
        limits: { fileSize: 5 * 1024 * 1024 },
      },
    ),
  )
  createShipment(
    @Body() body,
    @Request() req,
    @UploadedFiles()
    shipmentAssets: ShipmentAttachments,
  ) {
    const { sub, companyVerificationStatus, companyType } = req.user;
    const data: CreateShipmentDto = JSON.parse(body.data);
    return this.shipmentsService.createShipment(
      { sub, companyVerificationStatus, companyType },
      data,
      shipmentAssets,
    );
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.DELETE_SHIPMENTS)
  deleteShipment(@Param('id') shpimentId: string, @Request() req) {
    const { sub, role, companyType } = req.user;
    return this.shipmentsService.deleteShipment(shpimentId, sub, role, companyType);
  }

  @Patch(':id/update')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.UPDATE_SHIPMENTS)
  updateShipment(
    @Param('id') shipmentId: string,
    @Body() body: UpdateShipmentDto,
  ) {
    return this.shipmentsService.updateShipment(shipmentId, body);
  }

  @Patch(':id/deliver')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.DELIVER_SHIPMENTS)
  deliverShipment(@Param('id') shipmentId: string, @Request() req) {
    const user = req.user;
    return this.shipmentsService.deliverShipment(user, shipmentId);
  }

  @Post(':id/assign')
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.ASSIGN_SHIPMENTS)
  assignDriverAndTruck(
    @Param('id') shipmentId: string,
    @Body() body: { driverId: string; truckId: string },
    @Request() req,
  ) {
    const user = req.user;
    const { driverId, truckId } = body;
    return this.shipmentsService.assignDriverAndTruck(
      user,
      shipmentId,
      driverId,
      truckId,
    );
  }
}
