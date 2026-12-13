import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { SampleModel } from '../../data/sampleModels';
import { getModelBase64 } from '../../data/models';
import { THREE_BUNDLE } from './threeBundle';
import {
  CubeIcon,
  LayersIcon,
  ResetIcon,
  CheckIcon,
  PlusIcon,
  MinusIcon,
  GridIcon,
  ChevronDownIcon,
  BackArrowIcon,
} from '../ui/Icons';

export type ShadingMode = 'matte' | 'wireframe' | 'normals' | 'standard' | 'metallic' | 'clay' | 'xray';
export type CameraPreset = 'front' | 'top' | 'side' | 'reset';

export interface FilamentColorOption {
  id: string;
  name: string;
  hex: string;
}

export const FILAMENT_COLORS: FilamentColorOption[] = [
  { id: 'white', name: 'Matte White', hex: '#ECEEEF' },
  { id: 'orange', name: 'Cyber Orange', hex: '#F28C28' },
  { id: 'slate', name: 'Slate Grey', hex: '#6E7681' },
  { id: 'green', name: 'Neon Green', hex: '#2EA043' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#00D2FF' },
  { id: 'black', name: 'Stealth Black', hex: '#24292F' },
  { id: 'red', name: 'Crimson Red', hex: '#E53E3E' },
];

export interface Three3DViewportProps {
  model: SampleModel;
  initialMode?: ShadingMode;
  height?: number | string;
  isFullscreen?: boolean;
  onExitFullscreen?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const Three3DViewport: React.FC<Three3DViewportProps> = ({
  model,
  initialMode = 'matte',
  height = 360,
  isFullscreen = false,
  onExitFullscreen,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const t = useTranslation();
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<any>(null);

  const [currentMode, setCurrentMode] = useState<ShadingMode>(initialMode);
  const [currentColor, setCurrentColor] = useState<string>('#ECEEEF');
  const [isGridVisible, setIsGridVisible] = useState<boolean>(true);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('front');
  const [expandedDropdown, setExpandedDropdown] = useState<'shading' | 'color' | null>(null);
  const [isLoadingMesh, setIsLoadingMesh] = useState<boolean>(true);

  // Shading options with distinct signature swatches matching their 3D finish
  const shadingOptions: Array<{ id: ShadingMode; label: string; swatch: string }> = [
    { id: 'matte', label: t.inspector.modeMatte, swatch: '#ECEEEF' },
    { id: 'wireframe', label: t.inspector.modeWireframe, swatch: '#F28C28' },
    { id: 'normals', label: t.inspector.modeNormals, swatch: '#8B5CF6' },
    { id: 'standard', label: t.inspector.modeStandard, swatch: '#64748B' },
    { id: 'metallic', label: t.inspector.modeMetallic, swatch: '#D4AF37' },
    { id: 'clay', label: t.inspector.modeClay, swatch: '#C2714F' },
    { id: 'xray', label: t.inspector.modeXray, swatch: '#38BDF8' },
  ];

  // Guaranteed message delivery using both postMessage and injectJavaScript
  const sendMessage = useCallback((msg: object) => {
    if (webViewRef.current) {
      const payload = JSON.stringify(msg);
      try {
        webViewRef.current.postMessage(payload);
      } catch (err) {}
      try {
        webViewRef.current.injectJavaScript(`
          if (window.handleReactNativeMessage) {
            window.handleReactNativeMessage(${payload});
          }
          true;
        `);
      } catch (err) {}
    }
  }, []);

  // Mode selection: Updates shader immediately without touching camera position or zoom
  const handleSelectMode = (mode: ShadingMode) => {
    setCurrentMode(mode);
    setExpandedDropdown(null);
    sendMessage({ type: 'SET_MATERIAL', mode });
  };

  // Color selection: Tints active material immediately without touching camera position or zoom
  const handleSelectColor = (colorHex: string) => {
    setCurrentColor(colorHex);
    setExpandedDropdown(null);
    sendMessage({ type: 'SET_COLOR', color: colorHex });
  };

  // Grid toggle: Only toggles grid visibility
  const handleToggleGrid = () => {
    const next = !isGridVisible;
    setIsGridVisible(next);
    sendMessage({ type: 'TOGGLE_GRID', showGrid: next });
  };

  // Turntable toggle: Only toggles auto-rotation
  const handleToggleTurntable = () => {
    const next = !isAutoRotating;
    setIsAutoRotating(next);
    sendMessage({ type: 'TOGGLE_TURNTABLE', autoRotate: next });
  };

  const handleZoomIn = () => {
    sendMessage({ type: 'ZOOM_IN' });
  };

  const handleZoomOut = () => {
    sendMessage({ type: 'ZOOM_OUT' });
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    setIsAutoRotating(false);
    sendMessage({ type: 'SET_CAMERA_PRESET', preset });
  };

  // Model loading: ONLY triggered when model.id changes or initial WebView mount
  const loadActiveModel = useCallback(() => {
    setIsLoadingMesh(true);
    const b64 = getModelBase64(model.id);
    sendMessage({
      type: 'LOAD_STL',
      base64: b64,
      modelName: model.name,
      materialMode: currentMode,
      color: currentColor,
      showGrid: isGridVisible,
    });
  }, [model.id, model.name, sendMessage]);

  useEffect(() => {
    loadActiveModel();
  }, [model.id, loadActiveModel]);

  const activeShadingOpt = shadingOptions.find((o) => o.id === currentMode) || shadingOptions[0];

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; -webkit-touch-callout: none; -webkit-user-select: none; }
    html, body { width: 100%; height: 100%; overflow: hidden; background-color: ${isDark ? '#0D0E12' : '#EDF0F4'}; }
    #canvas-container { width: 100%; height: 100%; display: block; touch-action: none; }
  </style>
</head>
<body>
  <div id="canvas-container"></div>
  <script>
    ${THREE_BUNDLE}

    var container = document.getElementById('canvas-container');
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
    camera.position.set(160, -220, 180);
    camera.up.set(0, 0, 1);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Studio Lighting setup
    var ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    var keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(160, -220, 260);
    scene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(0x94a3b8, 0.6);
    fillLight.position.set(-160, 200, 160);
    scene.add(fillLight);

    var rimLight = new THREE.DirectionalLight(0xf28c28, 0.35);
    rimLight.position.set(0, -200, -50);
    scene.add(rimLight);

    // Bed Grid
    var gridHelper = new THREE.GridHelper(256, 16, ${isDark ? '0x323B49' : '0xCBD5E1'}, ${isDark ? '0x1C222B' : '0xDFE3E9'});
    gridHelper.rotation.x = Math.PI / 2;
    scene.add(gridHelper);

    // Bed border box
    var bedGeometry = new THREE.BufferGeometry();
    var half = 128;
    var bedPoints = new Float32Array([
      -half, -half, 0,   half, -half, 0,
       half, -half, 0,   half,  half, 0,
       half,  half, 0,  -half,  half, 0,
      -half,  half, 0,  -half, -half, 0
    ]);
    bedGeometry.setAttribute('position', new THREE.BufferAttribute(bedPoints, 3));
    var bedLineMat = new THREE.LineBasicMaterial({ color: ${isDark ? '0x485262' : '0x94A3B8'}, linewidth: 2 });
    var bedBorder = new THREE.LineSegments(bedGeometry, bedLineMat);
    scene.add(bedBorder);

    // OrbitControls
    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.15;
    controls.panSpeed = 0.85;
    controls.enableZoom = true;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 2.0;

    var currentMesh = null;
    var currentMaterialMode = '${initialMode}';
    var activeFilamentColorHex = null;

    // Distinct signature materials calibrated to CAD / 3D printing industry standards
    function createMaterial(mode, customColorHex) {
      var col = (customColorHex !== null && customColorHex !== undefined) ? customColorHex : null;

      switch (mode) {
        case 'wireframe':
          return new THREE.MeshBasicMaterial({
            color: col !== null ? col : 0xF28C28,
            wireframe: true
          });

        case 'normals':
          return new THREE.MeshNormalMaterial({
            wireframe: false
          });

        case 'standard':
          return new THREE.MeshStandardMaterial({
            color: col !== null ? col : 0x64748B,
            metalness: 0.35,
            roughness: 0.45,
            flatShading: false
          });

        case 'metallic':
          return new THREE.MeshStandardMaterial({
            color: col !== null ? col : 0x94A3B8,
            metalness: 0.88,
            roughness: 0.20,
            flatShading: false
          });

        case 'clay':
          return new THREE.MeshStandardMaterial({
            color: col !== null ? col : 0xC2714F,
            metalness: 0.0,
            roughness: 0.90,
            flatShading: false
          });

        case 'xray':
          return new THREE.MeshPhysicalMaterial({
            color: col !== null ? col : 0x38BDF8,
            transmission: 0.85,
            opacity: 0.60,
            transparent: true,
            roughness: 0.15,
            depthWrite: false
          });

        case 'matte':
        default:
          return new THREE.MeshStandardMaterial({
            color: col !== null ? col : 0xD4D4D8,
            metalness: 0.0,
            roughness: 0.92,
            flatShading: false
          });
      }
    }

    function fitCameraToMesh(geom) {
      geom.computeBoundingBox();
      var box = geom.boundingBox;
      var size = new THREE.Vector3();
      box.getSize(size);
      var maxDim = Math.max(size.x, size.y, size.z);
      var fov = camera.fov * (Math.PI / 180);
      var cameraDist = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.18;
      var centerZ = size.z / 2;

      camera.position.set(cameraDist * 0.65, -cameraDist * 0.9, cameraDist * 0.75);
      camera.up.set(0, 0, 1);
      controls.target.set(0, 0, centerZ * 0.95);
      controls.update();
    }

    function setCameraPreset(preset) {
      if (!currentMesh || !currentMesh.geometry) return;
      var geom = currentMesh.geometry;
      geom.computeBoundingBox();
      var box = geom.boundingBox;
      var size = new THREE.Vector3();
      box.getSize(size);
      var maxDim = Math.max(size.x, size.y, size.z);
      var fov = camera.fov * (Math.PI / 180);
      var dist = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.6;
      var cz = size.z / 2;

      controls.autoRotate = false;
      if (preset === 'front') {
        camera.position.set(0, -dist, cz);
        camera.up.set(0, 0, 1);
        controls.target.set(0, 0, cz);
      } else if (preset === 'top') {
        camera.position.set(0, 0, dist * 1.25);
        camera.up.set(0, 1, 0);
        controls.target.set(0, 0, 0);
      } else if (preset === 'side') {
        camera.position.set(dist, 0, cz);
        camera.up.set(0, 0, 1);
        controls.target.set(0, 0, cz);
      } else if (preset === 'reset') {
        fitCameraToMesh(geom);
      }
      controls.update();
    }

    function loadStlBase64(base64Data, materialMode, colorHex) {
      try {
        var binaryString = atob(base64Data);
        var len = binaryString.length;
        var bytes = new Uint8Array(len);
        for (var i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        var loader = new THREE.STLLoader();
        var geometry = loader.parse(bytes.buffer);
        geometry.computeVertexNormals();

        geometry.computeBoundingBox();
        var box = geometry.boundingBox;
        var cx = (box.min.x + box.max.x) / 2;
        var cy = (box.min.y + box.max.y) / 2;
        var minZ = box.min.z;
        geometry.translate(-cx, -cy, -minZ);

        if (currentMesh) {
          scene.remove(currentMesh);
          if (currentMesh.geometry) currentMesh.geometry.dispose();
          if (currentMesh.material) currentMesh.material.dispose();
        }

        currentMaterialMode = materialMode || 'matte';
        var mat = createMaterial(currentMaterialMode, activeFilamentColorHex);
        currentMesh = new THREE.Mesh(geometry, mat);
        scene.add(currentMesh);

        fitCameraToMesh(geometry);

        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MESH_LOADED', triangles: geometry.attributes.position.count / 3 }));
        }
      } catch (err) {
        console.error('STL Parse error:', err);
      }
    }

    // Touch pinch to zoom gesture handler
    var initialPinchDistance = null;
    container.addEventListener('touchstart', function(e) {
      if (e.touches.length === 2) {
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDistance = Math.hypot(dx, dy);
      }
    }, { passive: true });

    container.addEventListener('touchmove', function(e) {
      if (e.touches.length === 2 && initialPinchDistance !== null) {
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        var dist = Math.hypot(dx, dy);
        if (dist > 10 && initialPinchDistance > 10) {
          var factor = initialPinchDistance / dist;
          if (factor > 0.6 && factor < 1.6) {
            camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
            controls.update();
          }
        }
        initialPinchDistance = dist;
      }
    }, { passive: true });

    container.addEventListener('touchend', function(e) {
      if (e.touches.length < 2) {
        initialPinchDistance = null;
      }
    }, { passive: true });

    // Global message dispatcher called by injectJavaScript or postMessage
    function handleReactNativeMessage(data) {
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch(e) {}
      }
      if (!data) return;

      if (data.type === 'LOAD_STL' && data.base64) {
        loadStlBase64(data.base64, data.materialMode, data.color);
      } else if (data.type === 'SET_MATERIAL') {
        currentMaterialMode = data.mode;
        activeFilamentColorHex = null; // Reset to mode's authentic signature material
        if (currentMesh) {
          if (currentMesh.material) currentMesh.material.dispose();
          currentMesh.material = createMaterial(currentMaterialMode, null);
          currentMesh.material.needsUpdate = true;
        }
      } else if (data.type === 'SET_COLOR') {
        activeFilamentColorHex = parseInt(data.color.replace('#', '0x'), 16);
        if (currentMesh && currentMaterialMode !== 'normals') {
          if (currentMesh.material) currentMesh.material.dispose();
          currentMesh.material = createMaterial(currentMaterialMode, activeFilamentColorHex);
          currentMesh.material.needsUpdate = true;
        }
      } else if (data.type === 'TOGGLE_GRID') {
        gridHelper.visible = !!data.showGrid;
        bedBorder.visible = !!data.showGrid;
      } else if (data.type === 'TOGGLE_TURNTABLE') {
        controls.autoRotate = !!data.autoRotate;
      } else if (data.type === 'SET_CAMERA_PRESET') {
        setCameraPreset(data.preset);
      } else if (data.type === 'ZOOM_IN') {
        camera.position.sub(controls.target).multiplyScalar(0.80).add(controls.target);
        controls.update();
      } else if (data.type === 'ZOOM_OUT') {
        camera.position.sub(controls.target).multiplyScalar(1.25).add(controls.target);
        controls.update();
      }
    }

    window.handleReactNativeMessage = handleReactNativeMessage;

    function onMessage(event) {
      handleReactNativeMessage(event.data);
    }
    window.addEventListener('message', onMessage);
    document.addEventListener('message', onMessage);

    window.addEventListener('resize', function() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    function animate() {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
  </script>
</body>
</html>
`;

  const cameraPresets: Array<{ id: CameraPreset; label: string }> = [
    { id: 'front', label: 'Front' },
    { id: 'top', label: 'Top' },
    { id: 'side', label: 'Side' },
    { id: 'reset', label: 'Reset' },
  ];

  // In fullscreen the viewport sits behind the status bar, so push controls down by the top inset.
  // In embedded (non-fullscreen) mode insets don't apply — the host screen handles them.
  const topControlsTop = isFullscreen ? insets.top + 12 : 12;
  const topControlsLeft = isFullscreen ? Math.max(insets.left, 12) : 12;
  const bottomControlsOffset = isFullscreen ? insets.bottom + 20 : 12;

  return (
    <View
      style={[
        styles.container,
        {
          height,
          backgroundColor: colors.surface,
          borderColor: isFullscreen ? 'transparent' : colors.border,
          borderRadius: isFullscreen ? 0 : 16,
          borderWidth: isFullscreen ? 0 : 1,
        },
        style,
      ]}
    >
      {/* Three.js WebGL WebView Canvas */}
      <View style={styles.canvasArea}>
        <WebView
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          style={styles.webView}
          scrollEnabled={false}
          bounces={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          onLoadEnd={() => loadActiveModel()}
          onMessage={(event: WebViewMessageEvent): void => {
            try {
              const data = JSON.parse(event.nativeEvent.data);
              if (data.type === 'MESH_LOADED') {
                setIsLoadingMesh(false);
              }
            } catch {}
          }}
        />

        {isLoadingMesh && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <ActivityIndicator size="small" color={colors.primaryAccent} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              {t.gallery.loadingInstant}
            </Text>
          </View>
        )}
      </View>

      {/* Backdrop for closing expanded dropdowns */}
      {expandedDropdown !== null && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => setExpandedDropdown(null)}
        />
      )}

      {/* Top Left Floating Controls (Back Button in Fullscreen + Web-Style Dropdown Triggers) */}
      <View
        style={[
          styles.topLeftControls,
          {
            top: topControlsTop,
            left: topControlsLeft,
          },
        ]}
        pointerEvents="box-none"
      >
        {/* Fullscreen Back Button */}
        {isFullscreen && onExitFullscreen && (
          <TouchableOpacity
            style={[
              styles.backPillBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={onExitFullscreen}
            activeOpacity={0.8}
          >
            <BackArrowIcon color={colors.textPrimary} size={18} />
          </TouchableOpacity>
        )}

        {/* Shading Mode Dropdown Button */}
        <TouchableOpacity
          style={[
            styles.dropdownPill,
            {
              backgroundColor: colors.surface,
              borderColor: expandedDropdown === 'shading' ? colors.primaryAccent : colors.border,
            },
          ]}
          onPress={() => setExpandedDropdown(expandedDropdown === 'shading' ? null : 'shading')}
          activeOpacity={0.8}
        >
          <View style={[styles.swatchCircle, { backgroundColor: activeShadingOpt.swatch }]} />
          <Text style={[styles.dropdownPillText, { color: colors.textPrimary }]}>
            {activeShadingOpt.label}
          </Text>
          <ChevronDownIcon color={colors.textSecondary} size={14} />
        </TouchableOpacity>

        {/* Filament Color Picker Dropdown Button */}
        <TouchableOpacity
          style={[
            styles.dropdownPill,
            {
              backgroundColor: colors.surface,
              borderColor: expandedDropdown === 'color' ? colors.primaryAccent : colors.border,
            },
          ]}
          onPress={() => setExpandedDropdown(expandedDropdown === 'color' ? null : 'color')}
          activeOpacity={0.8}
        >
          <View style={[styles.swatchCircle, { backgroundColor: currentColor }]} />
          <Text style={[styles.dropdownPillText, { color: colors.textPrimary }]}>
            {t.inspector.filamentColor}
          </Text>
          <ChevronDownIcon color={colors.textSecondary} size={14} />
        </TouchableOpacity>
      </View>

      {/* Expandable Shading Mode Popover Menu */}
      {expandedDropdown === 'shading' && (
        <View
          style={[
            styles.popoverMenu,
            {
              left: isFullscreen ? 56 : 12,
              top: topControlsTop + 44,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.popoverHeading, { color: colors.textSecondary }]}>
            {t.inspector.shadingMode}
          </Text>
          {shadingOptions.map((opt) => {
            const isSelected = opt.id === currentMode;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.popoverItem,
                  isSelected && { backgroundColor: colors.elevated },
                ]}
                onPress={() => handleSelectMode(opt.id)}
                activeOpacity={0.7}
              >
                <View style={styles.popoverItemLeft}>
                  <View style={[styles.swatchCircle, { backgroundColor: opt.swatch }]} />
                  <Text
                    style={[
                      styles.popoverItemText,
                      { color: isSelected ? colors.primaryAccent : colors.textPrimary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </View>
                {isSelected && <CheckIcon color={colors.primaryAccent} size={14} />}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Expandable Filament Color Palette Popover Menu */}
      {expandedDropdown === 'color' && (
        <View
          style={[
            styles.popoverMenu,
            {
              left: isFullscreen ? 160 : 70,
              top: topControlsTop + 44,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.popoverHeading, { color: colors.textSecondary }]}>
            {t.inspector.filamentColor}
          </Text>
          <View style={styles.colorPaletteGrid}>
            {FILAMENT_COLORS.map((col) => {
              const isSelected = col.hex.toLowerCase() === currentColor.toLowerCase();
              return (
                <TouchableOpacity
                  key={col.id}
                  style={[
                    styles.colorOptionBtn,
                    { backgroundColor: col.hex },
                    isSelected && { borderWidth: 2, borderColor: '#FFFFFF', transform: [{ scale: 1.15 }] },
                  ]}
                  onPress={() => handleSelectColor(col.hex)}
                  activeOpacity={0.8}
                >
                  {isSelected && <CheckIcon color="#FFFFFF" size={14} strokeWidth={3} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Top Right Tool Stack (Grid, Turntable, Reset) */}
      <View
        style={[
          styles.floatingPalette,
          {
            top: topControlsTop,
            right: isFullscreen ? Math.max(insets.right, 12) : 12,
          },
        ]}
      >
        {/* Build Plate Grid Toggle Button */}
        <TouchableOpacity
          style={[
            styles.toolBtn,
            {
              backgroundColor: isGridVisible ? colors.surface : colors.elevated,
              borderColor: isGridVisible ? colors.primaryAccent : colors.border,
            },
          ]}
          onPress={handleToggleGrid}
          activeOpacity={0.7}
        >
          <GridIcon color={isGridVisible ? colors.primaryAccent : colors.textSecondary} size={18} />
        </TouchableOpacity>

        {/* Turntable Auto-Rotate Button */}
        <TouchableOpacity
          style={[
            styles.toolBtn,
            {
              backgroundColor: isAutoRotating ? colors.surface : colors.elevated,
              borderColor: isAutoRotating ? colors.primaryAccent : colors.border,
            },
          ]}
          onPress={handleToggleTurntable}
          activeOpacity={0.7}
        >
          <LayersIcon color={isAutoRotating ? colors.primaryAccent : colors.textSecondary} size={18} />
        </TouchableOpacity>

        {/* Reset Camera Button */}
        <TouchableOpacity
          style={[styles.toolBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
          onPress={() => handleCameraPreset('reset')}
          activeOpacity={0.7}
        >
          <ResetIcon color={colors.textSecondary} size={18} />
        </TouchableOpacity>
      </View>

      {/* Right-Side Manual Zoom Overlay (+ / - Buttons) */}
      <View
        style={[
          styles.zoomControls,
          {
            bottom: bottomControlsOffset + 46,
            right: isFullscreen ? Math.max(insets.right, 12) : 12,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.zoomBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleZoomIn}
          activeOpacity={0.7}
        >
          <PlusIcon color={colors.textPrimary} size={16} />
        </TouchableOpacity>

        <View style={[styles.zoomDivider, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          style={[styles.zoomBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleZoomOut}
          activeOpacity={0.7}
        >
          <MinusIcon color={colors.textPrimary} size={16} />
        </TouchableOpacity>
      </View>

      {/* Floating Camera Presets Bar (Bottom Center) */}
      <View
        style={[
          styles.cameraPresetsRow,
          {
            bottom: bottomControlsOffset,
          },
        ]}
      >
        {cameraPresets.map((preset) => {
          const isActive = activePreset === preset.id;
          return (
            <TouchableOpacity
              key={preset.id}
              onPress={() => handleCameraPreset(preset.id)}
              activeOpacity={0.75}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isActive
                    ? colors.isDark
                      ? '#2E2215'
                      : '#FEF0E2'
                    : colors.elevated,
                  borderColor: isActive ? colors.primaryAccent : colors.border,
                },
              ]}
            >
              {preset.id === 'reset' ? (
                <ResetIcon color={isActive ? colors.primaryAccent : colors.textSecondary} size={13} />
              ) : (
                <CubeIcon color={isActive ? colors.primaryAccent : colors.textSecondary} size={13} />
              )}
              <Text
                style={[
                  styles.presetText,
                  {
                    color: isActive ? colors.primaryAccent : colors.textSecondary,
                    fontWeight: isActive ? '600' : '500',
                  },
                ]}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  canvasArea: {
    flex: 1,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(13, 14, 18, 0.75)',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  topLeftControls: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  backPillBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  swatchCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dropdownPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  popoverMenu: {
    position: 'absolute',
    width: 190,
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    gap: 4,
    zIndex: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  popoverHeading: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  popoverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 7,
  },
  popoverItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  popoverItemText: {
    fontSize: 12,
    fontWeight: '500',
  },
  colorPaletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 6,
    justifyContent: 'center',
  },
  colorOptionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingPalette: {
    position: 'absolute',
    gap: 8,
    zIndex: 10,
  },
  toolBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  zoomControls: {
    position: 'absolute',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  zoomBtn: {
    width: 36,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomDivider: {
    height: 1,
  },
  cameraPresetsRow: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
  },
});
