import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class CreateReceiptShareLinkDto {
  @ApiPropertyOptional({
    description:
      'Number of days before the public receipt link expires (default: 90, range: 1..365)',
    minimum: 1,
    maximum: 365,
    default: 90,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  expiresInDays?: number;

  @ApiPropertyOptional({
    description:
      'Force generating a fresh share token even if an active unexpired link already exists',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  regenerate?: boolean;
}
