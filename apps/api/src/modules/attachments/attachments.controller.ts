import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-node';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@/common/throttler/index.js';
import type {
  AttachmentDownloadUrlDto,
  AttachmentDto,
  DeleteAttachmentResponseDto,
} from '@eirady/shared';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@/common/decorators/current-user.decorator.js';
import {
  AttachmentsService,
  type UploadedBufferFile,
} from './attachments.service.js';
import { MAX_ATTACHMENT_SIZE_BYTES } from './domain/file-validator.js';
import { UploadAttachmentDto } from './dto/upload-attachment.dto.js';

@ApiTags('Attachments')
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post('upload')
  @Throttle({ default: { limit: 40, ttl: 60000 } })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Validate and upload an attachment (PDF, JPEG, PNG, WEBP up to 10 MB) to S3 storage',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_ATTACHMENT_SIZE_BYTES },
    }),
  )
  async upload(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UploadAttachmentDto,
    @UploadedFile() file: UploadedBufferFile | undefined,
  ): Promise<AttachmentDto> {
    return this.attachmentsService.upload(user.userId, dto.entityType, file);
  }

  @Get(':id/download-url')
  @ApiOperation({
    summary: 'Generate a short-lived presigned download URL for an owned attachment',
  })
  async getDownloadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AttachmentDownloadUrlDto> {
    return this.attachmentsService.getDownloadUrl(user.userId, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Delete an unlinked or DRAFT-lease attachment and reclaim storage quota',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteAttachmentResponseDto> {
    return this.attachmentsService.remove(user.userId, id);
  }
}
