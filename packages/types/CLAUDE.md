# Types Package Architecture

This document explains the schema architecture patterns used in the `@aery/types` package.

## Core Principles

### 1. Single Source of Truth

**Never duplicate type definitions.** Every field should be defined exactly once in a base schema, then reused everywhere else.

❌ **Bad:**
```typescript
const DraftSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
});

const ReleaseSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
});
```

✅ **Good:**
```typescript
const BaseSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
});

const DraftSchema = BaseSchema.partial();
const ReleaseSchema = BaseSchema;
```

### 2. Three-Tier Schema Pattern

Every schema family follows this pattern:

```
BASE → DRAFT → RELEASE
```

## Base Schemas

**Definition:** Pure `z.object()` (or a zod primitive) with no effects, refinements, unions, or transformations.

**Purpose:** Single source of truth for field definitions that can be extended by consumers.

**Rules:**
- ✅ Use `z.object()` (or primitives) only
- ✅ Include all validation constraints (`.min()`, `.max()`, `.email()`, etc.)
- ✅ Mark optional fields with `.optional()`
- ❌ No `.refine()` or `.superRefine()`
- ❌ No `z.union()` or `z.discriminatedUnion()`
- ❌ No `ZodEffects` of any kind

**Examples:**

### Simple Base Schema

```typescript
const WelcomeScreenBaseSchema = z.object({
  enabled: z.boolean(),
  layout: z.enum(['full', 'split']),
  title: z.string().max(160),
  subtitle: z.string().max(400).optional(),
  ctaLabel: z.string().max(80),
});
```

### Polymorphic Base Schemas (Discriminated Union)

For types that have multiple variants (like assistant logo or questions), define each variant as a separate base schema:

```typescript
// Individual base schemas - pure z.object()
const AssistantLogoSparkleSchema = z.object({
  type: z.literal('sparkle'),
});

const AssistantLogoInitialsSchema = z.object({
  type: z.literal('initials'),
  initials: z.string().min(1).max(2),
});

const AssistantLogoImageSchema = z.object({
  type: z.literal('image'),
  imageStorageId: zid('_storage').optional(),
});

const AssistantLogoNoneSchema = z.object({
  type: z.literal('none'),
});
```

Note: Each variant is a pure `z.object()`. The union happens in the Draft/Release schemas, not the base.

## Draft Schemas

**Definition:** Loose validation for work-in-progress states.

**Purpose:** Allow partial/incomplete data while authoring.

**Rules:**
- ✅ Built from base schemas using `.partial()`
- ✅ Can use `z.discriminatedUnion()` if needed for polymorphic types
- ❌ Avoid `.refine()` unless truly necessary for safety
- ❌ Avoid `z.union()` unless required for the type
- ❌ **NEVER use `.deepPartial()` (deprecated)** - manually mark partials instead

**When to use `.partial()`:**

Partial should only apply to fields that can reasonably be "incomplete" in a work-in-progress state:
- ✅ **Can be optional:** Content fields (title, prompt, description, labels)
- ✅ **Can be optional:** Collections that might be empty while building (options array, items list)
- ✅ **Can be optional:** Configuration values not yet set (colors, sizes, feature flags)
- ❌ **Must stay required:** Structural identity fields (id, type discriminator)
- ❌ **Must stay required:** Fields that would make data "corrupted" if missing (e.g., option.id, option.label)

**Rule of thumb:** If removing the field would make the data structurally invalid or "corrupted" (not just "incomplete"), it should NOT be optional in Draft.

**Examples:**

```typescript
// ❌ BAD - makes id optional, creating corrupted data
const QuestionOptionDraftSchema = QuestionOptionBaseSchema.partial();

// ✅ GOOD - id and label must always exist; only content-level fields are optional
const QuestionDraftSchema = QuestionBaseSchema
  .omit({ type: true })
  .partial()
  .extend({
    type: z.literal('single'),
    id: z.string(), // Re-require structural field
  });
```

**Examples:**

### Simple Draft

```typescript
export const WelcomeScreenDraftSchema = WelcomeScreenBaseSchema.partial();
```

### Polymorphic Draft

