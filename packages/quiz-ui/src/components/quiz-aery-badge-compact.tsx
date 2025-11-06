import { AERY_LOGO_SRC } from '../assets/aery-logo';

export interface QuizAeryBadgeCompactProps {
  className?: string;
}

/**
 * QuizAeryBadgeCompact - Minimal "Made with Aery" badge for header placement
 *
 * Compact version designed for mobile headers alongside business logos.
 * Use the regular QuizAeryBadge for footer placement.
 *
 * Usage:
 * ```tsx
 * <QuizHeader>
 *   <BusinessLogo />
 *   <QuizAeryBadgeCompact />
 * </QuizHeader>
 * ```
 */
export function QuizAeryBadgeCompact(_props: QuizAeryBadgeCompactProps) {
  return (
    <a
      href="https://tryaery.com"
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-[10px] text-foreground/40 transition-colors hover:text-foreground/60"
    >
      <span>Made with Aery</span>
      <img src={AERY_LOGO_SRC} alt="Aery logo" className="h-3 w-3 opacity-60" loading="lazy" />
    </a>
  );
}
