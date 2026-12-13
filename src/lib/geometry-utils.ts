import * as THREE from "three";
import type { Dimensions3D, BoundingBox3D } from "@/types/stl";

/**
 * Calculates accurate bounding box dimensions and center coordinates from a BufferGeometry.
 */
export function calculateGeometryBounds(geometry: THREE.BufferGeometry): {
  dimensions: Dimensions3D;
  boundingBox: BoundingBox3D;
  center: Dimensions3D;
} {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox || new THREE.Box3();

  const min = {
    x: Number(box.min.x.toFixed(2)),
    y: Number(box.min.y.toFixed(2)),
    z: Number(box.min.z.toFixed(2)),
  };

  const max = {
    x: Number(box.max.x.toFixed(2)),
    y: Number(box.max.y.toFixed(2)),
    z: Number(box.max.z.toFixed(2)),
  };

  const dimensions = {
    x: Number(Math.max(0, max.x - min.x).toFixed(2)),
    y: Number(Math.max(0, max.y - min.y).toFixed(2)),
    z: Number(Math.max(0, max.z - min.z).toFixed(2)),
  };

  const center = {
    x: Number(((min.x + max.x) / 2).toFixed(2)),
    y: Number(((min.y + max.y) / 2).toFixed(2)),
    z: Number(((min.z + max.z) / 2).toFixed(2)),
  };

  return { dimensions, boundingBox: { min, max }, center };
}

/**
 * Centers the geometry at X=0, Y=0 and offsets Z so the bottom rests precisely at Z=0 (the build plate surface).
 * In 3D printing, the XY origin is at the bed center and Z=0 is the print surface.
 */
export function centerGeometryOnBuildPlate(geometry: THREE.BufferGeometry): {
  geometry: THREE.BufferGeometry;
  offset: Dimensions3D;
} {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox || new THREE.Box3();

  const centerX = (box.min.x + box.max.x) / 2;
  const centerY = (box.min.y + box.max.y) / 2;
  const bottomZ = box.min.z;

  const offsetX = -centerX;
  const offsetY = -centerY;
  const offsetZ = -bottomZ;

  geometry.translate(offsetX, offsetY, offsetZ);
  geometry.computeBoundingBox();

  return {
    geometry,
    offset: {
      x: Number(offsetX.toFixed(2)),
      y: Number(offsetY.toFixed(2)),
      z: Number(offsetZ.toFixed(2)),
    },
  };
}

/**
 * Calculates the total surface area of a triangular mesh geometry in mm².
 */
export function calculateSurfaceArea(geometry: THREE.BufferGeometry): number {
  const position = geometry.attributes.position;
  if (!position) return 0;

  let totalArea = 0;
  for (let i = 0; i < position.count; i += 3) {
    const ax = position.getX(i);
    const ay = position.getY(i);
    const az = position.getZ(i);

    const bx = position.getX(i + 1);
    const by = position.getY(i + 1);
    const bz = position.getZ(i + 1);

    const cx = position.getX(i + 2);
    const cy = position.getY(i + 2);
    const cz = position.getZ(i + 2);

    const abX = bx - ax;
    const abY = by - ay;
    const abZ = bz - az;

    const acX = cx - ax;
    const acY = cy - ay;
    const acZ = cz - az;

    const crossX = abY * acZ - abZ * acY;
    const crossY = abZ * acX - abX * acZ;
    const crossZ = abX * acY - abY * acX;

    const area = 0.5 * Math.sqrt(crossX * crossX + crossY * crossY + crossZ * crossZ);
    totalArea += area;
  }

  return Number(totalArea.toFixed(2));
}

/**
 * Calculates mesh volume in mm³ using the signed tetrahedron algorithm.
 * Note: mathematically valid and accurate only for closed (manifold) meshes.
 */
export function calculateMeshVolume(geometry: THREE.BufferGeometry): number {
  const position = geometry.attributes.position;
  if (!position) return 0;

  let totalVolume = 0;
  for (let i = 0; i < position.count; i += 3) {
    const ax = position.getX(i);
    const ay = position.getY(i);
    const az = position.getZ(i);

    const bx = position.getX(i + 1);
    const by = position.getY(i + 1);
    const bz = position.getZ(i + 1);

    const cx = position.getX(i + 2);
    const cy = position.getY(i + 2);
    const cz = position.getZ(i + 2);

    // v1 . (v2 x v3)
    const crossX = by * cz - bz * cy;
    const crossY = bz * cx - bx * cz;
    const crossZ = bx * cy - by * cx;

    totalVolume += ax * crossX + ay * crossY + az * crossZ;
  }

  return Number((Math.abs(totalVolume) / 6).toFixed(2));
}

/**
 * Deterministically formats an integer with comma thousands separators,
 * guaranteeing 100% identical output in both SSR (Node.js) and browser (any client locale),
 * completely eliminating React hydration mismatch warnings.
 */
export function formatCount(count: number): string {
  if (count === undefined || count === null || isNaN(count)) return "0";
  return Math.round(count).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Formats dimension object to standard engineering string: "XX.X × YY.Y × ZZ.Z mm"
 */
export function formatDimensions(dims: Dimensions3D): string {
  const round = (val: number) => (Math.round((val + Number.EPSILON) * 10) / 10).toFixed(1);
  return `${round(dims.x)} × ${round(dims.y)} × ${round(dims.z)} mm`;
}

/**
 * Formats file size in bytes to human-readable string (KB, MB).
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Formats print duration in hours to direct human-friendly string: e.g. "3h 48m", "45m", or "2h"
 */
export function formatPrintDuration(hours: number): string {
  if (!hours || isNaN(hours) || hours <= 0) return "0m";
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
