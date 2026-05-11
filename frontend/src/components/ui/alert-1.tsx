"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button-1";

const alertVariants = cva("flex w-full items-stretch gap-2", {
  variants: {
    variant: {
      secondary: "",
      primary: "",
      destructive: "",
      success: "",
      info: "",
      mono: "",
      warning: "",
    },
    icon: {
      primary: "",
      destructive: "",
      success: "",
      info: "",
      warning: "",
    },
    appearance: {
      solid: "",
      outline: "",
      light: "",
      stroke: "text-foreground",
    },
    size: {
      lg: "rounded-lg p-4 gap-3 text-base [&>[data-slot=alert-icon]>svg]:size-6",
      md: "rounded-lg p-3.5 gap-2.5 text-sm [&>[data-slot=alert-icon]>svg]:size-5",
      sm: "rounded-md px-3 py-2.5 gap-2 text-xs [&>[data-slot=alert-icon]>svg]:size-4",
    },
  },
  compoundVariants: [
    { variant: "secondary", appearance: "solid", className: "bg-muted text-foreground" },
    { variant: "primary", appearance: "solid", className: "bg-primary text-primary-foreground" },
    { variant: "destructive", appearance: "solid", className: "bg-destructive text-destructive-foreground" },
    { variant: "secondary", appearance: "outline", className: "border border-border bg-background text-foreground" },
    { variant: "primary", appearance: "outline", className: "border border-border bg-background text-primary" },
    { variant: "destructive", appearance: "outline", className: "border border-border bg-background text-destructive" },
    { variant: "secondary", appearance: "light", className: "border border-border bg-muted text-foreground" },
    {
      variant: "primary",
      appearance: "light",
      className: "border border-blue-100 bg-blue-50 text-foreground dark:border-blue-900 dark:bg-blue-950 [&_[data-slot=alert-icon]]:text-primary",
    },
    {
      variant: "destructive",
      appearance: "light",
      className:
        "border border-red-100 bg-red-50 text-foreground dark:border-red-900 dark:bg-red-950 [&_[data-slot=alert-icon]]:text-destructive",
    },
  ],
  defaultVariants: {
    variant: "secondary",
    appearance: "solid",
    size: "md",
  },
});

export function Alert({
  className,
  variant,
  size,
  icon,
  appearance,
  close = false,
  onClose,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof alertVariants> & {
    close?: boolean;
    onClose?: () => void;
  }) {
  return (
    <div data-slot="alert" role="alert" className={cn(alertVariants({ variant, size, icon, appearance }), className)} {...props}>
      {children}
      {close ? (
        <Button
          size="sm"
          variant="inverse"
          mode="icon"
          onClick={onClose}
          aria-label="Dismiss"
          data-slot="alert-close"
          className="shrink-0 size-4"
        >
          <X className="size-4 opacity-60 group-hover:opacity-100" />
        </Button>
      ) : null}
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <div data-slot="alert-title" className={cn("grow tracking-tight font-semibold", className)} {...props} />;
}

export function AlertIcon({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="alert-icon" className={cn("shrink-0", className)} {...props}>
      {children}
    </div>
  );
}

export function AlertToolbar({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="alert-toolbar" className={cn(className)} {...props}>
      {children}
    </div>
  );
}

export function AlertDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <div data-slot="alert-description" className={cn("text-sm [&_p]:mb-2 last:[&_p]:mb-0", className)} {...props} />;
}

export function AlertContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="alert-content" className={cn("space-y-2", className)} {...props} />;
}
