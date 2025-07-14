#!/bin/bash
# This script concatenates all prisma models into a single file for easy reference.

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"

# Define the output file path relative to the script directory
OUTPUT_FILE="$SCRIPT_DIR/current.prisma.txt"
MODELS_DIR="$SCRIPT_DIR/models"

# Create or clear the output file and add the header
{
  echo "// Date: $(date +'%Y-%m-%d')"
  echo "// Purpose: Combined Prisma models and enums for LLM reference."
  echo "// Note: If this date is off by more than 1-2 days or something seems wrong, please ask to regenerate."
  echo ""
} > "$OUTPUT_FILE"

# Find all .prisma files in the models directory and append them to the output file
for f in "$MODELS_DIR"/*.prisma; do
  if [ -f "$f" ]; then
    cat "$f" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE" # Add a newline for separation
  fi
done

echo "✅ Successfully generated '$OUTPUT_FILE'" 