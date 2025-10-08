import { type RenderEmailOptions, renderEmail } from '@aery/email';
import type { ReactElement } from 'react';
import { type CreateEmailOptions, type ErrorResponse, Resend } from 'resend';

type Recipient = string | { email: string; name?: string };

type BaseEmailOptions = {
  to: Recipient | Recipient[];
  subject: string;
  from?: string;
  cc?: Recipient | Recipient[];
  bcc?: Recipient | Recipient[];
  replyTo?: Recipient | Recipient[];
  headers?: Record<string, string>;
  tags?: Record<string, string>;
  attachments?: CreateEmailOptions['attachments'];
  scheduledAt?: string;
  idempotencyKey?: string;
};

type HtmlEmail = {
  html: string;
  text?: string;
  react?: never;
};

type TextEmail = {
  text: string;
  html?: string;
  react?: never;
};

type ReactEmailContent = {
  react: ReactElement;
  renderOptions?: RenderEmailOptions;
  html?: never;
  text?: string;
};

export type SendEmailOptions = BaseEmailOptions &
  (HtmlEmail | TextEmail | ReactEmailContent);

const isReactEmailContent = (
  options: HtmlEmail | TextEmail | ReactEmailContent
): options is ReactEmailContent => 'react' in options;

export type SendEmailResult = {
  id: string;
  provider: 'resend';
};

export class EmailSendError extends Error {
  public readonly response: ErrorResponse;

  constructor(response: ErrorResponse) {
    super(`Failed to send email via Resend: ${response.message}`);
    this.name = 'EmailSendError';
    this.response = response;
  }
}

export const EMAIL_DOMAIN = 'tryaery.con';
export const DEFAULT_FROM = `Aery <notifications@${EMAIL_DOMAIN}>`;

export const resendClient = new Resend(process.env.RESEND_API_KEY!);

const formatRecipient = (recipient: Recipient): string => {
  if (typeof recipient === 'string') {
    return recipient.trim();
  }

  const email = recipient.email.trim();
  if (!recipient.name) {
    return email;
  }

  return `${recipient.name} <${email}>`;
};

const normalizeRecipients = (
  recipients?: Recipient | Recipient[]
): string | string[] | undefined => {
  if (!recipients) {
    return undefined;
  }

  const list = (Array.isArray(recipients) ? recipients : [recipients])
    .map(formatRecipient)
    .filter((value): value is string => value.length > 0);

  if (list.length === 0) {
    return undefined;
  }

  return list.length === 1 ? list[0] : list;
};

const normalizeTags = (
  tags?: Record<string, string>
): CreateEmailOptions['tags'] | undefined => {
  if (!tags) {
    return undefined;
  }

  const entries = Object.entries(tags).filter(
    ([, value]) => value !== undefined
  );

  if (entries.length === 0) {
    return undefined;
  }

  return entries.map(([name, value]) => ({ name, value }));
};

export const email = {
  provider: 'resend' as const,
  domain: EMAIL_DOMAIN,
  defaultFrom: DEFAULT_FROM,
  client: resendClient,
  formatRecipient,
  async send(options: SendEmailOptions): Promise<SendEmailResult> {
    const {
      to,
      cc,
      bcc,
      replyTo,
      headers,
      tags,
      attachments,
      scheduledAt,
      idempotencyKey,
      from,
      subject,
      html,
      text,
    } = options;

    const normalizedTo = normalizeRecipients(to);

    if (!normalizedTo) {
      throw new Error('At least one recipient is required to send an email.');
    }

    let emailHtml = html;
    let emailText = text;

    if (isReactEmailContent(options)) {
      const rendered = await renderEmail(options.react, options.renderOptions);
      emailHtml = rendered.html;
      emailText = options.text ?? rendered.text;
    }

    if (!emailHtml && !emailText) {
      throw new Error(
        'Either an HTML, React, or text body is required to send an email.'
      );
    }

    const payload: CreateEmailOptions = {
      from: from ?? DEFAULT_FROM,
      to: normalizedTo,
      subject,
    } as CreateEmailOptions;

    if (emailHtml) {
      payload.html = emailHtml;
    }

    if (emailText) {
      payload.text = emailText;
    }

    if (headers) {
      payload.headers = headers;
    }

    if (attachments) {
      payload.attachments = attachments;
    }

    if (scheduledAt) {
      payload.scheduledAt = scheduledAt;
    }

    const normalizedCc = normalizeRecipients(cc);
    if (normalizedCc) {
      payload.cc = normalizedCc;
    }

    const normalizedBcc = normalizeRecipients(bcc);
    if (normalizedBcc) {
      payload.bcc = normalizedBcc;
    }

    const normalizedReplyTo = normalizeRecipients(replyTo);
    if (normalizedReplyTo) {
      payload.replyTo = normalizedReplyTo;
    }

    const normalizedTags = normalizeTags(tags);
    if (normalizedTags) {
      payload.tags = normalizedTags;
    }

    const response = await resendClient.emails.send(
      payload,
      idempotencyKey ? { idempotencyKey } : undefined
    );

    if (response.error) {
      throw new EmailSendError(response.error);
    }

    return {
      id: response.data.id,
      provider: 'resend',
    };
  },
};

export type { Recipient as EmailRecipient };
