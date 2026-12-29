import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@/common/throttler/index.js';
import type { PublicInspectionViewDto } from '@eirady/shared';
import type { AppRequest } from '@/common/types/http.types.js';
import { Public } from '@/common/decorators/public.decorator.js';
import { AcknowledgeInspectionDto } from './dto/inspection.dto.js';
import { InspectionsService } from './inspections.service.js';

@ApiTags('Public Inspections')
@Controller('public/inspections')
export class PublicInspectionsController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Get(':token')
  @ApiOperation({
    summary:
      'Public read-only view of a shared finalized unit inspection (no rent/deposit data exposed)',
  })
  async getPublicView(
    @Param('token') token: string,
  ): Promise<PublicInspectionViewDto> {
    return this.inspectionsService.getPublicByToken(token);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':token/acknowledge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Submit tenant digital signature & acknowledgement for a shared finalized inspection',
  })
  async acknowledge(
    @Param('token') token: string,
    @Body() dto: AcknowledgeInspectionDto,
    @Req() req: AppRequest,
  ): Promise<PublicInspectionViewDto> {
    const rawUserAgent = req.headers['user-agent'];
    return this.inspectionsService.acknowledgePublic(token, dto, {
      ipAddress: req.ip,
      userAgent:
        typeof rawUserAgent === 'string'
          ? rawUserAgent.slice(0, 255)
          : undefined,
    });
  }
}
