import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useTheme } from '../../theme';
import { useTranslation } from '../../constants';
import { useApp, PrinterDevice } from '../../context/AppContext';
import { Header } from '../../components/ui/Header';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  ThermometerIcon,
  BedHeatIcon,
  PlusIcon,
} from '../../components/ui/Icons';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { styles } from './styles';

export interface PrintersScreenProps {
  onAddPrinterPress: () => void;
  onPrinterDetailsPress: (printer: PrinterDevice) => void;
  onSendPrintPress: (printer: PrinterDevice) => void;
}

export const PrintersScreen: React.FC<PrintersScreenProps> = ({
  onAddPrinterPress,
  onPrinterDetailsPress,
  onSendPrintPress,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const {
    printers,
    activePrinterId,
    setActivePrinterId,
  } = useApp();

  const totalCount = printers.length;
  const onlineCount = printers.filter((p) => p.status === 'ready' || p.status === 'printing' || p.status === 'paused').length;
  const printingCount = printers.filter((p) => p.status === 'printing').length;
  const offlineCount = printers.filter((p) => p.status === 'offline').length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Screen 4 Header: Printers, Manage your 3D printers, [+ Add Printer] */}
      <Header
        title={t.printers.title}
        subtitle={t.printers.subtitle}
        rightAction={
          <TouchableOpacity
            style={[styles.addPrinterBtn, { backgroundColor: colors.primaryAccent }]}
            onPress={onAddPrinterPress}
            activeOpacity={0.8}
          >
            <PlusIcon color="#FFFFFF" size={16} />
            <Text style={styles.addPrinterBtnText}>{t.printers.addBtn}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Summary Counter Cards (Screen 4) */}
        <View style={styles.statsRow}>
          {/* Total */}
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
              {totalCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t.printers.statsTotal}
            </Text>
          </View>

          {/* Online */}
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
              {onlineCount}
            </Text>
            <View style={styles.statLabelWithDot}>
              <View style={[styles.statusDot, { backgroundColor: colors.successColor }]} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t.printers.statsOnline}
              </Text>
            </View>
          </View>

          {/* Printing */}
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
              {printingCount}
            </Text>
            <View style={styles.statLabelWithDot}>
              <View style={[styles.statusDot, { backgroundColor: colors.primaryAccent }]} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t.printers.statsPrinting}
              </Text>
            </View>
          </View>

          {/* Offline */}
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
              {offlineCount}
            </Text>
            <View style={styles.statLabelWithDot}>
              <View style={[styles.statusDot, { backgroundColor: colors.textMuted }]} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {t.printers.statsOffline}
              </Text>
            </View>
          </View>
        </View>

        {/* Printer Cards List (Screen 4) */}
        <View style={styles.printerList}>
          {printers.map((printer) => {
            const isPrinting = printer.status === 'printing';
            const isPaused = printer.status === 'paused';
            const isOnline = printer.status !== 'offline';
            const progress = printer.progressPercent || (isPrinting ? 65 : 0);
            const jobName = printer.activeModelName || 'Dragon.stl';
            const timeRem = printer.timeRemaining || '1h 12m';

            return (
              <View
                key={printer.id}
                style={[
                  styles.printerCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {/* Top Info Row */}
                <View style={styles.printerHeaderRow}>
                  {/* Printer Hardware Icon Box with real 3D render */}
                  <View
                    style={[
                      styles.printerThumbnailBox,
                      { backgroundColor: colors.elevated, borderColor: colors.border },
                    ]}
                  >
                    <Image
                      source={require('../../assets/images/bambu-p1s.png')}
                      style={styles.printerThumbnailImg}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Title and Meta */}
                  <View style={styles.printerMetaColumn}>
                    <View style={styles.printerTitleRow}>
                      <Text
                        style={[styles.printerName, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {printer.name}
                      </Text>
                      <StatusBadge
                        status={
                          printer.status === 'printing'
                            ? 'printing'
                            : printer.status === 'paused'
                            ? 'paused'
                            : isOnline
                            ? 'online'
                            : 'offline'
                        }
                        label={
                          printer.status === 'printing'
                            ? t.common.printing
                            : printer.status === 'paused'
                            ? t.common.paused
                            : isOnline
                            ? t.common.online
                            : t.common.offline
                        }
                      />
                    </View>
                    <Text style={[styles.printerIp, { color: colors.textSecondary }]}>
                      LAN • {printer.ip}
                    </Text>
                  </View>
                </View>

                {/* Thermals Row (Screen 4) */}
                <View
                  style={[
                    styles.thermalsRow,
                    { backgroundColor: colors.elevated, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.thermalItem}>
                    <ThermometerIcon color={colors.primaryAccent} size={16} />
                    <Text style={[styles.thermalText, { color: colors.textPrimary }]}>
                      {printer.hotendTemp}°C Hotend
                    </Text>
                  </View>

                  <View style={styles.thermalDivider} />

                  <View style={styles.thermalItem}>
                    <BedHeatIcon color={colors.primaryAccent} size={16} />
                    <Text style={[styles.thermalText, { color: colors.textPrimary }]}>
                      {printer.bedTemp}°C Bed
                    </Text>
                  </View>
                </View>

                {/* Current Job Section (Screen 4) */}
                {(isPrinting || isPaused) ? (
                  <View style={styles.currentJobSection}>
                    <View style={styles.jobHeaderRow}>
                      <Text style={[styles.jobLabel, { color: colors.textSecondary }]}>
                        {t.printers.currentJob}
                      </Text>
                      <Text style={[styles.jobTimeRemaining, { color: colors.primaryAccent }]}>
                        ~ {timeRem}
                      </Text>
                    </View>

                    <Text style={[styles.jobModelName, { color: colors.textPrimary }]}>
                      {jobName}
                    </Text>

                    {/* Job Progress Bar */}
                    <View style={[styles.jobProgressTrack, { backgroundColor: colors.elevated }]}>
                      <View
                        style={[
                          styles.jobProgressFill,
                          { width: `${progress}%`, backgroundColor: colors.primaryAccent },
                        ]}
                      />
                    </View>
                  </View>
                ) : null}

                {/* Actions Row: Details & Send Print (Screen 4) */}
                <View style={styles.actionsRow}>
                  <SecondaryButton
                    title={t.printers.details}
                    onPress={() => {
                      setActivePrinterId(printer.id);
                      onPrinterDetailsPress(printer);
                    }}
                    style={styles.detailsBtn}
                  />

                  <PrimaryButton
                    title={t.printers.sendPrint}
                    onPress={() => {
                      setActivePrinterId(printer.id);
                      onSendPrintPress(printer);
                    }}
                    style={styles.sendPrintBtn}
                  />
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

