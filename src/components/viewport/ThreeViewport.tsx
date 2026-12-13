"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ParsedModel, BuildVolume, ViewportSettings, ModelPart } from "@/types/stl";
import { formatDimensions, formatFileSize, formatCount, centerGeometryOnBuildPlate } from "@/lib/geometry-utils";
import { exportGeometryToBinarySTL, downloadFile } from "@/lib/stl-exporter";
import {
  RotateCcw,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Box,
  Play,
  Pause,
  AlertCircle,
  Eye,
  Scissors,
  CheckCircle2,
  FileCheck,
  Compass,
  X,
  ChevronDown,
  ChevronUp,
  Check,
  Printer,
  Download,
  Camera,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import { TactileSlider } from "@/components/ui/TactileSlider";

export interface ThreeViewportProps {
  model: ParsedModel | null;
  isLoading?: boolean;
  loadingMessage?: string;
  error?: string | null;
  onClearModel?: () => void;
  buildVolume?: BuildVolume;
  className?: string;
  brimGeometry?: THREE.BufferGeometry | null;
  supportsGeometry?: THREE.BufferGeometry | null;
  onOpenSimulator?: () => void;
  // Left-Side Assembly Component Selector (Interactive Parts Tray)
  parts?: ModelPart[];
  activePartId?: string | null;
  onSelectPartId?: (partId: string | null) => void;
  parentModelName?: string;
}

const DEFAULT_BUILD_VOLUME: BuildVolume = {
  id: "bambu-x1c",
  name: "Bambu Lab X1-Carbon (256×256×256mm)",
  x: 256,
  y: 256,
  z: 256,
  shape: "rectangular",
};

interface ShadingModeOption {
  id: ViewportSettings["materialMode"];
  name: string;
  short: string;
  swatch: React.ReactNode;
}

const SHADING_MODES: ShadingModeOption[] = [
  {
    id: "normals",
    name: "Surface Normals",
    short: "Normals",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-indigo-500 via-emerald-400 to-rose-400 ring-1 ring-black/15 dark:ring-white/30 shadow-xs shrink-0 inline-block" />
    ),
  },
  {
    id: "standard",
    name: "Standard CAD",
    short: "Standard",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-[#64748b] ring-1 ring-black/15 dark:ring-white/20 shadow-xs shrink-0 inline-block" />
    ),
  },
  {
    id: "metallic",
    name: "Metallic Finish",
    short: "Metallic",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-slate-300 via-white to-slate-400 ring-1 ring-black/15 dark:ring-white/30 shadow-xs shrink-0 inline-block" />
    ),
  },
  {
    id: "matte",
    name: "Matte White",
    short: "Matte",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate-300 ring-1 ring-slate-400/50 shadow-xs shrink-0 inline-block" />
    ),
  },
  {
    id: "clay",
    name: "Clay Sculpt",
    short: "Clay",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-[#c2714f] ring-1 ring-black/15 dark:ring-white/20 shadow-xs shrink-0 inline-block" />
    ),
  },
  {
    id: "xray",
    name: "X-Ray Translucent",
    short: "X-Ray",
    swatch: (
      <span className="w-3.5 h-3.5 rounded-full bg-sky-400/50 border border-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.5)] shrink-0 inline-block" />
    ),
  },
];

