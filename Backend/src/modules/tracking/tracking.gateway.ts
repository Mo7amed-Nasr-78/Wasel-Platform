import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { TrackingService } from './tracking.service';
import { TrackingShipmentDto } from './dto/tracking-shipment.dto';

interface TrackingRequest extends TrackingShipmentDto {
  shipmentId: string;
}

@WebSocketGateway({
  cors: {
    origin: 'http://localhost:5173',
  },
})
export class TrackingGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly trackingService: TrackingService,
  ) {}

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;

      if (!token) {
        client.disconnect();
        return;
      }

      const user = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      if (!user.sub || !user.profileId) {
        client.disconnect();
        return;
      }

      client.data.user = user;
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    client.removeAllListeners('update-tracking');
    client.removeAllListeners('join-tracking');
  }

  @SubscribeMessage('join-tracking')
  joinTrackingRoom(
    @MessageBody() body: { shipmentId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!body?.shipmentId) {
      return { event: 'join-tracking', success: false };
    }

    client.join(this.trackingRoom(body.shipmentId));

    return {
      event: 'join-tracking',
      success: true,
      shipmentId: body.shipmentId,
    };
  }

  @SubscribeMessage('update-tracking')
  async updateTracking(
    @MessageBody() body: TrackingRequest,
    @ConnectedSocket() client: Socket,
  ) {
    const shipmentId = body?.shipmentId;
    const tracking = {
      latitude: body?.latitude,
      longitude: body?.longitude,
      eta: body?.eta,
    } as TrackingShipmentDto;

    if (!shipmentId) {
      return {
        event: 'update-tracking',
        success: false,
        message: 'shipmentId is required',
      };
    }

    if (
      !Number.isFinite(tracking.latitude) ||
      tracking.latitude < -90 ||
      tracking.latitude > 90 ||
      !Number.isFinite(tracking.longitude) ||
      tracking.longitude < -180 ||
      tracking.longitude > 180 ||
      typeof tracking.eta !== 'string' ||
      tracking.eta.trim().length === 0
    ) {
      return {
        event: 'update-tracking',
        success: false,
        message: 'latitude, longitude, and eta are invalid',
      };
    }

    const result = await this.trackingService.updateShipmentTracking(
      client.data.user,
      shipmentId,
      tracking,
    );

    this.server
      .to(this.trackingRoom(shipmentId))
      .emit('update-tracking', result.tracking);

    return {
      event: 'update-tracking',
      success: true,
      tracking: result.tracking,
    };
  }

  private trackingRoom(shipmentId: string) {
    return `shipment:${shipmentId}`;
  }
}
