import { PrismaService } from '@/database/prisma/prisma.service';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class UserNotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  getNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: {
        company: {
          userId,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        company: {
          userId,
        },
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return {
      status: HttpStatus.OK,
      message: 'All notifications marked as read',
      count: result.count,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        company: {
          userId,
        },
      },
      data: {
        isRead: true,
      },
    });

    if (result.count === 0) {
      throw new HttpException('Notification not found', HttpStatus.NOT_FOUND);
    }

    return {
      status: HttpStatus.OK,
      message: 'Notification marked as read',
    };
  }

  async deleteNotification(userId: string, notificationId: string) {
    const result = await this.prisma.notification.deleteMany({
      where: {
        id: notificationId,
        company: {
          userId,
        },
      },
    });

    if (result.count === 0) {
      throw new HttpException('Notification not found', HttpStatus.NOT_FOUND);
    }

    return {
      status: HttpStatus.OK,
      message: 'Notification deleted successfully',
    };
  }
}
