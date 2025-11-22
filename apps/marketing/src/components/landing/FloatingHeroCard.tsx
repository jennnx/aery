import { type HTMLMotionProps, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface FloatingHeroCardProps extends HTMLMotionProps<'div'> {
  icon: ReactNode;
  title: string;
  subtitle: string | ReactNode;
  extra?: ReactNode;
}

export function FloatingHeroCard({
  className,
  icon,
  title,
  subtitle,
  extra,
  ...props
}: FloatingHeroCardProps) {
  return (
    <motion.div
      className={cn(
        'absolute z-30 hidden md:flex items-center gap-4 p-3 pr-5 bg-white/90 backdrop-blur-md border border-slate-200/60 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:scale-105 transition-transform duration-300',
        className
      )}
      {...props}
    >
      <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-white shadow-sm border border-slate-100 text-primary">
        {icon}
      </div>
      <div className="flex flex-col text-left">
        <span className="text-sm font-bold text-slate-900 leading-tight">{title}</span>
        <span className="text-[10px] font-medium text-slate-500">{subtitle}</span>
      </div>
      {extra && <div className="ml-2">{extra}</div>}
    </motion.div>
  );
}
