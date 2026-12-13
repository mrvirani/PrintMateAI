import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTranslation } from '../../../constants';
import {
  HomeNavIcon,
  ModelsNavIcon,
  QuotesNavIcon,
  PrintersNavIcon,
  SettingsNavIcon,
} from '../../ui/Icons';
import { styles } from './styles';

export type MainTabId = 'home' | 'models' | 'quotes' | 'printers' | 'settings';

export interface FixedBottomNavigationProps {
  activeTab: MainTabId;
  onTabPress: (tabId: MainTabId) => void;
}

interface TabDef {
  id: MainTabId;
  label: string;
  icon: React.ComponentType<{ color: string; size?: number }>;
}

export const FixedBottomNavigation: React.FC<FixedBottomNavigationProps> = ({
  activeTab,
  onTabPress,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const insets = useSafeAreaInsets();

  const tabs: TabDef[] = [
    { id: 'home', label: t.navigation.home, icon: HomeNavIcon },
    { id: 'models', label: t.navigation.models, icon: ModelsNavIcon },
    { id: 'quotes', label: t.navigation.quotes, icon: QuotesNavIcon },
    { id: 'printers', label: t.navigation.printers, icon: PrintersNavIcon },
    { id: 'settings', label: t.navigation.settings, icon: SettingsNavIcon },
  ];

  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 8);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      <View style={styles.tabsRow}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const tintColor = isActive ? colors.primaryAccent : colors.textMuted;
          const Icon = tab.icon;

          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => onTabPress(tab.id)}
              style={styles.tabButton}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon color={tintColor} size={22} />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: tintColor,
                    fontWeight: isActive ? '600' : '500',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

