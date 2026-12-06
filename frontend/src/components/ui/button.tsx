import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--cs-primary)] px-4 py-2.5 text-[var(--cs-on-primary)] hover:bg-[var(--cs-primary-hover)]",
        secondary:
          "border-[var(--cs-border)] bg-[var(--cs-surface)] px-4 py-2.5 text-[var(--cs-text)] hover:border-[var(--cs-border-strong)] hover:bg-[var(--cs-hover)]",
        ghost:
          "border-transparent bg-transparent px-3 py-2 text-[var(--cs-text-muted)] hover:bg-[var(--cs-elevated)] hover:text-[var(--cs-text)]",
        outline:
          "border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-4 py-2.5 text-[var(--cs-primary-bright)] hover:bg-[var(--cs-surface)]",
        danger:
          "border border-rose-500/20 bg-rose-500/10 px-4 py-2.5 text-[var(--cs-error)] hover:bg-rose-500/15",
      },
      size: {
        default: "h-11",
        sm: "h-10 px-3 text-xs",
        lg: "h-11 px-5",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);

Button.displayName = "Button";
