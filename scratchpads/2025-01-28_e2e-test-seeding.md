# E2E Test User Seeding Implementation Plan

## Research Findings

### User Model Schema
From `/apps/server/prisma/models/user.prisma`:
```typescript
model User {
  id                String           @id @default(cuid())
  workosId          String           @unique
  firstName         String?
  lastName          String?
  email             String           @unique
  profilePictureUrl String?
  createdAt         DateTime         @default(now())
  updatedAt         DateTime         @updatedAt
  businessProfiles     BusinessProfile[]
  quizIdeas            QuizIdea[]
  quizIdeaGenerations  QuizIdeaGeneration[]
  quizzes              Quiz[]
}
```

Required fields:
- `id`: string (we'll use our predefined test user IDs)
- `workosId`: string (unique)
- `email`: string (unique)

Optional fields:
- `firstName`: string?
- `lastName`: string?
- `profilePictureUrl`: string?

### Existing Infrastructure
- `package.json` already has a `db:seed` script: `tsx prisma/seed.ts`
- No seed file exists yet - we need to create it
- Test users are defined in `/apps/client/e2e/helpers/test-users.ts`

### Test Users to Seed
From the E2E test configuration:
1. **Regular User**
   - id: `e2e-test-user-regular`
   - email: `test-user@example.com`
   - firstName: `Test`
   - lastName: `User`

2. **Admin User**
   - id: `e2e-test-user-admin`
   - email: `test-admin@example.com`
   - firstName: `Test`
   - lastName: `Admin`

3. **Secondary User**
   - id: `e2e-test-user-secondary`
   - email: `test-user2@example.com`
   - firstName: `Test`
   - lastName: `User2`

## Implementation Plan

### 1. Create Prisma Seed Script
Create `/apps/server/prisma/seed.ts` that:
- Imports PrismaClient
- Defines test user data matching the E2E expectations
- Uses upsert to make seed idempotent
- Includes proper error handling
- Logs seed progress

### 2. Test User WorkOS IDs
Since WorkOS IDs need to be unique, we'll use a predictable pattern:
- Regular: `test_workos_e2e_regular`
- Admin: `test_workos_e2e_admin`
- Secondary: `test_workos_e2e_secondary`

### 3. Integration with CI
The seed script should:
- Be runnable independently for local development
- Be part of the E2E test setup in CI
- Clean up gracefully if needed

### 4. Documentation Updates
- Update E2E README with seeding instructions
- Add comments to seed script explaining purpose

## Questions Answered

1. **Does the project have an existing database seeding mechanism?**
   - Yes, the infrastructure exists (`db:seed` script) but no seed file is implemented yet

2. **Should I create a Prisma seed script or use another approach?**
   - Yes, create a Prisma seed script at `/apps/server/prisma/seed.ts`

3. **What are all the required fields for the User table?**
   - Required: `id`, `workosId`, `email`
   - Optional but included for tests: `firstName`, `lastName`
   - Auto-generated: `createdAt`, `updatedAt`

## Next Steps
1. Create the seed.ts file with test user data
2. Test the seed script locally
3. Update E2E documentation
4. Ensure CI integration works properly