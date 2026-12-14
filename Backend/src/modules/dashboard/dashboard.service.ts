import { PrismaService } from '@/database/prisma/prisma.service';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CompanyType, ShipmentStatus, UserRole } from '@prisma/client';

@Injectable()
export class DashboardService {

    constructor(
        private readonly prismaService: PrismaService,
    ) {}

    async getStats (req) {
        const { sub: userId, companyType, role } = req.user;

        let res = {};

        if (CompanyType.TRANSPORTATION.includes(companyType) || CompanyType.MANUFACTURER.includes(companyType)) {
            const shipments  = await this.prismaService.shipment.count({
                where: {
                    company: {
                        userId
                    }
                }
            });

            const activeShipments = await this.prismaService.shipment.count({
                where: {
                    status: CompanyType.TRANSPORTATION.includes(companyType)
                        ? { in: [ShipmentStatus.IN_PROGRESS, ShipmentStatus.IN_TRANSIT, ShipmentStatus.DELIVERY_REQUESTED] }
                        : { in: [ShipmentStatus.PENDING, ShipmentStatus.DELIVERY_REQUESTED] },
                    company: {
                        userId
                    }, 
                }
            });
    
            const compoletedShipments = await this.prismaService.shipment.count({
                where: {
                    status: ShipmentStatus.DELIVERED,
                    company: {
                        userId
                    }
                }
            });

            const wallet = await this.prismaService.wallet.findUnique({
                where: {
                    userId,
                },
                select: {
                    balance: true
                }
            })

            if (!wallet) throw new HttpException("Failed to retrieve wallet balance", HttpStatus.INTERNAL_SERVER_ERROR);

            res["shipments"] = shipments;
            res["activeShipments"] = activeShipments;
            res["completedShipments"] = compoletedShipments;
            res["balance"] = wallet.balance || 0;
            res["totalSpent"] = 0;

        }

        if (UserRole.ADMIN.includes(role)) {
            // const shipments  = await this.prismaService.shipment.count();

            const activeShipments = await this.prismaService.shipment.count({
                where: {
                    status: {
                        in: [ShipmentStatus.PENDING, ShipmentStatus.IN_PROGRESS, ShipmentStatus.IN_TRANSIT, ShipmentStatus.DELIVERY_REQUESTED]
                    }
                }
            });

            const compoletedShipments = await this.prismaService.shipment.count({
                where: {
                    status: ShipmentStatus.DELIVERED,
                }
            });

            const delayedShipments = await this.prismaService.shipment.count({
                where: {
                    status: ShipmentStatus.DELAYED
                }
            })

            const wallet = await this.prismaService.wallet.findUnique({
                where: {
                    userId,
                },
                select: {
                    balance: true
                }
            })

            if (!wallet) throw new HttpException("Failed to retrieve wallet balance", HttpStatus.INTERNAL_SERVER_ERROR);

            // res["shipments"] = shipments;
            res["activeShipments"] = activeShipments;
            res["completedShipments"] = compoletedShipments;
            res["delayedShipments"] = delayedShipments;
            res["balance"] = wallet.balance || 0;
        }

        return res;
    }
}
