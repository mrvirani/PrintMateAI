import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { ThreeMFLoader } from "three/examples/jsm/loaders/3MFLoader.js";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ParsedModel, ModelPart } from "@/types/stl";
import {
  calculateGeometryBounds,
  centerGeometryOnBuildPlate,
  calculateSurfaceArea,
  calculateMeshVolume,
} from "./geometry-utils";
import { analyzeMeshDiagnostics } from "./mesh-diagnostics";

export const MAX_STL_FILE_SIZE_BYTES = 150 * 1024 * 1024; // 150 Megabytes for high-definition multi-part models and assemblies

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates file meta before reading: checks filename extension and size limit.
 * Supports both .stl and .3mf 3D print formats.
 */
export function validateSTLFile(file: { name: string; size: number }): ValidationResult {
  if (!file) {
    return { valid: false, error: "No file provided." };
  }

  const nameLower = file.name.toLowerCase();
  const isSupported = nameLower.endsWith(".stl") || nameLower.endsWith(".3mf");
  if (!isSupported) {
    return {
      valid: false,
      error: `Invalid file extension "${file.name}". PrintMate AI supports .stl and .3mf models.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `The selected file "${file.name}" is empty (0 bytes).`,
    };
  }

  if (file.size > MAX_STL_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMb} MB) exceeds the 50 MB client-side inspection limit.`,
    };
  }

  return { valid: true };
}

/**
 * Accurately determines if an STL ArrayBuffer is binary, ASCII, or invalid.
 */
export function detectSTLFormat(buffer: ArrayBuffer): "binary" | "ascii" | "invalid" {
  if (!buffer || buffer.byteLength === 0) {
    return "invalid";
  }

  // Check binary formula: 80-byte header + 4-byte uint32 triangle count + 50 bytes per triangle
  if (buffer.byteLength >= 84) {
    try {
      const view = new DataView(buffer);
      const triangleCount = view.getUint32(80, true);
      const expectedBinarySize = 84 + 50 * triangleCount;

      if (buffer.byteLength === expectedBinarySize) {
        return "binary";
      }
    } catch {
      // Fall through to ASCII check
    }
  }

  // ASCII detection
  try {
    const sampleSize = Math.min(buffer.byteLength, 1024);
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const textSample = decoder.decode(new Uint8Array(buffer, 0, sampleSize)).toLowerCase();

    if (textSample.includes("solid") && (textSample.includes("facet") || textSample.includes("endsolid"))) {
      return "ascii";
    }
  } catch {
    return "invalid";
  }

  // If binary header was present but buffer had extra padding, check if STLLoader can parse
  return "binary";
}

/**
 * In-browser 3MF parsing engine using Three.js ThreeMFLoader.
 * Extracts all component part meshes and merges into unified geometry for inspection.
 */
