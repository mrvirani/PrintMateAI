import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import {
  GalleryIcon,
  InspectorIcon,
  EstimatorIcon,
  PrinterIcon,
  SettingsIcon,
} from './TabIcons';

export type TabId = 'gallery' | 'inspector' | 'estimator' | 'printers' | 'settings';

export interface TabItem {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ color: string; size?: number; focused?: boolean }>;
}

export interface BottomTabBarProps {
  activeTab: TabId;
  onTabPress: (tabId: TabId) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabPress }) => {
  const { colors, isDark } = useTheme();
  const t = useTranslation();

  const tabs: TabItem[] = [
    { id: 'gallery', label: t.navigation.home || t.navigation.gallery, icon: GalleryIcon },
    { id: 'inspector', label: t.navigation.inspector, icon: InspectorIcon },
    { id: 'estimator', label: t.navigation.estimator, icon: EstimatorIcon },
    { id: 'printers', label: t.navigation.printers, icon: PrinterIcon },
    { id: 'settings', label: t.navigation.settings, icon: SettingsIcon },
  ];

  return (
    <View style={styles.floatingContainer} pointerEvents="box-none">
      <View
        style={[
          styles.barWrapper,
          {
            backgroundColor: isDark ? '#14161d' : colors.surfaceFloating,
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.borderSubtle,
          },
        ]}
      >
        {/* Row of Tabs */}
        <View style={styles.tabsRow}>
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <TabButton
                key={tab.id}
                tab={tab}
                isActive={isActive}
                onPress={() => onTabPress(tab.id)}
              />
            );
          })}
        </View>

        {/* Subtle Bottom Indicator Bar (Matching Reference Image) */}
        <View
          style={[
            styles.homeIndicatorBar,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.32)' : 'rgba(0, 0, 0, 0.25)',
            },
          ]}
        />
      </View>
    </View>
  );
};

interface TabButtonProps {
  tab: TabItem;
  isActive: boolean;
  onPress: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ tab, isActive, onPress }) => {
  const { colors, isDark } = useTheme();
  const IconComponent = tab.icon;

  // Spring animation driver for 60fps buttery transition
  const animProgress = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(animProgress, {
      toValue: isActive ? 1 : 0,
      tension: 70,
      friction: 11,
      useNativeDriver: false,
    }).start();
  }, [isActive, animProgress]);

  // Smooth pill opacity and scale for capsule background
  const pillOpacity = animProgress.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.4, 1],
  });

  const pillScale = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1],
  });

  // Label width & opacity expansion
  const labelMaxWidth = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 84],
  });

  const labelOpacity = animProgress.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0, 0, 1],
  });

  const labelMarginLeft = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6],
  });

  const iconColor = isActive
    ? isDark
      ? '#d8b4fe'
      : colors.accent[600]
    : isDark
    ? '#7c8496'
    : colors.neutral[400];

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={styles.tabTouchArea}
      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
    >
      <View style={styles.tabContent}>
        {/* Animated Active Pill Capsule Background */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.activePillBackground,
            {
              backgroundColor: isDark ? '#34254b' : colors.accent[100],
              borderColor: isDark ? '#68459f' : colors.accent[300],
              opacity: pillOpacity,
              transform: [{ scale: pillScale }],
            },
          ]}
        />

        {/* Tab Icon and Animated Expanding Label */}
        <View style={styles.iconLabelRow}>
          <IconComponent color={iconColor} size={19} focused={isActive} />

          <Animated.View
            style={{
              maxWidth: labelMaxWidth,
              opacity: labelOpacity,
              marginLeft: labelMarginLeft,
              overflow: 'hidden',
            }}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.tabLabel,
                {
                  color: isDark ? '#f3e8ff' : colors.accent[800],
                },
              ]}
            >
              {tab.label}
            </Text>
          </Animated.View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 20 : 14,
    left: 14,
    right: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barWrapper: {
    borderRadius: 36,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 6,
    width: '100%',
    maxWidth: 480,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.42,
    shadowRadius: 22,
    elevation: 16,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabTouchArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 22,
    minHeight: 40,
    overflow: 'hidden',
  },
  activePillBackground: {
    borderRadius: 22,
    borderWidth: 1,
  },
  iconLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: '700',
    letterSpacing: 0.15,
  },
  homeIndicatorBar: {
    width: 120,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 6,
    marginBottom: 2,
  },
});
