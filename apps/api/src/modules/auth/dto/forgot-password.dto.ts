import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'ahmed.mansour@eirady.eg' })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
