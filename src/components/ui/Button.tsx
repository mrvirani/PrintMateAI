"use client";

import React, { ButtonHTMLAttributes, forwardRef } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "active";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "sm",
      isLoading = false,
      icon,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-canvas)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer";

    const variantStyles: Record<ButtonVariant, string> = {
      primary:
        "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] active:bg-[var(--accent-active)] text-white border border-[var(--accent-primary)] hover:border-[var(--accent-hover)] shadow-xs",
      secondary:
        "bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] active:bg-[var(--bg-surface-inset)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] shadow-xs",
      ghost:
        "bg-transparent hover:bg-[var(--bg-surface-elevated)] active:bg-[var(--bg-surface-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
      danger:
        "bg-[var(--bg-surface)] hover:bg-red-500/10 active:bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/25 hover:border-red-500/40",
      active:
        "bg-[var(--accent-subtle)] hover:bg-orange-500/15 active:bg-orange-500/20 text-[var(--accent-primary)] font-medium border border-[var(--accent-border)]",
    };

    const sizeStyles: Record<ButtonSize, string> = {
      xs: "text-xs px-2.5 py-1 rounded-md gap-1.5 h-7 font-medium",
      sm: "text-xs px-3.5 py-1.5 rounded-md gap-2 h-8.5 font-medium",
      md: "text-sm px-4 py-2 rounded-md gap-2 h-10 font-medium",
      lg: "text-sm px-5 py-2.5 rounded-lg gap-2.5 h-11 font-medium",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          icon && <span className="shrink-0 flex items-center justify-center">{icon}</span>
        )}
        {children && <span>{children}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
