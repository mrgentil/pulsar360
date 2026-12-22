import { Transform, Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { AccountType } from '@prisma/client';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Comptes sur les réseaux : @pseudo ou adresse complète */
export class SocialsDto {
  @IsOptional() @IsString() @MaxLength(100) @Transform(trim) instagram?: string;
  @IsOptional() @IsString() @MaxLength(100) @Transform(trim) facebook?: string;
  @IsOptional() @IsString() @MaxLength(100) @Transform(trim) tiktok?: string;
  @IsOptional() @IsString() @MaxLength(100) @Transform(trim) youtube?: string;
  @IsOptional() @IsString() @MaxLength(100) @Transform(trim) linkedin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  @ValidateIf((_, v) => !!v)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }, { message: 'Site web : adresse complète attendue, avec https://' })
  website?: string;
}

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

  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'Présentation trop longue (300 caractères au plus).' })
  @Transform(trim)
  bio?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SocialsDto)
  socials?: SocialsDto;
}

export class OnboardingDto {
  @IsEnum(AccountType, { message: 'Choisissez ce que vous faites.' })
  accountType!: AccountType;

  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Nom trop long (50 caractères au plus).' })
  @Transform(trim)
  organization?: string;
}
