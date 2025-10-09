#!/bin/bash
# Script to fix common JSX attribute issues in TSX files

# Find all .tsx files in apps/web and replace class= with className=
# We need to be careful to only replace in JSX context (within < >)

echo "Fixing 'class=' → 'className=' in apps/web TSX files..."
find apps/web/src -name "*.tsx" -type f -exec sed -i '' 's/ class=/ className=/g' {} +

echo "Fixing 'for=' → 'htmlFor=' in apps/web TSX files..."
find apps/web/src -name "*.tsx" -type f -exec sed -i '' 's/ for=/ htmlFor=/g' {} +

echo "Done! Run 'pnpm -w types' to verify."
