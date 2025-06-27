import { prisma } from '$/core/services/prisma';
import type { BusinessProfile } from '$/generated/prisma/zod';
import { faker } from '@faker-js/faker';

export async function createBusinessProfile(
  overrides: Partial<BusinessProfile> = {}
): Promise<BusinessProfile> {
  const { summary, ...restOverrides } = overrides;

  const data = {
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
    ...restOverrides,
  };

  return prisma.businessProfile.create({
    data,
  });
}

export function buildBusinessProfile(
  overrides?: Partial<BusinessProfile>
): BusinessProfile {
  return {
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
    ...overrides,
  };
}
