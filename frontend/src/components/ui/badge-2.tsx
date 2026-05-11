"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center border border-transparent font-medium focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        success: "bg-green-500 text-white",
        warning: "bg-yellow-500 text-white",
        info: "bg-violet-500 text-white",
        outline: "border border-border bg-transparent text-secondary-foreground",
        destructive: "bg-destructive text-destructive-foreground",
      },
      appearance: {
        default: "",
        light: "",
        outline: "",
        ghost: "border-transparent bg-transparent",
      },
      disabled: {
        true: "pointer-events-none opacity-50",
      },
      size: {
        lg: "h-7 min-w-7 rounded-md px-2 text-xs gap-1.5",
        md: "h-6 min-w-6 rounded-md px-1.5 text-xs gap-1.5",
        sm: "h-5 min-w-5 rounded-sm px-1.5 text-[0.6875rem] gap-1",
        xs: "h-4 min-w-4 rounded-sm px-1 text-[0.625rem] gap-1",
      },
      shape: {
        default: "",
        circle: "rounded-full",
      },
    },
    compoundVariants: [
      { variant: "primary", appearance: "light", className: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400" },
      { variant: "secondary", appearance: "light", className: "bg-secondary text-secondary-foreground" },
      { variant: "success", appearance: "light", className: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" },
      { variant: "warning", appearance: "light", className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400" },
      { variant: "info", appearance: "light", className: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-400" },
      { variant: "destructive", appearance: "light", className: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400" },
      { variant: "primary", appearance: "ghost", className: "px-0 text-primary" },
      { variant: "destructive", appearance: "ghost", className: "px-0 text-destructive" },
    ],
    defaultVariants: {
      variant: "primary",
      appearance: "default",
      size: "md",
    },
  }
);

const badgeButtonVariants = cva("cursor-pointer inline-flex items-center justify-center rounded-md p-0 opacity-60 transition-all hover:opacity-100", {
  variants: {
    variant: {
      default: "",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export function Badge({
  className,
  variant,
  size,
  appearance,
  shape,
  asChild = false,
  disabled,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "span";
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant, size, appearance, shape, disabled }), className)} {...props} />;
}

export function BadgeButton({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof badgeButtonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="badge-button" className={cn(badgeButtonVariants({ variant, className }))} {...props} />;
}

export function BadgeDot({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="badge-dot" className={cn("size-1.5 rounded-full bg-current opacity-75", className)} {...props} />;
}

export { badgeVariants };
