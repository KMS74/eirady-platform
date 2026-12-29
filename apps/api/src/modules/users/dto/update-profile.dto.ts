import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@eirady/shared';

function IsIanaTimezone(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isIanaTimezone',
      target: object.constructor,
      propertyName,
      options: {
        message: 'timezone must be a valid IANA timezone identifier',
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string' || value.trim().length === 0) {
            return false;
          }
          try {
            Intl.DateTimeFormat(undefined, { timeZone: value });
            return true;
          } catch {
            return false;
          }
        },
      },
    });
  };
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'أحمد محمود' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName?: string;

  @ApiPropertyOptional({
    example: 'مكتب محمود لإدارة الأملاك',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  businessName?: string | null;

  @ApiPropertyOptional({ example: '+201001234567', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({ enum: SUPPORTED_LOCALES, example: 'ar' })
  @IsOptional()
  @IsIn(SUPPORTED_LOCALES)
  preferredLanguage?: SupportedLocale;

  @ApiPropertyOptional({ example: 'Africa/Cairo' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  @IsIanaTimezone()
  timezone?: string;
}
