import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { UserNotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(AuthGuard)
export class NotificationsController {
  constructor(
    private readonly userNotificationsService: UserNotificationsService,
  ) {}

  @Get()
  getNotifications(@Req() req) {
    return this.userNotificationsService.getNotifications(req.user.sub);
  }

  @Patch('read-all')
  markAllAsRead(@Req() req) {
    return this.userNotificationsService.markAllAsRead(req.user.sub);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') notificationId: string, @Req() req) {
    return this.userNotificationsService.markAsRead(
      req.user.sub,
      notificationId,
    );
  }

  @Delete(':id')
  deleteNotification(@Param('id') notificationId: string, @Req() req) {
    return this.userNotificationsService.deleteNotification(
      req.user.sub,
      notificationId,
    );
  }
}