```typescript
export const AssistantLogoDraftSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleSchema,
  AssistantLogoInitialsSchema,
  AssistantLogoImageSchema,
  AssistantLogoNoneSchema,
]);
```

## Release Schemas

**Definition:** Strict validation for production/published data.

**Purpose:** Enforce all business rules and invariants before data goes live.

**Rules:**
- ✅ Built from base schemas
- ✅ Add `.refine()` or `.superRefine()` for complex validation
- ✅ Use `.extend()` to add stricter requirements (e.g., make optional fields required)
- ✅ Can use `z.discriminatedUnion()` if needed
- ✅ Add `.default()` values where appropriate

**Examples:**

### Simple Release (with refinement)

```typescript
export const WelcomeScreenReleaseSchema = WelcomeScreenBaseSchema.superRefine((value, ctx) => {
  if (value.layout === 'full' && value.image) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['image'],
      message: 'image is not supported for full layout',
    });
  }
});
```

### Polymorphic Release (with stricter requirements)

```typescript
export const AssistantLogoReleaseSchema = z.discriminatedUnion('type', [
  AssistantLogoSparkleSchema,
  AssistantLogoInitialsSchema,
  // Make imageStorageId required for release
  AssistantLogoImageSchema.extend({
    imageStorageId: zid('_storage')
  }),
  AssistantLogoNoneSchema,
]);
```

## Type Exports

**Always derive types from schemas** to maintain DRY principles:

```typescript
// ✅ Good - derived from schema
export type WelcomeScreenConfig = z.infer<typeof WelcomeScreenReleaseSchema>;

// ✅ Good - derived from nested type
export type AssistantLogoType = z.infer<typeof AssistantLogoBaseSchema>['type'];

// ❌ Bad - separate schema for same type
export const AssistantLogoTypeSchema = z.enum(['sparkle', 'initials', 'image', 'none']);
```

## Migration Strategy

When refactoring existing schemas:

1. **Start small** - Migrate one schema at a time
2. **Start simple** - Begin with non-polymorphic types (WelcomeScreen, Theme)
3. **Verify each step** - Run `pnpm -w check-fix` after each migration
4. **Update consumers** - Change references from old schema to new Draft/Release schemas
5. **Remove old schema** - Only after all consumers are updated

## Common Patterns

### Pattern 1: Simple Object

```typescript
// Base
const ThingBaseSchema = z.object({
  name: z.string().max(100),
  enabled: z.boolean(),
});

// Draft
export const ThingDraftSchema = ThingBaseSchema.partial();

// Release
export const ThingReleaseSchema = ThingBaseSchema;
```

### Pattern 2: Object with Refinement

```typescript
// Base
const ThingBaseSchema = z.object({
  min: z.number(),
  max: z.number(),
});

// Draft
export const ThingDraftSchema = ThingBaseSchema.partial();

// Release
export const ThingReleaseSchema = ThingBaseSchema.superRefine((val, ctx) => {
  if (val.max < val.min) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['max'],
      message: 'max must be >= min',
    });
  }
});
```

### Pattern 3: Discriminated Union (No Partial Fields Needed)

When variant-specific fields already have `.optional()` or `.default()` in the base schemas:

```typescript
// Base - separate schemas for each variant
const ThingASchema = z.object({
  type: z.literal('a'),
  valueA: z.string().optional() // Already optional
});
const ThingBSchema = z.object({
  type: z.literal('b'),
  valueB: z.number().default(0) // Has default
});

// Draft - can use base schemas directly
export const ThingDraftSchema = z.discriminatedUnion('type', [
  ThingASchema,
  ThingBSchema,
]);

// Release - with stricter requirements
export const ThingReleaseSchema = z.discriminatedUnion('type', [
  ThingASchema.extend({ valueA: z.string() }), // Remove .optional()
  ThingBSchema,
]);
```

### Pattern 4: Discriminated Union with Partial Fields

When variant-specific fields need to be optional in Draft but required in Release:

**Problem:** You can't call `.partial()` on a discriminated union, and calling `.partial()` on the variants makes the `type` field optional (breaking the discriminator).

**Solution:** Use the `omit → partial → extend` pattern:

