"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "cursor-pointer group inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-[color,box-shadow] disabled:pointer-events-none disabled:opacity-60 [&_svg]:shrink-0 focus-visible:outline-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90 data-[state=open]:bg-primary/90",
        mono: "bg-zinc-950 text-white hover:bg-zinc-950/90 dark:bg-zinc-300 dark:text-black dark:hover:bg-zinc-300/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
        outline: "border border-input bg-background text-accent-foreground hover:bg-accent",
        dashed: "border border-dashed border-input bg-background text-accent-foreground hover:bg-accent",
        ghost: "text-accent-foreground hover:bg-accent",
        dim: "text-muted-foreground hover:text-foreground",
        foreground: "",
        inverse: "",
      },
      appearance: {
        default: "",
        ghost: "",
      },
      underline: {
        solid: "",
        dashed: "",
      },
      underlined: {
        solid: "",
        dashed: "",
      },
      size: {
        lg: "h-10 rounded-md px-4 text-sm gap-1.5 [&_svg:not([class*=size-])]:size-4",
        md: "h-9 rounded-md px-3 text-[0.8125rem] gap-1.5 [&_svg:not([class*=size-])]:size-4",
        sm: "h-7 rounded-md px-2.5 text-xs gap-1.25 [&_svg:not([class*=size-])]:size-3.5",
        icon: "size-9 rounded-md [&_svg:not([class*=size-])]:size-4 shrink-0",
      },
      autoHeight: {
        true: "",
        false: "",
      },
      shape: {
        default: "",
        circle: "rounded-full",
      },
      mode: {
        default: "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        icon: "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        link: "h-auto rounded-none bg-transparent p-0 text-primary hover:bg-transparent",
        input:
          "justify-start font-normal hover:bg-background focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
      },
      placeholder: {
        true: "text-muted-foreground",
        false: "",
      },
    },
    compoundVariants: [
      { variant: "outline", mode: "default", className: "shadow-xs shadow-black/5 [&_svg]:opacity-60" },
      { variant: "ghost", mode: "default", className: "[&_svg]:opacity-60" },
      { size: "md", autoHeight: true, className: "h-auto min-h-9" },
      { size: "sm", autoHeight: true, className: "h-auto min-h-7" },
      { size: "lg", autoHeight: true, className: "h-auto min-h-10" },
      { variant: "primary", appearance: "ghost", className: "bg-transparent text-primary/90 hover:bg-primary/5" },
      { variant: "destructive", appearance: "ghost", className: "bg-transparent text-destructive/90 hover:bg-destructive/5" },
      { variant: "ghost", mode: "icon", className: "text-muted-foreground" },
    ],
    defaultVariants: {
      variant: "primary",
      mode: "default",
      size: "md",
      shape: "default",
      appearance: "default",
    },
  }
);

export function Button({
  className,
  selected,
  variant,
  shape,
  appearance,
  mode,
  size,
  autoHeight,
  underlined,
  underline,
  asChild = false,
  placeholder = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    selected?: boolean;
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(
        buttonVariants({
          variant,
          size,
          shape,
          appearance,
          mode,
          autoHeight,
          placeholder,
          underlined,
          underline,
          className,
        }),
        asChild && props.disabled && "pointer-events-none opacity-50"
      )}
      {...(selected ? { "data-state": "open" } : {})}
      {...props}
    />
  );
}

export function ButtonArrow({
  icon: Icon = ChevronDown,
  className,
  ...props
}: React.SVGProps<SVGSVGElement> & { icon?: LucideIcon }) {
  return <Icon data-slot="button-arrow" className={cn("ms-auto -me-1", className)} {...props} />;
}

export { buttonVariants };
