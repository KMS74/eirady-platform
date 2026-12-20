import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CreateContactInquiryResponseDto } from '@pms/shared';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { ContactService } from './contact.service';
import { CreateContactInquiryDto } from './dto/create-contact-inquiry.dto';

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
    @Req() req: Request,
  ): Promise<CreateContactInquiryResponseDto> {
    return this.contactService.submitInquiry(dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }
}
