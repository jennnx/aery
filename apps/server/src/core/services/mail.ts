import { Resend } from 'resend';
import type { Env } from '../infrastructure/env';

export interface MailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
}

export interface MailClient {
  send(options: MailOptions): Promise<{ id: string }>;
}

export function createMailClient(env: Env): MailClient {
  const resend = new Resend(env.RESEND_API_KEY);

  return {
    async send(options: MailOptions) {
      const emailData: {
        from: string;
        to: string | string[];
        subject: string;
        html?: string;
        text: string;
      } = {
        from:
          options.from ||
          `${env.MAIL_FROM_NAME || 'Aery'} <${env.MAIL_FROM_ADDRESS}>`,
        to: options.to,
        subject: options.subject,
        text: options.text ?? '',
      };

      if (options.html) {
        emailData.html = options.html;
      }
      if (options.text) {
        emailData.text = options.text;
      }

      const result = await resend.emails.send(emailData);

      if (result.error) {
        throw new Error(`Failed to send email: ${result.error.message}`);
      }

      return { id: result.data?.id || '' };
    },
  };
}

export const mail: MailClient = {
  async send(_options: MailOptions) {
    console.log(
      'Mail service not initialized. Use createMailClient() in bindings.'
    );
    return { id: 'stub-id' };
  },
};
