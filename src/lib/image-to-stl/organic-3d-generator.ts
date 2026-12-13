import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ProcessedImageGrid } from "./image-processor";

export interface Organic3DOptions {
  widthMm: number;
  heightMm: number;
  depthMm: number;
  roundness: number; // 0.5 to 2.0 (spherical vs peaked curvature)
  addPedestal?: boolean;
  pedestalHeightMm?: number;
}

/**
 * Generates a true 360-degree closed volumetric organic 3D mesh from an image silhouette.
 * Inflates both Front (+Z) and Back (-Z) shells seamlessly joined at the boundary seam.
 */
export function generateOrganic3DGeometry(
  grid: ProcessedImageGrid,
  options: Organic3DOptions
): THREE.BufferGeometry {
  const { heights, gridWidth: gw, gridHeight: gh } = grid;
  const { widthMm, heightMm, depthMm, roundness = 1.0 } = options;

  const dx = widthMm / (gw - 1);
  const dy = heightMm / (gh - 1);
  const halfW = widthMm / 2;
  const halfH = heightMm / 2;
  const halfDepth = depthMm / 2;

  // 1. Calculate 2D Euclidean Distance Field for Organic Volumetric Inflation
  const distField = new Float32Array(gw * gh);
  const threshold = 0.15; // Foreground cutoff

  // Binary mask
  const isForeground = new Uint8Array(gw * gh);
  for (let idx = 0; idx < gw * gh; idx++) {
    isForeground[idx] = heights[idx] > threshold ? 1 : 0;
  }

  // Two-pass Chamfer distance transform
  const INF = 9999;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const idx = y * gw + x;
      if (isForeground[idx] === 0) {
        distField[idx] = 0;
      } else {
        let minD = INF;
        if (x > 0) minD = Math.min(minD, distField[y * gw + (x - 1)] + 1);
        if (y > 0) minD = Math.min(minD, distField[(y - 1) * gw + x] + 1);
        if (x > 0 && y > 0) minD = Math.min(minD, distField[(y - 1) * gw + (x - 1)] + 1.414);
        if (x < gw - 1 && y > 0) minD = Math.min(minD, distField[(y - 1) * gw + (x + 1)] + 1.414);
        distField[idx] = minD === INF ? 0 : minD;
      }
    }
  }

  let maxDist = 0;
  for (let y = gh - 1; y >= 0; y--) {
    for (let x = gw - 1; x >= 0; x--) {
      const idx = y * gw + x;
      if (isForeground[idx] > 0) {
        let minD = distField[idx];
        if (x < gw - 1) minD = Math.min(minD, distField[y * gw + (x + 1)] + 1);
        if (y < gh - 1) minD = Math.min(minD, distField[(y + 1) * gw + x] + 1);
        if (x < gw - 1 && y < gh - 1) minD = Math.min(minD, distField[(y + 1) * gw + (x + 1)] + 1.414);
        if (x > 0 && y < gh - 1) minD = Math.min(minD, distField[(y + 1) * gw + (x - 1)] + 1.414);
        distField[idx] = minD;
        if (minD > maxDist) maxDist = minD;
      }
    }
  }

  if (maxDist <= 0) maxDist = 1;

  // Normalized organic thickness profile
  const zProfile = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) {
    if (isForeground[i] > 0) {
      const dNorm = Math.min(1.0, distField[i] / (maxDist * 0.75));
      // Smooth spherical bubble curve: sqrt(1 - (1 - d)^2)
      const bubble = Math.sqrt(Math.max(0, 1 - Math.pow(1 - dNorm, 2)));
      // Modulate with pixel relief details
      const detail = heights[i] * 0.35 + 0.65;
      zProfile[i] = Math.pow(bubble, roundness) * halfDepth * detail;
    } else {
      zProfile[i] = 0;
    }
  }

  // Construct true 360° closed mesh (Front Shell + Back Shell)
  const quads = (gw - 1) * (gh - 1);
  const totalTriangles = quads * 2 * 2; // 2 triangles per quad * 2 shells (front + back)
  const positions = new Float32Array(totalTriangles * 3 * 3);
  let ptr = 0;

  const getX = (i: number) => -halfW + i * dx;
  const getY = (j: number) => halfH - j * dy;

  function pushTriangle(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
  ) {
    positions[ptr++] = ax;
    positions[ptr++] = ay;
    positions[ptr++] = az;

    positions[ptr++] = bx;
    positions[ptr++] = by;
    positions[ptr++] = bz;

    positions[ptr++] = cx;
    positions[ptr++] = cy;
    positions[ptr++] = cz;
  }

  // FRONT SHELL (+Z elevation)
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const i0 = j * gw + i;
      const i1 = j * gw + (i + 1);
      const i2 = (j + 1) * gw + i;
      const i3 = (j + 1) * gw + (i + 1);

      // Only generate triangles if at least one vertex is part of the subject
      if (isForeground[i0] || isForeground[i1] || isForeground[i2] || isForeground[i3]) {
        const x0 = getX(i);
        const x1 = getX(i + 1);
        const y0 = getY(j);
        const y1 = getY(j + 1);

        const z0 = zProfile[i0];
        const z1 = zProfile[i1];
        const z2 = zProfile[i2];
        const z3 = zProfile[i3];

        pushTriangle(x0, y0, z0, x0, y1, z2, x1, y0, z1);
        pushTriangle(x1, y0, z1, x0, y1, z2, x1, y1, z3);
      }
    }
  }

  // BACK SHELL (-Z elevation, reverse winding for outward normal)
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const i0 = j * gw + i;
      const i1 = j * gw + (i + 1);
      const i2 = (j + 1) * gw + i;
      const i3 = (j + 1) * gw + (i + 1);

      if (isForeground[i0] || isForeground[i1] || isForeground[i2] || isForeground[i3]) {
        const x0 = getX(i);
        const x1 = getX(i + 1);
        const y0 = getY(j);
        const y1 = getY(j + 1);

        // Mirrored negative Z
        const z0 = -zProfile[i0];
        const z1 = -zProfile[i1];
        const z2 = -zProfile[i2];
        const z3 = -zProfile[i3];

        pushTriangle(x0, y0, z0, x1, y0, z1, x0, y1, z2);
        pushTriangle(x1, y0, z1, x1, y1, z3, x0, y1, z2);
      }
    }
  }

  let geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions.subarray(0, ptr), 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  // Ground base at Z_min = 0 on print bed
  let bb = geometry.boundingBox!;
  geometry.translate(0, 0, -bb.min.z);
  geometry.computeBoundingBox();
  bb = geometry.boundingBox!;

  // Add solid circular pedestal for 3D printer bed adhesion if requested
  if (options.addPedestal) {
    const pedestalH = options.pedestalHeightMm ?? 3.0;
    const sizeX = bb.max.x - bb.min.x;
    const sizeY = bb.max.y - bb.min.y;
    const radius = Math.max(sizeX, sizeY) * 0.52;
    const centerX = (bb.max.x + bb.min.x) / 2;
    const centerY = (bb.max.y + bb.min.y) / 2;

    const cyl = new THREE.CylinderGeometry(radius, radius * 1.04, pedestalH, 48);
    cyl.rotateX(Math.PI / 2);
    cyl.translate(centerX, centerY, pedestalH / 2);

    // Shift organic model up so it rests securely atop the pedestal with 0.3mm overlap for watertight adhesion
    geometry.translate(0, 0, pedestalH - 0.3);
    geometry.computeVertexNormals();

    const nonIndexedCyl = cyl.toNonIndexed();
    delete nonIndexedCyl.attributes.uv;
    nonIndexedCyl.computeVertexNormals();

    const merged = mergeGeometries([geometry, nonIndexedCyl]);
    if (merged) {
      geometry = merged;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
    }
  }

  return geometry;
}
