import {
  Body,
  Controller,
  Param,
  Patch,
  Delete,
  Get,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { ShipmentQueryParams, UserQueryParams } from '@/shared/filters';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { UpdateUserDto } from './dto/updateUserDto';
import { UserAttachments } from '@/shared/interfaces/interfaces';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { Permission } from '../permissions/permissions.constants';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.VIEW_USERS)
  getUsers(@Query() query: UserQueryParams) {
    return this.userService.getUsers(query);
  }

  @Get('/shipments')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard)
  getUserShipments(@Req() req, @Query() query: ShipmentQueryParams) {
    const { sub, role, companyType } = req.user;
    return this.userService.getUserShipments(sub, role, companyType, query);
  }

  @Get('/offers')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard)
  getUserOffers(@Req() req) {
    const { sub, role, companyType } = req.user;
    return this.userService.getUserOffers(sub, role, companyType);
  }

  @Get('/invoices')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard)
  getUserInvoices(@Req() req) {
    const { username, companyType } = req.user;
    return this.userService.getUserInvoices(username, companyType);
  }

  @Get('/me')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard)
  getCurrentUser(@Req() req) {
    const username = req.user.username;
    return this.userService.getUser(username, true);
  }

  // @UseGuards(AuthGuard)
  @Get(':username')
  getUser(@Param('username') username: string) {
    return this.userService.getUser(username);
  }

  @Delete('delete')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard, RequirePermissionGuard)
  @RequirePermission(Permission.DELETE_USERS)
  deleteUser(@Req() req) {
    const userId = req.user.sub as string;
    return this.userService.deleteUser(userId);
  }

  @Patch('update')
  @ApiBearerAuth("bearer")
  @UseGuards(AuthGuard)
  @RequirePermission(Permission.UPDATE_USER_PROFILE)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'picture', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: 5 * 1024 * 1024,
        },
      },
    ),
  )
  updateUser(
    @Body() data: UpdateUserDto,
    @UploadedFiles() files: UserAttachments,
    @Req() req,
  ) {
    const userId = req.user.sub as string;
    return this.userService.updateUser(
      userId,
      data,
      files.picture?.[0],
    );
  }

  // @Post(':id/verify')
  // @UseGuards(AuthGuard, UserRoleGuard)
  // @Roles([UserRole.ADMIN])
  // verifyProfile(@Param('id') userId: string) {
  //   return this.userService.verifyProfile(userId);
  // }
}
