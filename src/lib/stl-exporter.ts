import type * as THREE from "three";

/**
 * Encodes a Three.js BufferGeometry into a clean, standard binary STL ArrayBuffer.
 */
export function exportGeometryToBinarySTL(
  geometry: THREE.BufferGeometry,
  headerTitle = "PrintMate AI — Centered Binary STL"
): ArrayBuffer {
  const position = geometry.attributes.position;
  if (!position) {
    throw new Error("Geometry has no position attribute.");
  }

  const numTriangles = position.count / 3;
  const buffer = new ArrayBuffer(84 + 50 * numTriangles);
  const view = new DataView(buffer);

  // Write 80-byte header
  const safeHeader = headerTitle.slice(0, 80);
  for (let i = 0; i < safeHeader.length; i++) {
    view.setUint8(i, safeHeader.charCodeAt(i));
  }

  // Write number of triangles at offset 80
  view.setUint32(80, numTriangles, true);

  let offset = 84;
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
    const len = Math.sqrt(crossX * crossX + crossY * crossY + crossZ * crossZ) || 1;

    // Normal
    view.setFloat32(offset, crossX / len, true);
    view.setFloat32(offset + 4, crossY / len, true);
    view.setFloat32(offset + 8, crossZ / len, true);

    // Vertex 1
    view.setFloat32(offset + 12, ax, true);
    view.setFloat32(offset + 16, ay, true);
    view.setFloat32(offset + 20, az, true);

    // Vertex 2
    view.setFloat32(offset + 24, bx, true);
    view.setFloat32(offset + 28, by, true);
    view.setFloat32(offset + 32, bz, true);

    // Vertex 3
    view.setFloat32(offset + 36, cx, true);
    view.setFloat32(offset + 40, cy, true);
    view.setFloat32(offset + 44, cz, true);

    // Attribute byte count (0)
    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }

  return buffer;
}

/**
 * Triggers browser file download from Blob.
 */
export function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
