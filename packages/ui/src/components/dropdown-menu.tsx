import * as React from "react";
import { Menu as BMenu } from "@base-ui-components/react/menu";
import { cn } from "@aery/ui/lib/utils";

// Namespace-style export: Menu.Root, Menu.Trigger, Menu.Popup, Menu.Item, etc.

const Root = BMenu.Root;

const Trigger = React.forwardRef<
  React.ElementRef<typeof BMenu.Trigger>,
  Omit<React.ComponentPropsWithoutRef<typeof BMenu.Trigger>, "asChild"> & {
    asChild?: never;
  }
>(({ className, children, ...props }, ref) => (
  <BMenu.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
      className,
    )}
    {...props}
  >
    {children}
  </BMenu.Trigger>
));
Trigger.displayName = "BaseMenuTrigger";

const Portal = BMenu.Portal;

const Positioner = React.forwardRef<
  React.ElementRef<typeof BMenu.Positioner>,
  React.ComponentPropsWithoutRef<typeof BMenu.Positioner>
>(({ className, children, positionMethod = "fixed", ...props }, ref) => (
  <BMenu.Positioner
    ref={ref}
    className={cn("outline-none", className)}
    positionMethod={positionMethod}
    {...props}
  >
    {children}
  </BMenu.Positioner>
));
Positioner.displayName = "BaseMenuPositioner";

const Popup = React.forwardRef<
  React.ElementRef<typeof BMenu.Popup>,
  React.ComponentPropsWithoutRef<typeof BMenu.Popup>
>(({ className, children, ...props }, ref) => (
  <BMenu.Popup
    ref={ref}
    className={cn(
      "z-overlay max-h-[var(--available-height,384px)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out",
      className,
    )}
    {...props}
  >
    {children}
  </BMenu.Popup>
));
Popup.displayName = "BaseMenuPopup";

const Item = React.forwardRef<
  React.ElementRef<typeof BMenu.Item>,
  React.ComponentPropsWithoutRef<typeof BMenu.Item>
>(({ className, ...props }, ref) => (
  <BMenu.Item
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className,
    )}
    {...props}
  />
));
Item.displayName = "BaseMenuItem";

const Separator = React.forwardRef<
  React.ElementRef<typeof BMenu.Separator>,
  React.ComponentPropsWithoutRef<typeof BMenu.Separator>
>(({ className, ...props }, ref) => (
  <BMenu.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
));
Separator.displayName = "BaseMenuSeparator";

const Arrow = React.forwardRef<
  React.ElementRef<typeof BMenu.Arrow>,
  React.ComponentPropsWithoutRef<typeof BMenu.Arrow>
>(({ className, ...props }, ref) => (
  <BMenu.Arrow ref={ref} className={cn("flex", className)} {...props} />
));
Arrow.displayName = "BaseMenuArrow";

export const Menu = {
  Root,
  Trigger,
  Portal,
  Positioner,
  Popup,
  Arrow,
  Item,
  Separator,
};

export default Menu;
