import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { BrandCubeLogo, BackArrowIcon } from '../Icons';
import { styles } from './styles';

export interface HeaderProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  showBrand?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  badge,
  showBrand = false,
  onBack,
  rightAction,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { borderBottomColor: colors.border, paddingTop: insets.top + 12 }]}>
      <View style={styles.leftRow}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <BackArrowIcon color={colors.textPrimary} size={18} />
          </TouchableOpacity>
        ) : showBrand ? (
          <View style={styles.brandRow}>
            <BrandCubeLogo size={26} />
            <Text style={[styles.brandText, { color: colors.textPrimary }]}>PrintMate 3D</Text>
          </View>
        ) : null}

        {title && (
          <View style={styles.titleColumn}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
              {badge && (
                <View style={[styles.badge, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
                  <Text style={[styles.badgeText, { color: colors.primaryAccent }]}>{badge}</Text>
                </View>
              )}
            </View>
            {subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
          </View>
        )}
      </View>

      <View style={styles.rightRow}>
        {rightAction || null}
      </View>
    </View>
  );
};


