# Mock Data Seeding Utility

This utility provides functions to seed mock data for testing the Dashboard and other features.

## Setup

First, install the dependencies:

```bash
pnpm install
```

## Usage

### Seed Mock Data

To generate ~150 leads over the past 30 days, you need to provide your WorkOS user ID.

1. **Get your User ID:**

   - You can find your WorkOS user ID in your Convex dashboard by querying the `users` table
   - Look for the `workosUserId` field (e.g., `user_01HXXX...`)

2. **Via Convex Dashboard:**

   - Navigate to your Convex dashboard
   - Go to the "Functions" tab
   - Find `seed:seedMockData` in the internal functions
   - Click "Run" and provide:
     - `userId`: Your WorkOS user ID (required)
     - `numLeads`: Number of leads to generate (optional, defaults to 150)

3. **Via CLI:**

   ```bash
   # From the root of the project
   npx convex run seed:seedMockData '{"userId": "user_01HXXXXXXXXXXXXXXXXXXX"}'

   # Or specify a custom number of leads
   npx convex run seed:seedMockData '{"userId": "user_01HXXXXXXXXXXXXXXXXXXX", "numLeads": 200}'
   ```

### What Gets Created

The seeding function creates:

- **Business Profile:** Creates or uses existing profile for the specified user
- **2-3 Quizzes:** Each with a published release and draft
- **~150 Leads:** Distributed over the past 30 days with:
  - Realistic timestamps (weighted towards recent dates)
  - 70% conversion rate (submission → lead)
  - 60% marketing consent rate among leads
  - Varied completion metrics (duration, questions answered, etc.)
  - Mock email addresses, names, and optional phone/address data
- **Submissions:** One for each lead attempt, with realistic quiz metrics

### Clear Mock Data

To remove all seeded data for a specific user:

```bash
npx convex run seed:clearMockData '{"userId": "user_01HXXXXXXXXXXXXXXXXXXX"}'
```

**⚠️ WARNING:** This will delete ALL quizzes, submissions, and leads for the specified user, not just the mock data.

## Data Characteristics

### Lead Distribution

- **Time Range:** Past 30 days
- **Distribution:** Weighted towards more recent dates (last week has more leads than 3 weeks ago)
- **Conversion Rate:** ~70% of submissions become leads
- **Marketing Consent:** ~60% of leads opt-in to marketing

### Submissions

- **Duration:** 30 seconds to 10 minutes
- **Questions Answered:** 3-8 questions per submission
- **Completion Rate:** ~80% have AI-generated results
- **Metrics:** Realistic timings and token usage

### Quizzes

- **Count:** 2-3 quizzes per seeding run
- **Questions:** 4-7 questions per quiz (mix of single/multi-choice)
- **Status:** All quizzes have published releases and are active

## Performance

The seeding function processes data in batches of 50 for optimal performance. Seeding 150 leads typically takes 5-10 seconds.

## Customization

To adjust the number of leads, pass the `numLeads` parameter:

```bash
npx convex run seed:seedMockData '{"userId": "user_01HXXX...", "numLeads": 300}'
```

## Notes

- All data is associated with the specified `userId` (WorkOS user ID)
- Email addresses are generated using Faker.js and follow realistic patterns
- Quiz titles are randomly selected from a predefined set of realistic names
- The function is idempotent-safe: running it multiple times will create additional data, not duplicate existing data
