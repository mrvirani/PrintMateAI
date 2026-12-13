import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

export interface IconProps {
  color: string;
  size?: number;
  focused?: boolean;
}

// 1. Home / Gallery Hub Icon (Pentagon house with round apex and circular window cutout, matching reference UI)
export const GalleryIcon: React.FC<IconProps> = ({ color, size = 20, focused = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {focused ? (
      <>
        <Path
          d="M10.7 2.6a2 2 0 012.6 0l7.5 6.2a2 2 0 01.7 1.5V19a2 2 0 01-2 2H4.5a2 2 0 01-2-2v-8.7a2 2 0 01.7-1.5l7.5-6.2z"
          fill={color}
        />
        <Circle cx="12" cy="13.5" r="2.2" fill="#201733" />
      </>
    ) : (
      <>
        <Path
          d="M10.7 2.6a2 2 0 012.6 0l7.5 6.2a2 2 0 01.7 1.5V19a2 2 0 01-2 2H4.5a2 2 0 01-2-2v-8.7a2 2 0 01.7-1.5l7.5-6.2z"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="12" cy="13.5" r="1.8" stroke={color} strokeWidth={1.6} />
      </>
    )}
  </Svg>
);

// 2. 3D Inspector / Isometric Mesh Icon (Precision CAD cube with wireframe facets)
export const InspectorIcon: React.FC<IconProps> = ({ color, size = 20, focused = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.5L20.5 7.4v9.2L12 21.5l-8.5-4.9V7.4L12 2.5z"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={focused ? color + '28' : 'none'}
    />
    <Path
      d="M3.8 7.6L12 12.3l8.2-4.7M12 21.2v-8.9"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {focused && <Circle cx="12" cy="12.3" r="2" fill={color} />}
  </Svg>
);

// 3. Cost Estimator / Indian Rupee Calculator Icon
export const EstimatorIcon: React.FC<IconProps> = ({ color, size = 20, focused = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="4"
      y="2.5"
      width="16"
      height="19"
      rx="3.5"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      fill={focused ? color + '22' : 'none'}
    />
    <Path
      d="M8 6.5h8M8 10h8M8 14h2M14 14h2M8 17.5h2M14 17.5h2"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

// 4. Direct 3D Printer Station Icon
export const PrinterIcon: React.FC<IconProps> = ({ color, size = 20, focused = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 8.5V3h12v5.5M6 17.5H4.5a2.5 2.5 0 01-2.5-2.5v-4.5a2.5 2.5 0 012.5-2.5h15a2.5 2.5 0 012.5 2.5v4.5a2.5 2.5 0 01-2.5 2.5H18"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={focused ? color + '18' : 'none'}
    />
    <Rect
      x="6.5"
      y="13.5"
      width="11"
      height="7.5"
      rx="1.5"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      fill={focused ? color + '30' : 'none'}
    />
    <Circle cx="18" cy="11.5" r="1.2" fill={color} />
  </Svg>
);

// 5. Settings / User Profile Icon (Minimalist avatar outline matching reference aesthetic)
export const SettingsIcon: React.FC<IconProps> = ({ color, size = 20, focused = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="7.5"
      r="4"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      fill={focused ? color + '30' : 'none'}
    />
    <Path
      d="M4.5 19.5c0-3.3 3.4-6 7.5-6s7.5 2.7 7.5 6"
      stroke={color}
      strokeWidth={focused ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

