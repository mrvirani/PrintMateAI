import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme';
import { ScaleIcon, ClockIcon, CurrencyTagIcon } from '../Icons';
import { styles } from './styles';

export type MetricType = 'mass' | 'time' | 'price' | 'custom';

export interface MetricPillProps {
  type: MetricType;
  value: string;
  icon?: React.ReactNode;
}

export const MetricPill: React.FC<MetricPillProps> = ({ type, value, icon }) => {
  const { colors } = useTheme();

  const renderIcon = () => {
    if (icon) return icon;
    switch (type) {
      case 'mass':
        return <ScaleIcon color={colors.textSecondary} size={13} />;
      case 'time':
        return <ClockIcon color={colors.textSecondary} size={13} />;
      case 'price':
        return <CurrencyTagIcon color={colors.primaryAccent} size={13} />;
      default:
        return null;
    }
  };

  const isPrice = type === 'price';

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.elevated,
          borderColor: isPrice ? colors.primaryAccent + '40' : colors.border,
        },
      ]}
    >
      {renderIcon()}
      <Text
        style={[
          styles.value,
          {
            color: isPrice ? colors.primaryAccent : colors.textPrimary,
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );
};

