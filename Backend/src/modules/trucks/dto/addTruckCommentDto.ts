import { IsNotEmpty, IsString } from 'class-validator';

export class AddTruckCommentDto {
  @IsString()
  @IsNotEmpty()
  comment: string;
}
