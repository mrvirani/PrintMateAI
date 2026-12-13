import type * as THREE from "three";
import type { MeshDiagnosticsResult } from "./stl";

export type ConversionMode = "lithophane" | "relief" | "heightmap" | "sculpture360";
export type ResolutionPreset = "low" | "medium" | "high";
export type ReliefType = "emboss" | "engrave";

export interface Sculpture360Settings {
  engine: "huggingface" | "organic360";
  depthMm: number;        // 10 - 150 mm (default 40)
  widthMm: number;        // 40 - 200 mm (default 80)
  heightMm: number;       // 40 - 200 mm (default 100)
  roundness: number;      // 0.5 - 2.0 (default 1.0)
  addPedestal: boolean;   // Stable flat base for print bed adhesion (default true)
  pedestalHeightMm: number; // 1 - 8 mm (default 3.0)
  hfToken: string;        // Optional free Hugging Face token
  resolution: ResolutionPreset;
}

export interface LithophaneSettings {
  minThicknessMm: number; // 0.6 - 2.0 mm (default 0.8)
  maxThicknessMm: number; // 2.0 - 5.0 mm (default 3.0)
  widthMm: number;        // 50 - 250 mm (default 100)
  heightMm: number;       // 50 - 250 mm (auto-calculated from aspect ratio)
  maintainAspectRatio: boolean;
  invert: boolean;        // true = bright is thick, false = dark is thick (default false)
  resolution: ResolutionPreset;
  smoothing: number;      // 0 - 3 (radius of smoothing)
}

export interface ReliefSettings {
  reliefHeightMm: number;  // 1.0 - 15.0 mm (default 2.5)
  baseThicknessMm: number; // 0.8 - 6.0 mm (default 2.0)
  widthMm: number;         // 50 - 250 mm (default 100)
  heightMm: number;        // 50 - 250 mm
  maintainAspectRatio: boolean;
  mode: ReliefType;        // "emboss" (raised) vs "engrave" (recessed)
  threshold: number;       // 0 - 255 (default 128)
  invertForeground: boolean;
  borderFrame: boolean;    // Add raised border around the model
  borderWidthMm: number;   // 1.0 - 10.0 mm (default 3.0)
  resolution: ResolutionPreset;
  smoothing: number;       // 0 - 3
}

export interface HeightmapSettings {
  terrainHeightMm: number; // 2.0 - 30.0 mm (default 8.0)
  baseThicknessMm: number; // 1.0 - 6.0 mm (default 2.0)
  widthMm: number;         // 50 - 250 mm (default 120)
  heightMm: number;        // 50 - 250 mm
  maintainAspectRatio: boolean;
  invert: boolean;
  resolution: ResolutionPreset;
  smoothing: number;       // 0 - 5
}

export interface ImageToStlResult {
  geometry: THREE.BufferGeometry;
  stlBuffer: ArrayBuffer;
  dimensionsMm: { x: number; y: number; z: number };
  triangleCount: number;
  vertexCount: number;
  volumeMm3: number;
  diagnostics: MeshDiagnosticsResult;
  filename: string;
  generatedAt: Date;
}
