import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTranslation } from '../../../constants';
import { useApp } from '../../../context/AppContext';
import { SampleModel } from '../../../data/sampleModels';
import { CloseIcon, ShareIcon, CheckIcon } from '../../ui/Icons';
import { PrimaryButton, SecondaryButton } from '../../ui/Buttons';
import { styles } from './styles';

export interface PrintInvoiceModalProps {
  visible: boolean;
  onClose: () => void;
  model: SampleModel;
  materialName: string;
  filamentMassGrams: number;
  printDurationText: string;
  materialCostInr?: number;
  electricityCostInr?: number;
  bufferCostInr?: number;
  totalCostInr?: number;
  machineWatts?: number;
  // Optional aliases
  materialCost?: number;
  electricityCost?: number;
  wasteCost?: number;
  totalCost?: number;
  filamentPricePerKg?: number;
  electricityRatePerKwh?: number;
}

export const PrintInvoiceModal: React.FC<PrintInvoiceModalProps> = ({
  visible,
  onClose,
  model,
  materialName,
  filamentMassGrams,
  printDurationText,
  materialCostInr,
  electricityCostInr,
  bufferCostInr,
  totalCostInr,
  machineWatts = 120,
  materialCost: altMatCost,
  electricityCost: altElecCost,
  wasteCost: altWasteCost,
  totalCost: altTotCost,
}) => {
  const { colors } = useTheme();
  const t = useTranslation();
  const { saveEstimate, formatPrice } = useApp();
  const insets = useSafeAreaInsets();

  const [clientName, setClientName] = useState<string>('Valued Client');
  const [invoiceNumber] = useState<string>(
    `PM-EST-202611-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [isSaved, setIsSaved] = useState<boolean>(false);

  const finalMatCost = materialCostInr ?? altMatCost ?? 0;
  const finalElecCost = electricityCostInr ?? altElecCost ?? 0;
  const finalWasteCost = bufferCostInr ?? altWasteCost ?? 0;
  const finalTotalCost = totalCostInr ?? altTotCost ?? (finalMatCost + finalElecCost + finalWasteCost);

  const quoteSummaryText = `*${t.invoice.title.toUpperCase()}*
${t.invoice.invoiceRef}: ${invoiceNumber}
${t.invoice.billTo}: ${clientName}
${t.gallery.title}: ${model.name}
${t.gallery.dimensions}: ${model.dimensionsMm.x.toFixed(0)} × ${model.dimensionsMm.y.toFixed(0)} × ${model.dimensionsMm.z.toFixed(0)} mm
${t.estimator.filamentMass}: ${filamentMassGrams} ${t.common.gramsUnit} (${materialName})
${t.estimator.printTime}: ${printDurationText}
----------------------------------------
${t.invoice.materialConsumption}: ₹${finalMatCost.toFixed(2)}
${t.invoice.machinePower} (${machineWatts}W): ₹${finalElecCost.toFixed(2)}
${t.invoice.purgeBuffer}: ₹${finalWasteCost.toFixed(2)}
----------------------------------------
*${t.invoice.totalAmount}: ₹${finalTotalCost.toFixed(2)}*

${t.common.appName} (${t.common.appTagline})`;

  const handleShareWhatsApp = async () => {
    try {
      await Share.share({
        message: quoteSummaryText,
        title: `${t.invoice.title} - ${model.name}`,
      });
    } catch {
      Alert.alert(t.common.appName, t.estimator.copiedClipboard);
    }
  };

  const handleSaveToHistory = () => {
    saveEstimate({
      clientName,
      modelName: model.name,
      totalAmountInr: finalTotalCost,
      filamentMassGrams,
      printDurationText,
      materialName,
    });
    setIsSaved(true);
    Alert.alert(t.common.appName, `${invoiceNumber} ${t.invoice.savedBadge}`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.invoiceSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Sheet Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                {t.invoice.title}
              </Text>
              <Text style={[styles.sheetRef, { color: colors.primaryAccent }]}>
                {invoiceNumber} · {t.invoice.validity}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
              activeOpacity={0.7}
            >
              <CloseIcon color={colors.textSecondary} size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Bill To / Client Name Input */}
            <View style={[styles.clientSection, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
              <Text style={[styles.clientLabel, { color: colors.textSecondary }]}>{t.invoice.billTo}</Text>
              <TextInput
                value={clientName}
                onChangeText={setClientName}
                placeholder="e.g. Rahul Sharma / TechLabs Bangalore"
                placeholderTextColor={colors.textMuted}
                style={[styles.clientInput, { color: colors.textPrimary }]}
              />
            </View>

            {/* Slicing Specs Summary */}
            <View style={[styles.specsTable, { borderColor: colors.border }]}>
              <Text style={[styles.tableTitle, { color: colors.textPrimary }]}>
                {t.invoice.specifications}
              </Text>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>{t.gallery.title}</Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>{model.name}</Text>
              </View>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>Material</Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>{materialName}</Text>
              </View>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>{t.gallery.dimensions}</Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                  {model.dimensionsMm.x.toFixed(0)} × {model.dimensionsMm.y.toFixed(0)} × {model.dimensionsMm.z.toFixed(0)} mm
                </Text>
              </View>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>{t.estimator.filamentMass}</Text>
                <Text style={[styles.tableVal, { color: colors.primaryAccent }]}>
                  {filamentMassGrams} {t.common.gramsUnit}
                </Text>
              </View>

              <View style={styles.tableRow}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>{t.estimator.printTime}</Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>{printDurationText}</Text>
              </View>
            </View>

            {/* Itemized Commercial Cost Schedule */}
            <View style={[styles.specsTable, { borderColor: colors.border }]}>
              <Text style={[styles.tableTitle, { color: colors.textPrimary }]}>
                {t.invoice.costSchedule}
              </Text>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>
                  {t.invoice.materialConsumption}
                </Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                  {formatPrice(finalMatCost)}
                </Text>
              </View>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>
                  {t.invoice.machinePower} ({machineWatts}W)
                </Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                  {formatPrice(finalElecCost)}
                </Text>
              </View>

              <View style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.tableKey, { color: colors.textSecondary }]}>
                  {t.invoice.purgeBuffer}
                </Text>
                <Text style={[styles.tableVal, { color: colors.textPrimary }]}>
                  {formatPrice(finalWasteCost)}
                </Text>
              </View>

              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>
                  {t.invoice.totalAmount}
                </Text>
                <Text style={[styles.totalAmount, { color: colors.primaryAccent }]}>
                  {formatPrice(finalTotalCost)}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Action CTAs */}
          <View style={[styles.actionsRow, { borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
            <SecondaryButton
              title={isSaved ? t.invoice.savedBadge : t.invoice.saveToHistory}
              icon={isSaved ? <CheckIcon color={colors.primaryAccent} size={16} /> : undefined}
              onPress={handleSaveToHistory}
              style={{ flex: 1 }}
            />

            <PrimaryButton
              title="Share"
              icon={<ShareIcon color="#FFFFFF" size={16} />}
              onPress={handleShareWhatsApp}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

