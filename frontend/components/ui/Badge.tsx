import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva("inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold", {
  variants: {
    variant: {
      default: "bg-muted text-foreground",
      success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200",
      warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-200",
      destructive: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200",
      info: "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-200"
    }
  },
  defaultVariants: {
    variant: "default"
  }
});

export function Badge({
  className,
  variant,
  children
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)}>{children}</span>;
}
