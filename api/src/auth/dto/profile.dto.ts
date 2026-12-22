import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AccountType } from '@prisma/client';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Indiquez votre nom.' })
  @MaxLength(80, { message: 'Nom trop long (80 caractères au plus).' })
  @Transform(trim)
  name?: string;

  @IsOptional()
  @IsEnum(AccountType, { message: 'Type de compte inconnu.' })
  accountType?: AccountType;

  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Nom trop long (50 caractères au plus).' })
  @Transform(trim)
  organization?: string;
}
