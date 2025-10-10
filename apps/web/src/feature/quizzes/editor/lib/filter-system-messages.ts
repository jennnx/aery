/**
 * Delimiter tokens for system messages embedded in user messages.
 * These match the delimiters defined in packages/backend/convex/quizzes/editor/lib.ts
 */
export const SYSTEM_MESSAGE_START = '<<<SYSTEM_UPDATE>>>';
export const SYSTEM_MESSAGE_END = '<<</SYSTEM_UPDATE>>>';

/**
 * Filter out embedded system messages from a message string.
 * System messages are wrapped in special delimiters and sent to the LLM,
 * but should be hidden from the user in the UI.
 *
 * @param message - The message text that may contain embedded system messages
 * @returns The message text with system messages removed
 *
 * @example
 * ```ts
 * const message = "Hello\n\n<<<SYSTEM_UPDATE>>>\nContext updated\n<<</SYSTEM_UPDATE>>>";
 * const filtered = filterSystemMessages(message);
 * // Returns: "Hello"
 * ```
 */
export function filterSystemMessages(message: string): string {
  // Create a regex to match system messages with their delimiters
  // Use [\s\S] instead of . to match across newlines
  const systemMessageRegex = new RegExp(
    `${escapeRegex(SYSTEM_MESSAGE_START)}[\\s\\S]*?${escapeRegex(SYSTEM_MESSAGE_END)}`,
    'g'
  );

  // Remove all system message blocks
  let filtered = message.replace(systemMessageRegex, '');

  // Clean up extra whitespace left after removal
  // Replace multiple consecutive newlines with at most 2 newlines
  filtered = filtered.replace(/\n{3,}/g, '\n\n');

  // Trim leading/trailing whitespace
  filtered = filtered.trim();

  return filtered;
}

/**
 * Check if a message contains any embedded system messages.
 *
 * @param message - The message text to check
 * @returns True if the message contains system messages, false otherwise
 */
export function hasSystemMessages(message: string): boolean {
  return message.includes(SYSTEM_MESSAGE_START) && message.includes(SYSTEM_MESSAGE_END);
}

/**
 * Escape special regex characters in a string.
 *
 * @param str - The string to escape
 * @returns The escaped string safe for use in a RegExp
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
