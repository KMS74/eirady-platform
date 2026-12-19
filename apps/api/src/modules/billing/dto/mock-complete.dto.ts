import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';

export class MockCompleteCheckoutDto {
  @ApiProperty()
  @IsUUID()
  invoiceId!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  success?: boolean;

  @ApiPropertyOptional({ enum: ['card', 'wallet', 'kiosk'], default: 'card' })
  @IsOptional()
  @IsIn(['card', 'wallet', 'kiosk'])
  methodType?: 'card' | 'wallet' | 'kiosk';
}
