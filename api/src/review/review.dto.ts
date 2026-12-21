import { Transform } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ReviewDecisionDto {
  @IsIn(['approved', 'returned'])
  decision!: 'approved' | 'returned';

  @IsString()
  @MinLength(2, { message: 'Indiquez votre nom.' })
  @MaxLength(80)
  @Transform(trim)
  name!: string;

  @ValidateIf((o: ReviewDecisionDto) => o.decision === 'returned')
  @IsString({ message: 'Dites ce qu’il faut corriger.' })
  @MinLength(1, { message: 'Dites ce qu’il faut corriger.' })
  @MaxLength(1000)
  @Transform(trim)
  note?: string;
}
