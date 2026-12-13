"use client";

import React, { useState } from "react";
import { Box, Keyboard, X } from "lucide-react";

export interface FooterProps {
  onTabChange?: (tab: string) => void;
}

export function Footer({ onTabChange }: FooterProps) {
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  const navLinks = [
    { id: "workspace", label: "Inspector" },
    { id: "samples", label: "Gallery" },
    { id: "image-to-stl", label: "Image to 3D" },
    { id: "calculator", label: "Cost Estimator" },
  ];

  const shortcuts = [
    { key: "W", desc: "Toggle wireframe mesh" },
    { key: "G", desc: "Toggle build plate grid" },
    { key: "B", desc: "Toggle 3D bounding box" },
    { key: "R", desc: "Reset camera framing" },
    { key: "1 / 2 / 3", desc: "ISO / Top / Front view" },
  ];

  const handleNav = (tabId: string) => {
    onTabChange?.(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-4 text-xs text-[var(--text-secondary)] select-none mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Brand Identity & Copyright */}
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
            <Box className="w-3 h-3" />
          </div>
          <span className="font-semibold text-[var(--text-primary)] text-xs tracking-tight">PrintMate</span>
          <span className="text-[var(--text-tertiary)] text-xs">© 2026</span>
          <span className="text-[var(--border-subtle)] hidden sm:inline">·</span>
          <span className="text-[var(--text-tertiary)] text-xs hidden sm:inline">3D Print Studio</span>
        </div>

        {/* Center: Clean Product Navigation */}
        <div className="flex items-center gap-4 text-xs">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer flex items-center gap-1 font-mono text-[11px]"
          >
            <Keyboard className="w-3 h-3" />
            <span className="hidden md:inline">Shortcuts</span>
          </button>
        </div>

        {/* Right: Operational Status Indicator */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-mono text-[11px]">System Ready</span>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      {showShortcutsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 font-semibold text-xs text-[var(--text-primary)]">
                <Keyboard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Viewport Shortcuts</span>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                className="p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 py-1">
              {shortcuts.map((sc) => (
                <div key={sc.key} className="flex items-center justify-between text-xs py-1">
                  <span className="text-[var(--text-secondary)]">{sc.desc}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-primary)] font-semibold shadow-2xs">
                    {sc.key}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-tertiary)] text-center font-mono">
              Click anywhere outside to close
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
