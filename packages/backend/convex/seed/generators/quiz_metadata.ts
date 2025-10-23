/**
 * Generate quiz metadata (title, purpose, slug)
 */

import { faker } from '@faker-js/faker';

/**
 * Generates realistic quiz metadata
 * @returns Object with title, purpose, and slug
 */
export function generateQuizMetadata(): {
  title: string;
  purpose: string;
  slug: string;
} {
  const title = generateTitle();
  const purpose = generatePurpose();
  const slug = generateSlug(title);

  return {
    title,
    purpose,
    slug,
  } satisfies { title: string; purpose: string; slug: string };
}

/**
 * Generates a realistic quiz title
 */
function generateTitle(): string {
  const templates = [
    () => `What's Your ${faker.company.buzzNoun()} Style?`,
    () => `${faker.company.buzzAdjective()} ${faker.company.buzzNoun()} Assessment`,
    () => `Are You Ready for ${faker.company.buzzNoun()}?`,
    () => `Find Your ${faker.company.buzzAdjective()} ${faker.company.buzzNoun()} Match`,
    () => `The ${faker.company.buzzNoun()} Readiness Quiz`,
    () => `Discover Your ${faker.company.buzzNoun()} Potential`,
    () => `Which ${faker.company.buzzNoun()} Strategy Fits You?`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a realistic quiz purpose
 */
function generatePurpose(): string {
  const templates = [
    () =>
      `Help ${faker.company.buzzNoun()} professionals assess their ${faker.company.buzzAdjective()} maturity and identify growth opportunities.`,
    () =>
      `Evaluate your team's readiness for ${faker.company.buzzNoun()} transformation and receive personalized recommendations.`,
    () =>
      `Discover which ${faker.company.buzzNoun()} approach aligns best with your business goals and current capabilities.`,
    () =>
      `Assess your ${faker.company.buzzAdjective()} ${faker.company.buzzNoun()} strategy and get actionable insights for improvement.`,
    () =>
      `Identify gaps in your ${faker.company.buzzNoun()} process and learn how to optimize for better results.`,
  ];

  const generator = faker.helpers.arrayElement(templates);
  return generator();
}

/**
 * Generates a URL-safe slug from a title
 * Converts to lowercase and replaces non-alphanumeric chars with hyphens
 */
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
