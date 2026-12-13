import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  View,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '../../../theme';
import { styles } from './styles';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const PrimaryButton: React.FC<ButtonProps> = ({
  title,
  onPress,
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.82}
      style={[
        styles.baseButton,
        {
          backgroundColor: disabled ? colors.elevated : colors.primaryAccent,
          borderColor: disabled ? colors.border : colors.primaryAccent,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <View style={styles.contentRow}>
          {icon}
          <Text
            style={[
              styles.primaryText,
              { color: disabled ? colors.textMuted : '#FFFFFF' },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  title,
  onPress,
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[
        styles.baseButton,
        {
          backgroundColor: colors.elevated,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.textPrimary} size="small" />
      ) : (
        <View style={styles.contentRow}>
          {icon}
          <Text
            style={[
              styles.secondaryText,
              { color: disabled ? colors.textMuted : colors.textPrimary },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export const DangerButton: React.FC<ButtonProps> = ({
  title,
  onPress,
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[
        styles.baseButton,
        {
          backgroundColor: colors.isDark ? '#3A1414' : '#FAE5E5',
          borderColor: colors.errorColor,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.errorColor} size="small" />
      ) : (
        <View style={styles.contentRow}>
          {icon}
          <Text
            style={[
              styles.dangerText,
              { color: disabled ? colors.textMuted : colors.errorColor },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

