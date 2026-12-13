"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, XCircle, Minus, Check } from "lucide-react";

export type BadgeVariant = "pass" | "warning" | "fail" | "neutral" | "accent";

export interface BadgeProps {
  variant?: BadgeVariant;
  label: string;
  icon?: boolean | React.ReactNode;
  className?: string;
  size?: "xs" | "sm" | "md";
}

export function Badge({
  variant = "neutral",
  label,
  icon = true,
  className = "",
  size = "sm",
}: BadgeProps) {
  const variantStyles: Record<
    BadgeVariant,
    { bg: string; text: string; border: string; defaultIcon: React.ReactNode }
  > = {
    pass: {
      bg: "bg-emerald-500/10 dark:bg-emerald-500/15",
      text: "text-emerald-700 dark:text-emerald-400",
      border: "border-emerald-500/25 dark:border-emerald-500/30",
      defaultIcon: <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />,
    },
    warning: {
      bg: "bg-amber-500/10 dark:bg-amber-500/15",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-500/25 dark:border-amber-500/30",
      defaultIcon: <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />,
    },
    fail: {
      bg: "bg-red-500/10 dark:bg-red-500/15",
      text: "text-red-700 dark:text-red-400",
      border: "border-red-500/25 dark:border-red-500/30",
      defaultIcon: <XCircle className="w-3 h-3 text-red-600 dark:text-red-400" />,
    },
    neutral: {
      bg: "bg-[var(--bg-surface-inset)]",
      text: "text-[var(--text-secondary)]",
      border: "border-[var(--border-subtle)]",
      defaultIcon: <Minus className="w-3 h-3 text-[var(--text-tertiary)]" />,
    },
    accent: {
      bg: "bg-orange-500/10 dark:bg-orange-500/15",
      text: "text-orange-700 dark:text-orange-400",
      border: "border-orange-500/25 dark:border-orange-500/30",
      defaultIcon: <Check className="w-3 h-3 text-orange-600 dark:text-orange-400" />,
    },
  };

  const current = variantStyles[variant] || variantStyles.neutral;
  
  const sizeStyles: Record<"xs" | "sm" | "md", string> = {
    xs: "text-[10px] px-1.5 py-0.2 rounded font-mono gap-1",
    sm: "text-[11px] px-2 py-0.5 rounded-md gap-1.5 font-medium",
    md: "text-xs px-2.5 py-1 rounded-md gap-1.5 font-medium",
  };

  return (
    <span
      className={`inline-flex items-center border select-none shrink-0 ${current.bg} ${current.text} ${current.border} ${sizeStyles[size]} ${className}`}
    >
      {icon && (
        <span className="shrink-0 flex items-center justify-center">
          {typeof icon === "boolean" ? current.defaultIcon : icon}
        </span>
      )}
      <span className="truncate">{label}</span>
    </span>
  );
}
