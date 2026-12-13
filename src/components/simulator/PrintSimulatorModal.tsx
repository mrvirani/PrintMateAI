"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ParsedModel, BuildVolume, MaterialProfile, ModelPart } from "@/types/stl";
import { buildPrinterFrameAssembly, PrinterFrameAssembly } from "@/lib/printer-frame-builder";
import { ToolheadPathPlanner } from "@/lib/toolhead-path-planner";
import { formatCount } from "@/lib/geometry-utils";
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Layers,
  Thermometer,
  Gauge,
  Clock,
  Sparkles,
  Maximize2,
  Minimize2,
  X,
  Eye,
  Camera,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Globe,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Box,
} from "lucide-react";
import { TactileSlider } from "@/components/ui/TactileSlider";

export interface PrintSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: ParsedModel | null;
  printer: BuildVolume;
  material: MaterialProfile;
  includeBrim?: boolean;
  includeSupports?: boolean;
  parts?: ModelPart[];
  activePartId?: string | null;
  onSelectPartId?: (partId: string | null) => void;
  isLoading?: boolean;
}

const FILAMENT_PALETTE = [
  { name: "Bambu Orange", hex: 0xf97316, css: "#f97316" },
  { name: "Signal White", hex: 0xf1f5f9, css: "#f1f5f9" },
  { name: "Slate Grey", hex: 0x64748b, css: "#64748b" },
  { name: "Neon Cyan", hex: 0x06b6d4, css: "#06b6d4" },
  { name: "Silk Gold", hex: 0xeab308, css: "#eab308" },
  { name: "Terracotta Clay", hex: 0xc2410c, css: "#c2410c" },
  { name: "Matte Black", hex: 0x18181b, css: "#18181b" },
];

