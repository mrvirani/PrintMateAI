import * as THREE from "three";

export interface SupportGeneratorOptions {
  brimWidthMm?: number; // Radial brim extension in mm (e.g., 5.0 mm)
  brimHeightMm?: number; // Layer height for brim (e.g., 0.4 mm for 2 layers)
  overhangThresholdDeg?: number; // Overhang angle threshold in degrees (e.g., 45°)
  pillarRadiusMm?: number; // Support pillar radius in mm (e.g., 1.5 - 2.5 mm)
  pillarSegments?: number; // Radial circle segments for pillar cylinders (e.g., 8-12)
}

/**
 * Generates a clean, watertight 3D adhesion brim geometry around the model's bed contact points (Z <= 0.2mm).
 */
export function generateBrimGeometry(
  geometry: THREE.BufferGeometry,
  options: SupportGeneratorOptions = {}
): THREE.BufferGeometry | null {
  const { brimWidthMm = 5.0, brimHeightMm = 0.4 } = options;

  const position = geometry.attributes.position;
  if (!position || position.count === 0) return null;

  // 1. Identify all vertices touching the build plate (Z <= 0.25mm)
  const contactPoints: { x: number; y: number }[] = [];
  const numVertices = position.count;

  for (let i = 0; i < numVertices; i++) {
    const z = position.getZ(i);
    if (z <= 0.25) {
      contactPoints.push({
        x: position.getX(i),
        y: position.getY(i),
      });
    }
  }

  if (contactPoints.length === 0) {
    // If no vertices strictly at Z <= 0.25, use the lowest bounding box points
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    if (!bb) return null;
    const minZ = bb.min.z;
    for (let i = 0; i < numVertices; i++) {
      if (position.getZ(i) <= minZ + 0.5) {
        contactPoints.push({
          x: position.getX(i),
          y: position.getY(i),
        });
      }
    }
  }

  if (contactPoints.length === 0) return null;

  // 2. Cluster contact points to prevent duplicate overlapping pills
  const sampleGridSize = 2.0; // 2mm grid spacing for contact centers
  const gridMap = new Map<string, { x: number; y: number }>();

  for (const pt of contactPoints) {
    const gx = Math.round(pt.x / sampleGridSize);
    const gy = Math.round(pt.y / sampleGridSize);
    const key = `${gx},${gy}`;
    if (!gridMap.has(key)) {
      gridMap.set(key, pt);
    }
  }

  const clusteredCenters = Array.from(gridMap.values());
  const segmentCount = 10;
  const positions: number[] = [];
  const normals: number[] = [];

  // 3. For each contact cluster, create a cylindrical brim disk extending outwards by brimWidthMm
  for (const center of clusteredCenters) {
    const radius = brimWidthMm;
    const halfH = brimHeightMm / 2;

    // Create a 3D cylinder disk centered at (center.x, center.y, halfH)
    for (let s = 0; s < segmentCount; s++) {
      const angle1 = (s / segmentCount) * Math.PI * 2;
      const angle2 = ((s + 1) / segmentCount) * Math.PI * 2;

      const cos1 = Math.cos(angle1);
      const sin1 = Math.sin(angle1);
      const cos2 = Math.cos(angle2);
      const sin2 = Math.sin(angle2);

      const x1 = center.x + radius * cos1;
      const y1 = center.y + radius * sin1;
      const x2 = center.x + radius * cos2;
      const y2 = center.y + radius * sin2;

      // Top face triangle (Z = brimHeightMm, normal [0, 0, 1])
      positions.push(
        center.x, center.y, brimHeightMm,
        x1, y1, brimHeightMm,
        x2, y2, brimHeightMm
      );
      normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1);

      // Bottom face triangle (Z = 0, normal [0, 0, -1])
      positions.push(
        center.x, center.y, 0,
        x2, y2, 0,
        x1, y1, 0
      );
      normals.push(0, 0, -1, 0, 0, -1, 0, 0, -1);

      // Outer side wall quad (2 triangles)
      // Triangle 1
      positions.push(
        x1, y1, 0,
        x2, y2, 0,
        x1, y1, brimHeightMm
      );
      normals.push(cos1, sin1, 0, cos2, sin2, 0, cos1, sin1, 0);

      // Triangle 2
      positions.push(
        x2, y2, 0,
        x2, y2, brimHeightMm,
        x1, y1, brimHeightMm
      );
      normals.push(cos2, sin2, 0, cos2, sin2, 0, cos1, sin1, 0);
    }
  }

  if (positions.length === 0) return null;

  const brimGeo = new THREE.BufferGeometry();
  brimGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  brimGeo.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(normals, 3)
  );
  brimGeo.computeVertexNormals();

  return brimGeo;
}

/**
 * Detects steep downward-facing overhang faces and creates tree/pillar support structures from Z=0 up to contact points.
 */
