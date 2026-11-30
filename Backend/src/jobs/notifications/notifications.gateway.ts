import {
    WebSocketGateway,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
    WebSocketServer,
    OnGatewayConnection,
    OnGatewayDisconnect,
  } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

  @WebSocketGateway({
    cors: {
      origin: 'http://localhost:5173',
    },
  })
  export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    constructor( private readonly jwtService: JwtService ) {}

    async handleConnection(client: Socket) {
      try {
        const token = client.handshake.auth?.token;

        if (!token) {
          console.log("No token provided");
          client.disconnect();
          return;
        }

        const payload = this.jwtService.verify(token, {
          secret: process.env.jWT_SECRET
        });
        const userId = payload.sub;
        console.log("User socket register id: ", userId);

        if (!userId) {
          console.log("No user id in token");
          client.disconnect();
          return;
        }

        client.data.userId = userId;
        client.join(`user:${userId}`);

        console.log(`User ${userId} connected with socket ${client.id}`);
      } catch (err) {
        console.log(err);
        client.disconnect();
      }
    }

    handleDisconnect(client: Socket) {
      console.log(`User ${client.id} disconnected`);
    }

    // @SubscribeMessage('new_notification')
    // sendNotificationToUser(
    //   @MessageBody() message: string,
    //   @ConnectedSocket() client: Socket,
    // ) {
    //   console.log('Message recieved: ', message);

    //   client.emit('new_notification', `Sercer recieved ${message}`);
    // }

    notifyUser(userId: string, payload: any) {
      this.server.to(`user:${userId}`).emit('newNotification', payload);
    }
  }
