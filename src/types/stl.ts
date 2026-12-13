import type * as THREE from "three";

export interface Dimensions3D {
  x: number;
  y: number;
  z: number;
}

export interface BoundingBox3D {
  min: Dimensions3D;
  max: Dimensions3D;
}

export interface MeshDiagnosticsResult {
  isReadable: boolean;
  triangleCount: number;
  vertexCount: number;
  boundaryEdges: number;
  nonManifoldEdges: number;
  isWatertight: boolean;
  degenerateFaces: number;
  overhangPercent: number;
  centerOfMass: Dimensions3D | null;
  bedContactAreaMm2: number;
  adhesionRating: "excellent" | "adequate" | "brim-recommended";
  fitsBuildPlate: boolean;
  analyzedAt: Date;
}

export interface ModelPart {
  id: string;
  name: string;
  geometry?: THREE.BufferGeometry;
  triangleCount: number;
  dimensionsMm: Dimensions3D;
  volumeMm3?: number;
  color?: string;
  visible?: boolean;
  url?: string;
}

export interface ParsedModel {
  id: string;
  name: string;
  sizeBytes: number;
  format: "binary" | "ascii" | "3mf";
  geometry: THREE.BufferGeometry;
  triangleCount: number;
  vertexCount: number;
  boundingBox: BoundingBox3D;
  dimensionsMm: Dimensions3D;
  center: Dimensions3D;
  surfaceAreaMm2?: number;
  volumeMm3?: number;
  diagnostics?: MeshDiagnosticsResult;
  loadedAt: Date;
  isAssembly?: boolean;
  partsCount?: number;
  parts?: ModelPart[];
  group?: THREE.Group;
}

export interface BuildVolume {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  shape: "rectangular" | "circular";
  manufacturer?: string;
}

export interface MaterialProfile {
  id: string;
  name: string;
  category: "Standard" | "Engineering" | "Flexible" | "Composite";
  densityGCm3: number;
  defaultPricePerKg: number;
  nozzleTempC: number;
  bedTempC: number;
  description: string;
}

export interface ViewportSettings {
  showGrid: boolean;
  showAxes: boolean;
  showWireframe: boolean;
  showBoundingBox: boolean;
  showClipping: boolean;
  clipHeightPercent: number; // 0 to 100%
  materialMode: "standard" | "matte" | "metallic" | "normals" | "xray" | "clay";
  autoRotate: boolean;
}
