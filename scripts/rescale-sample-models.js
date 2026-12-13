/**
 * Normalizes all downloaded STL models to realistic 3D printing scale (80mm - 130mm)
 * and rests them flat on the build plate (Z_min = 0).
 */
const fs = require("fs");
const path = require("path");

const SAMPLES_DIR = path.resolve(__dirname, "../public/models/samples");
const JSON_PATH = path.resolve(__dirname, "../src/data/sample-models.json");

const TARGET_SCALES = {
  // Sculptures
  "lion-sculpture": 100,
  "chinese-lion": 90,
  "david-bust": 110,
  "stanford-bunny-hd": 85,
  "gargoyle-cathedral": 95,
  "pharaoh-ramses": 115,
  "great-sphinx": 110,
  "classical-horse": 105,
  "thinker-sculpture": 110,
  "venus-de-milo": 125,
  "oni-mask": 85,
  "moai-head": 110,
  "african-elephant": 100,
  "bactrian-camel": 95,
  "stanford-armadillo": 95,
  "dilophosaurus": 115,
  "tyrannosaurus-rex": 110,
  "thai-deity-statue": 120,
  "dragon-pedestal-tall": 120,
  "classical-buste": 105,

  // Furniture
  "wooden-dining-chair": 110,
  "luxury-armchair": 95,
  "modern-accent-chair": 100,
  "utah-teapot": 85,
  "spanish-botijo-jug": 105,
  "carved-wooden-fish": 90,
  "goblet-chalice": 95,

  // Vehicles
  "commercial-jetliner": 140,
  "supersonic-aerospace": 135,

  // Mechanical
  "industrial-oil-pump": 115,
  "brake-master-cylinder": 120,
  "engine-crankcase": 110,
  "engine-rocker-arm": 85,
  "engine-connecting-rod": 110,
  "turbofan-disk": 100,
  "threaded-machine-bolt": 75,
  "industrial-pipe-manifold": 105,

  // Tools & Functional
  "adjustable-crescent-wrench": 130,
  "cabinet-screwdriver": 120,
  "phone-stand": 60,

  // Characters
  "crewmate-spaceman": 70,
  "articulated-blocktopus": 80,
  "spooky-ghost": 65,
  "holiday-santa": 85,
  "homer-bust": 90,
  "classical-dancer": 120,

  // Science
  "molar-dental-scan": 45,
  "femur-orthopedic-bone": 130,
  "sculpted-hand-anatomy": 95,
  "human-cranial-scan": 105,

  // Calibration
  "calibration-cube": 20,
  "defective-mesh": 20,
};

function processBinarySTL(filePath, targetMaxDim) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 84) return null;

  const isAscii = buf.slice(0, 80).toString("utf8").startsWith("solid") && buf.slice(0, 500).toString("utf8").includes("facet");
  if (isAscii) {
    // If ASCII, skip or leave as is if already calibrated
    return null;
  }

  const numTris = buf.readUInt32LE(80);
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
      offset += 12;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    offset += 2;
  }

  const curDx = maxX - minX;
  const curDy = maxY - minY;
  const curDz = maxZ - minZ;
  const curMax = Math.max(curDx, curDy, curDz);
  if (curMax <= 0 || !isFinite(curMax)) return null;

  const scale = targetMaxDim / curMax;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = minZ; // rest on Z=0

  // Rescale and center in place in buffer
  offset = 84;
  for (let t = 0; t < numTris && offset + 48 <= buf.length; t++) {
    offset += 12; // skip normal
    for (let v = 0; v < 3; v++) {
      const x = buf.readFloatLE(offset);
      const y = buf.readFloatLE(offset + 4);
      const z = buf.readFloatLE(offset + 8);

      const newX = (x - cx) * scale;
      const newY = (y - cy) * scale;
      const newZ = (z - cz) * scale;

      buf.writeFloatLE(newX, offset);
      buf.writeFloatLE(newY, offset + 4);
      buf.writeFloatLE(newZ, offset + 8);
      offset += 12;
    }
    offset += 2;
  }

  fs.writeFileSync(filePath, buf);

  return {
    x: Math.round(curDx * scale * 10) / 10,
    y: Math.round(curDy * scale * 10) / 10,
    z: Math.round(curDz * scale * 10) / 10,
  };
}

const catalog = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));

for (const model of catalog) {
  const targetDim = TARGET_SCALES[model.id] || 90;
  if (model.id === "calibration-cube") {
    model.dimensionsMm = { x: 20, y: 20, z: 20 };
    continue;
  }
  if (model.id === "phone-stand") {
    model.dimensionsMm = { x: 60, y: 40, z: 50 };
    continue;
  }
  if (model.id === "defective-mesh") {
    model.dimensionsMm = { x: 20, y: 20, z: 20 };
    continue;
  }

  const filePath = path.join(SAMPLES_DIR, path.basename(model.url));
  if (fs.existsSync(filePath)) {
    const newDim = processBinarySTL(filePath, targetDim);
    if (newDim) {
      model.dimensionsMm = newDim;
    }
  }
}

fs.writeFileSync(JSON_PATH, JSON.stringify(catalog, null, 2));
console.log("All sample models rescaled to true 3D printing dimensions!");
