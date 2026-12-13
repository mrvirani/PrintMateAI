"use client";

import React, { useState } from "react";
import type { ParsedModel, BuildVolume, ModelPart } from "@/types/stl";
import { formatFileSize, formatDimensions, formatCount } from "@/lib/geometry-utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Box, Maximize2, Info, Layers, ChevronDown, ChevronUp } from "lucide-react";

export interface ModelMetadataCardProps {
  model: ParsedModel | null;
  buildVolume?: BuildVolume;
  onSelectPart?: (part: ModelPart) => void;
  activePartId?: string | null;
  onRestoreAssembly?: () => void;
}

const DEFAULT_BUILD_VOLUME: BuildVolume = {
  id: "standard-220",
  name: "Standard Bed (220×220×250)",
  x: 220,
  y: 220,
  z: 250,
  shape: "rectangular",
};

export function ModelMetadataCard({
  model,
  buildVolume = DEFAULT_BUILD_VOLUME,
  onSelectPart,
  activePartId = null,
  onRestoreAssembly,
}: ModelMetadataCardProps) {
  const [isPartsExpanded, setIsPartsExpanded] = useState(true);

  if (!model) {
    return null;
  }

  const { dimensionsMm, triangleCount, vertexCount, sizeBytes, format, surfaceAreaMm2, volumeMm3 } = model;

  const fitsBuildPlate =
    dimensionsMm.x <= buildVolume.x &&
    dimensionsMm.y <= buildVolume.y &&
    dimensionsMm.z <= buildVolume.z;

  const volumeCm3 = volumeMm3 ? (volumeMm3 / 1000).toFixed(2) : null;
  const areaCm2 = surfaceAreaMm2 ? (surfaceAreaMm2 / 100).toFixed(1) : null;

  return (
    <Card>
      <CardHeader className="py-2.5 px-4">
        <div className="flex items-center gap-2">
          <Box className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <CardTitle className="text-xs">Geometry Telemetry</CardTitle>
        </div>
        <div className="flex items-center gap-1.5">
          {model.isAssembly && (
            <Badge
              variant="accent"
              label={`${model.partsCount || model.parts?.length || 0} Parts`}
              size="xs"
            />
          )}
          <Badge
            variant="neutral"
            label={format === "3mf" ? "3MF MODEL" : `${format.toUpperCase()} STL`}
            icon={false}
            size="xs"
          />
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5">
        {/* Bounding Box Dimensions Block */}
        <div className="p-3.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-primary)] font-medium flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <span>Bounding Dimensions</span>
            </span>
            <Badge
              variant={fitsBuildPlate ? "pass" : "fail"}
              label={fitsBuildPlate ? "Fits Bed" : "Exceeds Bed"}
              size="xs"
            />
          </div>

          <div className="text-sm font-mono font-semibold text-[var(--text-primary)] tabular-nums">
            {formatDimensions(dimensionsMm)}
          </div>

          {/* Individual Axis Chips (CAD Color Coded: Red=X, Green=Y, Blue=Z) */}
          <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs">
            <div className="px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-red-500 font-bold">X</span>
                <span className="text-[10px] text-[var(--text-tertiary)]">mm</span>
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                {dimensionsMm.x.toFixed(1)}
              </span>
            </div>

            <div className="px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-emerald-500 font-bold">Y</span>
                <span className="text-[10px] text-[var(--text-tertiary)]">mm</span>
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                {dimensionsMm.y.toFixed(1)}
              </span>
            </div>

            <div className="px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-blue-500 font-bold">Z</span>
                <span className="text-[10px] text-[var(--text-tertiary)]">mm</span>
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                {dimensionsMm.z.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Telemetry 2x2 Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {/* Triangles */}
          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-0.5">
            <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wider block">
              Triangles
            </span>
            <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums block">
              {formatCount(triangleCount)}
            </span>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono tabular-nums block">
              {formatCount(vertexCount)} vertices
            </span>
          </div>

          {/* File Size */}
          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-0.5">
            <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wider block">
              File Size
            </span>
            <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums block">
              {formatFileSize(sizeBytes)}
            </span>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono block uppercase">
              {format} encoding
            </span>
          </div>

          {/* Volume */}
          {volumeMm3 !== undefined && (
            <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wider block">
                Enclosed Volume
              </span>
              <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums block">
                {volumeCm3} cm³
              </span>
              <span className="text-[10px] text-[var(--text-secondary)] font-mono tabular-nums block">
                {formatCount(volumeMm3)} mm³
              </span>
            </div>
          )}

          {/* Surface Area */}
          {surfaceAreaMm2 !== undefined && (
            <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wider block">
                Surface Area
              </span>
              <span className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums block">
                {areaCm2} cm²
              </span>
              <span className="text-[10px] text-[var(--text-secondary)] font-mono tabular-nums block">
                {formatCount(surfaceAreaMm2)} mm²
              </span>
            </div>
          )}
        </div>

        {/* Assembly Parts Breakdown Tree */}
        {model.isAssembly && model.parts && model.parts.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <button
              type="button"
              onClick={() => setIsPartsExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs text-[var(--text-primary)] font-semibold hover:text-[var(--accent-primary)] transition-colors select-none"
            >
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Assembly Parts Breakdown</span>
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-[var(--text-tertiary)] font-normal">
                  {model.parts.length} components
                </span>
                {isPartsExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                )}
              </div>
            </button>

            {isPartsExpanded && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                {/* All Parts / Platter option */}
                {onRestoreAssembly && (
                  <div
                    onClick={onRestoreAssembly}
                    className={`p-2 rounded-lg border transition-colors flex items-center justify-between text-xs cursor-pointer ${
                      !activePartId
                        ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] font-semibold"
                        : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="font-medium text-[11px] text-[var(--text-primary)]">All Parts (Platter)</span>
                    </div>
                    {!activePartId && (
                      <Badge variant="accent" label="Active" size="xs" />
                    )}
                  </div>
                )}

                {model.parts.map((part, index) => {
                  const isPartActive = activePartId === part.id;
                  return (
                    <div
                      key={part.id || index}
                      className={`p-2 rounded-lg border transition-colors flex items-center justify-between text-xs ${
                        isPartActive
                          ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] ring-1 ring-[var(--accent-primary)]/40"
                          : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] hover:border-[var(--accent-border)]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-[var(--text-primary)] truncate text-[11px] capitalize flex items-center gap-1.5">
                          <span>{part.name}</span>
                          {isPartActive && (
                            <Badge variant="accent" label="Isolated" size="xs" />
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--text-tertiary)] font-mono flex items-center gap-2 mt-0.5">
                          <span>{formatCount(part.triangleCount)} ▲</span>
                          {part.dimensionsMm && (
                            <span>· {part.dimensionsMm.x.toFixed(0)}×{part.dimensionsMm.y.toFixed(0)}×{part.dimensionsMm.z.toFixed(0)}mm</span>
                          )}
                        </div>
                      </div>
                      {onSelectPart && (
                        <button
                          type="button"
                          onClick={() => onSelectPart(part)}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 ml-2 transition-colors cursor-pointer border ${
                            isPartActive
                              ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                              : "bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)]"
                          }`}
                        >
                          {isPartActive ? "Viewing" : "Inspect"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Technical Notice */}
        <div className="p-2.5 bg-[var(--bg-surface-inset)] rounded-md border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] leading-relaxed flex items-start gap-2 font-mono">
          <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <span>Scale: 1 unit = 1.0 mm (standard 3D slicer convention). Valid for watertight shells.</span>
        </div>
      </CardContent>
    </Card>
  );
}
