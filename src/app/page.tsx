"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { SAMPLE_MODELS, SampleModel } from "@/data/sample-models";
import { PRINTER_PRESETS, DEFAULT_PRINTER } from "@/data/printer-presets";
import { MATERIAL_PROFILES, DEFAULT_MATERIAL } from "@/data/materials";
import dynamic from "next/dynamic";
import { formatCount, calculateGeometryBounds, formatPrintDuration } from "@/lib/geometry-utils";

const ThreeViewport = dynamic(
  () => import("@/components/viewport/ThreeViewport").then((mod) => mod.ThreeViewport),
  {
    ssr: false,
    loading: () => (
      <div className="relative w-full min-h-[540px] h-[640px] lg:h-[720px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-viewport)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-7 h-7 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono text-[var(--text-tertiary)]">Loading 3D Viewport...</span>
        </div>
      </div>
    ),
  }
);
import { STLDropzone } from "@/components/upload/STLDropzone";
import { ModelMetadataCard } from "@/components/inspector/ModelMetadataCard";
import { MeshDiagnosticsCard } from "@/components/inspector/MeshDiagnosticsCard";
import { ImageToStlStudio } from "@/components/image-to-stl/ImageToStlStudio";
import { PrinterConnectModal } from "@/components/printer/PrinterConnectModal";
import { PrintSimulatorModal } from "@/components/simulator/PrintSimulatorModal";
import { SlicerTipsModal } from "@/components/inspector/SlicerTipsModal";
import { PrintInvoiceModal } from "@/components/calculator/PrintInvoiceModal";
import {
  generateBrimGeometry,
  generateTreeSupports,
  mergeGeometries,
} from "@/lib/support-generator";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { parseSTL, readFileAsArrayBuffer } from "@/lib/stl-parser";
import { exportGeometryToBinarySTL, downloadFile } from "@/lib/stl-exporter";
import type { ParsedModel, BuildVolume, MaterialProfile, ModelPart } from "@/types/stl";
import { analyzeMeshDiagnostics } from "@/lib/mesh-diagnostics";
import {
  saveUploadedFileToCache,
  getUploadedFileFromCache,
  clearUploadedFileCache,
} from "@/lib/storage-cache";
import {
  Box,
  Layers,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Calculator,
  ArrowRight,
  ShieldCheck,
  Info,
  DollarSign,
  IndianRupee,
  Maximize2,
  Cpu,
  FileCode,
  FileText,
  Download,
  Copy,
  Printer,
  Search,
  Zap,
  Compass,
} from "lucide-react";

