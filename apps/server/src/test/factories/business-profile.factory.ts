import { faker } from '@faker-js/faker'
import { prisma } from '$/core/prisma'
import type { BusinessProfile } from '$/generated/prisma/zod'

export async function createBusinessProfile(overrides?: Partial<BusinessProfile>): Promise<BusinessProfile> {
  return prisma.businessProfile.create({
    data: {
      // Add default fields with faker
      // Example: name: faker.person.fullName(),
      ...overrides
    }
  })
}

export function buildBusinessProfile(overrides?: Partial<BusinessProfile>): BusinessProfile {
  return {
    id: faker.string.uuid(),
    createdAt: new Date(),
    updatedAt: new Date(),
    // Add default fields with faker
    ...overrides
  }
}