import {
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Controller,
  Request,
  UseGuards,
  Param,
} from '@nestjs/common';
import { AddressService } from './address.service';
import { CreateAddressDTO } from './dto/create-address.dto';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { UpdateAddressDTO } from './dto/update-address.dto';
import { UserRoleGuard } from '@/common/guards/user-role.guard';
import { UserRoles, CompanyTypes } from '@/common/decorators/roles.decorator';
import { CompanyTypeGuard } from '@/common/guards/company-type.guard';

@Controller('address')
@UseGuards(AuthGuard, UserRoleGuard)
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Get()
  @UserRoles(['ADMIN'])
  getAddresses() {
    return this.addressService.getAddresses();
  }

  @Get(':id')
  getAddress(@Param('id') addressId: string) {
    return this.addressService.getAddress(addressId);
  }

  @Post()
  @UserRoles(['ADMIN'])
  @CompanyTypes(["TRANSPORTATION"])
  @UseGuards(AuthGuard, UserRoleGuard, CompanyTypeGuard)
  newAddress(@Body() body: CreateAddressDTO, @Request() req) {
    return this.addressService.newAddress(req.user.sub, body);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  updateAddress(
    @Param('id') addressId: string,
    @Body() body: UpdateAddressDTO,
  ) {
    return this.addressService.updateAddress(addressId, body);
  }

  @Delete(':id')
  deleteAddress(@Param('id') addressId: string) {
    return this.addressService.deleteAddress(addressId);
  }
}
