import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { escapeHtml, type SendContactEmailRequest } from '@org/shared';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter!: Transporter;
  private readonly isConfigured: boolean;
  private readonly mailFrom: string;
  private readonly contactRecipient: string;

  constructor(private readonly configService: ConfigService) {
    const host =
      this.configService.get<string>('mail.host') || 'smtp-relay.brevo.com';
    const port = this.configService.get<number>('mail.port') || 587;
    const user = this.configService.get<string>('mail.user') || '';
    const pass = this.configService.get<string>('mail.apiKey') || '';
    this.mailFrom =
      this.configService.get<string>('mail.from') ||
      '"Manidev Portfolio" <no-reply@manidev.in>';
    this.contactRecipient =
      this.configService.get<string>('mail.contactRecipient') ||
      'msmanikanta25@gmail.com';
    this.isConfigured = Boolean(user && pass);

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: false, // TLS via STARTTLS on 587
      auth: {
        user,
        pass,
      },
    });
  }

  getIsConfigured(): boolean {
    return this.isConfigured;
  }

  async sendOtpEmail(
    email: string,
    otp: string,
    purpose: 'register' | 'forgot_password',
  ): Promise<boolean> {
    if (!this.isConfigured) {
      this.logger.warn(
        `SMTP credentials missing; skipped sending ${purpose} OTP email to ${email}.`,
      );
      return false;
    }

    const actionText =
      purpose === 'register' ? 'Account Registration' : 'Password Reset';
    const title =
      purpose === 'register' ? 'Verify Your Email' : 'Reset Your Password';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
            .container { max-width: 500px; margin: 0 auto; background: #1e293b; border-radius: 12px; padding: 32px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); border: 1px solid #334155; }
            .logo { font-size: 24px; font-weight: bold; color: #38bdf8; text-align: center; margin-bottom: 24px; }
            h2 { color: #f1f5f9; font-size: 20px; text-align: center; margin-bottom: 8px; }
            p { color: #94a3b8; font-size: 14px; line-height: 1.6; text-align: center; margin-bottom: 24px; }
            .otp-box { background: linear-gradient(135deg, #0284c7 0%, #6366f1 100%); border-radius: 8px; padding: 16px; text-align: center; letter-spacing: 8px; font-size: 32px; font-weight: bold; color: #ffffff; margin: 24px 0; }
            .footer { font-size: 12px; color: #64748b; text-align: center; margin-top: 32px; border-top: 1px solid #334155; padding-top: 16px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="logo">Manidev</div>
            <h2>${title}</h2>
            <p>You requested an OTP for <strong>${actionText}</strong>. Use the 6-digit code below to proceed. This code expires in 10 minutes.</p>
            <div class="otp-box">${otp}</div>
            <p>If you did not request this email, please ignore it.</p>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Manidev. All rights reserved.
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      const info = await this.transporter.sendMail({
        from: this.mailFrom,
        to: email,
        subject: `${otp} is your verification code for ${actionText}`,
        html: htmlContent,
      });

      this.logger.log(
        `OTP email sent successfully to ${email} (MessageId: ${info.messageId})`,
      );
      return true;
    } catch (error) {
      this.logger.error(`Failed to send OTP email to ${email}:`, error);
      return false;
    }
  }

  async sendContactEmail(dto: SendContactEmailRequest): Promise<void> {
    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        'Contact email service is currently not configured.',
      );
    }

    const safeName = escapeHtml(dto.name, 'Not provided');
    const safeEmail = escapeHtml(dto.email, 'Not provided');
    const safePhone = escapeHtml(dto.phoneNo, 'Not provided');
    const safeTopic = escapeHtml(dto.topic, 'General Inquiry');
    const safeCompany = escapeHtml(dto.company, 'Not provided');
    const safeCountry = escapeHtml(dto.country, 'Not provided');
    const safeMessage = escapeHtml(dto.message, 'Not provided').replace(
      /\n/g,
      '<br />',
    );

    const html = `
      <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 24px; border-radius: 10px; border: 1px solid #e5e7eb; font-family: Arial, sans-serif;">
        <h2 style="font-size: 20px; color: #111827; margin: 0 0 16px;">New Portfolio Contact Submission</h2>
        <div style="font-size: 14px; line-height: 1.6; color: #374151;">
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Phone:</strong> ${safePhone}</p>
          <p><strong>Topic:</strong> ${safeTopic}</p>
          <p><strong>Company / Team:</strong> ${safeCompany}</p>
          <p><strong>Country:</strong> ${safeCountry}</p>
          <p><strong>Message:</strong><br />${safeMessage}</p>
        </div>
      </div>
    `;

    try {
      const info = await this.transporter.sendMail({
        from: this.mailFrom,
        to: this.contactRecipient,
        replyTo: dto.email,
        subject: `[Portfolio Contact] ${dto.topic} — ${dto.name}`,
        html,
      });

      this.logger.log(
        `Contact inquiry sent from ${dto.email} (MessageId: ${info.messageId})`,
      );
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send contact email from ${dto.email}: ${msg}`);
      throw new InternalServerErrorException(
        'Failed to deliver contact message. Please try again later.',
      );
    }
  }
}
