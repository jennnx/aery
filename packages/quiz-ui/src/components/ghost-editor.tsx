import { cn } from '@aery/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo } from 'react';

interface GhostEditorProps {
  /** The streaming MDX text to display */
  text: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Simple syntax highlighter for MDX content to give it a "code" feel.
 */
function HighlightedLine({ text }: { text: string }) {
  if (!text) return <span>{'\u00A0'}</span>;

  // Headings: Bold foreground
  const headingMatch = text.match(/^(#{1,6})(\s+)(.*)$/);
  if (headingMatch) {
    return (
      <span>
        <span className="text-foreground font-bold">{headingMatch[1]}</span>
        {headingMatch[2]}
        <span className="text-foreground font-bold">{headingMatch[3]}</span>
      </span>
    );
  }

  // Blockquotes: Muted
  if (text.trim().startsWith('>')) {
    return <span className="text-muted-foreground italic">{text}</span>;
  }

  // JSX/HTML Tags: Muted/Subtle
  if (/^\s*<\/?[A-Z]/.test(text)) {
    return <span className="text-muted-foreground/80">{text}</span>;
  }

  // Lists: Muted bullets
  const listMatch = text.match(/^(\s*)([-*+]|\d+\.)(\s+)(.*)$/);
  if (listMatch) {
    return (
      <span>
        {listMatch[1]}
        <span className="text-muted-foreground font-medium">{listMatch[2]}</span>
        {listMatch[3]}
        {processInline(listMatch[4] || '')}
      </span>
    );
  }

  return processInline(text);
}

function processInline(text: string) {
  // Process inline code `code` and **bold**
  // Split by backticks or bold markers
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        // Use index + content hash for stable key (parts derived from static text, order is stable)
        const key = `${i}-${part.slice(0, 8)}`;
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <span
              key={key}
              className="text-muted-foreground/80 font-mono text-[0.9em] bg-muted/30 rounded px-0.5"
            >
              {part}
            </span>
          );
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <span key={key} className="font-bold text-foreground">
              {part}
            </span>
          );
        }
        return <span key={key}>{part}</span>;
      })}
    </>
  );
}

export function GhostEditor({ text, className }: GhostEditorProps) {
  // Split text into lines
  const lines = useMemo(() => text.split('\n'), [text]);
  const totalLines = lines.length;

  // Configuration
  const VISIBLE_COUNT = 9; // Odd number for center alignment
  const ACTIVE_SLOT = 5; // Position the cursor slightly lower (0-based index)

  const slots = Array.from({ length: VISIBLE_COUNT }, (_, i) => i);

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-xl border border-foreground/5 bg-background/50 shadow-xl backdrop-blur-sm',
        className
      )}
    >
      {/* Editor Header */}
      <div className="flex items-center gap-4 border-b border-foreground/5 bg-foreground/[0.02] px-4 py-3">
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-500/20" />
          <div className="h-3 w-3 rounded-full bg-yellow-500/20" />
          <div className="h-3 w-3 rounded-full bg-green-500/20" />
        </div>
        <div className="flex items-center gap-2 rounded-md bg-foreground/5 px-3 py-1 text-xs text-foreground/50 font-mono">
          <span>result.mdx</span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-foreground/40">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          Generating result...
        </div>
      </div>

      <div
        className="relative flex flex-col items-center justify-center py-4 select-none h-[400px] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)',
        }}
      >
        <div className="w-full max-w-3xl px-4 flex flex-col">
          <AnimatePresence mode="popLayout" initial={false}>
            {slots.map(slotIndex => {
              const textIndex = totalLines - 1 - ACTIVE_SLOT + slotIndex;
              const line = lines[textIndex]; // content or undefined

              // Key must be stable for the LINE CONTENT (the textIndex).
              const key = textIndex;

              const distanceFromFocus = Math.abs(slotIndex - ACTIVE_SLOT);

              // Visual styles based on visual position (slotIndex)
              const opacity = Math.max(0.05, 1 - (distanceFromFocus / ACTIVE_SLOT) ** 1.5 * 0.95);
              const blur = (distanceFromFocus / ACTIVE_SLOT) ** 2 * 5;
              const scale = 1 - (distanceFromFocus / ACTIVE_SLOT) ** 2 * 0.1;

              const isFocus = slotIndex === ACTIVE_SLOT;

              const isPast = textIndex < 0; // Don't render lines before the start of text
              if (isPast && line === undefined) return null;

              return (
                <motion.div
                  key={key}
                  layout
                  initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
                  animate={{
                    opacity,
                    y: 0,
                    filter: `blur(${blur}px)`,
                    scale,
                    zIndex: VISIBLE_COUNT - distanceFromFocus,
                  }}
                  exit={{ opacity: 0, y: -20, filter: 'blur(8px)' }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 30,
                    mass: 1,
                  }}
                  className={cn(
                    'w-full font-mono text-sm sm:text-base leading-6 text-foreground/90 whitespace-pre-wrap break-words text-left pl-2 min-h-[1.5em]', // Min height to prevent collapse
                    isFocus && 'font-medium text-foreground'
                  )}
                >
                  {line !== undefined ? (
                    <>
                      <HighlightedLine text={line} />
                      {isFocus && textIndex === totalLines - 1 && (
                        <motion.span
                          animate={{ opacity: [1, 0] }}
                          transition={{ repeat: Infinity, duration: 0.8 }}
                          className="inline-block w-2 h-4 bg-primary ml-1 align-middle translate-y-[-2px]"
                        />
                      )}
                    </>
                  ) : (
                    '\u00A0'
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer status */}
      <div className="flex items-center justify-between border-t border-foreground/5 bg-foreground/[0.02] px-4 py-2 text-[10px] text-foreground/40 font-mono">
        <div>Markdown</div>
        <div>UTF-8</div>
      </div>
    </div>
  );
}
