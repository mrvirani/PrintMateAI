import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { CloseIcon, CheckIcon } from '../Icons';
import { styles } from './styles';

export interface BottomSheetOption {
  key: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  isSelected: boolean;
  onSelect: () => void;
}

export interface BottomSheetPickerProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  options: BottomSheetOption[];
  onClose: () => void;
}

export const BottomSheetPicker: React.FC<BottomSheetPickerProps> = ({
  visible,
  title,
  subtitle,
  options,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={[
          styles.modalOverlay,
          { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.22)' },
        ]}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[
            styles.bottomSheetContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: insets.bottom + 20,
            },
          ]}
        >
          <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

          <View style={styles.sheetHeaderRow}>
            <View style={styles.sheetHeaderTitleGroup}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.sheetSubtitle, { color: colors.textSecondary }]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              style={[styles.sheetCloseBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CloseIcon color={colors.textSecondary} size={16} />
            </TouchableOpacity>
          </View>

          <View style={styles.optionsList}>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.optionCard,
                  {
                    backgroundColor: opt.isSelected
                      ? isDark
                        ? 'rgba(242, 140, 40, 0.12)'
                        : 'rgba(242, 140, 40, 0.08)'
                      : colors.surface,
                    borderColor: opt.isSelected ? colors.primaryAccent : colors.border,
                  },
                ]}
                onPress={opt.onSelect}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  {opt.icon && <View style={styles.iconContainer}>{opt.icon}</View>}
                  <View style={styles.optionTexts}>
                    <Text
                      style={[
                        styles.optionTitle,
                        {
                          color: opt.isSelected ? colors.primaryAccent : colors.textPrimary,
                          fontWeight: opt.isSelected ? '700' : '600',
                        },
                      ]}
                    >
                      {opt.title}
                    </Text>
                    {opt.subtitle && (
                      <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                        {opt.subtitle}
                      </Text>
                    )}
                  </View>
                </View>

                {opt.isSelected ? (
                  <View style={[styles.selectedCheckCircle, { backgroundColor: colors.primaryAccent }]}>
                    <CheckIcon color="#FFFFFF" size={13} strokeWidth={2.6} />
                  </View>
                ) : (
                  <View style={[styles.unselectedRadio, { borderColor: colors.border }]} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

