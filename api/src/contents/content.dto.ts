import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ContentTargetDto {
  @IsString()
  channelId!: string;

  /** Texte propre à ce canal. Absent ou vide : le texte commun est utilisé. */
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  @Transform(trim)
  body?: string | null;
}

export class SaveContentDto {
  @IsString()
  @MinLength(1, { message: 'Donnez un titre à ce contenu.' })
  @MaxLength(120, { message: 'Titre trop long (120 caractères au plus).' })
  @Transform(trim)
  title!: string;

  @IsString()
  @MaxLength(5000, { message: 'Texte trop long (5000 caractères au plus).' })
  @Transform(trim)
  body!: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  scheduledAt?: string | null;

  @IsOptional()
  @IsString()
  mediaId?: string | null;

  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique((t: ContentTargetDto) => t.channelId)
  @ValidateNested({ each: true })
  @Type(() => ContentTargetDto)
  targets!: ContentTargetDto[];
}

export class ReturnContentDto {
  @IsString()
  @MinLength(1, { message: 'Dites ce qu’il faut corriger.' })
  @MaxLength(1000)
  @Transform(trim)
  note!: string;
}

export class MarkPublishedDto {
  @IsBoolean()
  published!: boolean;
}

export class ListContentsDto {
  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;
}
