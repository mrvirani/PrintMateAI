import * as THREE from "three";

/**
 * Parses a Wavefront .OBJ string into a clean Three.js BufferGeometry,
 * oriented upright with base at Z=0 for 3D printing.
 */
export function parseOBJ(
  objText: string,
  targetMaxDimMm = 100
): THREE.BufferGeometry {
  const vertices: number[] = [];
  const positions: number[] = [];

  const lines = objText.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;

    if (line.startsWith("v ")) {
      const parts = line.split(/\s+/).slice(1);
      const x = parseFloat(parts[0]);
      const y = parseFloat(parts[1]);
      const z = parseFloat(parts[2]);
      if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
        vertices.push(x, y, z);
      }
    } else if (line.startsWith("f ")) {
      const parts = line.split(/\s+/).slice(1);
      if (parts.length < 3) continue;

      const faceIndices: number[] = [];
      for (const part of parts) {
        const vIndexStr = part.split("/")[0];
        const vIndex = parseInt(vIndexStr, 10);
        if (!isNaN(vIndex)) {
          // OBJ indices are 1-based, or negative relative
          const resolvedIndex = vIndex > 0 ? vIndex - 1 : vertices.length / 3 + vIndex;
          faceIndices.push(resolvedIndex);
        }
      }

      // Triangulate polygons (Fan triangulation)
      for (let j = 1; j < faceIndices.length - 1; j++) {
        const i0 = faceIndices[0];
        const i1 = faceIndices[j];
        const i2 = faceIndices[j + 1];

        // Push 3 vertices (each has x, y, z)
        positions.push(
          vertices[i0 * 3], vertices[i0 * 3 + 1], vertices[i0 * 3 + 2],
          vertices[i1 * 3], vertices[i1 * 3 + 1], vertices[i1 * 3 + 2],
          vertices[i2 * 3], vertices[i2 * 3 + 1], vertices[i2 * 3 + 2]
        );
      }
    }
  }

  if (positions.length === 0) {
    throw new Error("No geometric faces found in OBJ data.");
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  // Orient upright and scale to physical millimeters
  const bb = geometry.boundingBox!;
  const size = new THREE.Vector3();
  bb.getSize(size);
  const currentMax = Math.max(size.x, size.y, size.z);

  const scale = currentMax > 0 ? targetMaxDimMm / currentMax : 1.0;
  geometry.scale(scale, scale, scale);

  // Recalculate bounding box after scale
  geometry.computeBoundingBox();
  const bbAfter = geometry.boundingBox!;
  const center = new THREE.Vector3();
  bbAfter.getCenter(center);

  // Center X and Y at 0, ground Z_min at 0
  geometry.translate(-center.x, -center.y, -bbAfter.min.z);
  geometry.computeBoundingBox();

  return geometry;
}
