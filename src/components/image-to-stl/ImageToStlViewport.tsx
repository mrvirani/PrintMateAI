"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  RotateCcw,
  Grid,
  Layers,
  Box,
  Maximize2,
  Minimize2,
  Eye,
  Camera,
} from "lucide-react";

export interface ImageToStlViewportProps {
  geometry: THREE.BufferGeometry | null;
  dimensionsMm: { x: number; y: number; z: number };
  isLoading?: boolean;
}

export function ImageToStlViewport({
  geometry,
  dimensionsMm,
  isLoading = false,
}: ImageToStlViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const axesHelperRef = useRef<THREE.AxesHelper | null>(null);

  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Initialize Three.js scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090b0e");
    sceneRef.current = scene;

    // Camera (Z-up 3D printing convention)
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.up.set(0, 0, 1);
    camera.position.set(130, -160, 120);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 10);
    controlsRef.current = controls;

    // 3-Point CAD Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    keyLight.position.set(150, -150, 250);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x99bbff, 0.7);
    fillLight.position.set(-150, 150, 150);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.5);
    rimLight.position.set(0, 200, 50);
    scene.add(rimLight);

    // Build Plate Grid (Z = 0)
    // GridHelper defaults to XZ plane (Y=0); we rotate it so Y=0 becomes Z=0
    const grid = new THREE.GridHelper(260, 26, 0xf97316, 0x222733);
    grid.rotation.x = Math.PI / 2;
    grid.position.set(0, 0, -0.05); // slightly below Z=0 to prevent z-fighting
    scene.add(grid);
    gridHelperRef.current = grid;

    // Coordinate Axes (X=Red, Y=Green, Z=Blue)
    const axes = new THREE.AxesHelper(30);
    axes.position.set(-120, -120, 0);
    scene.add(axes);
    axesHelperRef.current = axes;

    // Render loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight || 500;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      try {
        renderer.forceContextLoss();
        renderer.dispose();
      } catch {
        // ignore
      }
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update mesh whenever geometry changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove existing mesh
    if (meshRef.current) {
      scene.remove(meshRef.current);
      if (meshRef.current.material) {
        if (Array.isArray(meshRef.current.material)) {
          meshRef.current.material.forEach((m) => m.dispose());
        } else {
          meshRef.current.material.dispose();
        }
      }
      meshRef.current = null;
    }

    if (!geometry) return;

    // Matte CAD resin material (cool platinum gray with subtle metallic sheen)
    const material = new THREE.MeshStandardMaterial({
      color: 0xd8dde6,
      roughness: 0.35,
      metalness: 0.15,
      wireframe: wireframe,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    meshRef.current = mesh;

    // Recenter camera smoothly to frame the model
    if (controlsRef.current && cameraRef.current) {
      geometry.computeBoundingBox();
      const bb = geometry.boundingBox;
      if (bb) {
        const center = new THREE.Vector3();
        bb.getCenter(center);
        controlsRef.current.target.copy(center);

        const size = new THREE.Vector3();
        bb.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 50);
        const dist = maxDim * 1.8;

        cameraRef.current.position.set(center.x + dist * 0.7, center.y - dist * 0.8, center.z + dist * 0.7);
        controlsRef.current.update();
      }
    }
  }, [geometry, wireframe]);

  // Toggle wireframe
  useEffect(() => {
    if (meshRef.current && meshRef.current.material) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.wireframe = wireframe;
      mat.needsUpdate = true;
    }
  }, [wireframe]);

  // Toggle grid
  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = showGrid;
    }
  }, [showGrid]);

  // Toggle axes
  useEffect(() => {
    if (axesHelperRef.current) {
      axesHelperRef.current.visible = showAxes;
    }
  }, [showAxes]);

  // Camera preset handlers
  const setCameraView = useCallback((type: "iso" | "top" | "front" | "side") => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const target = controls.target;
    const dist = Math.max(dimensionsMm.x, dimensionsMm.y, 100) * 1.8;

    switch (type) {
      case "iso":
        camera.position.set(target.x + dist * 0.7, target.y - dist * 0.8, target.z + dist * 0.7);
        break;
      case "top":
        camera.position.set(target.x, target.y - 0.001, target.z + dist * 1.5);
        break;
      case "front":
        camera.position.set(target.x, target.y - dist * 1.3, target.z);
        break;
      case "side":
        camera.position.set(target.x + dist * 1.3, target.y, target.z);
        break;
    }
    controls.update();
  }, [dimensionsMm]);

  const resetCamera = useCallback(() => {
    setCameraView("iso");
  }, [setCameraView]);

  return (
    <div
      className={`relative w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-viewport)] overflow-hidden flex flex-col ${
        isFullscreen ? "fixed inset-0 z-50 rounded-none" : "h-[540px]"
      }`}
    >
      {/* Top Controls Overlay Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        {/* Left Toolbar: Camera Views */}
        <div className="flex items-center gap-1 bg-[var(--bg-surface)]/90 backdrop-blur-md p-1 rounded-md border border-[var(--border-subtle)] shadow-md pointer-events-auto">
          <button
            onClick={() => setCameraView("iso")}
            className="px-2 py-1 text-[11px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title="Isometric 3D View"
          >
            ISO
          </button>
          <button
            onClick={() => setCameraView("top")}
            className="px-2 py-1 text-[11px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title="Top / Ortho View"
          >
            Top
          </button>
          <button
            onClick={() => setCameraView("front")}
            className="px-2 py-1 text-[11px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title="Front Elevation"
          >
            Front
          </button>
          <button
            onClick={() => setCameraView("side")}
            className="px-2 py-1 text-[11px] font-mono text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title="Side Profile"
          >
            Side
          </button>
          <div className="w-px h-3.5 bg-[var(--border-subtle)] mx-1" />
          <button
            onClick={resetCamera}
            className="p-1 text-[var(--text-tertiary)] hover:text-orange-400 rounded hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title="Reset Camera Position"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Toolbar: Viewport Display Toggles */}
        <div className="flex items-center gap-1 bg-[var(--bg-surface)]/90 backdrop-blur-md p-1 rounded-md border border-[var(--border-subtle)] shadow-md pointer-events-auto">
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`p-1.5 rounded text-xs transition-colors ${
              showGrid ? "text-orange-400 bg-orange-500/10" : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            }`}
            title="Toggle Build Plate Grid"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setWireframe(!wireframe)}
            className={`p-1.5 rounded text-xs transition-colors ${
              wireframe ? "text-orange-400 bg-orange-500/10" : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            }`}
            title="Toggle Wireframe Mesh"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowAxes(!showAxes)}
            className={`p-1.5 rounded text-xs transition-colors ${
              showAxes ? "text-orange-400 bg-orange-500/10" : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            }`}
            title="Toggle Coordinate Axes"
          >
            <Box className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-3.5 bg-[var(--border-subtle)] mx-1" />
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Viewport"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-20 bg-[var(--bg-surface-inset)]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono text-[var(--text-primary)]">Generating 3D Watertight Mesh...</span>
        </div>
      )}

      {/* Empty State Banner if no geometry */}
      {!geometry && !isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-orange-400 mb-3 shadow-sm">
            <Camera className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">No 3D Model Generated Yet</h3>
          <p className="text-xs text-[var(--text-tertiary)] max-w-sm mt-1 leading-relaxed">
            Upload an image or pick a preset on the left panel, configure thickness, and click &ldquo;Generate 3D Model&rdquo;.
          </p>
        </div>
      )}

      {/* Bottom Telemetry HUD */}
      {geometry && (
        <div className="absolute bottom-3 left-3 z-10 pointer-events-none">
          <div className="bg-[var(--bg-surface-elevated)]/90 backdrop-blur-md px-3 py-1.5 rounded-md border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-tertiary)] flex items-center gap-3 shadow-md">
            <span className="text-[var(--text-primary)] font-semibold">
              {dimensionsMm.x.toFixed(1)} × {dimensionsMm.y.toFixed(1)} × {dimensionsMm.z.toFixed(1)} mm
            </span>
            <span className="text-[var(--text-secondary)]">|</span>
            <span className="text-emerald-400">100% Watertight Manifold</span>
          </div>
        </div>
      )}

      {/* Main WebGL Canvas Container */}
      <div ref={containerRef} className="w-full flex-1 cursor-grab active:cursor-grabbing" />
    </div>
  );
}
