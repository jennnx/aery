import { Badge } from '@aery/ui/components/badge';
import { motion } from '@aery/ui/lib/motion';
import { Sparkles } from 'lucide-react';

type WelcomeConfig = {
  enabled: boolean;
  layout: 'split' | 'full';
  title?: string | null;
};

type WelcomeItemProps = {
  isCollapsed: boolean;
  isBuild: boolean;
  selected: boolean;
  welcomeConfig: WelcomeConfig;
  onSelectWelcome: () => void;
  onJumpToWelcome: () => void;
};

export default function WelcomeItem({
  isCollapsed,
  isBuild,
  selected,
  welcomeConfig,
  onSelectWelcome,
  onJumpToWelcome,
}: WelcomeItemProps) {
  const textMuted = welcomeConfig.enabled ? 'text-gray-700' : 'text-gray-500';

  if (isCollapsed) {
    return (
      <motion.div
        className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
          selected
            ? 'border-blue-200 bg-blue-50'
            : 'border-gray-200 bg-white hover:bg-gray-50'
        } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
        role="button"
        tabIndex={0}
        aria-current={selected ? 'true' : undefined}
        title={welcomeConfig.enabled ? 'Welcome' : 'Welcome (disabled)'}
        onClick={() => {
          if (!isBuild) {
            onJumpToWelcome();
          } else {
            onSelectWelcome();
          }
        }}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!isBuild) {
              onJumpToWelcome();
            } else {
              onSelectWelcome();
            }
          }
        }}
        layout
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
      >
        <Sparkles className="h-4 w-4 text-indigo-500" />
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`group relative mb-2 flex items-center gap-3 rounded-lg border border-transparent p-3 transition-colors duration-200 ease-out ${
        welcomeConfig.enabled ? 'bg-white hover:bg-gray-50' : 'bg-gray-50/80'
      } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
      role="button"
      tabIndex={0}
      aria-current={selected ? 'true' : undefined}
      onClick={() => {
        if (!isBuild) {
          onJumpToWelcome();
        } else {
          onSelectWelcome();
        }
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!isBuild) {
            onJumpToWelcome();
          } else {
            onSelectWelcome();
          }
        }
      }}
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
    >
      {selected ? (
        <motion.div
          layoutId="question-selected-highlight"
          className={`pointer-events-none absolute inset-0 z-0 rounded-lg border ${
            welcomeConfig.enabled
              ? 'border-blue-200 bg-blue-50'
              : 'border-gray-200 bg-gray-50/80'
          }`}
          transition={{
            type: 'spring',
            stiffness: 500,
            damping: 40,
            mass: 0.6,
          }}
        />
      ) : null}
      <Sparkles className="relative z-10 h-4 w-4 text-indigo-500" />
      <div className="relative z-10 min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Welcome</span>
          <Badge variant="outline" className="text-xs">
            {welcomeConfig.layout === 'split' ? 'Half page' : 'Full page'}
          </Badge>
          {!welcomeConfig.enabled ? (
            <Badge variant="secondary" className="text-xs">
              Disabled
            </Badge>
          ) : null}
        </div>
        <p className={`truncate text-sm ${textMuted}`}>
          {welcomeConfig.enabled
            ? welcomeConfig.title?.trim() || 'Add a title to welcome visitors'
            : 'Respondents start on Question 1'}
        </p>
      </div>
    </motion.div>
  );
}
