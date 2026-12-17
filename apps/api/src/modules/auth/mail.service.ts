import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

export interface PasswordResetEmail {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
}

/**
 * Transactional email transport. The SMTP connection is created lazily and only when the
 * four `SMTP_*` credentials exist; otherwise sending is skipped with a warning (never the
 * token itself). Credentials stay server-side.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null | undefined;

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(
      this.config.get<string>('SMTP_HOST') &&
      this.config.get<number>('SMTP_PORT') &&
      this.config.get<string>('SMTP_USER') &&
      this.config.get<string>('SMTP_PASS')
    );
  }

  async sendPasswordReset(email: PasswordResetEmail): Promise<boolean> {
    const transporter = this.getTransporter();

    if (!transporter) {
      this.logger.warn('SMTP is not configured; the password-recovery email was not sent.');
      return false;
    }

    const from =
      this.config.get<string>('SMTP_FROM') ??
      this.config.get<string>('SMTP_USER') ??
      'no-reply@polyglot.local';

    await transporter.sendMail({
      from,
      to: email.to,
      subject: 'Polyglot Academy - Đặt lại mật khẩu',
      text: [
        'Xin chào,',
        '',
        'Bạn (hoặc ai đó) đã yêu cầu đặt lại mật khẩu cho tài khoản Polyglot Academy.',
        `Mở liên kết sau để chọn mật khẩu mới: ${email.resetUrl}`,
        `Liên kết chỉ dùng được một lần và hết hạn sau ${email.expiresInMinutes} phút.`,
        '',
        'Nếu bạn không yêu cầu, hãy bỏ qua email này.',
      ].join('\n'),
      html: [
        '<p>Xin chào,</p>',
        '<p>Bạn (hoặc ai đó) đã yêu cầu đặt lại mật khẩu cho tài khoản Polyglot Academy.</p>',
        `<p><a href="${email.resetUrl}">Chọn mật khẩu mới</a></p>`,
        `<p>Liên kết chỉ dùng được một lần và hết hạn sau ${email.expiresInMinutes} phút.</p>`,
        '<p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>',
      ].join(''),
    });

    return true;
  }

  private getTransporter(): Transporter | null {
    if (this.transporter !== undefined) {
      return this.transporter;
    }

    const host = this.config.get<string>('SMTP_HOST');
    const port = this.config.get<number>('SMTP_PORT');
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    if (!host || !port || !user || !pass) {
      this.transporter = null;
      return null;
    }

    this.transporter = createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    return this.transporter;
  }
}
