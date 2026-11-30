import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ShipmentStatus } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TrackingShipmentDto } from './dto/tracking-shipment.dto';

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  async getInTransitShipments() {
    const shipments = await this.prisma.shipment.findMany({
      where: { status: ShipmentStatus.IN_TRANSIT },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        shipmentId: true,
        origin: true,
        destination: true,
        origin_lat: true,
        origin_lng: true,
        destination_lat: true,
        destination_lng: true,
        status: true,
        ETA: true,
        tracking_lat: true,
        tracking_lng: true,
        tracking_eta: true,
        updatedAt: true,
      },
    });

    return {
      total: shipments.length,
      shipments: shipments.map(
        ({ tracking_lat, tracking_lng, tracking_eta, ...shipment }) => ({
          ...shipment,
          trackingLatitude: tracking_lat?.toString(),
          trackingLongitude: tracking_lng?.toString(),
          trackingEta: tracking_eta ?? undefined,
        }),
      ),
    };
  }

  async updateShipmentTracking(
    user,
    shipmentId: string,
    data: TrackingShipmentDto,
  ) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        acceptedOffer: {
          include: { company: { select: { userId: true } } },
        },
      },
    });

    if (!shipment) {
      throw new HttpException('Shipment not found', HttpStatus.NOT_FOUND);
    }

    if (!shipment.acceptedOffer) {
      throw new HttpException(
        'No accepted offer for this shipment',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (shipment.acceptedOffer.company.userId !== user.sub) {
      throw new HttpException(
        'You are not authorized to update this shipment tracking',
        HttpStatus.FORBIDDEN,
      );
    }

    if (shipment.status !== ShipmentStatus.IN_TRANSIT) {
      throw new HttpException(
        'Only shipments in transit can be tracked',
        HttpStatus.BAD_REQUEST,
      );
    }

    const updatedShipment = await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: {
        tracking_lat: data.latitude,
        tracking_lng: data.longitude,
        tracking_eta: data.eta,
      },
      select: {
        id: true,
        shipmentId: true,
        status: true,
        tracking_lat: true,
        tracking_lng: true,
        tracking_eta: true,
        updatedAt: true,
      },
    });

    return {
      status: HttpStatus.OK,
      message: 'Shipment tracking updated successfully',
      tracking: updatedShipment,
    };
  }
}
