import { VerificationOrderStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import type { VerificationOrderQueryParams } from '@/shared/filters';

export class VerificationOrdersQueryDto
  implements VerificationOrderQueryParams
{
  @IsOptional()
  @IsEnum(VerificationOrderStatus)
  status?: VerificationOrderStatus;

  @IsOptional()
  @IsDateString({ strict: true })
  createdAt?: string;
}
