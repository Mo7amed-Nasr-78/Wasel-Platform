import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { DriversService } from './drivers.service';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { CreateDriverDto } from './dto/createDriverDto';
import { UpdateDriverDto } from './dto/updateDriverDto';
import { DriverAttachments } from '@/shared/interfaces/interfaces';
import { createDriverVacationDto } from './dto/createDriverVacationDto';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { Permission } from '../permissions/permissions.constants';

@UseGuards(AuthGuard, RequirePermissionGuard)
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get()
  @RequirePermission(Permission.VIEW_DRIVERS)
  getDrivers(@Req() req) {
    return this.driversService.getDrivers(req);
  }

  @Get(':driverId')
  @RequirePermission(Permission.VIEW_DETAILED_DRIVERS)
  getDriver(@Param('driverId') driverId: string) {
    return this.driversService.getDriver(driverId);
  }

  @Post('add')
  @RequirePermission(Permission.CREATE_DRIVERS)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'picture', maxCount: 1 },
        { name: 'license_front', maxCount: 1 },
        { name: 'license_back', maxCount: 1 },
        { name: 'national_id_card_front', maxCount: 1 },
        { name: 'national_id_card_back', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 5 * 1024 * 1024,
        },
      },
    ),
  )
  createDriver(
    @Body() data: CreateDriverDto,
    @UploadedFiles() attachments: DriverAttachments,
    @Req() req,
  ) {
    const user = req.user;
    return this.driversService.createDriver(user, data, attachments);
  }

  @Delete(':driverId')
  @RequirePermission(Permission.DELETE_DRIVERS)
  deleteDriver(@Param('driverId') driverId: string, @Req() req) {
    const user = req.user;
    return this.driversService.deleteDriver(user, driverId);
  }

  @Put(':driverId')
  @RequirePermission(Permission.UPDATE_DRIVERS)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'picture', maxCount: 1 },
        { name: 'license_front', maxCount: 1 },
        { name: 'license_back', maxCount: 1 },
        { name: 'national_id_card_front', maxCount: 1 },
        { name: 'national_id_card_back', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 5 * 1024 * 1024,
        },
      },
    ),
  )
  updateDriver(
    @Param('driverId') driverId: string,
    @Body() data: UpdateDriverDto,
    @UploadedFiles() attachments: DriverAttachments,
    @Req() req,
  ) {
    const user = req.user;
    return this.driversService.updateDriver(user, driverId, data, attachments);
  }

  @Post(':driverId/vacations/add')
  @RequirePermission(Permission.ADD_DRIVER_VACATIONS)
  addVacation(
    @Param('driverId') driverId: string,
    @Body() dto: createDriverVacationDto,
  ) {
    return this.driversService.addVacation(
      driverId,
      dto.from_date,
      dto.to_date,
    );
  }

  @Patch('vacations/:vacationId/return')
  @RequirePermission(Permission.RETURN_DRIVER_VACATIONS)
  returnFromVacation(@Param('vacationId') vacationId: string) {
    return this.driversService.returnFromVacation(vacationId);
  }

  @Patch('vacations/:vacationId/extend')
  @RequirePermission(Permission.EXTEND_DRIVER_VACATIONS)
  extendVacation(
    @Param('vacationId') vacationId: string,
    @Body() dto: { to_date: string },
  ) {
    return this.driversService.extendVacation(vacationId, dto.to_date);
  }

  @Post(':id/verify')
  @RequirePermission(Permission.VERIFY_DRIVERS)
  verifyDriver(@Param('id') driverId: string) {
    return this.driversService.verifyDriver(driverId);
  }
}
