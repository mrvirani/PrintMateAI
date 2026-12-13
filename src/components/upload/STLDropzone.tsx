"use client";

import React, { useState, useRef, useCallback } from "react";
import { UploadCloud, ShieldCheck, FileCode, AlertTriangle, RefreshCw, X } from "lucide-react";
import { validateSTLFile } from "@/lib/stl-parser";
import { formatFileSize } from "@/lib/geometry-utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export interface STLDropzoneProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
  currentFileName?: string;
  currentFileSize?: number;
  currentFormat?: "ascii" | "binary" | "3mf";
  onClearFile?: () => void;
}

export function STLDropzone({
  onFileSelect,
  isLoading = false,
  currentFileName,
  currentFileSize,
  currentFormat,
  onClearFile,
}: STLDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      setValidationError(null);
      if (!fileList || fileList.length === 0) return;

      const file = fileList[0];
      const validation = validateSTLFile({ name: file.name, size: file.size });

      if (!validation.valid) {
        setValidationError(validation.error || "Invalid STL file.");
        return;
      }

      onFileSelect(file);
    },
    [onFileSelect]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (isLoading) return;
    handleFiles(e.dataTransfer.files);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerPicker = () => {
    if (!isLoading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="w-full space-y-2 select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept=".stl,model/stl,application/sla,.3mf,model/3mf"
        onChange={handleFileInputChange}
        className="hidden"
        disabled={isLoading}
      />

      {currentFileName ? (
        /* High-density active model strip */
        <div className="px-4 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
              <FileCode className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate max-w-[220px] sm:max-w-md">
                  {currentFileName}
                </span>
                {currentFormat && (
                  <Badge
                    variant="neutral"
                    label={currentFormat.toUpperCase()}
                    icon={false}
                    size="xs"
                  />
                )}
              </div>
              {currentFileSize !== undefined && (
                <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                  {formatFileSize(currentFileSize)} · Loaded in Browser Memory
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="xs"
              icon={<RefreshCw className="w-3 h-3 text-[var(--text-secondary)]" />}
              onClick={triggerPicker}
              disabled={isLoading}
              title="Replace current model"
            >
              Replace
            </Button>
            {onClearFile && (
              <Button
                variant="danger"
                size="xs"
                icon={<X className="w-3 h-3" />}
                onClick={onClearFile}
                disabled={isLoading}
                title="Unload model from memory"
              >
                Unload
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* Clean technical dropzone - Enhanced */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerPicker}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerPicker();
            }
          }}
          className={`relative rounded-xl border border-dashed transition-all p-10 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
            isDragging
              ? "border-[var(--accent-primary)] bg-[var(--accent-subtle)] scale-[1.01] shadow-lg"
              : "border-[var(--border-subtle)] hover:border-[var(--border-hover)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)]"
          } ${isLoading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[var(--accent-primary)]/20 to-[var(--accent-primary)]/5 border border-[var(--accent-primary)]/30 text-[var(--accent-primary)] flex items-center justify-center mb-4 shadow-sm">
            <UploadCloud className="w-7 h-7" />
          </div>

          <p className="text-sm font-bold text-[var(--text-primary)] mb-2">
            Drop your STL or 3MF file here
          </p>
          
          <p className="text-xs text-[var(--text-secondary)] max-w-md mb-4">
            or <span className="text-[var(--accent-primary)] font-semibold underline cursor-pointer">browse your computer</span> to upload
          </p>

          <div className="flex items-center gap-4 justify-center w-full mb-5 px-4">
            <div className="h-px flex-1 bg-[var(--border-subtle)]"></div>
            <span className="text-[10px] text-[var(--text-tertiary)] font-mono uppercase tracking-wide">Supported</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]"></div>
          </div>

          <div className="flex flex-wrap gap-2 justify-center mb-5">
            <Badge variant="neutral" label="Binary STL" size="xs" />
            <Badge variant="neutral" label="ASCII STL" size="xs" />
            <Badge variant="neutral" label="3MF Model" size="xs" />
            <Badge variant="neutral" label="Up to 50 MB" size="xs" />
          </div>

          <div className="inline-flex items-center gap-2 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3.5 py-2 rounded-lg border border-emerald-500/20 font-mono">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% client-side processing • No data leaves your device</span>
          </div>
        </div>
      )}

      {validationError && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 font-mono">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
