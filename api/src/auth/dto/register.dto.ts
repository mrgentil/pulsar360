import { Transform } from 'class-transformer';
import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) => String(value).trim().toLowerCase())
  email!: string;

  @IsString()
  @MaxLength(200)
  @MinLength(8, { message: 'Mot de passe trop court (min 8).' })
  // Au moins 1 majuscule, 1 minuscule, 1 chiffre (tu peux aussi ajouter un symbole)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'Le mot de passe doit contenir majuscule, minuscule et chiffre.',
  })
  password!: string;

  @IsString()
  @MinLength(1, { message: 'Indiquez votre nom.' })
  @MaxLength(80, { message: 'Nom trop long (80 caractères au plus).' })
  @Transform(({ value }) => String(value).trim())
  name!: string;
}