```typescript
// Base - separate schemas for each variant with required fields
const ThingASchema = z.object({
  type: z.literal('a'),
  valueA: z.string().min(1) // Required in base
});
const ThingBSchema = z.object({
  type: z.literal('b'),
  valueB: z.number() // Required in base
});

// Draft - make variant fields optional while preserving discriminator
export const ThingDraftSchema = z.discriminatedUnion('type', [
  ThingASchema
    .omit({ type: true })      // Remove discriminator
    .partial()                  // Make remaining fields optional
    .extend({ type: z.literal('a') }), // Add discriminator back
  ThingBSchema
    .omit({ type: true })
    .partial()
    .extend({ type: z.literal('b') }),
]);

// Release - use base schemas as-is
export const ThingReleaseSchema = z.discriminatedUnion('type', [
  ThingASchema,
  ThingBSchema,
]);
```

**Why this works:**
1. `omit({ type: true })` - Removes the discriminator field temporarily
2. `.partial()` - Makes all remaining fields optional (valueA, valueB)
3. `.extend({ type: z.literal('a') })` - Re-adds the discriminator as required
4. Result: `type` stays required, other fields become optional

**When to use Pattern 4 vs Pattern 3:**
- **Use Pattern 3** if variant fields already have `.optional()` or `.default()` in base schemas
- **Use Pattern 4** if variant fields are required in base and need to become optional in Draft
- Example: If `initials` should be required for Release but optional for Draft (no default), use Pattern 4

## Anti-Patterns

### ❌ Repeating Field Definitions

```typescript
// BAD - fields defined twice
const DraftSchema = z.object({
  title: z.string().optional(),
});

const ReleaseSchema = z.object({
  title: z.string(),
});
```

### ❌ Using deepPartial()

```typescript
// BAD - deprecated API
const DraftSchema = BaseSchema.deepPartial();

// GOOD - use partial() or manually mark nested fields
const DraftSchema = BaseSchema.partial();
```

### ❌ Creating Separate Type Schemas

```typescript
// BAD - drift risk
const TypeSchema = z.enum(['a', 'b', 'c']);
const ThingSchema = z.object({
  type: z.enum(['a', 'b', 'c']),
});

// GOOD - derive from schema
const ThingSchema = z.object({
  type: z.enum(['a', 'b', 'c']),
});
export type ThingType = z.infer<typeof ThingSchema>['type'];
```

### ❌ Base Schema with Effects

```typescript
// BAD - base has .default() and .superRefine()
const BaseSchema = z.object({
  enabled: z.boolean().default(true),
}).superRefine(...);

// GOOD - pure base
const BaseSchema = z.object({
  enabled: z.boolean(),
});
```

## File Organization

Schemas should be organized in this order:

1. **Imports** - External dependencies and internal imports
2. **Base Schemas** - Pure `z.object()` definitions
3. **Draft Schemas** - Loose validation
4. **Release Schemas** - Strict validation
5. **Type Exports** - Derived types
6. **Re-exports** - From helper files

Example section structure:

```typescript
// ============================================================================
// THING - Configuration for X feature
// ============================================================================

// ----------------------------------------------------------------------------
// Base schemas
// ----------------------------------------------------------------------------

const ThingBaseSchema = z.object({...});

// ----------------------------------------------------------------------------
// Draft schema
// ----------------------------------------------------------------------------

export const ThingDraftSchema = ThingBaseSchema.partial();

// ----------------------------------------------------------------------------
// Release schema
// ----------------------------------------------------------------------------

export const ThingReleaseSchema = ThingBaseSchema.superRefine(...);

// ----------------------------------------------------------------------------
// Type exports
// ----------------------------------------------------------------------------

export type Thing = z.infer<typeof ThingReleaseSchema>;
```

## Summary

- **Base = Pure `z.object()`** - Single source of truth, no effects
- **Draft = `.partial()`** - Loose validation for WIP
- **Release = Base + refinements** - Strict validation for production
- **Never duplicate** - Use `.partial()`, `.extend()`, `.superRefine()` to build on base
- **Never use `.deepPartial()`** - Manually mark partials instead
- **Types derived from schemas** - Use `z.infer<>` to maintain DRY
