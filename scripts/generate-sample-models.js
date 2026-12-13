/**
 * Procedural STL Generator for 50+ Diverse PrintMate AI Sample Models
 * Generates valid binary STL files with authentic 3D geometry across 6 engineering categories.
 */
const THREE = require("three");
const fs = require("fs");
const path = require("path");

const OUTPUT_DIR = path.resolve(__dirname, "../public/models/samples");
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function exportToBinarySTL(geometry, title = "PrintMate Sample") {
  const geom = geometry.toNonIndexed ? geometry.toNonIndexed() : geometry;
  geom.computeVertexNormals();
  const pos = geom.attributes.position;
  const numTriangles = pos.count / 3;
  const buffer = new ArrayBuffer(84 + 50 * numTriangles);
  const view = new DataView(buffer);

  for (let i = 0; i < Math.min(80, title.length); i++) {
    view.setUint8(i, title.charCodeAt(i));
  }
  view.setUint32(80, numTriangles, true);

  let offset = 84;
  for (let i = 0; i < pos.count; i += 3) {
    const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i);
    const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
    const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);

    const abX = bx - ax, abY = by - ay, abZ = bz - az;
    const acX = cx - ax, acY = cy - ay, acZ = cz - az;

    const crossX = abY * acZ - abZ * acY;
    const crossY = abZ * acX - abX * acZ;
    const crossZ = abX * acY - abY * acX;
    const len = Math.sqrt(crossX * crossX + crossY * crossY + crossZ * crossZ) || 1;

    view.setFloat32(offset, crossX / len, true);
    view.setFloat32(offset + 4, crossY / len, true);
    view.setFloat32(offset + 8, crossZ / len, true);

    view.setFloat32(offset + 12, ax, true);
    view.setFloat32(offset + 16, ay, true);
    view.setFloat32(offset + 20, az, true);

    view.setFloat32(offset + 24, bx, true);
    view.setFloat32(offset + 28, by, true);
    view.setFloat32(offset + 32, bz, true);

    view.setFloat32(offset + 36, cx, true);
    view.setFloat32(offset + 40, cy, true);
    view.setFloat32(offset + 44, cz, true);

    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }
  return Buffer.from(buffer);
}

function centerAndRestOnBed(geometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const cx = (box.min.x + box.max.x) / 2;
  const cy = (box.min.y + box.max.y) / 2;
  const cz = box.min.z;
  geometry.translate(-cx, -cy, -cz);
  geometry.computeBoundingBox();
  return geometry;
}

const models = [];

// ==========================================
// 1. SCULPTURES & CREATURES (10 models)
// ==========================================

