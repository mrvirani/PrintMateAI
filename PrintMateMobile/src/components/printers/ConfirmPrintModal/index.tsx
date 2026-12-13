import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTranslation } from '../../../constants';
import { useApp } from '../../../context/AppContext';
import { Header } from '../../ui/Header';
import { SampleModel } from '../../../data/sampleModels';
import { MODEL_THUMBNAILS } from '../../../data/modelThumbnails';
import {
  ChevronRightIcon,
  ClockIcon,
  CurrencyTagIcon,
  MoreIcon,
  CheckIcon,
} from '../../ui/Icons';
import { PrimaryButton } from '../../ui/Buttons';
import { styles } from './styles';

export interface ConfirmPrintModalProps {
  visible: boolean;
  model: SampleModel;
  onClose: () => void;
  onPrintStarted: (printerId: string, model: SampleModel) => void;
}

export const ConfirmPrintModal: React.FC<ConfirmPrintModalProps> = ({
  visible,
  model,
  onClose,
  onPrintStarted,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const { printers, activePrinter, formatPrice, startPrintJob } = useApp();
  const insets = useSafeAreaInsets();

  const [selectedPrinterId, setSelectedPrinterId] = useState<string>(activePrinter.id);
  const [selectedMaterial, setSelectedMaterial] = useState<string>('PLA');
  const [selectedInfill, setSelectedInfill] = useState<number>(20);
  const [isPrinterPickerOpen, setIsPrinterPickerOpen] = useState<boolean>(false);

  const targetPrinter = printers.find((p) => p.id === selectedPrinterId) || activePrinter;
  const thumbnail = MODEL_THUMBNAILS[model.id];

  const handleStartPrint = () => {
    // Validate target printer build volume vs model dimensions
    if (
      model.dimensionsMm.x > 256 ||
      model.dimensionsMm.y > 256 ||
      model.dimensionsMm.z > 256
    ) {
      Alert.alert(
        'Build Volume Warning',
        `Model dimensions (${model.dimensionsMm.x.toFixed(0)}×${model.dimensionsMm.y.toFixed(0)}×${model.dimensionsMm.z.toFixed(0)} mm) exceed ${targetPrinter.name} build limits (256×256×256 mm).`
      );
      return;
    }

    startPrintJob(targetPrinter.id, model);
    onClose();
    onPrintStarted(targetPrinter.id, model);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Header: < Confirm Print   ... */}
        <Header
          title={t.confirmPrint.title}
          onBack={onClose}
          rightAction={
            <TouchableOpacity style={styles.moreBtn} activeOpacity={0.7}>
              <MoreIcon color={colors.textSecondary} size={20} />
            </TouchableOpacity>
          }
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Model Summary Card (Screen 6) */}
          <View
            style={[
              styles.modelSummaryCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.thumbnailBox, { backgroundColor: colors.elevated }]}>
              {thumbnail ? (
                <Image source={thumbnail} style={styles.thumbnailImg} resizeMode="contain" />
              ) : (
                <Text style={{ color: colors.textSecondary }}>3D</Text>
              )}
            </View>

            <View style={styles.summaryMeta}>
              <Text style={[styles.summaryTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {model.name}
              </Text>
              <Text style={[styles.summarySpecs, { color: colors.textSecondary }]}>
                {model.massGrams} g • {model.estTime}
              </Text>
              <Text style={[styles.summaryPrice, { color: colors.primaryAccent }]}>
                {formatPrice(model.unitPriceEstimateInr)}
              </Text>
            </View>
          </View>

          {/* Config Rows (Screen 6) */}
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Printer Row */}
            <TouchableOpacity
              style={[styles.settingRow, { borderBottomColor: colors.border }]}
              onPress={() => setIsPrinterPickerOpen(true)}
              activeOpacity={0.7}
            >
              <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>
                {t.confirmPrint.printerLabel}
              </Text>
              <View style={styles.settingValueRow}>
                <View style={[styles.statusDot, { backgroundColor: colors.successColor }]} />
                <Text style={[styles.settingValue, { color: colors.textPrimary }]}>
                  {targetPrinter.name}
                </Text>
                <ChevronRightIcon color={colors.textSecondary} size={16} />
              </View>
            </TouchableOpacity>

            {/* Material Row */}
            <TouchableOpacity
              style={[styles.settingRow, { borderBottomColor: colors.border }]}
              onPress={() => {
                const materials = ['PLA', 'PETG', 'ABS', 'TPU'];
                const next = materials[(materials.indexOf(selectedMaterial) + 1) % materials.length];
                setSelectedMaterial(next);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>
                {t.confirmPrint.materialLabel}
              </Text>
              <View style={styles.settingValueRow}>
                <Text style={[styles.settingValue, { color: colors.textPrimary }]}>
                  {selectedMaterial}
                </Text>
                <ChevronRightIcon color={colors.textSecondary} size={16} />
              </View>
            </TouchableOpacity>

            {/* Infill Row */}
            <TouchableOpacity
              style={styles.settingRow}
              onPress={() => {
                const infills = [15, 20, 30, 50, 100];
                const next = infills[(infills.indexOf(selectedInfill) + 1) % infills.length];
                setSelectedInfill(next);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>
                {t.confirmPrint.infillLabel}
              </Text>
              <View style={styles.settingValueRow}>
                <Text style={[styles.settingValue, { color: colors.textPrimary }]}>
                  {selectedInfill}%
                </Text>
                <ChevronRightIcon color={colors.textSecondary} size={16} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Rate Summary Card (Screen 6) */}
          <View
            style={[
              styles.rateSummaryCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.rateColumn}>
              <View style={styles.rateHeaderRow}>
                <ClockIcon color={colors.textSecondary} size={14} />
                <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>
                  {t.confirmPrint.estTime}
                </Text>
              </View>
              <Text style={[styles.rateValue, { color: colors.textPrimary }]}>
                {model.estTime}
              </Text>
            </View>

            <View style={styles.rateColumnRight}>
              <View style={styles.rateHeaderRow}>
                <CurrencyTagIcon color={colors.primaryAccent} size={14} />
                <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>
                  {t.confirmPrint.totalCost}
                </Text>
              </View>
              <Text style={[styles.rateValue, { color: colors.primaryAccent }]}>
                {formatPrice(model.unitPriceEstimateInr)}
              </Text>
            </View>
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Modal Bottom CTA: Start Print (Screen 6) */}
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <PrimaryButton
            title={t.confirmPrint.startPrintBtn}
            onPress={handleStartPrint}
            style={{ width: '100%' }}
          />
        </View>

        {/* Printer Picker Modal */}
        <Modal
          visible={isPrinterPickerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsPrinterPickerOpen(false)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setIsPrinterPickerOpen(false)}
          >
            <View style={[styles.pickerSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                Select Target Printer
              </Text>
              {printers.map((p) => {
                const isSelected = p.id === selectedPrinterId;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.pickerRow,
                      isSelected && { backgroundColor: colors.elevated },
                      { borderBottomColor: colors.border },
                    ]}
                    onPress={() => {
                      setSelectedPrinterId(p.id);
                      setIsPrinterPickerOpen(false);
                    }}
                  >
                    <View style={styles.pickerRowLeft}>
                      <View style={[styles.statusDot, { backgroundColor: p.status === 'offline' ? colors.textMuted : colors.successColor }]} />
                      <Text
                        style={[
                          styles.pickerRowName,
                          { color: isSelected ? colors.primaryAccent : colors.textPrimary },
                        ]}
                      >
                        {p.name}
                      </Text>
                    </View>
                    {isSelected && <CheckIcon color={colors.primaryAccent} size={16} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </Modal>
  );
};

