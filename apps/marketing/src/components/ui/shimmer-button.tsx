import React, {
  type CSSProperties,
  type ComponentPropsWithoutRef,
} from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@aery/ui/lib/utils';

const shimmerButtonVariants = cva(
  'group relative z-0 flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 transform-gpu transition-transform duration-300 ease-in-out active:translate-y-px',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow hover:bg-primary/90',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        outline:
          'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
        secondary:
          'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-8',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ShimmerButtonProps
  extends ComponentPropsWithoutRef<'button'>,
    VariantProps<typeof shimmerButtonVariants> {
  asChild?: boolean;
  shimmerColor?: string;
  shimmerSize?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ShimmerButton = React.forwardRef<
  HTMLButtonElement,
  ShimmerButtonProps
>(
  (
    {
      variant,
      size,
      asChild = false,
      shimmerColor = '#ffffff',
      shimmerSize = '0.05em',
      shimmerDuration = '3s',
      background,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button';

    return (
      <Comp
        style={
          {
            '--spread': '90deg',
            '--shimmer-color': shimmerColor,
            '--speed': shimmerDuration,
            '--cut': shimmerSize,
            '--bg': background,
          } as CSSProperties
        }
        className={cn(
          shimmerButtonVariants({ variant, size }),
          'overflow-hidden',
          className
        )}
        ref={ref}
        {...(!asChild && {
          type:
            (props as React.ButtonHTMLAttributes<HTMLButtonElement>).type ??
            'button',
        })}
        {...props}
      >
        {/* spark container */}
        <div
          className={cn(
            '-z-30 blur-[1px]',
            '[container-type:size] absolute inset-0 overflow-visible'
          )}
        >
          {/* spark */}
          <div className="animate-shimmer-slide absolute inset-0 [aspect-ratio:1] h-[20cqh] [border-radius:0] [mask:none]">
            {/* spark before */}
            <div className="animate-spin-around absolute -inset-[300%] w-auto [translate:0_0] rotate-0 [background:conic-gradient(from_calc(270deg-(var(--spread)*0.5)),transparent_0,var(--shimmer-color)_var(--spread),transparent_var(--spread))]" />
          </div>
        </div>
        {children}

        {/* Highlight */}
        <div
          className={cn(
            'absolute inset-0 size-full',

            // transition
            'transform-gpu transition-all duration-300 ease-in-out',

            // on hover - subtle highlight based on variant
            'group-hover:shadow-[inset_0_-2px_4px_rgba(255,255,255,0.12)]',

            // on click
            'group-active:shadow-[inset_0_-4px_6px_rgba(255,255,255,0.16)]'
          )}
        />

        {/* backdrop */}
        <div
          className={cn(
            'absolute [inset:var(--cut)] -z-20 rounded-[inherit] [background:var(--bg)]'
          )}
        />
      </Comp>
    );
  }
);

ShimmerButton.displayName = 'ShimmerButton';
