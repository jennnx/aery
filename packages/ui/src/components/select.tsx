import * as React from "react";
import { Select as BSelect } from "@base-ui-components/react/select";
import { ChevronDown } from "lucide-react";
import { cn } from "@aery/ui/lib/utils";

// Re-exports aligned with Base UI anatomy
const Root = BSelect.Root;
const Group = BSelect.Group;
const GroupLabel = BSelect.GroupLabel;
const Value = BSelect.Value;
const Portal = BSelect.Portal;
const Positioner = React.forwardRef<
  React.ElementRef<typeof BSelect.Positioner>,
  React.ComponentPropsWithoutRef<typeof BSelect.Positioner>
>(
  (
    {
      className,
      positionMethod = "fixed",
      alignItemWithTrigger = false,
      ...props
    },
    ref,
  ) => (
    <BSelect.Positioner
      ref={ref}
      className={cn("outline-none select-none", className)}
      positionMethod={positionMethod}
      alignItemWithTrigger={alignItemWithTrigger}
      {...props}
    />
  ),
);
Positioner.displayName = "BaseSelectPositioner";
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
      "flex h-10 w-full items-center shadow-sm justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
      className,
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
Trigger.displayName = "BaseSelectTrigger";

const Icon = React.forwardRef<
  React.ElementRef<typeof BSelect.Icon>,
  React.ComponentPropsWithoutRef<typeof BSelect.Icon>
>(({ className, children, ...props }, ref) => (
  <BSelect.Icon
    ref={ref}
    className={cn("ml-2 inline-flex", className)}
    {...props}
  >
    {children ?? <ChevronDown className="h-4 w-4 opacity-50" />}
  </BSelect.Icon>
));
Icon.displayName = "BaseSelectIcon";

const Popup = React.forwardRef<
  React.ElementRef<typeof BSelect.Popup>,
  React.ComponentPropsWithoutRef<typeof BSelect.Popup>
>(({ className, children, ...popupProps }, ref) => (
  <BSelect.Popup
    ref={ref}
    className={cn(
      "relative z-50 w-[var(--anchor-width)] min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80",
      className,
    )}
    {...popupProps}
  >
    {children}
  </BSelect.Popup>
));
Popup.displayName = "BaseSelectPopup";

const Label = React.forwardRef<
  React.ElementRef<typeof BSelect.GroupLabel>,
  React.ComponentPropsWithoutRef<typeof BSelect.GroupLabel>
>(({ className, ...props }, ref) => (
  <BSelect.GroupLabel
    ref={ref}
    className={cn("py-1.5 pl-8 pr-2 text-sm font-semibold", className)}
    {...props}
  />
));
Label.displayName = "BaseSelectGroupLabel";

const Item = React.forwardRef<
  React.ElementRef<typeof BSelect.Item>,
  React.ComponentPropsWithoutRef<typeof BSelect.Item>
>(({ className, children, ...props }, ref) => (
  <BSelect.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className,
    )}
    {...props}
  >
    <BSelect.ItemText>{children}</BSelect.ItemText>
  </BSelect.Item>
));
Item.displayName = "BaseSelectItem";

const Separator = React.forwardRef<
  React.ElementRef<typeof BSelect.Separator>,
  React.ComponentPropsWithoutRef<typeof BSelect.Separator>
>(({ className, ...props }, ref) => (
  <BSelect.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
));
Separator.displayName = "BaseSelectSeparator";

export const Select = {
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
  // Compat alias
  Label,
};

export default Select;
