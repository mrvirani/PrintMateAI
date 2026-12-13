import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  TouchableOpacity,
  Platform,
} from 'react-native';
import Svg, { Polygon, Line, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { SampleModel } from '../../data/sampleModels';
import { LayersIcon, ResetIcon } from '../ui/Icons';

export type ViewportMode = 'solid' | 'wireframe' | 'matcap';

export interface Touch3DViewportProps {
  model: SampleModel;
  mode?: ViewportMode;
  onModeChange?: (mode: ViewportMode) => void;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface Face3D {
  vertices: [number, number, number]; // index into projected points
  color: string;
  depth: number;
}

export const Touch3DViewport: React.FC<Touch3DViewportProps> = ({
  model,
  mode = 'solid',
  onModeChange,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();

  // Orbital angles in radians
  const [yaw, setYaw] = useState<number>(0.6); // horizontal rotation
  const [pitch, setPitch] = useState<number>(-0.4); // vertical tilt
  const [zoom, setZoom] = useState<number>(1.0);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);
  const [currentMode, setCurrentMode] = useState<ViewportMode>(mode);

  const prevTouchRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Auto-rotate turntable effect
  useEffect(() => {
    let animId: ReturnType<typeof setInterval>;
    if (isAutoRotating) {
      animId = setInterval(() => {
        setYaw((prev) => (prev + 0.02) % (Math.PI * 2));
      }, 30);
    }
    return () => clearInterval(animId);
  }, [isAutoRotating]);

  // Touch PanResponder for smooth 360° orbital rotation
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          prevTouchRef.current = {
            x: evt.nativeEvent.pageX,
            y: evt.nativeEvent.pageY,
          };
          setIsAutoRotating(false); // pause auto-rotate on user touch
        },
        onPanResponderMove: (evt) => {
          const dx = evt.nativeEvent.pageX - prevTouchRef.current.x;
          const dy = evt.nativeEvent.pageY - prevTouchRef.current.y;
          prevTouchRef.current = {
            x: evt.nativeEvent.pageX,
            y: evt.nativeEvent.pageY,
          };

          setYaw((prev) => prev + dx * 0.015);
          setPitch((prev) => Math.max(-1.2, Math.min(0.5, prev - dy * 0.015)));
        },
      }),
    []
  );

  // Generate 3D polyhedral mesh geometry representing the active model
  // Scales proportionally to the model's physical dimensions (X, Y, Z mm)
  const baseMesh = useMemo(() => {
    const w = 45; // width
    const d = 35; // depth
    const h = Math.min(80, Math.max(50, (model.dimensionsMm.z / model.dimensionsMm.x) * 45));

    // Realistic multi-faceted 3D bust / mechanical geometry
    const vertices: Point3D[] = [
      // Base plate contact vertices
      { x: -w * 0.7, y: 0, z: -d * 0.7 },
      { x: w * 0.7, y: 0, z: -d * 0.7 },
      { x: w * 0.7, y: 0, z: d * 0.7 },
      { x: -w * 0.7, y: 0, z: d * 0.7 },

      // Mid-torso vertices
      { x: -w, y: -h * 0.35, z: -d * 0.8 },
      { x: w, y: -h * 0.35, z: -d * 0.8 },
      { x: w * 0.9, y: -h * 0.35, z: d * 0.8 },
      { x: -w * 0.9, y: -h * 0.35, z: d * 0.8 },

      // Shoulder / Chest ridge vertices
      { x: -w * 1.1, y: -h * 0.65, z: -d * 0.5 },
      { x: w * 1.1, y: -h * 0.65, z: -d * 0.5 },
      { x: w * 0.8, y: -h * 0.65, z: d * 0.7 },
      { x: -w * 0.8, y: -h * 0.65, z: d * 0.7 },

      // Head / Crown vertices
      { x: -w * 0.45, y: -h, z: -d * 0.4 },
      { x: w * 0.45, y: -h, z: -d * 0.4 },
      { x: w * 0.45, y: -h, z: d * 0.4 },
      { x: -w * 0.45, y: -h, z: d * 0.4 },
      { x: 0, y: -h * 1.08, z: 0 }, // apex peak
    ];

    // Polygonal face indices
    const faceIndices: [number, number, number][] = [
      // Base
      [0, 1, 2], [0, 2, 3],
      // Lower body
      [0, 1, 5], [0, 5, 4],
      [1, 2, 6], [1, 6, 5],
      [2, 3, 7], [2, 7, 6],
      [3, 0, 4], [3, 4, 7],
      // Mid chest
      [4, 5, 9], [4, 9, 8],
      [5, 6, 10], [5, 10, 9],
      [6, 7, 11], [6, 11, 10],
      [7, 4, 8], [7, 8, 11],
      // Upper neck/head
      [8, 9, 13], [8, 13, 12],
      [9, 10, 14], [9, 14, 13],
      [10, 11, 15], [10, 15, 14],
      [11, 8, 12], [11, 12, 15],
      // Crown cap
      [12, 13, 16],
      [13, 14, 16],
      [14, 15, 16],
      [15, 12, 16],
    ];

    return { vertices, faceIndices };
  }, [model]);

  // Project 3D points using 3D rotation matrix [Ry][Rx]
  const projectedData = useMemo(() => {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const centerX = 160;
    const centerY = 135;
    const scale = 1.35 * zoom;

    // Directional light vector from top-right-front
    const light = { x: 0.5, y: -0.7, z: 0.5 };
    const lightMag = Math.sqrt(light.x * light.x + light.y * light.y + light.z * light.z);
    const lx = light.x / lightMag;
    const ly = light.y / lightMag;
    const lz = light.z / lightMag;

    // Transform vertices
    const rotatedVertices = baseMesh.vertices.map((v) => {
      // Rotate around X (pitch)
      const y1 = v.y * cosP - v.z * sinP;
      const z1 = v.y * sinP + v.z * cosP;

      // Rotate around Y (yaw)
      const x2 = v.x * cosY + z1 * sinY;
      const z2 = -v.x * sinY + z1 * cosY;

      return {
        screenX: centerX + x2 * scale,
        screenY: centerY + y1 * scale,
        depth: z2,
        worldX: x2,
        worldY: y1,
        worldZ: z2,
      };
    });

    // Transform and sort faces by average depth (Painter's algorithm)
    const faces: Face3D[] = baseMesh.faceIndices
      .map(([i1, i2, i3]) => {
        const p1 = rotatedVertices[i1];
        const p2 = rotatedVertices[i2];
        const p3 = rotatedVertices[i3];

        // Normal vector (cross product in 3D)
        const v1x = p2.worldX - p1.worldX;
        const v1y = p2.worldY - p1.worldY;
        const v1z = p2.worldZ - p1.worldZ;

        const v2x = p3.worldX - p1.worldX;
        const v2y = p3.worldY - p1.worldY;
        const v2z = p3.worldZ - p1.worldZ;

        const nx = v1y * v2z - v1z * v2y;
        const ny = v1z * v2x - v1x * v2z;
        const nz = v1x * v2y - v1y * v2x;

        const normMag = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const dot = Math.max(0.15, (nx * lx + ny * ly + nz * lz) / normMag);

        // Calculate dynamic polymer color based on lighting dot product
        const avgDepth = (p1.depth + p2.depth + p3.depth) / 3;

        let faceColor: string;
        if (currentMode === 'wireframe') {
          faceColor = 'transparent';
        } else if (currentMode === 'matcap') {
          const intensity = Math.round(dot * 255);
          faceColor = `rgb(${intensity}, ${Math.round(intensity * 0.7)}, ${Math.round(intensity * 0.2)})`;
        } else {
          // Amber polymer shading
          const r = Math.round(245 * dot);
          const g = Math.round(158 * dot);
          const b = Math.round(11 * dot);
          faceColor = `rgb(${r}, ${g}, ${b})`;
        }

        return {
          vertices: [i1, i2, i3] as [number, number, number],
          color: faceColor,
          depth: avgDepth,
          isFrontFacing: nz < 0, // Back-face culling check
        };
      })
      .filter((f) => f.isFrontFacing || currentMode === 'wireframe')
      .sort((a, b) => a.depth - b.depth);

    // Build plate grid lines
    const bedGridPoints: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const bedSize = 65;
    const step = 20;

    for (let g = -bedSize; g <= bedSize; g += step) {
      // Lines parallel to Z
      const pA1 = projectPoint({ x: g, y: 5, z: -bedSize }, cosY, sinY, cosP, sinP, scale, centerX, centerY);
      const pA2 = projectPoint({ x: g, y: 5, z: bedSize }, cosY, sinY, cosP, sinP, scale, centerX, centerY);
      bedGridPoints.push({ x1: pA1.screenX, y1: pA1.screenY, x2: pA2.screenX, y2: pA2.screenY });

      // Lines parallel to X
      const pB1 = projectPoint({ x: -bedSize, y: 5, z: g }, cosY, sinY, cosP, sinP, scale, centerX, centerY);
      const pB2 = projectPoint({ x: bedSize, y: 5, z: g }, cosY, sinY, cosP, sinP, scale, centerX, centerY);
      bedGridPoints.push({ x1: pB1.screenX, y1: pB1.screenY, x2: pB2.screenX, y2: pB2.screenY });
    }

    return { rotatedVertices, faces, bedGridPoints };
  }, [baseMesh, yaw, pitch, zoom, currentMode]);

  const handleModeToggle = (nextMode: ViewportMode) => {
    setCurrentMode(nextMode);
    if (onModeChange) onModeChange(nextMode);
  };

  const handleResetCamera = () => {
    setYaw(0.6);
    setPitch(-0.4);
    setZoom(1.0);
    setIsAutoRotating(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceInset, borderColor: colors.borderSubtle }]}>
      {/* Interactive 3D Touch Canvas */}
      <View style={styles.canvasWrapper} {...panResponder.panHandlers}>
        <Svg width="100%" height="100%" viewBox="0 0 320 230">
          <Defs>
            <LinearGradient id="bedGlow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primary[500]} stopOpacity="0.25" />
              <Stop offset="1" stopColor="transparent" stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* 3D Build Plate Grid */}
          <G opacity={0.4}>
            {projectedData.bedGridPoints.map((line, idx) => (
              <Line
                key={`grid-${idx}`}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={colors.neutral[500]}
                strokeWidth={1}
                strokeDasharray="2,2"
              />
            ))}
          </G>

          {/* Render 3D Model Polygonal Faces */}
          <G>
            {projectedData.faces.map((face, fIdx) => {
              const v1 = projectedData.rotatedVertices[face.vertices[0]];
              const v2 = projectedData.rotatedVertices[face.vertices[1]];
              const v3 = projectedData.rotatedVertices[face.vertices[2]];
              const pointsStr = `${v1.screenX},${v1.screenY} ${v2.screenX},${v2.screenY} ${v3.screenX},${v3.screenY}`;

              return (
                <Polygon
                  key={`face-${fIdx}`}
                  points={pointsStr}
                  fill={face.color}
                  stroke={currentMode === 'wireframe' ? colors.accent[400] : colors.primary[700]}
                  strokeWidth={currentMode === 'wireframe' ? 1.2 : 0.4}
                  strokeLinejoin="round"
                />
              );
            })}
          </G>

          {/* Origin Origin Dot */}
          <Circle cx="160" cy="190" r="3" fill={colors.primary[500]} opacity={0.6} />
        </Svg>
      </View>

      {/* Floating Gesture Instructions & Compass */}
      <View style={styles.gestureHint}>
        <Text style={[styles.gestureText, { color: colors.textTertiary }]}>
          {t.inspector.gestureHint}
        </Text>
      </View>

      {/* Floating Quick Action Overlays */}
      <View style={styles.topControls}>
        <View style={styles.modeSegment}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              currentMode === 'solid' && { backgroundColor: colors.primary[900], borderColor: colors.primary[500] },
            ]}
            onPress={() => handleModeToggle('solid')}
          >
            <Text style={[styles.segmentText, { color: currentMode === 'solid' ? colors.primary[200] : colors.textTertiary }]}>
              {t.inspector.solid}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              currentMode === 'wireframe' && { backgroundColor: colors.accent[900], borderColor: colors.accent[500] },
            ]}
            onPress={() => handleModeToggle('wireframe')}
          >
            <Text style={[styles.segmentText, { color: currentMode === 'wireframe' ? colors.accent[200] : colors.textTertiary }]}>
              {t.inspector.wireframe}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              currentMode === 'matcap' && { backgroundColor: colors.warning[900], borderColor: colors.warning[500] },
            ]}
            onPress={() => handleModeToggle('matcap')}
          >
            <Text style={[styles.segmentText, { color: currentMode === 'matcap' ? colors.warning[200] : colors.textTertiary }]}>
              {t.inspector.matcap}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rightButtons}>
          <TouchableOpacity
            style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            onPress={() => setIsAutoRotating(!isAutoRotating)}
            activeOpacity={0.7}
          >
            <LayersIcon color={isAutoRotating ? colors.primaryAccent : colors.textSecondary} size={16} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
            onPress={handleResetCamera}
            activeOpacity={0.7}
          >
            <ResetIcon color={colors.textSecondary} size={16} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Target Build Plate Badge */}
      <View style={styles.bedBadge}>
        <Text style={[styles.bedBadgeText, { color: colors.textTertiary }]}>
          {t.inspector.bedSizeBadge}
        </Text>
      </View>
    </View>
  );
};

// Helper projection function
function projectPoint(
  p: Point3D,
  cosY: number,
  sinY: number,
  cosP: number,
  sinP: number,
  scale: number,
  cx: number,
  cy: number
) {
  const y1 = p.y * cosP - p.z * sinP;
  const z1 = p.y * sinP + p.z * cosP;
  const x2 = p.x * cosY + z1 * sinY;
  return {
    screenX: cx + x2 * scale,
    screenY: cy + y1 * scale,
  };
}

const styles = StyleSheet.create({
  container: {
    height: 240,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  canvasWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureHint: {
    position: 'absolute',
    bottom: 8,
    left: 12,
  },
  gestureText: {
    fontSize: 9.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
  topControls: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modeSegment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  segmentBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentText: {
    fontSize: 10,
    fontWeight: '700',
  },
  rightButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  circleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnIcon: {
    fontSize: 12,
  },
  bedBadge: {
    position: 'absolute',
    bottom: 8,
    right: 12,
  },
  bedBadgeText: {
    fontSize: 9.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
});
