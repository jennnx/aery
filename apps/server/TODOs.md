# LLM Service Bootstrap TODOs

## Task Overview

Bootstrap the `llm` service to provide AI models throughout the app with a new `llms` object structure.

## Detailed Task List

### 1. Create TODOs.md [x]

- [x] Create this document with comprehensive task breakdown
- [x] Include progress tracking system

### 2. Study Existing App Architecture [x]

- [x] Review apps/server/docs/architecture.md
- [x] Study apps/server/claude.md
- [x] Analyze bindings.ts structure
- [x] Examine app.ts setup
- [x] Review server.ts configuration
- [x] Study env.ts environment variables
- [x] Understand context.ts patterns

### 3. Install Required Packages [x]

- [x] Install core AI SDK: `pnpm add ai`
- [x] Install OpenAI provider: `pnpm add @ai-sdk/openai`
- [x] Install Google provider: `pnpm add @ai-sdk/google`
- [x] Install Anthropic provider: `pnpm add @ai-sdk/anthropic`
- [x] Install Zod for schemas: `zod` (already installed)

### 4. Replace `llm` with `llms` Object [-]

- [ ] Locate current `llm` placeholder in bindings.ts
- [ ] Replace with new `llms` object structure
- [ ] Initialize as empty object for now
- [ ] Update type definitions if needed

### 5. Implement LLM Models API [-]

- [ ] Reference SCRATCHPAD.md for exact model names
- [ ] Use Context7 tool if model names not found in scratchpad
- [ ] Implement structure: `llms.[company].[model name]`
- [ ] Define OpenAI models:
  - [ ] gpt-4o-mini (verified exact name from Context7)
- [ ] Define Google models:
  - [ ] gemini-2.0-flash-exp (verified exact name from Context7)
  - [ ] gemini-2.5-flash (verified exact name from Context7)
  - [ ] gemini-2.5-pro (verified exact name from Context7)
- [ ] Define Claude models:
  - [ ] claude-3-5-sonnet-20241022 (verified exact name from Context7)
  - [ ] claude-3-opus-20240229 (verified exact name from Context7)
- [ ] Use environment variables from env.ts
- [ ] Ensure proper provider initialization

### 6. Identify Breaking Changes [-]

- [ ] Search codebase for `llm` usage patterns
- [ ] Identify files that reference old `llm` object
- [ ] Document type errors and linter issues
- [ ] Catalog all breaking changes from signature update

### 7. Document Proposed Fixes [-]

- [ ] List all identified breaking changes
- [ ] Propose specific fixes for each issue
- [ ] Document file-by-file changes needed
- [ ] Present findings to user for approval
- [ ] DO NOT implement fixes yet

## Notes

- Follow SCRATCHPAD.md documentation exactly
- Use Context7 tool only if model names not in scratchpad
- Stop and ask for help if model names unavailable
- Environment variables available in env.ts
- Maintain existing app patterns and conventions
