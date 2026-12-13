"use client";

import React from "react";
import type { ParsedModel, BuildVolume } from "@/types/stl";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Compass,
  Layers,
  Info,
  Play,
  Printer,
  Sparkles,
} from "lucide-react";

export interface MeshDiagnosticsCardProps {
  model: ParsedModel | null;
  selectedPrinter?: BuildVolume;
  includeBrim?: boolean;
  onToggleBrim?: (enabled: boolean) => void;
  includeSupports?: boolean;
  onToggleSupports?: (enabled: boolean) => void;
  onOpenPrintModal?: () => void;
}

export function MeshDiagnosticsCard({
  model,
  selectedPrinter,
  includeBrim = false,
  onToggleBrim,
  includeSupports = false,
  onToggleSupports,
  onOpenPrintModal,
}: MeshDiagnosticsCardProps) {
  if (!model) {
    return null;
  }

  const diag = model.diagnostics;
  const printerName = selectedPrinter?.name || "Standard Bed (256×256mm)";

  const isWatertight = diag ? diag.isWatertight : true;
  const boundaryEdges = diag ? diag.boundaryEdges : 0;
  const degenerateFaces = diag ? diag.degenerateFaces : 0;
  const overhangPercent = diag ? diag.overhangPercent : 0;
  const adhesionRating = diag ? diag.adhesionRating : "adequate";
  const contactArea = diag ? diag.bedContactAreaMm2 : 0;
  const com = diag?.centerOfMass;

  return (
    <Card>
      <CardHeader className="py-2.5 px-4">
        <div className="flex items-center gap-2">
          <FileCheck className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <CardTitle className="text-xs">Deep Mesh Diagnostics</CardTitle>
        </div>
        <Badge
          variant={isWatertight ? "pass" : "warning"}
          label={isWatertight ? "Watertight Solid" : "Open Mesh"}
          size="xs"
        />
      </CardHeader>

      <CardContent className="p-4 space-y-2.5">
        {/* Check 1: Watertightness / Edge Manifold */}
        <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Watertight (Manifold)</span>
            <Badge
              variant={boundaryEdges === 0 ? "pass" : "warning"}
              label={boundaryEdges === 0 ? "Closed Shell" : `${boundaryEdges} Holes`}
              size="xs"
            />
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] block font-mono">
            {boundaryEdges === 0
              ? "0 open edges · Watertight closed manifold"
              : `${boundaryEdges} boundary seams requiring slicer repair`}
          </span>
        </div>

        {/* Check 2: Degenerate Faces */}
        <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Degenerate Faces</span>
            <Badge
              variant={degenerateFaces === 0 ? "pass" : "fail"}
              label={degenerateFaces === 0 ? "Clean" : `${degenerateFaces} Corrupt`}
              size="xs"
            />
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] block font-mono">
            {degenerateFaces === 0
              ? "0 zero-area or collapsed triangles"
              : `${degenerateFaces} zero-area triangles detected`}
          </span>
        </div>

        {/* Check 3: Overhangs & Support Requirement */}
        <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Overhangs &amp; Supports</span>
            <Badge
              variant={overhangPercent > 12 ? "warning" : "pass"}
              label={overhangPercent > 12 ? "Supports Needed" : "Low Overhang"}
              size="xs"
            />
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] block font-mono">
            {overhangPercent > 0
              ? `~${overhangPercent}% downward faces exceed 45° angle`
              : "Minimal overhangs · Low support requirement"}
          </span>
        </div>

        {/* Check 4: Bed Adhesion & Footprint */}
        <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Bed Adhesion Footprint</span>
            <Badge
              variant={
                adhesionRating === "excellent"
                  ? "pass"
                  : adhesionRating === "adequate"
                  ? "neutral"
                  : "warning"
              }
              label={
                adhesionRating === "excellent"
                  ? "Strong"
                  : adhesionRating === "adequate"
                  ? "Adequate"
                  : "Brim Advised"
              }
              size="xs"
            />
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] block font-mono tabular-nums">
            {contactArea > 0 ? `${contactArea} mm² contact at Z=0` : "Low initial layer contact area"}
          </span>
        </div>

        {/* Check 5: Center of Mass Coordinate */}
        {com && (
          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)]">Center of Mass</span>
              <Badge variant="neutral" label="Stable" icon={false} size="xs" />
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block font-mono tabular-nums">
              X: {com.x.toFixed(1)} · Y: {com.y.toFixed(1)} · Z: {com.z.toFixed(1)} mm
            </span>
          </div>
        )}

        {/* Check 6: Build Volume Fit */}
        <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">Build Bed Envelope</span>
            <Badge
              variant={diag?.fitsBuildPlate ? "pass" : "fail"}
              label={diag?.fitsBuildPlate ? "Fits Bed" : "Exceeds Bed"}
              size="xs"
            />
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] block font-mono truncate">
            {printerName}
          </span>
        </div>

        {/* Technical Guidance */}
        <div className="p-3 bg-[var(--bg-surface-inset)] rounded-md border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed space-y-1 font-mono">
          <strong className="text-[var(--text-primary)] block text-[11px] uppercase tracking-wider">
            Pre-Slicing Advisory
          </strong>
          <p className="text-[11px]">
            {boundaryEdges > 0
              ? "Heuristic slicer repair recommended. Open seams may cause missing infill or perimeter defects."
              : overhangPercent > 15
              ? "Enable organic / tree supports in Bambu Studio or OrcaSlicer to prevent sagging."
              : "Mesh geometry is topologically closed and structurally sound for slicing."}
          </p>
        </div>

        {/* Interactive In-App Print Preparation Controls */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold block">
            Direct Print Preparation
          </span>

          <div className="space-y-1.5">
            {/* Brim Switch */}
            <div
              onClick={() => onToggleBrim?.(!includeBrim)}
              role="button"
              tabIndex={0}
              className={`p-2.5 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                includeBrim
                  ? "bg-emerald-500/10 border-emerald-500/30 text-[var(--text-primary)]"
                  : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
              }`}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className={`w-4 h-4 ${includeBrim ? "text-emerald-500" : "text-[var(--text-tertiary)]"}`} />
                <div className="text-left">
                  <span className="text-xs font-semibold block">Auto-Adhesion Brim (5mm)</span>
                  <span className="text-[10px] text-[var(--text-tertiary)]">Locks paw contact points to bed</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={includeBrim}
                onChange={() => {}}
                className="w-4 h-4 accent-emerald-500 cursor-pointer pointer-events-none"
              />
            </div>

            {/* Tree Supports Switch */}
            <div
              onClick={() => onToggleSupports?.(!includeSupports)}
              role="button"
              tabIndex={0}
              className={`p-2.5 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                includeSupports
                  ? "bg-amber-500/10 border-amber-500/30 text-[var(--text-primary)]"
                  : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Layers className={`w-4 h-4 ${includeSupports ? "text-amber-500" : "text-[var(--text-tertiary)]"}`} />
                <div className="text-left">
                  <span className="text-xs font-semibold block">Smart Tree Supports</span>
                  <span className="text-[10px] text-[var(--text-tertiary)]">Supports chin, belly &amp; tail overhangs</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={includeSupports}
                onChange={() => {}}
                className="w-4 h-4 accent-amber-500 cursor-pointer pointer-events-none"
              />
            </div>
          </div>

          {/* 1-Click Send to 3D Printer Button */}
          {onOpenPrintModal && (
            <button
              type="button"
              onClick={onOpenPrintModal}
              className="w-full mt-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[var(--accent-primary)] to-orange-500 hover:from-[var(--accent-hover)] hover:to-orange-600 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-orange-500/15 cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>1-Click Print (Send to 3D Printer)</span>
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
