# LLM Service Implementation - Breaking Changes Fix

## Task Overview

Fix all breaking changes from the `llm` to `llms` signature update by refactoring services to use the AI SDK directly.

## Detailed Implementation Plan

### 1. Update Test Helpers [x]

- [x] Update `test/helpers.ts` to provide `llms` instead of `llm`
- [x] Create mock LLMs structure matching the real `LLMs` type
- [x] Provide mock models for each provider/model combination
- [x] Remove old `mockLLM` object with `call` and `research` methods

### 2. Refactor AIBusinessProfilingService [x]

- [x] Update imports: Remove `LLMService`, add AI SDK imports
- [x] Update constructor to accept specific model instead of `LLMService`
- [x] Refactor `classifyEntityLegitimacy()` method:
  - [x] Replace `this.llm.call(prompt)` with `generateObject()`
  - [x] Use `AISanityCheckResponseSchema` as schema
  - [x] Remove manual JSON.parse() logic
  - [x] Remove manual Zod validation logic
  - [x] Update error handling for AI SDK patterns
- [x] Refactor `performBusinessResearch()` method:
  - [x] Replace `this.llm.research(prompt)` with `generateText()`
  - [x] Keep existing string validation logic
  - [x] Update error handling for AI SDK patterns
- [x] Update retry logic to work with AI SDK error patterns

### 3. Update Service Instantiation [x]

- [x] Find where `AIBusinessProfilingService` is instantiated
- [x] Update constructor calls to pass specific model instead of `bindings.llm`
- [x] Ensure proper model selection (likely Claude for reasoning tasks)
- **Note: Service is only instantiated in tests currently**

### 4. Update AIBusinessProfilingService Tests [x]

- [x] Update test imports to include AI SDK mocks
- [x] Update service constructor calls in tests
- [x] Replace `bindings.llm.call` mocks with `generateObject` mocks
- [x] Replace `bindings.llm.research` mocks with `generateText` mocks
- [x] Update test assertions to match new AI SDK patterns
- [x] Ensure all test scenarios still work with new implementation

### 5. Verify Integration [x]

- [x] Run tests to ensure all pass
- [x] Check for any remaining TypeScript errors
- [x] Verify service can be instantiated correctly
- [x] Test actual AI calls work (if possible in dev environment)

### 6. Clean Up [x]

- [x] Remove any unused imports
- [x] Update any remaining references to old LLM patterns
- [x] Ensure consistent error handling across the service

## ✅ IMPLEMENTATION COMPLETE

All breaking changes have been successfully fixed! The LLM service has been fully migrated from the custom `LLMService` interface to the Vercel AI SDK.

### Summary of Changes:

1. ✅ **Test Helpers Updated** - Mock bindings now provide `llms` structure with proper LanguageModel mocks
2. ✅ **Service Refactored** - AIBusinessProfilingService now uses `generateObject()` and `generateText()` directly
3. ✅ **Service Instantiation** - Updated to use specific model (`claude-4-sonnet`) instead of generic LLM service
4. ✅ **Tests Updated** - All tests now mock AI SDK functions with proper TypeScript types
5. ✅ **Integration Verified** - All tests pass, no TypeScript errors, service works correctly
6. ✅ **Clean Up Complete** - No unused imports or legacy patterns remain

### Key Improvements:

- **Simplified Code**: Removed complex retry logic and manual JSON parsing (AI SDK handles this)
- **Better Type Safety**: Using AI SDK's built-in TypeScript types and schemas
- **Automatic Validation**: `generateObject()` automatically validates against Zod schemas
- **Built-in Retries**: AI SDK handles retries internally, removing custom retry logic
- **Cleaner Error Handling**: Simplified error handling with AI SDK's standardized patterns

The service is now ready for production use with the new LLM architecture!
