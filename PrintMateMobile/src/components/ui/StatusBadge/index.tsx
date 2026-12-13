import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme';
import { CheckIcon } from '../Icons';
import { styles } from './styles';

export type StatusVariant = 'ready' | 'online' | 'printing' | 'paused' | 'offline' | 'watertight' | 'non_manifold';

export interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const { colors } = useTheme();

  const getStatusConfig = () => {
    switch (status) {
      case 'ready':
      case 'online':
        return {
          bg: colors.isDark ? '#0D3829' : '#DDF4EC',
          border: colors.isDark ? '#16A477' : '#128663',
          text: colors.isDark ? '#38BE92' : '#128663',
          dot: colors.successColor,
          defaultLabel: status === 'ready' ? 'Ready' : 'Online',
        };
      case 'printing':
        return {
          bg: colors.isDark ? '#3D250F' : '#FEF0E2',
          border: colors.isDark ? '#F28C28' : '#E87D19',
          text: colors.isDark ? '#F5A152' : '#E87D19',
          dot: colors.primaryAccent,
          defaultLabel: 'Printing',
        };
      case 'paused':
        return {
          bg: colors.isDark ? '#382D13' : '#FAF0DE',
          border: colors.isDark ? '#E5A23B' : '#B7791F',
          text: colors.isDark ? '#EDB35E' : '#B7791F',
          dot: colors.warningColor,
          defaultLabel: 'Paused',
        };
      case 'watertight':
        return {
          bg: colors.isDark ? '#0D3829' : '#DDF4EC',
          border: colors.isDark ? '#16A477' : '#128663',
          text: colors.isDark ? '#38BE92' : '#128663',
          dot: null,
          hasCheck: true,
          defaultLabel: 'Watertight',
        };
      case 'non_manifold':
        return {
          bg: colors.isDark ? '#3A1414' : '#FAE5E5',
          border: colors.isDark ? '#DC5656' : '#CB4545',
          text: colors.isDark ? '#E56868' : '#CB4545',
          dot: colors.errorColor,
          defaultLabel: 'Non-Manifold',
        };
      case 'offline':
      default:
        return {
          bg: colors.isDark ? '#1D222A' : '#EDF0F4',
          border: colors.isDark ? '#485262' : '#C2C9D4',
          text: colors.isDark ? '#A1AAB8' : '#667181',
          dot: colors.textMuted,
          defaultLabel: 'Offline',
        };
    }
  };

  const config = getStatusConfig();
  const displayLabel = label || config.defaultLabel;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
      ]}
    >
      {config.hasCheck ? (
        <CheckIcon color={config.text} size={13} strokeWidth={2.4} />
      ) : config.dot ? (
        <View style={[styles.dot, { backgroundColor: config.dot }]} />
      ) : null}
      <Text style={[styles.label, { color: config.text }]}>{displayLabel}</Text>
    </View>
  );
};

