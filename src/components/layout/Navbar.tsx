"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Layers,
  Image as ImageIcon,
  Calculator,
  Printer,
  ShieldCheck,
  Download,
  Menu,
  X,
  ChevronDown,
  Check,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { PRINTER_PRESETS, DEFAULT_PRINTER } from "@/data/printer-presets";
import type { BuildVolume } from "@/types/stl";

export interface NavbarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  activeModelName?: string;
  selectedPrinter?: BuildVolume;
  onPrinterChange?: (printer: BuildVolume) => void;
  onExportModel?: () => void;
}

export function Navbar({
  activeTab = "workspace",
  onTabChange,
  activeModelName,
  selectedPrinter = DEFAULT_PRINTER,
  onPrinterChange,
  onExportModel,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPrinterDropdownOpen, setIsPrinterDropdownOpen] = useState(false);
  const printerDropdownRef = useRef<HTMLDivElement>(null);

  // Close printer dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        printerDropdownRef.current &&
        !printerDropdownRef.current.contains(event.target as Node)
      ) {
        setIsPrinterDropdownOpen(false);
      }
    };

    if (isPrinterDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isPrinterDropdownOpen]);

  const tabs = [
    { id: "workspace", label: "Inspector", icon: <Box className="w-3.5 h-3.5" /> },
    { id: "samples", label: "Gallery", icon: <Layers className="w-3.5 h-3.5" /> },
    { id: "image-to-stl", label: "Image to 3D", icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: "calculator", label: "Cost Estimator", icon: <Calculator className="w-3.5 h-3.5" /> },
  ];

  const handleTabClick = (tabId: string) => {
    onTabChange?.(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-[var(--bg-surface)] border-[var(--border-subtle)] select-none">
      <div className="w-full px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand Identity */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            onClick={() => handleTabClick("workspace")}
            role="button"
            tabIndex={0}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            {/* Custom Engineering CAD Hex/Cube Icon Mark */}
            <div className="w-8 h-8 rounded-md bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)] flex items-center justify-center transition-colors relative shadow-2xs">
              <Box className="w-4 h-4 text-[var(--accent-primary)]" />
              <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm tracking-tight text-[var(--text-primary)] leading-none">
                  PrintMate<span className="text-[var(--accent-primary)]">.ai</span>
                </span>
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[var(--text-tertiary)] hidden sm:inline-block">
                  Workbench
                </span>
              </div>
              <span className="text-[10px] text-[var(--text-tertiary)] font-mono leading-tight mt-0.5 hidden sm:inline-block">
                Precision 3D Pre-Slicing
              </span>
            </div>
          </div>
        </div>

        {/* Desktop Primary Navigation Tabs */}
        <nav className="hidden md:flex items-center p-0.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] gap-0.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/60"
                }`}
              >
                <span className={isActive ? "text-[var(--accent-primary)]" : "text-[var(--text-tertiary)]"}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Workstation Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Target Printer Profile Selector (Custom High-End CAD Dropdown Popover) */}
          {onPrinterChange && (
            <div className="relative hidden lg:block" ref={printerDropdownRef}>
              <button
                type="button"
                onClick={() => setIsPrinterDropdownOpen((open) => !open)}
                aria-expanded={isPrinterDropdownOpen}
                aria-haspopup="true"
                title={`Target 3D Printer: ${selectedPrinter.name}`}
                className={`px-2.5 py-1 text-xs font-mono rounded-md transition-all flex items-center gap-2 border cursor-pointer select-none ${
                  isPrinterDropdownOpen
                    ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-xs"
                    : "bg-[var(--bg-surface-inset)] text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)]"
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span className="font-semibold text-[11px] whitespace-nowrap">
                  {selectedPrinter.manufacturer ? selectedPrinter.manufacturer.split(" ")[0] : selectedPrinter.name.split(" ")[0]} ({selectedPrinter.x}×{selectedPrinter.y}mm)
                </span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    isPrinterDropdownOpen
                      ? "rotate-180 text-[var(--accent-primary)]"
                      : "text-[var(--text-tertiary)]"
                  }`}
                />
              </button>

              {/* Dropdown Menu Popover */}
              {isPrinterDropdownOpen && (
                <div
                  className="absolute top-full right-0 mt-1.5 w-72 rounded-xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 select-none pointer-events-auto"
                  role="menu"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold border-b border-[var(--border-subtle)]/70 mb-1 flex items-center justify-between">
                    <span>Target 3D Printer Bed</span>
                    <span className="text-[9px] text-[var(--accent-primary)] font-normal lowercase">volume preset</span>
                  </div>

                  <div className="space-y-0.5 max-h-72 overflow-y-auto custom-scrollbar">
                    {PRINTER_PRESETS.map((printer) => {
                      const isActive = selectedPrinter.id === printer.id;
                      const badgeColor =
                        printer.manufacturer === "Bambu Lab"
                          ? "bg-emerald-500"
                          : printer.manufacturer === "Creality"
                          ? "bg-sky-500"
                          : printer.manufacturer === "Prusa Research"
                          ? "bg-amber-500"
                          : printer.manufacturer === "Voron Design"
                          ? "bg-rose-500"
                          : "bg-indigo-500";

                      return (
                        <button
                          key={printer.id}
                          type="button"
                          onClick={() => {
                            onPrinterChange(printer);
                            setIsPrinterDropdownOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                            isActive
                              ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] font-medium"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-2 h-2 rounded-full ${badgeColor} shrink-0 ring-1 ring-white/20`} />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-sans text-[var(--text-primary)]">
                                {printer.name}
                              </div>
                              <div className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center gap-1.5">
                                <span>{printer.x}×{printer.y}×{printer.z} mm</span>
                                <span>·</span>
                                <span className="capitalize">{printer.shape} Bed</span>
                              </div>
                            </div>
                          </div>
                          {isActive && (
                            <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 ml-2" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active Model Name Pill (if loaded) */}
          {activeModelName && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-surface-inset)] rounded-md border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)]">
              <span className="text-[var(--text-tertiary)]">File:</span>
              <span className="text-[var(--text-primary)] font-medium truncate max-w-[140px]" title={activeModelName}>
                {activeModelName}
              </span>
            </div>
          )}

          {/* Quick Export Model STL Action */}
          {activeModelName && onExportModel && (
            <Button
              variant="secondary"
              size="xs"
              icon={<Download className="w-3 h-3 text-[var(--accent-primary)]" />}
              onClick={onExportModel}
              title="Export Centered Binary STL"
              className="hidden sm:inline-flex"
            >
              Export
            </Button>
          )}

          {/* Local-Only Privacy Status Indicator */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]"
            title="All 3D geometry parsing, rendering, and diagnostics execute strictly inside your local browser memory."
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="hidden lg:inline">Local Only</span>
          </div>

          {/* Theme Switcher Toggle */}
          <ThemeToggle />

          {/* Mobile Navigation Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menu"
            className="md:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-[var(--border-subtle)]">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabClick(tab.id)}
                  className={`flex items-center gap-2 p-2 rounded-md text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface-inset)]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile Printer Selector */}
          {onPrinterChange && (
            <div className="pt-1 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Printer className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Target Printer Bed:
                </span>
                <span className="font-mono text-[var(--accent-primary)] text-[10px]">
                  {selectedPrinter.x}×{selectedPrinter.y}mm
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PRINTER_PRESETS.map((printer) => {
                  const isActive = selectedPrinter.id === printer.id;
                  return (
                    <button
                      key={printer.id}
                      type="button"
                      onClick={() => onPrinterChange(printer)}
                      className={`px-2 py-1.5 rounded-lg text-left text-xs transition-colors border cursor-pointer ${
                        isActive
                          ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] font-semibold"
                          : "bg-[var(--bg-surface-inset)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                      }`}
                    >
                      <div className="truncate font-sans text-xs text-[var(--text-primary)]">{printer.name}</div>
                      <div className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center justify-between">
                        <span>{printer.x}×{printer.y}mm</span>
                        {isActive && <Check className="w-3 h-3 text-[var(--accent-primary)]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Privacy Note */}
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-tertiary)] pt-1">
            <ShieldCheck className="w-3 h-3 text-emerald-500" />
            <span>100% In-Browser Privacy · No 3D files uploaded to servers</span>
          </div>
        </div>
      )}
    </header>
  );
}
