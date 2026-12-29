import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@/common/throttler/index.js';
import type { CreateContactInquiryResponseDto } from '@eirady/shared';
import type { AppRequest } from '@/common/types/http.types.js';
import { Public } from '@/common/decorators/public.decorator.js';
import { ContactService } from './contact.service.js';
import { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto.js';

@ApiTags('Contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 600_000 } })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit a public Contact Us inquiry and send email notifications',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Inquiry stored and notifications dispatched',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Too many contact submissions from this IP',
  })
  async submitInquiry(
    @Body() dto: CreateContactInquiryDto,
    @Req() req: AppRequest,
  ): Promise<CreateContactInquiryResponseDto> {
    const rawUserAgent = req.get('user-agent');
    return this.contactService.submitInquiry(dto, {
      ipAddress: req.ip,
      userAgent: typeof rawUserAgent === 'string' ? rawUserAgent : undefined,
    });
  }
}
