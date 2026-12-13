import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme';
import { ChevronRightIcon } from '../../ui/Icons';
import { styles } from './styles';

export interface SettingRowProps {
  icon?: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
  showDivider?: boolean;
  rightElement?: React.ReactNode;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  value,
  onPress,
  showDivider = false,
  rightElement,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.rowItem,
        showDivider && [styles.rowItemDivider, { borderBottomColor: colors.border }],
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View style={styles.rowLeft}>
        {icon}
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <View style={styles.rowRight}>
        {value !== undefined && (
          <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{value}</Text>
        )}
        {rightElement !== undefined ? (
          rightElement
        ) : onPress ? (
          <ChevronRightIcon color={colors.textMuted} size={16} />
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

