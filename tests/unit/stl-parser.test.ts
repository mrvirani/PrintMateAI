import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { validateSTLFile, detectSTLFormat, parseSTL, MAX_STL_FILE_SIZE_BYTES } from "@/lib/stl-parser";

// Helper to create a binary STL ArrayBuffer
function createMockBinarySTL(triangles = 1): ArrayBuffer {
  const buffer = new ArrayBuffer(84 + 50 * triangles);
  const view = new DataView(buffer);
  view.setUint32(80, triangles, true);

  for (let t = 0; t < triangles; t++) {
    const offset = 84 + t * 50;
    // normal
    view.setFloat32(offset, 0, true);
    view.setFloat32(offset + 4, 0, true);
    view.setFloat32(offset + 8, 1, true);
    // vertex 1
    view.setFloat32(offset + 12, 0, true);
    view.setFloat32(offset + 16, 0, true);
    view.setFloat32(offset + 20, 0, true);
    // vertex 2
    view.setFloat32(offset + 24, 10, true);
    view.setFloat32(offset + 28, 0, true);
    view.setFloat32(offset + 32, 0, true);
    // vertex 3
    view.setFloat32(offset + 36, 0, true);
    view.setFloat32(offset + 40, 10, true);
    view.setFloat32(offset + 44, 0, true);
    // attribute byte count
    view.setUint16(offset + 48, 0, true);
  }
  return buffer;
}

describe("STL File Validator", () => {
  it("approves valid .stl files within 50MB", () => {
    const res = validateSTLFile({ name: "part.stl", size: 1024 * 1024 });
    expect(res.valid).toBe(true);
    expect(res.error).toBeUndefined();
  });

  it("handles uppercase .STL and .3MF extension", () => {
    const res1 = validateSTLFile({ name: "BRACKET.STL", size: 5000 });
    expect(res1.valid).toBe(true);
    const res2 = validateSTLFile({ name: "cyclop-skull.3mf", size: 5000 });
    expect(res2.valid).toBe(true);
  });

  it("rejects unsupported files with clear message", () => {
    const res = validateSTLFile({ name: "model.obj", size: 1024 });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("PrintMate AI supports .stl and .3mf models");
  });

  it("rejects empty 0-byte files", () => {
    const res = validateSTLFile({ name: "empty.stl", size: 0 });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("is empty (0 bytes)");
  });

  it("rejects files exceeding client-side inspection limit", () => {
    const res = validateSTLFile({ name: "massive.stl", size: MAX_STL_FILE_SIZE_BYTES + 1024 });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("client-side inspection limit");
  });
});

describe("STL Format Detector", () => {
  it("detects binary STL format from header & size", () => {
    const buffer = createMockBinarySTL(4);
    expect(detectSTLFormat(buffer)).toBe("binary");
  });

  it("detects ASCII STL format from solid/facet keywords", () => {
    const ascii = "solid test\n  facet normal 0 0 1\n    outer loop\n      vertex 0 0 0\n      vertex 1 0 0\n      vertex 0 1 0\n    endloop\n  endfacet\nendsolid test\n";
    const enc = new TextEncoder();
    const buffer = enc.encode(ascii).buffer;
    expect(detectSTLFormat(buffer)).toBe("ascii");
  });

  it("marks empty buffer as invalid", () => {
    expect(detectSTLFormat(new ArrayBuffer(0))).toBe("invalid");
  });
});

describe("STL Parser Engine", () => {
  it("parses ASCII calibration cube and extracts correct metadata", () => {
    const cubePath = path.resolve(__dirname, "../../public/models/samples/calibration-cube-20mm.stl");
    const rawBuffer = fs.readFileSync(cubePath);
    const arrayBuffer = rawBuffer.buffer.slice(rawBuffer.byteOffset, rawBuffer.byteOffset + rawBuffer.byteLength);

    const model = parseSTL(arrayBuffer, "calibration-cube-20mm.stl");

    expect(model.name).toBe("calibration-cube-20mm.stl");
    expect(model.triangleCount).toBe(12);
    expect(model.vertexCount).toBe(36);
    expect(model.dimensionsMm.x).toBeCloseTo(20, 1);
    expect(model.dimensionsMm.y).toBeCloseTo(20, 1);
    expect(model.dimensionsMm.z).toBeCloseTo(20, 1);
    // Bed alignment: min.z must be 0
    expect(model.boundingBox.min.z).toBeCloseTo(0, 1);
    expect(model.surfaceAreaMm2).toBeCloseTo(2400, 1);
    expect(model.volumeMm3).toBeCloseTo(8000, 1);
  });

  it("parses binary STL mock accurately", () => {
    const binBuffer = createMockBinarySTL(2);
    const model = parseSTL(binBuffer, "mock-binary.stl");

    expect(model.name).toBe("mock-binary.stl");
    expect(model.format).toBe("binary");
    expect(model.triangleCount).toBe(2);
    expect(model.vertexCount).toBe(6);
    expect(model.dimensionsMm.x).toBeCloseTo(10, 1);
    expect(model.dimensionsMm.y).toBeCloseTo(10, 1);
  });

  it("throws clear error on malformed/garbage file", () => {
    const garbage = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).buffer;
    expect(() => parseSTL(garbage, "corrupt.stl")).toThrow();
  });
});
