import { CompanyType } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class SignupDto {
  @IsString()
  @MinLength(8)
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9_-]*[a-zA-Z0-9-_]$/, {
      message: "Invalid username use letters & { -, _ }"
  })
  username: string;

  @IsOptional()
  companyName: string;

  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsNotEmpty()
  @IsEnum(CompanyType, {
    message: 'Invalid user companyType',
  })
  companyType: CompanyType;
}
