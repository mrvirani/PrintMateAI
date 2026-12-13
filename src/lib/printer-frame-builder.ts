import * as THREE from "three";
import type { BuildVolume } from "@/types/stl";

export interface PrinterFrameAssembly {
  frameGroup: THREE.Group;
  gantryGroup: THREE.Group; // Moves in Z
  toolheadGroup: THREE.Group; // Moves in X, Y on the gantry
  nozzleTip: THREE.Vector3;
  spoolGroup: THREE.Group;
  ptfeCurveMesh: THREE.Mesh | null;
  updateToolheadPosition: (x: number, y: number, z: number) => void;
  setFilamentColor: (colorHex: number) => void;
  dispose: () => void;
}

/**
 * Builds a realistic 3D printer chassis (frame, dual Z-towers, moving X-gantry,
 * extruder toolhead with brass nozzle, and top-mounted filament spool with PTFE tube)
 * tailored to the dimensions of the selected printer build volume.
 */
export function buildPrinterFrameAssembly(
  printer: BuildVolume,
  initialFilamentColor = 0xf97316 // Default Bambu Orange
): PrinterFrameAssembly {
  const frameGroup = new THREE.Group();
  frameGroup.name = "PrinterFrameAssembly";

  const bedX = printer.x || 256;
  const bedY = printer.y || 256;
  const maxZ = printer.z || 256;

  const halfX = bedX / 2;
  const halfY = bedY / 2;
  const towerHeight = maxZ + 60;
  const towerOuterX = halfX + 28;

  // Materials
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430, // Matte black anodized aluminum 2020 extrusion
    roughness: 0.45,
    metalness: 0.65,
  });

  const steelRodMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8, // Polished steel linear rod / leadscrew
    roughness: 0.2,
    metalness: 0.9,
  });

  const toolheadBodyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Toolhead dark composite shell
    roughness: 0.35,
    metalness: 0.4,
  });

  const brassNozzleMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, // Polished brass nozzle
    roughness: 0.25,
    metalness: 0.85,
  });

  const moltenGlowMat = new THREE.MeshBasicMaterial({
    color: initialFilamentColor,
  });

  const filamentMat = new THREE.MeshStandardMaterial({
    color: initialFilamentColor,
    roughness: 0.35,
    metalness: 0.15,
  });

  const spoolFlangeMat = new THREE.MeshStandardMaterial({
    color: 0x334155, // Dark smoke semi-transparent spool flange
    roughness: 0.3,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85,
  });

  const ptfeTubeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9, // Milky white translucent PTFE bowden tube
    roughness: 0.4,
    metalness: 0.05,
    transparent: true,
    opacity: 0.8,
  });

  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, // Cyan diagnostic LED trim
    roughness: 0.2,
    metalness: 0.5,
  });

  // 1. BASE CHASSIS (Bottom 2020 Rails & Feet)
  const baseRailGeo = new THREE.BoxGeometry(bedX + 70, 20, 20);
  const baseFrontRail = new THREE.Mesh(baseRailGeo, aluminumMat);
  baseFrontRail.position.set(0, -halfY - 20, -10);
  frameGroup.add(baseFrontRail);

  const baseRearRail = new THREE.Mesh(baseRailGeo, aluminumMat);
  baseRearRail.position.set(0, halfY + 20, -10);
  frameGroup.add(baseRearRail);

  const baseSideRailGeo = new THREE.BoxGeometry(20, bedY + 60, 20);
  const baseLeftRail = new THREE.Mesh(baseSideRailGeo, aluminumMat);
  baseLeftRail.position.set(-towerOuterX, 0, -10);
  frameGroup.add(baseLeftRail);

  const baseRightRail = new THREE.Mesh(baseSideRailGeo, aluminumMat);
  baseRightRail.position.set(towerOuterX, 0, -10);
  frameGroup.add(baseRightRail);

  // Rubber Dampener Feet
  const footGeo = new THREE.CylinderGeometry(12, 14, 8, 16);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });
  const footPositions = [
    [-towerOuterX, -halfY - 20],
    [towerOuterX, -halfY - 20],
    [-towerOuterX, halfY + 20],
    [towerOuterX, halfY + 20],
  ];
  for (const [fx, fy] of footPositions) {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, fy, -24);
    frameGroup.add(foot);
  }

  // 2. DUAL Z-AXIS UPRIGHT TOWERS
  const towerGeo = new THREE.BoxGeometry(20, 20, towerHeight);
  const leftTower = new THREE.Mesh(towerGeo, aluminumMat);
  leftTower.position.set(-towerOuterX, 0, towerHeight / 2 - 10);
  frameGroup.add(leftTower);

  const rightTower = new THREE.Mesh(towerGeo, aluminumMat);
  rightTower.position.set(towerOuterX, 0, towerHeight / 2 - 10);
  frameGroup.add(rightTower);

  // Polished Steel Dual Z-Leadscrews
  const leadScrewGeo = new THREE.CylinderGeometry(4, 4, towerHeight - 10, 16);
  const leftScrew = new THREE.Mesh(leadScrewGeo, steelRodMat);
  leftScrew.position.set(-towerOuterX + 16, 0, towerHeight / 2 - 10);
  frameGroup.add(leftScrew);

  const rightScrew = new THREE.Mesh(leadScrewGeo, steelRodMat);
  rightScrew.position.set(towerOuterX - 16, 0, towerHeight / 2 - 10);
  frameGroup.add(rightScrew);

  // Top Horizontal Crossbeam
  const topBeamGeo = new THREE.BoxGeometry(bedX + 70, 20, 20);
  const topBeam = new THREE.Mesh(topBeamGeo, aluminumMat);
  topBeam.position.set(0, 0, towerHeight - 10);
  frameGroup.add(topBeam);

  // 3. TOP-MOUNTED FILAMENT SPOOL
  const spoolGroup = new THREE.Group();
  spoolGroup.position.set(-halfX + 30, 0, towerHeight + 40);

  // Spool Core with wound filament
  const filamentCoilGeo = new THREE.CylinderGeometry(45, 45, 50, 32);
  const filamentCoil = new THREE.Mesh(filamentCoilGeo, filamentMat);
  filamentCoil.rotation.x = Math.PI / 2;
  spoolGroup.add(filamentCoil);

  // Spool Flanges (Transparent/dark outer rims)
  const flangeGeo = new THREE.CylinderGeometry(75, 75, 3, 32);
  const flange1 = new THREE.Mesh(flangeGeo, spoolFlangeMat);
  flange1.position.z = 26;
  flange1.rotation.x = Math.PI / 2;
  spoolGroup.add(flange1);

  const flange2 = new THREE.Mesh(flangeGeo, spoolFlangeMat);
  flange2.position.z = -26;
  flange2.rotation.x = Math.PI / 2;
  spoolGroup.add(flange2);

  // Spool Center Hub Hole
  const hubGeo = new THREE.CylinderGeometry(18, 18, 56, 24);
  const hub = new THREE.Mesh(hubGeo, footMat);
  hub.rotation.x = Math.PI / 2;
  spoolGroup.add(hub);

  // Spool Mount Arm
  const armGeo = new THREE.BoxGeometry(10, 10, 45);
  const mountArm = new THREE.Mesh(armGeo, aluminumMat);
  mountArm.position.set(0, 0, -28);
  spoolGroup.add(mountArm);

  frameGroup.add(spoolGroup);

  // 4. MOVING X-GANTRY (Moves along Z axis)
  const gantryGroup = new THREE.Group();
  gantryGroup.name = "XGantry";
  gantryGroup.position.set(0, 0, 50); // Initial Z height

  // Horizontal X-Beam Rails
  const xRailGeo = new THREE.BoxGeometry(bedX + 50, 18, 18);
  const xRail = new THREE.Mesh(xRailGeo, aluminumMat);
  xRail.position.set(0, 0, 0);
  gantryGroup.add(xRail);

  // Linear Stainless Steel Guide Rod on X-Gantry
  const xRodGeo = new THREE.CylinderGeometry(3.5, 3.5, bedX + 46, 16);
  const xRod = new THREE.Mesh(xRodGeo, steelRodMat);
  xRod.rotation.z = Math.PI / 2;
  xRod.position.set(0, -12, 0);
  gantryGroup.add(xRod);

  // Dual Z Carriage Gliders on Left & Right
  const zGliderGeo = new THREE.BoxGeometry(26, 34, 38);
  const leftGlider = new THREE.Mesh(zGliderGeo, toolheadBodyMat);
  leftGlider.position.set(-towerOuterX + 16, 0, 0);
  gantryGroup.add(leftGlider);

  const rightGlider = new THREE.Mesh(zGliderGeo, toolheadBodyMat);
  rightGlider.position.set(towerOuterX - 16, 0, 0);
  gantryGroup.add(rightGlider);

  // 5. EXTRUDER TOOLHEAD CARRIAGE (Moves along X and Y on gantry)
  const toolheadGroup = new THREE.Group();
  toolheadGroup.name = "ToolheadCarriage";
  toolheadGroup.position.set(0, 0, 0);

  // Main Toolhead Block
  const blockGeo = new THREE.BoxGeometry(38, 38, 36);
  const toolheadBlock = new THREE.Mesh(blockGeo, toolheadBodyMat);
  toolheadBlock.position.set(0, 0, 18);
  toolheadGroup.add(toolheadBlock);

  // Circular Cooling Fan Duct
  const fanShroudGeo = new THREE.CylinderGeometry(14, 14, 4, 24);
  const fanShroud = new THREE.Mesh(fanShroudGeo, accentTrimMat);
  fanShroud.rotation.x = Math.PI / 2;
  fanShroud.position.set(0, -20, 18);
  toolheadGroup.add(fanShroud);

  // Aluminum Heatsink Cooling Fins
  const heatsinkGeo = new THREE.CylinderGeometry(8, 8, 16, 16);
  const heatsink = new THREE.Mesh(heatsinkGeo, steelRodMat);
  heatsink.position.set(0, 0, 4);
  toolheadGroup.add(heatsink);

  // Heated Hotend Heater Block
  const heaterBlockGeo = new THREE.BoxGeometry(14, 14, 8);
  const heaterBlock = new THREE.Mesh(heaterBlockGeo, aluminumMat);
  heaterBlock.position.set(0, 0, -6);
  toolheadGroup.add(heaterBlock);

  // Brass Conical Nozzle
  const nozzleGeo = new THREE.ConeGeometry(5, 7, 16);
  const nozzle = new THREE.Mesh(nozzleGeo, brassNozzleMat);
  nozzle.rotation.x = Math.PI; // Point downwards
  nozzle.position.set(0, 0, -13.5);
  toolheadGroup.add(nozzle);

  // Molten Deposition Filament Bead / Glow Spot (Where hot filament touches the print)
  const beadGeo = new THREE.SphereGeometry(1.6, 12, 12);
  const moltenBead = new THREE.Mesh(beadGeo, moltenGlowMat);
  moltenBead.position.set(0, 0, -17);
  toolheadGroup.add(moltenBead);

  // Micro Point Light emitting filament glow onto the active layer
  const nozzleLight = new THREE.PointLight(initialFilamentColor, 1.2, 35);
  nozzleLight.position.set(0, 0, -15);
  toolheadGroup.add(nozzleLight);

  gantryGroup.add(toolheadGroup);
  frameGroup.add(gantryGroup);

  // 6. CURVED PTFE BOWDEN TUBE (Connects Spool to Toolhead)
  let ptfeMesh: THREE.Mesh | null = null;
  const updatePtfeTube = () => {
    if (ptfeMesh) {
      frameGroup.remove(ptfeMesh);
      ptfeMesh.geometry.dispose();
      ptfeMesh = null;
    }

    const startPt = new THREE.Vector3(-halfX + 30, 0, towerHeight + 15);
    const midPt1 = new THREE.Vector3(
      (-halfX + 30 + toolheadGroup.position.x) / 2 - 20,
      toolheadGroup.position.y - 20,
      towerHeight - 10
    );
    const midPt2 = new THREE.Vector3(
      toolheadGroup.position.x,
      toolheadGroup.position.y - 10,
      gantryGroup.position.z + 65
    );
    const endPt = new THREE.Vector3(
      toolheadGroup.position.x,
      toolheadGroup.position.y,
      gantryGroup.position.z + 36
    );

    const curve = new THREE.CatmullRomCurve3([startPt, midPt1, midPt2, endPt]);
    const tubeGeo = new THREE.TubeGeometry(curve, 20, 2.2, 8, false);
    ptfeMesh = new THREE.Mesh(tubeGeo, ptfeTubeMat);
    frameGroup.add(ptfeMesh);
  };
  updatePtfeTube();

  // Position updater
  const updateToolheadPosition = (x: number, y: number, z: number) => {
    toolheadGroup.position.x = x;
    toolheadGroup.position.y = y;
    gantryGroup.position.z = Math.max(18, z + 17); // Nozzle tip touches z

    // Subtle spool rotation as filament feeds
    filamentCoil.rotation.y += 0.05;
  };

  const setFilamentColor = (colorHex: number) => {
    filamentMat.color.setHex(colorHex);
    moltenGlowMat.color.setHex(colorHex);
    nozzleLight.color.setHex(colorHex);
  };

  const dispose = () => {
    aluminumMat.dispose();
    steelRodMat.dispose();
    toolheadBodyMat.dispose();
    brassNozzleMat.dispose();
    moltenGlowMat.dispose();
    filamentMat.dispose();
    spoolFlangeMat.dispose();
    ptfeTubeMat.dispose();
    accentTrimMat.dispose();
    footMat.dispose();
    if (ptfeMesh) {
      ptfeMesh.geometry.dispose();
    }
  };

  return {
    frameGroup,
    gantryGroup,
    toolheadGroup,
    nozzleTip: new THREE.Vector3(0, 0, -17),
    spoolGroup,
    ptfeCurveMesh: ptfeMesh,
    updateToolheadPosition,
    setFilamentColor,
    dispose,
  };
}