export function parse3MF(buffer: ArrayBuffer, fileName: string, sizeBytes?: number): ParsedModel {
  const actualSizeBytes = sizeBytes ?? buffer.byteLength;

  if (actualSizeBytes > MAX_STL_FILE_SIZE_BYTES) {
    throw new Error(
      `File size (${(actualSizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds 150 MB limit.`
    );
  }

  const loader = new ThreeMFLoader();
  let group: THREE.Group;

  try {
    group = loader.parse(buffer);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse 3MF model from "${fileName}": ${msg}`);
  }

  const geometries: THREE.BufferGeometry[] = [];
  const parts: ModelPart[] = [];
  let totalTriangles = 0;
  let totalVertices = 0;

  group.updateMatrixWorld(true);

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && (child as THREE.Mesh).geometry) {
      const mesh = child as THREE.Mesh;
      const geom = mesh.geometry.clone();
      geom.applyMatrix4(mesh.matrixWorld);

      if (!geom.attributes.normal || geom.attributes.normal.count === 0) {
        geom.computeVertexNormals();
      }

      geometries.push(geom);
      const pos = geom.attributes.position;
      const triCount = geom.index ? geom.index.count / 3 : pos.count / 3;
      totalTriangles += triCount;
      totalVertices += pos.count;

      const partBounds = calculateGeometryBounds(geom);

      parts.push({
        id: mesh.name || `part-${parts.length + 1}`,
        name: mesh.name ? mesh.name.replace(/[-_]/g, " ") : `Component Part ${parts.length + 1}`,
        geometry: geom,
        triangleCount: Math.round(triCount),
        dimensionsMm: partBounds.dimensions,
        volumeMm3: calculateMeshVolume(geom),
      });
    }
  });

  let unifiedGeom: THREE.BufferGeometry;
  if (geometries.length === 1) {
    unifiedGeom = geometries[0];
  } else if (geometries.length > 1) {
    const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
    unifiedGeom = BufferGeometryUtils.mergeGeometries(nonIndexed, false) || nonIndexed[0];
  } else {
    throw new Error(`The 3MF file "${fileName}" contains no 3D mesh objects.`);
  }

  centerGeometryOnBuildPlate(unifiedGeom);
  unifiedGeom.computeVertexNormals();

  const bounds = calculateGeometryBounds(unifiedGeom);
  const surfaceAreaMm2 = calculateSurfaceArea(unifiedGeom);
  const volumeMm3 = calculateMeshVolume(unifiedGeom);
  const diagnostics = analyzeMeshDiagnostics(unifiedGeom);

  const modelId = `${fileName.replace(/[^a-zA-Z0-9_-]/g, "_")}-${Date.now()}`;

  return {
    id: modelId,
    name: fileName,
    sizeBytes: actualSizeBytes,
    format: "3mf",
    geometry: unifiedGeom,
    triangleCount: Math.round(totalTriangles),
    vertexCount: totalVertices,
    boundingBox: bounds.boundingBox,
    dimensionsMm: bounds.dimensions,
    center: bounds.center,
    surfaceAreaMm2,
    volumeMm3,
    diagnostics,
    loadedAt: new Date(),
    isAssembly: parts.length > 1,
    partsCount: parts.length,
    parts,
    group,
  };
}

/**
 * In-browser 3D model parsing engine.
 * Automatically delegates to 3MFLoader or STLLoader based on file format.
 */
export function parseSTL(buffer: ArrayBuffer, fileName: string, sizeBytes?: number): ParsedModel {
  if (fileName.toLowerCase().endsWith(".3mf")) {
    return parse3MF(buffer, fileName, sizeBytes);
  }

  const actualSizeBytes = sizeBytes ?? buffer.byteLength;

  if (actualSizeBytes > MAX_STL_FILE_SIZE_BYTES) {
    throw new Error(
      `File size (${(actualSizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds 150 MB limit.`
    );
  }

  const format = detectSTLFormat(buffer);
  if (format === "invalid") {
    throw new Error(`The file "${fileName}" is not a recognizable STL mesh.`);
  }

  const loader = new STLLoader();
  let geometry;

  try {
    geometry = loader.parse(buffer);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse STL geometry from "${fileName}": ${msg}`);
  }

  if (!geometry.attributes.position || geometry.attributes.position.count === 0) {
    throw new Error(`The STL file "${fileName}" contains zero 3D vertices or faces.`);
  }

  // Align model on build plate (Z=0 at bottom, centered in X/Y)
  centerGeometryOnBuildPlate(geometry);

  // Compute normals if not already generated
  if (!geometry.attributes.normal || geometry.attributes.normal.count === 0) {
    geometry.computeVertexNormals();
  }

  const vertexCount = geometry.attributes.position.count;
  const triangleCount = vertexCount / 3;
  const bounds = calculateGeometryBounds(geometry);
  const surfaceAreaMm2 = calculateSurfaceArea(geometry);
  const volumeMm3 = calculateMeshVolume(geometry);
  const diagnostics = analyzeMeshDiagnostics(geometry);

  const modelId = `${fileName.replace(/[^a-zA-Z0-9_-]/g, "_")}-${Date.now()}`;

  return {
    id: modelId,
    name: fileName,
    sizeBytes: actualSizeBytes,
    format: format === "ascii" ? "ascii" : "binary",
    geometry,
    triangleCount,
    vertexCount,
    boundingBox: bounds.boundingBox,
    dimensionsMm: bounds.dimensions,
    center: bounds.center,
    surfaceAreaMm2,
    volumeMm3,
    diagnostics,
    loadedAt: new Date(),
  };
}

/**
 * Reads a File object as an ArrayBuffer client-side using FileReader.
 */
export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read file as ArrayBuffer."));
      }
    };
    reader.onerror = () => reject(reader.error || new Error("File read error."));
    reader.readAsArrayBuffer(file);
  });
}
