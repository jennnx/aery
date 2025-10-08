import { cn } from '@aery/ui/lib/utils';
import { Menu as BMenu } from '@base-ui-components/react/menu';
import * as React from 'react';

type PositionerProps = React.ComponentPropsWithoutRef<typeof BMenu.Positioner>;
type PopupProps = React.ComponentPropsWithoutRef<typeof BMenu.Popup>;
type PortalProps = React.ComponentPropsWithoutRef<typeof BMenu.Portal>;

const Root = BMenu.Root;

const Trigger = React.forwardRef<
  React.ElementRef<typeof BMenu.Trigger>,
  Omit<React.ComponentPropsWithoutRef<typeof BMenu.Trigger>, 'asChild'> & {
    asChild?: never;
  }
>(({ className, children, ...props }, ref) => (
  <BMenu.Trigger
    ref={ref}
    className={cn(
      'focus-visible:ring-ring focus-visible:ring-offset-background inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </BMenu.Trigger>
));
Trigger.displayName = 'BaseMenuTrigger';

const Portal = BMenu.Portal;

const Positioner = React.forwardRef<
  React.ElementRef<typeof BMenu.Positioner>,
  PositionerProps
>(({ className, children, positionMethod = 'fixed', ...props }, ref) => (
  <BMenu.Positioner
    ref={ref}
    className={cn('outline-none', className)}
    positionMethod={positionMethod}
    {...props}
  >
    {children}
  </BMenu.Positioner>
));
Positioner.displayName = 'BaseMenuPositioner';

const Popup = React.forwardRef<
  React.ElementRef<typeof BMenu.Popup>,
  PopupProps
>(({ className, children, ...props }, ref) => (
  <BMenu.Popup
    ref={ref}
    className={cn(
      'z-overlay bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out max-h-[var(--available-height,384px)] min-w-[8rem] overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md',
      className
    )}
    {...props}
  >
    {children}
  </BMenu.Popup>
));
Popup.displayName = 'BaseMenuPopup';

const Item = React.forwardRef<
  React.ElementRef<typeof BMenu.Item>,
  React.ComponentPropsWithoutRef<typeof BMenu.Item>
>(({ className, ...props }, ref) => (
  <BMenu.Item
    ref={ref}
    className={cn(
      'focus:bg-accent focus:text-accent-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  />
));
Item.displayName = 'BaseMenuItem';

const Separator = React.forwardRef<
  React.ElementRef<typeof BMenu.Separator>,
  React.ComponentPropsWithoutRef<typeof BMenu.Separator>
>(({ className, ...props }, ref) => (
  <BMenu.Separator
    ref={ref}
    className={cn('bg-muted -mx-1 my-1 h-px', className)}
    {...props}
  />
));
Separator.displayName = 'BaseMenuSeparator';

const Arrow = React.forwardRef<
  React.ElementRef<typeof BMenu.Arrow>,
  React.ComponentPropsWithoutRef<typeof BMenu.Arrow>
>(({ className, ...props }, ref) => (
  <BMenu.Arrow ref={ref} className={cn('flex', className)} {...props} />
));
Arrow.displayName = 'BaseMenuArrow';

type DropdownMenuContentProps = PopupProps & {
  side?: PositionerProps['side'];
  sideOffset?: PositionerProps['sideOffset'];
  align?: PositionerProps['align'];
  alignOffset?: PositionerProps['alignOffset'];
  collisionBoundary?: PositionerProps['collisionBoundary'];
  collisionPadding?: PositionerProps['collisionPadding'];
  sticky?: PositionerProps['sticky'];
  positionMethod?: PositionerProps['positionMethod'];
  portalProps?: PortalProps;
  positionerClassName?: string;
  inset?: boolean;
};

const Content = React.forwardRef<
  React.ElementRef<typeof Popup>,
  DropdownMenuContentProps
>(
  (
    {
      className,
      side,
      sideOffset = 4,
      align = 'center',
      alignOffset,
      collisionBoundary,
      collisionPadding,
      sticky,
      positionMethod = 'fixed',
      portalProps,
      positionerClassName,
      inset,
      ...popupProps
    },
    ref
  ) => (
    <Portal {...portalProps}>
      <Positioner
        className={positionerClassName}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        sticky={sticky}
        positionMethod={positionMethod}
      >
        <Popup
          ref={ref}
          className={cn(inset && 'pl-8', className)}
          {...popupProps}
        />
      </Positioner>
    </Portal>
  )
);
Content.displayName = 'DropdownMenuContent';

const Label = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & { inset?: boolean }
>(({ className, inset, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'px-2 py-1.5 text-sm font-semibold',
      inset && 'pl-8',
      className
    )}
    {...props}
  />
));
Label.displayName = 'DropdownMenuLabel';

const DropdownMenu = Object.assign(Root, {
  Root,
  Trigger,
  Portal,
  Positioner,
  Popup,
  Arrow,
  Item,
  Separator,
  Label,
  Content,
});

export const Menu = {
  Root,
  Trigger,
  Portal,
  Positioner,
  Popup,
  Arrow,
  Item,
  Separator,
  Label,
  Content,
};

export { DropdownMenu };
export const DropdownMenuTrigger = Trigger;
export const DropdownMenuContent = Content;
export const DropdownMenuItem = Item;
export const DropdownMenuSeparator = Separator;
export const DropdownMenuLabel = Label;

export default Menu;