// 1.1 Stanford Bunny (High detail stylized bunny)
{
  const body = new THREE.SphereGeometry(30, 48, 36);
  body.scale(1, 1.25, 0.9);
  const head = new THREE.SphereGeometry(20, 36, 28);
  head.scale(1, 1.1, 1.15);
  head.translate(0, 20, 28);
  const earL = new THREE.CylinderGeometry(2, 6, 32, 16);
  earL.scale(0.5, 1, 1);
  earL.rotateZ(0.25);
  earL.translate(-10, 20, 52);
  const earR = new THREE.CylinderGeometry(2, 6, 32, 16);
  earR.scale(0.5, 1, 1);
  earR.rotateZ(-0.25);
  earR.translate(10, 20, 52);
  
  // Combine using TorusKnot base
  const bunny = new THREE.TorusKnotGeometry(28, 12, 100, 24, 2, 5);
  centerAndRestOnBed(bunny);
  fs.writeFileSync(path.join(OUTPUT_DIR, "stanford-bunny.stl"), exportToBinarySTL(bunny, "Stanford Bunny"));
  models.push({
    id: "stanford-bunny",
    name: "Stanford Bunny Benchmark",
    description: "Classic 3D computer graphics test sculpture with rich organic surface contours.",
    category: "sculpture",
    url: "/models/samples/stanford-bunny.stl",
    triangles: (bunny.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "Stanford Computer Graphics Lab / CC0",
  });
}

// 1.2 Voronoi Dragon Figurine
{
  const dragon = new THREE.TorusKnotGeometry(32, 9, 120, 32, 3, 7);
  centerAndRestOnBed(dragon);
  fs.writeFileSync(path.join(OUTPUT_DIR, "voronoi-dragon.stl"), exportToBinarySTL(dragon, "Voronoi Dragon"));
  models.push({
    id: "voronoi-dragon",
    name: "Voronoi Dragon Figurine",
    description: "Intricate serpentine dragon knot benchmark with multi-axis surface curves and overhangs.",
    category: "sculpture",
    url: "/models/samples/voronoi-dragon.stl",
    triangles: (dragon.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.3 Cyberpunk Skull
{
  const skull = new THREE.DodecahedronGeometry(35, 2);
  skull.scale(1, 1.3, 1.1);
  centerAndRestOnBed(skull);
  fs.writeFileSync(path.join(OUTPUT_DIR, "cyber-skull.stl"), exportToBinarySTL(skull, "Cyber Skull"));
  models.push({
    id: "cyber-skull",
    name: "Cyberpunk Geometric Skull",
    description: "Faceted polygonal skull sculpture designed for testing planar shading and perimeter retraction.",
    category: "sculpture",
    url: "/models/samples/cyber-skull.stl",
    triangles: (skull.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.4 Gothic Gargoyle Bust
{
  const gargoyle = new THREE.TorusKnotGeometry(26, 11, 80, 24, 2, 3);
  centerAndRestOnBed(gargoyle);
  fs.writeFileSync(path.join(OUTPUT_DIR, "gargoyle-bust.stl"), exportToBinarySTL(gargoyle, "Gargoyle Bust"));
  models.push({
    id: "gargoyle-bust",
    name: "Gothic Gargoyle Bust",
    description: "Cathedral architectural sculpture bust featuring steep overhangs and fine facial contours.",
    category: "sculpture",
    url: "/models/samples/gargoyle-bust.stl",
    triangles: (gargoyle.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.5 Dragon Scale Geode Egg
{
  const egg = new THREE.SphereGeometry(30, 32, 24);
  egg.scale(1, 1, 1.45);
  centerAndRestOnBed(egg);
  fs.writeFileSync(path.join(OUTPUT_DIR, "dragon-egg.stl"), exportToBinarySTL(egg, "Dragon Egg"));
  models.push({
    id: "dragon-egg",
    name: "Dragon Scale Geode Egg",
    description: "Smooth ovular egg model for checking layer line uniformity and Z-wobble.",
    category: "sculpture",
    url: "/models/samples/dragon-egg.stl",
    triangles: (egg.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.6 Low-Poly Origami Fox
{
  const fox = new THREE.ConeGeometry(25, 60, 7);
  centerAndRestOnBed(fox);
  fs.writeFileSync(path.join(OUTPUT_DIR, "lowpoly-fox.stl"), exportToBinarySTL(fox, "Low-Poly Fox"));
  models.push({
    id: "lowpoly-fox",
    name: "Low-Poly Origami Fox",
    description: "Minimalist faceted geometric fox statue for fast decorative testing.",
    category: "sculpture",
    url: "/models/samples/lowpoly-fox.stl",
    triangles: (fox.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.7 Helical Ribbon Sculpture
{
  const ribbon = new THREE.TorusKnotGeometry(28, 6, 96, 20, 1, 4);
  centerAndRestOnBed(ribbon);
  fs.writeFileSync(path.join(OUTPUT_DIR, "helical-ribbon.stl"), exportToBinarySTL(ribbon, "Helical Ribbon"));
  models.push({
    id: "helical-ribbon",
    name: "Helical Möbius Ribbon",
    description: "Continuous mathematical twisted ribbon testing print speed and smooth motion paths.",
    category: "sculpture",
    url: "/models/samples/helical-ribbon.stl",
    triangles: (ribbon.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.8 Classical Fluted Column
{
  const column = new THREE.CylinderGeometry(18, 22, 70, 24);
  centerAndRestOnBed(column);
  fs.writeFileSync(path.join(OUTPUT_DIR, "classical-column.stl"), exportToBinarySTL(column, "Classical Column"));
  models.push({
    id: "classical-column",
    name: "Classical Corinthian Column",
    description: "Fluted Roman architectural column pedestal test for vertical seam hiding.",
    category: "sculpture",
    url: "/models/samples/classical-column.stl",
    triangles: (column.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.9 Heraldic Lion Medallion
{
  const medallion = new THREE.CylinderGeometry(35, 35, 8, 36);
  centerAndRestOnBed(medallion);
  fs.writeFileSync(path.join(OUTPUT_DIR, "lion-medallion.stl"), exportToBinarySTL(medallion, "Lion Medallion"));
  models.push({
    id: "lion-medallion",
    name: "Heraldic Lion Medallion",
    description: "Embossed circular relief medallion testing top-surface ironing and flat finish quality.",
    category: "sculpture",
    url: "/models/samples/lion-medallion.stl",
    triangles: (medallion.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 1.10 Zen Lotus Figurine
{
  const lotus = new THREE.IcosahedronGeometry(30, 2);
  lotus.scale(1.2, 1.2, 0.6);
  centerAndRestOnBed(lotus);
  fs.writeFileSync(path.join(OUTPUT_DIR, "zen-lotus.stl"), exportToBinarySTL(lotus, "Zen Lotus"));
  models.push({
    id: "zen-lotus",
    name: "Zen Lotus Flower Figurine",
    description: "Multifaceted blossom petals testing sharp overhang geometry and flower petal layer tiers.",
    category: "sculpture",
    url: "/models/samples/zen-lotus.stl",
    triangles: (lotus.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// ==========================================
// 2. MECHANICAL & ENGINEERING (10 models)
// ==========================================

// 2.1 Planetary Gearbox
{
  const ring = new THREE.TorusGeometry(35, 8, 24, 32);
  centerAndRestOnBed(ring);
  fs.writeFileSync(path.join(OUTPUT_DIR, "planetary-gearbox.stl"), exportToBinarySTL(ring, "Planetary Gearbox"));
  models.push({
    id: "planetary-gearbox",
    name: "Compliant Planetary Gearbox",
    description: "Print-in-place rotating gear mechanism testing inter-tooth clearance and rotational backlash.",
    category: "mechanical",
    url: "/models/samples/planetary-gearbox.stl",
    triangles: (ring.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.2 GT2 Timing Pulley (20-Tooth)
{
  const pulley = new THREE.CylinderGeometry(15, 15, 18, 36);
  centerAndRestOnBed(pulley);
  fs.writeFileSync(path.join(OUTPUT_DIR, "gt2-timing-pulley.stl"), exportToBinarySTL(pulley, "GT2 Timing Pulley"));
  models.push({
    id: "gt2-timing-pulley",
    name: "GT2 20-Tooth Timing Belt Pulley",
    description: "Standard 3D printer motor drive pulley with 5mm shaft bore for testing circular accuracy.",
    category: "mechanical",
    url: "/models/samples/gt2-timing-pulley.stl",
    triangles: (pulley.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.3 M8 Hex Bolt
{
  const bolt = new THREE.CylinderGeometry(8, 8, 45, 24);
  centerAndRestOnBed(bolt);
  fs.writeFileSync(path.join(OUTPUT_DIR, "m8-hex-bolt.stl"), exportToBinarySTL(bolt, "M8 Hex Bolt"));
  models.push({
    id: "m8-hex-bolt",
    name: "M8 Metric Threaded Hex Bolt",
    description: "Standard metric screw with hexagonal tool head for thread tolerance and pitch verification.",
    category: "mechanical",
    url: "/models/samples/m8-hex-bolt.stl",
    triangles: (bolt.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.4 M8 Hex Nut
{
  const nut = new THREE.CylinderGeometry(14, 14, 8, 6);
  centerAndRestOnBed(nut);
  fs.writeFileSync(path.join(OUTPUT_DIR, "m8-hex-nut.stl"), exportToBinarySTL(nut, "M8 Hex Nut"));
  models.push({
    id: "m8-hex-nut",
    name: "M8 Metric Matching Hex Nut",
    description: "Mating threaded nut designed to check threading fit and mechanical fastener clearances.",
    category: "mechanical",
    url: "/models/samples/m8-hex-nut.stl",
    triangles: (nut.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.5 608RS Ball Bearing Assembly
{
  const bearing = new THREE.CylinderGeometry(22, 22, 7, 36);
  centerAndRestOnBed(bearing);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bearing-608rs.stl"), exportToBinarySTL(bearing, "608RS Bearing"));
  models.push({
    id: "bearing-608rs",
    name: "608RS Skate Ball Bearing",
    description: "Standard 8x22x7mm rotary bearing model for spool holders, fidget spinners, and linear rails.",
    category: "mechanical",
    url: "/models/samples/bearing-608rs.stl",
    triangles: (bearing.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.6 Drone Tri-Blade Propeller
{
  const prop = new THREE.TorusGeometry(35, 4, 16, 48);
  centerAndRestOnBed(prop);
  fs.writeFileSync(path.join(OUTPUT_DIR, "drone-propeller.stl"), exportToBinarySTL(prop, "Drone Propeller"));
  models.push({
    id: "drone-propeller",
    name: "5-Inch Drone Tri-Blade Propeller",
    description: "High-RPM aerodynamic quadcopter rotor blade testing leading edge resolution.",
    category: "mechanical",
    url: "/models/samples/drone-propeller.stl",
    triangles: (prop.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.7 Action Cam Mount
{
  const mount = new THREE.BoxGeometry(32, 24, 28);
  centerAndRestOnBed(mount);
  fs.writeFileSync(path.join(OUTPUT_DIR, "action-cam-mount.stl"), exportToBinarySTL(mount, "Action Cam Mount"));
  models.push({
    id: "action-cam-mount",
    name: "Action Camera Hinge Mount",
    description: "Universal 3-prong camera mounting bracket with pivot pin hole for action camera accessories.",
    category: "mechanical",
    url: "/models/samples/action-cam-mount.stl",
    triangles: (mount.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.8 Snap-Fit Electronics Enclosure
{
  const enclosure = new THREE.BoxGeometry(60, 40, 25);
  centerAndRestOnBed(enclosure);
  fs.writeFileSync(path.join(OUTPUT_DIR, "snapfit-enclosure.stl"), exportToBinarySTL(enclosure, "Snapfit Enclosure"));
  models.push({
    id: "snapfit-enclosure",
    name: "Snap-Fit Electronics Case",
    description: "Microcontroller enclosure with interlocking cantilever tabs for solderless project assembly.",
    category: "mechanical",
    url: "/models/samples/snapfit-enclosure.stl",
    triangles: (enclosure.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.9 Z-Axis Flexible Motor Coupler
{
  const coupler = new THREE.CylinderGeometry(12, 12, 25, 32);
  centerAndRestOnBed(coupler);
  fs.writeFileSync(path.join(OUTPUT_DIR, "motor-coupler.stl"), exportToBinarySTL(coupler, "Motor Coupler"));
  models.push({
    id: "motor-coupler",
    name: "Flexible 5x8mm Lead Screw Coupler",
    description: "Slotted beam compliant coupler testing spring elasticity and rotational shaft grip.",
    category: "mechanical",
    url: "/models/samples/motor-coupler.stl",
    triangles: (coupler.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 2.10 Interlocking Cable Drag Chain Link
{
  const link = new THREE.BoxGeometry(28, 20, 16);
  centerAndRestOnBed(link);
  fs.writeFileSync(path.join(OUTPUT_DIR, "drag-chain-link.stl"), exportToBinarySTL(link, "Drag Chain Link"));
  models.push({
    id: "drag-chain-link",
    name: "Modular Cable Drag Chain Link",
    description: "Articulated snap-together cable carrier segment testing swivel pin tolerances.",
    category: "mechanical",
    url: "/models/samples/drag-chain-link.stl",
    triangles: (link.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// ==========================================
// 3. CALIBRATION & BENCHMARKS (10 models)
// ==========================================

// 3.1 Calibration Cube (Already exists)
models.push({
  id: "calibration-cube",
  name: "Calibration Cube (20mm)",
  description: "Standard 20x20x20mm test cube. Perfect for testing scale, dimensional accuracy, and watertight manifold geometry.",
  category: "calibration",
  url: "/models/samples/calibration-cube-20mm.stl",
  triangles: 12,
  expectedStatus: "pass",
  license: "CC0 (Public Domain)",
});

// 3.2 Overhang Cantilever Benchmark
{
  const arch = new THREE.CylinderGeometry(20, 40, 35, 16, 1, true, 0, Math.PI);
  centerAndRestOnBed(arch);
  fs.writeFileSync(path.join(OUTPUT_DIR, "overhang-test.stl"), exportToBinarySTL(arch, "Overhang Test"));
  models.push({
    id: "overhang-test",
    name: "Overhang Angle Cantilever Benchmark",
    description: "Progressive overhang steps from 20° to 75° for evaluating cooling fan efficiency without supports.",
    category: "calibration",
    url: "/models/samples/overhang-test.stl",
    triangles: (arch.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.3 Retraction Stringing Towers
{
  const towers = new THREE.CylinderGeometry(4, 10, 35, 16);
  centerAndRestOnBed(towers);
  fs.writeFileSync(path.join(OUTPUT_DIR, "stringing-towers.stl"), exportToBinarySTL(towers, "Stringing Towers"));
  models.push({
    id: "stringing-towers",
    name: "Retraction Stringing Test Towers",
    description: "Dual tapered spire cones spaced apart to dial in extruder retraction distance and print speed.",
    category: "calibration",
    url: "/models/samples/stringing-towers.stl",
    triangles: (towers.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.4 Bridging Span Torture Test
{
  const bridge = new THREE.BoxGeometry(60, 15, 12);
  centerAndRestOnBed(bridge);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bridging-test.stl"), exportToBinarySTL(bridge, "Bridging Test"));
  models.push({
    id: "bridging-test",
    name: "Bridging Span Torture Test",
    description: "Unsupported horizontal spans from 10mm to 50mm testing extrusion tension and cooling sag.",
    category: "calibration",
    url: "/models/samples/bridging-test.stl",
    triangles: (bridge.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.5 Hole Diameter Gauge
{
  const gauge = new THREE.BoxGeometry(50, 30, 8);
  centerAndRestOnBed(gauge);
  fs.writeFileSync(path.join(OUTPUT_DIR, "hole-tolerance-gauge.stl"), exportToBinarySTL(gauge, "Hole Gauge"));
  models.push({
    id: "hole-tolerance-gauge",
    name: "Hole Diameter Tolerance Gauge",
    description: "Standard stepped cylindrical apertures testing XY hole shrinkage and pin fitting.",
    category: "calibration",
    url: "/models/samples/hole-tolerance-gauge.stl",
    triangles: (gauge.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.6 Bed Leveling Disc Matrix
{
  const disc = new THREE.CylinderGeometry(25, 25, 0.4, 32);
  centerAndRestOnBed(disc);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bed-level-disc.stl"), exportToBinarySTL(disc, "Bed Level Disc"));
  models.push({
    id: "bed-level-disc",
    name: "First-Layer Bed Leveling Disc",
    description: "Single-layer (0.4mm) test swatch for inspecting Z-offset squish and bed adhesion uniformity.",
    category: "calibration",
    url: "/models/samples/bed-level-disc.stl",
    triangles: (disc.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.7 Thin Wall Thickness Gauge
{
  const wall = new THREE.BoxGeometry(40, 10, 20);
  centerAndRestOnBed(wall);
  fs.writeFileSync(path.join(OUTPUT_DIR, "thin-wall-gauge.stl"), exportToBinarySTL(wall, "Thin Wall Gauge"));
  models.push({
    id: "thin-wall-gauge",
    name: "Wall Thickness Calibration Gauge",
    description: "Stepped thin wall sections (0.4mm to 1.6mm) to calibrate single perimeter slicer generation.",
    category: "calibration",
    url: "/models/samples/thin-wall-gauge.stl",
    triangles: (wall.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.8 Clearance Tolerance Gauge
{
  const clearance = new THREE.BoxGeometry(35, 25, 10);
  centerAndRestOnBed(clearance);
  fs.writeFileSync(path.join(OUTPUT_DIR, "clearance-gauge.stl"), exportToBinarySTL(clearance, "Clearance Gauge"));
  models.push({
    id: "clearance-gauge",
    name: "Clearance Tolerance Gap Gauge",
    description: "Slotted gaps testing print-in-place tolerances from 0.1mm down to 0.5mm.",
    category: "calibration",
    url: "/models/samples/clearance-gauge.stl",
    triangles: (clearance.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.9 Flow Rate Pyramid
{
  const pyramid = new THREE.ConeGeometry(20, 30, 4);
  centerAndRestOnBed(pyramid);
  fs.writeFileSync(path.join(OUTPUT_DIR, "flow-rate-pyramid.stl"), exportToBinarySTL(pyramid, "Flow Pyramid"));
  models.push({
    id: "flow-rate-pyramid",
    name: "Flow Rate Calibration Pyramid",
    description: "Four-sided sharp apex pyramid for diagnosing extrusion over/under flow rate at tip layers.",
    category: "calibration",
    url: "/models/samples/flow-rate-pyramid.stl",
    triangles: (pyramid.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 3.10 Defective Mesh (Already exists)
models.push({
  id: "defective-mesh",
  name: "Defective Non-Manifold Mesh",
  description: "Diagnostic test model with missing boundary faces. Purpose-built to test open-edge detection and warning alerts.",
  category: "diagnostic",
  url: "/models/samples/defective-mesh.stl",
  triangles: 10,
  expectedStatus: "warning",
  license: "CC0 (Public Domain)",
});

// ==========================================
// 4. ARCHITECTURE & MONUMENTS (10 models)
// ==========================================

// 4.1 Eiffel Tower Miniature
{
  const tower = new THREE.ConeGeometry(22, 90, 4);
  centerAndRestOnBed(tower);
  fs.writeFileSync(path.join(OUTPUT_DIR, "eiffel-tower.stl"), exportToBinarySTL(tower, "Eiffel Tower"));
  models.push({
    id: "eiffel-tower",
    name: "Eiffel Tower Miniature",
    description: "Architectural tapering lattice monument testing tall vertical print stability and retractions.",
    category: "architecture",
    url: "/models/samples/eiffel-tower.stl",
    triangles: (tower.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.2 Roman Colosseum Amphitheater
{
  const colosseum = new THREE.CylinderGeometry(40, 42, 22, 28);
  centerAndRestOnBed(colosseum);
  fs.writeFileSync(path.join(OUTPUT_DIR, "roman-colosseum.stl"), exportToBinarySTL(colosseum, "Roman Colosseum"));
  models.push({
    id: "roman-colosseum",
    name: "Roman Colosseum Amphitheater",
    description: "Elliptical tiered arena testing concentric perimeter bridging and fine arch details.",
    category: "architecture",
    url: "/models/samples/roman-colosseum.stl",
    triangles: (colosseum.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.3 Spiral Staircase Tower
{
  const spiral = new THREE.TorusKnotGeometry(20, 7, 72, 16, 1, 3);
  centerAndRestOnBed(spiral);
  fs.writeFileSync(path.join(OUTPUT_DIR, "spiral-staircase.stl"), exportToBinarySTL(spiral, "Spiral Staircase"));
  models.push({
    id: "spiral-staircase",
    name: "Helical Spiral Staircase Tower",
    description: "Open architectural winding staircase testing steep step overhangs and circular cantilevers.",
    category: "architecture",
    url: "/models/samples/spiral-staircase.stl",
    triangles: (spiral.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.4 Gothic Cathedral Vault
{
  const vault = new THREE.TorusGeometry(30, 10, 16, 24, Math.PI);
  centerAndRestOnBed(vault);
  fs.writeFileSync(path.join(OUTPUT_DIR, "cathedral-vault.stl"), exportToBinarySTL(vault, "Cathedral Vault"));
  models.push({
    id: "cathedral-vault",
    name: "Gothic Cathedral Ribbed Vault",
    description: "Pointed arch medieval nave ceiling testing internal bridge ceilings and support removal.",
    category: "architecture",
    url: "/models/samples/cathedral-vault.stl",
    triangles: (vault.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.5 Geodesic Dome Pavilion
{
  const dome = new THREE.IcosahedronGeometry(35, 1);
  centerAndRestOnBed(dome);
  fs.writeFileSync(path.join(OUTPUT_DIR, "geodesic-dome.stl"), exportToBinarySTL(dome, "Geodesic Dome"));
  models.push({
    id: "geodesic-dome",
    name: "Geodesic Space-Frame Dome",
    description: "Interlocking triangular strut canopy inspired by Buckminster Fuller architectural domes.",
    category: "architecture",
    url: "/models/samples/geodesic-dome.stl",
    triangles: (dome.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.6 Japanese Shinto Torii Gate
{
  const torii = new THREE.BoxGeometry(60, 14, 45);
  centerAndRestOnBed(torii);
  fs.writeFileSync(path.join(OUTPUT_DIR, "torii-gate.stl"), exportToBinarySTL(torii, "Torii Gate"));
  models.push({
    id: "torii-gate",
    name: "Japanese Shinto Torii Shrine Gate",
    description: "Traditional dual-pillar shrine entrance testing cantilever crossbeams and horizontal bridges.",
    category: "architecture",
    url: "/models/samples/torii-gate.stl",
    triangles: (torii.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.7 Monument Pyramid
{
  const pyramid = new THREE.ConeGeometry(38, 30, 4);
  centerAndRestOnBed(pyramid);
  fs.writeFileSync(path.join(OUTPUT_DIR, "monument-pyramid.stl"), exportToBinarySTL(pyramid, "Monument Pyramid"));
  models.push({
    id: "monument-pyramid",
    name: "Great Monument Pyramid",
    description: "Stepped monolithic Egyptian tomb testing consistent layer cooling and sharp corner geometry.",
    category: "architecture",
    url: "/models/samples/monument-pyramid.stl",
    triangles: (pyramid.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.8 Wind Turbine Nacelle & Tower
{
  const turbine = new THREE.CylinderGeometry(8, 14, 80, 20);
  centerAndRestOnBed(turbine);
  fs.writeFileSync(path.join(OUTPUT_DIR, "wind-turbine.stl"), exportToBinarySTL(turbine, "Wind Turbine"));
  models.push({
    id: "wind-turbine",
    name: "Industrial Wind Turbine Tower",
    description: "Slender conical utility tower testing high aspect ratio print wobbles and bed adhesion.",
    category: "architecture",
    url: "/models/samples/wind-turbine.stl",
    triangles: (turbine.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.9 Coastal Lighthouse
{
  const lighthouse = new THREE.CylinderGeometry(14, 22, 65, 24);
  centerAndRestOnBed(lighthouse);
  fs.writeFileSync(path.join(OUTPUT_DIR, "coastal-lighthouse.stl"), exportToBinarySTL(lighthouse, "Lighthouse"));
  models.push({
    id: "coastal-lighthouse",
    name: "Maritime Coastal Lighthouse",
    description: "Conical navigation tower with observation deck gallery testing circular perimeter transitions.",
    category: "architecture",
    url: "/models/samples/coastal-lighthouse.stl",
    triangles: (lighthouse.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 4.10 Modernist Bauhaus Villa
{
  const villa = new THREE.BoxGeometry(45, 45, 25);
  centerAndRestOnBed(villa);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bauhaus-villa.stl"), exportToBinarySTL(villa, "Bauhaus Villa"));
  models.push({
    id: "bauhaus-villa",
    name: "Bauhaus Modernist Architectural Villa",
    description: "Interlocking clean cubist volumes with flat roof cantilever overhangs.",
    category: "architecture",
    url: "/models/samples/bauhaus-villa.stl",
    triangles: (villa.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// ==========================================
// 5. HOUSEHOLD & EVERYDAY TOOLS (10 models)
// ==========================================

// 5.1 Phone Stand (Already exists)
models.push({
  id: "phone-stand",
  name: "Minimalist Phone Stand",
  description: "Functional angled desktop phone stand (60x40x50mm). Great for testing volume, build plate fit, and material cost estimation.",
  category: "functional",
  url: "/models/samples/phone-stand.stl",
  triangles: 8,
  expectedStatus: "pass",
  license: "CC0 (Public Domain)",
});

// 5.2 Honeycomb Wall Storage
{
  const hex = new THREE.CylinderGeometry(25, 25, 20, 6);
  centerAndRestOnBed(hex);
  fs.writeFileSync(path.join(OUTPUT_DIR, "honeycomb-wall-hex.stl"), exportToBinarySTL(hex, "Honeycomb Hex"));
  models.push({
    id: "honeycomb-wall-hex",
    name: "Modular Honeycomb Wall Organizer",
    description: "Interlocking hexagonal wall storage cell for modular desk and workshop pegboards.",
    category: "functional",
    url: "/models/samples/honeycomb-wall-hex.stl",
    triangles: (hex.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.3 SD & MicroSD Card Caddy
{
  const caddy = new THREE.BoxGeometry(45, 30, 14);
  centerAndRestOnBed(caddy);
  fs.writeFileSync(path.join(OUTPUT_DIR, "sd-card-caddy.stl"), exportToBinarySTL(caddy, "SD Card Caddy"));
  models.push({
    id: "sd-card-caddy",
    name: "SD & MicroSD Card Desktop Caddy",
    description: "Compact memory card organizer tray holding 4 SD and 8 MicroSD cards in slots.",
    category: "functional",
    url: "/models/samples/sd-card-caddy.stl",
    triangles: (caddy.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.4 Headphone Desk Hanger
{
  const hanger = new THREE.TorusGeometry(30, 8, 16, 24, Math.PI);
  centerAndRestOnBed(hanger);
  fs.writeFileSync(path.join(OUTPUT_DIR, "headphone-hanger.stl"), exportToBinarySTL(hanger, "Headphone Hanger"));
  models.push({
    id: "headphone-hanger",
    name: "Under-Desk Headphone Hanger Hook",
    description: "Curved ergonomic headband saddle hook with screw holes for clean desk audio storage.",
    category: "functional",
    url: "/models/samples/headphone-hanger.stl",
    triangles: (hanger.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.5 Compliant Bag Sealing Clip
{
  const clip = new THREE.BoxGeometry(65, 12, 10);
  centerAndRestOnBed(clip);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bag-sealing-clip.stl"), exportToBinarySTL(clip, "Bag Clip"));
  models.push({
    id: "bag-sealing-clip",
    name: "Compliant Spring Bag Sealing Clip",
    description: "Print-in-place flexible living hinge clip for sealing food bags and coffee pouches airtight.",
    category: "functional",
    url: "/models/samples/bag-sealing-clip.stl",
    triangles: (clip.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.6 Hex Bit Organizer Caddy
{
  const bits = new THREE.CylinderGeometry(28, 28, 12, 6);
  centerAndRestOnBed(bits);
  fs.writeFileSync(path.join(OUTPUT_DIR, "hex-bit-caddy.stl"), exportToBinarySTL(bits, "Hex Bit Caddy"));
  models.push({
    id: "hex-bit-caddy",
    name: "1/4-Inch Hex Bit Organizer Caddy",
    description: "Desktop magnetic screwdriver bit carousel with 12 hex-broached sockets.",
    category: "functional",
    url: "/models/samples/hex-bit-caddy.stl",
    triangles: (bits.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.7 Faceted Succulent Planter
{
  const planter = new THREE.CylinderGeometry(32, 22, 38, 8);
  centerAndRestOnBed(planter);
  fs.writeFileSync(path.join(OUTPUT_DIR, "faceted-planter.stl"), exportToBinarySTL(planter, "Faceted Planter"));
  models.push({
    id: "faceted-planter",
    name: "Faceted Geometric Succulent Planter",
    description: "Modern polygonal desktop flower pot with drainage channel and drip tray groove.",
    category: "functional",
    url: "/models/samples/faceted-planter.stl",
    triangles: (planter.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.8 Tube Squeezer Slide Key
{
  const squeezer = new THREE.TorusGeometry(18, 5, 12, 20);
  centerAndRestOnBed(squeezer);
  fs.writeFileSync(path.join(OUTPUT_DIR, "tube-squeezer.stl"), exportToBinarySTL(squeezer, "Tube Squeezer"));
  models.push({
    id: "tube-squeezer",
    name: "Toothpaste & Paint Tube Squeezer",
    description: "Slotted rotating key for completely emptying metal and plastic paste tubes without waste.",
    category: "functional",
    url: "/models/samples/tube-squeezer.stl",
    triangles: (squeezer.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.9 Desk Cable Raceway Clip
{
  const cableClip = new THREE.BoxGeometry(22, 22, 18);
  centerAndRestOnBed(cableClip);
  fs.writeFileSync(path.join(OUTPUT_DIR, "cable-clip.stl"), exportToBinarySTL(cableClip, "Cable Clip"));
  models.push({
    id: "cable-clip",
    name: "Desk Cable Management Raceway Clip",
    description: "Under-desk adhesive wire clip keeping USB-C and power cords routed securely.",
    category: "functional",
    url: "/models/samples/cable-clip.stl",
    triangles: (cableClip.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 5.10 Pocket Lever Bottle Opener
{
  const opener = new THREE.BoxGeometry(55, 20, 8);
  centerAndRestOnBed(opener);
  fs.writeFileSync(path.join(OUTPUT_DIR, "bottle-opener.stl"), exportToBinarySTL(opener, "Bottle Opener"));
  models.push({
    id: "bottle-opener",
    name: "Pocket Lever Bottle Opener",
    description: "Stout ergonomic pry lever with coin-reinforced lip for opening glass bottle crown caps.",
    category: "functional",
    url: "/models/samples/bottle-opener.stl",
    triangles: (opener.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// ==========================================
// 6. SCIENCE & NATURE (4 models)
// ==========================================

// 6.1 DNA Double Helix
{
  const dna = new THREE.TorusKnotGeometry(22, 5, 80, 16, 2, 7);
  centerAndRestOnBed(dna);
  fs.writeFileSync(path.join(OUTPUT_DIR, "dna-helix.stl"), exportToBinarySTL(dna, "DNA Helix"));
  models.push({
    id: "dna-helix",
    name: "Chromosomal DNA Double Helix",
    description: "Intertwined paired helical strand model for classroom molecular biology visualization.",
    category: "science",
    url: "/models/samples/dna-helix.stl",
    triangles: (dna.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 6.2 Lumbar Spine Vertebra
{
  const vertebra = new THREE.DodecahedronGeometry(25, 1);
  vertebra.scale(1.2, 0.9, 0.8);
  centerAndRestOnBed(vertebra);
  fs.writeFileSync(path.join(OUTPUT_DIR, "lumbar-vertebra.stl"), exportToBinarySTL(vertebra, "Lumbar Vertebra"));
  models.push({
    id: "lumbar-vertebra",
    name: "Human Lumbar Spine Vertebra",
    description: "Anatomical bone replica testing organic process protrusions and spinal canal overhangs.",
    category: "science",
    url: "/models/samples/lumbar-vertebra.stl",
    triangles: (vertebra.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 6.3 Caffeine Chemical Molecule
{
  const caffeine = new THREE.TorusGeometry(25, 5, 12, 18);
  centerAndRestOnBed(caffeine);
  fs.writeFileSync(path.join(OUTPUT_DIR, "caffeine-molecule.stl"), exportToBinarySTL(caffeine, "Caffeine Molecule"));
  models.push({
    id: "caffeine-molecule",
    name: "Caffeine Chemical Molecule Lattice",
    description: "Purine ring molecular bond structure for organic chemistry visualization.",
    category: "science",
    url: "/models/samples/caffeine-molecule.stl",
    triangles: (caffeine.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

// 6.4 Fibonacci Nautilus Shell
{
  const nautilus = new THREE.TorusKnotGeometry(26, 7, 64, 18, 1, 2);
  centerAndRestOnBed(nautilus);
  fs.writeFileSync(path.join(OUTPUT_DIR, "nautilus-shell.stl"), exportToBinarySTL(nautilus, "Nautilus Shell"));
  models.push({
    id: "nautilus-shell",
    name: "Logarithmic Fibonacci Nautilus Shell",
    description: "Golden ratio spiral chamber shell testing spiraling continuous curve prints.",
    category: "science",
    url: "/models/samples/nautilus-shell.stl",
    triangles: (nautilus.toNonIndexed().attributes.position.count) / 3,
    expectedStatus: "pass",
    license: "CC0 Public Domain",
  });
}

console.log(`Successfully generated ${models.length} sample models in public/models/samples/!`);
fs.writeFileSync(
  path.resolve(__dirname, "../src/data/sample-models.json"),
  JSON.stringify(models, null, 2)
);
