import rawSamples from "./sample-models.json";

export type SampleCategory =
  | "all"
  | "sculpture"
  | "furniture"
  | "vehicles"
  | "mechanical"
  | "characters"
  | "science"
  | "functional"
  | "calibration"
  | "diagnostic";

export interface SamplePart {
  id: string;
  name: string;
  url: string;
  triangles?: number;
  dimensionsMm?: { x: number; y: number; z: number };
}

export interface SampleModel {
  id: string;
  name: string;
  description: string;
  category:
    | "sculpture"
    | "furniture"
    | "vehicles"
    | "mechanical"
    | "characters"
    | "science"
    | "functional"
    | "calibration"
    | "diagnostic"
    | "architecture";
  url: string;
  thumbnailUrl: string;
  dimensionsMm: { x: number; y: number; z: number };
  triangles: number;
  expectedStatus: "pass" | "warning";
  license: string;
  format?: "stl" | "3mf";
  isAssembly?: boolean;
  partsCount?: number;
  parts?: SamplePart[];
}

export const SAMPLE_MODELS: SampleModel[] = (rawSamples as SampleModel[]).map((sample) => ({
  ...sample,
  thumbnailUrl: sample.thumbnailUrl || `/models/thumbnails/${sample.id}.webp`,
}));
