import React from 'react';
import { View, Text, Image } from 'react-native';
import { useTheme } from '../../../theme';
import { styles } from './styles';

export interface SettingsAboutCardProps {
  appName: string;
  appTagline: string;
  appVersion: string;
}

export const SettingsAboutCard: React.FC<SettingsAboutCardProps> = ({
  appName,
  appTagline,
  appVersion,
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.aboutCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Image
        source={require('../../../assets/images/app_icon.png')}
        style={styles.appIcon}
        resizeMode="contain"
      />
      <View style={styles.aboutMeta}>
        <Text style={[styles.aboutName, { color: colors.textPrimary }]}>{appName}</Text>
        <Text style={[styles.aboutTagline, { color: colors.primaryAccent }]}>
          {appTagline}
        </Text>
        <Text style={[styles.aboutVersion, { color: colors.textMuted }]}>{appVersion}</Text>
      </View>
    </View>
  );
};