export function generateTreeSupports(
  geometry: THREE.BufferGeometry,
  options: SupportGeneratorOptions = {}
): THREE.BufferGeometry | null {
  const {
    overhangThresholdDeg = 45,
    pillarRadiusMm = 1.8,
    pillarSegments = 8,
  } = options;

  const position = geometry.attributes.position;
  if (!position || position.count === 0) return null;

  // Overhang threshold: downward vertical normal component
  // e.g., cos(45°) = 0.7071 => normal.z < -0.7071
  const rad = (overhangThresholdDeg * Math.PI) / 180;
  const thresholdNormalZ = -Math.cos(rad);

  const overhangPoints: { x: number; y: number; z: number }[] = [];
  const numVertices = position.count;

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

    const len = Math.sqrt(crossX * crossX + crossY * crossY + crossZ * crossZ);
    if (len < 1e-6) continue;

    const nz = crossZ / len;
    const centroidZ = (az + bz + cz) / 3;

    // Must be downward-facing and elevated at least 2.5mm above bed to need support
    if (nz < thresholdNormalZ && centroidZ > 2.5) {
      overhangPoints.push({
        x: (ax + bx + cx) / 3,
        y: (ay + by + cy) / 3,
        z: centroidZ,
      });
    }
  }

  if (overhangPoints.length === 0) return null;

  // Cluster nearby overhang points so we generate balanced tree pillars instead of millions of tiny columns
  const clusterSize = 4.0; // 4mm spacing between support branches
  const clusterMap = new Map<string, { x: number; y: number; z: number }>();

  for (const pt of overhangPoints) {
    const kx = Math.round(pt.x / clusterSize);
    const ky = Math.round(pt.y / clusterSize);
    const key = `${kx},${ky}`;
    const existing = clusterMap.get(key);
    // Keep the lowest Z in the cluster so the pillar touches the lowest overhang
    if (!existing || pt.z < existing.z) {
      clusterMap.set(key, pt);
    }
  }

  const pillars = Array.from(clusterMap.values());
  const positions: number[] = [];
  const normals: number[] = [];

  for (const p of pillars) {
    const baseZ = 0;
    // Leave a small 0.2mm air gap / interface at the top so support snaps off cleanly by hand
    const topZ = Math.max(baseZ + 1.0, p.z - 0.25);
    const rBase = pillarRadiusMm * 1.35; // Wider base for bed stability
    const rTop = pillarRadiusMm * 0.75; // Tapered top for clean break-away

    for (let s = 0; s < pillarSegments; s++) {
      const a1 = (s / pillarSegments) * Math.PI * 2;
      const a2 = ((s + 1) / pillarSegments) * Math.PI * 2;

      const cos1 = Math.cos(a1);
      const sin1 = Math.sin(a1);
      const cos2 = Math.cos(a2);
      const sin2 = Math.sin(a2);

      // Bottom coordinates
      const bx1 = p.x + rBase * cos1;
      const by1 = p.y + rBase * sin1;
      const bx2 = p.x + rBase * cos2;
      const by2 = p.y + rBase * sin2;

      // Top coordinates
      const tx1 = p.x + rTop * cos1;
      const ty1 = p.y + rTop * sin1;
      const tx2 = p.x + rTop * cos2;
      const ty2 = p.y + rTop * sin2;

      // Side Wall Quad: Triangle 1
      positions.push(
        bx1, by1, baseZ,
        bx2, by2, baseZ,
        tx1, ty1, topZ
      );
      normals.push(cos1, sin1, 0, cos2, sin2, 0, cos1, sin1, 0);

      // Side Wall Quad: Triangle 2
      positions.push(
        bx2, by2, baseZ,
        tx2, ty2, topZ,
        tx1, ty1, topZ
      );
      normals.push(cos2, sin2, 0, cos2, sin2, 0, cos1, sin1, 0);

      // Top cap triangle
      positions.push(
        p.x, p.y, topZ,
        tx1, ty1, topZ,
        tx2, ty2, topZ
      );
      normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1);

      // Bottom cap triangle
      positions.push(
        p.x, p.y, baseZ,
        bx2, by2, baseZ,
        bx1, by1, baseZ
      );
      normals.push(0, 0, -1, 0, 0, -1, 0, 0, -1);
    }
  }

  if (positions.length === 0) return null;

  const supportGeo = new THREE.BufferGeometry();
  supportGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  supportGeo.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(normals, 3)
  );
  supportGeo.computeVertexNormals();

  return supportGeo;
}

/**
 * Merges multiple BufferGeometries (e.g. Model + Brim + Supports) into a single consolidated geometry for export.
 */
export function mergeGeometries(
  geometries: (THREE.BufferGeometry | null | undefined)[]
): THREE.BufferGeometry {
  const validGeometries = geometries.filter(
    (g): g is THREE.BufferGeometry => !!g && !!g.attributes.position
  );

  if (validGeometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  if (validGeometries.length === 1) {
    return validGeometries[0].clone();
  }

  let totalVertices = 0;
  for (const g of validGeometries) {
    totalVertices += g.attributes.position.count;
  }

  const mergedPositions = new Float32Array(totalVertices * 3);
  let currentOffset = 0;

  for (const g of validGeometries) {
    const pos = g.attributes.position;
    const array = pos.array as Float32Array;
    mergedPositions.set(array, currentOffset);
    currentOffset += pos.count * 3;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute(
    "position",
    new THREE.BufferAttribute(mergedPositions, 3)
  );
  merged.computeVertexNormals();

  return merged;
}

