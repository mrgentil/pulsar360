import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export const OPERATORS = ['MPESA', 'ORANGE', 'AIRTEL'] as const;
export type Operator = (typeof OPERATORS)[number];

export class DeclarePaymentDto {
  @IsIn(['CREATOR', 'PRO', 'AGENCY'], { message: 'Choisissez un forfait payant.' })
  plan!: 'CREATOR' | 'PRO' | 'AGENCY';

  @IsInt()
  @IsIn([1, 12], { message: 'Durée : 1 mois ou 12 mois.' })
  months!: 1 | 12;

  @IsIn(OPERATORS, { message: 'Choisissez M-Pesa, Orange Money ou Airtel Money.' })
  operator!: Operator;

  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[\s.-]/g, '') : value))
  @Matches(/^\+?\d{9,15}$/, { message: 'Numéro de téléphone invalide, par exemple 0812345678.' })
  phone!: string;

  @IsString()
  @Transform(trim)
  @Matches(/^[A-Za-z0-9.\-]{4,40}$/, { message: 'Référence de transaction invalide : lettres et chiffres, 4 à 40 caractères.' })
  reference!: string;
}

export class RejectPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(trim)
  note?: string;
}
