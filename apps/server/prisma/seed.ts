import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient();

const E2E_TEST_USERS = [
  {
    id: 'e2e-test-user-regular',
    workosId: 'test_workos_e2e_regular',
    email: 'test-user@example.com',
    firstName: 'Test',
    lastName: 'User',
  },
  {
    id: 'e2e-test-user-admin',
    workosId: 'test_workos_e2e_admin',
    email: 'test-admin@example.com',
    firstName: 'Test',
    lastName: 'Admin',
  },
  {
    id: 'e2e-test-user-secondary',
    workosId: 'test_workos_e2e_secondary',
    email: 'test-user2@example.com',
    firstName: 'Test',
    lastName: 'User2',
  },
];

async function main() {
  console.log('🌱 Starting database seeding...');

  // Seed E2E test users
  console.log('Creating E2E test users...');

  for (const testUser of E2E_TEST_USERS) {
    const user = await prisma.user.upsert({
      where: { id: testUser.id },
      update: {
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
      },
      create: testUser,
    });

    console.log(`  ✓ Created/Updated test user: ${user.email} (${user.id})`);
  }

  console.log('✅ Seeding completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async e => {
    console.error('❌ Seeding failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
