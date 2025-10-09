export function getInitials(name: string): string {
  const trimmedName = name.trim();
  if (!trimmedName) return '?';

  const words = trimmedName.split(/\s+/);
  if (words.length === 1) {
    const word = words[0];
    if (!word) return '?';
    return word.length >= 2 ? word.slice(0, 2).toUpperCase() : word.toUpperCase();
  }

  const firstInitial = words[0]?.[0];
  const secondInitial = words[1]?.[0];

  if (!firstInitial || !secondInitial) return '?';

  return (firstInitial + secondInitial).toUpperCase();
}
