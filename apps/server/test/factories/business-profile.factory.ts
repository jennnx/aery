import type { BusinessProfile } from '$/generated/prisma/zod';
import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';

/**
 * Business profile factory using Fishery
 */
const businessProfileFactory = Factory.define<BusinessProfile>(() => ({
  id: faker.string.alphanumeric(25), // Mock CUID format
  name: faker.company.name(),
  userId: faker.string.alphanumeric(25), // Mock CUID format for User ID
  logoUrl: faker.image.avatar(),
  websiteUrl: faker.internet.url(),
  category: faker.commerce.department(),
  businessOverview: faker.lorem.paragraph(),
  idealCustomerProfile: [
    faker.person.jobDescriptor(),
    faker.person.jobDescriptor(),
  ],
  productAndPricingSummary: faker.lorem.paragraph(),
  brandVoiceTone: faker.lorem.sentence(),
  summary: {
    elevatorPitch: faker.lorem.sentence(),
    coreValueProps: [faker.lorem.sentence(), faker.lorem.sentence()],
    keyOfferings: [
      { name: faker.lorem.sentence(), description: faker.lorem.sentence() },
    ],
  },
  isProfilingComplete: false,
  isDeleted: false,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

/**
 * Build a business profile in-memory (no database persistence)
 * @param overrides - Partial properties to override defaults
 * @returns A complete BusinessProfile object
 */
export function buildBusinessProfile(
  overrides?: Partial<BusinessProfile>
): BusinessProfile {
  return businessProfileFactory.build(overrides);
}

/**
 * @deprecated Use buildBusinessProfile instead - database persistence removed
 */
export async function createBusinessProfile(
  overrides: Partial<BusinessProfile> = {}
): Promise<BusinessProfile> {
  // For backward compatibility, return a promise that resolves to in-memory object
  return Promise.resolve(buildBusinessProfile(overrides));
}
