import type { MaterialProfile } from "@/types/stl";

export const MATERIAL_PROFILES: MaterialProfile[] = [
  {
    id: "pla",
    name: "PLA (Polylactic Acid)",
    category: "Standard",
    densityGCm3: 1.24,
    defaultPricePerKg: 850.0, // Indian market median (₹850/kg standard 1kg spool - Numakers/WOL3D/Robu)
    nozzleTempC: 210,
    bedTempC: 60,
    description: "Standard beginner-friendly polymer. High dimensional accuracy, minimal warping, rigid finish.",
  },
  {
    id: "petg",
    name: "PETG (Polyethylene Terephthalate)",
    category: "Standard",
    densityGCm3: 1.27,
    defaultPricePerKg: 950.0, // Indian market median (₹950/kg)
    nozzleTempC: 235,
    bedTempC: 75,
    description: "Tough, impact-resistant, and chemical-resistant. Excellent layer adhesion for functional parts.",
  },
  {
    id: "abs",
    name: "ABS (Acrylonitrile Butadiene Styrene)",
    category: "Engineering",
    densityGCm3: 1.05,
    defaultPricePerKg: 850.0, // Indian market median (₹850/kg)
    nozzleTempC: 245,
    bedTempC: 100,
    description: "High temperature resistance (up to 100°C) and ductile strength. Requires enclosed build chamber.",
  },
  {
    id: "tpu-95a",
    name: "TPU 95A (Thermoplastic Polyurethane)",
    category: "Flexible",
    densityGCm3: 1.21,
    defaultPricePerKg: 1750.0, // Indian market median (₹1,750/kg)
    nozzleTempC: 220,
    bedTempC: 50,
    description: "Rubber-like flexibility, high abrasion resistance, and excellent vibration dampening.",
  },
  {
    id: "asa",
    name: "ASA (Acrylonitrile Styrene Acrylate)",
    category: "Engineering",
    densityGCm3: 1.07,
    defaultPricePerKg: 1400.0, // Indian market median (₹1,400/kg)
    nozzleTempC: 250,
    bedTempC: 100,
    description: "UV-resistant and weather-resistant alternative to ABS. Ideal for outdoor automotive and garden brackets.",
  },
  {
    id: "pa-cf",
    name: "PA-CF (Carbon Fiber Nylon)",
    category: "Composite",
    densityGCm3: 1.18,
    defaultPricePerKg: 2800.0, // Indian market median (₹2,800/kg)
    nozzleTempC: 280,
    bedTempC: 90,
    description: "Ultra-high stiffness, lightweight, and heat deflection (150°C+). High-performance engineering grade.",
  },
];

export const DEFAULT_MATERIAL: MaterialProfile = MATERIAL_PROFILES[0]; // PLA
