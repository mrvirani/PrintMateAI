import * as THREE from "three";
import type { MeshDiagnosticsResult, Dimensions3D } from "@/types/stl";

export function analyzeMeshDiagnostics(
  geometry: THREE.BufferGeometry,
  buildVolume: Dimensions3D = { x: 256, y: 256, z: 256 }
): MeshDiagnosticsResult {
  const position = geometry.attributes.position;
  if (!position || position.count === 0) {
    return {
      isReadable: false,
      triangleCount: 0,
      vertexCount: 0,
      boundaryEdges: 0,
      nonManifoldEdges: 0,
      isWatertight: false,
      degenerateFaces: 0,
      overhangPercent: 0,
      centerOfMass: null,
      bedContactAreaMm2: 0,
      adhesionRating: "brim-recommended",
      fitsBuildPlate: false,
      analyzedAt: new Date(),
    };
  }

  const numVertices = position.count;
  const numFaces = Math.floor(numVertices / 3);

  let degenerateCount = 0;
  let overhangFacesCount = 0;
  const edgeMap = new Map<string, number>();

  let totalSignedVolume = 0;
  let comX = 0;
  let comY = 0;
  let comZ = 0;

  // Track bed contact points (Z <= 0.2mm)
  let bedContactMinX = Infinity;
  let bedContactMaxX = -Infinity;
  let bedContactMinY = Infinity;
  let bedContactMaxY = -Infinity;
  let bedContactTrianglesArea = 0;

  for (let i = 0; i < numVertices; i += 3) {
    const ax = position.getX(i);
    const ay = position.getY(i);
    const az = position.getZ(i);

    const bx = position.getX(i + 1);
    const by = position.getY(i + 1);
    const bz = position.getZ(i + 1);

    const cx = position.getX(i + 2);
    const cy = position.getY(i + 2);
    const cz = position.getZ(i + 2);

    // Cross product: (B - A) x (C - A)
    const abX = bx - ax;
    const abY = by - ay;
    const abZ = bz - az;

    const acX = cx - ax;
    const acY = cy - ay;
    const acZ = cz - az;

    const crossX = abY * acZ - abZ * acY;
    const crossY = abZ * acX - abX * acZ;
    const crossZ = abX * acY - abY * acX;

    const area2 = crossX * crossX + crossY * crossY + crossZ * crossZ;
    const area = 0.5 * Math.sqrt(area2);

    // 1. Degenerate Triangles Check (Area < 10^-6 mm²)
    if (area < 1e-6) {
      degenerateCount++;
    }

    // 2. Overhang Angle Check: Normal vector pointing downwards past 45°
    const len = Math.sqrt(area2);
    if (len > 1e-8) {
      const normalZ = crossZ / len;
      // Normal vector pointing downward with vertical component < -cos(45°) = -0.7071
      if (normalZ < -0.7071) {
        overhangFacesCount++;
      }
    }

    // 3. Center of Mass Integration (Signed Tetrahedrons)
    const signedVol = (ax * crossX + ay * crossY + az * crossZ) / 6;
    totalSignedVolume += signedVol;
    comX += (signedVol * (ax + bx + cx)) / 4;
    comY += (signedVol * (ay + by + cy)) / 4;
    comZ += (signedVol * (az + bz + cz)) / 4;

    // 4. Bed Contact Footprint (Faces touching or within 0.15mm of bed surface Z=0)
    if (az <= 0.15 && bz <= 0.15 && cz <= 0.15) {
      bedContactTrianglesArea += area;
      bedContactMinX = Math.min(bedContactMinX, ax, bx, cx);
      bedContactMaxX = Math.max(bedContactMaxX, ax, bx, cx);
      bedContactMinY = Math.min(bedContactMinY, ay, by, cy);
      bedContactMaxY = Math.max(bedContactMaxY, ay, by, cy);
    }

    // 5. Edge Boundary Hash (Tolerance quantized to 0.01mm)
    const kA = `${ax.toFixed(2)},${ay.toFixed(2)},${az.toFixed(2)}`;
    const kB = `${bx.toFixed(2)},${by.toFixed(2)},${bz.toFixed(2)}`;
    const kC = `${cx.toFixed(2)},${cy.toFixed(2)},${cz.toFixed(2)}`;

    const e1 = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
    const e2 = kB < kC ? `${kB}|${kC}` : `${kC}|${kB}`;
    const e3 = kC < kA ? `${kC}|${kA}` : `${kA}|${kC}`;

    edgeMap.set(e1, (edgeMap.get(e1) || 0) + 1);
    edgeMap.set(e2, (edgeMap.get(e2) || 0) + 1);
    edgeMap.set(e3, (edgeMap.get(e3) || 0) + 1);
  }

  // Count open boundary edges and non-manifold edges
  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edgeMap.values()) {
    if (count === 1) {
      boundaryEdges++;
    } else if (count > 2) {
      nonManifoldEdges++;
    }
  }

  // Calculate center of mass
  const absVolume = Math.abs(totalSignedVolume);
  const centerOfMass: Dimensions3D | null =
    absVolume > 0.001
      ? {
          x: Number((comX / totalSignedVolume).toFixed(2)),
          y: Number((comY / totalSignedVolume).toFixed(2)),
          z: Number((comZ / totalSignedVolume).toFixed(2)),
        }
      : null;

  // Bounding box dimensions vs build volume
  geometry.computeBoundingBox();
  const box = geometry.boundingBox || new THREE.Box3();
  const dimX = box.max.x - box.min.x;
  const dimY = box.max.y - box.min.y;
  const dimZ = box.max.z - box.min.z;

  const fitsBuildPlate =
    dimX <= buildVolume.x && dimY <= buildVolume.y && dimZ <= buildVolume.z;

  // Bed adhesion rating
  let adhesionRating: "excellent" | "adequate" | "brim-recommended" = "adequate";
  const modelFootprint = dimX * dimY;
  const contactArea = Number(bedContactTrianglesArea.toFixed(1));

  if (contactArea > 350 || (modelFootprint > 0 && contactArea / modelFootprint > 0.25)) {
    adhesionRating = "excellent";
  } else if (contactArea < 80 || (modelFootprint > 0 && contactArea / modelFootprint < 0.08)) {
    adhesionRating = "brim-recommended";
  }

  const overhangPercent =
    numFaces > 0 ? Number(((overhangFacesCount / numFaces) * 100).toFixed(1)) : 0;

  return {
    isReadable: true,
    triangleCount: numFaces,
    vertexCount: numVertices,
    boundaryEdges,
    nonManifoldEdges,
    isWatertight: boundaryEdges === 0 && nonManifoldEdges === 0,
    degenerateFaces: degenerateCount,
    overhangPercent,
    centerOfMass,
    bedContactAreaMm2: contactArea,
    adhesionRating,
    fitsBuildPlate,
    analyzedAt: new Date(),
  };
}
