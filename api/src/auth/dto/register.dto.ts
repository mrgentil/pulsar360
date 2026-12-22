import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { AccountType } from '@prisma/client';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) => String(value).trim().toLowerCase())
  email!: string;

  @IsString()
  @MaxLength(200)
  @MinLength(8, { message: 'Mot de passe trop court (min 8).' })
  // Au moins 1 majuscule, 1 minuscule, 1 chiffre
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'Le mot de passe doit contenir majuscule, minuscule et chiffre.',
  })
  password!: string;

  @IsString()
  @MinLength(1, { message: 'Indiquez votre nom.' })
  @MaxLength(80, { message: 'Nom trop long (80 caractères au plus).' })
  @Transform(({ value }) => String(value).trim())
  name!: string;

  @IsEnum(AccountType, { message: 'Choisissez ce que vous faites.' })
  accountType!: AccountType;

  /** Nom de l'agence, de l'entreprise ou nom public */
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Nom trop long (50 caractères au plus).' })
  @Transform(trim)
  organization?: string;
}
