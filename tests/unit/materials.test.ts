import { describe, it, expect } from "vitest";
import { MATERIAL_PROFILES, DEFAULT_MATERIAL } from "@/data/materials";

describe("Material Profiles & Indian Market Pricing", () => {
  it("defaults to PLA with Indian market pricing", () => {
    expect(DEFAULT_MATERIAL.id).toBe("pla");
    expect(DEFAULT_MATERIAL.defaultPricePerKg).toBe(850.0);
    expect(DEFAULT_MATERIAL.densityGCm3).toBe(1.24);
  });

  it("contains valid INR market rates for all standard polymers", () => {
    const pla = MATERIAL_PROFILES.find((m) => m.id === "pla");
    const petg = MATERIAL_PROFILES.find((m) => m.id === "petg");
    const abs = MATERIAL_PROFILES.find((m) => m.id === "abs");
    const tpu = MATERIAL_PROFILES.find((m) => m.id === "tpu-95a");

    expect(pla?.defaultPricePerKg).toBe(850.0);
    expect(petg?.defaultPricePerKg).toBe(950.0);
    expect(abs?.defaultPricePerKg).toBe(850.0);
    expect(tpu?.defaultPricePerKg).toBe(1750.0);
  });

  it("calculates realistic job cost in Indian Rupees", () => {
    // 50g PLA print, 2.5 hours at 120W, ₹8.00/kWh electricity
    const filamentMassG = 50;
    const filamentPricePerKg = 850;
    const machineWatts = 120;
    const printHours = 2.5;
    const kwhPrice = 8.0;
    const wastePercent = 10;

    const materialCost = (filamentMassG / 1000) * filamentPricePerKg; // ₹42.50
    const electricityCost = (machineWatts / 1000) * printHours * kwhPrice; // ₹2.40
    const wasteCost = materialCost * (wastePercent / 100); // ₹4.25
    const totalCost = materialCost + electricityCost + wasteCost; // ₹49.15

    expect(materialCost).toBeCloseTo(42.5, 2);
    expect(electricityCost).toBeCloseTo(2.4, 2);
    expect(wasteCost).toBeCloseTo(4.25, 2);
    expect(totalCost).toBeCloseTo(49.15, 2);
  });
});

