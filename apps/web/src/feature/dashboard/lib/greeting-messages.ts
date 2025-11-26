/**
 * Time-based greeting messages for the dashboard.
 * Returns a personalized greeting based on the user's local time.
 */

type TimeOfDay = 'morning' | 'afternoon' | 'evening';

const MORNING_MESSAGES = [
  'Good morning',
  'Rise and shine',
  'Morning',
  'Top of the morning',
  'Fresh start today',
  'Ready to conquer the day',
  'New day, new leads',
] as const;

const AFTERNOON_MESSAGES = [
  'Good afternoon',
  'Hope your day is going well',
  'Afternoon',
  'Keep up the momentum',
  'Making progress',
  'Productive day so far',
  'Halfway there',
] as const;

const EVENING_MESSAGES = [
  'Good evening',
  'Winding down',
  'Evening',
  'Nice work today',
  'End of day check-in',
  'Time to review the day',
  'Almost done for today',
] as const;

function getTimeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

function getMessageForTime(timeOfDay: TimeOfDay, seed: number): string {
  const messages =
    timeOfDay === 'morning'
      ? MORNING_MESSAGES
      : timeOfDay === 'afternoon'
        ? AFTERNOON_MESSAGES
        : EVENING_MESSAGES;

  // Use the day of year as seed for consistent message throughout the day
  const index = seed % messages.length;
  return messages[index] ?? messages[0];
}

export function getGreeting(firstName: string | null | undefined): string {
  const now = new Date();
  const hour = now.getHours();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );

  const timeOfDay = getTimeOfDay(hour);
  const baseMessage = getMessageForTime(timeOfDay, dayOfYear);

  if (firstName) {
    return `${baseMessage}, ${firstName}`;
  }

  return baseMessage;
}
