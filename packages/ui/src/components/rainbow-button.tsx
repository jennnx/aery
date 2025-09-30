import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';

const rainbowButtonVariants = cva(
  [
    'relative inline-flex items-center justify-center gap-2',
    'rounded-md text-sm font-semibold',
    'transition-all duration-300',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
    // Rainbow bottom glow - centered and 70% width
    'before:absolute before:bottom-0 before:left-[15%] before:right-[15%] before:h-[2px] before:-z-10',
    'before:rounded-b-md',
    'before:bg-gradient-to-r before:from-blue-500 before:via-purple-500 before:to-pink-500',
    'before:opacity-60 before:transition-opacity before:duration-300',
    'hover:before:opacity-100',
    'before:bg-[length:200%_100%]',
    'before:animate-[rainbow-shift_3s_linear_infinite]',
    // Bottom glow blur effect - softer and narrower
    'after:absolute after:bottom-0 after:left-[15%] after:right-[15%] after:h-[8px] after:-z-20',
    'after:bg-gradient-to-r after:from-blue-500 after:via-purple-500 after:to-pink-500',
    'after:opacity-0 after:blur-sm after:transition-opacity after:duration-300',
    'hover:after:opacity-40',
    'after:bg-[length:200%_100%]',
    'after:animate-[rainbow-shift_3s_linear_infinite]',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-primary text-primary-foreground',
          'hover:bg-primary/90',
          'shadow-sm',
        ].join(' '),
        outline: ['border border-border bg-background', 'hover:bg-accent'].join(
          ' '
        ),
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface RainbowButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof rainbowButtonVariants> {
  asChild?: boolean;
}

const RainbowButton = React.forwardRef<HTMLButtonElement, RainbowButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(rainbowButtonVariants({ variant, size }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

RainbowButton.displayName = 'RainbowButton';

export { RainbowButton, rainbowButtonVariants };