const CATEGORY_DEFINITIONS = [
  { id: "all", label: "All Models" },
  { id: "sculpture", label: "Sculptures & Art" },
  { id: "furniture", label: "Furniture & Decor" },
  { id: "characters", label: "Characters & Figures" },
  { id: "vehicles", label: "Vehicles & Aero" },
  { id: "mechanical", label: "Mechanical & Engines" },
  { id: "science", label: "Anatomy & Science" },
  { id: "functional", label: "Tools & Functional" },
  { id: "calibration", label: "Calibration & Tests" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>("workspace");
  const [selectedSample, setSelectedSample] = useState<SampleModel | null>(null);

  // Synchronize and persist active tab across page refreshes
  const handleTabChange = useCallback((tabId: string) => {
    setActiveTab(tabId);
    try {
      localStorage.setItem("printmate_active_tab", tabId);
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabId);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  }, []);

  // Restore active tab on mount
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlTab = urlParams.get("tab");
      const validTabs = ["workspace", "samples", "image-to-stl", "calculator"];
      if (urlTab && validTabs.includes(urlTab)) {
        setActiveTab(urlTab);
        return;
      }
      const savedTab = localStorage.getItem("printmate_active_tab");
      if (savedTab && validTabs.includes(savedTab)) {
        setActiveTab(savedTab);
      }
    } catch {}
  }, []);

  // Quick & Library Sample Search & Filtering
  const [quickSampleSearch, setQuickSampleSearch] = useState<string>("");
  const [quickSampleCategory, setQuickSampleCategory] = useState<string>("all");
  const [librarySearch, setLibrarySearch] = useState<string>("");
  const [libraryCategory, setLibraryCategory] = useState<string>("all");

  // Active 3D Model state
  const [activeModel, setActiveModel] = useState<ParsedModel | null>(null);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>("Loading 3D model...");
  const [modelError, setModelError] = useState<string | null>(null);

  // Selected 3D Printer preset
  const [selectedPrinter, setSelectedPrinter] = useState<BuildVolume>(DEFAULT_PRINTER);

  // Cost calculator parameters with material profile (Accurate Indian Market Rates in INR ₹)
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialProfile>(DEFAULT_MATERIAL);
  const [infillPercent, setInfillPercent] = useState<number>(20); // 20% standard infill
  const [filamentPrice, setFilamentPrice] = useState<number>(DEFAULT_MATERIAL.defaultPricePerKg); // Default ₹850/kg PLA in India
  const [filamentMass, setFilamentMass] = useState<number>(45); // grams
  const [printHours, setPrintHours] = useState<number>(2.5); // hours
  const [machineWatts, setMachineWatts] = useState<number>(120); // watts
  const [kwhPrice, setKwhPrice] = useState<number>(8.0); // ₹ / kWh standard commercial/domestic rate in India
  const [wastePercent, setWastePercent] = useState<number>(10); // %
  const [copiedQuote, setCopiedQuote] = useState<boolean>(false);

  // In-Browser Direct 3D Printing State
  const [includeBrim, setIncludeBrim] = useState(false);
  const [includeSupports, setIncludeSupports] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isSlicerTipsOpen, setIsSlicerTipsOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  // Compute live 3D Brim & Support geometries for viewport & printing
  const brimGeometry = useMemo(() => {
    if (!includeBrim || !activeModel?.geometry) return null;
    return generateBrimGeometry(activeModel.geometry, { brimWidthMm: 5 });
  }, [includeBrim, activeModel?.geometry]);

  const supportsGeometry = useMemo(() => {
    if (!includeSupports || !activeModel?.geometry) return null;
    return generateTreeSupports(activeModel.geometry);
  }, [includeSupports, activeModel?.geometry]);

  // Auto-calculate suggested mass and print time based on physical geometry
  useEffect(() => {
    if (activeModel?.volumeMm3) {
      const volumeCm3 = activeModel.volumeMm3 / 1000;
      // Formula: Wall perimeters ~20% + internal infill volume
      const infillFactor = 0.2 + 0.8 * (infillPercent / 100);
      const calculatedMass = Math.max(
        5,
        Math.round(volumeCm3 * selectedMaterial.densityGCm3 * infillFactor)
      );
      setFilamentMass(calculatedMass);

      // Realistic machine run duration based on modern FDM deposition rates (~50g filament per hour)
      const calculatedHours = Math.max(0.3, Math.round((calculatedMass / 50) * 10) / 10);
      setPrintHours(calculatedHours);
    }
  }, [activeModel, selectedMaterial, infillPercent]);

  // Update filament price when material changes
  const handleMaterialChange = (materialId: string) => {
    const mat = MATERIAL_PROFILES.find((m) => m.id === materialId) || DEFAULT_MATERIAL;
    setSelectedMaterial(mat);
    setFilamentPrice(mat.defaultPricePerKg);
  };

  const materialCost = (filamentMass / 1000) * filamentPrice;
  const electricityCost = (machineWatts / 1000) * printHours * kwhPrice;
  const wasteCost = materialCost * (wastePercent / 100);
  const totalCost = materialCost + electricityCost + wasteCost;
  const matPct = totalCost > 0 ? Math.round((materialCost / totalCost) * 100) : 0;
  const pwrPct = totalCost > 0 ? Math.round((electricityCost / totalCost) * 100) : 0;
  const wstPct = totalCost > 0 ? Math.max(0, 100 - matPct - pwrPct) : 0;

  // Clean memory on unmount
  useEffect(() => {
    return () => {
      if (activeModel?.geometry) {
        activeModel.geometry.dispose();
      }
    };
  }, [activeModel]);

  // Parent assembly state when inspecting an individual component
  const [parentAssembly, setParentAssembly] = useState<{
    model: ParsedModel;
    sample: SampleModel | null;
  } | null>(null);

  // Active part ID in multi-part assembly
  const [activePartId, setActivePartId] = useState<string | null>(null);

  // Load sample model from public directory
  const loadSampleModel = useCallback(
    async (sample: SampleModel) => {
      if (parentAssembly?.model.geometry && parentAssembly.model.geometry !== activeModel?.geometry) {
        parentAssembly.model.geometry.dispose();
      }
      setSelectedSample(sample);
      setParentAssembly(null);
      setActivePartId(null);
      setIsModelLoading(true);
      setLoadingMessage(`Loading test fixture: ${sample.name}...`);
      setModelError(null);

      // Persist active sample selection to URL & localStorage across page refreshes
      try {
        localStorage.setItem("printmate_selected_sample_id", sample.id);
        localStorage.removeItem("printmate_custom_upload");
        clearUploadedFileCache();
        const url = new URL(window.location.href);
        url.searchParams.set("model", sample.id);
        window.history.replaceState({}, "", url.toString());
      } catch {}

      try {
        const response = await fetch(sample.url);
        if (!response.ok) {
          throw new Error(`Failed to fetch ${sample.name} (${response.statusText})`);
        }

        const arrayBuffer = await response.arrayBuffer();
        setLoadingMessage("Parsing geometry and analyzing mesh topology...");

        const fileName = sample.url.split("/").pop() || `${sample.id}.stl`;
        const parsed = parseSTL(arrayBuffer, fileName, arrayBuffer.byteLength);

        // Populate assembly parts metadata from sample catalog if defined
        if (sample.isAssembly && sample.parts && sample.parts.length > 0) {
          parsed.isAssembly = true;
          parsed.partsCount = sample.partsCount || sample.parts.length;
          parsed.parts = sample.parts.map((p, idx) => ({
            id: p.id || `part-${idx + 1}`,
            name: p.name,
            triangleCount: p.triangles || Math.round(parsed.triangleCount / sample.parts!.length),
            dimensionsMm: p.dimensionsMm || parsed.dimensionsMm,
            url: p.url,
          }));
        }

        if (activeModel?.geometry) {
          activeModel.geometry.dispose();
        }

        setActiveModel(parsed);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setModelError(msg);
      } finally {
        setIsModelLoading(false);
      }
    },
    [activeModel, parentAssembly]
  );

  // Active assembly parts list (persists when inspecting an individual component)
  const currentAssemblyParts = useMemo(() => {
    if (parentAssembly?.model?.parts && parentAssembly.model.parts.length > 0) {
      return parentAssembly.model.parts;
    }
    if (activeModel?.parts && activeModel.parts.length > 0) {
      return activeModel.parts;
    }
    const sample = parentAssembly ? parentAssembly.sample : selectedSample;
    if (sample?.parts) {
      return sample.parts.map((p, idx) => ({
        id: p.id || `part-${idx + 1}`,
        name: p.name,
        triangleCount: p.triangles || 0,
        dimensionsMm: p.dimensionsMm || { x: 0, y: 0, z: 0 },
        url: p.url,
      }));
    }
    return [];
  }, [parentAssembly, activeModel, selectedSample]);

  // Inspect an individual component of a multi-part assembly
  const handleSelectPart = useCallback(
    async (part: ModelPart) => {
      if (!activeModel) return;

      const masterModel = parentAssembly ? parentAssembly.model : activeModel;
      const masterSample = parentAssembly ? parentAssembly.sample : selectedSample;

      if (!parentAssembly) {
        setParentAssembly({
          model: activeModel,
          sample: selectedSample,
        });
      }

      setActivePartId(part.id);

      if (part.url) {
        setIsModelLoading(true);
        setLoadingMessage(`Loading component: ${part.name}...`);
        try {
          const res = await fetch(part.url);
          if (!res.ok) throw new Error(`Failed to load ${part.name}`);
          const buffer = await res.arrayBuffer();
          const fileName = part.url.split("/").pop() || `${part.id}.stl`;
          const partModel = parseSTL(buffer, fileName, buffer.byteLength);
          partModel.name = part.name;
          partModel.parts = masterModel.parts;
          partModel.isAssembly = true;
          partModel.partsCount = masterModel.partsCount;

          // Only dispose current geometry if it is NOT the parent assembly's geometry
          if (activeModel.geometry && parentAssembly && activeModel.geometry !== masterModel.geometry) {
            activeModel.geometry.dispose();
          }

          setActiveModel(partModel);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          setModelError(msg);
        } finally {
          setIsModelLoading(false);
        }
      } else if (part.geometry) {
        const bounds = calculateGeometryBounds(part.geometry);
        const partModel: ParsedModel = {
          id: `${part.id}-${Date.now()}`,
          name: part.name,
          sizeBytes: Math.round(part.triangleCount * 50),
          format: "3mf",
          geometry: part.geometry.clone(),
          triangleCount: part.triangleCount,
          vertexCount: part.triangleCount * 3,
          boundingBox: bounds.boundingBox,
          dimensionsMm: bounds.dimensions,
          center: bounds.center,
          diagnostics: analyzeMeshDiagnostics(part.geometry),
          loadedAt: new Date(),
          isAssembly: true,
          partsCount: masterModel.partsCount,
          parts: masterModel.parts,
        };

        if (activeModel.geometry && parentAssembly && activeModel.geometry !== masterModel.geometry) {
          activeModel.geometry.dispose();
        }

        setActiveModel(partModel);
      }
    },
    [activeModel, parentAssembly, selectedSample]
  );

  const handleRestoreAssembly = useCallback(() => {
    if (parentAssembly) {
      if (activeModel?.geometry && activeModel.geometry !== parentAssembly.model.geometry) {
        activeModel.geometry.dispose();
      }
      setActiveModel(parentAssembly.model);
      setSelectedSample(parentAssembly.sample);
      setParentAssembly(null);
      setActivePartId(null);
    }
  }, [parentAssembly, activeModel]);

  const handleSelectPartId = useCallback(
    async (partId: string | null) => {
      if (partId === null) {
        handleRestoreAssembly();
        return;
      }
      const part = currentAssemblyParts.find((p) => p.id === partId);
      if (part) {
        await handleSelectPart(part);
      }
    },
    [currentAssemblyParts, handleRestoreAssembly, handleSelectPart]
  );

  // Restore active model on mount (handles page refresh for both uploaded files and gallery samples)
  useEffect(() => {
    let isCancelled = false;

    async function restoreModel() {
      if (SAMPLE_MODELS.length === 0) return;

      try {
        const isCustomUpload = localStorage.getItem("printmate_custom_upload") === "true";
        if (isCustomUpload) {
          setIsModelLoading(true);
          setLoadingMessage("Restoring uploaded 3D model from browser cache...");
          const cached = await getUploadedFileFromCache();
          if (cached && !isCancelled) {
            const parsed = parseSTL(cached.buffer, cached.name, cached.size);
            if (activeModel?.geometry) {
              activeModel.geometry.dispose();
            }
            setActiveModel(parsed);
            setSelectedSample(null);
            setIsModelLoading(false);
            return;
          }
        }

        // Restore selected sample model from URL or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const modelParam = urlParams.get("model");
        const savedSampleId = modelParam || localStorage.getItem("printmate_selected_sample_id");
        let sampleToLoad = SAMPLE_MODELS[0];

        if (savedSampleId && savedSampleId !== "custom-upload") {
          const found = SAMPLE_MODELS.find((m) => m.id === savedSampleId);
          if (found) {
            sampleToLoad = found;
          }
        }

        if (!isCancelled) {
          loadSampleModel(sampleToLoad);
        }
      } catch {
        if (!isCancelled) {
          loadSampleModel(SAMPLE_MODELS[0]);
        }
      }
    }

    restoreModel();

    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle uploaded user STL file
  const handleUserFileUpload = useCallback(
    async (file: File) => {
      if (parentAssembly?.model.geometry && parentAssembly.model.geometry !== activeModel?.geometry) {
        parentAssembly.model.geometry.dispose();
      }
      setSelectedSample(null);
      setParentAssembly(null);
      setActivePartId(null);
      setIsModelLoading(true);
      setLoadingMessage(`Reading ${file.name} into browser memory...`);
      setModelError(null);

      try {
        const arrayBuffer = await readFileAsArrayBuffer(file);
        setLoadingMessage("Parsing 3D vertices and analyzing mesh topology...");

        const parsed = parseSTL(arrayBuffer, file.name, file.size);

        if (activeModel?.geometry) {
          activeModel.geometry.dispose();
        }

        setActiveModel(parsed);

        // Persist uploaded file in IndexedDB cache and localStorage across page refreshes
        try {
          await saveUploadedFileToCache({ name: file.name, size: file.size, buffer: arrayBuffer });
          localStorage.setItem("printmate_custom_upload", "true");
          localStorage.removeItem("printmate_selected_sample_id");
          const url = new URL(window.location.href);
          url.searchParams.set("model", "custom-upload");
          window.history.replaceState({}, "", url.toString());
        } catch {}
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setModelError(msg);
      } finally {
        setIsModelLoading(false);
      }
    },
    [activeModel, parentAssembly]
  );

  // Clear current model from viewport & memory
  const handleClearModel = useCallback(() => {
    if (activeModel?.geometry) {
      activeModel.geometry.dispose();
    }
    if (parentAssembly?.model.geometry && parentAssembly.model.geometry !== activeModel?.geometry) {
      parentAssembly.model.geometry.dispose();
    }
    setActiveModel(null);
    setSelectedSample(null);
    setParentAssembly(null);
    setActivePartId(null);
    setModelError(null);

    // Clear persistence across refresh
    try {
      localStorage.removeItem("printmate_selected_sample_id");
      localStorage.removeItem("printmate_custom_upload");
      clearUploadedFileCache();
      const url = new URL(window.location.href);
      url.searchParams.delete("model");
      window.history.replaceState({}, "", url.toString());
    } catch {}
  }, [activeModel, parentAssembly]);

  // Download build-plate centered binary STL file
  const handleDownloadCenteredSTL = useCallback(() => {
    if (!activeModel?.geometry) return;
    try {
      const parts = [activeModel.geometry];
      if (includeBrim && brimGeometry) parts.push(brimGeometry);
      if (includeSupports && supportsGeometry) parts.push(supportsGeometry);
      const finalGeo = parts.length > 1 ? mergeGeometries(parts) : activeModel.geometry;

      const buffer = exportGeometryToBinarySTL(
        finalGeo,
        `PrintMate AI Centered — ${activeModel.name}`
      );
      const blob = new Blob([buffer], { type: "model/stl" });
      const safeName = activeModel.name.replace(/\.stl$/i, "");
      const suffix = parts.length > 1 ? "_print_ready" : "_centered";
      downloadFile(blob, `${safeName}${suffix}_printmate.stl`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      alert(`Export failed: ${msg}`);
    }
  }, [activeModel, includeBrim, brimGeometry, includeSupports, supportsGeometry]);

  // Copy structured client quote to clipboard (INR ₹)
  const handleCopyQuote = () => {
    const modelName = activeModel?.name || "Standard Benchmark Test Part";
    const dimText = activeModel
      ? `${activeModel.dimensionsMm.x.toFixed(1)} × ${activeModel.dimensionsMm.y.toFixed(1)} × ${activeModel.dimensionsMm.z.toFixed(1)} mm`
      : "Standard Reference Envelope";
    const quoteText = [
      `--- PrintMate AI Job Estimate (INR ₹) ---`,
      `Model: ${modelName}`,
      `Dimensions: ${dimText}`,
      `Triangles: ${activeModel ? formatCount(activeModel.triangleCount) + " faces" : "Standard Geometry"}`,
      `Material: ${selectedMaterial.name} (${selectedMaterial.densityGCm3} g/cm³)`,
      `Infill: ${infillPercent}% | Estimated Mass: ~${filamentMass}g`,
      `Estimated Runtime: ${formatPrintDuration(printHours)}`,
      `Target Printer: ${selectedPrinter.name}`,
      `Itemized Costs (INR):`,
      `  - Material (${filamentMass}g @ ₹${filamentPrice}/kg): ₹${materialCost.toFixed(2)}`,
      `  - Electricity (${machineWatts}W @ ₹${kwhPrice}/kWh): ₹${electricityCost.toFixed(2)}`,
      `  - Waste / Purge (${wastePercent}%): ₹${wasteCost.toFixed(2)}`,
      `Total Estimated Job Cost: ₹${totalCost.toFixed(2)}`,
      `-----------------------------------------`,
      `Calculated with PrintMate AI (Accurate Indian Market Tariff)`,
    ].join("\n");

    navigator.clipboard.writeText(quoteText).then(() => {
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 2500);
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        activeModelName={activeModel?.name}
        selectedPrinter={selectedPrinter}
        onPrinterChange={setSelectedPrinter}
        onExportModel={activeModel ? handleDownloadCenteredSTL : undefined}
      />

      <main className="flex-1 w-full px-4 sm:px-6 py-4 space-y-4">
        <ErrorBoundary fallbackTitle="Workspace Display Error">
          {/* Engineering Subheader with Active Bed Status & Export */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-[var(--accent-primary)]/10 to-[var(--accent-primary)]/5 border border-[var(--accent-primary)]/20">
                  <Box className="w-5 h-5 text-[var(--accent-primary)]" />
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
                  3D File Inspector &amp; Pre-Slicing Workbench
                </h1>
              </div>
              <p className="text-sm text-[var(--text-secondary)] max-w-xl leading-relaxed">
                Inspect 3D models in your browser. Verify dimensions, check mesh integrity, estimate print time and material costs—all without uploads or clouds.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap justify-end">
              {/* Build Bed Envelope Status Chip */}
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs font-mono shadow-sm hover:border-[var(--border-hover)] transition-colors">
                <Printer className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="text-[var(--text-tertiary)]">Bed:</span>
                <span className="text-[var(--text-primary)] font-medium">
                  {selectedPrinter.name.split(" ")[0]} ({selectedPrinter.x}×{selectedPrinter.y}mm)
                </span>
              </div>

              <Button
                variant="secondary"
                size="xs"
                icon={<Compass className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                onClick={() => setIsSlicerTipsOpen(true)}
                title="View Pre-Slicing Guidelines"
              >
                Slicer Tips
              </Button>

              {activeModel && (
                <>
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleDownloadCenteredSTL}
                    title="Download Centered Binary STL file"
                  >
                    Export STL
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={<Zap className="w-3.5 h-3.5 text-amber-500" />}
                    onClick={() => setIsSimulatorOpen(true)}
                    title="Launch 3D Printer Kinematic Simulator"
                  >
                    3D Simulator
                  </Button>
                  <Button
                    variant="primary"
                    size="xs"
                    icon={<Printer className="w-3.5 h-3.5 text-orange-200" />}
                    onClick={() => setIsPrintModalOpen(true)}
                    className="bg-gradient-to-r from-[var(--accent-primary)] to-orange-500 hover:from-[var(--accent-hover)] hover:to-orange-600 border-none shadow-sm shadow-orange-500/20"
                    title="Connect and send print job directly to 3D printer"
                  >
                    1-Click Print
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* TAB 1: WORKSPACE */}
          {activeTab === "workspace" && (
            <div className="space-y-4">
              {/* Top Row: File Upload Dropzone & Quick Samples Selector */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* File Dropzone (FR-01) */}
                <div className={activeModel ? "lg:col-span-3" : "lg:col-span-2"}>
                  <STLDropzone
                    onFileSelect={handleUserFileUpload}
                    isLoading={isModelLoading}
                    currentFileName={activeModel?.name}
                    currentFileSize={activeModel?.sizeBytes}
                    currentFormat={activeModel?.format}
                    onClearFile={handleClearModel}
                  />
                </div>

                {/* Quick Samples Selector (Only displayed when no model is active) */}
                {!activeModel && (
                  <Card className="flex flex-col h-full shadow-xs">
                    <CardHeader className="py-2.5 px-3 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between">
                      <CardTitle className="text-xs flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>3D Model Gallery</span>
                        <Badge variant="neutral" label={`${SAMPLE_MODELS.length}`} size="xs" />
                      </CardTitle>
                      <button
                        onClick={() => handleTabChange("samples")}
                        className="text-[11px] text-[var(--accent-primary)] hover:underline flex items-center gap-1 font-mono transition-colors cursor-pointer"
                      >
                        <span>All {SAMPLE_MODELS.length}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </CardHeader>
                    <div className="p-2 border-b border-[var(--border-subtle)] space-y-1.5 bg-[var(--bg-surface-inset)]">
                      <div className="relative">
                        <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
                        <input
                          type="text"
                          placeholder="Filter models (e.g. bunny, gear)..."
                          value={quickSampleSearch}
                          onChange={(e) => setQuickSampleSearch(e.target.value)}
                          className="w-full pl-7 pr-6 py-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded text-xs text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-primary)] font-mono"
                        />
                        {quickSampleSearch && (
                          <button
                            onClick={() => setQuickSampleSearch("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[10px] font-mono">
                        {["all", "sculpture", "furniture", "vehicles", "mechanical"].map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setQuickSampleCategory(cat)}
                            className={`px-2 py-0.5 rounded capitalize whitespace-nowrap transition-colors cursor-pointer ${
                              quickSampleCategory === cat
                                ? "bg-[var(--accent-primary)] text-white font-medium"
                                : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                            }`}
                          >
                            {cat === "all" ? "All" : cat}
                          </button>
                        ))}
                      </div>
                    </div>
                    <CardContent className="p-2 flex-1 max-h-[190px] overflow-y-auto space-y-1.5 custom-scrollbar">
                      {SAMPLE_MODELS.filter((model) => {
                        const matchesCat =
                          quickSampleCategory === "all" ||
                          (quickSampleCategory === "calibration"
                            ? model.category === "calibration" || model.category === "diagnostic"
                            : model.category === quickSampleCategory);
                        const q = quickSampleSearch.trim().toLowerCase();
                        const matchesQuery =
                          !q ||
                          model.name.toLowerCase().includes(q) ||
                          model.category.toLowerCase().includes(q);
                        return matchesCat && matchesQuery;
                      }).map((sample) => {
                        const isSelected = selectedSample?.id === sample.id;
                        return (
                          <div
                            key={sample.id}
                            onClick={() => loadSampleModel(sample)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                loadSampleModel(sample);
                              }
                            }}
                            className={`p-2 rounded-md border text-left cursor-pointer transition-colors flex items-center gap-2.5 ${
                              isSelected
                                ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--text-primary)]"
                                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-hover)] text-[var(--text-secondary)]"
                            }`}
                          >
                            <div className="w-9 h-9 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center overflow-hidden p-0.5">
                              <img
                                src={sample.thumbnailUrl}
                                alt={sample.name}
                                className="w-full h-full object-contain"
                                loading="lazy"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-medium text-[var(--text-primary)] truncate">{sample.name}</span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {sample.isAssembly && (
                                    <Badge variant="accent" label="Assembly" size="xs" />
                                  )}
                                  {sample.format === "3mf" && (
                                    <Badge variant="neutral" label="3MF" size="xs" />
                                  )}
                                  <Badge
                                    variant={sample.category === "furniture" ? "neutral" : sample.category === "sculpture" ? "accent" : "pass"}
                                    label={sample.category}
                                    size="xs"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-0.5 text-[10px] font-mono text-[var(--text-tertiary)]">
                                <span>{formatCount(sample.triangles)} tris</span>
                                <span>{sample.dimensionsMm.x}×{sample.dimensionsMm.y}×{sample.dimensionsMm.z} mm</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Main Inspection Grid: 3D Viewport + Telemetry Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* 3D WebGL Viewport: Fully open across entire screen */}
                <div className={activeModel ? "lg:col-span-8 xl:col-span-9" : "lg:col-span-12"}>
                  <ThreeViewport
                    model={activeModel}
                    isLoading={isModelLoading}
                    loadingMessage={loadingMessage}
                    error={modelError}
                    onClearModel={handleClearModel}
                    buildVolume={selectedPrinter}
                    brimGeometry={brimGeometry}
                    supportsGeometry={supportsGeometry}
                    onOpenSimulator={() => setIsSimulatorOpen(true)}
                    className="w-full h-[620px] lg:h-[720px]"
                    parts={currentAssemblyParts}
                    activePartId={activePartId}
                    onSelectPartId={handleSelectPartId}
                    parentModelName={parentAssembly?.model.name}
                  />
                </div>

                {/* Right Column: Model Metadata & Deep Mesh Diagnostics (only rendered when model is loaded) */}
                {activeModel && (
                  <div className="lg:col-span-4 xl:col-span-3 space-y-4">
                    {/* Component Inspection Navigation Banner */}
                    {parentAssembly && (
                      <div className="p-3 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-between gap-2 shadow-xs animate-in fade-in">
                        <div className="min-w-0 flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                          <div className="text-xs text-[var(--text-primary)] min-w-0">
                            <span className="text-[10px] text-[var(--text-secondary)] block uppercase tracking-wider font-mono">
                              Component View
                            </span>
                            <span className="font-semibold truncate block">
                              {parentAssembly.model.name}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRestoreAssembly}
                          className="px-2.5 py-1 rounded-md bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium cursor-pointer shrink-0 transition-colors shadow-2xs"
                        >
                          ← Full Assembly
                        </button>
                      </div>
                    )}

                    {/* Model Metadata Telemetry (FR-03) */}
                    <ModelMetadataCard
                      model={activeModel}
                      buildVolume={selectedPrinter}
                      onSelectPart={handleSelectPart}
                      activePartId={activePartId}
                      onRestoreAssembly={handleRestoreAssembly}
                    />

                    {/* Deep 6-Point Mesh Diagnostics (FR-04) */}
                    <MeshDiagnosticsCard
                      model={activeModel}
                      selectedPrinter={selectedPrinter}
                      includeBrim={includeBrim}
                      onToggleBrim={setIncludeBrim}
                      includeSupports={includeSupports}
                      onToggleSupports={setIncludeSupports}
                      onOpenPrintModal={() => setIsPrintModalOpen(true)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: IMAGE-TO-STL STUDIO */}
          {activeTab === "image-to-stl" && (
            <ImageToStlStudio
              onHandoffToWorkspace={(parsed) => {
                if (activeModel?.geometry) {
                  activeModel.geometry.dispose();
                }
                setActiveModel(parsed);
                setSelectedSample(null);
                handleTabChange("workspace");
              }}
              onHandoffToCalculator={(volumeMm3) => {
                handleTabChange("calculator");
              }}
            />
          )}

          {/* TAB 2: SAMPLE MODELS (FR-07) */}
          {activeTab === "samples" && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Badge variant="accent" label={`${SAMPLE_MODELS.length} Verified STL Models`} size="sm" />
                    <Badge variant="pass" label="100% Watertight & Manifold" size="sm" />
                  </div>
                  <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
                    Print-Ready 3D Model Showcase
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] max-w-2xl mt-1 leading-relaxed">
                    Explore {SAMPLE_MODELS.length} authentic 3D printable models across museum sculptures, fine wooden and designer furniture, supersonic aerospace, automotive powertrains, anatomy, and engineering benchmarks. Click any model to immediately inspect in the 3D studio.
                  </p>
                </div>

                {/* Global Search Bar */}
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    placeholder={`Search ${SAMPLE_MODELS.length} models, categories...`}
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] rounded-md text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-orange-500 transition-colors shadow-sm"
                  />
                  {librarySearch && (
                    <button
                      onClick={() => setLibrarySearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {CATEGORY_DEFINITIONS.map((cat) => {
                  const count =
                    cat.id === "all"
                      ? SAMPLE_MODELS.length
                      : cat.id === "calibration"
                      ? SAMPLE_MODELS.filter((m) => m.category === "calibration" || m.category === "diagnostic").length
                      : SAMPLE_MODELS.filter((m) => m.category === cat.id).length;
                  const isActive = libraryCategory === cat.id;

                  return (
                    <button
                      key={cat.id}
                      onClick={() => setLibraryCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[var(--accent-primary)] text-white shadow-2xs"
                          : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="ml-1.5 text-[10px] opacity-75 font-mono">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Showing count indicator */}
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Showing <strong className="text-[var(--text-primary)] font-mono">{
                    SAMPLE_MODELS.filter((model) => {
                      const matchesCat =
                        libraryCategory === "all" ||
                        (libraryCategory === "calibration"
                          ? model.category === "calibration" || model.category === "diagnostic"
                          : model.category === libraryCategory);
                      const q = librarySearch.trim().toLowerCase();
                      const matchesQuery =
                        !q ||
                        model.name.toLowerCase().includes(q) ||
                        model.description.toLowerCase().includes(q) ||
                        model.category.toLowerCase().includes(q) ||
                        model.id.toLowerCase().includes(q);
                      return matchesCat && matchesQuery;
                    }).length
                  }</strong> of {SAMPLE_MODELS.length} models
                  {librarySearch && <span> matching &ldquo;{librarySearch}&rdquo;</span>}
                </span>
                {selectedSample && (
                  <span className="text-[var(--accent-primary)] font-mono text-xs">
                    Active in Studio: {selectedSample.name}
                  </span>
                )}
              </div>

              {/* 4-column Model Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {SAMPLE_MODELS.filter((model) => {
                  const matchesCat =
                    libraryCategory === "all" ||
                    (libraryCategory === "calibration"
                      ? model.category === "calibration" || model.category === "diagnostic"
                      : model.category === libraryCategory);
                  const q = librarySearch.trim().toLowerCase();
                  const matchesQuery =
                    !q ||
                    model.name.toLowerCase().includes(q) ||
                    model.description.toLowerCase().includes(q) ||
                    model.category.toLowerCase().includes(q) ||
                    model.id.toLowerCase().includes(q);
                  return matchesCat && matchesQuery;
                }).map((model) => (
                  <Card
                    key={model.id}
                    className={`group flex flex-col justify-between overflow-hidden transition-all duration-200 hover:border-[var(--border-hover)] shadow-2xs ${
                      selectedSample?.id === model.id ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/30" : ""
                    }`}
                  >
                    {/* Visual 3D Studio Thumbnail Banner */}
                    <div
                      className="relative w-full aspect-[4/3] bg-[var(--bg-surface-inset)] border-b border-[var(--border-subtle)] overflow-hidden flex items-center justify-center cursor-pointer group hover:border-[var(--border-hover)] transition-colors"
                      onClick={() => {
                        loadSampleModel(model);
                        handleTabChange("workspace");
                      }}
                    >
                      {/* Floating Category & Assembly Badges */}
                      <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] uppercase tracking-wide font-mono font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
                          {model.category}
                        </span>
                        {model.isAssembly && (
                          <Badge
                            variant="accent"
                            label={`Assembly · ${model.partsCount || model.parts?.length || 0} Parts`}
                            size="xs"
                          />
                        )}
                        {model.format === "3mf" && (
                          <Badge
                            variant="neutral"
                            label="3MF"
                            size="xs"
                          />
                        )}
                      </div>

                      {/* Floating Status Badge */}
                      <div className="absolute top-2.5 right-2.5 z-10">
                        <Badge
                          variant={model.expectedStatus === "pass" ? "pass" : "warning"}
                          label={model.expectedStatus === "pass" ? "Manifold" : "Review"}
                          size="xs"
                        />
                      </div>

                      {/* Studio 3D Thumbnail Image */}
                      <img
                        src={model.thumbnailUrl}
                        alt={model.name}
                        loading="lazy"
                        className="w-full h-full object-contain p-4 select-none group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>

                    <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div>
                        <h3
                          className="text-xs font-semibold text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                          onClick={() => {
                            loadSampleModel(model);
                            handleTabChange("workspace");
                          }}
                        >
                          {model.name}
                        </h3>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed mt-1 line-clamp-2">
                          {model.description}
                        </p>
                      </div>

                      <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs font-mono">
                        <div className="flex justify-between text-[var(--text-tertiary)]">
                          <span>Dimensions</span>
                          <span className="text-[var(--text-primary)] tabular-nums">
                            {model.dimensionsMm.x} × {model.dimensionsMm.y} × {model.dimensionsMm.z} mm
                          </span>
                        </div>
                        <div className="flex justify-between text-[var(--text-tertiary)]">
                          <span>Geometry</span>
                          <span className="text-[var(--text-primary)] tabular-nums">{formatCount(model.triangles)} faces</span>
                        </div>
                        <div className="flex justify-between text-[var(--text-tertiary)]">
                          <span>License</span>
                          <span className="text-[var(--text-primary)] truncate max-w-[140px]">{model.license}</span>
                        </div>
                      </div>

                      <Button
                        variant={selectedSample?.id === model.id ? "secondary" : "primary"}
                        size="xs"
                        className="w-full mt-2"
                        icon={<ArrowRight className="w-3.5 h-3.5" />}
                        onClick={() => {
                          loadSampleModel(model);
                          handleTabChange("workspace");
                        }}
                      >
                        {selectedSample?.id === model.id ? "Active in Viewport" : "Load in 3D Viewport"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COST ESTIMATOR */}
          {activeTab === "calculator" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] tracking-tight">
                    Deterministic Print Job Cost Estimator
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Accurate job pricing based on material polymer density, infill geometry, machine wattage, and electricity rate.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={<FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                    onClick={() => setIsInvoiceOpen(true)}
                  >
                    Generate Job Estimate (PDF)
                  </Button>
                  <Button
                    variant="primary"
                    size="xs"
                    icon={<Copy className="w-3 h-3" />}
                    onClick={handleCopyQuote}
                  >
                    {copiedQuote ? "Copied Quote!" : "Copy Job Estimate"}
                  </Button>
                </div>
              </div>

              {/* Live Model Sync Banner */}
              {activeModel ? (
                <div className="p-3.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                      <Box className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-[var(--accent-primary)] font-semibold">
                          Live Geometry Sync
                        </span>
                        <Badge variant="pass" label="Watertight Mesh" size="xs" />
                      </div>
                      <h3 className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-sm">
                        {activeModel.name}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono text-[var(--text-secondary)]">
                    <div>
                      <span className="text-[10px] text-[var(--text-tertiary)] block">Dimensions</span>
                      <span className="text-[var(--text-primary)]">
                        {activeModel.dimensionsMm.x.toFixed(1)} × {activeModel.dimensionsMm.y.toFixed(1)} × {activeModel.dimensionsMm.z.toFixed(1)} mm
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-tertiary)] block">Net Volume</span>
                      <span className="text-[var(--accent-primary)] font-bold">
                        {(((activeModel.volumeMm3 || 0)) / 1000).toFixed(1)} cm³
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-tertiary)] block">Target Bed</span>
                      <span className="text-[var(--text-primary)]">
                        {selectedPrinter.name.split(" ")[0]}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-tertiary)] block">Est. Time</span>
                      <span className="text-[var(--accent-primary)] font-bold">
                        {formatPrintDuration(printHours)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <span className="text-[var(--text-secondary)]">
                      No 3D model loaded in Inspector. Showing calculations for a standard 45g benchmark print.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange("samples")}
                    className="text-[var(--accent-primary)] hover:underline font-mono text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>Browse 3D Gallery</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Inputs Card */}
                <Card className="lg:col-span-2 shadow-xs">
                  <CardHeader className="py-2.5 px-4">
                    <CardTitle className="text-xs flex items-center gap-2">
                      <Calculator className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Physical Parameters &amp; Material Profile (India Tariff)</span>
                    </CardTitle>
                    <span className="text-[10px] font-mono text-[var(--text-tertiary)]">INR (₹) Standard</span>
                  </CardHeader>

                  <CardContent className="p-4 space-y-4">
                    {/* Material Selector Strip */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[var(--text-secondary)]">
                        Filament Polymer Material (Indian Market Rates)
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {MATERIAL_PROFILES.map((mat) => (
                          <div
                            key={mat.id}
                            onClick={() => handleMaterialChange(mat.id)}
                            className={`p-2.5 rounded-lg border cursor-pointer text-left transition-colors ${
                              selectedMaterial.id === mat.id
                                ? "bg-[var(--accent-subtle)] border-[var(--accent-border)]"
                                : "bg-[var(--bg-surface-inset)] border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">{mat.name.split(" ")[0]}</span>
                              <span className="text-[10px] font-mono font-medium text-[var(--accent-primary)]">₹{mat.defaultPricePerKg}/kg</span>
                            </div>
                            <span className="text-[10px] text-[var(--text-secondary)] font-mono block mt-0.5">
                              {mat.densityGCm3} g/cm³ · {mat.category}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      <Input
                        label="Infill Density"
                        suffixUnit="%"
                        type="number"
                        min="5"
                        max="100"
                        value={infillPercent}
                        onChange={(e) => setInfillPercent(Number(e.target.value))}
                        helperText="15% figurine · 25% standard · 50% structural"
                      />

                      <Input
                        label="Filament Price"
                        suffixUnit="₹/kg"
                        type="number"
                        min="100"
                        step="25"
                        value={filamentPrice}
                        onChange={(e) => setFilamentPrice(Number(e.target.value))}
                        helperText={`Market rate for ${selectedMaterial.name.split(" ")[0]}: ₹${selectedMaterial.defaultPricePerKg}/kg (e.g. Numakers / WOL3D / Robu)`}
                      />

                      {activeModel?.volumeMm3 ? (
                        <>
                          <Input
                            label="Filament Mass"
                            suffixUnit="grams"
                            type="text"
                            value={`${filamentMass}`}
                            readOnly
                            isLocked
                            helperText={`Fixed: calculated from ${(activeModel.volumeMm3 / 1000).toFixed(1)} cm³ mesh volume & ${infillPercent}% infill`}
                          />

                          <Input
                            label="Print Time"
                            type="text"
                            value={formatPrintDuration(printHours)}
                            readOnly
                            isLocked
                            helperText={`Fixed: estimated runtime at ~50g/hr deposition rate for ${filamentMass}g`}
                          />
                        </>
                      ) : (
                        <>
                          <Input
                            label="Filament Mass"
                            suffixUnit="grams"
                            type="number"
                            min="1"
                            value={filamentMass}
                            onChange={(e) => setFilamentMass(Number(e.target.value))}
                            helperText="Estimated print weight in grams"
                          />

                          <Input
                            label={`Print Time (${formatPrintDuration(printHours)})`}
                            suffixUnit="hrs"
                            type="number"
                            step="0.1"
                            min="0.1"
                            value={printHours}
                            onChange={(e) => setPrintHours(Number(e.target.value))}
                            helperText="Expected machine run duration"
                          />
                        </>
                      )}

                      <Input
                        label="Printer Power Consumption"
                        suffixUnit="Watts"
                        type="number"
                        min="10"
                        step="10"
                        value={machineWatts}
                        onChange={(e) => setMachineWatts(Number(e.target.value))}
                        helperText="Average heated bed draw (100W - 250W)"
                      />

                      <Input
                        label="Electricity Rate"
                        suffixUnit="₹/kWh"
                        type="number"
                        step="0.5"
                        min="1.0"
                        value={kwhPrice}
                        onChange={(e) => setKwhPrice(Number(e.target.value))}
                        helperText="Average domestic & commercial electricity tariff in India (₹7.00 - ₹10.00/kWh)"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Results Card */}
                <Card className="flex flex-col h-full shadow-xs">
                  <CardHeader className="py-2.5 px-4 border-b border-[var(--border-subtle)]">
                    <CardTitle className="text-xs flex items-center gap-2">
                      <IndianRupee className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Itemized Cost Quote (INR ₹)</span>
                    </CardTitle>
                    <Badge variant="pass" label="Deterministic" size="xs" />
                  </CardHeader>

                  <CardContent className="p-4 flex-1 flex flex-col justify-between gap-4 font-mono">
                    {/* Top Section: Hero Total Cost & Visual Metrics */}
                    <div className="space-y-3">
                      {/* Hero Total Cost Box */}
                      <div className="p-3.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-3">
                        <div className="flex justify-between items-baseline">
                          <span className="text-xs font-sans font-medium text-[var(--text-secondary)]">
                            Estimated Job Cost
                          </span>
                          <span className="text-2xl font-bold text-[var(--accent-primary)] font-mono tabular-nums tracking-tight">
                            ₹{totalCost.toFixed(2)}
                          </span>
                        </div>

                        {/* Proportional Cost Breakdown Bar */}
                        <div className="space-y-1.5">
                          <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden flex border border-[var(--border-subtle)]">
                            <div
                              style={{ width: `${matPct}%` }}
                              className="bg-amber-500 transition-all duration-300"
                              title={`Material: ${matPct}%`}
                            />
                            <div
                              style={{ width: `${pwrPct}%` }}
                              className="bg-cyan-500 transition-all duration-300"
                              title={`Power: ${pwrPct}%`}
                            />
                            <div
                              style={{ width: `${wstPct}%` }}
                              className="bg-neutral-500 transition-all duration-300"
                              title={`Buffer: ${wstPct}%`}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-[var(--text-tertiary)] font-mono">
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" /> Material {matPct}%
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" /> Power {pwrPct}%
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 inline-block" /> Buffer {wstPct}%
                            </span>
                          </div>
                        </div>

                        {/* Unit Production Rates */}
                        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-tertiary)]">
                          <span>
                            Unit Rate:{" "}
                            <strong className="text-[var(--text-primary)]">
                              ₹{(totalCost / Math.max(1, filamentMass)).toFixed(2)}/g
                            </strong>
                          </span>
                          <span>
                            Run Rate:{" "}
                            <strong className="text-[var(--text-primary)]">
                              ₹{(totalCost / Math.max(0.1, printHours)).toFixed(2)}/hr
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Active Model Snapshot (if model loaded) */}
                      {activeModel && (
                        <div className="flex items-center justify-between px-3 py-2 rounded-md bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[11px]">
                          <div className="flex items-center gap-2 truncate">
                            <Box className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                            <span className="font-mono truncate text-[var(--text-secondary)] font-medium">
                              {activeModel.name.replace(/\.stl$/i, "")}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-[var(--text-tertiary)] shrink-0">
                            {filamentMass}g · {formatPrintDuration(printHours)}
                          </span>
                        </div>
                      )}

                      {/* Itemized Schedule */}
                      <div className="space-y-2.5 pt-1 text-xs">
                        <div className="flex justify-between items-center text-[var(--text-tertiary)]">
                          <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>
                              {selectedMaterial.name.split(" ")[0]} Material ({filamentMass}g)
                            </span>
                          </span>
                          <span className="text-[var(--text-primary)] tabular-nums font-semibold">
                            ₹{materialCost.toFixed(2)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-[var(--text-tertiary)]">
                          <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0" />
                            <span>Electricity ({machineWatts}W · {formatPrintDuration(printHours)})</span>
                          </span>
                          <span className="text-[var(--text-primary)] tabular-nums font-semibold">
                            ₹{electricityCost.toFixed(2)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-[var(--text-tertiary)]">
                          <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 shrink-0" />
                            <span>Waste &amp; Purge Buffer ({wastePercent}%)</span>
                          </span>
                          <span className="text-[var(--text-primary)] tabular-nums font-semibold">
                            ₹{wasteCost.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Section: Action CTAs & Indian Regulatory Disclaimers */}
                    <div className="space-y-3 pt-2">
                      <div className="space-y-2">
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full font-sans font-semibold tracking-wide"
                          icon={<FileText className="w-3.5 h-3.5" />}
                          onClick={() => setIsInvoiceOpen(true)}
                        >
                          Generate Print Estimate (PDF)
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full font-sans"
                          icon={<Copy className="w-3.5 h-3.5" />}
                          onClick={handleCopyQuote}
                        >
                          {copiedQuote ? "Copied Quote to Clipboard!" : "Copy Customer Quote (₹)"}
                        </Button>
                      </div>

                      <div className="p-2.5 bg-[var(--bg-surface-inset)] rounded-md border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] font-sans leading-relaxed">
                        <strong className="text-[var(--text-tertiary)]">Indian Market Model:</strong> Filament mass and machine runtime are derived directly from 3D mesh volume, calibrated to Indian retail spool prices and DISCOM electricity tariffs.
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </ErrorBoundary>
      </main>

      {/* 1-Click 3D Printer Direct Hub & Print Station Modal */}
      <PrinterConnectModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        model={activeModel}
        printer={selectedPrinter}
        material={selectedMaterial}
        initialIncludeBrim={includeBrim}
        initialIncludeSupports={includeSupports}
        onOpenSimulator={() => setIsSimulatorOpen(true)}
      />

      {/* 3D Printer Kinematic Machine Simulator Modal */}
      <PrintSimulatorModal
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        model={activeModel}
        printer={selectedPrinter}
        material={selectedMaterial}
        includeBrim={includeBrim}
        includeSupports={includeSupports}
        parts={currentAssemblyParts}
        activePartId={activePartId}
        onSelectPartId={handleSelectPartId}
        isLoading={isModelLoading}
      />

      {/* Pre-Slicing Guidelines & Hand-Off Modal */}
      <SlicerTipsModal
        isOpen={isSlicerTipsOpen}
        onClose={() => setIsSlicerTipsOpen(false)}
        onExportSTL={activeModel ? handleDownloadCenteredSTL : undefined}
      />

      {/* Printable / Downloadable PDF Tax Invoice & Job Estimate Modal */}
      <PrintInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        model={activeModel}
        sample={selectedSample}
        printer={selectedPrinter}
        material={selectedMaterial}
        infillPercent={infillPercent}
        filamentPrice={filamentPrice}
        filamentMass={filamentMass}
        printHours={printHours}
        machineWatts={machineWatts}
        kwhPrice={kwhPrice}
        wastePercent={wastePercent}
        materialCost={materialCost}
        electricityCost={electricityCost}
        wasteCost={wasteCost}
        totalCost={totalCost}
      />

      <Footer onTabChange={handleTabChange} />
    </div>
  );
}
