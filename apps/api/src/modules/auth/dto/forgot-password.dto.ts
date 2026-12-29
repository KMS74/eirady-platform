import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'karim.hassan@eirady.eg' })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
