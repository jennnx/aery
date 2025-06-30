# MSW Analysis: Unbuilt Features in Aery (Zen) Codebase

## Overview
Based on the PRD and codebase analysis, Aery is approximately 30% complete. The following analysis identifies features that are planned but not yet built, what external APIs they would need, and how MSW could facilitate frontend-first development.

## Current State (Built Features)
- ✅ Authentication (WorkOS integration)
- ✅ Business profile creation and AI profiling
- ✅ Quiz idea generation (AI-powered)
- ✅ Basic dashboard with mock data
- ✅ User settings (partial)
- ✅ Initial UI components and layouts

## Unbuilt Features Analysis

### 1. Quiz Builder & Editor
**Status**: Only idea generation exists; actual quiz creation/editing is missing

**Missing Components**:
- Quiz question/answer editor interface
- Drag-and-drop functionality for reordering
- AI-powered conversational editing ("make this more formal")
- Quiz preview functionality
- Save draft/publish workflow

**External APIs Needed**:
- AI endpoints for conversational editing (already have LLM infrastructure)
- Auto-save API endpoints
- Quiz content validation endpoints

**MSW Benefits**:
- Mock AI responses for editing suggestions
- Simulate auto-save behavior with realistic delays
- Test error states (validation failures, network issues)
- Prototype different AI editing capabilities before backend implementation

### 2. Quiz Publishing & Deployment
**Status**: No implementation found

**Missing Components**:
- JavaScript embed code generator
- Public quiz URL generator
- Quiz customization (logo, colors)
- Preview of embedded quiz
- Publishing workflow UI

**External APIs Needed**:
- Embed code generation endpoint
- Public URL provisioning
- Asset upload for logos
- Quiz settings/styling API

**MSW Benefits**:
- Generate mock embed codes instantly
- Simulate different embed configurations
- Test preview functionality without actual deployment
- Mock CDN URLs for assets

### 3. Lead Capture & Management
**Status**: Only mock data in dashboard

**Missing Components**:
- Live quiz-taking interface for end users
- Lead capture forms
- Real-time lead display
- Lead detail views
- Lead export functionality (CSV)
- HubSpot integration UI

**External APIs Needed**:
- Lead submission endpoint
- Lead retrieval/filtering APIs
- CSV export endpoint
- HubSpot OAuth flow
- HubSpot sync endpoints

**MSW Benefits**:
- Simulate real-time lead submissions
- Mock HubSpot OAuth without actual integration
- Test various lead data scenarios
- Prototype CSV export formats

### 4. AI-Powered Quiz Experience (End-User)
**Status**: Not implemented

**Missing Components**:
- Dynamic quiz interface for end users
- AI-generated personalized messages during quiz
- Dynamic results generation
- Loading states for AI processing
- Quiz progress tracking

**External APIs Needed**:
- Streaming AI responses
- Quiz state management
- Result generation endpoint
- Analytics tracking

**MSW Benefits**:
- Mock streaming AI responses with realistic delays
- Test different response formats
- Simulate various AI processing times
- Prototype personalization logic

### 5. Lead Scoring & Analytics
**Status**: Mock data only

**Missing Components**:
- Automated lead scoring interface
- Lead score criteria configuration
- Analytics dashboards beyond basic metrics
- Quiz performance analytics
- Conversion funnel visualization

**External APIs Needed**:
- Lead scoring configuration API
- Analytics data endpoints
- Real-time metrics updates
- Historical data APIs

**MSW Benefits**:
- Generate realistic analytics data
- Test different scoring algorithms
- Simulate real-time updates
- Mock various time-series data

### 6. Payment & Subscription Management
**Status**: Not implemented (only usage indicators exist)

**Missing Components**:
- Pricing tier selection
- Payment form integration
- Subscription management UI
- AI credit purchase flow
- Usage tracking displays
- Billing history

**External APIs Needed**:
- Payment provider integration (Stripe/similar)
- Subscription management APIs
- Usage tracking endpoints
- Invoice generation

**MSW Benefits**:
- Mock payment flows without real transactions
- Test various subscription states
- Simulate credit consumption
- Prototype upgrade/downgrade flows

### 7. Team Management
**Status**: Not implemented

**Missing Components**:
- Team member invitation UI
- Permission management
- Multi-org switching
- Team activity logs
- Collaborative features

**External APIs Needed**:
- Team invitation endpoints
- Permission management APIs
- Organization switching
- Activity logging

**MSW Benefits**:
- Test permission scenarios
- Mock invitation flows
- Simulate multi-org data
- Prototype collaboration features

### 8. Quiz Templates & Types
**Status**: Only conversational and multiple choice mentioned

**Missing Components**:
- Visual quiz builder
- Calculator quiz type
- Different quiz layouts
- Template library
- Quiz type selection UI

**External APIs Needed**:
- Template management APIs
- Quiz type configuration
- Media upload for visual quizzes

**MSW Benefits**:
- Mock various quiz templates
- Test different quiz types
- Simulate template library
- Prototype new quiz formats

## Priority Areas for MSW Implementation

### High Priority (Core MVP Features)
1. **Quiz Builder/Editor** - Critical path feature
2. **Lead Capture Flow** - Essential for value proposition
3. **Quiz Publishing** - Needed for deployment

### Medium Priority (Enhanced Experience)
4. **AI Quiz Experience** - Differentiator feature
5. **Lead Scoring** - Value-add for users
6. **Basic Analytics** - User retention feature

### Lower Priority (Post-MVP)
7. **Payment Integration** - Can use manual onboarding initially
8. **Team Management** - Not needed for initial users
9. **Advanced Templates** - Can start with basic types

## MSW Implementation Strategy

### 1. Start with Core User Journey
```
Create Quiz → Edit Quiz → Publish → Capture Leads → View Results
```

### 2. Mock Data Patterns
- Use factories for consistent data generation
- Include realistic delays for AI operations
- Simulate both success and error states
- Version mocks to test different scenarios

### 3. Progressive Enhancement
- Start with simple mocks
- Add complexity as UI develops
- Use MSW to prototype before backend exists
- Transition to real APIs module by module

### 4. Testing Benefits
- Frontend can progress without backend dependencies
- QA can test edge cases easily
- Product team can preview features
- Faster iteration on UX

## Conclusion
The codebase shows significant opportunity for MSW to accelerate development of the remaining 70% of features. The mock-first approach would be particularly valuable for:
- AI-powered features (avoiding LLM costs during development)
- External integrations (HubSpot, payment providers)
- Complex workflows (quiz building, lead scoring)
- Real-time features (lead capture, analytics)

MSW would enable the frontend team to build and test these features completely before backend implementation, reducing dependencies and accelerating time to market.