import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({
    description: 'Opaque verification token delivered via email link',
    example: '9f8e7d6c5b4a3210...',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token: string;
}
