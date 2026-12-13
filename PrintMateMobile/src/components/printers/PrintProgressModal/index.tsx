import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTranslation } from '../../../constants';
import { useApp, PrinterDevice } from '../../../context/AppContext';
import { Header } from '../../ui/Header';
import {
  MoreIcon,
  PauseIcon,
  PlayIcon,
  CancelIcon,
  ThermometerIcon,
  BedHeatIcon,
} from '../../ui/Icons';
import { SecondaryButton, DangerButton } from '../../ui/Buttons';
import { styles } from './styles';

export interface PrintProgressModalProps {
  visible: boolean;
  printer: PrinterDevice;
  onClose: () => void;
}

export const PrintProgressModal: React.FC<PrintProgressModalProps> = ({
  visible,
  printer,
  onClose,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const { pausePrintJob, cancelPrintJob } = useApp();
  const insets = useSafeAreaInsets();

  const isPrinting = printer.status === 'printing';
  const isPaused = printer.status === 'paused';
  const progressPercent = printer.progressPercent || (isPrinting ? 65 : isPaused ? 65 : 0);
  const elapsed = '1h 50m';
  const remaining = printer.timeRemaining || '1h 12m';
  const nozzleTemp = printer.hotendTemp > 0 ? printer.hotendTemp : 215;
  const bedTemp = printer.bedTemp > 0 ? printer.bedTemp : 60;

  // SVG Circular progress math
  const size = 180;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * progressPercent) / 100;

  const handleTogglePause = () => {
    pausePrintJob(printer.id);
  };

  const handleCancel = () => {
    Alert.alert(
      t.printProgress.cancelConfirmTitle,
      t.printProgress.cancelConfirmMessage,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.printProgress.cancelBtn,
          style: 'destructive',
          onPress: () => {
            cancelPrintJob(printer.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Header: < Print Progress   ... */}
        <Header
          title={t.printProgress.title}
          subtitle={printer.name}
          onBack={onClose}
          rightAction={
            <TouchableOpacity style={styles.moreBtn} activeOpacity={0.7}>
              <MoreIcon color={colors.textSecondary} size={20} />
            </TouchableOpacity>
          }
        />

        <View style={styles.content}>
          {/* Circular Progress Ring (Screen 7) */}
          <View style={styles.ringContainer}>
            <Svg width={size} height={size}>
              <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
                {/* Track Circle */}
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.elevated}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {/* Progress Circle Arc */}
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={colors.primaryAccent}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                />
              </G>
            </Svg>

            {/* Inner Center Metrics */}
            <View style={styles.ringCenterText}>
              <Text style={[styles.progressNumber, { color: colors.textPrimary }]}>
                {progressPercent}%
              </Text>
              <Text style={[styles.progressStatus, { color: colors.textSecondary }]}>
                {isPaused ? t.common.paused : isPrinting ? `${t.common.printing}...` : t.common.ready}
              </Text>
            </View>
          </View>

          {/* Time Metrics Row (Screen 7) */}
          <View style={styles.timeMetricsRow}>
            <View style={styles.timeMetricColumn}>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>
                {t.printProgress.elapsed}
              </Text>
              <Text style={[styles.timeValue, { color: colors.textPrimary }]}>
                {elapsed}
              </Text>
            </View>

            <View style={[styles.timeDivider, { backgroundColor: colors.border }]} />

            <View style={styles.timeMetricColumn}>
              <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>
                {t.printProgress.remaining}
              </Text>
              <Text style={[styles.timeValue, { color: colors.primaryAccent }]}>
                {remaining}
              </Text>
            </View>
          </View>

          {/* Thermals Row (Screen 7) */}
          <View style={styles.thermalsRow}>
            <View
              style={[
                styles.thermalBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ThermometerIcon color={colors.primaryAccent} size={18} />
              <View style={styles.thermalTextCol}>
                <Text style={[styles.thermalLabel, { color: colors.textSecondary }]}>
                  {t.printProgress.nozzle}
                </Text>
                <Text style={[styles.thermalVal, { color: colors.textPrimary }]}>
                  {nozzleTemp}°C
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.thermalBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <BedHeatIcon color={colors.primaryAccent} size={18} />
              <View style={styles.thermalTextCol}>
                <Text style={[styles.thermalLabel, { color: colors.textSecondary }]}>
                  {t.printProgress.bed}
                </Text>
                <Text style={[styles.thermalVal, { color: colors.textPrimary }]}>
                  {bedTemp}°C
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom Actions Row: Pause & Cancel (Screen 7) */}
        <View
          style={[
            styles.bottomActionsBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <SecondaryButton
            title={isPaused ? t.printProgress.resumeBtn : t.printProgress.pauseBtn}
            icon={
              isPaused ? (
                <PlayIcon color={colors.textPrimary} size={16} />
              ) : (
                <PauseIcon color={colors.textPrimary} size={16} />
              )
            }
            onPress={handleTogglePause}
            style={styles.actionBtn}
          />

          <DangerButton
            title={t.printProgress.cancelBtn}
            icon={<CancelIcon color={colors.errorColor} size={16} />}
            onPress={handleCancel}
            style={styles.actionBtn}
          />
        </View>
      </View>
    </Modal>
  );
};

