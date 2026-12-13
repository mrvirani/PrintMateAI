"use client";

import React, { InputHTMLAttributes, forwardRef } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  suffixUnit?: string;
  helperText?: string;
  error?: string;
  isLocked?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, suffixUnit, helperText, error, isLocked, className = "", id, readOnly, ...props }, ref) => {
    const isFieldLocked = isLocked || readOnly;
    const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]/g, "-") : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <div className="flex items-center justify-between">
            <label
              htmlFor={inputId}
              className="block text-xs font-medium text-[var(--text-secondary)] select-none"
            >
              {label}
            </label>
            {isFieldLocked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-amber-500/90 dark:text-amber-400/90 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 select-none">
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
                Fixed
              </span>
            )}
          </div>
        )}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            readOnly={readOnly}
            tabIndex={isFieldLocked ? -1 : props.tabIndex}
            className={`w-full border ${
              error
                ? "border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                : isFieldLocked
                ? "border-[var(--border-subtle)] bg-[var(--bg-surface-inset)] cursor-not-allowed text-[var(--text-primary)] opacity-90 focus:outline-none focus:ring-0 focus:border-[var(--border-subtle)]"
                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)]"
            } rounded-md px-3 py-1.5 text-xs font-mono tabular-nums outline-none transition-colors placeholder-[var(--text-tertiary)] disabled:opacity-40 disabled:pointer-events-none ${
              suffixUnit ? "pr-14" : ""
            } ${className}`}
            {...props}
          />
          {suffixUnit && (
            <span className="absolute right-2.5 px-1.5 py-0.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[10px] font-mono font-medium text-[var(--text-secondary)] select-none pointer-events-none">
              {suffixUnit}
            </span>
          )}
        </div>
        {error ? (
          <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-[11px] text-[var(--text-tertiary)] leading-tight">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
