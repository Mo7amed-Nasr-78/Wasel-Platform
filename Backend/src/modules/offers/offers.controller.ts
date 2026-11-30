import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { CreateOfferDTO } from './dto/create-offer.dto';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { Permission } from '../permissions/permissions.constants';

@Controller('offers')
@UseGuards(AuthGuard, RequirePermissionGuard)
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get('recent')
  @RequirePermission(Permission.VIEW_RECENT_OFFERS)
  getRecentOffers(@Request() req) {
    return this.offersService.getRecentOffers(req);
  }

  @Get()
  @RequirePermission(Permission.VIEW_OFFERS)
  getOffers() {
    return this.offersService.getOffers();
  }

  @Get(':id')
  @RequirePermission(Permission.VIEW_DETAILED_OFFERS)
  getOffer(@Param('id') offerId: string, @Request() req) {
    return this.offersService.getOffer(req.user.sub, offerId);
  }

  @Post(':shipmentId')
  @RequirePermission(Permission.CREATE_OFFERS)
  createOffer(
    @Param('shipmentId') shipmentId: string,
    @Body() body: CreateOfferDTO,
    @Request() req,
  ) {
    const userId = req.user.sub as string;
    return this.offersService.createOffer(userId, shipmentId, body);
  }

  @Post(':offerId/accept')
  @RequirePermission(Permission.ACCEPT_OFFERS)
  acceptOffer(@Param('offerId') offerId: string) {
    return this.offersService.acceptOffer(offerId);
  }

  @Post(':offerId/reject')
  @RequirePermission(Permission.REJECT_OFFERS)
  rejectOffer(@Param('offerId') offerId: string) {
    return this.offersService.rejectOffer(offerId);
  }

  @Delete(':offerId')
  @RequirePermission(Permission.DELETE_OFFERS)
  deleteOffer(@Param('offerId') offerId: string, @Request() req) {
    const userId = req.user.sub as string;
    return this.offersService.deleteOffer(userId, offerId);
  }
}
