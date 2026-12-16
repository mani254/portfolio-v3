import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { SendContactEmailResponse } from '@org/shared';
import { RateLimit } from '../../common';
import { Public } from '../auth/decorators/public.decorator';
import { MailService } from '../mail/mail.service';
import { SendContactEmailDto } from './dto/send-contact-email.dto';

@ApiTags('Contact')
@Public()
@Controller({ path: 'contact', version: '1' })
export class ContactController {
  constructor(private readonly mailService: MailService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @RateLimit({ limit: 5, windowSeconds: 900, keyPrefix: 'contact' })
  @ApiOperation({ summary: 'Submit a portfolio contact form inquiry' })
  @ApiResponse({ status: 200, description: 'Contact message sent' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async submitContact(
    @Body() dto: SendContactEmailDto,
  ): Promise<SendContactEmailResponse> {
    await this.mailService.sendContactEmail(dto);
    return {
      success: true,
      message: 'Contact message sent successfully.',
    };
  }
}
