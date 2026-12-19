import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class RequestAccountDeletionDto {
  @ApiProperty({ description: 'Current account password for verification' })
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @ApiProperty({
    description: 'Typed confirmation phrase ("DELETE" or "حذف")',
    example: 'DELETE',
  })
  @IsString()
  @MinLength(1)
  confirmation: string;
}
