import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { NotificationsGateway } from './notifications.gateway';

@Processor('notification')
export class NotificationProcessor extends WorkerHost {

  constructor(private readonly notificationGateway: NotificationsGateway) { 
    super();
  };

  async process(job: Job) {
    console.log('Processing job:', job.name);

    if (job.name === 'send-notification') {
      const { receiverId, message } = job.data;

      this.notificationGateway.notifyUser(receiverId, message);

      console.log("Notification worker done successfully");
      return;
    }
  }
}
