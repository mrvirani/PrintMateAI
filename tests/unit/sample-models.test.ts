import { describe, it, expect } from "vitest";
import { SAMPLE_MODELS } from "@/data/sample-models";

describe("Sample Models Registry", () => {
  it("contains at least 50 high-detail sample models", () => {
    expect(SAMPLE_MODELS.length).toBeGreaterThanOrEqual(50);
  });

  it("has authentic lion sculpture and wooden furniture models", () => {
    const lion = SAMPLE_MODELS.find((m) => m.id === "lion-sculpture");
    expect(lion).toBeDefined();
    expect(lion?.category).toBe("sculpture");
    expect(lion?.triangles).toBeGreaterThan(10000);

    const chair = SAMPLE_MODELS.find((m) => m.id === "wooden-dining-chair");
    expect(chair).toBeDefined();
    expect(chair?.category).toBe("furniture");
    expect(chair?.triangles).toBeGreaterThan(10000);
  });

  it("has calibration cube with 12 triangles and pass status", () => {
    const cube = SAMPLE_MODELS.find((m) => m.id === "calibration-cube");
    expect(cube).toBeDefined();
    expect(cube?.triangles).toBe(12);
    expect(cube?.expectedStatus).toBe("pass");
    expect(cube?.dimensionsMm).toEqual({ x: 20, y: 20, z: 20 });
  });

  it("has defective mesh with warning status", () => {
    const defective = SAMPLE_MODELS.find((m) => m.id === "defective-mesh");
    expect(defective).toBeDefined();
    expect(defective?.expectedStatus).toBe("warning");
  });

  it("includes authentic masterwork sculptures, furniture, and aerospace models", () => {
    const david = SAMPLE_MODELS.find((m) => m.id === "david-bust");
    expect(david).toBeDefined();
    expect(david?.category).toBe("sculpture");
    expect(david?.triangles).toBeGreaterThan(10000);

    const thinker = SAMPLE_MODELS.find((m) => m.id === "thinker-sculpture");
    expect(thinker).toBeDefined();
    expect(thinker?.category).toBe("sculpture");

    const armchair = SAMPLE_MODELS.find((m) => m.id === "luxury-armchair");
    expect(armchair).toBeDefined();
    expect(armchair?.category).toBe("furniture");

    const jet = SAMPLE_MODELS.find((m) => m.id === "supersonic-aerospace");
    expect(jet).toBeDefined();
    expect(jet?.category).toBe("vehicles");

    const oni = SAMPLE_MODELS.find((m) => m.id === "oni-mask");
    expect(oni).toBeDefined();
    expect(oni?.category).toBe("sculpture");
  });

  it("includes detailed architectural furniture, seating, and home interior models", () => {
    const sofa = SAMPLE_MODELS.find((m) => m.id === "sofa-3p");
    expect(sofa).toBeDefined();
    expect(sofa?.category).toBe("furniture");
    expect(sofa?.triangles).toBeGreaterThan(1000);

    const chaise = SAMPLE_MODELS.find((m) => m.id === "chaise-longue-3p");
    expect(chaise).toBeDefined();
    expect(chaise?.category).toBe("furniture");

    const table = SAMPLE_MODELS.find((m) => m.id === "mesa-de-comedor");
    expect(table).toBeDefined();
    expect(table?.category).toBe("furniture");

    const toilet = SAMPLE_MODELS.find((m) => m.id === "inodoro");
    expect(toilet).toBeDefined();
    expect(toilet?.category).toBe("architecture");
    expect(toilet?.triangles).toBeGreaterThan(5000);

    const stove = SAMPLE_MODELS.find((m) => m.id === "estufa");
    expect(stove).toBeDefined();
    expect(stove?.category).toBe("architecture");
  });

  it("includes 3MF models and grouped multi-part assemblies", () => {
    const ironman = SAMPLE_MODELS.find((m) => m.id === "iron-man-mk3");
    expect(ironman).toBeDefined();
    expect(ironman?.isAssembly).toBe(true);
    expect(ironman?.partsCount).toBe(26);
    expect(ironman?.parts?.length).toBe(26);

    const cyclop = SAMPLE_MODELS.find((m) => m.id === "cyclop-skull");
    expect(cyclop).toBeDefined();
    expect(cyclop?.format).toBe("3mf");

    const spiderman = SAMPLE_MODELS.find((m) => m.id === "spiderman-figure");
    expect(spiderman).toBeDefined();
    expect(spiderman?.isAssembly).toBe(true);
    expect(spiderman?.partsCount).toBe(7);
  });
});
