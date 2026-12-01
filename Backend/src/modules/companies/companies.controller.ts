import {
  Controller,
  Body,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiAcceptedResponse,
  ApiBody,
  ApiConsumes,
  ApiTags,
} from '@nestjs/swagger';
import { DocumentType } from '@prisma/client';
import type { Request as ExpressRequest } from 'express';
import { AuthGuard } from '@/common/guards/jwtAuth.guard';
import { RequirePermissionGuard } from '../permissions/require-permission.guard';
import { RequirePermission } from '../permissions/require-permission.decorator';
import { Permission } from '../permissions/permissions.constants';
import { CompaniesService } from './companies.service';
import { ReviewVerificationDocumentDto } from './dto/review-verification-document.dto';
import { VerificationOrdersQueryDto } from './dto/verification-orders-query.dto';

type AuthenticatedRequest = ExpressRequest & {
  user: {
    sub: string;
  };
};

type ReplacementUpload = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
};

const documentFields = Object.values(DocumentType).map((name) => ({
  name,
  maxCount: 1,
}));

const documentUploadProperties = Object.fromEntries(
  Object.values(DocumentType).map((name) => [
    name,
    { type: 'string', format: 'binary' },
  ]),
);

@ApiTags('companies')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard, RequirePermissionGuard)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @RequirePermission(Permission.VIEW_COMPANIES)
  getCompanies() {
    return this.companiesService.getCompanies();
  }

  @Patch(':companyId/verify')
  @RequirePermission(Permission.VERIFY_COMPANIES)
  verifyCompany(@Param('companyId') companyId: string) {
    return this.companiesService.verifyCompany(companyId);
  }

  @Get('verification-orders')
  @RequirePermission(Permission.VIEW_VERIFICATION_ORDERS)
  getVerificationOrders(@Query() query: VerificationOrdersQueryDto) {
    return this.companiesService.getVerificationOrders(query);
  }

  @Get('verification-orders/current')
  getCurrentVerificationOrder(@Req() req: AuthenticatedRequest) {
    return this.companiesService.getCurrentVerificationOrder(req.user.sub);
  }

  @Patch('verification-documents/:documentId/replace')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  replaceVerificationDocument(
    @Param('documentId') documentId: string,
    @UploadedFile() file: ReplacementUpload,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.replaceRejectedVerificationDocument(
      req.user.sub,
      documentId,
      file,
    );
  }

  @Patch('verification-documents/:documentId/review')
  @RequirePermission(Permission.VERIFY_COMPANY_DOCUMENTS)
  reviewVerificationDocument(
    @Param('documentId') documentId: string,
    @Body() dto: ReviewVerificationDocumentDto,
  ) {
    return this.companiesService.reviewVerificationDocument(documentId, dto);
  }

  @Post('verification-orders')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({
    description: 'Verification documents queued for upload',
    schema: {
      type: 'object',
      properties: {
        verificationOrderId: { type: 'string' },
        jobId: { type: 'string' },
        status: { type: 'string', example: 'PROCESSING' },
      },
    },
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: documentUploadProperties,
    },
  })
  @UseInterceptors(
    FileFieldsInterceptor(documentFields, {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  createVerificationOrder(
    @UploadedFiles()
    files: Partial<Record<DocumentType, Express.Multer.File[]>>,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.createVerificationOrder(req.user.sub, files);
  }
}
