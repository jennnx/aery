#!/bin/bash

# Fix for zod-prisma-types bug where Prisma.NullTypes.* should be typeof Prisma.NullTypes.*
# This script is portable between macOS and Linux

FILE="src/generated/prisma/zod/index.ts"

# Check if file exists
if [ ! -f "$FILE" ]; then
    echo "Error: $FILE not found. Please run 'pnpm db:generate' first."
    exit 1
fi

# Detect OS and use appropriate sed syntax
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' 's/Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
else
    # Linux (including GitHub Actions)
    sed -i 's/Prisma\.NullTypes\./typeof Prisma.NullTypes./g' "$FILE"
fi

echo "Fixed NullableJsonInput types in $FILE"