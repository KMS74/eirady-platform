import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@eirady/shared';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export class CreateContactInquiryDto {
  @ApiProperty({ example: 'Ahmed El-Sayed', minLength: 2, maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: 'ahmed@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiPropertyOptional({ example: '+201001234567' })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiProperty({
    enum: Object.values(ContactInquiryTopic),
    default: ContactInquiryTopic.GENERAL,
  })
  @IsEnum(ContactInquiryTopic)
  topic!: ContactInquiryTopic;

  @ApiPropertyOptional({
    enum: Object.values(ContactPortfolioSize),
  })
  @IsOptional()
  @IsEnum(ContactPortfolioSize)
  portfolioSize?: ContactPortfolioSize;

  @ApiProperty({
    example: 'Questions about managing 20 apartments in Maadi',
    minLength: 3,
    maxLength: 160,
  })
  @Transform(trimString)
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  subject!: string;

  @ApiProperty({
    example: 'I manage two buildings and want to learn how partial payments work.',
    minLength: 10,
    maxLength: 3000,
  })
  @Transform(trimString)
  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  message!: string;

  @ApiPropertyOptional({ enum: SUPPORTED_LOCALES, default: 'ar' })
  @IsOptional()
  @IsIn(SUPPORTED_LOCALES)
  locale?: SupportedLocale;

  /**
   * Invisible anti-spam honeypot field. Legitimate clients leave this empty.
   */
  @ApiPropertyOptional({ description: 'Leave empty (anti-spam honeypot)' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}
