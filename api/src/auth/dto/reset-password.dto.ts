import { IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  token!: string;

  @IsString()
  @MaxLength(200)
  @MinLength(8, { message: 'Mot de passe trop court (min 8).' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'Le mot de passe doit contenir majuscule, minuscule et chiffre.',
  })
  password!: string;
}
