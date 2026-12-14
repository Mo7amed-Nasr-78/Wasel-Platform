import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class RejectDeliveryRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  rejectReason: string;
}
