/**
 * Client-Side Image Processor for 3D Geometry Generation.
 * Decodes, resamples, thresholds, and filters images directly in-browser.
 */

export interface ProcessedImageGrid {
  heights: Float32Array; // Normalized heights 0.0 to 1.0 (length = width * height)
  gridWidth: number;
  gridHeight: number;
  aspectRatio: number;
  originalWidth: number;
  originalHeight: number;
}

/**
 * Loads an image from a File, Blob, or URL in-browser.
 */
export async function loadImageSource(source: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    let urlToRevoke: string | null = null;
    if (typeof source === "string") {
      img.src = source;
    } else {
      urlToRevoke = URL.createObjectURL(source);
      img.src = urlToRevoke;
    }

    img.onload = () => {
      if (urlToRevoke) {
        URL.revokeObjectURL(urlToRevoke);
      }
      resolve(img);
    };

    img.onerror = () => {
      if (urlToRevoke) {
        URL.revokeObjectURL(urlToRevoke);
      }
      reject(new Error("Failed to load image. File may be corrupted or in an unsupported format."));
    };
  });
}

/**
 * Maps resolution preset to grid size.
 */
export function getGridDimensions(
  aspectRatio: number,
  resolution: "low" | "medium" | "high"
): { width: number; height: number } {
  let baseDimension: number;
  switch (resolution) {
    case "low":
      baseDimension = 120; // ~28k triangles
      break;
    case "medium":
      baseDimension = 220; // ~95k triangles
      break;
    case "high":
      baseDimension = 340; // ~230k triangles
      break;
    default:
      baseDimension = 200;
  }

  let width: number;
  let height: number;

  if (aspectRatio >= 1) {
    width = baseDimension;
    height = Math.max(16, Math.round(baseDimension / aspectRatio));
  } else {
    height = baseDimension;
    width = Math.max(16, Math.round(baseDimension * aspectRatio));
  }

  return { width, height };
}

/**
 * Processes an image into a normalized 2D height grid (0.0 - 1.0).
 */
export function processImageToHeightmap(
  image: HTMLImageElement,
  gridWidth: number,
  gridHeight: number,
  options: {
    mode: "lithophane" | "relief" | "heightmap";
    invert?: boolean;
    smoothing?: number;
    threshold?: number;
    reliefMode?: "emboss" | "engrave";
    borderFrame?: boolean;
    borderPixels?: number;
  }
): ProcessedImageGrid {
  const canvas = document.createElement("canvas");
  canvas.width = gridWidth;
  canvas.height = gridHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Unable to create offscreen 2D canvas context.");
  }

  // Draw scaled image onto canvas
  ctx.drawImage(image, 0, 0, gridWidth, gridHeight);
  const imgData = ctx.getImageData(0, 0, gridWidth, gridHeight);
  const pixels = imgData.data;

  const totalPoints = gridWidth * gridHeight;
  const rawHeights = new Float32Array(totalPoints);

  const threshold = options.threshold ?? 128;
  const borderPixels = options.borderPixels ?? 0;

  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      const idx = (y * gridWidth + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const a = pixels[idx + 3] / 255;

      // Check if pixel is within border frame
      const isBorder =
        options.borderFrame &&
        (x < borderPixels ||
          x >= gridWidth - borderPixels ||
          y < borderPixels ||
          y >= gridHeight - borderPixels);

      if (isBorder) {
        rawHeights[y * gridWidth + x] = 1.0;
        continue;
      }

      // Perceived luminance (Rec. 709 / sRGB)
      const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

      let val: number;

      if (options.mode === "lithophane") {
        // Standard optical lithophane: Dark = thicker, Bright = thinner
        val = options.invert ? luminance : 1.0 - luminance;
      } else if (options.mode === "relief") {
        // Transparent PNG background awareness
        let isForeground: boolean;
        if (a < 0.5) {
          // Transparent pixel -> Background
          isForeground = false;
        } else {
          // Compare luminance to threshold
          const lum255 = luminance * 255;
          isForeground = options.invert ? lum255 < threshold : lum255 >= threshold;
        }

        if (options.reliefMode === "engrave") {
          val = isForeground ? 0.0 : 1.0;
        } else {
          // Emboss (raised)
          val = isForeground ? 1.0 : 0.0;
        }
      } else {
        // Heightmap mode: Direct grayscale elevation
        val = options.invert ? 1.0 - luminance : luminance;
      }

      rawHeights[y * gridWidth + x] = Math.max(0, Math.min(1, val));
    }
  }

  // Apply smoothing filter if requested
  const smoothedHeights = applySmoothingFilter(
    rawHeights,
    gridWidth,
    gridHeight,
    options.smoothing ?? 0
  );

  return {
    heights: smoothedHeights,
    gridWidth,
    gridHeight,
    aspectRatio: image.naturalWidth / image.naturalHeight,
    originalWidth: image.naturalWidth,
    originalHeight: image.naturalHeight,
  };
}

/**
 * Applies a 2D box/Gaussian smoothing blur to eliminate jagged stair-stepping.
 */
function applySmoothingFilter(
  input: Float32Array,
  width: number,
  height: number,
  radius: number
): Float32Array {
  if (radius <= 0) return input;

  const r = Math.min(Math.floor(radius), 4);
  const output = new Float32Array(input.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let count = 0;

      for (let dy = -r; dy <= r; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;

        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;

          // Weight center higher than distant neighbors
          const dist2 = dx * dx + dy * dy;
          const weight = Math.exp(-dist2 / (2 * (r * 0.7 + 0.1)));

          sum += input[ny * width + nx] * weight;
          count += weight;
        }
      }

      output[y * width + x] = count > 0 ? sum / count : input[y * width + x];
    }
  }

  return output;
}
