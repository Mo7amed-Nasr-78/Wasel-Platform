import { PrismaService } from '@/database/prisma/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { HttpStatus, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('notification') private readonly notificationQueue: Queue,
  ) {}

  async sendNotificationToUser(receiverId: string, message: unknown) {
    const storedMessage =
      typeof message === 'string' ? message : JSON.stringify(message);

    const notification = await this.prisma.notification.create({
      data: {
        company: { connect: { userId: receiverId } },
        message: storedMessage,
      },
    });

    let queued = false;

    try {
      await Promise.race([
        this.notificationQueue.add('send-notification', {
          receiverId,
          message,
        }, {
          removeOnComplete: {
            age: 3600,
            count: 1000,
          },

          removeOnFail: {
            age: 24 * 3600,
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Redis queue timeout')), 3000),
        ),
      ]);

      queued = true;
    } catch (error) {
      console.error('Notification queue unavailable:', error);
    }

    return {
      status: HttpStatus.CREATED,
      message: queued
        ? 'Notification has been sent successfully'
        : 'Notification saved and will be delivered later',
      notification,
      queued,
    };
  }
}