export function ThreeViewport({
  model,
  isLoading = false,
  loadingMessage = "Parsing 3D geometry...",
  error = null,
  onClearModel,
  buildVolume = DEFAULT_BUILD_VOLUME,
  className = "",
  brimGeometry = null,
  supportsGeometry = null,
  onOpenSimulator,
  parts = [],
  activePartId = null,
  onSelectPartId,
  parentModelName,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);

  // Left-Side Assembly Parts Tray Open State
  const [isPartsTrayOpen, setIsPartsTrayOpen] = useState(true);

  // Fullscreen Drawer State
  const [showFullscreenDrawer, setShowFullscreenDrawer] = useState(false);

  // Shading Menu Dropdown State
  const [isShadingDropdownOpen, setIsShadingDropdownOpen] = useState(false);
  const shadingDropdownRef = useRef<HTMLDivElement>(null);

  // Download Angle Menu Dropdown State
  const [isDownloadDropdownOpen, setIsDownloadDropdownOpen] = useState(false);
  const downloadDropdownRef = useRef<HTMLDivElement>(null);
  const [downloadToastMessage, setDownloadToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Viewport display settings
  const [settings, setSettings] = useState<ViewportSettings>({
    showGrid: true,
    showAxes: true,
    showWireframe: true, // Default to Wireframe Mesh mode
    showBoundingBox: false,
    showClipping: false,
    clipHeightPercent: 100, // 0 to 100% of model height
    materialMode: "matte", // Default to Matte White shading
    autoRotate: false,
  });

  // Scene references maintained across renders
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelMeshRef = useRef<THREE.Mesh | null>(null);
  const brimMeshRef = useRef<THREE.Mesh | null>(null);
  const supportsMeshRef = useRef<THREE.Mesh | null>(null);
  const boxHelperRef = useRef<THREE.BoxHelper | null>(null);
  const gridHelperRef = useRef<THREE.Group | null>(null);
  const clipPlaneRef = useRef<THREE.Plane | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Helper to test WebGL support safely without leaking GPU context slots
  const checkWebGL = () => {
    try {
      if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      if (!gl) return false;
      // Immediately release the temporary context slot to prevent exhausting Chrome's 16 context limit
      const loseExt = (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context");
      if (loseExt) loseExt.loseContext();
      return true;
    } catch {
      return false;
    }
  };

  // Create material based on mode with optional clipping plane
  const getMeshMaterial = useCallback(
    (mode: ViewportSettings["materialMode"], wireframe: boolean, isClipping: boolean) => {
      const clippingPlanes = isClipping && clipPlaneRef.current ? [clipPlaneRef.current] : [];

      switch (mode) {
        case "normals":
          return new THREE.MeshNormalMaterial({
            wireframe,
            clippingPlanes,
            clipShadows: true,
          });
        case "metallic":
          return new THREE.MeshStandardMaterial({
            color: 0x94a3b8, // Slate metallic
            metalness: 0.85,
            roughness: 0.25,
            wireframe,
            clippingPlanes,
            clipShadows: true,
            flatShading: false,
          });
        case "matte":
          return new THREE.MeshStandardMaterial({
            color: 0xd4d4d8, // Clean matte gray
            metalness: 0.05,
            roughness: 0.85,
            wireframe,
            clippingPlanes,
            clipShadows: true,
            flatShading: false,
          });
        case "clay":
          return new THREE.MeshStandardMaterial({
            color: 0xc2714f, // Warm terracotta wax
            metalness: 0.0,
            roughness: 0.9,
            wireframe,
            clippingPlanes,
            clipShadows: true,
            flatShading: false,
          });
        case "xray":
          return new THREE.MeshStandardMaterial({
            color: 0x38bdf8, // Holographic translucent cyan
            metalness: 0.1,
            roughness: 0.2,
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
            wireframe,
            clippingPlanes,
            clipShadows: false,
          });
        case "standard":
        default:
          return new THREE.MeshStandardMaterial({
            color: 0x64748b, // Precision slate tool finish
            metalness: 0.35,
            roughness: 0.45,
            wireframe,
            clippingPlanes,
            clipShadows: true,
            flatShading: false,
          });
      }
    },
    []
  );

  // Fit camera smoothly to object bounds with optimal zoom and isometric 3/4 angle
  const fitCameraToObject = useCallback((geometry: THREE.BufferGeometry) => {
    if (!cameraRef.current || !controlsRef.current) return;

    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    const box = geometry.boundingBox;
    const sphere = geometry.boundingSphere;

    if (!box || !sphere) return;

    const center = sphere.center;
    const radius = sphere.radius;

    const fov = cameraRef.current.fov * (Math.PI / 180);
    // Framing distance: frames model to comfortably fill ~60-65% of viewport height
    const fitDistance = Math.max((radius / Math.sin(fov / 2)) * 1.05, 35);

    const camera = cameraRef.current;
    const controls = controlsRef.current;

    // Isometric 3/4 front-top viewpoint matching Bambu/CAD standards:
    // +X (slight right), -Y (front), +Z (elevated top angle)
    const viewDir = new THREE.Vector3(0.68, -0.88, 0.62).normalize();

    camera.position.copy(center).addScaledVector(viewDir, fitDistance);
    camera.up.set(0, 0, 1);
    camera.lookAt(center);
    controls.target.copy(center);
    controls.update();
  }, []);

  // Set standard CAD isometric / orthographic view angles
  const setViewAngle = useCallback(
    (view: "iso" | "top" | "front" | "right") => {
      if (!cameraRef.current || !controlsRef.current) return;
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      const target = controls.target;

      const fov = camera.fov * (Math.PI / 180);
      const r = model?.geometry?.boundingSphere?.radius || 70;
      const fitDist = Math.max((r / Math.sin(fov / 2)) * 1.05, 50);

      switch (view) {
        case "top":
          camera.position.set(target.x, target.y, target.z + fitDist);
          camera.up.set(0, 1, 0);
          break;
        case "front":
          camera.position.set(target.x, target.y - fitDist, target.z);
          camera.up.set(0, 0, 1);
          break;
        case "right":
          camera.position.set(target.x + fitDist, target.y, target.z);
          camera.up.set(0, 0, 1);
          break;
        case "iso":
        default: {
          const viewDir = new THREE.Vector3(0.68, -0.88, 0.62).normalize();
          camera.position.copy(target).addScaledVector(viewDir, fitDist);
          camera.up.set(0, 0, 1);
          break;
        }
      }

      camera.lookAt(target);
      controls.update();
    },
    [model]
  );

  // Reset Camera Framing
  const handleResetCamera = useCallback(() => {
    if (model?.geometry) {
      fitCameraToObject(model.geometry);
    } else if (cameraRef.current && controlsRef.current) {
      const viewDir = new THREE.Vector3(0.68, -0.88, 0.62).normalize();
      cameraRef.current.position.set(0, 0, 20).addScaledVector(viewDir, 260);
      cameraRef.current.up.set(0, 0, 1);
      controlsRef.current.target.set(0, 0, 20);
      controlsRef.current.update();
    }
  }, [model, fitCameraToObject]);

  // Capture high-resolution snapshot of the canvas at the exact current angle
  const handleCaptureSnapshot = useCallback((transparent = false) => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current || !model) return;
    try {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;

      const gridVis = gridHelperRef.current?.visible;
      const boxVis = boxHelperRef.current?.visible;

      if (transparent) {
        if (gridHelperRef.current) gridHelperRef.current.visible = false;
        if (boxHelperRef.current) boxHelperRef.current.visible = false;
      }

      // Render the current frame
      renderer.render(scene, camera);

      // Create composite canvas to ensure clean background handling
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = renderer.domElement.width;
      tempCanvas.height = renderer.domElement.height;
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) return;

      if (!transparent) {
        ctx.fillStyle = "#0d1117"; // Studio dark canvas background
        ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      }
      ctx.drawImage(renderer.domElement, 0, 0);

      // Restore guide visibility
      if (transparent) {
        if (gridHelperRef.current && gridVis !== undefined) gridHelperRef.current.visible = gridVis;
        if (boxHelperRef.current && boxVis !== undefined) boxHelperRef.current.visible = boxVis;
        renderer.render(scene, camera);
      }

      const dataUrl = tempCanvas.toDataURL("image/png");
      const link = document.createElement("a");
      const modelName = (parentModelName || model.name).replace(/\.(stl|3mf|obj)$/i, "");
      const suffix = transparent ? "-transparent-angle.png" : "-perfect-angle.png";
      link.download = `${modelName}${suffix}`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadToastMessage(
        transparent ? "✓ Transparent cutout downloaded!" : "✓ Perfect angle snapshot downloaded!"
      );
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setDownloadToastMessage(null), 2500);
      setIsDownloadDropdownOpen(false);
    } catch (err: unknown) {
      console.error("Snapshot error:", err);
      alert(`Snapshot failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [model, parentModelName]);

  // Export 3D STL re-oriented so the current viewing angle becomes the upright print orientation
  const handleDownloadOrientedSTL = useCallback(() => {
    if (!model?.geometry || !cameraRef.current || !controlsRef.current) return;
    try {
      const camera = cameraRef.current;
      const controls = controlsRef.current;

      const clonedGeo = model.geometry.clone();
      const target = controls.target;
      const dir = new THREE.Vector3().subVectors(camera.position, target).normalize();
      const right = new THREE.Vector3().crossVectors(camera.up, dir).normalize();
      const up = new THREE.Vector3().crossVectors(dir, right).normalize();

      // Transform so right -> +X, -dir -> +Y (front elevation), up -> +Z (upright)
      const matrix = new THREE.Matrix4().set(
        right.x, right.y, right.z, 0,
        -dir.x,  -dir.y,  -dir.z,  0,
        up.x,    up.y,    up.z,    0,
        0,       0,       0,       1
      );

      clonedGeo.applyMatrix4(matrix);
      centerGeometryOnBuildPlate(clonedGeo);

      const buffer = exportGeometryToBinarySTL(
        clonedGeo,
        `PrintMate AI Oriented — ${model.name}`
      );
      const blob = new Blob([buffer], { type: "model/stl" });
      const modelName = (parentModelName || model.name).replace(/\.(stl|3mf|obj)$/i, "");
      downloadFile(blob, `${modelName}-oriented-angle.stl`);
      clonedGeo.dispose();

      setDownloadToastMessage("✓ Oriented 3D model (.stl) downloaded!");
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setDownloadToastMessage(null), 2500);
      setIsDownloadDropdownOpen(false);
    } catch (err: unknown) {
      console.error("Oriented STL error:", err);
      alert(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [model, parentModelName]);

  // Export standard centered binary STL
  const handleDownloadStandardSTL = useCallback(() => {
    if (!model?.geometry) return;
    try {
      const buffer = exportGeometryToBinarySTL(
        model.geometry,
        `PrintMate AI Centered — ${model.name}`
      );
      const blob = new Blob([buffer], { type: "model/stl" });
      const modelName = (parentModelName || model.name).replace(/\.(stl|3mf|obj)$/i, "");
      downloadFile(blob, `${modelName}-centered.stl`);

      setDownloadToastMessage("✓ Print-ready binary STL downloaded!");
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setDownloadToastMessage(null), 2500);
      setIsDownloadDropdownOpen(false);
    } catch (err: unknown) {
      console.error("Standard STL error:", err);
      alert(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [model, parentModelName]);

  // Toggle fullscreen mode (Native Fullscreen API with seamless CSS fallback)
  const toggleFullscreen = useCallback(() => {
    if (!isFullscreen) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => {
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          setIsFullscreen(false);
        });
      } else {
        setIsFullscreen(false);
      }
    }
  }, [isFullscreen]);

  // Synchronize state with browser native fullscreen events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      // Ensure renderer resizes to full window
      if (rendererRef.current && cameraRef.current) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        rendererRef.current.setSize(w, h);
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Close shading or download dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (shadingDropdownRef.current && !shadingDropdownRef.current.contains(e.target as Node)) {
        setIsShadingDropdownOpen(false);
      }
      if (downloadDropdownRef.current && !downloadDropdownRef.current.contains(e.target as Node)) {
        setIsDownloadDropdownOpen(false);
      }
    };

    if (isShadingDropdownOpen || isDownloadDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isShadingDropdownOpen, isDownloadDropdownOpen]);

  // Keyboard shortcut listener for CAD viewport controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "r":
          handleResetCamera();
          break;
        case "g":
          setSettings((s) => ({ ...s, showGrid: !s.showGrid }));
          break;
        case "w":
          setSettings((s) => ({ ...s, showWireframe: !s.showWireframe }));
          break;
        case "b":
          setSettings((s) => ({ ...s, showBoundingBox: !s.showBoundingBox }));
          break;
        case "s": {
          const modes: ViewportSettings["materialMode"][] = ["standard", "normals", "metallic", "matte", "clay", "xray"];
          setSettings((curr) => {
            const nextIdx = (modes.indexOf(curr.materialMode) + 1) % modes.length;
            return { ...curr, materialMode: modes[nextIdx] };
          });
          break;
        }
        case "escape":
          if (isShadingDropdownOpen) {
            setIsShadingDropdownOpen(false);
            return;
          }
          if (isDownloadDropdownOpen) {
            setIsDownloadDropdownOpen(false);
            return;
          }
          if (isFullscreen) setIsFullscreen(false);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleResetCamera, isFullscreen, isShadingDropdownOpen]);

  // Initialize Three.js WebGL Scene
  useEffect(() => {
    if (!checkWebGL()) {
      setWebGLSupported(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 500;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera: Z-up orientation standard in 3D printing
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 5000);
    camera.up.set(0, 0, 1);
    const initDir = new THREE.Vector3(0.68, -0.88, 0.62).normalize();
    camera.position.set(0, 0, 20).addScaledVector(initDir, 260);
    cameraRef.current = camera;

    // 3. Renderer with robust fallback and context recovery
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "default",
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebGLSupported(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    rendererRef.current = renderer;

    const canvasElement = renderer.domElement;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      console.warn("PrintMate AI: WebGL rendering context was lost.");
    };
    const handleContextRestored = () => {
      console.info("PrintMate AI: WebGL rendering context was restored.");
      setWebGLSupported(true);
    };
    canvasElement.addEventListener("webglcontextlost", handleContextLost, false);
    canvasElement.addEventListener("webglcontextrestored", handleContextRestored, false);

    container.appendChild(canvasElement);

    // 4. Orbit Controls with Zoom-to-Cursor & Unconstrained Spatial Navigation
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.screenSpacePanning = true;
    controls.maxDistance = 2500;
    controls.minDistance = 2;
    controls.maxPolarAngle = Math.PI / 2 + 0.05; // Prevent camera from tumbling upside-down below the print bed
    controls.target.set(0, 0, 30);
    // Disable default OrbitControls center-only zoom so our CAD zoom-to-cursor handler takes over
    controls.enableZoom = false;
    controlsRef.current = controls;

    // Zoom-To-Cursor Handler: Zooms directly toward mouse pointer instead of locked center
    const onCanvasWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current || !controlsRef.current) return;
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;

      const rect = canvasElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cam);

      let cursorPoint: THREE.Vector3 | null = null;
      if (modelMeshRef.current) {
        const hits = raycaster.intersectObject(modelMeshRef.current);
        if (hits.length > 0) {
          cursorPoint = hits[0].point;
        }
      }

      if (!cursorPoint) {
        // Intersect virtual plane at target depth parallel to camera view plane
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
      if (factor < 1 && currentDist < 8) return;
      if (factor > 1 && currentDist > 2200) return;

      const moveCam = new THREE.Vector3().subVectors(cursorPoint, cam.position).multiplyScalar(1 - factor);
      const moveTarget = new THREE.Vector3().subVectors(cursorPoint, ctrl.target).multiplyScalar(1 - factor);

      cam.position.add(moveCam);
      ctrl.target.add(moveTarget);
      ctrl.update();
    };

    // Double-Click to Focus on any surface point of the 3D model
    const onCanvasDoubleClick = (e: MouseEvent) => {
      if (!cameraRef.current || !controlsRef.current || !modelMeshRef.current) return;
      const rect = canvasElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);

      const hits = raycaster.intersectObject(modelMeshRef.current);
      if (hits.length > 0) {
        controlsRef.current.target.copy(hits[0].point);
        controlsRef.current.update();
      }
    };

    canvasElement.addEventListener("wheel", onCanvasWheel, { passive: false });
    canvasElement.addEventListener("dblclick", onCanvasDoubleClick);

    // 5. Studio Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(120, -140, 200);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.5);
    fillLight.position.set(-120, 140, 80);
    scene.add(fillLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x14171d, 0.35);
    hemiLight.position.set(0, 0, 200);
    scene.add(hemiLight);

    // 6. Build Plate System with Amber Accent Grid
    const gridGroup = new THREE.Group();
    const bedX = buildVolume.x;
    const bedY = buildVolume.y;
    const gridSize = Math.max(bedX, bedY);
    const divisions = Math.floor(gridSize / 10);

    const grid = new THREE.GridHelper(gridSize, divisions, 0xf97316, 0x222733);
    grid.rotation.x = Math.PI / 2;
    grid.position.set(0, 0, 0);
    gridGroup.add(grid);

    // Bed plate boundary box outline
    const bedOutlineGeo = new THREE.BufferGeometry();
    const halfX = bedX / 2;
    const halfY = bedY / 2;
    const bedPoints = [
      new THREE.Vector3(-halfX, -halfY, 0),
      new THREE.Vector3(halfX, -halfY, 0),
      new THREE.Vector3(halfX, halfY, 0),
      new THREE.Vector3(-halfX, halfY, 0),
      new THREE.Vector3(-halfX, -halfY, 0),
    ];
    bedOutlineGeo.setFromPoints(bedPoints);
    const bedOutlineMat = new THREE.LineBasicMaterial({ color: 0x333b4d, linewidth: 1.5 });
    const bedOutline = new THREE.Line(bedOutlineGeo, bedOutlineMat);
    gridGroup.add(bedOutline);

    // XYZ Coordinate Axes Indicator
    const axesHelper = new THREE.AxesHelper(30);
    axesHelper.position.set(-halfX, -halfY, 0.1);
    gridGroup.add(axesHelper);

    scene.add(gridGroup);
    gridHelperRef.current = gridGroup;

    // 7. Clipping plane
    clipPlaneRef.current = new THREE.Plane(new THREE.Vector3(0, 0, -1), 500);

    // 8. Render Loop
    let isRunning = true;
    const animate = () => {
      if (!isRunning) return;
      animFrameIdRef.current = requestAnimationFrame(animate);

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        if (newWidth > 0 && newHeight > 0) {
          camera.aspect = newWidth / newHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(newWidth, newHeight);
        }
      }
    });
    resizeObserver.observe(container);

    // 10. Disposal
    return () => {
      isRunning = false;
      resizeObserver.disconnect();

      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }

      controls.dispose();

      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      bedOutlineGeo.dispose();
      bedOutlineMat.dispose();
      axesHelper.geometry.dispose();
      (axesHelper.material as THREE.Material).dispose();

      canvasElement.removeEventListener("wheel", onCanvasWheel);
      canvasElement.removeEventListener("dblclick", onCanvasDoubleClick);
      canvasElement.removeEventListener("webglcontextlost", handleContextLost);
      canvasElement.removeEventListener("webglcontextrestored", handleContextRestored);

      try {
        renderer.forceContextLoss();
        renderer.dispose();
      } catch {
        // ignore
      }

      if (container.contains(canvasElement)) {
        container.removeChild(canvasElement);
      }

      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
      gridHelperRef.current = null;
    };
  }, [buildVolume.x, buildVolume.y]);

  // Update Model Mesh & Bounding Box Helper
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (boxHelperRef.current) {
      scene.remove(boxHelperRef.current);
      boxHelperRef.current.geometry.dispose();
      (boxHelperRef.current.material as THREE.Material).dispose();
      boxHelperRef.current = null;
    }

    if (modelMeshRef.current) {
      scene.remove(modelMeshRef.current);
      modelMeshRef.current.geometry.dispose();
      if (Array.isArray(modelMeshRef.current.material)) {
        modelMeshRef.current.material.forEach((m) => m.dispose());
      } else {
        modelMeshRef.current.material.dispose();
      }
      modelMeshRef.current = null;
    }

    if (!model || !model.geometry) return;

    const material = getMeshMaterial(settings.materialMode, settings.showWireframe, settings.showClipping);
    const mesh = new THREE.Mesh(model.geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);
    modelMeshRef.current = mesh;

    // 3D Bounding Box Helper (amber wireframe cage)
    const boxHelper = new THREE.BoxHelper(mesh, 0xf97316);
    boxHelper.visible = settings.showBoundingBox;
    scene.add(boxHelper);
    boxHelperRef.current = boxHelper;

    // Initial clipping plane height
    if (clipPlaneRef.current && model.dimensionsMm.z > 0) {
      clipPlaneRef.current.constant = model.dimensionsMm.z * (settings.clipHeightPercent / 100);
    }

    fitCameraToObject(model.geometry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model?.id, model?.geometry]);

  // Update Wireframe / Material Mode / Clipping Plane
  useEffect(() => {
    if (modelMeshRef.current) {
      const oldMat = modelMeshRef.current.material;
      const newMat = getMeshMaterial(settings.materialMode, settings.showWireframe, settings.showClipping);
      modelMeshRef.current.material = newMat;
      if (Array.isArray(oldMat)) {
        oldMat.forEach((m) => m.dispose());
      } else {
        oldMat.dispose();
      }
    }
  }, [settings.materialMode, settings.showWireframe, settings.showClipping, getMeshMaterial]);

  // Update Clipping Plane Constant
  useEffect(() => {
    if (clipPlaneRef.current && model?.dimensionsMm) {
      clipPlaneRef.current.constant = model.dimensionsMm.z * (settings.clipHeightPercent / 100);
    }
  }, [settings.clipHeightPercent, model?.dimensionsMm]);

  // Update Bounding Box Helper
  useEffect(() => {
    if (boxHelperRef.current) {
      boxHelperRef.current.visible = settings.showBoundingBox;
    }
  }, [settings.showBoundingBox]);

  // Update Auto-Rotate
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = settings.autoRotate;
      controlsRef.current.autoRotateSpeed = 2.0;
    }
  }, [settings.autoRotate]);

  // Update Grid
  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = settings.showGrid;
    }
  }, [settings.showGrid]);

  // Update Brim Mesh in 3D Scene
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (brimMeshRef.current) {
      scene.remove(brimMeshRef.current);
      if (Array.isArray(brimMeshRef.current.material)) {
        brimMeshRef.current.material.forEach((m) => m.dispose());
      } else {
        brimMeshRef.current.material.dispose();
      }
      brimMeshRef.current = null;
    }

    if (!brimGeometry) return;

    const brimMat = new THREE.MeshStandardMaterial({
      color: 0x10b981, // Emerald green
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const mesh = new THREE.Mesh(brimGeometry, brimMat);
    mesh.receiveShadow = true;
    scene.add(mesh);
    brimMeshRef.current = mesh;
  }, [brimGeometry]);

  // Update Supports Mesh in 3D Scene
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (supportsMeshRef.current) {
      scene.remove(supportsMeshRef.current);
      if (Array.isArray(supportsMeshRef.current.material)) {
        supportsMeshRef.current.material.forEach((m) => m.dispose());
      } else {
        supportsMeshRef.current.material.dispose();
      }
      supportsMeshRef.current = null;
    }

    if (!supportsGeometry) return;

    const supportsMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Amber gold scaffold
      roughness: 0.45,
      metalness: 0.15,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(supportsGeometry, supportsMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    supportsMeshRef.current = mesh;
  }, [supportsGeometry]);

  if (!webGLSupported) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-[var(--bg-viewport)] p-8 min-h-[480px] flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            WebGL 3D Engine Unavailable
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            The browser could not initialize a WebGL rendering context. This usually happens when hardware acceleration is disabled in browser settings, or too many 3D tabs/contexts were active.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setWebGLSupported(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry WebGL Engine</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.reload();
              }
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-inset)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <span>Reload Tab</span>
          </button>
        </div>

        <div className="mt-3 p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] text-left text-[11px] text-[var(--text-secondary)] max-w-sm space-y-1 font-mono">
          <div className="font-semibold text-[var(--text-primary)] text-[10px] uppercase tracking-wider">
            Quick fix in Google Chrome:
          </div>
          <div>1. Open <span className="text-[var(--accent-primary)]">chrome://settings/system</span></div>
          <div>2. Turn ON &ldquo;Use graphics acceleration when available&rdquo;</div>
          <div>3. Click Relaunch Chrome</div>
        </div>
      </div>
    );
  }

  const currentShadingMode =
    SHADING_MODES.find((m) => m.id === settings.materialMode) || SHADING_MODES[0];

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-viewport)] overflow-hidden flex flex-col transition-all select-none shadow-sm ${
        isFullscreen
          ? "fixed inset-0 z-50 rounded-none border-none w-screen h-screen min-h-screen"
          : className || "min-h-[540px] h-[640px] lg:h-[720px] w-full"
      }`}
    >
      {/* Top Floating CAD Header Bar */}
      <div className="absolute top-3 inset-x-3 flex items-start justify-between z-20 pointer-events-none">
        {/* Left: Model State Pill & Left-Side Assembly Parts Selector */}
        <div className="pointer-events-auto flex flex-col items-start gap-1.5 max-w-[280px] sm:max-w-[320px]">
          <div className="flex items-center gap-2">
            {model ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-xs font-mono font-medium text-[var(--text-primary)] truncate max-w-[150px] sm:max-w-[210px]">
                  {parentModelName || model.name}
                </span>
                {parentModelName ? (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] font-medium truncate max-w-[120px]">
                    {model.name}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[var(--bg-surface-inset)] text-[var(--text-tertiary)] border border-[var(--border-subtle)] uppercase shrink-0">
                    {model.format}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] shadow-xs font-mono">
                <Box className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>3D CAD Viewport</span>
              </div>
            )}

            {/* Fullscreen Mode: Telemetry Drawer Toggle Button */}
            {isFullscreen && model && (
              <button
                onClick={() => setShowFullscreenDrawer((prev) => !prev)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono flex items-center gap-1.5 transition-colors border shadow-xs cursor-pointer ${
                  showFullscreenDrawer
                    ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-elevated)]"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Inspector HUD</span>
              </button>
            )}
          </div>

          {/* Left-Side Assembly Parts Selector Menu (directly below model filename pill) */}
          {parts && parts.length > 1 && onSelectPartId && (
            <div className="w-full rounded-lg bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-subtle)] shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
              <div
                onClick={() => setIsPartsTrayOpen((prev) => !prev)}
                className="px-2.5 py-1.5 bg-[var(--bg-surface-inset)]/70 border-b border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono cursor-pointer select-none hover:bg-[var(--bg-surface-elevated)] transition-colors"
                title={isPartsTrayOpen ? "Collapse parts list" : "Expand parts list"}
              >
                <span className="text-[var(--text-primary)] font-semibold flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-[var(--accent-primary)]" />
                  <span>Components ({parts.length})</span>
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-[var(--text-tertiary)] uppercase font-semibold">
                    {activePartId ? "1 Isolated" : "Platter"}
                  </span>
                  {isPartsTrayOpen ? (
                    <ChevronUp className="w-3 h-3 text-[var(--text-tertiary)]" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-[var(--text-tertiary)]" />
                  )}
                </div>
              </div>

              {isPartsTrayOpen && (
                <div className="p-1 max-h-56 overflow-y-auto space-y-0.5 custom-scrollbar">
                  {/* All Parts / Platter option */}
                  <button
                    type="button"
                    onClick={() => onSelectPartId(null)}
                    className={`w-full px-2 py-1.5 rounded text-left flex items-center justify-between text-[11px] font-mono transition-colors cursor-pointer ${
                      activePartId === null || activePartId === undefined
                        ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold border border-[var(--accent-border)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>All Parts (Platter)</span>
                    </span>
                    {(activePartId === null || activePartId === undefined) && (
                      <Check className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                    )}
                  </button>

                  {/* Individual Component Parts */}
                  {parts.map((p) => {
                    const isPartActive = activePartId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPartId(p.id)}
                        className={`w-full px-2 py-1.5 rounded text-left flex items-center justify-between text-[11px] font-sans transition-colors cursor-pointer ${
                          isPartActive
                            ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold border border-[var(--accent-border)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                        }`}
                      >
                        <div className="min-w-0 flex-1 truncate">
                          <span className="font-medium truncate block capitalize text-[11px]">
                            {p.name}
                          </span>
                          <span className="text-[9px] font-mono text-[var(--text-tertiary)] block">
                            {formatCount(p.triangleCount)} ▲
                            {p.dimensionsMm && ` · ${p.dimensionsMm.x.toFixed(0)}×${p.dimensionsMm.y.toFixed(0)}mm`}
                          </span>
                        </div>
                        {isPartActive && (
                          <Check className="w-3 h-3 text-[var(--accent-primary)] shrink-0 ml-1.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Floating Grouped CAD Toolbar */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)]/95 backdrop-blur-sm border border-[var(--border-subtle)] shadow-md pointer-events-auto">
          {/* Preset Camera Views */}
          <div className="hidden sm:flex items-center border-r border-[var(--border-subtle)] pr-1 mr-0.5 gap-0.5">
            <button
              onClick={() => setViewAngle("iso")}
              title="Isometric Perspective View"
              className="px-2 py-0.5 text-[11px] font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] rounded transition-colors cursor-pointer"
            >
              ISO
            </button>
            <button
              onClick={() => setViewAngle("top")}
              title="Top View (XY Plane)"
              className="px-2 py-0.5 text-[11px] font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] rounded transition-colors cursor-pointer"
            >
              TOP
            </button>
            <button
              onClick={() => setViewAngle("front")}
              title="Front View (XZ Plane)"
              className="px-2 py-0.5 text-[11px] font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] rounded transition-colors cursor-pointer"
            >
              FRONT
            </button>
          </div>

          {/* Reset Camera */}
          <button
            onClick={handleResetCamera}
            title="Reset Camera Framing (R)"
            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Grid Toggle */}
          <button
            onClick={() => setSettings((s) => ({ ...s, showGrid: !s.showGrid }))}
            title={settings.showGrid ? "Hide Build Plate Grid (G)" : "Show Build Plate Grid (G)"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              settings.showGrid
                ? "text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          {/* Wireframe Toggle */}
          <button
            onClick={() => setSettings((s) => ({ ...s, showWireframe: !s.showWireframe }))}
            title={settings.showWireframe ? "Solid Mesh Mode (W)" : "Wireframe Mesh Mode (W)"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              settings.showWireframe
                ? "text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>

          {/* 3D Bounding Box Helper Toggle */}
          <button
            onClick={() => setSettings((s) => ({ ...s, showBoundingBox: !s.showBoundingBox }))}
            title={settings.showBoundingBox ? "Hide 3D Bounding Envelope (B)" : "Show 3D Bounding Envelope (B)"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              settings.showBoundingBox
                ? "text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            <Box className="w-3.5 h-3.5" />
          </button>

          {/* Slice Cross-Section Scrubber Toggle */}
          <button
            onClick={() => setSettings((s) => ({ ...s, showClipping: !s.showClipping }))}
            title={settings.showClipping ? "Disable Layer Slice Plane" : "Inspect Internal Layer Cross-Section"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              settings.showClipping
                ? "text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
          </button>

          {/* Shading Mode CAD Dropdown */}
          <div className="relative" ref={shadingDropdownRef}>
            <button
              type="button"
              onClick={() => setIsShadingDropdownOpen((open) => !open)}
              aria-expanded={isShadingDropdownOpen}
              aria-haspopup="true"
              title={`Shading: ${currentShadingMode.name}`}
              className={`px-2 py-1 text-[11px] font-mono rounded-md transition-all flex items-center gap-1.5 border cursor-pointer select-none ${
                isShadingDropdownOpen
                  ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border-transparent"
              }`}
            >
              <div className="shrink-0 flex items-center">
                {currentShadingMode.swatch}
              </div>
              <span className="font-semibold uppercase tracking-wider text-[10px] hidden sm:inline">
                {currentShadingMode.short}
              </span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  isShadingDropdownOpen
                    ? "rotate-180 text-[var(--accent-primary)]"
                    : "text-[var(--text-tertiary)]"
                }`}
              />
            </button>

            {/* Dropdown Menu Popover */}
            {isShadingDropdownOpen && (
              <div
                className="absolute top-full right-0 mt-1.5 w-52 rounded-xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100 select-none pointer-events-auto"
                role="menu"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold border-b border-[var(--border-subtle)]/70 mb-1">
                  Shading Mode
                </div>

                <div className="space-y-0.5">
                  {SHADING_MODES.map((mode) => {
                    const isActive = settings.materialMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setSettings((s) => ({ ...s, materialMode: mode.id }));
                          setIsShadingDropdownOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                          isActive
                            ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] font-medium"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {mode.swatch}
                          <span className="whitespace-nowrap">{mode.name}</span>
                        </div>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3D Kinematic Machine Simulator Trigger */}
          {onOpenSimulator && model && (
            <button
              type="button"
              onClick={onOpenSimulator}
              title="Launch 3D Printer Kinematic Simulator (Watch print deposition in real-time)"
              className="px-2 py-1 text-[10px] font-mono font-semibold rounded-md transition-all flex items-center gap-1.5 border border-orange-500/30 bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 cursor-pointer select-none"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SIMULATE</span>
            </button>
          )}

          {/* Quick 1-Click Snapshot at Current View Angle */}
          {model && (
            <button
              type="button"
              onClick={() => handleCaptureSnapshot(false)}
              title="Quick Snapshot at Current Angle (PNG)"
              className="p-1 text-[var(--text-secondary)] hover:text-emerald-400 hover:bg-[var(--bg-surface-elevated)] rounded transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Download Angle / 3D Model Menu Dropdown */}
          {model && (
            <div className="relative" ref={downloadDropdownRef}>
              <button
                type="button"
                onClick={() => setIsDownloadDropdownOpen((open) => !open)}
                aria-expanded={isDownloadDropdownOpen}
                aria-haspopup="true"
                title="Download Model or Snapshot at Current View Angle"
                className={`px-2 py-1 text-[10px] font-mono font-semibold rounded-md transition-all flex items-center gap-1.5 border cursor-pointer select-none ${
                  isDownloadDropdownOpen
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-xs"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">DOWNLOAD</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    isDownloadDropdownOpen ? "rotate-180 text-emerald-400" : "text-emerald-500/70"
                  }`}
                />
              </button>

              {/* Dropdown Menu Popover */}
              {isDownloadDropdownOpen && (
                <div
                  className="absolute top-full right-0 mt-1.5 w-72 rounded-xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100 select-none pointer-events-auto"
                  role="menu"
                >
                  <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-semibold border-b border-[var(--border-subtle)]/70 mb-1.5 flex items-center justify-between">
                    <span>Download &amp; Export</span>
                    <span className="text-emerald-500 font-mono text-[9px] lowercase">current angle</span>
                  </div>

                  {/* Section 1: Visual Image Snapshots */}
                  <div className="space-y-1">
                    <div className="px-2 pt-1 text-[9px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                      Visual Snapshots
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCaptureSnapshot(false)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-[var(--bg-surface-elevated)] group"
                    >
                      <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0 mt-0.5 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between">
                          <span>Snapshot (Current Angle)</span>
                          <span className="text-[10px] font-mono text-emerald-500">.png</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] leading-tight">
                          Full scene capture with studio lighting &amp; platter
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCaptureSnapshot(true)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-[var(--bg-surface-elevated)] group"
                    >
                      <div className="p-1.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0 mt-0.5 group-hover:bg-sky-500 group-hover:text-white transition-colors">
                        <ImageIcon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between">
                          <span>Transparent Cutout</span>
                          <span className="text-[10px] font-mono text-sky-400">.png</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] leading-tight">
                          Model only with transparent alpha background
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Section 2: 3D Geometry Files */}
                  <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)]/70 space-y-1">
                    <div className="px-2 pt-0.5 text-[9px] font-mono uppercase tracking-wider text-[var(--text-tertiary)] font-bold">
                      3D Model Files
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadOrientedSTL}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-[var(--bg-surface-elevated)] group"
                    >
                      <div className="p-1.5 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20 shrink-0 mt-0.5 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                        <Compass className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between">
                          <span>Oriented STL (Current Angle)</span>
                          <span className="text-[10px] font-mono text-orange-400">.stl</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] leading-tight">
                          Re-orients model so this camera angle is upright on print bed
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadStandardSTL}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-[var(--bg-surface-elevated)] group"
                    >
                      <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0 mt-0.5 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                        <Box className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between">
                          <span>Print-Ready Binary STL</span>
                          <span className="text-[10px] font-mono text-purple-400">.stl</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] leading-tight">
                          {activePartId
                            ? `Download isolated component (${model.name})`
                            : "Original geometry centered at Z=0"}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Turntable Auto-Rotate */}
          <button
            onClick={() => setSettings((s) => ({ ...s, autoRotate: !s.autoRotate }))}
            title={settings.autoRotate ? "Stop Turntable" : "Start Turntable Rotation"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              settings.autoRotate
                ? "text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            {settings.autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen (Esc)" : "Enter Fullscreen Studio"}
            className={`p-1 rounded transition-colors cursor-pointer ${
              isFullscreen
                ? "bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] border border-transparent"
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Cross-Section Height Slider (When Slice Plane is Enabled) */}
      {settings.showClipping && model && (
        <div className="absolute top-14 right-3 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-sm border border-[var(--border-subtle)] shadow-xl p-3.5 rounded-lg w-64 space-y-2 select-none">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-[var(--text-primary)] font-medium flex items-center gap-1.5">
              <Scissors className="w-3 h-3 text-[var(--accent-primary)]" />
              <span>Layer Cut Plane</span>
            </span>
            <span className="text-[var(--accent-primary)] font-bold tabular-nums">
              {((model.dimensionsMm.z * settings.clipHeightPercent) / 100).toFixed(1)} mm
            </span>
          </div>

          <TactileSlider
            min={0}
            max={100}
            step={1}
            value={settings.clipHeightPercent}
            unit="%"
            formatValue={(v: number) => `${((model.dimensionsMm.z * v) / 100).toFixed(1)} mm`}
            onChange={(val: number) =>
              setSettings((s) => ({ ...s, clipHeightPercent: val }))
            }
            className="py-1"
          />

          <div className="flex justify-between text-[10px] text-[var(--text-tertiary)] font-mono">
            <span>Bed (Z=0)</span>
            <span className="tabular-nums">Top ({model.dimensionsMm.z.toFixed(0)}mm)</span>
          </div>
        </div>
      )}

      {/* Floating Telemetry & Diagnostics Drawer in Fullscreen Mode */}
      {isFullscreen && showFullscreenDrawer && model && (
        <div className="absolute top-14 right-3 bottom-12 w-80 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-subtle)] shadow-2xl rounded-xl p-4 overflow-y-auto space-y-4 select-none">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div className="flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[var(--accent-primary)]" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">Studio Telemetry HUD</span>
            </div>
            <button
              onClick={() => setShowFullscreenDrawer(false)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1 rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Dimensions */}
          <div className="p-3 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] space-y-1.5 font-mono text-xs">
            <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider block">Dimensions</span>
            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
              {formatDimensions(model.dimensionsMm)}
            </span>
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px]">
              <div className="p-1.5 rounded bg-[var(--bg-surface)] text-center border border-[var(--border-subtle)]">
                <span className="text-red-500 block font-bold">X</span>
                <span className="text-[var(--text-primary)] tabular-nums">{model.dimensionsMm.x.toFixed(1)}</span>
              </div>
              <div className="p-1.5 rounded bg-[var(--bg-surface)] text-center border border-[var(--border-subtle)]">
                <span className="text-emerald-500 block font-bold">Y</span>
                <span className="text-[var(--text-primary)] tabular-nums">{model.dimensionsMm.y.toFixed(1)}</span>
              </div>
              <div className="p-1.5 rounded bg-[var(--bg-surface)] text-center border border-[var(--border-subtle)]">
                <span className="text-blue-500 block font-bold">Z</span>
                <span className="text-[var(--text-primary)] tabular-nums">{model.dimensionsMm.z.toFixed(1)}</span>
              </div>
            </div>
          </div>

          {/* Volume & Triangles */}
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Volume</span>
              <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                {model.volumeMm3 ? `${(model.volumeMm3 / 1000).toFixed(1)} cm³` : "N/A"}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-secondary)] uppercase block">Triangles</span>
              <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                {formatCount(model.triangleCount)}
              </span>
            </div>
          </div>

          {/* Quick Diagnostics */}
          <div className="space-y-1.5 text-xs font-mono">
            <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider block">Integrity Checks</span>

            <div className="p-2 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex justify-between items-center">
              <span className="text-[var(--text-tertiary)]">Watertight:</span>
              <span className={model.diagnostics?.isWatertight ? "text-emerald-500" : "text-amber-500 font-bold"}>
                {model.diagnostics?.isWatertight ? "100% Manifold" : `${model.diagnostics?.boundaryEdges} Holes`}
              </span>
            </div>

            <div className="p-2 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex justify-between items-center">
              <span className="text-[var(--text-tertiary)]">Degenerate Faces:</span>
              <span className={model.diagnostics?.degenerateFaces === 0 ? "text-emerald-500" : "text-red-500"}>
                {model.diagnostics?.degenerateFaces === 0 ? "0 Clean" : `${model.diagnostics?.degenerateFaces} Corrupt`}
              </span>
            </div>

            <div className="p-2 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex justify-between items-center">
              <span className="text-[var(--text-tertiary)]">Overhangs (&gt;45°):</span>
              <span className={(model.diagnostics?.overhangPercent || 0) > 12 ? "text-amber-500 font-bold" : "text-emerald-500"}>
                ~{model.diagnostics?.overhangPercent || 0}% faces
              </span>
            </div>

            <div className="p-2 rounded bg-[var(--bg-surface-inset)] border border-[var(--border-subtle)] flex justify-between items-center">
              <span className="text-[var(--text-tertiary)]">Bed Adhesion:</span>
              <span className="text-[var(--text-primary)] capitalize">
                {model.diagnostics?.adhesionRating.replace("-", " ") || "Adequate"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Download Toast Feedback Pill */}
      {downloadToastMessage && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-emerald-600/95 text-white text-xs font-mono font-medium shadow-xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-150 pointer-events-none">
          <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
          <span>{downloadToastMessage}</span>
        </div>
      )}

      {/* Main 3D Canvas Mounting Container */}
      <div ref={containerRef} className="w-full h-full flex-1 cursor-grab active:cursor-grabbing" />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-[var(--bg-viewport)]/85 backdrop-blur-xs flex flex-col items-center justify-center space-y-2.5">
          <div className="w-7 h-7 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono font-medium text-[var(--text-primary)]">{loadingMessage}</span>
          <span className="text-[11px] text-[var(--text-tertiary)] font-mono">WebGL 2.0 Geometry Pipeline</span>
        </div>
      )}

      {/* Error Overlay */}
      {error && !isLoading && (
        <div className="absolute inset-0 z-30 bg-[var(--bg-viewport)]/90 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <h4 className="text-xs font-semibold text-[var(--text-primary)]">Geometry Inspection Failure</h4>
          <p className="text-xs text-red-400 font-mono max-w-md">{error}</p>
          {onClearModel && (
            <button
              onClick={onClearModel}
              className="mt-2 px-3 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] rounded-md transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Empty State Callout when awaiting STL */}
      {!model && !isLoading && !error && (
        <div className="absolute inset-x-3 bottom-12 pointer-events-none flex justify-center">
          <div className="px-3 py-1.5 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] text-center shadow-xs">
            <span className="text-xs text-[var(--text-secondary)] font-mono">
              Build Envelope: {buildVolume.x} × {buildVolume.y} × {buildVolume.z} mm · Awaiting STL Model
            </span>
          </div>
        </div>
      )}

      {/* Bottom Telemetry Status Bar */}
      <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] text-[var(--text-secondary)] pointer-events-none z-20">
        <div className="flex items-center gap-2 pointer-events-auto">
          {model ? (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] font-mono shadow-xs text-xs">
              <span className="text-[var(--text-primary)] font-medium tabular-nums">
                {formatDimensions(model.dimensionsMm)}
              </span>
              <span className="text-[var(--text-tertiary)]">·</span>
              <span className="text-[var(--text-secondary)] tabular-nums">
                {formatCount(model.triangleCount)} faces
              </span>
              {model.diagnostics && (
                <>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  <span className={model.diagnostics.isWatertight ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-amber-600 dark:text-amber-400 font-bold"}>
                    {model.diagnostics.isWatertight ? "Watertight Solid" : `${model.diagnostics.boundaryEdges} Holes`}
                  </span>
                </>
              )}
            </div>
          ) : (
            <span className="px-2.5 py-1 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono text-xs">
              Target Bed: {buildVolume.name || `${buildVolume.x}×${buildVolume.y}mm`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {isFullscreen && (
            <button
              onClick={toggleFullscreen}
              className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-primary)] font-mono cursor-pointer"
            >
              Exit Fullscreen (Esc)
            </button>
          )}
          <span className="hidden sm:inline-block px-2.5 py-1 rounded-md bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)] font-mono">
            Left: Orbit · Right / Shift+Drag: Pan · Scroll: Zoom to Cursor · Double-Click: Focus Point
          </span>
        </div>
      </div>
    </div>
  );
}
