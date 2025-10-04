import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import type { TailwindConfig } from '@react-email/tailwind';
import * as React from 'react';

export type BaseEmailAction = {
  label: string;
  href: string;
  description?: string;
};

export type BaseEmailStat = {
  label: string;
  value: string;
};

export type BaseEmailFooterLink = {
  label: string;
  href: string;
};

export type BaseEmailSection =
  | {
      type: 'text';
      title?: string;
      body: string | string[];
    }
  | {
      type: 'list';
      title?: string;
      items: string[];
    }
  | {
      type: 'callout';
      title?: string;
      body: string;
      tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
    }
  | {
      type: 'stat-grid';
      title?: string;
      items: BaseEmailStat[];
    }
  | {
      type: 'action';
      action: BaseEmailAction;
      align?: 'left' | 'center';
    }
  | {
      type: 'divider';
    };

export type BaseEmailBrand = {
  name: string;
  logoUrl?: string;
  logoAlt?: string;
  homepageUrl?: string;
  supportEmail?: string;
  address?: string;
};

export type BaseEmailProps = {
  brand?: BaseEmailBrand;
  previewText?: string;
  eyebrow?: string;
  headline: string;
  lead?: string;
  introLines?: string[];
  stats?: BaseEmailStat[];
  primaryAction?: BaseEmailAction;
  secondaryAction?: BaseEmailAction;
  sections?: BaseEmailSection[];
  supportText?: string;
  footerLinks?: BaseEmailFooterLink[];
  unsubscribeLink?: string;
};

