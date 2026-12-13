/**
 * Standardize All PrintMate AI Thumbnails to Unified Matte Orange Filament Aesthetic
 * 
 * Renders all sample models in public/models/samples/ into 480x360 WebP thumbnails
 * with signature matte orange 3D print filament finish (#f97316 diffuse, #fed7aa highlights, #2d1405 crevice shadows)
 * on a dark studio slate workshop platter (#0d1117 with #222a38 build-plate ellipse).
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const sharp = require("sharp");

const SAMPLES_JSON_PATH = path.resolve(__dirname, "../src/data/sample-models.json");
const THUMBNAILS_DIR = path.resolve(__dirname, "../public/models/thumbnails");
const SAMPLES_DIR = path.resolve(__dirname, "../public/models/samples");

if (!fs.existsSync(THUMBNAILS_DIR)) {
  fs.mkdirSync(THUMBNAILS_DIR, { recursive: true });
}

// Platter layouts for multi-part assemblies
const ASSEMBLY_PLATTER_MAP = {
  "iron-man-mk3": "iron-man-mk3-assembled.stl",
  "spiderman-figure": "spiderman-action-figure.stl",
  "wanda-scarlet-witch": "wanda-scarlet-witch-assembly.stl",
  "gothic-castle": "gothic-castle-assembly.stl",
  "green-goblin-bomb": "green-goblin-pumpkin-bomb.stl",
  "spiderman-trophy": "spiderman-trophy.stl",
  "black-widow-bust": "black-widow-bust.stl",
  "viking-pantheon": "viking-pantheon-collection.stl",
};

// 3MF STL replacements
const THREE_MF_STL_MAP = {
  "thor-hammer-mjolnir": "thor-hammer-mjolnir.stl",
  "hex-mecha-godzilla": "hex-mecha-godzilla.stl",
};

// 3MF embedded plate images
const THREE_MF_EMBEDDED_MAP = {
  "cyclop-skull": { file: "cyclop-skull.3mf", entry: "Metadata/plate_1.png" },
  "flying-saucer-lamp": { file: "flying-saucer-lamp.3mf", entry: "Metadata/plate_1.png" },
  "wanda-maximoff": { file: "wanda-maximoff.3mf", entry: "Metadata/plate_1.png" },
  "skeletal-cat": { file: "skelet_cat.3mf", entry: "Metadata/plate_1.png" },
};

function mapLuminanceToMatteOrange(lum) {
  const t = Math.max(0, Math.min(1, lum / 255));
  let r, g, b;
  if (t < 0.35) {
    const k = t / 0.35;
    r = 48 + k * (118 - 48);
    g = 24 + k * (62 - 24);
    b = 6 + k * (18 - 6);
  } else if (t < 0.75) {
    const k = (t - 0.35) / 0.40;
    r = 118 + k * (228 - 118);
    g = 62 + k * (128 - 62);
    b = 18 + k * (32 - 18);
  } else {
    const k = (t - 0.75) / 0.25;
    r = 228 + k * (255 - 228);
    g = 128 + k * (188 - 128);
    b = 32 + k * (95 - 32);
  }
  return [Math.round(r), Math.round(g), Math.round(b)];
}

async function render3MFEmbeddedToWebP(threeMfFile, entryPath, outPath) {
  const full3mf = path.join(SAMPLES_DIR, threeMfFile);
  const pngBuf = execSync(`unzip -p "${full3mf}" "${entryPath}"`);
  const { data, info } = await sharp(pngBuf).raw().toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += info.channels) {
    const a = info.channels === 4 ? data[i + 3] : 255;
    if (a > 15) {
      const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
      if (info.channels === 3 && lum < 15) {
        out[i] = 0; out[i+1] = 0; out[i+2] = 0;
      } else {
        const [r, g, b] = mapLuminanceToMatteOrange(lum);
        out[i] = r; out[i+1] = g; out[i+2] = b;
        if (info.channels === 4) out[i+3] = a;
      }
    } else {
      out[i] = 0; out[i+1] = 0; out[i+2] = 0;
      if (info.channels === 4) out[i+3] = 0;
    }
  }

  const orangeModel = await sharp(out, { raw: info })
    .resize(360, 270, { fit: "inside" })
    .png()
    .toBuffer();

  const svgBg = Buffer.from(`<svg width="480" height="360" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#0d1117" />
    <ellipse cx="240" cy="270" rx="180" ry="65" fill="none" stroke="#222a38" stroke-width="1.5" />
  </svg>`);

  const bg = await sharp(svgBg).png().toBuffer();
  await sharp(bg)
    .composite([{ input: orangeModel, gravity: "center" }])
    .webp({ quality: 90 })
    .toFile(outPath);
}

function renderSTLToWebP(stlPath, outPath, isAssembly = false) {
  const buf = fs.readFileSync(stlPath);
  const isAscii =
    buf.slice(0, 80).toString("utf8").startsWith("solid") &&
    buf.slice(0, 500).toString("utf8").includes("facet");

  const triangles = [];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  if (isAscii) {
    const text = buf.toString("utf8");
    const regex = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g;
    let match;
    const vList = [];
    while ((match = regex.exec(text)) !== null) {
      const x = parseFloat(match[1]), y = parseFloat(match[2]), z = parseFloat(match[3]);
      vList.push({ x, y, z });
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    const step = Math.max(1, Math.floor(vList.length / (3 * 35000)));
    for (let i = 0; i < vList.length - 2; i += 3 * step) {
      triangles.push({ v: [vList[i], vList[i+1], vList[i+2]] });
    }
  } else {
    const numTris = buf.readUInt32LE(80);
    const step = Math.max(1, Math.floor(numTris / 35000));
    for (let i = 0; i < numTris; i += step) {
      const offset = 84 + i * 50;
      if (offset + 50 > buf.length) break;
      const v = [];
      for (let j = 0; j < 3; j++) {
        const vo = offset + 12 + j * 12;
        const x = buf.readFloatLE(vo);
        const y = buf.readFloatLE(vo + 4);
        const z = buf.readFloatLE(vo + 8);
        v.push({ x, y, z });
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      triangles.push({ v });
    }
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;

  // Turntable isometric view
  const az = -35 * Math.PI / 180;
  const el = isAssembly ? (32 * Math.PI / 180) : (26 * Math.PI / 180);
  const cosAz = Math.cos(az), sinAz = Math.sin(az);
  const cosEl = Math.cos(el), sinEl = Math.sin(el);

  const vx = sinAz * cosEl;
  const vy = -cosAz * cosEl;
  const vz = sinEl;

  // Key light: Directional light from front-right-top
  const lx = 0.5, ly = -0.6, lz = 0.65;
  const lLen = Math.sqrt(lx*lx + ly*ly + lz*lz);
  const nlx = lx / lLen, nly = ly / lLen, nlz = lz / lLen;

  // Fill light from left
  const fx = -0.6, fy = 0.2, fz = 0.5;
  const fLen = Math.sqrt(fx*fx + fy*fy + fz*fz);
  const nfx = fx / fLen, nfy = fy / fLen, nfz = fz / fLen;

  const width = 480, height = 360;
  const projected = [];
  let pMinX = Infinity, pMaxX = -Infinity;
  let pMinY = Infinity, pMaxY = -Infinity;

  for (const tri of triangles) {
    const abx = tri.v[1].x - tri.v[0].x, aby = tri.v[1].y - tri.v[0].y, abz = tri.v[1].z - tri.v[0].z;
    const acx = tri.v[2].x - tri.v[0].x, acy = tri.v[2].y - tri.v[0].y, acz = tri.v[2].z - tri.v[0].z;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const nLen = Math.sqrt(nx*nx + ny*ny + nz*nz);
    if (nLen < 1e-6) continue;

    const unx = nx / nLen, uny = ny / nLen, unz = nz / nLen;
    const vDot = unx * vx + uny * vy + unz * vz;
    if (vDot <= 0) continue; // backface culling

    const keyDot = Math.max(0, unx * nlx + uny * nly + unz * nlz);
    const fillDot = Math.max(0, unx * nfx + uny * nfy + unz * nfz) * (isAssembly ? 0.30 : 0.22);
    const ambient = isAssembly ? 0.22 : 0.16;
    const t = Math.min(1.0, ambient + keyDot * 0.72 + fillDot);

    let r, g, b;
    if (t < 0.35) {
      const k = t / 0.35;
      r = 48 + k * (118 - 48);
      g = 24 + k * (62 - 24);
      b = 6 + k * (18 - 6);
    } else if (t < 0.75) {
      const k = (t - 0.35) / 0.40;
      r = 118 + k * (228 - 118);
      g = 62 + k * (128 - 62);
      b = 18 + k * (32 - 18);
    } else {
      const k = (t - 0.75) / 0.25;
      r = 228 + k * (255 - 228);
      g = 128 + k * (188 - 128);
      b = 32 + k * (95 - 32);
    }
    const color = "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, "0")).join("");

    const pts = [];
    let avgDepth = 0;
    for (let j = 0; j < 3; j++) {
      const dx = tri.v[j].x - cx, dy = tri.v[j].y - cy, dz = tri.v[j].z - cz;
      const rx = dx * cosAz - dy * sinAz;
      const ry = dx * sinAz + dy * cosAz;
      const rz = dz;
      const px = rx;
      const py = ry * sinEl - rz * cosEl;
      const depth = ry * cosEl + rz * sinEl;
      pts.push({ x: px, y: py });
      avgDepth += depth;
      if (px < pMinX) pMinX = px; if (px > pMaxX) pMaxX = px;
      if (py < pMinY) pMinY = py; if (py > pMaxY) pMaxY = py;
    }
    avgDepth /= 3;
    projected.push({ pts, color, depth: avgDepth });
  }

  // Painter's algorithm
  projected.sort((a, b) => a.depth - b.depth);

  const spanX = pMaxX - pMinX || 1;
  const spanY = pMaxY - pMinY || 1;
  const margin = isAssembly ? 40 : 60;
  const scale = Math.min((width - margin) / spanX, (height - margin) / spanY);
  const midX = (pMinX + pMaxX) / 2;
  const midY = (pMinY + pMaxY) / 2;

  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">\n';
  svg += '  <rect width="100%" height="100%" fill="#0d1117" />\n';
  svg += '  <ellipse cx="' + (width/2) + '" cy="' + (height*0.75) + '" rx="180" ry="65" fill="none" stroke="#222a38" stroke-width="1.5" />\n';

  for (const item of projected) {
    const p0x = (width / 2 + (item.pts[0].x - midX) * scale).toFixed(1);
    const p0y = (height / 2 + (item.pts[0].y - midY) * scale).toFixed(1);
    const p1x = (width / 2 + (item.pts[1].x - midX) * scale).toFixed(1);
    const p1y = (height / 2 + (item.pts[1].y - midY) * scale).toFixed(1);
    const p2x = (width / 2 + (item.pts[2].x - midX) * scale).toFixed(1);
    const p2y = (height / 2 + (item.pts[2].y - midY) * scale).toFixed(1);
    svg += '  <polygon points="' + p0x + ',' + p0y + ' ' + p1x + ',' + p1y + ' ' + p2x + ',' + p2y + '" fill="' + item.color + '" stroke="' + item.color + '" stroke-width="0.5" />\n';
  }
  svg += "</svg>";

  return sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(outPath);
}

async function isAlreadyOrange(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const { data, info } = await sharp(filePath).raw().toBuffer({ resolveWithObject: true });
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    for (let i = 0; i < data.length; i += info.channels * 20) {
      if (data[i] > 30 || data[i+1] > 30) {
        rSum += data[i]; gSum += data[i+1]; bSum += data[i+2]; count++;
      }
    }
    if (count === 0) return false;
    const avgR = rSum / count, avgG = gSum / count, avgB = bSum / count;
    return (avgR > avgG * 1.22) && (avgG > avgB * 1.15) && (avgR > 75);
  } catch {
    return false;
  }
}

async function main() {
  const models = JSON.parse(fs.readFileSync(SAMPLES_JSON_PATH, "utf8"));
  console.log(`Starting thumbnail standardization for ${models.length} models...`);

  let processedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (let i = 0; i < models.length; i++) {
    const m = models[i];
    const thumbName = m.thumbnailUrl ? path.basename(m.thumbnailUrl) : `${m.id}.webp`;
    const outPath = path.join(THUMBNAILS_DIR, thumbName);

    // Check if it's one of the original 6 furniture models that are already the golden standard
    const GOLDEN_FURNITURE = new Set([
      "wooden-dining-chair",
      "luxury-armchair",
      "modern-accent-chair",
      "utah-teapot",
      "spanish-botijo-jug",
      "carved-wooden-fish",
    ]);

    if (GOLDEN_FURNITURE.has(m.id) && fs.existsSync(outPath)) {
      console.log(`[${i + 1}/${models.length}] Preserving golden reference: ${m.id}`);
      skippedCount++;
      continue;
    }

    const t0 = Date.now();
    try {
      if (THREE_MF_EMBEDDED_MAP[m.id]) {
        const item = THREE_MF_EMBEDDED_MAP[m.id];
        await render3MFEmbeddedToWebP(item.file, item.entry, outPath);
        console.log(`[${i + 1}/${models.length}] Rendered 3MF embedded: ${m.id} in ${Date.now() - t0}ms`);
        processedCount++;
      } else {
        let stlFile = null;
        let isAssembly = false;

        if (ASSEMBLY_PLATTER_MAP[m.id]) {
          stlFile = path.join(SAMPLES_DIR, ASSEMBLY_PLATTER_MAP[m.id]);
          isAssembly = true;
        } else if (THREE_MF_STL_MAP[m.id]) {
          stlFile = path.join(SAMPLES_DIR, THREE_MF_STL_MAP[m.id]);
        } else if (m.url && m.url.endsWith(".stl")) {
          stlFile = path.resolve(__dirname, `../public${m.url}`);
        }

        if (stlFile && fs.existsSync(stlFile)) {
          await renderSTLToWebP(stlFile, outPath, isAssembly);
          console.log(`[${i + 1}/${models.length}] Rendered STL: ${m.id} (${path.basename(stlFile)}) in ${Date.now() - t0}ms`);
          processedCount++;
        } else {
          console.warn(`[${i + 1}/${models.length}] No valid STL or 3MF for ${m.id}: ${stlFile}`);
          errorCount++;
        }
      }
    } catch (err) {
      console.error(`[${i + 1}/${models.length}] Failed to render ${m.id}:`, err.message);
      errorCount++;
    }
  }

  console.log("\n==========================================");
  console.log(`Summary: Processed ${processedCount}, Preserved ${skippedCount}, Errors ${errorCount}`);
  console.log("==========================================\n");
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});

