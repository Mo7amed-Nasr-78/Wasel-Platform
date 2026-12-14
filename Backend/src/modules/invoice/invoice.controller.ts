import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  UseGuards,
  Param,
  Body,
} from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { CreateInvoiceDTO } from './dto/create-invoice.dto';
import { InvoiceStatus } from '@prisma/client';
import { Permission } from '../permissions/permissions.constants';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';

@Controller('invoice')
@UseGuards(AuthGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Get(':id')
  getInvoice(@Param('id') invoiceId: string) {
    return this.invoiceService.getInvoice(invoiceId);
  }

  @Get()
  getInvoices() {
    return this.invoiceService.getInvoices();
  }

  @Post(':id')
  @UseGuards(RequirePermissionGuard)
  @RequirePermission(Permission.CREATE_INVOICES)
  createInvoice(
    @Param('id') shipmentId: string,
    @Body() body: CreateInvoiceDTO,
  ) {
    return this.invoiceService.createInvoice(shipmentId, body);
  }

  @Patch(':id')
  @UseGuards(RequirePermissionGuard)
  @RequirePermission(Permission.UPDATE_INVOICES)
  updateInvoice(
    @Param('id') invoiceId: string,
    @Body('status') status: InvoiceStatus,
  ) {
    return this.invoiceService.updateInvoice(invoiceId, status);
  }

  @Delete(':id')
  @UseGuards(RequirePermissionGuard)
  @RequirePermission(Permission.DELETE_INVOICES)
  deleteInvoice(@Param('id') invoiceId: string) {
    return this.invoiceService.deleteInvoice(invoiceId);
  }
}