export const baseEmailTailwindConfig: TailwindConfig = {
  theme: {
    extend: {
      colors: {
        brand: '#6366F1',
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5F5',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        green: {
          50: '#F0FDF4',
          600: '#16A34A',
        },
        amber: {
          50: '#FFFBEB',
          600: '#D97706',
        },
        red: {
          50: '#FEF2F2',
          600: '#DC2626',
        },
        sky: {
          50: '#F0F9FF',
          600: '#0284C7',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
};

const DEFAULT_BRAND: BaseEmailBrand = {
  name: 'Aery',
  homepageUrl: 'https://tryaery.com',
  supportEmail: 'hello@tryaery.com',
  address: undefined,
};

const createContentKey = (prefix: string, value: string, index: number) => {
  const normalized = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${normalized}-${index}`;
};

type CalloutTone = NonNullable<
  Extract<BaseEmailSection, { type: 'callout' }>['tone']
>;

const toneStyles: Record<CalloutTone, { container: string; label: string }> = {
  neutral: {
    container: 'border-slate-200 bg-slate-50 text-slate-700',
    label: 'text-slate-500',
  },
  info: {
    container: 'border-sky-200 bg-sky-50 text-sky-700',
    label: 'text-sky-600',
  },
  success: {
    container: 'border-green-200 bg-green-50 text-green-700',
    label: 'text-green-600',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50 text-amber-700',
    label: 'text-amber-600',
  },
  danger: {
    container: 'border-red-200 bg-red-50 text-red-700',
    label: 'text-red-600',
  },
};

const renderSection = (section: BaseEmailSection, index: number) => {
  switch (section.type) {
    case 'text': {
      const body = Array.isArray(section.body) ? section.body : [section.body];

      return (
        <Section className="mt-8" key={`section-text-${index}`}>
          {section.title ? (
            <Text className="text-sm font-semibold tracking-[0.2em] text-slate-500 uppercase">
              {section.title}
            </Text>
          ) : null}
          {body.map((paragraph, idx) => (
            <Text
              key={createContentKey(`section-text-${index}`, paragraph, idx)}
              className="mt-4 text-base leading-relaxed text-slate-700 first:mt-3"
            >
              {paragraph}
            </Text>
          ))}
        </Section>
      );
    }
    case 'list': {
      return (
        <Section className="mt-8" key={`section-list-${index}`}>
          {section.title ? (
            <Text className="text-sm font-semibold tracking-[0.2em] text-slate-500 uppercase">
              {section.title}
            </Text>
          ) : null}
          <Text className="mt-3 text-base leading-relaxed text-slate-700">
            {section.items.map((item, itemIndex) => (
              <span
                key={createContentKey(`section-list-${index}`, item, itemIndex)}
                className="block pb-2"
              >
                • {item}
              </span>
            ))}
          </Text>
        </Section>
      );
    }
    case 'callout': {
      const tone: CalloutTone = section.tone ?? 'neutral';
      const styles = toneStyles[tone];

      return (
        <Section className="mt-8" key={`section-callout-${index}`}>
          <Section
            className={`rounded-xl border px-6 py-5 ${styles.container}`}
          >
            {section.title ? (
              <Text
                className={`text-sm font-semibold uppercase ${styles.label}`}
              >
                {section.title}
              </Text>
            ) : null}
            <Text className="mt-2 text-base leading-relaxed">
              {section.body}
            </Text>
          </Section>
        </Section>
      );
    }
    case 'stat-grid': {
      return (
        <Section className="mt-8" key={`section-stat-${index}`}>
          {section.title ? (
            <Text className="text-sm font-semibold tracking-[0.2em] text-slate-500 uppercase">
              {section.title}
            </Text>
          ) : null}
          <Section className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-6 py-5">
            <Row>
              {section.items.map((item, itemIndex) => (
                <Column
                  key={createContentKey(
                    `section-stat-${index}`,
                    `${item.label}-${item.value}`,
                    itemIndex
                  )}
                  className="w-full px-2 text-center"
                >
                  <Text className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </Text>
                  <Text className="mt-1 text-2xl font-semibold text-slate-900">
                    {item.value}
                  </Text>
                </Column>
              ))}
            </Row>
          </Section>
        </Section>
      );
    }
    case 'action': {
      return (
        <Section className="mt-8" key={`section-action-${index}`}>
          <Section className={section.align === 'center' ? 'text-center' : ''}>
            <Button
              href={section.action.href}
              className="bg-brand inline-block rounded-lg px-6 py-3 text-sm font-semibold text-white no-underline"
            >
              {section.action.label}
            </Button>
            {section.action.description ? (
              <Text className="mt-3 text-sm leading-relaxed text-slate-500">
                {section.action.description}
              </Text>
            ) : null}
          </Section>
        </Section>
      );
    }
    case 'divider': {
      return (
        <Hr
          className="my-8 border-slate-200"
          key={`section-divider-${index}`}
        />
      );
    }
    default:
      return null;
  }
};

export const BaseEmail: React.FC<BaseEmailProps> = ({
  brand = DEFAULT_BRAND,
  previewText,
  eyebrow,
  headline,
  lead,
  introLines,
  stats,
  primaryAction,
  secondaryAction,
  sections,
  supportText,
  footerLinks,
  unsubscribeLink,
}) => {
  const computedPreview =
    previewText ?? lead ?? introLines?.[0] ?? `An update from ${brand.name}`;

  return (
    <Html>
      <Head />
      <Preview>{computedPreview}</Preview>
      <Tailwind config={baseEmailTailwindConfig}>
        <Body className="bg-slate-100 font-sans text-slate-900">
          <Section className="px-4 py-8">
            <Container className="mx-auto max-w-[600px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <Section className="border-b border-slate-200 bg-slate-900 px-10 py-8 text-white">
                {brand.logoUrl ? (
                  <Link
                    href={brand.homepageUrl ?? '#'}
                    className="inline-block no-underline"
                  >
                    <Img
                      src={brand.logoUrl}
                      alt={brand.logoAlt ?? brand.name}
                      className="h-8 w-auto"
                    />
                  </Link>
                ) : (
                  <Text className="text-xs font-semibold tracking-[0.3em] text-slate-300 uppercase">
                    {brand.name}
                  </Text>
                )}
                {eyebrow ? (
                  <Text className="mt-6 text-xs font-semibold tracking-[0.4em] text-slate-300 uppercase">
                    {eyebrow}
                  </Text>
                ) : null}
                <Heading className="mt-3 text-3xl leading-tight font-semibold text-white">
                  {headline}
                </Heading>
                {lead ? (
                  <Text className="mt-4 text-base leading-relaxed text-slate-200">
                    {lead}
                  </Text>
                ) : null}
                {(primaryAction || secondaryAction) && (
                  <Section className="mt-6">
                    {primaryAction ? (
                      <Button
                        href={primaryAction.href}
                        className="bg-brand inline-block rounded-lg px-6 py-3 text-sm font-semibold text-white no-underline"
                      >
                        {primaryAction.label}
                      </Button>
                    ) : null}
                    {secondaryAction ? (
                      <Link
                        href={secondaryAction.href}
                        className="ml-4 text-sm font-semibold text-slate-200 underline"
                      >
                        {secondaryAction.label}
                      </Link>
                    ) : null}
                    {primaryAction?.description ? (
                      <Text className="mt-3 text-xs text-slate-300">
                        {primaryAction.description}
                      </Text>
                    ) : null}
                  </Section>
                )}
              </Section>
              <Section className="px-10 py-8">
                {introLines?.map((line, index) => (
                  <Text
                    key={createContentKey('intro-line', line, index)}
                    className="mt-4 text-base leading-relaxed text-slate-700 first:mt-0"
                  >
                    {line}
                  </Text>
                ))}
                {stats && stats.length > 0 ? (
                  <Section className="mt-8 rounded-xl border border-slate-200 bg-slate-50 px-6 py-5">
                    <Row>
                      {stats.map((stat, index) => (
                        <Column
                          key={createContentKey(
                            'hero-stat',
                            `${stat.label}-${stat.value}`,
                            index
                          )}
                          className="w-full px-2 text-center"
                        >
                          <Text className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            {stat.label}
                          </Text>
                          <Text className="mt-1 text-2xl font-semibold text-slate-900">
                            {stat.value}
                          </Text>
                        </Column>
                      ))}
                    </Row>
                  </Section>
                ) : null}
                {sections?.map((section, index) =>
                  renderSection(section, index)
                )}
                {supportText ? (
                  <Text className="mt-8 text-sm leading-relaxed text-slate-500">
                    {supportText}
                  </Text>
                ) : null}
              </Section>
              <Section className="bg-slate-50 px-10 py-6 text-sm text-slate-500">
                {brand.supportEmail ? (
                  <Text className="m-0">
                    Need help?{' '}
                    <Link
                      href={`mailto:${brand.supportEmail}`}
                      className="text-brand underline"
                    >
                      {brand.supportEmail}
                    </Link>
                  </Text>
                ) : null}
                {footerLinks && footerLinks.length > 0 ? (
                  <Text className="mt-3">
                    {footerLinks.map((link, index) => (
                      <React.Fragment key={link.href}>
                        <Link href={link.href} className="text-brand underline">
                          {link.label}
                        </Link>
                        {index < footerLinks.length - 1 ? ' · ' : ''}
                      </React.Fragment>
                    ))}
                  </Text>
                ) : null}
                {brand.address ? (
                  <Text className="mt-3 text-xs text-slate-400">
                    {brand.address}
                  </Text>
                ) : null}
              </Section>
            </Container>
          </Section>
          <Section className="px-4 pb-12 text-center text-xs text-slate-400">
            <Text className="m-0">
              You're receiving this email because you have an account with{' '}
              {brand.name}.
            </Text>
            {unsubscribeLink ? (
              <Text className="mt-2">
                <Link href={unsubscribeLink} className="text-brand underline">
                  Unsubscribe
                </Link>
              </Text>
            ) : null}
          </Section>
        </Body>
      </Tailwind>
    </Html>
  );
};
