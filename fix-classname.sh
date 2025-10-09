#!/bin/bash

# Fix class= to className= in all TSX/JSX files
# Excludes node_modules, dist, build, and .next directories

echo "Finding and fixing class= to className= in TSX/JSX files..."

# Use sd (sed alternative) to replace class= with className=
# Pattern: match space/newline/tab + class=
fd -e tsx -e jsx \
  --exclude node_modules \
  --exclude dist \
  --exclude build \
  --exclude .next \
  --exec sd '\s(class=)' ' className=' {}

echo "Done! Fixed all occurrences."

# Show summary
echo ""
echo "Verification:"
rg '\sclass=' -g '*.tsx' -g '*.jsx' -g '!node_modules' -g '!dist' -g '!.next' -g '!build' --count 2>/dev/null | wc -l | xargs echo "Files still with class=:"
