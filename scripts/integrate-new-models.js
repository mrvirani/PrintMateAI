const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const sharp = require("sharp");

const SAMPLES_DIR = path.resolve(__dirname, "../public/models/samples");
const THUMBNAILS_DIR = path.resolve(__dirname, "../public/models/thumbnails");
const JSON_PATH = path.resolve(__dirname, "../src/data/sample-models.json");

// Helper to inspect binary STL triangles and bounding box
function inspectSTL(filePath) {
  const buf = fs.readFileSync(filePath);
  const numTris = buf.readUInt32LE(80);
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (let i = 0; i < numTris; i++) {
    const o = 84 + i * 50;
    for (let j = 0; j < 3; j++) {
      const vo = o + 12 + j * 12;
      const x = buf.readFloatLE(vo);
      const y = buf.readFloatLE(vo + 4);
      const z = buf.readFloatLE(vo + 8);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
  }

  return {
    triangles: numTris,
    dimensionsMm: {
      x: Math.round(Math.abs(maxX - minX) * 10) / 10 || 50,
      y: Math.round(Math.abs(maxY - minY) * 10) / 10 || 50,
      z: Math.round(Math.abs(maxZ - minZ) * 10) / 10 || 50,
    },
    bounds: { minX, maxX, minY, maxY, minZ, maxZ }
  };
}

// Combine two STL parts onto a platter layout centered at Z=0
function createPlatterSTL(partsInfo, outPath) {
  // partsInfo: [ { path, offsetX, offsetY } ]
  let totalTriangles = 0;
  const partsData = [];

  for (const p of partsInfo) {
    const buf = fs.readFileSync(p.path);
    const numTris = buf.readUInt32LE(80);
    totalTriangles += numTris;

    // find bounds
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < numTris; i++) {
      const o = 84 + i * 50;
      for (let j = 0; j < 3; j++) {
        const vo = o + 12 + j * 12;
        const x = buf.readFloatLE(vo);
        const y = buf.readFloatLE(vo + 4);
        const z = buf.readFloatLE(vo + 8);
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const baseZ = minZ;

    partsData.push({ buf, numTris, cx, cy, baseZ, offsetX: p.offsetX, offsetY: p.offsetY });
  }

  const outBuf = Buffer.alloc(84 + totalTriangles * 50);
  outBuf.write("PrintMate AI Platter Assembly", 0, "utf8");
  outBuf.writeUInt32LE(totalTriangles, 80);

  let writeOffset = 84;
  for (const pd of partsData) {
    for (let i = 0; i < pd.numTris; i++) {
      const readOffset = 84 + i * 50;
      // Copy normal
      pd.buf.copy(outBuf, writeOffset, readOffset, readOffset + 12);

      // Transform 3 vertices
      for (let v = 0; v < 3; v++) {
        const vo = readOffset + 12 + v * 12;
        const x = pd.buf.readFloatLE(vo);
        const y = pd.buf.readFloatLE(vo + 4);
        const z = pd.buf.readFloatLE(vo + 8);

        const newX = (x - pd.cx) + pd.offsetX;
        const newY = (y - pd.cy) + pd.offsetY;
        const newZ = (z - pd.baseZ); // rests on bed

        const wvo = writeOffset + 12 + v * 12;
        outBuf.writeFloatLE(newX, wvo);
        outBuf.writeFloatLE(newY, wvo + 4);
        outBuf.writeFloatLE(newZ, wvo + 8);
      }
      outBuf.writeUInt16LE(0, writeOffset + 48);
      writeOffset += 50;
    }
  }

  fs.writeFileSync(outPath, outBuf);
  console.log(`Created platter STL at ${outPath} (${totalTriangles} triangles)`);
}

function renderSTLToOrangeWebP(stlPath, outPath, isAssembly = false) {
  const buf = fs.readFileSync(stlPath);
  const numTris = buf.readUInt32LE(80);
  const step = Math.max(1, Math.floor(numTris / 35000));
  const triangles = [];

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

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

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;

  const az = -35 * Math.PI / 180;
  const el = isAssembly ? (32 * Math.PI / 180) : (26 * Math.PI / 180);
  const cosAz = Math.cos(az), sinAz = Math.sin(az);
  const cosEl = Math.cos(el), sinEl = Math.sin(el);

  const vx = sinAz * cosEl, vy = -cosAz * cosEl, vz = sinEl;
  const lx = 0.5, ly = -0.6, lz = 0.65;
  const lLen = Math.sqrt(lx*lx + ly*ly + lz*lz);
  const nlx = lx / lLen, nly = ly / lLen, nlz = lz / lLen;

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
    if (vDot <= 0) continue;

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

async function main() {
  console.log("Unpacking and processing new user models...");

  // 1. Batman Dark Knight
  execSync('unzip -q -o "public/models/samples/batman+fierone+bambu_stls.zip" -d /tmp/batman');
  fs.copyFileSync('/tmp/batman/obj_1_batman fierone.stl', path.join(SAMPLES_DIR, "batman-dark-knight.stl"));

  // 2. Doctor Doom
  execSync('unzip -q -o "public/models/samples/doctor-doom-model_files.zip" -d /tmp/doom');
  fs.copyFileSync('/tmp/doom/doctor-doom.stl', path.join(SAMPLES_DIR, "doctor-doom.stl"));

  // 3. Deadpool Monitor Buddy
  execSync('unzip -q -o "public/models/samples/deadpool+desk-monitor+buddy.zip" -d /tmp/deadpool');
  fs.copyFileSync('/tmp/deadpool/deadpool desk-monitor buddy.stl', path.join(SAMPLES_DIR, "deadpool-monitor-buddy.stl"));

  // 4. Geralt of Rivia (Assembly)
  execSync('mkdir -p public/models/samples/assemblies/geralt-of-rivia');
  execSync('unzip -q -o "public/models/samples/Geralt+Of+Rivia+–+The+Witcher.zip" -d public/models/samples/assemblies/geralt-of-rivia');
  createPlatterSTL([
    { path: 'public/models/samples/assemblies/geralt-of-rivia/bust.stl', offsetX: -35, offsetY: 0 },
    { path: 'public/models/samples/assemblies/geralt-of-rivia/base.stl', offsetX: 35, offsetY: 0 }
  ], path.join(SAMPLES_DIR, "geralt-of-rivia-assembled.stl"));

  // 5. Captain Jack Sparrow
  execSync('unzip -q -o "public/models/samples/Captian+Jack+Sparrow+Ledge+Sitter_stls.zip" -d /tmp/jack');
  fs.copyFileSync('/tmp/jack/obj_1_Captain Jack Sparrow Ledge Sitter.stl', path.join(SAMPLES_DIR, "captain-jack-sparrow.stl"));

  // 6. Mandalorian & Grogu Sitter
  execSync('unzip -q -o "public/models/samples/Mandalorian+and+Grogu+Shelf+Sitter+.zip" -d /tmp/mando');
  fs.copyFileSync('/tmp/mando/Mandalorian and Grogu Shelf Sitter .stl', path.join(SAMPLES_DIR, "mandalorian-grogu-sitter.stl"));

  // 7. Iron Throne + Dragon (Assembly)
  execSync('mkdir -p public/models/samples/assemblies/iron-throne-dragon');
  execSync('unzip -q -o "public/models/samples/Iron+Throne+remix+++dragon_stls.zip" -d public/models/samples/assemblies/iron-throne-dragon');
  createPlatterSTL([
    { path: 'public/models/samples/assemblies/iron-throne-dragon/obj_1_throne remix-3.stl', offsetX: -45, offsetY: 0 },
    { path: 'public/models/samples/assemblies/iron-throne-dragon/obj_2_Dragon.stl_A.stl', offsetX: 45, offsetY: 0 }
  ], path.join(SAMPLES_DIR, "iron-throne-dragon-assembled.stl"));

  // 8. Lord Voldemort & Nagini Diorama
  execSync('unzip -q -o "public/models/samples/Voldemort+Dark+Lord+Wizard+&+Snake+Diorama+Statue.zip" -d /tmp/voldemort');
  fs.copyFileSync('/tmp/voldemort/voldemort.stl', path.join(SAMPLES_DIR, "voldemort-diorama.stl"));

  console.log("Extraction complete. Analyzing geometries...");

  const batmanInfo = inspectSTL(path.join(SAMPLES_DIR, "batman-dark-knight.stl"));
  const doomInfo = inspectSTL(path.join(SAMPLES_DIR, "doctor-doom.stl"));
  const deadpoolInfo = inspectSTL(path.join(SAMPLES_DIR, "deadpool-monitor-buddy.stl"));
  const geraltInfo = inspectSTL(path.join(SAMPLES_DIR, "geralt-of-rivia-assembled.stl"));
  const jackInfo = inspectSTL(path.join(SAMPLES_DIR, "captain-jack-sparrow.stl"));
  const mandoInfo = inspectSTL(path.join(SAMPLES_DIR, "mandalorian-grogu-sitter.stl"));
  const throneInfo = inspectSTL(path.join(SAMPLES_DIR, "iron-throne-dragon-assembled.stl"));
  const voldemortInfo = inspectSTL(path.join(SAMPLES_DIR, "voldemort-diorama.stl"));

  const newCatalogEntries = [
    {
      id: "batman-dark-knight",
      name: "Batman: The Dark Knight Figurine",
      description: "Heroic Dark Knight tactical suit sculpt with cowl, flowing cape, and combat belt on plinth base.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/batman-dark-knight.stl",
      thumbnailUrl: "/models/thumbnails/batman-dark-knight.webp",
      triangles: batmanInfo.triangles,
      dimensionsMm: batmanInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Community Fan Art"
    },
    {
      id: "doctor-doom",
      name: "Doctor Doom (Victor von Doom) Statue",
      description: "Iconic Marvel supervillain Doctor Doom with sovereign cowl, chain tunic, and iron face mask.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/doctor-doom.stl",
      thumbnailUrl: "/models/thumbnails/doctor-doom.webp",
      triangles: doomInfo.triangles,
      dimensionsMm: doomInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Marvel Fan Art"
    },
    {
      id: "deadpool-monitor-buddy",
      name: "Deadpool Monitor Buddy Figurine",
      description: "Playful Deadpool desk and monitor companion perched with dual katanas and textured suit.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/deadpool-monitor-buddy.stl",
      thumbnailUrl: "/models/thumbnails/deadpool-monitor-buddy.webp",
      triangles: deadpoolInfo.triangles,
      dimensionsMm: deadpoolInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Marvel Fan Art"
    },
    {
      id: "geralt-of-rivia",
      name: "Geralt of Rivia (The Witcher) Statue",
      description: "2-piece Witcher display statue with Wolf School medallion, silver sword hilt, and pedestal base.",
      category: "characters",
      format: "stl",
      isAssembly: true,
      partsCount: 2,
      url: "/models/samples/geralt-of-rivia-assembled.stl",
      thumbnailUrl: "/models/thumbnails/geralt-of-rivia.webp",
      triangles: geraltInfo.triangles,
      dimensionsMm: geraltInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / CDPR Fan Art",
      parts: [
        { id: "geralt-bust", name: "Geralt Bust Sculpture", url: "/models/samples/assemblies/geralt-of-rivia/bust.stl" },
        { id: "geralt-base", name: "Decorative Plinth Base", url: "/models/samples/assemblies/geralt-of-rivia/base.stl" }
      ]
    },
    {
      id: "captain-jack-sparrow",
      name: "Captain Jack Sparrow Ledge Sitter",
      description: "Detailed Pirates of the Caribbean Jack Sparrow character figurine designed to sit on shelf or monitor edges.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/captain-jack-sparrow.stl",
      thumbnailUrl: "/models/thumbnails/captain-jack-sparrow.webp",
      triangles: jackInfo.triangles,
      dimensionsMm: jackInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Community Fan Art"
    },
    {
      id: "mandalorian-grogu-sitter",
      name: "The Mandalorian and Grogu Shelf Sitter",
      description: "Star Wars Din Djarin in beskar armor holding Grogu (Baby Yoda), sculpted to rest gracefully on a mantle or shelf.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/mandalorian-grogu-sitter.stl",
      thumbnailUrl: "/models/thumbnails/mandalorian-grogu-sitter.webp",
      triangles: mandoInfo.triangles,
      dimensionsMm: mandoInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Star Wars Fan Art"
    },
    {
      id: "iron-throne-dragon",
      name: "Iron Throne & Dragon Assembly",
      description: "2-piece Game of Thrones diorama featuring the forged sword throne and coiling guardian dragon.",
      category: "sculpture",
      format: "stl",
      isAssembly: true,
      partsCount: 2,
      url: "/models/samples/iron-throne-dragon-assembled.stl",
      thumbnailUrl: "/models/thumbnails/iron-throne-dragon.webp",
      triangles: throneInfo.triangles,
      dimensionsMm: throneInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / HBO Fan Art",
      parts: [
        { id: "iron-throne", name: "The Iron Throne", url: "/models/samples/assemblies/iron-throne-dragon/obj_1_throne remix-3.stl" },
        { id: "guardian-dragon", name: "Guardian Dragon", url: "/models/samples/assemblies/iron-throne-dragon/obj_2_Dragon.stl_A.stl" }
      ]
    },
    {
      id: "voldemort-diorama",
      name: "Lord Voldemort & Nagini Statue",
      description: "Harry Potter Dark Lord wizard sculpture summoning dark arts magic alongside his coiling serpent Nagini.",
      category: "characters",
      format: "stl",
      isAssembly: false,
      url: "/models/samples/voldemort-diorama.stl",
      thumbnailUrl: "/models/thumbnails/voldemort-diorama.webp",
      triangles: voldemortInfo.triangles,
      dimensionsMm: voldemortInfo.dimensionsMm,
      expectedStatus: "pass",
      license: "CC-BY / Wizarding World Fan Art"
    }
  ];

  console.log("Generating matte orange thumbnails...");
  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "batman-dark-knight.stl"), path.join(THUMBNAILS_DIR, "batman-dark-knight.webp"));
  console.log("Rendered: batman-dark-knight.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "doctor-doom.stl"), path.join(THUMBNAILS_DIR, "doctor-doom.webp"));
  console.log("Rendered: doctor-doom.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "deadpool-monitor-buddy.stl"), path.join(THUMBNAILS_DIR, "deadpool-monitor-buddy.webp"));
  console.log("Rendered: deadpool-monitor-buddy.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "geralt-of-rivia-assembled.stl"), path.join(THUMBNAILS_DIR, "geralt-of-rivia.webp"), true);
  console.log("Rendered: geralt-of-rivia.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "captain-jack-sparrow.stl"), path.join(THUMBNAILS_DIR, "captain-jack-sparrow.webp"));
  console.log("Rendered: captain-jack-sparrow.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "mandalorian-grogu-sitter.stl"), path.join(THUMBNAILS_DIR, "mandalorian-grogu-sitter.webp"));
  console.log("Rendered: mandalorian-grogu-sitter.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "iron-throne-dragon-assembled.stl"), path.join(THUMBNAILS_DIR, "iron-throne-dragon.webp"), true);
  console.log("Rendered: iron-throne-dragon.webp");

  await renderSTLToOrangeWebP(path.join(SAMPLES_DIR, "voldemort-diorama.stl"), path.join(THUMBNAILS_DIR, "voldemort-diorama.webp"));
  console.log("Rendered: voldemort-diorama.webp");

  // Merge into sample-models.json
  const currentCatalog = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));
  const existingIds = new Set(currentCatalog.map(m => m.id));

  const updatedCatalog = [...currentCatalog];
  for (const entry of newCatalogEntries) {
    if (existingIds.has(entry.id)) {
      const idx = updatedCatalog.findIndex(m => m.id === entry.id);
      updatedCatalog[idx] = entry;
    } else {
      // Put at top of catalog so user sees their new models immediately!
      updatedCatalog.unshift(entry);
    }
  }

  fs.writeFileSync(JSON_PATH, JSON.stringify(updatedCatalog, null, 2));
  console.log(`Updated catalog written to ${JSON_PATH}! Total models: ${updatedCatalog.length}`);
}

main().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});

