"use client";

import React, { useState, useEffect } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const applyTheme = (newTheme: "light" | "dark") => {
    setTheme(newTheme);
    const root = document.documentElement;
    if (newTheme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
      localStorage.setItem("printmate_theme", "dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      localStorage.setItem("printmate_theme", "light");
      localStorage.setItem("theme", "light");
    }
  };

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      suppressHydrationWarning
      className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] select-none"
    >
      <button
        type="button"
        onClick={() => applyTheme("light")}
        aria-label="Light mode"
        title="Light theme"
        suppressHydrationWarning
        className={`px-2 py-1 rounded-[4px] text-xs flex items-center justify-center transition-all ${
          (!mounted || theme === "light")
            ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm font-medium"
            : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => applyTheme("dark")}
        aria-label="Dark mode"
        title="Dark theme"
        suppressHydrationWarning
        className={`px-2 py-1 rounded-[4px] text-xs flex items-center justify-center transition-all ${
          mounted && theme === "dark"
            ? "bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)] shadow-sm font-medium"
            : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
