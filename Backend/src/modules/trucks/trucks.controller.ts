import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  Delete,
  Put,
} from '@nestjs/common';
import { TrucksService } from './trucks.service';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AddTruckDto } from './dto/addTruckDto';
import { UpdateTruckDto } from './dto/updateTruckDto';
import { TruckAttachments } from '@/shared/interfaces/interfaces';
import { AddTruckCommentDto } from './dto/addTruckCommentDto';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { Permission } from '../permissions/permissions.constants';

@Controller('trucks')
@UseGuards(AuthGuard, RequirePermissionGuard)
export class TrucksController {
  constructor(private readonly trucksService: TrucksService) {}

  @Get()
  @RequirePermission(Permission.VIEW_TRUCKS)
  getTrucks(@Req() req) {
    const { sub, role } = req.user;
    return this.trucksService.getTrucks(sub, role);
  }

  @Get(':truckId')
  @RequirePermission(Permission.VIEW_DETAILED_TRUCKS)
  getTruck(@Req() req, @Param('truckId') truckId: string) {
    const { sub } = req.user;
    return this.trucksService.getTrucks(sub, truckId);
  }

  @Post(':truckId/comment')
  @RequirePermission(Permission.COMMENT_ON_TRUCKS)
  commentTruck(
    @Param('truckId') truckId: string,
    @Body() data: AddTruckCommentDto,
  ) {
    return this.trucksService.commentTruck(truckId, data.comment);
  }

  @Post('add')
  @RequirePermission(Permission.CREATE_TRUCKS)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'truck_license_front', maxCount: 1 },
        { name: 'truck_license_back', maxCount: 1 },
        { name: 'truck_front', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 5 * 1024 * 1024,
        },
      },
    ),
  )
  addTruck(
    @Body() data: AddTruckDto,
    @UploadedFiles()
    truckAttachments: TruckAttachments,
    @Req() req,
  ) {
    const user = req.user;
    return this.trucksService.addTruck(user, data, truckAttachments);
  }

  @Delete(':truckId')
  @RequirePermission(Permission.DELETE_TRUCKS)
  deleteTruck(@Param('truckId') truckId: string, @Req() req) {
    const user = req.user;
    return this.trucksService.deleteTruck(user, truckId);
  }

  @Put(':truckId')
  @RequirePermission(Permission.UPDATE_TRUCKS)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'truck_license_front', maxCount: 1 },
        { name: 'truck_license_back', maxCount: 1 },
        { name: 'truck_front', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 5 * 1024 * 1024,
        },
      },
    ),
  )
  updateTruck(
    @Param('truckId') truckId: string,
    @Body() data: UpdateTruckDto,
    @UploadedFiles()
    truckAttachments: TruckAttachments,
    @Req() req,
  ) {
    const user = req.user;
    return this.trucksService.updateTruck(
      user,
      truckId,
      data,
      truckAttachments,
    );
  }

  @Post(':id/verify')
  @RequirePermission(Permission.VERIFY_TRUCKS)
  verifyTruck(@Param('id') truckId: string) {
    console.log(truckId);
    return this.trucksService.verifyTruck(truckId);
  }
}
