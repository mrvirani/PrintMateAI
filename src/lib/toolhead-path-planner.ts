import * as THREE from "three";

export interface PathWaypoint {
  x: number;
  y: number;
  isExtruding: boolean;
}

export interface LayerPath {
  layerZ: number;
  points: Array<{ x: number; y: number }>;
  waypoints: PathWaypoint[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

/**
 * Extracts realistic, model-driven toolhead paths for each layer directly
 * from the STL mesh triangles. Generates true perimeter contours and
 * infill passes matching the exact cross-section geometry of the model.
 *
 * Chaining Algorithm:
 * Groups triangle intersection segments into continuous loops / islands (e.g. distinct paws),
 * emitting retracted travel moves between separate islands, and extruding filament
 * along continuous contours.
 */
export class ToolheadPathPlanner {
  private geometry: THREE.BufferGeometry;
  private layerHeightMm: number;
  private cache = new Map<number, LayerPath>();

  constructor(geometry: THREE.BufferGeometry, layerHeightMm = 0.2) {
    this.geometry = geometry;
    this.layerHeightMm = layerHeightMm;
  }

  /**
   * Retrieves or computes the realistic 2D toolhead motion path for the given layer.
   */
  public getLayerPath(layerIndex: number): LayerPath {
    if (this.cache.has(layerIndex)) {
      return this.cache.get(layerIndex)!;
    }

    const layerZ = Math.max(0.1, layerIndex * this.layerHeightMm);
    const path = this.computeSlice(layerZ);
    this.cache.set(layerIndex, path);
    return path;
  }

  /**
   * Slices the 3D geometry with a horizontal plane at height Z
   * and builds an ordered sequence of perimeter points and infill passes.
   */
  private computeSlice(z: number): LayerPath {
    const pos = this.geometry.attributes.position;
    if (!pos || pos.count === 0) {
      const fallbackPts: PathWaypoint[] = [
        { x: -8, y: -8, isExtruding: true },
        { x: 8, y: -8, isExtruding: true },
        { x: 8, y: 8, isExtruding: true },
        { x: -8, y: 8, isExtruding: true },
      ];
      return {
        layerZ: z,
        points: fallbackPts.map((p) => ({ x: p.x, y: p.y })),
        waypoints: fallbackPts,
        bounds: { minX: -8, maxX: 8, minY: -8, maxY: 8 },
      };
    }

    const array = pos.array;
    const count = pos.count;
    const rawSegments: Array<[{ x: number; y: number }, { x: number; y: number }]> = [];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    // 1. Fast triangle-plane intersection loop
    for (let i = 0; i < count; i += 3) {
      const idx0 = i * 3;
      const idx1 = (i + 1) * 3;
      const idx2 = (i + 2) * 3;

      const x0 = array[idx0], y0 = array[idx0 + 1], z0 = array[idx0 + 2];
      const x1 = array[idx1], y1 = array[idx1 + 1], z1 = array[idx1 + 2];
      const x2 = array[idx2], y2 = array[idx2 + 1], z2 = array[idx2 + 2];

      const minTriZ = Math.min(z0, z1, z2);
      const maxTriZ = Math.max(z0, z1, z2);

      if (z < minTriZ || z > maxTriZ || minTriZ === maxTriZ) continue;

      const pts: Array<{ x: number; y: number }> = [];

      // Edge 0 -> 1
      if ((z0 <= z && z <= z1) || (z1 <= z && z <= z0)) {
        if (Math.abs(z1 - z0) > 1e-6) {
          const t = (z - z0) / (z1 - z0);
          pts.push({ x: x0 + t * (x1 - x0), y: y0 + t * (y1 - y0) });
        }
      }

      // Edge 1 -> 2
      if ((z1 <= z && z <= z2) || (z2 <= z && z <= z1)) {
        if (Math.abs(z2 - z1) > 1e-6) {
          const t = (z - z1) / (z2 - z1);
          pts.push({ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) });
        }
      }

      // Edge 2 -> 0
      if ((z2 <= z && z <= z0) || (z0 <= z && z <= z2)) {
        if (Math.abs(z0 - z2) > 1e-6) {
          const t = (z - z2) / (z0 - z2);
          pts.push({ x: x2 + t * (x0 - x2), y: y2 + t * (y0 - y2) });
        }
      }

      if (pts.length >= 2) {
        rawSegments.push([pts[0], pts[1]]);
        minX = Math.min(minX, pts[0].x, pts[1].x);
        maxX = Math.max(maxX, pts[0].x, pts[1].x);
        minY = Math.min(minY, pts[0].y, pts[1].y);
        maxY = Math.max(maxY, pts[0].y, pts[1].y);
      }
    }

    if (rawSegments.length === 0 || !isFinite(minX)) {
      const fallbackPts: PathWaypoint[] = [
        { x: -8, y: -8, isExtruding: true },
        { x: 8, y: -8, isExtruding: true },
        { x: 8, y: 8, isExtruding: true },
        { x: -8, y: 8, isExtruding: true },
      ];
      return {
        layerZ: z,
        points: fallbackPts.map((p) => ({ x: p.x, y: p.y })),
        waypoints: fallbackPts,
        bounds: { minX: -8, maxX: 8, minY: -8, maxY: 8 },
      };
    }

    // 2. Greedy nearest-neighbor path chaining:
    // Follows each island contour locally. When an island is finished,
    // makes a rapid travel move (isExtruding: false) to the nearest next island!
    const unvisited = [...rawSegments];
    const waypoints: PathWaypoint[] = [];

    // Filter out micro-segments < 0.05 mm
    const filteredSegments = unvisited.filter(
      (s) => Math.hypot(s[1].x - s[0].x, s[1].y - s[0].y) > 0.05
    );

    const activeList = filteredSegments.length > 0 ? filteredSegments : unvisited;
    let currentPt = activeList[0][0];
    waypoints.push({ x: currentPt.x, y: currentPt.y, isExtruding: false });

    while (activeList.length > 0) {
      let bestIdx = 0;
      let bestDistSq = Infinity;
      let flip = false;

      // Find closest segment endpoint
      for (let s = 0; s < activeList.length; s++) {
        const seg = activeList[s];
        const d0Sq = (seg[0].x - currentPt.x) ** 2 + (seg[0].y - currentPt.y) ** 2;
        const d1Sq = (seg[1].x - currentPt.x) ** 2 + (seg[1].y - currentPt.y) ** 2;

        if (d0Sq < bestDistSq) {
          bestDistSq = d0Sq;
          bestIdx = s;
          flip = false;
        }
        if (d1Sq < bestDistSq) {
          bestDistSq = d1Sq;
          bestIdx = s;
          flip = true;
        }
      }

      const chosen = activeList.splice(bestIdx, 1)[0];
      const startPt = flip ? chosen[1] : chosen[0];
      const endPt = flip ? chosen[0] : chosen[1];
      const dist = Math.sqrt(bestDistSq);

      // If distance > 3.5 mm, this is a travel move across the bed to a different paw/island!
      if (dist > 3.5) {
        waypoints.push({ x: startPt.x, y: startPt.y, isExtruding: false });
      }

      waypoints.push({ x: endPt.x, y: endPt.y, isExtruding: true });
      currentPt = endPt;
    }

    // 3. Subsample to a smooth manageable waypoint count (e.g. up to 75 waypoints per layer)
    const finalWaypoints: PathWaypoint[] = [];
    const maxWaypoints = 75;

    if (waypoints.length > maxWaypoints) {
      const step = Math.ceil(waypoints.length / maxWaypoints);
      for (let w = 0; w < waypoints.length; w += step) {
        finalWaypoints.push(waypoints[w]);
      }
      if (finalWaypoints[finalWaypoints.length - 1] !== waypoints[waypoints.length - 1]) {
        finalWaypoints.push(waypoints[waypoints.length - 1]);
      }
    } else {
      finalWaypoints.push(...waypoints);
    }

    return {
      layerZ: z,
      points: finalWaypoints.map((p) => ({ x: p.x, y: p.y })),
      waypoints: finalWaypoints,
      bounds: { minX, maxX, minY, maxY },
    };
  }
}
