import { prisma } from '$/core/prisma';
import type { BusinessProfile } from '$/generated/prisma/zod';
import { faker } from '@faker-js/faker';

export async function createBusinessProfile(
  overrides?: Partial<BusinessProfile>
): Promise<BusinessProfile> {
  return prisma.businessProfile.create({
    data: {
      name: faker.company.name(),
      userId: faker.string.uuid(),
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
      ...overrides,
    },
  });
}

export function buildBusinessProfile(
  overrides?: Partial<BusinessProfile>
): BusinessProfile {
  return {
    id: faker.string.uuid(),
    name: faker.company.name(),
    userId: faker.string.uuid(),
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
    isProfilingComplete: false,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}
