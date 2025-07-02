# [EPIC] Quiz Analytics Dashboard

## Overview

Build a dashboard where businesses can see how their quizzes are performing - completion rates, drop-off points, and which questions drive the most qualified leads. This helps businesses optimize their quizzes for better conversion.

## Problem

Businesses create quizzes but have no visibility into their performance. They don't know if people are completing them, where they drop off, or which questions are most effective. They're flying blind when trying to improve conversion rates.

## Proposed Solution

Create an analytics dashboard accessible from each quiz that shows key performance metrics and actionable insights.

### Key User Flows

1. User navigates to their quiz list
2. User clicks "View Analytics" on a specific quiz
3. Dashboard shows completion rate, average time, and question-by-question breakdown
4. User identifies that Question 3 has 40% drop-off
5. User clicks through to edit that question directly

### What Success Looks Like

- Businesses can identify and fix problematic questions
- Clear visualization of quiz performance over time
- One-click navigation from insights to quiz editor

## Scope

### In Scope

- Basic metrics: views, starts, completions, completion rate
- Question-level analytics: time spent, drop-off rate
- Time-based filtering (last 7, 30, 90 days)
- Export data as CSV

### Out of Scope

- A/B testing features
- Real-time analytics (daily aggregation is fine)
- Cohort analysis
- Custom date ranges (just preset options)

---

## Technical Considerations

- **New Infrastructure Needed**: Background job for aggregating analytics data
- **Major Patterns to Establish**: How we track and store analytics events
- **External Dependencies**: None - we'll build this internally

## Task Breakdown

- [ ] [M] Create analytics event tracking system
- [ ] [M] Build analytics aggregation background job
- [ ] [L] Design and implement analytics database schema
- [ ] [M] Create analytics API endpoints
- [ ] [L] Build analytics dashboard UI
- [ ] [S] Add "View Analytics" button to quiz list
- [ ] [M] Implement CSV export functionality
- [ ] [S] Add analytics permission to existing roles

## Open Questions

- Do we track anonymous vs authenticated quiz takers differently?
- How long do we retain raw analytics data?
- Should we show analytics for draft quizzes?
