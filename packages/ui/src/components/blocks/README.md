# Custom Block Components

The `blocks` directory contains custom MDX components used to render dynamic, interactive content in Results pages.

## Architecture

Each block is a React component paired with a **Zod schema** that defines its props. LLMs generate results as MDX strings (JSX in Markdown), which are compiled server-side via `@mdx-js/mdx` and rendered client-side via `react/jsx-runtime`. Zod schemas validate props at runtime for LLM-generated content.

## Runtime Compilation Flow

1. **LLM Generation:** LLM returns entire result as MDX string
2. **Server Compilation:** `@mdx-js/mdx` compiles MDX string to function
3. **Client Rendering:** `react/jsx-runtime` executes function and renders

**Note:** There are NO `.mdx` files in the codebase. All MDX is generated at runtime as strings.

## Creating a New Block

1. **Create a component file** (`[blockName].tsx`) that exports:
   - A Zod schema defining the props
   - A React component satisfying `BlockModule<YourSchema>`
     - Components should accept `z.input<typeof YourSchema>` as their prop type. This ensures
       callers can omit fields that have schema defaults (e.g., `z.string().default('...')`).

2. **Register the block** in `registry.ts`:
   ```typescript
   import { YourBlockModule } from './your-block';

   export const registry = {
     [YourBlockModule.name]: YourBlockModule,
     // ... other blocks
   } as const;
   ```

3. Done! The block is now available for LLM generation.

## MDX Syntax for LLM Output

LLMs generate blocks using MDX syntax (JSX components in Markdown strings):

**Example MDX string returned by LLM:**
```mdx
<Highlight variant="warning" title="Watch out!" badge="Heads up">
This is important information.
</Highlight>
```

**Syntax rules for LLM output:**
- String props: `title="Hello"`
- Number props: `value={72}` (requires curly braces)
- Boolean props: `open={false}` (requires curly braces)
- Component names: PascalCase (e.g., `ProductPick`, `ScoreGroup`)
- Children: Rich text, markdown, or nested components

## Type Safety with Zod Schemas

Each block's props are validated against a **Zod schema** at runtime when LLM-generated MDX is compiled:

```typescript
export const CalloutProps = z.object({
  type: z.enum(['warning', 'info', 'success', 'danger']),
  title: z.string(),
});
```

Invalid props will cause runtime errors. The LLM must generate syntactically valid MDX with correct prop types.

**Critical:** Since MDX is runtime-generated (not compile-time), TypeScript cannot validate props. Zod provides the only safety layer.

## Registry Pattern

All blocks must be explicitly registered in `registry.ts`. The registry is type-safe and enables:
- Centralized control over available blocks
- Compile-time validation
- Automatic prop extraction for tooling

New blocks won't render until added to the registry.
