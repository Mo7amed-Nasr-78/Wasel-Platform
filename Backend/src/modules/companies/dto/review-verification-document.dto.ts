import { VerificationStatus } from '@prisma/client';
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsString,
  ValidateIf,
} from 'class-validator';

type ReviewVerificationStatus = Extract<
  VerificationStatus,
  'VERIFIED' | 'REJECTED'
>;

export class ReviewVerificationDocumentDto {
  @ApiProperty({
    enum: [VerificationStatus.VERIFIED, VerificationStatus.REJECTED],
  })
  @IsIn([VerificationStatus.VERIFIED, VerificationStatus.REJECTED])
  status: ReviewVerificationStatus;

  @ApiPropertyOptional({
    description: 'Required when status is REJECTED',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((dto: ReviewVerificationDocumentDto) =>
    dto.status === VerificationStatus.REJECTED,
  )
  @IsString()
  @IsNotEmpty()
  rejectionReason?: string;
}
