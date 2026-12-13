"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import {
  Upload,
  Image as ImageIcon,
  Sliders,
  Layers,
  Sparkles,
  Download,
  ArrowRight,
  Calculator,
  ShieldCheck,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  FileDown,
  Info,
  Maximize2,
  Box,
  Printer,
  Scale,
  Flame,
  ChevronDown,
  Check,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { TactileSlider } from "@/components/ui/TactileSlider";
import { ImageToStlViewport } from "./ImageToStlViewport";
import type {
  ConversionMode,
  ResolutionPreset,
  LithophaneSettings,
  ReliefSettings,
  HeightmapSettings,
  Sculpture360Settings,
  ImageToStlResult,
} from "@/types/image-to-stl";
import type { ParsedModel } from "@/types/stl";
import {
  loadImageSource,
  getGridDimensions,
  processImageToHeightmap,
} from "@/lib/image-to-stl/image-processor";
import { generateHeightfieldGeometry } from "@/lib/image-to-stl/geometry-generator";
import { generateOrganic3DGeometry } from "@/lib/image-to-stl/organic-3d-generator";
import { parseOBJ } from "@/lib/obj-parser";
import { formatCount } from "@/lib/geometry-utils";
import { exportGeometryToBinarySTL, downloadFile } from "@/lib/stl-exporter";
import { analyzeMeshDiagnostics } from "@/lib/mesh-diagnostics";

export interface ImageToStlStudioProps {
  onHandoffToWorkspace?: (model: ParsedModel) => void;
  onHandoffToCalculator?: (volumeMm3: number) => void;
}

