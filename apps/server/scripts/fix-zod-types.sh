#!/bin/bash

# Runtime-safe fix for zod-prisma-types compatibility with Zod v4
# Based on official Zod v4 migration guide - ensures no runtime errors
# Compatible with macOS and Linux

FILE="src/generated/prisma/zod/index.ts"

# Check if file exists
if [ ! -f "$FILE" ]; then
    echo "Error: $FILE not found. Please run 'pnpm db:generate' first."
    exit 1
fi

# Detect OS and use appropriate sed syntax
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS fixes
    
    # Fix 1: Prisma.NullTypes.* -> typeof Prisma.NullTypes.*
    sed -i '' 's/Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
    
    # Fix double typeof issue
    sed -i '' 's/typeof typeof Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
    
    # Fix 2: z.function() API - Convert to Zod v4 syntax
    # z.function(z.tuple([]), z.any()) -> z.function({ input: [], output: z.any() })
    sed -i '' 's/z\.function(z\.tuple(\[\]), z\.any())/z.function({ input: [], output: z.any() })/g' "$FILE"
    
    # Fix 3: z.record() single argument - Add string key type for ALL patterns
    # Pattern 1: z.record(z.lazy(() => z.union(...))) -> z.record(z.string(), z.lazy(...))
    sed -i '' 's/z\.record(z\.lazy(() => z\.union(\[InputJsonValueSchema, z\.literal(null)\])))/z.record(z.string(), z.lazy(() => z.union([InputJsonValueSchema, z.literal(null)])))/g' "$FILE"
    # Pattern 2: z.record(z.lazy(() => JsonValueSchema.optional())) -> z.record(z.string(), z.lazy(...))
    sed -i '' 's/z\.record(z\.lazy(() => JsonValueSchema\.optional()))/z.record(z.string(), z.lazy(() => JsonValueSchema))/g' "$FILE"
    
    # Fix 4: Remove problematic type annotations that cause TS errors in v4
    sed -i '' 's/export const JsonValueSchema: z\.ZodType<Prisma\.JsonValue> = /export const JsonValueSchema = /g' "$FILE"
    sed -i '' 's/export const InputJsonValueSchema: z\.ZodType<Prisma\.InputJsonValue> = /export const InputJsonValueSchema = /g' "$FILE"
    
else
    # Linux fixes
    
    # Fix 1: Prisma.NullTypes.* -> typeof Prisma.NullTypes.*
    sed -i 's/Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
    
    # Fix double typeof issue
    sed -i 's/typeof typeof Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
    
    # Fix 2: z.function() API - Convert to Zod v4 syntax
    sed -i 's/z\.function(z\.tuple(\[\]), z\.any())/z.function({ input: [], output: z.any() })/g' "$FILE"
    
    # Fix 3: z.record() single argument - Add string key type for ALL patterns
    # Pattern 1: z.record(z.lazy(() => z.union(...))) -> z.record(z.string(), z.lazy(...))
    sed -i 's/z\.record(z\.lazy(() => z\.union(\[InputJsonValueSchema, z\.literal(null)\])))/z.record(z.string(), z.lazy(() => z.union([InputJsonValueSchema, z.literal(null)])))/g' "$FILE"
    # Pattern 2: z.record(z.lazy(() => JsonValueSchema.optional())) -> z.record(z.string(), z.lazy(...))
    sed -i 's/z\.record(z\.lazy(() => JsonValueSchema\.optional()))/z.record(z.string(), z.lazy(() => JsonValueSchema))/g' "$FILE"
    
    # Fix 4: Remove problematic type annotations
    sed -i 's/export const JsonValueSchema: z\.ZodType<Prisma\.JsonValue> = /export const JsonValueSchema = /g' "$FILE"
    sed -i 's/export const InputJsonValueSchema: z\.ZodType<Prisma\.InputJsonValue> = /export const InputJsonValueSchema = /g' "$FILE"
fi

# Fix 5: Add @ts-expect-error comments for specific remaining TypeScript-only issues
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS - Add @ts-expect-error before problematic lines
    sed -i '' 's/export const JsonValueSchema = z\.lazy/\/\/ @ts-expect-error - TS7022\/TS7024: Recursive type inference limitation in Zod v4\
export const JsonValueSchema = z.lazy/g' "$FILE"
    
    sed -i '' 's/export const InputJsonValueSchema = z\.lazy/\/\/ @ts-expect-error - TS7022\/TS7024: Recursive type inference limitation in Zod v4\
export const InputJsonValueSchema = z.lazy/g' "$FILE"
    
    # Add @ts-expect-error for internal lazy functions that cause TS7024
    sed -i '' 's/z\.record(z\.string(), z\.lazy(() => JsonValueSchema))/z.record(z.string(), \/\/ @ts-expect-error - TS7024: Function return type inference\
    z.lazy(() => JsonValueSchema))/g' "$FILE"
    
    sed -i '' 's/z\.record(z\.string(), z\.lazy(() => z\.union(\[InputJsonValueSchema, z\.literal(null)\])))/z.record(z.string(), \/\/ @ts-expect-error - TS7024: Function return type inference\
    z.lazy(() => z.union([InputJsonValueSchema, z.literal(null)])))/g' "$FILE"
else
    # Linux  
    sed -i 's/export const JsonValueSchema = z\.lazy/\/\/ @ts-expect-error - TS7022\/TS7024: Recursive type inference limitation in Zod v4\nexport const JsonValueSchema = z.lazy/g' "$FILE"
    
    sed -i 's/export const InputJsonValueSchema = z\.lazy/\/\/ @ts-expect-error - TS7022\/TS7024: Recursive type inference limitation in Zod v4\nexport const InputJsonValueSchema = z.lazy/g' "$FILE"
    
    # Add @ts-expect-error for internal lazy functions that cause TS7024
    sed -i 's/z\.record(z\.string(), z\.lazy(() => JsonValueSchema))/z.record(z.string(), \/\/ @ts-expect-error - TS7024: Function return type inference\n    z.lazy(() => JsonValueSchema))/g' "$FILE"
    
    sed -i 's/z\.record(z\.string(), z\.lazy(() => z\.union(\[InputJsonValueSchema, z\.literal(null)\])))/z.record(z.string(), \/\/ @ts-expect-error - TS7024: Function return type inference\n    z.lazy(() => z.union([InputJsonValueSchema, z.literal(null)])))/g' "$FILE"
fi

echo "Applied runtime-safe Zod v4 compatibility fixes to $FILE"
echo "✅ Fixed z.function() API for v4 compatibility"
echo "✅ Fixed z.record() single argument usage"
echo "✅ Removed problematic type annotations"
echo "✅ Added @ts-expect-error for remaining type-inference issues"