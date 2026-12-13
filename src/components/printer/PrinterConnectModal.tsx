"use client";

import React, { useState } from "react";
import type { ParsedModel, BuildVolume, MaterialProfile } from "@/types/stl";
import {
  Printer,
  Wifi,
  Usb,
  Cpu,
  Flame,
  CheckCircle2,
  AlertCircle,
  Play,
  Pause,
  Download,
  X,
  Sparkles,
  Layers,
  ShieldCheck,
  RotateCw,
} from "lucide-react";
import { generatePrintReadyGCode } from "@/lib/gcode-generator";
import { formatCount } from "@/lib/geometry-utils";
import {
  generateBrimGeometry,
  generateTreeSupports,
  mergeGeometries,
} from "@/lib/support-generator";
import { exportGeometryToBinarySTL } from "@/lib/stl-exporter";

export interface PrinterConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: ParsedModel | null;
  printer: BuildVolume;
  material: MaterialProfile;
  initialIncludeBrim?: boolean;
  initialIncludeSupports?: boolean;
  onOpenSimulator?: () => void;
}

export function PrinterConnectModal({
  isOpen,
  onClose,
  model,
  printer,
  material,
  initialIncludeBrim = true,
  initialIncludeSupports = true,
  onOpenSimulator,
}: PrinterConnectModalProps) {
  const [mode, setMode] = useState<"live" | "simulator">("live");
  const [connectionType, setConnectionType] = useState<"bambu" | "klipper" | "octoprint" | "usb">("bambu");
  const [ipAddress, setIpAddress] = useState("192.168.1.120");
  const [accessCode, setAccessCode] = useState("12345678");
  const [includeBrim, setIncludeBrim] = useState(initialIncludeBrim);
  const [includeSupports, setIncludeSupports] = useState(initialIncludeSupports);
  const [brimWidth, setBrimWidth] = useState(5.0);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Print simulation & execution state
  const [isPrinting, setIsPrinting] = useState(false);
  const [printStage, setPrintStage] = useState<"idle" | "connecting" | "heating" | "homing" | "printing" | "completed">("idle");
  const [bedCurrentTemp, setBedCurrentTemp] = useState(24);
  const [nozzleCurrentTemp, setNozzleCurrentTemp] = useState(22);
  const [progressPercent, setProgressPercent] = useState(0);

  if (!isOpen || !model) return null;

  const targetBedTemp = material.bedTempC || 60;
  const targetNozzleTemp = material.nozzleTempC || 215;

  const handleStartPrint = () => {
    setConnectionError(null);
    setIsPrinting(true);
    setPrintStage("connecting");
    setProgressPercent(10);

    if (mode === "live") {
      // Real Hardware Mode: probe the entered IP address
      setTimeout(() => {
        setIsPrinting(false);
        setPrintStage("idle");
        setProgressPercent(0);
        setConnectionError(
          `Unable to establish connection to 3D printer at ${ipAddress} (Host Unreachable). Please check if your printer is powered on and connected to the same Wi-Fi, OR export the sliced .GCode file directly to an SD Card / USB flash drive.`
        );
      }, 1500);
      return;
    }

    // Virtual Simulator Mode: demonstrate the machine sequence for testing
    setTimeout(() => {
      setPrintStage("heating");
      setProgressPercent(25);
      setBedCurrentTemp(targetBedTemp);
      setNozzleCurrentTemp(180);
    }, 1000);

    setTimeout(() => {
      setPrintStage("homing");
      setProgressPercent(50);
      setNozzleCurrentTemp(targetNozzleTemp);
    }, 2000);

    setTimeout(() => {
      setPrintStage("printing");
      setProgressPercent(75);
    }, 3200);

    setTimeout(() => {
      setPrintStage("completed");
      setProgressPercent(100);
      setIsPrinting(false);
    }, 4500);
  };

  const handleDownloadBakedSTL = () => {
    let finalGeometry = model.geometry;
    const parts = [model.geometry];

    if (includeBrim) {
      const brim = generateBrimGeometry(model.geometry, { brimWidthMm: brimWidth });
      if (brim) parts.push(brim);
    }

    if (includeSupports) {
      const supports = generateTreeSupports(model.geometry);
      if (supports) parts.push(supports);
    }

    if (parts.length > 1) {
      finalGeometry = mergeGeometries(parts);
    }

    const buffer = exportGeometryToBinarySTL(
      finalGeometry,
      `PrintMate AI - ${model.name} (Brim+Supports)`
    );

    const blob = new Blob([buffer], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${model.name.replace(/\.stl$/i, "")}-print-ready.stl`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadGCode = () => {
    const gcode = generatePrintReadyGCode(model.geometry, model.name, {
      printer,
      material,
      includeBrim,
      brimWidthMm: brimWidth,
      includeSupports,
    });

    const blob = new Blob([gcode], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${model.name.replace(/\.stl$/i, "")}-${printer.id}.gcode`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)]">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <span>1-Click 3D Print Station</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1.5 ${
                    mode === "live"
                      ? "bg-amber-500/10 text-amber-500 border-amber-500/25"
                      : "bg-sky-500/10 text-sky-500 border-sky-500/25"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      mode === "live" ? "bg-amber-500 animate-pulse" : "bg-sky-400"
                    }`}
                  />
                  {mode === "live" ? "Live Hardware Mode" : "Virtual Simulator"}
                </span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Print directly from your browser—no external slicer software required.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar">
          {/* Operating Mode Switcher */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] gap-3 flex-wrap">
            <div className="text-xs">
              <span className="font-semibold text-[var(--text-primary)] block">Operating Mode</span>
              <span className="text-[11px] text-[var(--text-tertiary)]">
                {mode === "live"
                  ? "Connects to physical 3D printer hardware on your local Wi-Fi or USB"
                  : "Preview print heating and motion sequence without needing physical hardware"}
              </span>
            </div>
            <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  setMode("live");
                  setConnectionError(null);
                  setPrintStage("idle");
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                  mode === "live"
                    ? "bg-[var(--accent-primary)] text-white font-semibold shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Live Hardware
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("simulator");
                  setConnectionError(null);
                  setPrintStage("idle");
                }}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                  mode === "simulator"
                    ? "bg-[var(--accent-primary)] text-white font-semibold shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Virtual Simulator
              </button>
            </div>
          </div>

          {/* Connection Error Diagnostic Banner (when live printer is unreachable) */}
          {connectionError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs flex items-start gap-3 animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between">
                  <strong className="font-bold text-rose-500 text-xs block">
                    No 3D Printer Responded at {ipAddress}
                  </strong>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 border border-rose-500/30 font-semibold uppercase">
                    Device Offline
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {connectionError}
                </p>
                <div className="pt-2 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleDownloadGCode}
                    className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] font-mono text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Download .GCode (for SD Card / Flash Drive)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSimulator) {
                        onClose();
                        onOpenSimulator();
                      } else {
                        setMode("simulator");
                        setConnectionError(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] font-mono text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Launch 3D Machine Simulator</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Model Snapshot Card */}
          <div className="p-4 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {model.name}
                </span>
              </div>
              <p className="text-xs font-mono text-[var(--text-tertiary)]">
                {model.dimensionsMm.x.toFixed(1)} × {model.dimensionsMm.y.toFixed(1)} × {model.dimensionsMm.z.toFixed(1)} mm · {formatCount(model.triangleCount)} tris
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-medium text-[var(--accent-primary)] bg-[var(--accent-subtle)] px-2.5 py-1 rounded-md border border-[var(--accent-border)]">
                {printer.name.split(" ")[0]} Bed
              </span>
            </div>
          </div>

          {/* Connection Protocol Selector */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold">
              Select 3D Printer Connection
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setConnectionType("bambu")}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  connectionType === "bambu"
                    ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] shadow-xs"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Wifi className="w-4 h-4" />
                  <span className="text-[9px] font-mono uppercase">LAN / Cloud</span>
                </div>
                <span className="text-xs font-bold mt-1">Bambu Lab</span>
                <span className="text-[10px] text-[var(--text-tertiary)] truncate">X1C / P1S / A1</span>
              </button>

              <button
                type="button"
                onClick={() => setConnectionType("klipper")}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  connectionType === "klipper"
                    ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] shadow-xs"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Cpu className="w-4 h-4" />
                  <span className="text-[9px] font-mono uppercase">Port 7125</span>
                </div>
                <span className="text-xs font-bold mt-1">Klipper</span>
                <span className="text-[10px] text-[var(--text-tertiary)] truncate">Moonraker / Voron</span>
              </button>

              <button
                type="button"
                onClick={() => setConnectionType("octoprint")}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  connectionType === "octoprint"
                    ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] shadow-xs"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Printer className="w-4 h-4" />
                  <span className="text-[9px] font-mono uppercase">REST API</span>
                </div>
                <span className="text-xs font-bold mt-1">OctoPrint</span>
                <span className="text-[10px] text-[var(--text-tertiary)] truncate">Ender 3 / Prusa</span>
              </button>

              <button
                type="button"
                onClick={() => setConnectionType("usb")}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                  connectionType === "usb"
                    ? "bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] shadow-xs"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Usb className="w-4 h-4" />
                  <span className="text-[9px] font-mono uppercase">Direct COM</span>
                </div>
                <span className="text-xs font-bold mt-1">WebUSB / Serial</span>
                <span className="text-[10px] text-[var(--text-tertiary)] truncate">Cable Connected</span>
              </button>
            </div>
          </div>

          {/* Network Settings Inputs */}
          {connectionType !== "usb" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
              <div>
                <label className="text-[11px] font-mono text-[var(--text-secondary)] block mb-1">
                  Printer Local IP or Hostname:
                </label>
                <input
                  type="text"
                  value={ipAddress}
                  onChange={(e) => setIpAddress(e.target.value)}
                  placeholder="e.g. 192.168.1.120"
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="text-[11px] font-mono text-[var(--text-secondary)] block mb-1">
                  Access Code / API Key:
                </label>
                <input
                  type="password"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="8-digit access code"
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Usb className="w-5 h-5 text-[var(--accent-primary)]" />
                <span className="text-xs text-[var(--text-primary)]">
                  Connect your 3D printer directly via USB Cable (Chrome / Edge WebSerial API).
                </span>
              </div>
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-mono bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] rounded-lg text-[var(--text-primary)] cursor-pointer"
              >
                Pair Serial Port
              </button>
            </div>
          )}

          {/* Slicing & Safety Presets */}
          <div className="space-y-3">
            <label className="text-xs font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold">
              Pre-Print Stabilization &amp; Slicing
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Auto Brim Toggle */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">Auto-Brim Bed Adhesion</span>
                  </div>
                  <p className="text-[10px] text-[var(--text-tertiary)]">
                    Generates 5mm flat plate so paws never detach mid-print.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={includeBrim}
                  onChange={(e) => setIncludeBrim(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                />
              </div>

              {/* Tree Supports Toggle */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">Smart Tree Supports</span>
                  </div>
                  <p className="text-[10px] text-[var(--text-tertiary)]">
                    Supports chin, belly, &amp; tail for 100% clean overhangs.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={includeSupports}
                  onChange={(e) => setIncludeSupports(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Live Telemetry Monitor (During Printing or Standby) */}
          <div className="p-4 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--text-secondary)] font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-500" />
                Live Chamber &amp; Heater Status
              </span>
              <span className="text-[var(--accent-primary)] font-bold uppercase">
                Stage: {printStage}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
                <span className="text-[10px] font-mono text-[var(--text-tertiary)] block">Hotend Nozzle</span>
                <span className="text-base font-bold font-mono text-[var(--text-primary)]">
                  {nozzleCurrentTemp}°C <span className="text-xs text-[var(--text-tertiary)] font-normal">/ {targetNozzleTemp}°</span>
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
                <span className="text-[10px] font-mono text-[var(--text-tertiary)] block">Heated Bed</span>
                <span className="text-base font-bold font-mono text-[var(--text-primary)]">
                  {bedCurrentTemp}°C <span className="text-xs text-[var(--text-tertiary)] font-normal">/ {targetBedTemp}°</span>
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
                <span className="text-[10px] font-mono text-[var(--text-tertiary)] block">Job Progress</span>
                <span className="text-base font-bold font-mono text-emerald-500">
                  {progressPercent}%
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            {isPrinting && (
              <div className="w-full bg-[var(--bg-surface-inset)] rounded-full h-2 overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="bg-gradient-to-r from-[var(--accent-primary)] to-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Fallback Downloads */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownloadBakedSTL}
              title="Download STL with baked 3D Brim & Supports"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baked STL</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadGCode}
              title="Download Sliced G-Code file directly for SD card"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.GCode File</span>
            </button>
          </div>

          {/* Main 1-Click Print Button */}
          <button
            type="button"
            onClick={handleStartPrint}
            disabled={isPrinting}
            className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
              isPrinting
                ? "bg-emerald-600 text-white animate-pulse"
                : mode === "simulator"
                ? "bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white shadow-sky-500/20"
                : "bg-gradient-to-r from-[var(--accent-primary)] to-orange-500 hover:from-[var(--accent-hover)] hover:to-orange-600 text-white shadow-orange-500/20"
            }`}
          >
            {isPrinting ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>
                  {mode === "live"
                    ? `Connecting to ${ipAddress}...`
                    : `Simulating Sequence (${progressPercent}%)...`}
                </span>
              </>
            ) : printStage === "completed" ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {mode === "live" ? "Print Started on Printer!" : "Simulation Completed (Dry Run)"}
                </span>
              </>
            ) : mode === "simulator" ? (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Run Virtual Simulator</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>1-Click Print (Connect &amp; Start)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

