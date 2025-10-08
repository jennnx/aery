import { cn } from '@aery/ui/lib/utils';
import { Select as BSelect } from '@base-ui-components/react/select';
import { ChevronDown } from 'lucide-react';
import * as React from 'react';

type PositionerProps = React.ComponentPropsWithoutRef<
  typeof BSelect.Positioner
>;
type PopupProps = React.ComponentPropsWithoutRef<typeof BSelect.Popup>;
type PortalProps = React.ComponentPropsWithoutRef<typeof BSelect.Portal>;

// Re-exports aligned with Base UI anatomy
const Root = BSelect.Root;
const Group = BSelect.Group;
const GroupLabel = BSelect.GroupLabel;
const Value = BSelect.Value;
const Portal = BSelect.Portal;
const Positioner = React.forwardRef<
  React.ElementRef<typeof BSelect.Positioner>,
  PositionerProps
>(
  (
    {
      className,
      positionMethod = 'fixed',
      alignItemWithTrigger = false,
      ...props
    },
    ref
  ) => (
    <BSelect.Positioner
      ref={ref}
      className={cn('outline-none select-none', className)}
      positionMethod={positionMethod}
      alignItemWithTrigger={alignItemWithTrigger}
      {...props}
    />
  )
);
Positioner.displayName = 'BaseSelectPositioner';
const Backdrop = BSelect.Backdrop;
const Arrow = BSelect.Arrow;
const ScrollUpArrow = BSelect.ScrollUpArrow;
const ScrollDownArrow = BSelect.ScrollDownArrow;
const ItemText = BSelect.ItemText;
const ItemIndicator = BSelect.ItemIndicator;

const Trigger = React.forwardRef<
  React.ElementRef<typeof BSelect.Trigger>,
  React.ComponentPropsWithoutRef<typeof BSelect.Trigger>
>(({ className, children, ...props }, ref) => (
  <BSelect.Trigger
    ref={ref}
    className={cn(
      'border-input placeholder:text-muted-foreground flex h-10 w-full items-center justify-between rounded-md border bg-transparent px-3 py-2 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children ?? (
      <>
        <Value />
        <BSelect.Icon className="ml-2 inline-flex">
          <ChevronDown className="h-4 w-4 opacity-50" />
        </BSelect.Icon>
      </>
    )}
  </BSelect.Trigger>
));
Trigger.displayName = 'BaseSelectTrigger';

const Icon = React.forwardRef<
  React.ElementRef<typeof BSelect.Icon>,
  React.ComponentPropsWithoutRef<typeof BSelect.Icon>
>(({ className, children, ...props }, ref) => (
  <BSelect.Icon
    ref={ref}
    className={cn('ml-2 inline-flex', className)}
    {...props}
  >
    {children ?? <ChevronDown className="h-4 w-4 opacity-50" />}
  </BSelect.Icon>
));
Icon.displayName = 'BaseSelectIcon';

const Popup = React.forwardRef<
  React.ElementRef<typeof BSelect.Popup>,
  PopupProps
>(({ className, children, ...popupProps }, ref) => (
  <BSelect.Popup
    ref={ref}
    className={cn(
      'bg-popover text-popover-foreground animate-in fade-in-80 relative z-50 w-[var(--anchor-width)] min-w-[8rem] overflow-hidden rounded-md border shadow-md',
      className
    )}
    {...popupProps}
  >
    {children}
  </BSelect.Popup>
));
Popup.displayName = 'BaseSelectPopup';

const Label = React.forwardRef<
  React.ElementRef<typeof BSelect.GroupLabel>,
  React.ComponentPropsWithoutRef<typeof BSelect.GroupLabel>
>(({ className, ...props }, ref) => (
  <BSelect.GroupLabel
    ref={ref}
    className={cn('py-1.5 pr-2 pl-8 text-sm font-semibold', className)}
    {...props}
  />
));
Label.displayName = 'BaseSelectGroupLabel';

const Item = React.forwardRef<
  React.ElementRef<typeof BSelect.Item>,
  React.ComponentPropsWithoutRef<typeof BSelect.Item>
>(({ className, children, ...props }, ref) => (
  <BSelect.Item
    ref={ref}
    className={cn(
      'focus:bg-accent focus:text-accent-foreground relative flex w-full cursor-default items-center rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    {typeof children === 'string' || typeof children === 'number' ? (
      <BSelect.ItemText>{children}</BSelect.ItemText>
    ) : (
      children
    )}
  </BSelect.Item>
));
Item.displayName = 'BaseSelectItem';

const Separator = React.forwardRef<
  React.ElementRef<typeof BSelect.Separator>,
  React.ComponentPropsWithoutRef<typeof BSelect.Separator>
>(({ className, ...props }, ref) => (
  <BSelect.Separator
    ref={ref}
    className={cn('bg-muted -mx-1 my-1 h-px', className)}
    {...props}
  />
));
Separator.displayName = 'BaseSelectSeparator';

type SelectContentProps = PopupProps & {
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
};

const Content = React.forwardRef<
  React.ElementRef<typeof Popup>,
  SelectContentProps
>(
  (
    {
      className,
      side,
      sideOffset = 4,
      align = 'start',
      alignOffset,
      collisionBoundary,
      collisionPadding,
      sticky,
      positionMethod = 'fixed',
      portalProps,
      positionerClassName,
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
        <Popup ref={ref} className={className} {...popupProps} />
      </Positioner>
    </Portal>
  )
);
Content.displayName = 'SelectContent';

const Select = Object.assign(Root, {
  Root,
  Group,
  GroupLabel,
  Value,
  Trigger,
  Icon,
  Popup,
  Item,
  ItemText,
  ItemIndicator,
  Separator,
  Portal,
  Positioner,
  Backdrop,
  Arrow,
  ScrollUpArrow,
  ScrollDownArrow,
  Label,
  Content,
});

export { Select };
export const SelectTrigger = Trigger;
export const SelectContent = Content;
export const SelectItem = Item;
export const SelectValue = Value;
export const SelectGroup = Group;
export const SelectLabel = Label;
export const SelectSeparator = Separator;

export default Select;
