/**
 * Re-orients all Y-up models so they stand properly upright on the 3D printer build plate (Z=0).
 * Rotates by +90 degrees around X: (x, -z, y), centers on XY, rests on Z=0.
 */
const fs = require("fs");
const path = require("path");

const SAMPLES_DIR = path.resolve(__dirname, "../public/models/samples");
const JSON_PATH = path.resolve(__dirname, "../src/data/sample-models.json");

// Models that were in Y-up orientation from computer graphics datasets
const Y_UP_MODELS = new Set([
  "lion-sculpture",
  "chinese-lion",
  "david-bust",
  "stanford-bunny-hd",
  "gargoyle-cathedral",
  "pharaoh-ramses",
  "great-sphinx",
  "oni-mask",
  "moai-head",
  "african-elephant",
  "stanford-armadillo",
  "dilophosaurus",
  "thai-deity-statue",
  "dragon-pedestal-tall",
  "classical-buste",
  "wooden-dining-chair",
  "luxury-armchair",
  "modern-accent-chair",
  "utah-teapot",
  "carved-wooden-fish",
  "goblet-chalice",
  "commercial-jetliner",
  "supersonic-aerospace",
  "industrial-oil-pump",
  "brake-master-cylinder",
  "engine-crankcase",
  "engine-connecting-rod",
  "turbofan-disk",
  "crewmate-spaceman",
  "articulated-blocktopus",
  "spooky-ghost",
  "holiday-santa",
  "homer-bust",
  "classical-dancer",
  "molar-dental-scan",
  "femur-orthopedic-bone",
  "sculpted-hand-anatomy",
  "human-cranial-scan",
]);

function orientSTLUpright(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 84) return null;

  const isAscii = buf.slice(0, 80).toString("utf8").startsWith("solid") && buf.slice(0, 500).toString("utf8").includes("facet");
  if (isAscii) return null;

  const numTris = buf.readUInt32LE(80);

  // 1. First pass: rotate (x, -z, y) and find new bounding box
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  let offset = 84;
  for (let t = 0; t < numTris && offset + 48 <= buf.length; t++) {
    offset += 12; // skip normal
    for (let v = 0; v < 3; v++) {
      const x = buf.readFloatLE(offset);
      const y = buf.readFloatLE(offset + 4);
      const z = buf.readFloatLE(offset + 8);

      // Rotate +90 deg around X
      const nx = x;
      const ny = -z;
      const nz = y;

      offset += 12;
      if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
      if (nz < minZ) minZ = nz; if (nz > maxZ) maxZ = nz;
    }
    offset += 2;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = minZ; // ground level at Z=0

  // 2. Second pass: write rotated and centered coordinates
  offset = 84;
  for (let t = 0; t < numTris && offset + 48 <= buf.length; t++) {
    // Normal rotation
    const normalX = buf.readFloatLE(offset);
    const normalY = buf.readFloatLE(offset + 4);
    const normalZ = buf.readFloatLE(offset + 8);

    const rotNormalX = normalX;
    const rotNormalY = -normalZ;
    const rotNormalZ = normalY;

    buf.writeFloatLE(rotNormalX, offset);
    buf.writeFloatLE(rotNormalY, offset + 4);
    buf.writeFloatLE(rotNormalZ, offset + 8);
    offset += 12;

    // Vertices
    for (let v = 0; v < 3; v++) {
      const x = buf.readFloatLE(offset);
      const y = buf.readFloatLE(offset + 4);
      const z = buf.readFloatLE(offset + 8);

      const rotX = x;
      const rotY = -z;
      const rotZ = y;

      const finalX = rotX - cx;
      const finalY = rotY - cy;
      const finalZ = rotZ - cz;

      buf.writeFloatLE(finalX, offset);
      buf.writeFloatLE(finalY, offset + 4);
      buf.writeFloatLE(finalZ, offset + 8);
      offset += 12;
    }
    offset += 2;
  }

  fs.writeFileSync(filePath, buf);

  return {
    x: Math.round((maxX - minX) * 10) / 10,
    y: Math.round((maxY - minY) * 10) / 10,
    z: Math.round((maxZ - minZ) * 10) / 10,
  };
}

const catalog = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));

for (const model of catalog) {
  if (Y_UP_MODELS.has(model.id)) {
    const filePath = path.join(SAMPLES_DIR, path.basename(model.url));
    if (fs.existsSync(filePath)) {
      const newDim = orientSTLUpright(filePath);
      if (newDim) {
        model.dimensionsMm = newDim;
        console.log(`Reoriented upright: ${model.name} -> ${newDim.x} x ${newDim.y} x ${newDim.z} mm`);
      }
    }
  }
}

fs.writeFileSync(JSON_PATH, JSON.stringify(catalog, null, 2));
console.log("Successfully oriented all models upright on the build plate!");
