# End-to-End Test Scenarios for Aery

**Purpose:** This document outlines the major user flows to test in Aery. These are behavioral, non-technical test scenarios designed for QA testers to thoroughly validate the application's functionality.

**Last Updated:** November 4, 2025

---

## Table of Contents

1. [Sign Up & Onboarding](#1-sign-up--onboarding)
2. [Business Profile Management](#2-business-profile-management
3. )
4. [Quiz Creation with Existing Idea](#3-quiz-creation-with-existing-idea)
5. [Quiz Creation with AI Brainstorming](#4-quiz-creation-with-ai-brainstorming)
6. [Quiz Editor](#5-quiz-editor)
7. [Quiz Preview](#6-quiz-preview)
8. [Quiz Publishing](#7-quiz-publishing)
9. [Quiz Runtime - Hosted Page](#8-quiz-runtime---hosted-page)
10. [Quiz Runtime - Embedded Widget](#9-quiz-runtime---embedded-widget)
11. [Leads Management](#10-leads-management)
12. [CRM Integrations](#11-crm-integrations)
13. [Analytics Dashboard](#12-analytics-dashboard)
14. [Settings & Account Management](#13-settings--account-management)
15. [Billing & Usage](#14-billing--usage)

---

## 1. Sign Up & Onboarding

### 1.1 New User Sign Up (URL-Based Profiling)

**Objective:** Verify that a new user can sign up and complete onboarding by providing their business website URL.

**Prerequisites:** None

**Steps:**
1. Navigate to the Aery sign-up page
2. Click "Sign Up" or "Get Started"
3. Complete the WorkOS authentication flow (email/password or OAuth)
4. You should be redirected to the onboarding page
5. You'll see a chat interface with a welcome message from the Aery assistant
6. The assistant asks for your business website URL
7. Enter a valid business website URL (e.g., `https://stripe.com`)
8. The assistant verifies the URL and displays a summary of what it found
9. Confirm that the business information is correct
10. The assistant starts research in the background (no visible loading screen)
11. The assistant asks if you have any special requests for your first quiz
12. Either provide special requests or say "No, let's proceed"
13. The assistant presents a confirmation button to create your first quiz
14. Click the confirmation button
15. You should be redirected to the quiz editor with a loading state
16. Wait for the AI to generate the quiz (this takes 30-60 seconds)
17. The quiz editor should populate with generated questions, welcome screen, and results configuration

**Expected Results:**
- Sign-up process is smooth and intuitive
- Onboarding chat is conversational and guides the user clearly
- URL verification provides accurate business information
- Research happens seamlessly in the background
- First quiz is automatically generated and opens in the editor
- User is marked as "onboarded" and can access the full app

**Edge Cases to Test:**
- Invalid URL (e.g., `notaurl`)
- Non-existent URL (e.g., `https://thisdoesnotexist123456789.com`)
- URL without HTTPS
- URL that redirects

### 1.2 New User Sign Up (Manual Profiling)

**Objective:** Verify that a new user can complete onboarding by manually providing business details when a URL is unavailable.

**Prerequisites:** None

**Steps:**
1. Follow steps 1-7 from 1.1
2. Instead of a valid URL, enter "I don't have a website yet" or provide an unreachable URL
3. The assistant should switch to manual profiling mode
4. The assistant asks you to paste business context or provide details
5. Provide detailed business information through the chat conversation:
   - What your business does
   - Who your ideal customers are
   - What makes you different
   - Your products/services
6. The assistant asks follow-up questions to gather comprehensive information
7. Once satisfied, the assistant calls a tool to process your conversation
8. The assistant then asks about special requests for the quiz
9. Proceed with quiz creation as in 1.1 (steps 12-17)

**Expected Results:**
- Assistant gracefully handles missing/invalid URLs
- Manual profiling flow is conversational and not overwhelming
- Assistant asks focused, relevant questions
- Business profile is created from the conversation
- Quiz generation works the same as URL-based flow

---

## 2. Business Profile Management

### 2.1 Create Additional Business Profile (URL-Based)

**Objective:** Verify that an existing user can create additional business profiles.

**Prerequisites:** User is logged in and has completed onboarding

**Steps:**
1. Navigate to the Profiles page from the sidebar
2. Click "New Profile" or "+" button
3. You should see a chat interface for profiling
4. Enter your business name
5. Enter your business website URL
6. Select a business category (SaaS, E-commerce, Services, Other)
7. Provide a brief summary of what the business does
8. Click "Start Research" or similar confirmation button
9. Research runs in the background (loading indicator shown)
10. Once complete, you should be redirected to the profiles list
11. The new profile should appear in the list with its name and website

**Expected Results:**
- Profile creation flow is clear and straightforward
- Research process completes successfully
- New profile appears in the profiles list
- Profile can be set as the active profile
- All profile details are accurately captured

### 2.2 Create Additional Business Profile (Manual)

**Objective:** Verify manual business profile creation through conversational chat.

**Prerequisites:** User is logged in and has completed onboarding

**Steps:**
1. Navigate to the Profiles page
2. Click "New Profile" with manual option
3. Engage in conversation with the assistant
4. Provide business details conversationally
5. Assistant extracts and summarizes the information
6. Confirm the profile creation
7. Profile appears in the list

**Expected Results:**
- Manual profiling chat is intuitive
- Profile is created with accurate information extracted from conversation
- Profile summary is comprehensive

### 2.3 Switch Active Business Profile

**Objective:** Verify that users can switch between multiple business profiles.

**Prerequisites:** User has at least 2 business profiles

**Steps:**
1. Navigate to the Profiles page
2. Note which profile is currently marked as "Active"
3. Click on a different profile
4. Click "Set as Active" or similar action
5. Navigate to the Dashboard or Quizzes page
6. Verify that content is filtered to the new active profile
7. Create a new quiz - it should be associated with the active profile

**Expected Results:**
- Active profile indicator is clear
- Switching profiles updates the UI immediately
- All content (quizzes, leads, analytics) reflects the active profile
- New content is created under the active profile

### 2.4 View and Edit Profile Details

**Objective:** Verify that users can view and update profile information.

**Prerequisites:** User has at least one business profile

**Steps:**
1. Navigate to the Profiles page
2. Click on a profile to view details
3. Review the profile information:
   - Business name
   - Website URL
   - Research summary
   - Full research report
4. Click "Edit" or "Update Research"
5. Modify any editable fields
6. Save changes
7. Verify changes are reflected

**Expected Results:**
- Profile details are displayed clearly
- Research report is readable and comprehensive
- Editable fields can be updated
- Changes persist after saving

---

## 3. Quiz Creation with Existing Idea

### 3.1 Create Quiz with Clear Vision

**Objective:** Verify that users can create a quiz when they already know what they want.

**Prerequisites:** User is logged in and has an active business profile

**Steps:**
1. Navigate to the Quizzes page
2. Click "New Quiz" or "Create Quiz"
3. You should see a chat interface with the ideation assistant
4. The assistant asks if you have an idea or need help brainstorming
5. Say "Yes, I have an idea" or similar
6. The assistant asks for:
   - Quiz title (e.g., "Which Marketing Strategy Fits Your Business?")
   - Quiz purpose (e.g., "Help SaaS founders identify their ideal marketing approach")
   - Full description of what the quiz should accomplish
7. Provide this information
8. The assistant may ask for any special requests or specific requirements
9. Respond with any additional requirements or say "No, that's all"
10. The assistant presents a confirmation to create the quiz
11. Click the confirmation button
12. You should be redirected to the quiz editor with a loading state
13. Wait for AI generation (30-60 seconds)
14. Quiz editor loads with generated content

**Expected Results:**
- Ideation chat is conversational and helpful
- Information gathering is efficient (3-5 messages)
- Quiz generation completes successfully
- Generated quiz aligns with the provided title, purpose, and description
- Quiz includes 7-12 questions with variety (multiple choice, ratings, etc.)
- Welcome screen is generated with appropriate messaging
- Results configuration is set up with a default prompt

---

## 4. Quiz Creation with AI Brainstorming

### 4.1 Create Quiz with AI-Generated Ideas

**Objective:** Verify that users can get AI-powered quiz ideas when they don't have a clear vision.

**Prerequisites:** User is logged in, has an active business profile with completed research

**Steps:**
1. Navigate to Quizzes page
2. Click "New Quiz"
3. When the assistant asks if you have an idea, say "No, I need help"
4. The assistant should offer to generate quiz ideas based on your business
5. Confirm that you'd like to see ideas
6. The assistant generates 3 quiz ideas:
   - Best Match: The most recommended idea
   - Runner Up: A strong alternative
   - Creative: A unique or unexpected approach
7. Each idea shows:
   - Idea name
   - One-liner description
   - Full description
   - Supporting statistic or reasoning
8. Review the ideas
9. Select one of the ideas (e.g., click "Choose This Idea" on the Best Match)
10. The assistant may ask for additional customization requests
11. Confirm to proceed with quiz creation
12. You're redirected to the editor with loading state
13. Quiz is generated based on the selected idea

**Expected Results:**
- AI generates 3 distinct, relevant quiz ideas
- Ideas are well-differentiated and align with the business profile
- Each idea includes compelling descriptions and reasoning
- Selected idea generates an appropriate quiz
- Generated quiz matches the theme and purpose of the selected idea

### 4.2 Request New Ideas or Customize

**Objective:** Verify that users can request different ideas or customize suggestions.

**Prerequisites:** Starting from step 6 in 4.1

**Steps:**
1. After seeing the initial 3 ideas, say "These don't quite fit, can you suggest something else?"
2. The assistant generates 3 new ideas
3. Alternatively, say "I like the Best Match but can you make it more focused on small businesses?"
4. The assistant adjusts the idea based on feedback
5. Proceed with the customized idea

**Expected Results:**
- Assistant can regenerate ideas on request
- Assistant can customize ideas based on feedback
- Conversation feels natural and not rigid

---

## 5. Quiz Editor

### 5.1 Edit Quiz Questions

**Objective:** Verify that users can edit, add, delete, and reorder quiz questions.

**Prerequisites:** User has a quiz open in the editor

**Steps:**
1. In the editor, locate the Questions panel (typically on the left)
2. Click on a question to select it
3. Edit the question text directly
4. Edit answer options
5. Change the question type (e.g., from single-select to multi-select)
6. Add a new question using the "+" or "Add Question" button
7. Delete a question using the delete/trash icon
8. Drag and drop to reorder questions
9. Save changes (typically auto-save)
10. Verify changes persist after refreshing the page

**Expected Results:**
- All editing operations work smoothly
- Changes are saved automatically
- Question types can be changed
- Reordering works intuitively
- Minimum/maximum question limits are enforced (if any)
- Canvas preview updates in real-time as you edit

### 5.2 Customize Welcome Screen

**Objective:** Verify that users can customize the quiz welcome screen.

**Prerequisites:** User has a quiz open in the editor

**Steps:**
1. Navigate to the Design/Welcome tab in the editor
2. Edit the welcome screen title
3. Edit the welcome screen subtitle
4. Change the CTA button text (e.g., "Start Quiz" to "Begin Assessment")
5. Upload or select a background image (if supported)
6. Preview the welcome screen
7. Save changes

**Expected Results:**
- All welcome screen elements are editable
- Image upload works correctly
- Preview shows changes in real-time
- Text changes are visible immediately
- Welcome screen looks professional and branded

### 5.3 Configure Results Prompt

**Objective:** Verify that users can customize how quiz results are generated.

**Prerequisites:** User has a quiz open in the editor

**Steps:**
1. Navigate to the Results tab in the editor
2. Review the default results prompt
3. Edit the results prompt to customize how AI generates results
   - Example: "Generate results that emphasize ROI and include specific next steps"
4. Add custom instructions (e.g., "Always include a pricing mention")
5. Add links that should appear in results (e.g., "Book a Demo" link)
6. Upload images that can be used in results (if supported)
7. Save the results configuration
8. Preview the results generation

**Expected Results:**
- Results prompt is editable
- Custom instructions can be added
- Links can be configured with labels and URLs
- Images can be uploaded and tagged with descriptions
- Preview generates sample results following the configuration

### 5.4 Configure Lead Capture

**Objective:** Verify that users can set up lead capture forms and scoring.

**Prerequisites:** User has a quiz open in the editor

**Steps:**
1. Navigate to the Leads tab in the editor
2. Enable lead capture
3. Configure which fields to collect:
   - Email (required)
   - First Name
   - Last Name
   - Company Name
   - Phone Number
   - Custom fields
4. Set the position of the lead form (e.g., "Before Results" or "After Question 5")
5. Configure lead scoring:
   - Choose "Automatic" (AI scores 1-10 based on fit)
   - Or choose "Custom" and provide scoring instructions
6. Add any qualifying questions for scoring
7. Save lead configuration
8. Preview the lead capture flow

**Expected Results:**
- Lead capture can be enabled/disabled
- Field selection is flexible
- Lead form position can be customized
- Both automatic and custom scoring work
- Preview shows the lead form in context

### 5.5 Use AI Editor Assistant

**Objective:** Verify that users can use the in-editor AI assistant to make changes.

**Prerequisites:** User has a quiz open in the editor

**Steps:**
1. Open the AI assistant panel (typically on the right side, called "Workbench")
2. Type a request like "Make the questions more conversational"
3. The assistant should respond and offer to make changes
4. Review suggested changes
5. Accept or reject the changes
6. Try more complex requests:
   - "Add a question about budget between questions 3 and 4"
   - "Change the results to emphasize education over selling"
   - "Make the welcome screen more professional"
7. Observe how the assistant handles each request

**Expected Results:**
- AI assistant understands natural language requests
- Assistant can modify questions, results, and design
- Changes can be previewed before accepting
- Assistant provides helpful suggestions
- Complex requests are handled intelligently or the assistant asks for clarification

### 5.6 Preview Quiz (In-Editor)

**Objective:** Verify that users can preview their quiz before publishing.

**Prerequisites:** User has a quiz in the editor

**Steps:**
1. Click "Preview" button in the editor
2. A preview panel or modal should appear showing the quiz as end-users will see it
3. Take the quiz from start to finish
4. Submit answers and view the generated result
5. Close the preview
6. Make changes in the editor
7. Preview again to see updated content

**Expected Results:**
- Preview accurately reflects the current draft
- Quiz is fully functional in preview mode
- Results are generated based on preview answers
- Preview updates when draft changes
- Preview mode is clearly distinguished from edit mode

---

## 6. Quiz Preview

### 6.1 Full Preview Experience

**Objective:** Verify the dedicated preview page experience.

**Prerequisites:** User has a quiz (published or draft)

**Steps:**
1. From the quiz list or editor, click "Full Preview" or navigate to `/quiz/:id/preview`
2. You should see the quiz in a full-page preview mode
3. The preview shows the quiz exactly as end-users will experience it
4. Complete the quiz:
   - View welcome screen
   - Answer all questions
   - Progress through the quiz
   - Submit final answers
5. View the generated results
6. Results should be personalized based on your answers
7. Exit preview mode

**Expected Results:**
- Preview page is separate from editor
- Quiz appearance matches the hosted/embedded experience
- All questions and interactions work correctly
- Results are generated and personalized
- Preview submissions don't count as real leads
- Weekly free preview quota applies (30 free per week)

---

## 7. Quiz Publishing

### 7.1 Publish Quiz for First Time

**Objective:** Verify that users can publish a quiz and make it live.

**Prerequisites:** User has a quiz in draft with all required content

**Steps:**
1. In the quiz editor, ensure all required sections are complete:
   - At least one question
   - Welcome screen configured
   - Results configuration set up
2. Click the "Publish" button (typically in the top bar)
3. A confirmation dialog may appear
4. Confirm that you want to publish
5. Publishing process completes (may take a few seconds)
6. You should see a success message
7. The quiz status changes from "Draft" to "Published" or "Active"
8. A public quiz URL is generated (e.g., `quiz.tryaery.com/q/your-quiz-slug`)
9. You can now share this URL or embed the quiz

**Expected Results:**
- Publish button is clearly visible
- Validation prevents publishing incomplete quizzes
- Publishing process is smooth
- Success confirmation is clear
- Public URL is immediately available
- Quiz is live and accessible to anyone with the link

### 7.2 Publish Updates to Existing Quiz

**Objective:** Verify that users can update a published quiz.

**Prerequisites:** User has a published quiz

**Steps:**
1. Open a published quiz in the editor
2. Make changes to the quiz (e.g., edit a question, change welcome text)
3. Changes are saved as a draft
4. Click "Publish" to publish the updates
5. A confirmation shows "This will update the live quiz"
6. Confirm the update
7. New version is published
8. Verify that the public URL now shows the updated content
9. Old submissions and leads are preserved

**Expected Results:**
- Editing published quizzes creates a new draft
- Publishing updates replaces the live version
- Public URL serves the latest published version
- Version history is maintained (if feature exists)
- Historical data (submissions, leads) is not affected

### 7.3 View Sharing Options

**Objective:** Verify that users can access quiz sharing and embedding options.

**Prerequisites:** User has a published quiz

**Steps:**
1. Navigate to the quiz detail page
2. Click "Share" or "Embed" button
3. You should see:
   - Public quiz URL for sharing
   - Embed code snippet for websites
   - Social sharing options (if available)
4. Copy the public URL
5. Open it in a new browser window or incognito mode
6. Verify the quiz loads correctly
7. Copy the embed code
8. (Optional) Test embedding on a simple HTML page

**Expected Results:**
- Sharing options are easy to find
- Public URL is clearly displayed and copyable
- Embed code is provided with instructions
- Public URL works in any browser
- Embed code works on test websites

---

## 8. Quiz Runtime - Hosted Page

### 8.1 Take Quiz on Hosted Page

**Objective:** Verify the end-user experience of taking a quiz on the hosted page.

**Prerequisites:** A published quiz with public URL

**Steps:**
1. Open the quiz public URL (e.g., `quiz.tryaery.com/q/your-quiz-slug`)
2. You should see the welcome screen with:
   - Quiz title and subtitle
   - Background image (if configured)
   - Start button
3. Click the start button
4. The first question appears
5. Answer the question by selecting an option or entering text
6. Submit your answer
7. The next question appears
8. Repeat until all questions are answered
9. Progress indicator shows your position in the quiz (e.g., "Question 3 of 10")
10. If lead capture is enabled, a lead form appears at the configured position
11. Fill in the lead form (email, name, etc.)
12. Submit the form
13. Wait for results to generate (should be quick, 2-5 seconds)
14. View your personalized results

**Expected Results:**
- Welcome screen is visually appealing and on-brand
- Questions are presented clearly one at a time
- Answer interactions are smooth (clicks register immediately)
- Progress is visible throughout
- Lead form appears at the correct position
- Results are personalized based on answers
- Results look professional and include relevant content
- Any configured links appear in the results
- Overall experience is smooth with no errors or long loading times

### 8.2 Quiz with Skip Options

**Objective:** Verify that skip functionality works correctly (if enabled).

**Prerequisites:** Quiz with skip enabled on certain questions

**Steps:**
1. Take the quiz on the hosted page
2. When you encounter a question with skip option:
   - Click "Skip" instead of answering
3. Next question should appear
4. Complete the rest of the quiz
5. Verify results are generated even with skipped questions

**Expected Results:**
- Skip option is clearly visible when available
- Skipping works smoothly
- Skipped questions don't block progress
- Results account for skipped questions

### 8.3 Mobile Experience

**Objective:** Verify quiz experience on mobile devices.

**Prerequisites:** Published quiz

**Steps:**
1. Open quiz URL on a mobile device (phone or tablet)
2. Complete the entire quiz flow
3. Check for:
   - Responsive design (fits screen)
   - Easy-to-tap buttons
   - Readable text
   - Smooth scrolling
   - Keyboard behavior (for text inputs)

**Expected Results:**
- Quiz is fully responsive
- All interactions work on touch screens
- Text is readable without zooming
- Layout adapts to portrait and landscape
- No horizontal scrolling required

---

## 9. Quiz Runtime - Embedded Widget

### 9.1 Embed Quiz on External Website

**Objective:** Verify that embedded quizzes work correctly on external websites.

**Prerequisites:** Published quiz with embed code

**Steps:**
1. Get the embed code from Aery
2. Create a simple HTML test page
3. Paste the embed code into the page
4. Open the HTML page in a browser
5. Verify the quiz loads within an iframe
6. Take the quiz from start to finish within the embedded view
7. Test different embedding modes if available (inline, popup, etc.)

**Expected Results:**
- Embed code is simple to copy and paste
- Quiz loads correctly in the iframe
- Quiz is fully functional when embedded
- Iframe resizes automatically to fit content (no scrollbars within quiz)
- Styling matches the hosted version
- No security issues or blocked content

### 9.2 Test Cross-Domain Communication

**Objective:** Verify that embedded quizzes communicate correctly with parent pages.

**Prerequisites:** Embedded quiz on a test page

**Steps:**
1. Embed the quiz with event handlers (if available)
2. Monitor for events like:
   - Quiz loaded
   - Quiz started
   - Question answered
   - Quiz completed
   - Lead submitted
3. Verify that the parent page receives these events
4. Test any custom integrations (e.g., Google Analytics tracking)

**Expected Results:**
- Events are fired at appropriate times
- Event data is accurate and useful
- Parent page can respond to quiz events
- No console errors in browser

---

## 10. Leads Management

### 10.1 View Leads Dashboard

**Objective:** Verify that users can view their collected leads.

**Prerequisites:** User has at least one quiz with submitted leads

**Steps:**
1. Navigate to the Leads page from the sidebar
2. You should see a list or table of leads
3. Each lead should display:
   - Name (if collected)
   - Email (if collected)
   - Quiz name
   - Lead score
   - Date submitted
4. Verify that leads are sorted by most recent first
5. Check pagination if there are many leads
6. Use any available filters (e.g., by quiz, by score, by date range)

**Expected Results:**
- Leads list displays all submitted leads
- Information is accurate and complete
- List is easy to scan and read
- Filtering and sorting work correctly
- Pagination works for large lead lists

### 10.2 View Lead Details

**Objective:** Verify that users can view detailed information about a specific lead.

**Prerequisites:** User has at least one submitted lead

**Steps:**
1. From the Leads page, click on a lead to view details
2. You should see a detailed view with:
   - All PII (name, email, phone, company, etc.)
   - Lead score and any notes
   - Quiz taken
   - All questions and the lead's answers
   - The personalized result shown to the lead
   - Attribution data (UTM parameters, referrer, embed host)
   - Submission timestamp
3. Review the lead's journey through the quiz
4. Check the personalized result that was generated
5. (Optional) Export or download lead data

**Expected Results:**
- Lead detail page is comprehensive
- All collected information is displayed clearly
- Questions and answers are presented in a readable format
- Personalized result is shown as the lead saw it
- Attribution data helps understand lead source
- Export functionality works (if available)

### 10.3 Filter and Search Leads

**Objective:** Verify that users can find specific leads efficiently.

**Prerequisites:** User has multiple leads from different quizzes

**Steps:**
1. On the Leads page, locate the filter/search controls
2. Filter leads by:
   - Specific quiz
   - Date range
   - Lead score range
   - Email domain (if available)
3. Use the search box to find a lead by email or name
4. Combine filters (e.g., quiz + date range)
5. Clear filters and verify all leads are shown again

**Expected Results:**
- Filtering is intuitive and fast
- Multiple filters can be combined
- Search finds leads accurately
- Filter results update immediately
- Clear filters option resets to all leads

### 10.4 View Lead Result Page

**Objective:** Verify that users can view the exact result shown to a lead.

**Prerequisites:** User has submitted leads

**Steps:**
1. From a lead detail page, click "View Result" or similar link
2. You should see the full result page exactly as the lead saw it
3. This includes:
   - Personalized result content (markdown/rich text)
   - Any links or CTAs
   - Quiz branding
4. This view is read-only
5. Return to lead details

**Expected Results:**
- Result page matches what the lead experienced
- All content renders correctly
- Links are clickable (for testing)
- Page is clearly identified as a historical view

---

## 11. CRM Integrations

### 11.1 Connect HubSpot

**Objective:** Verify that users can connect their HubSpot account.

**Prerequisites:** User has a HubSpot account

**Steps:**
1. Navigate to Settings > Integrations
2. Locate the HubSpot integration card
3. Click "Connect HubSpot" or similar button
4. You're redirected to HubSpot OAuth flow
5. Log into your HubSpot account (if not already logged in)
6. Authorize Aery to access your HubSpot data
7. You're redirected back to Aery
8. HubSpot integration shows as "Connected"
9. You should see your HubSpot portal name or details

**Expected Results:**
- OAuth flow is smooth and secure
- Authorization scopes are clearly explained
- Connection status updates immediately
- HubSpot portal information is displayed
- Disconnect option is available

### 11.2 Test HubSpot Lead Sync

**Objective:** Verify that leads automatically sync to HubSpot.

**Prerequisites:** HubSpot is connected

**Steps:**
1. Take a quiz and submit it with a lead form
2. Provide an email address and company name
3. Wait a few seconds for background processing
4. Log into your HubSpot account
5. Navigate to Contacts
6. Search for the email you just submitted
7. Verify a new contact was created with:
   - Email
   - Name
   - Lead score (in a custom field)
   - Quiz title (in a custom field)
   - Submission ID (in a custom field)
   - UTM parameters (if captured)
8. If company rules matched, verify a Company was created and associated
9. Check for a Note attached to the contact with submission details

**Expected Results:**
- Lead syncs to HubSpot within seconds
- Contact is created or updated correctly
- Custom fields are populated with Aery data
- Company creation follows the defined rules
- Note provides useful context
- No duplicate contacts are created for repeat submissions

### 11.3 Connect Pipedrive

**Objective:** Verify that users can connect their Pipedrive account.

**Prerequisites:** User has a Pipedrive account

**Steps:**
1. Navigate to Settings > Integrations
2. Locate the Pipedrive integration card
3. Click "Connect Pipedrive"
4. Complete OAuth flow with Pipedrive
5. Authorize Aery
6. Return to Aery with successful connection
7. Pipedrive integration shows as "Connected"

**Expected Results:**
- OAuth flow works correctly
- Connection is established
- Pipedrive account details are displayed

### 11.4 Test Pipedrive Lead Sync

**Objective:** Verify that leads sync to Pipedrive.

**Prerequisites:** Pipedrive is connected

**Steps:**
1. Submit a quiz with lead information
2. Wait for background sync
3. Log into Pipedrive
4. Find the newly created Person
5. Verify data includes:
   - Email, name, phone
   - Lead score
   - Quiz information
   - UTM data
6. If rules matched, verify Organization was created
7. Check for Note with submission details

**Expected Results:**
- Lead syncs to Pipedrive successfully
- Person is created or updated
- Organization creation follows rules
- Custom fields map correctly
- Note provides context

### 11.5 Handle Sync Errors

**Objective:** Verify that sync errors are handled gracefully.

**Prerequisites:** CRM integration connected

**Steps:**
1. Disconnect your HubSpot/Pipedrive integration (revoke authorization from CRM side)
2. Submit a new quiz lead
3. Check the lead detail page in Aery
4. You should see a sync error status
5. Error message should be helpful (e.g., "HubSpot authorization expired")
6. Reconnect the integration
7. Check if lead can be manually re-synced (if feature exists)

**Expected Results:**
- Sync errors don't prevent lead capture
- Error messages are clear and actionable
- Users can reconnect and resume syncing
- Manual retry option available (if applicable)

---

## 12. Analytics Dashboard

### 12.1 View Dashboard Overview

**Objective:** Verify that users can see their overall performance metrics.

**Prerequisites:** User has published quizzes with activity

**Steps:**
1. Navigate to the Home/Dashboard page
2. You should see key metrics:
   - Total impressions (quiz views)
   - Total submissions
   - Total leads captured
   - Average lead score
   - Completion rate
3. Verify metrics are calculated correctly
4. Check date range selector (if available)
5. Change date range and verify metrics update

**Expected Results:**
- Dashboard loads quickly
- Metrics are accurate
- Visual presentation is clear (charts, numbers)
- Date range filtering works
- Metrics update based on selected date range

### 12.2 View Quiz Performance

**Objective:** Verify that users can see performance of individual quizzes.

**Prerequisites:** User has multiple quizzes with submissions

**Steps:**
1. On Dashboard or Quizzes page, locate performance section
2. View list of top-performing quizzes
3. Each quiz should show:
   - Number of impressions
   - Number of submissions
   - Completion rate
   - Number of leads
   - Average lead score
4. Click on a quiz to see detailed performance
5. View breakdown of:
   - Question-by-question drop-off (if available)
   - Answer distribution
   - Result views

**Expected Results:**
- Performance data is accurate
- Comparisons between quizzes are clear
- Detailed analytics are insightful
- Drop-off analysis helps identify problem questions

### 12.3 View Leads Over Time

**Objective:** Verify that users can see leads trend over time.

**Prerequisites:** User has leads spanning multiple days

**Steps:**
1. Navigate to Dashboard or Analytics section
2. Locate the leads over time chart
3. The chart should show daily or weekly lead counts
4. Hover over data points to see exact values
5. Change the date range
6. Verify chart updates accordingly

**Expected Results:**
- Chart displays clearly
- Trend is easy to understand
- Data points are accurate
- Interactive elements work smoothly

### 12.4 View Lead Quality Metrics

**Objective:** Verify that users can assess lead quality.

**Prerequisites:** User has leads with varying scores

**Steps:**
1. Navigate to Analytics or Leads section
2. Locate lead quality metrics:
   - Average lead score
   - Distribution of lead scores (e.g., how many 8-10, 5-7, 1-4)
   - Percentage of high-quality leads
3. View lead score trends over time
4. Filter by quiz to compare lead quality across quizzes

**Expected Results:**
- Lead quality metrics are displayed
- Score distribution is clear
- Trends help identify improving or declining lead quality
- Per-quiz comparison is insightful

---

## 13. Settings & Account Management

### 13.1 View and Edit Profile Settings

**Objective:** Verify that users can manage their account profile.

**Prerequisites:** User is logged in

**Steps:**
1. Navigate to Settings > Profile
2. View current profile information:
   - Name
   - Email
   - Avatar (if supported)
3. Edit your name
4. Upload or change avatar
5. Save changes
6. Verify changes are reflected throughout the app

**Expected Results:**
- Profile settings are easy to access
- Editing is straightforward
- Changes save successfully
- Updated information appears everywhere (navbar, etc.)

### 13.2 Manage Integrations

**Objective:** Verify that users can view and manage all connected integrations.

**Prerequisites:** User is logged in

**Steps:**
1. Navigate to Settings > Integrations
2. See a list of available integrations:
   - HubSpot
   - Pipedrive
   - Others as available
3. Each integration shows connection status
4. For connected integrations:
   - View connection details
   - Disconnect if needed
5. For disconnected integrations:
   - See connect option
   - View what the integration does

**Expected Results:**
- All available integrations are listed
- Connection status is clear
- Connecting/disconnecting is easy
- Integration details are informative

### 13.3 View Notification Settings

**Objective:** Verify that users can manage notification preferences (if feature exists).

**Prerequisites:** User is logged in

**Steps:**
1. Navigate to Settings > Notifications (if available)
2. View available notification types:
   - New lead notifications
   - Quiz milestone notifications
   - System updates
3. Enable/disable each notification type
4. Choose delivery method (email, in-app, etc.)
5. Save preferences
6. Test by triggering a notification

**Expected Results:**
- Notification preferences are clear
- Changes save successfully
- Notifications respect preferences

---

## 14. Billing & Usage

### 14.1 View Current Plan

**Objective:** Verify that users can see their subscription plan details.

**Prerequisites:** User is logged in

**Steps:**
1. Navigate to Settings > Billing or Plan
2. View current plan information:
   - Plan name (e.g., Launch, Pro, Scale)
   - Plan price
   - Billing cycle (monthly/annual)
   - Renewal date
3. View plan limits:
   - AI credits quota
   - Leads quota
   - Active quiz limit
   - Business profile limit
4. View current usage against quotas

**Expected Results:**
- Plan details are clearly displayed
- Limits are easy to understand
- Usage is shown as progress bars or percentages
- Renewal/billing date is prominent

### 14.2 View Usage Details

**Objective:** Verify that users can see detailed usage breakdown.

**Prerequisites:** User has used AI features and captured leads

**Steps:**
1. Navigate to Billing or Usage section
2. View usage breakdown:
   - AI credits used this billing period
   - Leads captured this billing period
   - Breakdown by activity type:
     - Quiz generation
     - Results generation
     - Editor AI usage
     - Preview generations
3. View usage history over time
4. Check for any free allowances used:
   - Onboarding freebies
   - Watermark free leads per quiz
   - Weekly preview freebies

**Expected Results:**
- Usage data is accurate
- Breakdown is detailed and helpful
- History shows trends
- Free allowances are tracked separately

### 14.3 Upgrade Plan

**Objective:** Verify that users can upgrade their subscription.

**Prerequisites:** User is on a lower-tier plan

**Steps:**
1. Navigate to Settings > Billing
2. Click "Upgrade Plan" or "View Plans"
3. See available plans with features and pricing
4. Select a higher-tier plan
5. Click "Upgrade" or "Select Plan"
6. Complete payment flow (Stripe checkout)
7. Return to Aery with confirmation
8. Verify new plan is active
9. Check that new limits are reflected

**Expected Results:**
- Plan comparison is clear
- Upgrade process is smooth
- Payment is handled securely via Stripe
- New plan activates immediately
- No interruption to service
- Usage resets or adjusts according to new plan

### 14.4 View Billing History

**Objective:** Verify that users can access past invoices.

**Prerequisites:** User has been billed at least once

**Steps:**
1. Navigate to Settings > Billing
2. Locate Billing History section
3. View list of past invoices/charges
4. Each invoice should show:
   - Date
   - Amount
   - Plan/description
   - Status (paid, pending, failed)
5. Download an invoice (if available)
6. View invoice details

**Expected Results:**
- Billing history is complete
- Invoices are accessible
- Download works (PDF format)
- Information matches Stripe records

### 14.5 Handle Quota Limits

**Objective:** Verify that the app handles reaching quota limits gracefully.

**Prerequisites:** User is close to or at a quota limit

**Steps:**
1. Use features until you approach a limit (e.g., AI credits)
2. The app should show warnings:
   - "You're running low on AI credits"
   - "You have X credits remaining"
3. Attempt to use a feature after hitting the limit
4. You should see a clear message:
   - "You've reached your monthly limit"
   - "Upgrade to continue" or "Limit resets on [date]"
5. Verify the feature is blocked
6. (Optional) Upgrade and verify feature becomes available again

**Expected Results:**
- Warnings appear before hitting limits
- Hard limit is enforced
- Error messages are clear and helpful
- Upgrade path is obvious
- After upgrade, features work immediately
- No data loss or corruption at limits

---

## Test Completion Notes

### General Testing Guidelines

1. **Test Across Browsers:** Chrome, Firefox, Safari, Edge
2. **Test Across Devices:** Desktop, tablet, mobile
3. **Test Edge Cases:**
   - Extremely long text inputs
   - Special characters in inputs
   - Concurrent actions (multiple tabs, multiple users)
   - Network interruptions
   - Session expiration

4. **Performance Checks:**
   - Page load times
   - Quiz generation time
   - Results generation time
   - Large quiz handling (many questions)
   - Large lead lists

5. **Accessibility:**
   - Keyboard navigation
   - Screen reader compatibility
   - Color contrast
   - Focus indicators

6. **Data Integrity:**
   - Verify all user data persists correctly
   - Check that deletions work
   - Ensure no data leaks between users
   - Verify backups/recovery (if applicable)

### Critical Paths (Must Test)

These flows are the most critical and should always be tested:

1. Sign up → Onboarding → First quiz generation → Quiz editor → Publish
2. Create quiz with idea → Generate → Edit → Preview → Publish → Take quiz → Submit lead
3. View leads → Lead detail → Verify CRM sync
4. Dashboard analytics → Verify metrics accuracy

### Regression Testing

When major changes are made, re-test:

1. Quiz generation quality
2. Lead capture and storage
3. CRM sync functionality
4. Publishing and hosting
5. Billing and usage tracking

---

**Document Version:** 1.0  
**Maintained By:** Aery Team  
**Last Review:** November 4, 2025







