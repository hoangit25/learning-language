import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';

import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

const createTransportMock = createTransport as unknown as jest.Mock;

function createConfig(values: Record<string, unknown>): ConfigService {
  return { get: (key: string): unknown => values[key] } as unknown as ConfigService;
}

const email = {
  to: 'lan@example.com',
  resetUrl: 'http://localhost:3000/reset-password?token=abc',
  expiresInMinutes: 15,
};

describe('MailService', () => {
  beforeEach(() => {
    createTransportMock.mockReset();
  });

  it('skips sending when SMTP is not configured, without throwing', async () => {
    const service = new MailService(createConfig({}));

    await expect(service.sendPasswordReset(email)).resolves.toBe(false);
    expect(service.isConfigured()).toBe(false);
    expect(createTransportMock).not.toHaveBeenCalled();
  });

  it('sends the recovery email with the reset link and lifetime', async () => {
    const sendMail = jest.fn().mockResolvedValue({ messageId: 'm1' });
    createTransportMock.mockReturnValue({ sendMail });

    const service = new MailService(
      createConfig({
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: 2525,
        SMTP_USER: 'user',
        SMTP_PASS: 'pass',
        SMTP_FROM: 'no-reply@polyglot.local',
      })
    );

    await expect(service.sendPasswordReset(email)).resolves.toBe(true);

    expect(createTransportMock).toHaveBeenCalledWith({
      host: 'smtp.example.com',
      port: 2525,
      secure: false,
      auth: { user: 'user', pass: 'pass' },
    });
    const mail = sendMail.mock.calls[0][0] as {
      from: string;
      to: string;
      subject: string;
      text: string;
      html: string;
    };

    expect(mail.from).toBe('no-reply@polyglot.local');
    expect(mail.to).toBe(email.to);
    expect(mail.subject).toContain('Đặt lại mật khẩu');
    expect(mail.text).toContain(email.resetUrl);
    expect(mail.text).toContain('15 phút');
    expect(mail.html).toContain(email.resetUrl);
  });

  it('reuses one transport for later messages', async () => {
    const sendMail = jest.fn().mockResolvedValue({});
    createTransportMock.mockReturnValue({ sendMail });

    const service = new MailService(
      createConfig({
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: 465,
        SMTP_USER: 'user',
        SMTP_PASS: 'pass',
      })
    );

    await service.sendPasswordReset(email);
    await service.sendPasswordReset(email);

    expect(createTransportMock).toHaveBeenCalledTimes(1);
    expect(createTransportMock).toHaveBeenCalledWith(expect.objectContaining({ secure: true }));
    expect(sendMail).toHaveBeenCalledTimes(2);
  });
});
