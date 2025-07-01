# MSW Implementation Plan for Vue Component Testing

**Issue:** [#12 - Implement MSW for Vue Component Testing](https://github.com/summon-aery/zen/issues/12)

**Scope:** MSW will be used exclusively for frontend component/unit testing with Vue Test Utils + Vitest

## Context & Current State

### What We Have
- **Vue 3.5.13** with Composition API
- **Vitest 3.1.1** configured with jsdom environment
- **Vue Test Utils 2.4.6** installed but unused
- **Hono RPC client** with full type safety
- **Pinia Colada** for data fetching
- **Zero component tests** currently

### What We Need
- Enable isolated Vue component testing
- Mock Hono RPC API calls without a backend
- Maintain type safety with existing `AppType`
- Create patterns for testing components with API dependencies

## Implementation Approach

### Core Strategy
1. Install MSW and configure it for Vitest only
2. Create type-safe handlers that match Hono RPC response format
3. Build test utilities for Vue components
4. Establish patterns for testing components with API calls

### Key Technical Challenges
1. **Vue/Vite Compatibility**: Known MSW issues with Vite (GitHub #695, #1866)
2. **Type Safety**: Must maintain Hono RPC type inference through MSW
3. **Async Behavior**: Pinia Colada queries need proper async handling
4. **No Prior Art**: Zero existing component tests to reference

### Implementation Steps

#### Phase 1: MSW Setup
- Install MSW as dev dependency
- Create test directory structure
- Configure Vitest to use MSW setup file
- Verify basic MSW functionality

#### Phase 2: Handler Creation
- Create handlers matching Hono RPC URL patterns
- Build type-safe response helpers
- Create mock data fixtures
- Test handler interception

#### Phase 3: Component Testing
- Find component that makes API calls
- Create test render utilities with providers
- Write first component test
- Handle async data fetching

#### Phase 4: Pattern Establishment
- Document successful patterns
- Create reusable test utilities
- Write comprehensive test examples
- Update testing guidelines

### Success Criteria
1. MSW successfully intercepts API calls in tests
2. Type safety maintained throughout
3. At least one component fully tested
4. Clear patterns documented for team

### Risk Mitigation
- Start with minimal setup to verify compatibility
- Use frequent checkpoints to catch issues early
- Be prepared to adapt if initial approach fails
- Ask for help when encountering blockers

## Next Steps
1. Install MSW and verify it works
2. Create basic handler for /api/me endpoint
3. Write simple test to verify interception
4. Build from there based on what works