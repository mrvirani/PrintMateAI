import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme';
import { styles } from './styles';

export interface SettingSectionProps {
  title: string;
  children: React.ReactNode;
}

export const SettingSection: React.FC<SettingSectionProps> = ({ title, children }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.sectionGroup}>
      <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
        {title}
      </Text>
      <View
        style={[
          styles.groupedCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

