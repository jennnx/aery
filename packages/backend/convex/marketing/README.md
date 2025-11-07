# Marketing Quiz Generation

Internal action for generating complete quiz marketing materials for prospects.

## Overview

This module provides a single internal action that creates a fully functional quiz for any business in under 2 minutes. It's designed for sales demos - we can show prospects a complete quiz generated specifically for their business without them needing to try the app.

## Key Features

- **Complete End-to-End Generation**: From business URL to hosted quiz in one call
- **No Credit Consumption**: Bypasses all billing/credit systems
- **Fully Published**: Creates, publishes, and activates the quiz automatically
- **Immediate Results**: Returns a working hosted URL ready to share

## Usage

### Prerequisites

1. An admin user account with WorkOS user ID
2. The admin account should be authenticated correctly
3. Run from the Convex dashboard as an internal action

### Calling the Action

From the Convex dashboard, call the internal action:

```typescript
// In the Convex dashboard:
internal.marketing.actions.generateMarketingQuiz({
  businessName: "Acme Corporation",
  businessUrl: "https://www.acme.com",
  userId: "user_YOUR_WORKOS_USER_ID"
})
```

### Response

The action returns:

```typescript
{
  hostedUrl: "https://quiz.tryaery.com/q/acme-quiz-abc123",
  quizId: "...",
  businessProfileId: "...",
  releaseId: "..."
}
```

### Expected Duration

- Research & Profiling: ~30-60 seconds
- Quiz Generation: ~20-30 seconds
- Publishing: ~2-5 seconds
- **Total: ~1-2 minutes**

## What It Does

The action performs these steps automatically:

### Step 1: Business Profiling (~30-60s)
- Researches the business using AI tools
- Analyzes their offerings, target market, value proposition
- Generates comprehensive research document
- Creates 3-4 sentence summary

### Step 2: Save Business Profile (~1s)
- Creates business profile in database
- Associates with admin user account
- Stores research and summary

### Step 3: Generate Quiz Metadata (~10s)
- Uses AI to create engaging quiz concept
- Generates title (e.g., "What's Your Marketing Readiness Score?")
- Creates purpose statement explaining value to quiz taker

### Step 4: Generate Quiz Content (~20-30s)
Parallel generation of:
- **Questions**: 5-8 strategic, engaging questions
- **Welcome Screen**: Title, subtitle, CTA, background image
- **Results Prompt**: Template for personalized results
- **Links**: Pre-populated with business homepage

### Step 5: Publish & Activate (~2s)
- Finalizes draft with all content
- Publishes to create immutable release
- Activates release for public access

### Step 6: Return Hosted URL
- Constructs public quiz URL
- Returns immediately ready to share

## Architecture

### Files

- `actions.ts`: Main generation action and business profiling
- `mutations.ts`: Internal mutations for quiz creation and queries

### Key Design Decisions

1. **No Credit Consumption**: Custom finalization mutation skips billing
2. **Internal Only**: Not exposed to public API, admin dashboard only
3. **Direct Database Access**: Uses internal queries without auth checks
4. **Simplified Profiling**: Custom research flow optimized for speed

## Differences from Normal Quiz Creation

| Feature | Normal Flow | Marketing Flow |
|---------|-------------|----------------|
| Credit Consumption | Yes | **No** |
| Auth Required | Yes | **No** (userId passed) |
| User Onboarding | Can trigger | **Skipped** |
| Business Profile | May reuse existing | **Always creates new** |
| Requires User Input | Yes (ideation, editing) | **Fully automated** |
| Publishing | Manual | **Automatic** |

## Limitations & Notes

### Submissions

Currently, submissions to marketing quizzes will:
- ✅ Be stored in submissions table
- ✅ Generate personalized results
- ⚠️ Consume lead credits (normal billing)
- ⚠️ Trigger CRM sync if configured

**Future Enhancement**: Add `isMarketingDemo` flag to quiz document to skip lead generation and CRM sync for submissions.

### Profile Management

Each generated quiz creates a new business profile under the admin account. The admin account will accumulate many business profiles over time. This is intentional - each prospect gets their own dedicated profile and quiz.

### Customization

The generated quiz uses default theme settings:
- Primary Color: `#3b82f6` (blue)
- Background: White
- Text: Dark gray
- Font: Inter
- Assistant: Enabled with sparkle logo

Prospects can customize these after seeing the demo if they sign up.

## Example Sales Flow

1. **Prospect Call**: "We're talking to Acme Corporation about lead gen quizzes"

2. **Run Action** (during or right after call):
```typescript
internal.marketing.actions.generateMarketingQuiz({
  businessName: "Acme Corporation",
  businessUrl: "https://www.acme.com",
  userId: "user_YOUR_ADMIN_ID"
})
```

3. **Follow Up**: "By the way, you don't even need to try our app yet. Here's a quiz we just generated for Acme Corporation: [hosted URL]. It's fully working - you can add this to your website or ads right now to start capturing leads. We made this in under 2 minutes."

4. **Result**: Prospect sees a professional, on-brand quiz that's immediately useful. No friction, just value.

## Troubleshooting

### Action Fails with "Unauthorized"
- Ensure the userId is a valid WorkOS user ID
- Check that the user exists in the database

### Action Times Out
- Business profiling can take 60+ seconds
- This is normal for thorough research
- Convex actions have a 10-minute timeout

### "Draft not found" Error
- Rare race condition in finalization
- Usually means quiz creation failed
- Check logs for earlier errors

### Invalid URL Error
- Ensure businessUrl is a valid, accessible URL
- Must include https:// or http://
- Business must have a working website

## Development

To modify the generation flow:

1. **Research Quality**: Adjust prompt in `generateBusinessProfile()`
2. **Quiz Style**: Modify `generateQuizMetadata()` prompt
3. **Question Count**: Change range in question generation prompt
4. **Theme**: Update default theme in `_finalizeMarketingQuiz()`

## Future Enhancements

- [ ] Add `isMarketingDemo` flag to skip lead billing
- [ ] Support custom theme presets (industry-specific)
- [ ] Batch generation for multiple prospects
- [ ] Email delivery of hosted URL
- [ ] Analytics dashboard for marketing quizzes
- [ ] Expiration dates for demo quizzes

