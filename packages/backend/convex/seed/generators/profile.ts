import { faker } from '@faker-js/faker';

export const generateSeedBusinessProfileData = (workosUserId: string) => {
  const profile = {
    name: faker.company.name(),
    research: faker.lorem.paragraph({ min: 5, max: 10 }),
    summary: faker.lorem.sentences(3),
    websiteUrl: faker.internet.url(),
    workosUserId,
  };
  return profile;
};
