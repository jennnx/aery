/**
 * Convert JSONPath error to human-readable message
 *
 * Transforms validator output like:
 * - "$.Q[0].prompt: Required" → "Question 1: Prompt is required"
 * - "$.Q[2].options[0].label: String must contain at least 1 character(s)" → "Question 3, Option 1: Label must contain at least 1 character"
 * - "$.results.outputInstructions: Required" → "Results: OutputInstructions is required"
 * - "$.C.theme.primaryColor: Invalid hex color" → "Theme: Invalid primary color"
 *
 * @param error - JSONPath-formatted error string from validator
 * @returns Human-readable error message
 */
export function formatValidationError(error: string): string {
  const [pathStr, ...messageParts] = error.split(': ');
  const message = messageParts.join(': ') || 'Invalid value';

  // Parse the JSONPath
  const path = pathStr?.replace(/^\$\.?/, '') || '';

  // Root-level errors
  if (!path || path === '$') {
    return message;
  }

  // Questions array itself: $.Q
  if (path === 'Q') {
    return `Questions: ${message}`;
  }

  // Question array errors: $.Q[N]...
  const questionMatch = path.match(/^Q\[(\d+)\](\.(.+))?$/);
  if (questionMatch) {
    const questionIndex = Number.parseInt(questionMatch[1] ?? '0', 10);
    const questionNumber = questionIndex + 1;
    const subPath = questionMatch[3];

    if (!subPath) {
      return `Question ${questionNumber}: ${message}`;
    }

    // Handle nested paths within question
    // e.g., Q[0].options[1].label
    const optionMatch = subPath.match(/^options\[(\d+)\]\.?(.+)?$/);
    if (optionMatch) {
      const optionIndex = Number.parseInt(optionMatch[1] ?? '0', 10);
      const optionNumber = optionIndex + 1;
      const field = optionMatch[2] || '';
      const fieldName = field ? ` - ${capitalizeFirst(field)}` : '';
      return `Question ${questionNumber}, Option ${optionNumber}${fieldName}: ${message}`;
    }

    // Other question fields
    const fieldName = capitalizeFirst(subPath);
    return `Question ${questionNumber} - ${fieldName}: ${message}`;
  }

  // Results errors: $.results...
  if (path.startsWith('results')) {
    const field = path.replace(/^results\.?/, '');
    const fieldName = field ? ` - ${capitalizeFirst(field)}` : '';
    return `Results${fieldName}: ${message}`;
  }

  // Config errors: $.C...
  if (path.startsWith('C.')) {
    const field = path.replace(/^C\./, '');
    const parts = field.split('.');

    // Theme-specific
    if (parts[0] === 'theme' && parts[1]) {
      const themeProp = camelToWords(parts[1]);
      return `Theme - ${themeProp}: ${message}`;
    }

    // Welcome screen
    if (parts[0] === 'welcome' && parts[1]) {
      const welcomeProp = camelToWords(parts[1]);
      return `Welcome Screen - ${welcomeProp}: ${message}`;
    }

    // Assistant logo
    if (parts[0] === 'assistantLogo') {
      return `Assistant Logo: ${message}`;
    }

    // Generic config field
    const fieldName = camelToWords(field);
    return `Config - ${fieldName}: ${message}`;
  }

  // Fallback: use path as-is
  return `${pathStr}: ${message}`;
}

/**
 * Capitalize first letter of string
 */
function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Convert camelCase to words
 * e.g., "primaryColor" → "Primary Color"
 */
function camelToWords(str: string): string {
  const result = str.replace(/([A-Z])/g, ' $1');
  return result.charAt(0).toUpperCase() + result.slice(1);
}
