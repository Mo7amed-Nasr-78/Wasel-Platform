import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CompanyType, Offer, OfferStatus, UserRole } from '@prisma/client';
import { CreateOfferDTO } from './dto/create-offer.dto';
import { NotificationsService } from '@/jobs/notifications/notifications.service';

function addCompanyName<
  T extends {
    id: string;
    companyName: string | null;
    user: { profile: object | null };
  },
>(company: T) {
  return {
    ...(company.user.profile ?? {}),
    companyId: company.id,
    company_name: company.companyName,
  };
}

@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationsService
  ) { }

  async getOffer(userId: string, offerId: string): Promise<Offer> {
    const offer = await this.prisma.offer.findUnique({
      where: {
        id: offerId,
        company: {
          userId,
        },
      },
    });

    if (!offer) {
      throw new HttpException('Offer not found', HttpStatus.BAD_REQUEST);
    }

    return offer;
  }

  async getRecentOffers(req) {
    const { sub: userId , role, companyType } = req.user;

    let recentOffers = []

    if (role === UserRole.ADMIN) {
      const recentTenOffers = await this.prisma.offer.findMany({
        where: {
          status: "PENDING"
        },
        select: {
          id: true,
          price: true,
          proposal: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          companyId: true,
          company: {
            select: {
              id: true,
              companyName: true,
              user: {
                select: {
                  profile: {
                    select: {
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            }
          },
          shipment: {
            select: {
              origin: true,
              destination: true,
              distance: true,
              ETA: true,
              id: true,
              shipmentId: true,
              company: {
                select: {
                  id: true,
                  companyName: true,
                  user: {
                    select: {
                      profile: {
                        select: {
                          username: true,
                          first_name: true,
                          last_name: true,
                          picture: true,
                        },
                      },
                    },
                  },
                }
              },
            }
          }
        },
        orderBy: {
          createdAt:  "desc"
        },
        take: 10
      });

      recentOffers = recentTenOffers;
    }

    if (companyType === CompanyType.MANUFACTURER) {
      const recentTenOffers = await this.prisma.offer.findMany({
        where: { 
          status: {
            in: ["PENDING"]
          },
          shipment: {
            company: {
              userId
            }
          }
        },
        select: {
          id: true,
          price: true,
          proposal: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          companyId: true,
          company: {
            select: {
              id: true,
              companyName: true,
              user: {
                select: {
                  profile: {
                    select: {
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            }
          },
          shipment: {
            select: {
              origin: true,
              destination: true,
              distance: true,
              ETA: true,
              id: true,
              shipmentId: true,
              company: {
                select: {
                  id: true,
                  companyName: true,
                  user: {
                    select: {
                      profile: {
                        select: {
                          username: true,
                          first_name: true,
                          last_name: true,
                          picture: true,
                        },
                      },
                    },
                  },
                }
              },
            }
          }
        },
        orderBy: {
          createdAt:  "desc"
        },
        take: 10,
      });

      recentOffers = recentTenOffers;
    }

    if (companyType === CompanyType.TRANSPORTATION) {
      const recentTenOffers = await this.prisma.offer.findMany({
        where: {
          company: {
            userId
          }
        },
        select: {
          id: true,
          price: true,
          proposal: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          companyId: true,
          company: {
            select: {
              id: true,
              companyName: true,
              user: {
                select: {
                  profile: {
                    select: {
                      username: true,
                      first_name: true,
                      last_name: true,
                      picture: true,
                    },
                  },
                },
              },
            }
          },
          shipment: {
            select: {
              origin: true,
              destination: true,
              distance: true,
              ETA: true,
              id: true,
              shipmentId: true,
              company: {
                select: {
                  id: true,
                  companyName: true,
                  user: {
                    select: {
                      profile: {
                        select: {
                          username: true,
                          first_name: true,
                          last_name: true,
                          picture: true,
                        },
                      },
                    },
                  },
                }
              },
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        },
        take: 10,
      });

      recentOffers = recentTenOffers;
    }

    if (recentOffers.length < 1) {
      throw new HttpException("No offers found", HttpStatus.NO_CONTENT);
    }

    return recentOffers.map((offer) => ({
      ...offer,
      profile: addCompanyName(offer.company),
      shipment: {
        ...offer.shipment,
        profile: addCompanyName(offer.shipment.company),
      },
    }));
  }

  async getOffers() {
    const offers = await this.prisma.offer.findMany({
      include: {
        company: {
          select: {
            id: true,
            companyName: true,
            user: {
              select: {
                profile: {
                  select: {
                    username: true,
                    first_name: true,
                    last_name: true,
                    picture: true,
                  },
                },
              },
            },
          },
        },
        shipment: true
      }
    });

    if (offers.length < 1) {
      throw new HttpException('Offers not found', HttpStatus.NOT_FOUND);
    }

    return offers.map((offer) => ({
      ...offer,
      profile: addCompanyName(offer.company),
    }));
  }

  async createOffer(
    userId: string,
    shipmentId: string,
    { price, proposal }: CreateOfferDTO,
  ): Promise<{
    status: HttpStatus;
    message: string;
    newOffer: Offer;  
  }> {

    const shipment = await this.prisma.shipment.findUnique({
      where: {
        id: shipmentId,
        status: "PENDING"
      }
    });

    if (!shipment)
      throw new HttpException("Invalid shipment id", HttpStatus.BAD_REQUEST);

    const company = await this.prisma.company.findUnique({
      where: {
        userId
      },
    })

    if (!company) {
      throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
    }

    const existingOffer = await this.prisma.offer.findFirst({
      where: {
        shipmentId,
        status: "PENDING",
        company: {
          userId
        }
      }
    });

    if (existingOffer)
      throw new HttpException(`You've already sent your offer and ${existingOffer.status}`, HttpStatus.BAD_REQUEST);

    const newOffer = await this.prisma.offer.create({
      data: {
        price,
        proposal,
        shipmentId,
        companyId: company.id,
      }
    });

    if (!newOffer)
      throw new HttpException('Failed to send your offer', HttpStatus.INTERNAL_SERVER_ERROR);

    // Current shipment's offers count
    const shipmentOffers = await this.prisma.offer.count({
      where: {
        shipmentId 
      }
    });

    // Best shipment offer price
    const bestPrice = await this.prisma.offer.aggregate({
      _min: {
        price: true
      }
    });

    const updateShipment = await this.prisma.shipment.update({
      where: {
        id: shipmentId
      },
      data: {
        // bestPrice: bestPrice,
        offerCount: shipmentOffers
      }
    })

    if (!updateShipment)
      throw new HttpException("Failed tp update shipment", HttpStatus.INTERNAL_SERVER_ERROR);

    return {
      status: HttpStatus.CREATED,
      message: 'Your offer sent successfully',
      newOffer,
    };
  }

  async acceptOffer(offerId: string): Promise<Offer> | null {

    const acceptOffer = await this.prisma.offer.update({
      where: {
        id: offerId,
        status: "PENDING"
      },
      data: {
        status: "ACCEPTED"
      },
      include: {
        company: {
          select: {
            id: true,
            userId: true,
          }
        }
      }
    });

    if (!acceptOffer)
      throw new HttpException("Failed to accept offer", HttpStatus.INTERNAL_SERVER_ERROR);
    
    const rejectOtherOffers = await this.prisma.offer.updateMany({
      where: {
        shipmentId: acceptOffer.shipmentId,
        status: "PENDING"
      }, 
      data: {
        status: "REJECTED"
      }
    })

    if (!rejectOtherOffers)
      throw new HttpException("Failed to reject offers", HttpStatus.INTERNAL_SERVER_ERROR);
    
    const updateShipment = await this.prisma.shipment.update({
      where: {
        id: acceptOffer.shipmentId
      },
      data: {
        status: "IN_PROGRESS",
        acceptedOfferId: offerId
      }
    })
    
    if (!updateShipment)
      throw new HttpException("Failed to update shipment", HttpStatus.INTERNAL_SERVER_ERROR);

    // notify offer owner
    await this.notificationService.sendNotificationToUser(
      acceptOffer.company.userId,
      {
        title: "Offer Accepted",
        message: "Your offer has been accepted.",
        type: "OFFER_ACCEPTED",
        shipmentId: acceptOffer.shipmentId,
      }
    )

    return acceptOffer;
  }

  async rejectOffer(offerId: string): Promise<Offer> {

    // Check if offer is rejected
    const offerRejected = await this.prisma.offer.findUnique({
      where: {
        id: offerId,
        status: "REJECTED"
      }
    })

    if (offerRejected) {
      throw new HttpException('Offer has been rejected', HttpStatus.BAD_REQUEST);
    }

    const updatedOffer = await this.prisma.offer.update({
      where: {
        id: offerId,
        status: "PENDING"
      }, 
      data: {
        status: "REJECTED"
      }
    });
    
    if (!updatedOffer)
      throw new HttpException("Failed to update shipment offer", HttpStatus.INTERNAL_SERVER_ERROR );

    return updatedOffer;
  }

  async updateOffer(offerId: string, status: string): Promise<Offer> {
    if (!OfferStatus[status]) {
      throw new HttpException('Invalid offer status', HttpStatus.BAD_REQUEST);
    }

    const offer = await this.prisma.offer.findUnique({
      where: {
        id: offerId,
        status: OfferStatus.PENDING,
      },
    });

    if (!offer) {
      throw new HttpException('Offer not found', HttpStatus.BAD_REQUEST);
    }

    const updateOffer = await this.prisma.offer.update({
      where: {
        id: offerId,
      },
      data: {
        status: OfferStatus[status],
      },
    });

    return updateOffer;
  }

  async deleteOffer(
    userId: string,
    offerId: string,
  ): Promise<{
    message: string;
    offer: Offer;
  }> {
    const offer = await this.prisma.offer.findUnique({
      where: {
        id: offerId,
        status: "PENDING",
        // OR: [
        //   { status: "PENDING" },
        //   { status: "REJECTED" }
        // ],
        company: {
          userId
        }
      },
    });

    if (!offer) {
      throw new HttpException('No offer found', HttpStatus.NO_CONTENT);
    }

    const deletedOffer = await this.prisma.offer.delete({
      where: {
        id: offerId,
        status: "PENDING",
        // OR: [
        //   { status: "REJECTED" }
        // ],
        company: {
          userId
        }
      },
    });

    return {
      message: 'Offer cancelled and deleted successfully',
      offer: deletedOffer,
    };
  }
}
