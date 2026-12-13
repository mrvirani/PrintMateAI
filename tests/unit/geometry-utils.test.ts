import { describe, it, expect } from "vitest";
import * as THREE from "three";
import {
  calculateGeometryBounds,
  centerGeometryOnBuildPlate,
  calculateSurfaceArea,
  calculateMeshVolume,
  formatDimensions,
  formatFileSize,
  formatPrintDuration,
} from "@/lib/geometry-utils";

describe("Geometry Utils", () => {
  function createBoxGeometry(w = 10, h = 20, d = 30): THREE.BufferGeometry {
    // 2 triangles per face, 6 faces = 12 triangles = 36 vertices
    const geom = new THREE.BoxGeometry(w, h, d);
    return geom.toNonIndexed();
  }

  it("calculates accurate bounding box dimensions and center", () => {
    const geom = createBoxGeometry(10, 20, 30);
    const bounds = calculateGeometryBounds(geom);

    expect(bounds.dimensions.x).toBeCloseTo(10, 1);
    expect(bounds.dimensions.y).toBeCloseTo(20, 1);
    expect(bounds.dimensions.z).toBeCloseTo(30, 1);
  });

  it("centers geometry on build plate with Z min resting at 0", () => {
    const geom = createBoxGeometry(10, 20, 30);
    centerGeometryOnBuildPlate(geom);
    const bounds = calculateGeometryBounds(geom);

    expect(bounds.boundingBox.min.z).toBeCloseTo(0, 1);
    expect(bounds.center.x).toBeCloseTo(0, 1);
    expect(bounds.center.y).toBeCloseTo(0, 1);
    expect(bounds.center.z).toBeCloseTo(15, 1); // Halfway up Z
  });

  it("calculates accurate surface area for box geometry", () => {
    // 10x10x10 box: 6 * 100 = 600 mm²
    const geom = createBoxGeometry(10, 10, 10);
    const area = calculateSurfaceArea(geom);
    expect(area).toBeCloseTo(600, 1);
  });

  it("calculates accurate volume for closed box geometry", () => {
    // 10x10x10 box = 1000 mm³
    const geom = createBoxGeometry(10, 10, 10);
    const vol = calculateMeshVolume(geom);
    expect(vol).toBeCloseTo(1000, 1);
  });

  it("formats dimensions string correctly", () => {
    const formatted = formatDimensions({ x: 20.45, y: 35.12, z: 12.0 });
    expect(formatted).toBe("20.5 × 35.1 × 12.0 mm");
  });

  it("formats file sizes cleanly", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(15 * 1024 * 1024)).toBe("15.00 MB");
  });

  it("correctly re-orients and rests geometry on build plate at an angle", () => {
    const geom = createBoxGeometry(10, 20, 30);
    // Simulate re-orienting by a custom camera angle matrix
    const rot = new THREE.Matrix4().makeRotationX(Math.PI / 4);
    geom.applyMatrix4(rot);
    centerGeometryOnBuildPlate(geom);

    const bounds = calculateGeometryBounds(geom);
    expect(bounds.boundingBox.min.z).toBeCloseTo(0, 1);
    expect(bounds.center.x).toBeCloseTo(0, 1);
    expect(bounds.center.y).toBeCloseTo(0, 1);
  });

  it("formats print duration clearly in hours and minutes", () => {
    expect(formatPrintDuration(3.8)).toBe("3h 48m");
    expect(formatPrintDuration(0.75)).toBe("45m");
    expect(formatPrintDuration(2.0)).toBe("2h");
    expect(formatPrintDuration(1.5)).toBe("1h 30m");
    expect(formatPrintDuration(0)).toBe("0m");
  });
});
