import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { ToolheadPathPlanner } from "@/lib/toolhead-path-planner";

describe("ToolheadPathPlanner", () => {
  it("computes model-driven cross-section perimeter and infill waypoints for a box mesh", () => {
    // 20 x 20 x 10 mm box centered at (0, 0, 5)
    const geo = new THREE.BoxGeometry(20, 20, 10);
    geo.translate(0, 0, 5); // Z in [0, 10]

    const planner = new ToolheadPathPlanner(geo, 0.2);
    // Layer 10 corresponds to Z = 2.0 mm
    const path = planner.getLayerPath(10);

    expect(path.layerZ).toBeCloseTo(2.0, 1);
    expect(path.points.length).toBeGreaterThan(10);
    expect(path.bounds.minX).toBeCloseTo(-10, 0);
    expect(path.bounds.maxX).toBeCloseTo(10, 0);
    expect(path.bounds.minY).toBeCloseTo(-10, 0);
    expect(path.bounds.maxY).toBeCloseTo(10, 0);
  });

  it("memoizes and returns cached path for the same layer index", () => {
    const geo = new THREE.CylinderGeometry(15, 15, 20, 16);
    geo.translate(0, 0, 10);

    const planner = new ToolheadPathPlanner(geo, 0.2);
    const path1 = planner.getLayerPath(25);
    const path2 = planner.getLayerPath(25);

    expect(path1).toBe(path2); // Reference equality from cache
  });

  it("provides safe fallback points when geometry has zero vertices or empty position", () => {
    const emptyGeo = new THREE.BufferGeometry();
    const planner = new ToolheadPathPlanner(emptyGeo, 0.2);

    const path = planner.getLayerPath(5);
    expect(path.points.length).toBeGreaterThan(0);
    expect(path.bounds).toBeDefined();
  });
});