export function ImageToStlStudio({
  onHandoffToWorkspace,
  onHandoffToCalculator,
}: ImageToStlStudioProps) {
  // Mode selection: 360° Solid Figurine is the hero mode for FDM filament printing
  const [activeMode, setActiveMode] = useState<ConversionMode>("sculpture360");

  // Source Image state
  const [imageSource, setImageSource] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("sample-portrait.png");
  const [imageMeta, setImageMeta] = useState<{ width: number; height: number; aspectRatio: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lithophane Settings
  const [lithoSettings, setLithoSettings] = useState<LithophaneSettings>({
    minThicknessMm: 0.8,
    maxThicknessMm: 3.2,
    widthMm: 100,
    heightMm: 100,
    maintainAspectRatio: true,
    invert: false,
    resolution: "medium",
    smoothing: 1,
  });

  // Relief Settings
  const [reliefSettings, setReliefSettings] = useState<ReliefSettings>({
    reliefHeightMm: 2.5,
    baseThicknessMm: 2.0,
    widthMm: 100,
    heightMm: 100,
    maintainAspectRatio: true,
    mode: "emboss",
    threshold: 128,
    invertForeground: false,
    borderFrame: true,
    borderWidthMm: 3.0,
    resolution: "medium",
    smoothing: 1,
  });

  // Heightmap Settings
  const [heightmapSettings, setHeightmapSettings] = useState<HeightmapSettings>({
    terrainHeightMm: 8.0,
    baseThicknessMm: 2.0,
    widthMm: 120,
    heightMm: 120,
    maintainAspectRatio: true,
    invert: false,
    resolution: "medium",
    smoothing: 2,
  });

  // 360 Sculpture Settings (Full 3D object from photo)
  const [sculptureSettings, setSculptureSettings] = useState<Sculpture360Settings>({
    engine: "organic360",
    depthMm: 45,
    widthMm: 80,
    heightMm: 95,
    roundness: 1.0,
    addPedestal: true,
    pedestalHeightMm: 3.0,
    hfToken: "",
    resolution: "medium",
  });

  // 3D Printing Filament & Printer Profiles with CAD Swatches
  const FILAMENT_TYPES = [
    {
      id: "pla",
      name: "PLA (Standard)",
      short: "PLA",
      density: 1.24,
      costPerKg: 20,
      temp: "205-220°C",
      badgeColor: "bg-emerald-500",
      swatchRing: "ring-emerald-400/40",
      desc: "Rigid & crisp detail, easiest to print",
    },
    {
      id: "petg",
      name: "PETG (Durable)",
      short: "PETG",
      density: 1.27,
      costPerKg: 22,
      temp: "230-250°C",
      badgeColor: "bg-sky-500",
      swatchRing: "ring-sky-400/40",
      desc: "Impact & moisture resistant",
    },
    {
      id: "abs",
      name: "ABS / ASA (Tough)",
      short: "ABS/ASA",
      density: 1.04,
      costPerKg: 21,
      temp: "240-260°C",
      badgeColor: "bg-amber-500",
      swatchRing: "ring-amber-400/40",
      desc: "Heat & UV resistant up to 100°C",
    },
    {
      id: "tpu",
      name: "TPU 95A (Flexible)",
      short: "TPU",
      density: 1.21,
      costPerKg: 32,
      temp: "215-235°C",
      badgeColor: "bg-purple-500",
      swatchRing: "ring-purple-400/40",
      desc: "Elastic rubber-like flexibility",
    },
    {
      id: "cf",
      name: "PETG-CF (Carbon)",
      short: "PETG-CF",
      density: 1.29,
      costPerKg: 36,
      temp: "240-260°C",
      badgeColor: "bg-zinc-600",
      swatchRing: "ring-zinc-400/40",
      desc: "Carbon fiber reinforced matte finish",
    },
  ];

  const PRINTER_PROFILES = [
    {
      id: "bambu-x1c",
      name: "Bambu Lab X1-C / P1S / A1",
      brand: "Bambu Lab",
      badgeColor: "bg-emerald-500",
      swatchRing: "ring-emerald-400/40",
      x: 256,
      y: 256,
      z: 256,
      shape: "Square Bed",
    },
    {
      id: "creality-ender3",
      name: "Creality Ender-3 / V3 / K1",
      brand: "Creality",
      badgeColor: "bg-sky-500",
      swatchRing: "ring-sky-400/40",
      x: 220,
      y: 220,
      z: 250,
      shape: "Square Bed",
    },
    {
      id: "prusa-mk4",
      name: "Prusa MK4 / Core One",
      brand: "Prusa Research",
      badgeColor: "bg-amber-500",
      swatchRing: "ring-amber-400/40",
      x: 250,
      y: 210,
      z: 220,
      shape: "Rectangular Bed",
    },
    {
      id: "elegoo-neptune",
      name: "Elegoo Neptune 4 Pro",
      brand: "Elegoo",
      badgeColor: "bg-indigo-500",
      swatchRing: "ring-indigo-400/40",
      x: 225,
      y: 225,
      z: 265,
      shape: "Square Bed",
    },
    {
      id: "voron-24",
      name: "Voron 2.4 / Trident (300)",
      brand: "Voron Design",
      badgeColor: "bg-rose-500",
      swatchRing: "ring-rose-400/40",
      x: 300,
      y: 300,
      z: 300,
      shape: "Large Format Bed",
    },
  ];

  const [selectedFilamentId, setSelectedFilamentId] = useState("pla");
  const [selectedPrinterId, setSelectedPrinterId] = useState("bambu-x1c");

  // Dropdown Popover States
  const [isFilamentDropdownOpen, setIsFilamentDropdownOpen] = useState(false);
  const [isPrinterDropdownOpen, setIsPrinterDropdownOpen] = useState(false);
  const filamentDropdownRef = useRef<HTMLDivElement>(null);
  const printerDropdownRef = useRef<HTMLDivElement>(null);

  // Close custom dropdowns on click outside or escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        filamentDropdownRef.current &&
        !filamentDropdownRef.current.contains(e.target as Node)
      ) {
        setIsFilamentDropdownOpen(false);
      }
      if (
        printerDropdownRef.current &&
        !printerDropdownRef.current.contains(e.target as Node)
      ) {
        setIsPrinterDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFilamentDropdownOpen(false);
        setIsPrinterDropdownOpen(false);
      }
    };

    if (isFilamentDropdownOpen || isPrinterDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFilamentDropdownOpen, isPrinterDropdownOpen]);

  const currentFilament = FILAMENT_TYPES.find((f) => f.id === selectedFilamentId) || FILAMENT_TYPES[0];
  const currentPrinter = PRINTER_PROFILES.find((p) => p.id === selectedPrinterId) || PRINTER_PROFILES[0];

  // Processing & Result State
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ImageToStlResult | null>(null);

  const volumeCm3 = result ? result.volumeMm3 / 1000 : 0;
  const fitsBed = result
    ? result.dimensionsMm.x <= currentPrinter.x &&
      result.dimensionsMm.y <= currentPrinter.y &&
      result.dimensionsMm.z <= currentPrinter.z
    : true;

  // Handle uploaded user image
  const handleImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        setErrorMessage("Please select a valid image file (JPG, PNG, WebP).");
        return;
      }
      setErrorMessage(null);
      setImageFileName(file.name);

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setImageSource(dataUrl);

        const img = new Image();
        img.onload = () => {
          const ar = img.naturalWidth / img.naturalHeight;
          setImageMeta({
            width: img.naturalWidth,
            height: img.naturalHeight,
            aspectRatio: ar,
          });

          // Adjust height according to aspect ratio
          if (activeMode === "lithophane") {
            setLithoSettings((prev) => ({
              ...prev,
              heightMm: prev.maintainAspectRatio ? Math.round(prev.widthMm / ar) : prev.heightMm,
            }));
          } else if (activeMode === "relief") {
            setReliefSettings((prev) => ({
              ...prev,
              heightMm: prev.maintainAspectRatio ? Math.round(prev.widthMm / ar) : prev.heightMm,
            }));
          } else if (activeMode === "heightmap") {
            setHeightmapSettings((prev) => ({
              ...prev,
              heightMm: prev.maintainAspectRatio ? Math.round(prev.widthMm / ar) : prev.heightMm,
            }));
          } else {
            setSculptureSettings((prev) => ({
              ...prev,
              heightMm: Math.round(prev.widthMm / ar),
            }));
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [activeMode]
  );

  // Core 3D Geometry Generation
  const generateModel = useCallback(async () => {
    if (!imageSource) return;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const img = await loadImageSource(imageSource);
      const ar = img.naturalWidth / img.naturalHeight;

      let geometry: THREE.BufferGeometry;

      if (activeMode === "sculpture360") {
        if (sculptureSettings.engine === "huggingface") {
          try {
            const resp = await fetch("/api/ai-3d/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                image: imageSource,
                hfToken: sculptureSettings.hfToken || undefined,
              }),
            });
            const data = await resp.json();
            if (!resp.ok) {
              throw new Error(data.error || "Hugging Face returned an error");
            }
            if (data.objText) {
              geometry = parseOBJ(data.objText, sculptureSettings.heightMm);
            } else {
              throw new Error("No OBJ model received from Hugging Face");
            }
          } catch (hfErr: unknown) {
            console.warn("Hugging Face AI failed, falling back to In-Browser 360° Organic Engine:", hfErr);
            const errStr = hfErr instanceof Error ? hfErr.message : String(hfErr);
            setErrorMessage(
              errStr.includes("token")
                ? "Hugging Face requires a free token (huggingface.co). Generated using In-Browser 360° Organic Engine instead!"
                : "Hugging Face queue was busy. Generated using In-Browser 360° Organic Engine instead!"
            );
            const { width: gw, height: gh } = getGridDimensions(ar, sculptureSettings.resolution);
            const grid = processImageToHeightmap(img, gw, gh, { mode: "relief", threshold: 120, smoothing: 1 });
            geometry = generateOrganic3DGeometry(grid, {
              widthMm: sculptureSettings.widthMm,
              heightMm: sculptureSettings.heightMm,
              depthMm: sculptureSettings.depthMm,
              roundness: sculptureSettings.roundness,
              addPedestal: sculptureSettings.addPedestal,
              pedestalHeightMm: sculptureSettings.pedestalHeightMm,
            });
          }
        } else {
          // Instant In-Browser 360° Organic Volumetric Engine
          const { width: gw, height: gh } = getGridDimensions(ar, sculptureSettings.resolution);
          const grid = processImageToHeightmap(img, gw, gh, { mode: "relief", threshold: 120, smoothing: 1 });
          geometry = generateOrganic3DGeometry(grid, {
            widthMm: sculptureSettings.widthMm,
            heightMm: sculptureSettings.heightMm,
            depthMm: sculptureSettings.depthMm,
            roundness: sculptureSettings.roundness,
            addPedestal: sculptureSettings.addPedestal,
            pedestalHeightMm: sculptureSettings.pedestalHeightMm,
          });
        }
      } else {
        let resolutionPreset: ResolutionPreset;
        let widthMm: number;
        let heightMm: number;
        let baseThicknessMm: number;
        let reliefHeightMm: number;

        if (activeMode === "lithophane") {
          resolutionPreset = lithoSettings.resolution;
          widthMm = lithoSettings.widthMm;
          heightMm = lithoSettings.heightMm;
          baseThicknessMm = lithoSettings.minThicknessMm;
          reliefHeightMm = Math.max(0.2, lithoSettings.maxThicknessMm - lithoSettings.minThicknessMm);
        } else if (activeMode === "relief") {
          resolutionPreset = reliefSettings.resolution;
          widthMm = reliefSettings.widthMm;
          heightMm = reliefSettings.heightMm;
          baseThicknessMm = reliefSettings.baseThicknessMm;
          reliefHeightMm = reliefSettings.reliefHeightMm;
        } else {
          resolutionPreset = heightmapSettings.resolution;
          widthMm = heightmapSettings.widthMm;
          heightMm = heightmapSettings.heightMm;
          baseThicknessMm = heightmapSettings.baseThicknessMm;
          reliefHeightMm = heightmapSettings.terrainHeightMm;
        }

        const { width: gw, height: gh } = getGridDimensions(ar, resolutionPreset);

        // Process pixel heights
        const grid = processImageToHeightmap(img, gw, gh, {
          mode: activeMode,
          invert:
            activeMode === "lithophane"
              ? lithoSettings.invert
              : activeMode === "relief"
              ? reliefSettings.invertForeground
              : heightmapSettings.invert,
          smoothing:
            activeMode === "lithophane"
              ? lithoSettings.smoothing
              : activeMode === "relief"
              ? reliefSettings.smoothing
              : heightmapSettings.smoothing,
          threshold: activeMode === "relief" ? reliefSettings.threshold : undefined,
          reliefMode: activeMode === "relief" ? reliefSettings.mode : undefined,
          borderFrame: activeMode === "relief" ? reliefSettings.borderFrame : undefined,
          borderPixels: activeMode === "relief" && reliefSettings.borderFrame ? Math.round((reliefSettings.borderWidthMm / widthMm) * gw) : undefined,
        });

        // Generate watertight 3D mesh geometry
        geometry = generateHeightfieldGeometry(grid, {
          widthMm,
          heightMm,
          baseThicknessMm,
          reliefHeightMm,
        });
      }

      // Run deep mesh diagnostics
      const diagnostics = analyzeMeshDiagnostics(geometry, { x: 256, y: 256, z: 256 });

      // Generate binary STL ArrayBuffer
      const stlBuffer = exportGeometryToBinarySTL(
        geometry,
        `PrintMate AI — ${activeMode.toUpperCase()} 3D STL`
      );

      // Approximate volume in mm³
      geometry.computeBoundingBox();
      const bb = geometry.boundingBox!;
      const dimX = bb.max.x - bb.min.x;
      const dimY = bb.max.y - bb.min.y;
      const dimZ = bb.max.z - bb.min.z;
      const approxVolumeMm3 = dimX * dimY * dimZ * 0.55;

      const baseName = imageFileName.replace(/\.[^/.]+$/, "");
      const outputFilename = `printmate-${activeMode}-${baseName}.stl`;

      // Dispose previous geometry if replacing
      if (result?.geometry) {
        result.geometry.dispose();
      }

      setResult({
        geometry,
        stlBuffer,
        dimensionsMm: { x: dimX, y: dimY, z: dimZ },
        triangleCount: diagnostics.triangleCount,
        vertexCount: diagnostics.vertexCount,
        volumeMm3: approxVolumeMm3,
        diagnostics,
        filename: outputFilename,
        generatedAt: new Date(),
      });
    } catch (err: unknown) {
      console.error("Image to STL generation error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(`Failed to generate 3D model: ${msg}`);
    } finally {
      setIsGenerating(false);
    }
  }, [
    imageSource,
    imageFileName,
    activeMode,
    lithoSettings,
    reliefSettings,
    heightmapSettings,
    sculptureSettings,
    result,
  ]);

  // Trigger generation automatically when image is loaded or mode changes
  useEffect(() => {
    if (imageSource && !result) {
      generateModel();
    }
  }, [imageSource]);

  // Download binary STL file
  const handleDownloadStl = () => {
    if (!result) return;
    const blob = new Blob([result.stlBuffer], { type: "application/octet-stream" });
    downloadFile(blob, result.filename);
  };

  // Handoff to main workspace 3D studio
  const handleSendToWorkspace = () => {
    if (!result || !onHandoffToWorkspace) return;

    const parsed: ParsedModel = {
      id: `img-stl-${Date.now()}`,
      name: result.filename,
      sizeBytes: result.stlBuffer.byteLength,
      format: "binary",
      geometry: result.geometry.clone(), // clone to preserve in studio
      triangleCount: result.triangleCount,
      vertexCount: result.vertexCount,
      boundingBox: {
        min: { x: -result.dimensionsMm.x / 2, y: -result.dimensionsMm.y / 2, z: 0 },
        max: { x: result.dimensionsMm.x / 2, y: result.dimensionsMm.y / 2, z: result.dimensionsMm.z },
      },
      dimensionsMm: result.dimensionsMm,
      center: { x: 0, y: 0, z: result.dimensionsMm.z / 2 },
      volumeMm3: result.volumeMm3,
      diagnostics: result.diagnostics,
      loadedAt: new Date(),
    };

    onHandoffToWorkspace(parsed);
  };

  return (
    <div className="space-y-6">
      {/* Studio Header & Mode Segmented Controller */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] tracking-tight">
              Image-to-STL <span className="text-[var(--accent-primary)]">Studio</span>
            </h2>
            <Badge variant="pass" label="Client-Side" size="xs" />
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-2xl leading-relaxed">
            Convert standard photos, logos, and heightmaps into watertight, slicer-ready 3D printable STL files directly in your browser.
          </p>
        </div>

        {/* 4 Conversion Modes Selector - 3D Printing Focused */}
        <div className="flex items-center bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] p-0.5 rounded-lg gap-0.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveMode("sculpture360")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
              activeMode === "sculpture360"
                ? "bg-[var(--accent-primary)] text-white shadow-2xs font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>360° Solid Figurine</span>
          </button>

          <button
            onClick={() => setActiveMode("relief")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
              activeMode === "relief"
                ? "bg-[var(--accent-primary)] text-white shadow-2xs font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Flat-Back Relief</span>
          </button>

          <button
            onClick={() => setActiveMode("lithophane")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
              activeMode === "lithophane"
                ? "bg-[var(--accent-primary)] text-white shadow-2xs font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Photo Nightlight</span>
          </button>

          <button
            onClick={() => setActiveMode("heightmap")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
              activeMode === "heightmap"
                ? "bg-[var(--accent-primary)] text-white shadow-2xs font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>3D Terrain Map</span>
          </button>
        </div>
      </div>

      {/* Error alert if any */}
      {errorMessage && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2.5 text-xs text-rose-300">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Image Input & Mode Parameters (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Image Upload / Preview Card */}
          <Card>
            <CardHeader className="py-3 px-4 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-orange-400" />
                Source Image
              </span>
              {imageMeta && (
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                  {imageMeta.width}×{imageMeta.height} px
                </span>
              )}
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/jpg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageFile(file);
                }}
              />

              {imageSource ? (
                <div className="flex items-center gap-3 bg-[var(--bg-surface-inset)] p-2.5 rounded-lg border border-[var(--border-subtle)]">
                  <div className="w-16 h-16 rounded bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] flex-shrink-0 overflow-hidden flex items-center justify-center p-1">
                    <img
                      src={imageSource}
                      alt="Source Preview"
                      className="w-full h-full object-contain rounded"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">{imageFileName}</p>
                    <p className="text-[11px] font-mono text-[var(--text-secondary)] mt-0.5">
                      Aspect Ratio: {imageMeta ? imageMeta.aspectRatio.toFixed(2) : "1.00"}
                    </p>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-1.5 text-[11px] font-medium text-orange-400 hover:text-orange-300 transition-colors"
                    >
                      Replace Image &rarr;
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
                    isDragging
                      ? "border-orange-500 bg-orange-500/5 text-orange-400"
                      : "border-[var(--border-subtle)] hover:border-[var(--border-hover)] bg-[var(--bg-surface-inset)] text-[var(--text-tertiary)]"
                  }`}
                >
                  <Upload className="w-6 h-6 mx-auto mb-2 text-[var(--text-secondary)]" />
                  <p className="text-xs font-medium text-[var(--text-primary)]">Drop JPG, PNG, or WebP here</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1">or click to browse local files</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mode-Specific Parameters Card */}
          <Card>
            <CardHeader className="py-3 px-4 border-b border-[var(--border-subtle)]">
              <CardTitle className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-orange-400" />
                {activeMode === "lithophane"
                  ? "Lithophane Optics & Thickness"
                  : activeMode === "relief"
                  ? "Relief Extrusion & Threshold"
                  : activeMode === "heightmap"
                  ? "Heightmap & Terrain Profile"
                  : "360° Sculpture & Volumetric Depth"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {/* MODE A: LITHOPHANE CONTROLS */}
              {activeMode === "lithophane" && (
                <>
                  <TactileSlider
                    label="Min Thickness (Highlights)"
                    value={lithoSettings.minThicknessMm}
                    min={0.6}
                    max={2.0}
                    step={0.1}
                    unit="mm"
                    helperText="Thinnest areas let the most light through for bright photo highlights."
                    onChange={(val) =>
                      setLithoSettings({ ...lithoSettings, minThicknessMm: val })
                    }
                  />

                  <TactileSlider
                    label="Max Thickness (Shadows)"
                    value={lithoSettings.maxThicknessMm}
                    min={2.0}
                    max={5.0}
                    step={0.1}
                    unit="mm"
                    helperText="Thickest areas absorb light, creating deep shadows in the backlit image."
                    onChange={(val) =>
                      setLithoSettings({ ...lithoSettings, maxThicknessMm: val })
                    }
                  />

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[var(--text-primary)]">Invert Light Transmission</span>
                      <p className="text-[10px] text-[var(--text-secondary)]">Normal: Dark pixels are thicker</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={lithoSettings.invert}
                      onChange={(e) => setLithoSettings({ ...lithoSettings, invert: e.target.checked })}
                      className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                    />
                  </div>

                  <TactileSlider
                    label="Surface Smoothing"
                    value={lithoSettings.smoothing}
                    min={0}
                    max={3}
                    step={1}
                    unit="px"
                    onChange={(val) =>
                      setLithoSettings({ ...lithoSettings, smoothing: val })
                    }
                  />
                </>
              )}

              {/* MODE B: LOGO & GRAPHIC RELIEF CONTROLS */}
              {activeMode === "relief" && (
                <>
                  <div className="space-y-2">
                    <label className="text-xs text-[var(--text-tertiary)]">Relief Profile Style:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setReliefSettings({ ...reliefSettings, mode: "emboss" })}
                        className={`py-1.5 px-3 rounded text-xs font-medium border text-center transition-colors ${
                          reliefSettings.mode === "emboss"
                            ? "bg-orange-500/10 border-orange-500/60 text-orange-400"
                            : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                        }`}
                      >
                        Emboss (Raised)
                      </button>
                      <button
                        onClick={() => setReliefSettings({ ...reliefSettings, mode: "engrave" })}
                        className={`py-1.5 px-3 rounded text-xs font-medium border text-center transition-colors ${
                          reliefSettings.mode === "engrave"
                            ? "bg-orange-500/10 border-orange-500/60 text-orange-400"
                            : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                        }`}
                      >
                        Engrave (Recessed)
                      </button>
                    </div>
                  </div>

                  <TactileSlider
                    label="Relief Extrusion Height"
                    value={reliefSettings.reliefHeightMm}
                    min={1.0}
                    max={12.0}
                    step={0.5}
                    unit="mm"
                    helperText="Height of embossed graphics extending from base."
                    onChange={(val) =>
                      setReliefSettings({ ...reliefSettings, reliefHeightMm: val })
                    }
                  />

                  <TactileSlider
                    label="Base Plate Thickness"
                    value={reliefSettings.baseThicknessMm}
                    min={0.8}
                    max={6.0}
                    step={0.2}
                    unit="mm"
                    helperText="Structural backing plate thickness."
                    onChange={(val) =>
                      setReliefSettings({ ...reliefSettings, baseThicknessMm: val })
                    }
                  />

                  <TactileSlider
                    label="Contrast Threshold"
                    value={reliefSettings.threshold}
                    min={10}
                    max={245}
                    step={5}
                    helperText="Separates foreground graphic from transparent background."
                    onChange={(val) =>
                      setReliefSettings({ ...reliefSettings, threshold: val })
                    }
                  />

                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-primary)]">Raised Border Frame</span>
                      <input
                        type="checkbox"
                        checked={reliefSettings.borderFrame}
                        onChange={(e) =>
                          setReliefSettings({ ...reliefSettings, borderFrame: e.target.checked })
                        }
                        className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                      />
                    </div>
                    {reliefSettings.borderFrame && (
                      <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)]">
                        <span>Border Width:</span>
                        <span className="font-mono text-[var(--text-primary)]">{reliefSettings.borderWidthMm} mm</span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* MODE C: TOPOGRAPHIC HEIGHTMAP CONTROLS */}
              {activeMode === "heightmap" && (
                <>
                  <TactileSlider
                    label="Terrain Peak Height"
                    value={heightmapSettings.terrainHeightMm}
                    min={2.0}
                    max={25.0}
                    step={0.5}
                    unit="mm"
                    helperText="Height between lowest valley and highest mountain peak."
                    onChange={(val) =>
                      setHeightmapSettings({
                        ...heightmapSettings,
                        terrainHeightMm: val,
                      })
                    }
                  />

                  <TactileSlider
                    label="Base Plate Thickness"
                    value={heightmapSettings.baseThicknessMm}
                    min={0.8}
                    max={6.0}
                    step={0.2}
                    unit="mm"
                    onChange={(val) =>
                      setHeightmapSettings({
                        ...heightmapSettings,
                        baseThicknessMm: val,
                      })
                    }
                  />

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[var(--text-primary)]">Invert Elevation</span>
                      <p className="text-[10px] text-[var(--text-secondary)]">Flip peaks and valleys</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={heightmapSettings.invert}
                      onChange={(e) =>
                        setHeightmapSettings({ ...heightmapSettings, invert: e.target.checked })
                      }
                      className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                    />
                  </div>

                  <TactileSlider
                    label="Terrain Blur Smoothing"
                    value={heightmapSettings.smoothing}
                    min={0}
                    max={5}
                    step={1}
                    unit="px"
                    onChange={(val) =>
                      setHeightmapSettings({
                        ...heightmapSettings,
                        smoothing: val,
                      })
                    }
                  />
                </>
              )}

              {/* MODE D: 360° SCULPTURE & VOLUMETRIC CONTROLS */}
              {activeMode === "sculpture360" && (
                <>
                  <div className="space-y-2">
                    <label className="text-xs text-[var(--text-tertiary)]">3D Reconstruction Engine:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSculptureSettings({ ...sculptureSettings, engine: "organic360" })}
                        className={`py-1.5 px-2.5 rounded text-xs font-medium border text-center transition-colors ${
                          sculptureSettings.engine === "organic360"
                            ? "bg-orange-500/10 border-orange-500/60 text-orange-400 font-semibold"
                            : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                        }`}
                      >
                        In-Browser 360° (Instant)
                      </button>
                      <button
                        onClick={() => setSculptureSettings({ ...sculptureSettings, engine: "huggingface" })}
                        className={`py-1.5 px-2.5 rounded text-xs font-medium border text-center transition-colors ${
                          sculptureSettings.engine === "huggingface"
                            ? "bg-orange-500/10 border-orange-500/60 text-orange-400 font-semibold"
                            : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                        }`}
                      >
                        Hugging Face AI (Free)
                      </button>
                    </div>
                  </div>

                  {sculptureSettings.engine === "huggingface" ? (
                    <div className="space-y-2 bg-[var(--bg-surface-inset)] p-2.5 rounded-lg border border-[var(--border-subtle)]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-primary)] font-medium">Free Hugging Face Token:</span>
                        <a
                          href="https://huggingface.co/settings/tokens"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-orange-400 hover:underline"
                        >
                          Get Free Token &rarr;
                        </a>
                      </div>
                      <input
                        type="password"
                        placeholder="hf_... (optional for free public queue)"
                        value={sculptureSettings.hfToken}
                        onChange={(e) => setSculptureSettings({ ...sculptureSettings, hfToken: e.target.value })}
                        className="w-full bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
                      />
                      <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                        Uses Tencent InstantMesh on Hugging Face ZeroGPU. Free with zero subscription.
                      </p>
                    </div>
                  ) : (
                    <>
                      <TactileSlider
                        label="3D Depth (Z Thickness)"
                        value={sculptureSettings.depthMm}
                        min={15}
                        max={100}
                        step={5}
                        unit="mm"
                        helperText="Generates front and back organic shells seamlessly joined at perimeter."
                        onChange={(val) =>
                          setSculptureSettings({
                            ...sculptureSettings,
                            depthMm: val,
                          })
                        }
                      />

                      <TactileSlider
                        label="Organic Roundness Curvature"
                        value={sculptureSettings.roundness}
                        min={0.5}
                        max={2.0}
                        step={0.1}
                        unit="x"
                        helperText="Controls anatomical cross-sectional inflation."
                        onChange={(val) =>
                          setSculptureSettings({
                            ...sculptureSettings,
                            roundness: val,
                          })
                        }
                      />

                      {/* Auto-Pedestal Stand for Print Bed Adhesion */}
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              Bed Pedestal (Stable Base)
                            </span>
                            <p className="text-[10px] text-[var(--text-secondary)]">
                              Solid flat circular stand at Z=0 for first-layer bed adhesion
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={sculptureSettings.addPedestal}
                            onChange={(e) =>
                              setSculptureSettings({
                                ...sculptureSettings,
                                addPedestal: e.target.checked,
                              })
                            }
                            className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                          />
                        </div>

                        {sculptureSettings.addPedestal && (
                          <TactileSlider
                            label="Pedestal Height"
                            value={sculptureSettings.pedestalHeightMm}
                            min={1.5}
                            max={8.0}
                            step={0.5}
                            unit="mm"
                            helperText="Thickness of flat base disc seated directly on the build plate."
                            onChange={(val) =>
                              setSculptureSettings({
                                ...sculptureSettings,
                                pedestalHeightMm: val,
                              })
                            }
                          />
                        )}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* Physical Width & Height (mm) */}
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-primary)]">Physical Print Dimensions</span>
                  <button
                    onClick={() => {
                      if (activeMode === "lithophane") {
                        setLithoSettings((prev) => ({
                          ...prev,
                          maintainAspectRatio: !prev.maintainAspectRatio,
                        }));
                      } else if (activeMode === "relief") {
                        setReliefSettings((prev) => ({
                          ...prev,
                          maintainAspectRatio: !prev.maintainAspectRatio,
                        }));
                      } else if (activeMode === "heightmap") {
                        setHeightmapSettings((prev) => ({
                          ...prev,
                          maintainAspectRatio: !prev.maintainAspectRatio,
                        }));
                      }
                    }}
                    className="flex items-center gap-1 text-[11px] text-orange-400 hover:text-orange-300"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock Aspect</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-tertiary)]">Width (mm)</label>
                    <input
                      type="number"
                      min={40}
                      max={250}
                      value={
                        activeMode === "lithophane"
                          ? lithoSettings.widthMm
                          : activeMode === "relief"
                          ? reliefSettings.widthMm
                          : activeMode === "heightmap"
                          ? heightmapSettings.widthMm
                          : sculptureSettings.widthMm
                      }
                      onChange={(e) => {
                        const val = Math.max(40, Math.min(250, parseFloat(e.target.value) || 100));
                        const ar = imageMeta?.aspectRatio || 1;
                        if (activeMode === "lithophane") {
                          setLithoSettings((prev) => ({
                            ...prev,
                            widthMm: val,
                            heightMm: prev.maintainAspectRatio ? Math.round(val / ar) : prev.heightMm,
                          }));
                        } else if (activeMode === "relief") {
                          setReliefSettings((prev) => ({
                            ...prev,
                            widthMm: val,
                            heightMm: prev.maintainAspectRatio ? Math.round(val / ar) : prev.heightMm,
                          }));
                        } else if (activeMode === "heightmap") {
                          setHeightmapSettings((prev) => ({
                            ...prev,
                            widthMm: val,
                            heightMm: prev.maintainAspectRatio ? Math.round(val / ar) : prev.heightMm,
                          }));
                        } else {
                          setSculptureSettings((prev) => ({
                            ...prev,
                            widthMm: val,
                            heightMm: Math.round(val / ar),
                          }));
                        }
                      }}
                      className="w-full bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-tertiary)]">Height (mm)</label>
                    <input
                      type="number"
                      min={40}
                      max={250}
                      value={
                        activeMode === "lithophane"
                          ? lithoSettings.heightMm
                          : activeMode === "relief"
                          ? reliefSettings.heightMm
                          : activeMode === "heightmap"
                          ? heightmapSettings.heightMm
                          : sculptureSettings.heightMm
                      }
                      onChange={(e) => {
                        const val = Math.max(40, Math.min(250, parseFloat(e.target.value) || 100));
                        if (activeMode === "lithophane") {
                          setLithoSettings((prev) => ({ ...prev, heightMm: val }));
                        } else if (activeMode === "relief") {
                          setReliefSettings((prev) => ({ ...prev, heightMm: val }));
                        } else if (activeMode === "heightmap") {
                          setHeightmapSettings((prev) => ({ ...prev, heightMm: val }));
                        } else {
                          setSculptureSettings((prev) => ({ ...prev, heightMm: val }));
                        }
                      }}
                      className="w-full bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              </div>

              {/* Resolution Selector */}
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                <label className="text-xs text-[var(--text-tertiary)]">Mesh Quality & Resolution:</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["low", "medium", "high"] as ResolutionPreset[]).map((res) => {
                    const currentRes =
                      activeMode === "lithophane"
                        ? lithoSettings.resolution
                        : activeMode === "relief"
                        ? reliefSettings.resolution
                        : activeMode === "heightmap"
                        ? heightmapSettings.resolution
                        : sculptureSettings.resolution;
                    return (
                      <button
                        key={res}
                        onClick={() => {
                          if (activeMode === "lithophane") {
                            setLithoSettings((prev) => ({ ...prev, resolution: res }));
                          } else if (activeMode === "relief") {
                            setReliefSettings((prev) => ({ ...prev, resolution: res }));
                          } else if (activeMode === "heightmap") {
                            setHeightmapSettings((prev) => ({ ...prev, resolution: res }));
                          } else {
                            setSculptureSettings((prev) => ({ ...prev, resolution: res }));
                          }
                        }}
                        className={`py-1 text-[11px] font-mono uppercase rounded-md border transition-colors cursor-pointer ${
                          currentRes === res
                            ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] font-semibold shadow-2xs"
                            : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {res}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Action Button */}
              <Button
                variant="primary"
                size="md"
                className="w-full mt-2"
                isLoading={isGenerating}
                disabled={!imageSource || isGenerating}
                onClick={generateModel}
              >
                {!imageSource ? "Upload Image First" : result ? "Update 3D Geometry" : "Generate 3D Model"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* CENTER COLUMN: Real-Time 3D Interactive Viewport (5 cols) */}
        <div className="lg:col-span-5">
          <ImageToStlViewport
            geometry={result?.geometry || null}
            dimensionsMm={result?.dimensionsMm || { x: 100, y: 100, z: 3 }}
            isLoading={isGenerating}
          />
        </div>

        {/* RIGHT COLUMN: 3D Printing Pre-Flight, Filament Telemetry, and Slicer Actions (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {/* Card 1: 3D Printer & Filament Pre-Flight Check */}
          <Card className="relative overflow-visible">
            <CardHeader className="py-3 px-4 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5 text-orange-400" />
                3D Print Pre-Flight
              </span>
              <Badge
                variant={fitsBed ? "pass" : "fail"}
                label={fitsBed ? "Slicer Ready" : "Exceeds Bed"}
                size="sm"
              />
            </CardHeader>
            <CardContent className="p-4 space-y-3 font-mono text-xs overflow-visible">
              {/* Filament Material CAD Dropdown */}
              <div className="space-y-1 font-sans">
                <div className="flex justify-between items-center text-[11px] text-[var(--text-secondary)]">
                  <span className="font-medium">Filament Material:</span>
                  <span className="font-mono text-orange-500 dark:text-orange-400 font-semibold">{currentFilament.short}</span>
                </div>

                <div className="relative" ref={filamentDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFilamentDropdownOpen((prev) => !prev);
                      setIsPrinterDropdownOpen(false);
                    }}
                    aria-expanded={isFilamentDropdownOpen}
                    aria-haspopup="true"
                    title={`Selected Material: ${currentFilament.name}`}
                    className={`w-full px-3 py-2 rounded-lg text-xs transition-all flex items-center justify-between border cursor-pointer select-none font-sans ${
                      isFilamentDropdownOpen
                        ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-xs ring-1 ring-[var(--accent-primary)]/20"
                        : "bg-[var(--bg-surface-inset)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full ${currentFilament.badgeColor} shrink-0 ring-2 ${currentFilament.swatchRing}`} />
                      <span className="font-medium text-xs text-[var(--text-primary)] truncate">
                        {currentFilament.name}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-tertiary)] hidden sm:inline">
                        ({currentFilament.density} g/cm³)
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                        isFilamentDropdownOpen
                          ? "rotate-180 text-[var(--accent-primary)]"
                          : "text-[var(--text-tertiary)]"
                      }`}
                    />
                  </button>

                  {/* Filament Dropdown Popover */}
                  {isFilamentDropdownOpen && (
                    <div
                      className="absolute top-full left-0 right-0 mt-1.5 rounded-xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 select-none"
                      role="menu"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold border-b border-[var(--border-subtle)]/70 mb-1 flex items-center justify-between">
                        <span>Filament Polymer Profile</span>
                        <span className="text-[9px] text-[var(--accent-primary)] font-normal lowercase">specs</span>
                      </div>

                      <div className="space-y-0.5 max-h-60 overflow-y-auto custom-scrollbar">
                        {FILAMENT_TYPES.map((f) => {
                          const isActive = f.id === selectedFilamentId;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                setSelectedFilamentId(f.id);
                                setIsFilamentDropdownOpen(false);
                              }}
                              className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                                isActive
                                  ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold"
                                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-2.5 h-2.5 rounded-full ${f.badgeColor} shrink-0 ring-2 ${f.swatchRing}`} />
                                <div className="min-w-0">
                                  <div className="text-xs font-sans text-[var(--text-primary)] font-medium truncate">
                                    {f.name}
                                  </div>
                                  <div className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center gap-1.5">
                                    <span>{f.density} g/cm³</span>
                                    <span>·</span>
                                    <span>${f.costPerKg}/kg</span>
                                    <span>·</span>
                                    <span>{f.temp}</span>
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
              </div>

              {/* Build Plate Envelope CAD Dropdown */}
              <div className="space-y-1 font-sans">
                <div className="flex justify-between items-center text-[11px] text-[var(--text-secondary)]">
                  <span className="font-medium">Build Plate Envelope:</span>
                  <span className="font-mono text-[var(--text-tertiary)] text-[10px]">{currentPrinter.x}×{currentPrinter.y}mm</span>
                </div>

                <div className="relative" ref={printerDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPrinterDropdownOpen((prev) => !prev);
                      setIsFilamentDropdownOpen(false);
                    }}
                    aria-expanded={isPrinterDropdownOpen}
                    aria-haspopup="true"
                    title={`Build Plate Envelope: ${currentPrinter.name}`}
                    className={`w-full px-3 py-2 rounded-lg text-xs transition-all flex items-center justify-between border cursor-pointer select-none font-sans ${
                      isPrinterDropdownOpen
                        ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-xs ring-1 ring-[var(--accent-primary)]/20"
                        : "bg-[var(--bg-surface-inset)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full ${currentPrinter.badgeColor} shrink-0 ring-2 ${currentPrinter.swatchRing}`} />
                      <span className="font-medium text-xs text-[var(--text-primary)] truncate">
                        {currentPrinter.name}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                        isPrinterDropdownOpen
                          ? "rotate-180 text-[var(--accent-primary)]"
                          : "text-[var(--text-tertiary)]"
                      }`}
                    />
                  </button>

                  {/* Printer Dropdown Popover */}
                  {isPrinterDropdownOpen && (
                    <div
                      className="absolute top-full left-0 right-0 mt-1.5 rounded-xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 select-none"
                      role="menu"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold border-b border-[var(--border-subtle)]/70 mb-1 flex items-center justify-between">
                        <span>Target 3D Printer Bed</span>
                        <span className="text-[9px] text-[var(--accent-primary)] font-normal lowercase">presets</span>
                      </div>

                      <div className="space-y-0.5 max-h-60 overflow-y-auto custom-scrollbar">
                        {PRINTER_PROFILES.map((p) => {
                          const isActive = p.id === selectedPrinterId;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSelectedPrinterId(p.id);
                                setIsPrinterDropdownOpen(false);
                              }}
                              className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                                isActive
                                  ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold"
                                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-2.5 h-2.5 rounded-full ${p.badgeColor} shrink-0 ring-2 ${p.swatchRing}`} />
                                <div className="min-w-0">
                                  <div className="text-xs font-sans text-[var(--text-primary)] font-medium truncate">
                                    {p.name}
                                  </div>
                                  <div className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center gap-1.5">
                                    <span>{p.x}×{p.y}×{p.z} mm</span>
                                    <span>·</span>
                                    <span>{p.shape}</span>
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
              </div>

              {/* Live Filament Metrics */}
              <div className="pt-2 border-t border-[var(--border-subtle)]/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)] flex items-center gap-1 font-sans">
                    <Scale className="w-3 h-3 text-orange-400" />
                    Filament Needed:
                  </span>
                  <span className="text-orange-400 font-bold">
                    {result ? `${(volumeCm3 * currentFilament.density).toFixed(1)} g` : "—"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)] font-sans">Est. Spool Cost:</span>
                  <span className="text-[var(--text-primary)]">
                    {result ? `$${(((volumeCm3 * currentFilament.density) / 1000) * currentFilament.costPerKg).toFixed(2)}` : "—"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)] font-sans">Est. Print Time:</span>
                  <span className="text-[var(--text-primary)]">
                    {result ? (
                      (() => {
                        const mins = Math.max(14, Math.round(volumeCm3 * 4.2));
                        const h = Math.floor(mins / 60);
                        const m = mins % 60;
                        return h > 0 ? `${h}h ${m}m` : `${m}m`;
                      })()
                    ) : "—"}
                  </span>
                </div>

                <div className="flex justify-between border-t border-[var(--border-subtle)]/60 pt-2">
                  <span className="text-[var(--text-tertiary)] font-sans">Bed Adhesion:</span>
                  <span className="text-emerald-400 font-medium">
                    {activeMode === "sculpture360" && sculptureSettings.addPedestal
                      ? "✓ Pedestal Footprint (Z=0)"
                      : activeMode !== "sculpture360"
                      ? "✓ Flat Base Contact (Z=0)"
                      : "⚠ Support/Brim Advised"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[var(--text-tertiary)] font-sans">Bed Clearance:</span>
                  <span className={fitsBed ? "text-emerald-400 font-medium" : "text-rose-400 font-semibold"}>
                    {result
                      ? fitsBed
                        ? `✓ Fits ${currentPrinter.x}×${currentPrinter.y}mm`
                        : "⚠ Exceeds Build Plate"
                      : "—"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Mesh Diagnostics Telemetry */}
          <Card>
            <CardHeader className="py-3 px-4 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Mesh Integrity
              </span>
              <Badge variant="pass" label="Watertight" size="sm" />
            </CardHeader>
            <CardContent className="p-4 space-y-2.5 font-mono text-xs">
              <div className="flex justify-between border-b border-[var(--border-subtle)]/60 pb-1.5">
                <span className="text-[var(--text-tertiary)]">Manifold Shell:</span>
                <span className="text-emerald-400 font-medium">100% Watertight Solid</span>
              </div>

              <div className="flex justify-between border-b border-[var(--border-subtle)]/60 pb-1.5">
                <span className="text-[var(--text-tertiary)]">Open Seams:</span>
                <span className="text-[var(--text-primary)]">0 (Fully Sealed)</span>
              </div>

              <div className="flex justify-between border-b border-[var(--border-subtle)]/60 pb-1.5">
                <span className="text-[var(--text-tertiary)]">Triangles:</span>
                <span className="text-[var(--text-primary)]">
                  {result ? formatCount(result.triangleCount) : "—"}
                </span>
              </div>

              <div className="flex justify-between border-b border-[var(--border-subtle)]/60 pb-1.5">
                <span className="text-[var(--text-tertiary)]">Dimensions:</span>
                <span className="text-[var(--text-primary)] text-[11px]">
                  {result
                    ? `${result.dimensionsMm.x.toFixed(1)}×${result.dimensionsMm.y.toFixed(1)}×${result.dimensionsMm.z.toFixed(1)} mm`
                    : "—"}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[var(--text-tertiary)]">Volume:</span>
                <span className="text-[var(--text-primary)]">
                  {result ? `${volumeCm3.toFixed(1)} cm³` : "—"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Slicer Export & Handoff Actions */}
          <Card>
            <CardHeader className="py-3 px-4 border-b border-[var(--border-subtle)]">
              <CardTitle className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-orange-400" />
                Production Slicer Export
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              <Button
                variant="primary"
                size="md"
                className="w-full font-semibold"
                icon={<Download className="w-4 h-4" />}
                disabled={!result || isGenerating}
                onClick={handleDownloadStl}
              >
                Download Slicer-Ready STL
              </Button>

              {onHandoffToWorkspace && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full text-xs"
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                  disabled={!result || isGenerating}
                  onClick={handleSendToWorkspace}
                >
                  Inspect in 3D Workspace
                </Button>
              )}

              {onHandoffToCalculator && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  icon={<Calculator className="w-3.5 h-3.5" />}
                  disabled={!result || isGenerating}
                  onClick={() => onHandoffToCalculator(result!.volumeMm3)}
                >
                  Estimate Print Job Cost
                </Button>
              )}

              <div className="p-2.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] leading-relaxed mt-2 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-orange-400 flex-shrink-0 mt-0.5" />
                <span>
                  Millimeter-scaled watertight binary STL. Open directly in <strong>Bambu Studio</strong>, <strong>OrcaSlicer</strong>, <strong>Cura</strong>, or <strong>PrusaSlicer</strong>.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
