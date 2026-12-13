import * as THREE from "three";
import type { ProcessedImageGrid } from "./image-processor";

export interface GeometryGenerationOptions {
  widthMm: number;
  heightMm: number;
  baseThicknessMm: number;
  reliefHeightMm: number;
}

/**
 * Generates an authentic, 100% watertight, manifold 3D BufferGeometry
 * from a 2D heightfield grid with a flat base and sealed side walls.
 */
export function generateHeightfieldGeometry(
  grid: ProcessedImageGrid,
  options: GeometryGenerationOptions
): THREE.BufferGeometry {
  const { heights, gridWidth: gw, gridHeight: gh } = grid;
  const { widthMm, heightMm, baseThicknessMm, reliefHeightMm } = options;

  const topQuads = (gw - 1) * (gh - 1);
  const bottomQuads = (gw - 1) * (gh - 1);
  const sideQuads = 2 * (gw - 1) + 2 * (gh - 1);
  const totalTriangles = (topQuads + bottomQuads + sideQuads) * 2;
  const totalVertices = totalTriangles * 3;

  const positions = new Float32Array(totalVertices * 3);
  let ptr = 0;

  const dx = widthMm / (gw - 1);
  const dy = heightMm / (gh - 1);
  const halfW = widthMm / 2;
  const halfH = heightMm / 2;

  // Helper to get coordinates
  const getX = (i: number) => -halfW + i * dx;
  const getY = (j: number) => halfH - j * dy; // Standard 3D: j=0 is Top (+Y), j=gh-1 is Bottom (-Y)
  const getTopZ = (i: number, j: number) =>
    baseThicknessMm + heights[j * gw + i] * reliefHeightMm;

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

  // 1. TOP SURFACE HEIGHTFIELD (Triangles facing +Z)
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const x0 = getX(i);
      const x1 = getX(i + 1);
      const y0 = getY(j);
      const y1 = getY(j + 1);

      const z00 = getTopZ(i, j);
      const z10 = getTopZ(i + 1, j);
      const z01 = getTopZ(i, j + 1);
      const z11 = getTopZ(i + 1, j + 1);

      // Triangle 1: (i, j) -> (i, j+1) -> (i+1, j)
      pushTriangle(
        x0, y0, z00,
        x0, y1, z01,
        x1, y0, z10
      );

      // Triangle 2: (i+1, j) -> (i, j+1) -> (i+1, j+1)
      pushTriangle(
        x1, y0, z10,
        x0, y1, z01,
        x1, y1, z11
      );
    }
  }

  // 2. BOTTOM SURFACE (Flat plate at Z = 0, facing -Z)
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const x0 = getX(i);
      const x1 = getX(i + 1);
      const y0 = getY(j);
      const y1 = getY(j + 1);

      // Reverse winding for bottom so normal points -Z
      pushTriangle(
        x0, y0, 0,
        x1, y0, 0,
        x0, y1, 0
      );

      pushTriangle(
        x1, y0, 0,
        x1, y1, 0,
        x0, y1, 0
      );
    }
  }

  // 3. NORTH SIDE WALL (j = 0, top border, facing +Y)
  for (let i = 0; i < gw - 1; i++) {
    const x0 = getX(i);
    const x1 = getX(i + 1);
    const y0 = getY(0);
    const z0 = getTopZ(i, 0);
    const z1 = getTopZ(i + 1, 0);

    pushTriangle(
      x0, y0, z0,
      x1, y0, z1,
      x0, y0, 0
    );

    pushTriangle(
      x1, y0, z1,
      x1, y0, 0,
      x0, y0, 0
    );
  }

  // 4. SOUTH SIDE WALL (j = gh - 1, bottom border, facing -Y)
  for (let i = 0; i < gw - 1; i++) {
    const x0 = getX(i);
    const x1 = getX(i + 1);
    const y1 = getY(gh - 1);
    const z0 = getTopZ(i, gh - 1);
    const z1 = getTopZ(i + 1, gh - 1);

    pushTriangle(
      x0, y1, z0,
      x0, y1, 0,
      x1, y1, z1
    );

    pushTriangle(
      x1, y1, z1,
      x0, y1, 0,
      x1, y1, 0
    );
  }

  // 5. WEST SIDE WALL (i = 0, left border, facing -X)
  for (let j = 0; j < gh - 1; j++) {
    const x0 = getX(0);
    const y0 = getY(j);
    const y1 = getY(j + 1);
    const z0 = getTopZ(0, j);
    const z1 = getTopZ(0, j + 1);

    pushTriangle(
      x0, y0, z0,
      x0, y0, 0,
      x0, y1, z1
    );

    pushTriangle(
      x0, y1, z1,
      x0, y0, 0,
      x0, y1, 0
    );
  }

  // 6. EAST SIDE WALL (i = gw - 1, right border, facing +X)
  for (let j = 0; j < gh - 1; j++) {
    const x1 = getX(gw - 1);
    const y0 = getY(j);
    const y1 = getY(j + 1);
    const z0 = getTopZ(gw - 1, j);
    const z1 = getTopZ(gw - 1, j + 1);

    pushTriangle(
      x1, y0, z0,
      x1, y1, z1,
      x1, y0, 0
    );

    pushTriangle(
      x1, y1, z1,
      x1, y1, 0,
      x1, y0, 0
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  return geometry;
}