export function PrintSimulatorModal({
  isOpen,
  onClose,
  model,
  printer,
  material,
  includeBrim = true,
  includeSupports = true,
  parts = [],
  activePartId = null,
  onSelectPartId,
  isLoading = false,
}: PrintSimulatorModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Fullscreen & HUD Layout State
  const modalRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTelemetryCollapsed, setIsTelemetryCollapsed] = useState(false);

  // Multi-Part Assembly Dropdown State
  const [isPartDropdownOpen, setIsPartDropdownOpen] = useState(false);
  const partDropdownRef = useRef<HTMLDivElement>(null);

  // Playback & Simulation State (Default: paused at Layer 1 waiting for user to click Start)
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(10); // Default 10x speed
  const [currentLayer, setCurrentLayer] = useState<number>(1);
  const [filamentColor, setFilamentColor] = useState(FILAMENT_PALETTE[0]);
  const [cameraView, setCameraView] = useState<"iso" | "nozzle" | "front" | "top">("iso");

  // Orbit Controls Modes: "turntable" (fixed elevation 360° circle orbit, spool always above) vs "free" (full 3D tilt)
  const [orbitMode, setOrbitMode] = useState<"turntable" | "free">("turntable");
  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  // Three.js & Path Planner References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const printerAssemblyRef = useRef<PrinterFrameAssembly | null>(null);
  const modelMeshRef = useRef<THREE.Mesh | null>(null);
  const liveExtrusionMeshRef = useRef<THREE.Mesh | null>(null);
  const liveExtrusionMeshBRef = useRef<THREE.Mesh | null>(null);
  const clipPlaneRef = useRef<THREE.Plane | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const pathPlannerRef = useRef<ToolheadPathPlanner | null>(null);

  // Synchronization refs for 60fps animate loop without stale closures
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const currentLayerRef = useRef(currentLayer);
  currentLayerRef.current = currentLayer;
  const speedMultiplierRef = useRef(speedMultiplier);
  speedMultiplierRef.current = speedMultiplier;
  const seekLayerRef = useRef<number | null>(null);

  // Dimensions & Layer Counts
  const layerHeightMm = 0.2;
  const heightZ = model?.dimensionsMm.z || 50;
  const totalLayers = Math.max(1, Math.ceil(heightZ / layerHeightMm));
  const progressPercent = Math.min(100, Math.round((currentLayer / totalLayers) * 100));

  // Reset simulation state to clean start when modal opens
  useEffect(() => {
    if (isOpen) {
      seekLayerRef.current = 1;
      setCurrentLayer(1);
      setIsPlaying(false);
      if (clipPlaneRef.current) {
        clipPlaneRef.current.constant = 0; // Clean bed, ready to start depositing layer 1
      }
      if (liveExtrusionMeshRef.current) {
        liveExtrusionMeshRef.current.geometry.setDrawRange(0, 0);
      }
      if (liveExtrusionMeshBRef.current) {
        liveExtrusionMeshBRef.current.geometry.setDrawRange(0, 0);
      }
    }
  }, [isOpen]);

  // Initialize toolhead path planner for the loaded geometry
  useEffect(() => {
    if (model?.geometry) {
      pathPlannerRef.current = new ToolheadPathPlanner(model.geometry, layerHeightMm);
    }
  }, [model?.geometry, layerHeightMm]);

  // Fullscreen Handler
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      modalRef.current?.requestFullscreen().catch(() => {
        setIsFullscreen(true);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          setIsFullscreen(false);
        });
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Close parts dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (partDropdownRef.current && !partDropdownRef.current.contains(e.target as Node)) {
        setIsPartDropdownOpen(false);
      }
    };
    if (isPartDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isPartDropdownOpen]);

  // Switch camera view
  const setPresetView = useCallback((view: "iso" | "nozzle" | "front" | "top") => {
    setCameraView(view);
    if (!cameraRef.current || !controlsRef.current) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    const bedZ = (printer.z || 256) / 2;

    switch (view) {
      case "nozzle": {
        // Focus tightly on the toolhead nozzle tip
        camera.up.set(0, 0, 1);
        const currentZ = currentLayer * layerHeightMm;
        controls.target.set(0, 0, currentZ);
        camera.position.set(0, -65, currentZ + 45);
        setOrbitMode("free");
        break;
      }
      case "top":
        camera.up.set(0, 1, 0); // Avoid gimbal lock looking straight down
        controls.target.set(0, 0, 0);
        camera.position.set(0, -0.01, 340);
        setOrbitMode("free");
        break;
      case "front":
        camera.up.set(0, 0, 1);
        controls.target.set(0, 0, bedZ * 0.4);
        camera.position.set(0, -320, bedZ * 0.4);
        break;
      case "iso":
      default:
        camera.up.set(0, 0, 1);
        controls.target.set(0, 0, bedZ * 0.3);
        camera.position.set(220, -220, 200);
        setOrbitMode("turntable");
        break;
    }
    controls.update();
  }, [currentLayer, layerHeightMm, printer.z]);

  // Dynamically update OrbitControls constraints when toggling between Turntable and Free Orbit
  useEffect(() => {
    if (!controlsRef.current || !cameraRef.current) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;

    if (orbitMode === "turntable") {
      camera.up.set(0, 0, 1);
      const turntableAngle = Math.PI / 2.65; // ~68° optimal isometric elevation
      controls.minPolarAngle = turntableAngle;
      controls.maxPolarAngle = turntableAngle;

      // Smoothly re-align vertical pitch while preserving user's current horizontal azimuth angle
      const target = controls.target;
      const offset = new THREE.Vector3().subVectors(camera.position, target);
      const distance = Math.max(260, offset.length());
      const azimuth = Math.atan2(offset.y, offset.x);
      const rHorizontal = distance * Math.sin(turntableAngle);
      const zOffset = distance * Math.cos(turntableAngle);

      camera.position.set(
        target.x + rHorizontal * Math.cos(azimuth),
        target.y + rHorizontal * Math.sin(azimuth),
        target.z + zOffset
      );
    } else {
      // Free Orbit: user can freely pitch and tilt anywhere above the bed
      controls.minPolarAngle = 0.08;
      controls.maxPolarAngle = Math.PI / 2 - 0.02;
    }
    controls.update();
  }, [orbitMode]);

  // Dynamically update Auto-Rotate state
  useEffect(() => {
    if (!controlsRef.current) return;
    controlsRef.current.autoRotate = autoRotate;
    controlsRef.current.autoRotateSpeed = 2.0;
  }, [autoRotate]);

  // Initialize Three.js Scene with Printer Frame & Model
  useEffect(() => {
    if (!isOpen || !containerRef.current || !model?.geometry) return;
    const container = containerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // 1. Scene & Background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17); // Dark studio workshop aesthetic
    sceneRef.current = scene;

    // 2. Camera: Z-up orientation standard for 3D printing
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 3000);
    camera.up.set(0, 0, 1);
    camera.position.set(220, -220, 200);
    cameraRef.current = camera;

    // 3. Renderer with Local Clipping enabled and drawing buffer preserved for snapshots
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Orbit Controls with Smooth Zoom-to-Cursor
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, (printer.z || 256) * 0.25);

    const turntableAngle = Math.PI / 2.65;
    controls.minPolarAngle = orbitMode === "turntable" ? turntableAngle : 0.08;
    controls.maxPolarAngle = orbitMode === "turntable" ? turntableAngle : Math.PI / 2 - 0.02;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 2.0;
    controls.enableZoom = false; // Disable default center-only zoom in favor of zoom-to-cursor
    controls.update();
    controlsRef.current = controls;

    // Zoom-To-Cursor Handler for Simulator
    const onCanvasWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current || !controlsRef.current) return;
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;

      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cam);

      let cursorPoint: THREE.Vector3 | null = null;
      if (modelMeshRef.current) {
        const hits = raycaster.intersectObject(modelMeshRef.current);
        if (hits.length > 0) cursorPoint = hits[0].point;
      }

      if (!cursorPoint) {
        const viewDir = new THREE.Vector3();
        cam.getWorldDirection(viewDir);
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(viewDir.negate(), ctrl.target);
        cursorPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, cursorPoint);
      }

      if (!cursorPoint) return;

      const delta = Math.max(-100, Math.min(100, e.deltaY));
      const factor = Math.exp(delta * 0.0018);

      const currentDist = cam.position.distanceTo(ctrl.target);
      if (factor < 1 && currentDist < 10) return;
      if (factor > 1 && currentDist > 2500) return;

      const moveCam = new THREE.Vector3().subVectors(cursorPoint, cam.position).multiplyScalar(1 - factor);
      const moveTarget = new THREE.Vector3().subVectors(cursorPoint, ctrl.target).multiplyScalar(1 - factor);

      cam.position.add(moveCam);
      ctrl.target.add(moveTarget);
      ctrl.update();
    };

    renderer.domElement.addEventListener("wheel", onCanvasWheel, { passive: false });

    // 5. Studio Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(150, -180, 280);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.4); // Subtle cyan fill light
    dirLight2.position.set(-150, 180, 200);
    scene.add(dirLight2);

    // 6. Textured Heated Print Bed (PEI Spring Steel Sheet)
    const bedX = printer.x || 256;
    const bedY = printer.y || 256;
    const peiBedMat = new THREE.MeshStandardMaterial({
      color: 0x181c24, // Textured black PEI powder coat
      roughness: 0.6,
      metalness: 0.4,
    });
    const peiBedGeo = new THREE.BoxGeometry(bedX, bedY, 3);
    const peiBed = new THREE.Mesh(peiBedGeo, peiBedMat);
    peiBed.position.set(0, 0, -1.5);
    peiBed.receiveShadow = true;
    scene.add(peiBed);

    // Bed Grid Markings
    const grid = new THREE.GridHelper(Math.max(bedX, bedY), 20, 0xf97316, 0x334155);
    grid.rotation.x = Math.PI / 2;
    grid.position.set(0, 0, 0.05);
    scene.add(grid);

    // 7. Assemble 3D Printer Chassis (Frame, Dual Towers, X-Gantry, Toolhead, Spool)
    const printerAssembly = buildPrinterFrameAssembly(printer, filamentColor.hex);
    scene.add(printerAssembly.frameGroup);
    printerAssemblyRef.current = printerAssembly;

    // 8. Clipping Plane (Reveals completed solid layers underneath active layer)
    const initialSolidZ = Math.max(0, (currentLayer - 1) * layerHeightMm);
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), initialSolidZ);
    clipPlaneRef.current = clipPlane;

    // 9. Deposit Material Model Mesh (Base solid layers)
    const printMaterial = new THREE.MeshStandardMaterial({
      color: filamentColor.hex,
      roughness: 0.35,
      metalness: 0.15,
      clippingPlanes: [clipPlane],
      clipShadows: true,
    });
    const modelMesh = new THREE.Mesh(model.geometry, printMaterial);
    modelMesh.castShadow = true;
    modelMesh.receiveShadow = true;
    scene.add(modelMesh);
    modelMeshRef.current = modelMesh;

    // 9b. Live Extruded Filament Mesh - Ping-Pong Dual Buffers (A & B)
    // Ensures a completed layer remains 100% visible while the new layer starts extruding on top of it.
    // Full 3D volumetric extrusion (Top face + outer vertical flanks) guarantees ZERO vertical gap to previous layer!
    const MAX_LIVE_SEGMENTS = 600;

    const livePositionsA = new Float32Array(MAX_LIVE_SEGMENTS * 18 * 3);
    const liveNormalsA = new Float32Array(MAX_LIVE_SEGMENTS * 18 * 3);
    for (let n = 0; n < liveNormalsA.length; n += 3) {
      liveNormalsA[n] = 0;
      liveNormalsA[n + 1] = 0;
      liveNormalsA[n + 2] = 1;
    }
    const liveGeoA = new THREE.BufferGeometry();
    liveGeoA.setAttribute("position", new THREE.BufferAttribute(livePositionsA, 3));
    liveGeoA.setAttribute("normal", new THREE.BufferAttribute(liveNormalsA, 3));
    liveGeoA.setDrawRange(0, 0);

    const livePositionsB = new Float32Array(MAX_LIVE_SEGMENTS * 18 * 3);
    const liveNormalsB = new Float32Array(MAX_LIVE_SEGMENTS * 18 * 3);
    for (let n = 0; n < liveNormalsB.length; n += 3) {
      liveNormalsB[n] = 0;
      liveNormalsB[n + 1] = 0;
      liveNormalsB[n + 2] = 1;
    }
    const liveGeoB = new THREE.BufferGeometry();
    liveGeoB.setAttribute("position", new THREE.BufferAttribute(livePositionsB, 3));
    liveGeoB.setAttribute("normal", new THREE.BufferAttribute(liveNormalsB, 3));
    liveGeoB.setDrawRange(0, 0);

    const liveMaterial = new THREE.MeshStandardMaterial({
      color: filamentColor.hex,
      roughness: 0.22, // Fresh glossy molten filament sheen
      metalness: 0.15,
      side: THREE.DoubleSide,
    });

    const liveMeshA = new THREE.Mesh(liveGeoA, liveMaterial);
    liveMeshA.castShadow = true;
    liveMeshA.receiveShadow = true;
    scene.add(liveMeshA);
    liveExtrusionMeshRef.current = liveMeshA;

    const liveMeshB = new THREE.Mesh(liveGeoB, liveMaterial);
    liveMeshB.castShadow = true;
    liveMeshB.receiveShadow = true;
    scene.add(liveMeshB);
    liveExtrusionMeshBRef.current = liveMeshB;

    // 10. Kinematic Motion Render Loop (Synchronized Toolhead & Real-Time Deposition)
    let running = true;
    let pathWaypointIndex = 0;
    let activeBuffer = 0; // 0 = A is active (B holds completed previous layer); 1 = B is active (A holds completed previous layer)
    let liveSegmentsCountA = 0;
    let liveSegmentsCountB = 0;
    let lastExtrudedPoint: { x: number; y: number } | null = null;
    let currentActiveLayer = currentLayerRef.current;
    let toolheadCurrentX = 0;
    let toolheadCurrentY = 0;
    let toolheadCurrentZ = 15;

    const animate = () => {
      if (!running) return;
      animFrameRef.current = requestAnimationFrame(animate);

      controls.update();

      const playing = isPlayingRef.current;
      const layer = currentLayerRef.current;
      const bedX = printer.x || 256;
      const bedY = printer.y || 256;
      const maxZ = printer.z || 256;

      // Handle manual layer seek from slider scrubbing or reset
      if (seekLayerRef.current !== null) {
        const target = seekLayerRef.current;
        seekLayerRef.current = null;
        currentActiveLayer = target;
        currentLayerRef.current = target;
        pathWaypointIndex = 0;
        liveSegmentsCountA = 0;
        liveSegmentsCountB = 0;
        lastExtrudedPoint = null;
        liveGeoA.setDrawRange(0, 0);
        liveGeoB.setDrawRange(0, 0);
        activeBuffer = 0;
        if (clipPlaneRef.current) {
          clipPlaneRef.current.constant = Math.max(0, (target - 1) * layerHeightMm);
        }
      }

      if (printerAssemblyRef.current) {
        if (playing && layer < totalLayers && pathPlannerRef.current) {
          // Model-driven motion: toolhead traces actual perimeter and infill of the layer!
          const layerPath = pathPlannerRef.current.getLayerPath(layer);
          const waypoints = layerPath.waypoints;

          if (waypoints.length > 0) {
            // Speed factor: number of waypoints traversed per frame
            const speed = speedMultiplierRef.current;
            const advanceSteps = Math.max(1, Math.round(speed / 3));

            for (let step = 0; step < advanceSteps; step++) {
              if (pathWaypointIndex >= waypoints.length) {
                // LAYER FINISHED!
                // 1. Finalize the active buffer so it stays completely rendered at its full vertex count
                if (activeBuffer === 0) {
                  liveGeoA.attributes.position.needsUpdate = true;
                  liveGeoA.attributes.normal.needsUpdate = true;
                  liveGeoA.setDrawRange(0, liveSegmentsCountA * 18);
                } else {
                  liveGeoB.attributes.position.needsUpdate = true;
                  liveGeoB.attributes.normal.needsUpdate = true;
                  liveGeoB.setDrawRange(0, liveSegmentsCountB * 18);
                }

                // 2. Solidify this layer into the base model clipping plane
                if (clipPlaneRef.current) {
                  clipPlaneRef.current.constant = layer * layerHeightMm;
                }

                // 3. Flip active buffer: the current buffer REMAINS 100% visible on screen!
                // The alternate buffer is reset to receive the new layer
                activeBuffer = 1 - activeBuffer;
                if (activeBuffer === 0) {
                  liveSegmentsCountA = 0;
                  liveGeoA.setDrawRange(0, 0);
                } else {
                  liveSegmentsCountB = 0;
                  liveGeoB.setDrawRange(0, 0);
                }
                lastExtrudedPoint = null;

                if (layer >= totalLayers) {
                  setIsPlaying(false);
                  if (clipPlaneRef.current) {
                    clipPlaneRef.current.constant = totalLayers * layerHeightMm;
                  }
                  break;
                } else {
                  pathWaypointIndex = 0;
                  const next = layer + 1;
                  currentActiveLayer = next;
                  currentLayerRef.current = next;
                  setCurrentLayer(next);
                  break;
                }
              }

              const wp = waypoints[pathWaypointIndex];
              toolheadCurrentX = wp.x;
              toolheadCurrentY = wp.y;
              toolheadCurrentZ = layer * layerHeightMm;

              // If extruding, deposit a visible filament 3D bead from previous point to wp
              if (wp.isExtruding && lastExtrudedPoint) {
                const p0 = lastExtrudedPoint;
                const p1 = wp;
                const dx = p1.x - p0.x;
                const dy = p1.y - p0.y;
                const dist = Math.hypot(dx, dy);

                const count = activeBuffer === 0 ? liveSegmentsCountA : liveSegmentsCountB;

                // Deposit visible 3D bead if moved sufficiently and within buffer limit
                if (dist > 0.08 && dist < 12.0 && count < MAX_LIVE_SEGMENTS) {
                  const beadWidth = 0.9;
                  const hw = beadWidth / 2;
                  const nx = (-dy / dist) * hw;
                  const ny = (dx / dist) * hw;
                  const unx = -dy / dist;
                  const uny = dx / dist;

                  const zTop = toolheadCurrentZ;
                  // Drop vertical flank down slightly past cut plane (0.04mm) to seamlessly merge with solid model underneath (ZERO gap!)
                  const zBot = Math.max(0, zTop - layerHeightMm - 0.04);

                  const x0L = p0.x + nx, y0L = p0.y + ny;
                  const x0R = p0.x - nx, y0R = p0.y - ny;
                  const x1L = p1.x + nx, y1L = p1.y + ny;
                  const x1R = p1.x - nx, y1R = p1.y - ny;

                  const curPositions = activeBuffer === 0 ? livePositionsA : livePositionsB;
                  const curNormals = activeBuffer === 0 ? liveNormalsA : liveNormalsB;

                  const offset = count * 54; // 18 vertices * 3 coords

                  // 1. Top Face (Horizontal cap under nozzle: 2 triangles)
                  // Tri 1: T0L, T0R, T1L
                  curPositions[offset] = x0L;
                  curPositions[offset + 1] = y0L;
                  curPositions[offset + 2] = zTop;

                  curPositions[offset + 3] = x0R;
                  curPositions[offset + 4] = y0R;
                  curPositions[offset + 5] = zTop;

                  curPositions[offset + 6] = x1L;
                  curPositions[offset + 7] = y1L;
                  curPositions[offset + 8] = zTop;

                  // Tri 2: T0R, T1R, T1L
                  curPositions[offset + 9] = x0R;
                  curPositions[offset + 10] = y0R;
                  curPositions[offset + 11] = zTop;

                  curPositions[offset + 12] = x1R;
                  curPositions[offset + 13] = y1R;
                  curPositions[offset + 14] = zTop;

                  curPositions[offset + 15] = x1L;
                  curPositions[offset + 16] = y1L;
                  curPositions[offset + 17] = zTop;

                  // 2. Left Flank (Vertical outer wall on +n side down to zBot: 2 triangles)
                  // Tri 3: T0L, T1L, B0L
                  curPositions[offset + 18] = x0L;
                  curPositions[offset + 19] = y0L;
                  curPositions[offset + 20] = zTop;

                  curPositions[offset + 21] = x1L;
                  curPositions[offset + 22] = y1L;
                  curPositions[offset + 23] = zTop;

                  curPositions[offset + 24] = x0L;
                  curPositions[offset + 25] = y0L;
                  curPositions[offset + 26] = zBot;

                  // Tri 4: T1L, B1L, B0L
                  curPositions[offset + 27] = x1L;
                  curPositions[offset + 28] = y1L;
                  curPositions[offset + 29] = zTop;

                  curPositions[offset + 30] = x1L;
                  curPositions[offset + 31] = y1L;
                  curPositions[offset + 32] = zBot;

                  curPositions[offset + 33] = x0L;
                  curPositions[offset + 34] = y0L;
                  curPositions[offset + 35] = zBot;

                  // 3. Right Flank (Vertical outer wall on -n side down to zBot: 2 triangles)
                  // Tri 5: T0R, B0R, T1R
                  curPositions[offset + 36] = x0R;
                  curPositions[offset + 37] = y0R;
                  curPositions[offset + 38] = zTop;

                  curPositions[offset + 39] = x0R;
                  curPositions[offset + 40] = y0R;
                  curPositions[offset + 41] = zBot;

                  curPositions[offset + 42] = x1R;
                  curPositions[offset + 43] = y1R;
                  curPositions[offset + 44] = zTop;

                  // Tri 6: T1R, B0R, B1R
                  curPositions[offset + 45] = x1R;
                  curPositions[offset + 46] = y1R;
                  curPositions[offset + 47] = zTop;

                  curPositions[offset + 48] = x0R;
                  curPositions[offset + 49] = y0R;
                  curPositions[offset + 50] = zBot;

                  curPositions[offset + 51] = x1R;
                  curPositions[offset + 52] = y1R;
                  curPositions[offset + 53] = zBot;

                  // Normals
                  for (let v = 0; v < 6; v++) {
                    curNormals[offset + v * 3] = 0;
                    curNormals[offset + v * 3 + 1] = 0;
                    curNormals[offset + v * 3 + 2] = 1;
                  }
                  for (let v = 6; v < 12; v++) {
                    curNormals[offset + v * 3] = unx;
                    curNormals[offset + v * 3 + 1] = uny;
                    curNormals[offset + v * 3 + 2] = 0;
                  }
                  for (let v = 12; v < 18; v++) {
                    curNormals[offset + v * 3] = -unx;
                    curNormals[offset + v * 3 + 1] = -uny;
                    curNormals[offset + v * 3 + 2] = 0;
                  }

                  if (activeBuffer === 0) liveSegmentsCountA++;
                  else liveSegmentsCountB++;
                }
              }

              lastExtrudedPoint = wp.isExtruding ? { x: wp.x, y: wp.y } : null;
              pathWaypointIndex++;
            }

            // Update active buffer draw range (the alternate buffer holding previous layer remains untouched)
            if (activeBuffer === 0) {
              liveGeoA.attributes.position.needsUpdate = true;
              liveGeoA.attributes.normal.needsUpdate = true;
              liveGeoA.setDrawRange(0, liveSegmentsCountA * 18);
            } else {
              liveGeoB.attributes.position.needsUpdate = true;
              liveGeoB.attributes.normal.needsUpdate = true;
              liveGeoB.setDrawRange(0, liveSegmentsCountB * 18);
            }

            // Update physical printer toolhead carriage position
            printerAssemblyRef.current.updateToolheadPosition(
              toolheadCurrentX,
              toolheadCurrentY,
              toolheadCurrentZ
            );
          }
        } else if (layer >= totalLayers) {
          // COMPLETED: Gracefully park toolhead at rear home position so user can admire the finished print
          const parkX = -bedX * 0.36;
          const parkY = bedY * 0.36;
          const parkZ = Math.min(maxZ - 15, totalLayers * layerHeightMm + 20);

          toolheadCurrentX += (parkX - toolheadCurrentX) * 0.08;
          toolheadCurrentY += (parkY - toolheadCurrentY) * 0.08;
          toolheadCurrentZ += (parkZ - toolheadCurrentZ) * 0.08;

          printerAssemblyRef.current.updateToolheadPosition(
            toolheadCurrentX,
            toolheadCurrentY,
            toolheadCurrentZ
          );
        } else {
          // PAUSED: Keep toolhead hovering at current position on the active layer
          printerAssemblyRef.current.updateToolheadPosition(
            toolheadCurrentX,
            toolheadCurrentY,
            Math.max(10, layer * layerHeightMm)
          );
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries[0]) return;
      const { width: w, height: h } = entries[0].contentRect;
      if (w > 0 && h > 0 && cameraRef.current && rendererRef.current) {
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Cleanup
    return () => {
      running = false;
      resizeObserver.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      controls.dispose();
      renderer.domElement.removeEventListener("wheel", onCanvasWheel);
      peiBedGeo.dispose();
      peiBedMat.dispose();
      printMaterial.dispose();
      liveGeoA.dispose();
      liveGeoB.dispose();
      liveMaterial.dispose();
      printerAssembly.dispose();
      try {
        renderer.forceContextLoss();
        renderer.dispose();
      } catch {
        // ignore
      }
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isOpen, model?.geometry, printer, layerHeightMm]);

  // Synchronize base solid model clipping plane with completed layers when not actively running
  useEffect(() => {
    if (!isPlayingRef.current && clipPlaneRef.current) {
      if (currentLayer >= totalLayers) {
        clipPlaneRef.current.constant = totalLayers * layerHeightMm;
      } else {
        clipPlaneRef.current.constant = Math.max(0, (currentLayer - 1) * layerHeightMm);
      }
    }
  }, [currentLayer, totalLayers, layerHeightMm]);

  // Update Filament Color
  const handleColorChange = (color: (typeof FILAMENT_PALETTE)[0]) => {
    setFilamentColor(color);
    if (printerAssemblyRef.current) {
      printerAssemblyRef.current.setFilamentColor(color.hex);
    }
    if (modelMeshRef.current) {
      (modelMeshRef.current.material as THREE.MeshStandardMaterial).color.setHex(color.hex);
    }
    if (liveExtrusionMeshRef.current) {
      (liveExtrusionMeshRef.current.material as THREE.MeshStandardMaterial).color.setHex(color.hex);
    }
    if (liveExtrusionMeshBRef.current) {
      (liveExtrusionMeshBRef.current.material as THREE.MeshStandardMaterial).color.setHex(color.hex);
    }
  };

  const handleRestart = () => {
    seekLayerRef.current = 1;
    setCurrentLayer(1);
    setIsPlaying(true);
    if (clipPlaneRef.current) {
      clipPlaneRef.current.constant = 0;
    }
    if (liveExtrusionMeshRef.current) {
      liveExtrusionMeshRef.current.geometry.setDrawRange(0, 0);
    }
    if (liveExtrusionMeshBRef.current) {
      liveExtrusionMeshBRef.current.geometry.setDrawRange(0, 0);
    }
  };

  // Snapshot capture of the kinematic simulator at current view angle
  const handleCaptureSnapshot = useCallback(() => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current || !model) return;
    try {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
      const dataUrl = rendererRef.current.domElement.toDataURL("image/png");
      const link = document.createElement("a");
      const safeName = model.name.replace(/\.(stl|3mf|obj)$/i, "");
      link.download = `${safeName}-simulator-layer${currentLayer}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: unknown) {
      console.error("Simulator snapshot error:", err);
    }
  }, [model, currentLayer]);

  if (!isOpen || !model) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${isFullscreen ? "p-0" : "p-3 sm:p-5"} bg-black/80 backdrop-blur-md animate-in fade-in duration-200`}>
      <div
        ref={modalRef}
        className={`relative w-full ${isFullscreen ? "w-screen h-screen rounded-none max-w-none border-none" : "max-w-6xl h-[92vh] rounded-2xl border border-[var(--border-subtle)]"
          } bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col select-none transition-all`}
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-500 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                  3D Printer Kinematic Simulator
                </h2>
                <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold uppercase shrink-0">
                  Physics Engine
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] font-mono truncate">
                {printer.name} · Layer {currentLayer}/{totalLayers} (Z = {(currentLayer * layerHeightMm).toFixed(2)} mm)
              </p>
            </div>
          </div>

          {/* Assembly Print Mode Switcher: All Parts vs Single Model */}
          {parts && parts.length > 1 && onSelectPartId && (
            <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-xs font-mono relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  onSelectPartId(null);
                  setIsPartDropdownOpen(false);
                }}
                className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-colors cursor-pointer ${activePartId === null || activePartId === undefined
                    ? "bg-[var(--accent-primary)] text-white font-semibold shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                  }`}
                title="Simulate 3D printing all parts arranged flat on the build plate"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Parts (Platter)</span>
                <span className="text-[10px] opacity-80 font-mono">({parts.length})</span>
              </button>

              <div className="relative" ref={partDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsPartDropdownOpen((prev) => !prev)}
                  className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-colors cursor-pointer ${activePartId !== null && activePartId !== undefined
                      ? "bg-[var(--accent-primary)] text-white font-semibold shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                    }`}
                  title="Simulate 3D printing an individual isolated component"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[120px] sm:max-w-[170px]">
                    {activePartId
                      ? parts.find((p) => p.id === activePartId)?.name || "Selected Part"
                      : "Single Part..."}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
                </button>

                {isPartDropdownOpen && (
                  <div className="absolute top-full right-0 mt-1.5 w-72 max-h-64 overflow-y-auto rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-1 z-50 custom-scrollbar animate-in fade-in zoom-in-95">
                    <div className="px-2.5 py-1.5 text-[10px] font-mono text-[var(--text-tertiary)] uppercase border-b border-[var(--border-subtle)] flex items-center justify-between font-semibold">
                      <span>Select Part to Simulate:</span>
                      <span>{parts.length} parts</span>
                    </div>
                    {parts.map((p) => {
                      const isSelected = activePartId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onSelectPartId(p.id);
                            setIsPartDropdownOpen(false);
                          }}
                          className={`w-full px-2 py-1.5 rounded text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${isSelected
                              ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold border border-[var(--accent-border)]"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                            }`}
                        >
                          <span className="truncate mr-1 font-medium">{p.name}</span>
                          <span className="text-[10px] font-mono opacity-60 shrink-0">
                            {formatCount(p.triangleCount)} ▲
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* Turntable 360° vs Free Orbit Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                if (orbitMode === "turntable") {
                  setOrbitMode("free");
                } else {
                  setOrbitMode("turntable");
                  setPresetView("iso");
                }
              }}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${orbitMode === "turntable"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 shadow-xs"
                  : "bg-sky-500/15 text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 shadow-xs"
                }`}
              title={
                orbitMode === "turntable"
                  ? "Turntable 360° (Locked Elevation): Dragging scrolls horizontally in a circle. Filament stays above, bed stays below. Click to unlock Free Orbit."
                  : "Free Orbit: Unlocked 3D navigation. Click to lock 360° Turntable."
              }
            >
              {orbitMode === "turntable" ? (
                <>
                  <Lock className="w-3 h-3 text-amber-400" />
                  <span>Turntable 360°</span>
                </>
              ) : (
                <>
                  <Globe className="w-3 h-3 text-sky-400" />
                  <span>Free Orbit</span>
                </>
              )}
            </button>

            {/* Auto-Rotate 360° Showcase Toggle */}
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${autoRotate
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-xs ring-1 ring-emerald-500/30"
                  : "bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              title={autoRotate ? "Pause 360° Auto-Spin" : "Start continuous 360° circular showcase turntable"}
            >
              <RotateCw className={`w-3 h-3 ${autoRotate ? "animate-spin" : ""}`} />
              <span>Auto-Spin</span>
            </button>

            {/* Camera View Switcher */}
            <div className="hidden md:flex items-center p-0.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-xs font-mono">
              <button
                type="button"
                onClick={() => setPresetView("iso")}
                className={`px-2 py-1 rounded transition-colors cursor-pointer ${cameraView === "iso" ? "bg-[var(--accent-primary)] text-white" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
              >
                ISO
              </button>
              <button
                type="button"
                onClick={() => setPresetView("nozzle")}
                className={`px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 ${cameraView === "nozzle" ? "bg-[var(--accent-primary)] text-white" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                title="Focus tightly on the moving nozzle tip"
              >
                <Eye className="w-3 h-3" />
                <span>Nozzle Cam</span>
              </button>
              <button
                type="button"
                onClick={() => setPresetView("front")}
                className={`px-2 py-1 rounded transition-colors cursor-pointer ${cameraView === "front" ? "bg-[var(--accent-primary)] text-white" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
              >
                Front
              </button>
              <button
                type="button"
                onClick={() => setPresetView("top")}
                className={`px-2 py-1 rounded transition-colors cursor-pointer ${cameraView === "top" ? "bg-[var(--accent-primary)] text-white" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
              >
                Top
              </button>
            </div>

            {/* Camera Snapshot at Current Layer & View Angle */}
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-emerald-400 hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
              title={`Capture Simulator Snapshot at Layer ${currentLayer} (PNG)`}
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* Fullscreen Mode Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen View"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Center 3D Viewport Area */}
        <div className="relative flex-1 bg-[#0b0f17] overflow-hidden">
          <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Loading Indicator when switching components */}
          {isLoading && (
            <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-center justify-center pointer-events-none">
              <div className="px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl flex items-center gap-2.5 text-xs font-mono text-[var(--text-primary)]">
                <RotateCw className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                <span>Loading component geometry...</span>
              </div>
            </div>
          )}

          {/* Floating Left: Telemetry HUD Overlay (Collapsible) */}
          <div className="absolute top-4 left-4 z-20 pointer-events-none select-none transition-all duration-200">
            {isTelemetryCollapsed ? (
              <button
                type="button"
                onClick={() => setIsTelemetryCollapsed(false)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-2xl flex items-center gap-2 cursor-pointer transition-all group pointer-events-auto"
                title="Expand Telemetry &amp; Filament Spool HUD"
              >
                <ChevronRight className="w-4 h-4 text-orange-500 group-hover:translate-x-0.5 transition-transform" />
                <span className="font-semibold text-[11px]">Telemetry HUD</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                  {progressPercent}%
                </span>
              </button>
            ) : (
              <div className="space-y-2 pointer-events-auto animate-in slide-in-from-left duration-200">
                {/* Live Stats Card */}
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] shadow-xl w-64 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)]/70 pb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-bold flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-rose-500" />
                      Telemetry HUD
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-emerald-500 font-bold">
                        {progressPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsTelemetryCollapsed(true)}
                        className="p-1 rounded hover:bg-[var(--bg-surface-inset)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        title="Collapse Telemetry HUD (Unobstructed 3D View)"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-1.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]/60">
                      <span className="text-[9px] text-[var(--text-tertiary)] block">Hotend</span>
                      <span className="font-bold text-[var(--text-primary)]">220°C</span>
                    </div>
                    <div className="p-1.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]/60">
                      <span className="text-[9px] text-[var(--text-tertiary)] block">Bed</span>
                      <span className="font-bold text-[var(--text-primary)]">60°C</span>
                    </div>
                    <div className="p-1.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]/60">
                      <span className="text-[9px] text-[var(--text-tertiary)] block">Speed</span>
                      <span className="font-bold text-[var(--text-primary)]">{speedMultiplier}x Multi</span>
                    </div>
                    <div className="p-1.5 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]/60">
                      <span className="text-[9px] text-[var(--text-tertiary)] block">Layer Height</span>
                      <span className="font-bold text-[var(--text-primary)]">{layerHeightMm} mm</span>
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-[var(--text-tertiary)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]/60">
                    <span className="truncate max-w-[130px]" title={model.name}>
                      {activePartId ? `Part: ${model.name}` : `Platter (${parts?.length || 1} parts)`}
                    </span>
                    <span className="text-emerald-500 font-bold">{formatCount(model.triangleCount)} tris</span>
                  </div>
                </div>

                {/* Filament Spool Color Selector */}
                <div className="p-2.5 rounded-xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-[var(--border-subtle)] shadow-xl w-64 space-y-1.5">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-bold block">
                    Filament Spool Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    {FILAMENT_PALETTE.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleColorChange(c)}
                        title={c.name}
                        className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${filamentColor.name === c.name
                            ? "scale-125 border-white shadow-sm ring-1 ring-[var(--accent-primary)]"
                            : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        style={{ backgroundColor: c.css }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Floating Completed Banner */}
          {currentLayer >= totalLayers && (
            <div className="absolute top-6 inset-x-0 flex justify-center z-30 pointer-events-none">
              <div className="px-5 py-2.5 rounded-full bg-emerald-500/90 text-white shadow-2xl backdrop-blur-md flex items-center gap-2.5 font-bold text-xs animate-in zoom-in-95 pointer-events-auto">
                <CheckCircle2 className="w-4 h-4" />
                <span>3D Print Simulation Complete! Ready for physical machine.</span>
              </div>
            </div>
          )}

          {/* Bottom-Right Floating Orbit Mode Badge & Quick Toggle */}
          <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 pointer-events-auto">
            <div className="px-3 py-1.5 rounded-full bg-[var(--bg-surface)]/85 backdrop-blur-md border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)] flex items-center gap-2 shadow-lg">
              {orbitMode === "turntable" ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 inline-block animate-pulse" />
                  <span>360° Circle Turntable</span>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  <button
                    type="button"
                    onClick={() => setOrbitMode("free")}
                    className="text-sky-400 hover:text-sky-300 hover:underline cursor-pointer font-semibold transition-colors"
                  >
                    Unlock Free 3D
                  </button>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                  <span>Free 3D Orbit</span>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOrbitMode("turntable");
                      setPresetView("iso");
                    }}
                    className="text-amber-400 hover:text-amber-300 hover:underline cursor-pointer font-semibold transition-colors"
                  >
                    Lock 360° Turntable
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Interactive Playback & Scrubber Controls */}
        <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] space-y-3">
          {/* Layer Scrubber Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Kinematic Slicing Layer:</span>
                <strong className="text-[var(--text-primary)]">
                  {currentLayer} / {totalLayers}
                </strong>
              </span>
              <span className="text-[var(--accent-primary)] font-bold">
                Z: {(currentLayer * layerHeightMm).toFixed(2)} mm ({progressPercent}%)
              </span>
            </div>

            <TactileSlider
              min={1}
              max={totalLayers}
              step={1}
              value={currentLayer}
              onChange={(v) => {
                seekLayerRef.current = v;
                setCurrentLayer(v);
                if (clipPlaneRef.current) {
                  clipPlaneRef.current.constant = Math.max(0, (v - 1) * layerHeightMm);
                }
                if (liveExtrusionMeshRef.current) {
                  liveExtrusionMeshRef.current.geometry.setDrawRange(0, 0);
                }
                if (liveExtrusionMeshBRef.current) {
                  liveExtrusionMeshBRef.current.geometry.setDrawRange(0, 0);
                }
              }}
              unit="layers"
            />
          </div>

          {/* Playback Controls & Speed Multipliers */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {/* Left: Play/Pause/Restart Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (currentLayer >= totalLayers) {
                    seekLayerRef.current = 1;
                    setCurrentLayer(1);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className={`px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95 ${isPlaying
                    ? "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/25"
                    : currentLayer >= totalLayers
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/25"
                      : "bg-gradient-to-r from-[var(--accent-primary)] to-orange-500 hover:from-[var(--accent-hover)] hover:to-orange-600 text-white shadow-orange-500/25"
                  }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause Print</span>
                  </>
                ) : currentLayer >= totalLayers ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>Replay Print</span>
                  </>
                ) : currentLayer === 1 ? (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start 3D Print</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume Print</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                title="Restart simulation from Layer 1"
                className="p-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Center: Speed Multipliers */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono text-[var(--text-tertiary)] mr-1">Speed:</span>
              {[1, 5, 10, 25, 50].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeedMultiplier(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${speedMultiplier === s
                      ? "bg-[var(--accent-primary)] text-white shadow-xs"
                      : "bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            {/* Right: Close or Send to Hardware */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-inset)] text-xs font-mono text-[var(--text-primary)] cursor-pointer"
              >
                Done Previewing
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

