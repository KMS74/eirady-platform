import { ApiProperty } from '@nestjs/swagger';
import {
  AttachmentEntityType,
  type AttachmentEntityType as AttachmentEntityTypeValue,
} from '@eirady/shared';
import { IsEnum } from 'class-validator';

export class UploadAttachmentDto {
  @ApiProperty({ enum: AttachmentEntityType, example: AttachmentEntityType.LEASE })
  @IsEnum(AttachmentEntityType)
  entityType: AttachmentEntityTypeValue;
}
