"use client";

import React from "react";
import { CheckCircle2, Download, Layers, X, ShieldCheck, Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface SlicerTipsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportSTL?: () => void;
}

export function SlicerTipsModal({
  isOpen,
  onClose,
  onExportSTL,
}: SlicerTipsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl shadow-2xl p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)]">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Pre-Slicing Guidelines
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Key steps before opening your STL in Bambu Studio, OrcaSlicer, or Cura
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Steps */}
        <div className="space-y-3">
          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-start gap-3">
            <span className="w-6 h-6 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div className="space-y-0.5">
              <h4 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <span>Verify Manifold Watertightness</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Ensure your mesh reports <strong>0 open boundary edges</strong>. Open seams cause slicers to produce missing wall perimeters or hollow infill pockets.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-start gap-3">
            <span className="w-6 h-6 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div className="space-y-0.5">
              <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                Export Centered at Z = 0
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Use PrintMate AI&apos;s &ldquo;Export STL&rdquo; button. It automatically centers coordinates on $(0,0)$ and rests the model flat on the bed at $Z=0$, eliminating out-of-bounds bed warnings.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-start gap-3">
            <span className="w-6 h-6 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <div className="space-y-0.5">
              <h4 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <span>Optimal Layer &amp; Infill Standards</span>
                <Layers className="w-3.5 h-3.5 text-orange-400" />
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Use <strong>0.20mm standard</strong> layer height for speed, or <strong>0.12mm</strong> for figurines. <strong>15%–20% Gyroid infill</strong> is recommended for omnidirectional strength without nozzle scraping.
              </p>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2">
          {onExportSTL && (
            <Button
              variant="secondary"
              size="xs"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => {
                onExportSTL();
                onClose();
              }}
            >
              Export STL Now
            </Button>
          )}
          <Button variant="primary" size="xs" onClick={onClose}>
            Got It
          </Button>
        </div>
      </div>
    </div>
  );
}

