export type FormattedWebsite = { href: string; label: string };

export function formatWebsite(
  websiteUrl: string | undefined
): FormattedWebsite | null {
  if (!websiteUrl) return null;
  const trimmed = websiteUrl.trim();
  if (!trimmed) return null;

  const ensureProtocol = (url: string) =>
    /^https?:\/\//i.test(url) ? url : `https://${url}`;

  try {
    const withProtocol = ensureProtocol(trimmed);
    const parsed = new URL(withProtocol);
    return {
      href: parsed.href,
      label: parsed.hostname,
    };
  } catch {
    return {
      href: ensureProtocol(trimmed),
      label: trimmed,
    };
  }
}
